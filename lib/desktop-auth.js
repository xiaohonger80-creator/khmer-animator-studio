// Desktop-Only User Login (Name + Machine-Locked Ed25519 License) & Admin Dashboard API.
// Activates ONLY when KAS_RUNTIME_MODE === 'python-desktop'.
// Web mode stays 100% open & unchanged.
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import os from 'node:os';
import { getSharedDb } from './shared-db.js';
import { readAppVersion } from './updater.js';
import {
  LICENSE_PLANS,
  deleteLicenseRecord,
  generateLicenseToken,
  getMachineId,
  hasAdminSigningKey,
  hasPublicKey,
  initLicenseKeyPair,
  isLicenseRevoked,
  listIssuedLicenses,
  revokeLicense,
  touchLastSeenTimestamp,
  verifyLicenseToken,
} from './licensing.js';

const COOKIE_NAME = 'kas_desk_session';
const ADMIN_SESSION_TTL_MS = Math.max(3600_000, Number(process.env.DESKTOP_SESSION_TTL_HOURS || 168) * 3600_000);
const KV_SECRET_KEY = 'desktop_session_secret_v1';
const MIN_PASSWORD_LEN = 6;
const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;

let schemaReadyForDb = null;

export function isDesktopMode() {
  return String(process.env.KAS_RUNTIME_MODE || '').trim().toLowerCase() === 'python-desktop';
}

function ensureSchema() {
  const db = getSharedDb();
  if (schemaReadyForDb === db) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS desktop_users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'user')) DEFAULT 'user',
      active INTEGER NOT NULL DEFAULT 1,
      pass_salt TEXT NOT NULL,
      pass_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      last_login_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS desktop_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      username TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      license_id TEXT,
      license_plan TEXT,
      license_exp INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_desk_sess_exp ON desktop_sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_desk_sess_user ON desktop_sessions(user_id);

    CREATE TABLE IF NOT EXISTS desktop_audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_username TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_desk_audit_created ON desktop_audit_log(created_at);
  `);

  // Safe migration: drop legacy FOREIGN KEY on desktop_sessions so licensed users (no password row) can create sessions
  const sessSqlRow = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'desktop_sessions'`).get();
  if (sessSqlRow?.sql && /FOREIGN KEY/i.test(sessSqlRow.sql)) {
    db.exec(`
      CREATE TABLE desktop_sessions_new (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        role TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        license_id TEXT,
        license_plan TEXT,
        license_exp INTEGER
      );
      INSERT INTO desktop_sessions_new (token_hash, user_id, username, role, created_at, expires_at)
        SELECT token_hash, user_id, username, role, created_at, expires_at FROM desktop_sessions;
      DROP TABLE desktop_sessions;
      ALTER TABLE desktop_sessions_new RENAME TO desktop_sessions;
      CREATE INDEX IF NOT EXISTS idx_desk_sess_exp ON desktop_sessions(expires_at);
      CREATE INDEX IF NOT EXISTS idx_desk_sess_user ON desktop_sessions(user_id);
    `);
  }

  // Safe additive migration for existing desktop_sessions tables
  const cols = new Set(db.prepare(`PRAGMA table_info(desktop_sessions)`).all().map(c => c.name));
  if (!cols.has('license_id')) db.exec(`ALTER TABLE desktop_sessions ADD COLUMN license_id TEXT;`);
  if (!cols.has('license_plan')) db.exec(`ALTER TABLE desktop_sessions ADD COLUMN license_plan TEXT;`);
  if (!cols.has('license_exp')) db.exec(`ALTER TABLE desktop_sessions ADD COLUMN license_exp INTEGER;`);

  schemaReadyForDb = db;
  return db;
}

function getSigningSecret() {
  const db = ensureSchema();
  const row = db.prepare(`SELECT value_json FROM kv_store WHERE key = ?`).get(KV_SECRET_KEY);
  if (row) {
    try {
      const val = JSON.parse(row.value_json);
      if (typeof val === 'string' && val.length >= 32) return val;
    } catch { /* ignore */ }
  }
  const generated = randomBytes(32).toString('hex');
  db.prepare(`INSERT OR IGNORE INTO kv_store (key, value_json, updated_at) VALUES (?, ?, ?)`).run(
    KV_SECRET_KEY,
    JSON.stringify(generated),
    Date.now()
  );
  return JSON.parse(db.prepare(`SELECT value_json FROM kv_store WHERE key = ?`).get(KV_SECRET_KEY).value_json);
}

function hashPassword(password, saltHex = null) {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : randomBytes(16);
  return { salt: salt.toString('hex'), hash: scryptSync(String(password), salt, 64).toString('hex') };
}

function verifyPassword(password, saltHex, hashHex) {
  try {
    const derived = scryptSync(String(password), Buffer.from(saltHex, 'hex'), 64);
    const expected = Buffer.from(hashHex, 'hex');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function signToken(rawToken) {
  const sig = createHmac('sha256', getSigningSecret()).update(rawToken).digest('base64url');
  return `${rawToken}.${sig}`;
}

function verifySignedToken(cookieVal) {
  if (!cookieVal || !cookieVal.includes('.')) return null;
  const idx = cookieVal.lastIndexOf('.');
  const rawToken = cookieVal.slice(0, idx);
  const sig = cookieVal.slice(idx + 1);
  if (!rawToken || !sig) return null;
  const expect = createHmac('sha256', getSigningSecret()).update(rawToken).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  return a.length === b.length && timingSafeEqual(a, b) ? rawToken : null;
}

const tokenHashOf = rawToken => createHash('sha256').update(rawToken).digest('hex');

function parseCookies(req) {
  const raw = String(req.headers.cookie || '');
  const out = {};
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return out;
}

function logAudit(actor, action, target = '', detail = '') {
  try {
    ensureSchema().prepare(
      `INSERT INTO desktop_audit_log (actor_username, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run(String(actor || 'system'), String(action), String(target), String(detail).slice(0, 300), Date.now());
  } catch { /* non-fatal */ }
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    active: Boolean(row.active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at || null,
  };
}

function countUsers() {
  return Number(ensureSchema().prepare(`SELECT COUNT(*) AS n FROM desktop_users`).get()?.n || 0);
}

function countActiveAdmins() {
  return Number(
    ensureSchema().prepare(`SELECT COUNT(*) AS n FROM desktop_users WHERE role = 'admin' AND active = 1`).get()?.n || 0
  );
}

function createSession({ userId, username, role, ttlMs = ADMIN_SESSION_TTL_MS, licenseId = null, licensePlan = null, licenseExp = null }) {
  const db = ensureSchema();
  const now = Date.now();
  db.prepare(`DELETE FROM desktop_sessions WHERE expires_at <= ?`).run(now);
  const rawToken = randomBytes(32).toString('base64url');
  const hash = tokenHashOf(rawToken);
  const expiresAt = now + ttlMs;
  db.prepare(
    `INSERT INTO desktop_sessions (token_hash, user_id, username, role, created_at, expires_at, license_id, license_plan, license_exp)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(hash, userId, username, role, now, expiresAt, licenseId, licensePlan, licenseExp);
  return { signed: signToken(rawToken), tokenHash: hash, expiresAt };
}

export function getDesktopSessionUser(req) {
  if (!isDesktopMode()) return null;
  const rawToken = verifySignedToken(parseCookies(req)[COOKIE_NAME]);
  if (!rawToken) return null;
  const db = ensureSchema();
  const hash = tokenHashOf(rawToken);
  const sessRow = db.prepare(`SELECT * FROM desktop_sessions WHERE token_hash = ?`).get(hash);
  if (!sessRow || sessRow.expires_at <= Date.now()) {
    if (sessRow) db.prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(hash);
    return null;
  }

  // Licensed user session (does not require a password account row)
  if (sessRow.license_id) {
    if (isLicenseRevoked(sessRow.license_id)) {
      db.prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(hash);
      return null;
    }
    if (sessRow.license_exp !== null && Number(sessRow.license_exp) <= Date.now()) {
      db.prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(hash);
      return null;
    }
    touchLastSeenTimestamp(Date.now());
    const daysLeft = sessRow.license_exp === null ? null : Math.max(0, Math.ceil((Number(sessRow.license_exp) - Date.now()) / 86_400_000));
    return {
      tokenHash: hash,
      isLicensedUser: true,
      user: {
        id: sessRow.user_id,
        username: sessRow.username,
        displayName: sessRow.username,
        role: 'user',
        authType: 'license',
        license: {
          lid: sessRow.license_id,
          plan: sessRow.license_plan,
          planLabel: LICENSE_PLANS[sessRow.license_plan]?.label || sessRow.license_plan,
          expiresAt: sessRow.license_exp,
          daysLeft,
          isLifetime: sessRow.license_exp === null,
        },
      },
    };
  }

  // Password account session (admin or admin-created local user)
  const row = db.prepare(`SELECT * FROM desktop_users WHERE id = ?`).get(sessRow.user_id);
  if (!row || !row.active) {
    db.prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(hash);
    return null;
  }
  return { user: { ...sanitizeUser(row), authType: 'password' }, tokenHash: hash, isLicensedUser: false };
}

export function shouldRedactDeveloperLinks(req) {
  if (!isDesktopMode()) return false;
  const sess = getDesktopSessionUser(req);
  return !(sess && sess.user.role === 'admin');
}

const loginFailures = new Map();
function isLoginThrottled(key) {
  const entry = loginFailures.get(key);
  if (!entry) return false;
  if (Date.now() > entry.until) { loginFailures.delete(key); return false; }
  return entry.count >= 8;
}
function recordLoginFailure(key) {
  const cur = loginFailures.get(key);
  const now = Date.now();
  loginFailures.set(key, { count: cur && now <= cur.until ? cur.count + 1 : 1, until: now + 60_000 });
}

const json = (res, code, body, extra = {}) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(body));
};

async function readBody(req, limit = 64_000) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

const sessionCookieHeader = (signed, maxAgeSec) =>
  `${COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;

function isPublicDesktopApi(p) {
  return (
    p === '/api/health' ||
    p === '/api/version' ||
    p === '/api/updates/check' ||
    p.startsWith('/api/desktop-auth/')
  );
}

export async function handleDesktopAuthAndAdmin(req, res, p) {
  if (req.method === 'GET' && p === '/api/desktop-auth/status') {
    if (!isDesktopMode()) {
      json(res, 200, { desktopOnly: false, setupRequired: false, authenticated: true, user: null });
      return true;
    }
    const sess = getDesktopSessionUser(req);
    const hasUsers = countUsers() > 0;
    const isAdminPc = hasAdminSigningKey();
    json(res, 200, {
      desktopOnly: true,
      machineId: getMachineId(),
      canAdminSetup: isAdminPc && !hasUsers,
      setupRequired: false,
      authenticated: Boolean(sess),
      user: sess?.user || null,
      hideDeveloperLinks: !(sess && sess.user.role === 'admin'),
    });
    return true;
  }

  if (!isDesktopMode()) {
    if (p.startsWith('/api/desktop-auth/') || p.startsWith('/api/desktop-admin/')) {
      json(res, 404, { error: 'Desktop auth/admin is available in desktop app mode only' });
      return true;
    }
    return false;
  }

  // ---------- User Login with Name + Machine-Locked Ed25519 License ----------
  if (req.method === 'POST' && p === '/api/desktop-auth/license-login') {
    try {
      const b = await readBody(req);
      const name = String(b.name || '').trim();
      const licenseKey = String(b.licenseKey || b.license || '').trim();
      if (isLoginThrottled('__lic__')) {
        json(res, 429, { error: 'Too many failed attempts. Please wait 1 minute.' });
        return true;
      }
      if (!name || !licenseKey) {
        json(res, 400, { error: 'សូមបញ្ចូលឈ្មោះ (Name) និង License Key ឱ្យបានពេញលេញ' });
        return true;
      }
      const check = verifyLicenseToken({ token: licenseKey, expectedName: name });
      if (!check.ok) {
        recordLoginFailure('__lic__');
        logAudit(name, 'license_login_failed', getMachineId(), check.error);
        json(res, 401, { error: check.error });
        return true;
      }
      loginFailures.delete('__lic__');
      const lic = check.license;
      const ttlMs = lic.expiresAt === null
        ? 365 * 86_400_000
        : Math.max(60_000, Number(lic.expiresAt) - Date.now());
      const sess = createSession({
        userId: `lic:${lic.lid}`,
        username: lic.name,
        role: 'user',
        ttlMs,
        licenseId: lic.lid,
        licensePlan: lic.plan,
        licenseExp: lic.expiresAt,
      });
      logAudit(lic.name, 'license_login', lic.lid, `plan=${lic.plan}`);
      json(
        res,
        200,
        { ok: true, user: { id: `lic:${lic.lid}`, username: lic.name, displayName: lic.name, role: 'user', authType: 'license', license: lic } },
        { 'Set-Cookie': sessionCookieHeader(sess.signed, Math.floor(ttlMs / 1000)) }
      );
      return true;
    } catch (e) {
      json(res, 400, { error: e.message || 'Invalid license login request' });
      return true;
    }
  }

  // ---------- Admin First-Run Setup (allowed ONLY on Admin PC possessing signing private key, OR when no users exist & KAS_ALLOW_ADMIN_SETUP=1) ----------
  if (req.method === 'POST' && p === '/api/desktop-auth/setup') {
    if (countUsers() > 0) {
      json(res, 409, { error: 'Admin account already initialized' });
      return true;
    }
    if (!hasAdminSigningKey() && process.env.KAS_ALLOW_ADMIN_SETUP !== '1') {
      json(res, 403, { error: 'Admin setup is available only on the administrator machine' });
      return true;
    }
    try {
      const b = await readBody(req);
      const username = String(b.username || '').trim();
      const displayName = String(b.displayName || username).trim() || username;
      const password = String(b.password || '');
      if (!USERNAME_RE.test(username)) {
        json(res, 400, { error: 'Username must be 3-32 characters (letters, numbers, ., _, -)' });
        return true;
      }
      if (password.length < MIN_PASSWORD_LEN) {
        json(res, 400, { error: `Password must be at least ${MIN_PASSWORD_LEN} characters` });
        return true;
      }
      const db = ensureSchema();
      const now = Date.now();
      const id = `usr_${randomBytes(6).toString('hex')}`;
      const { salt, hash } = hashPassword(password);
      db.prepare(
        `INSERT INTO desktop_users (id, username, display_name, role, active, pass_salt, pass_hash, created_at, updated_at, last_login_at)
         VALUES (?, ?, ?, 'admin', 1, ?, ?, ?, ?, ?)`
      ).run(id, username, displayName.slice(0, 80), salt, hash, now, now, now);
      const user = sanitizeUser(db.prepare(`SELECT * FROM desktop_users WHERE id = ?`).get(id));
      const sess = createSession({ userId: user.id, username: user.username, role: user.role });
      logAudit(username, 'admin_setup', username, 'Created initial admin account');
      json(res, 201, { ok: true, user }, { 'Set-Cookie': sessionCookieHeader(sess.signed, Math.floor(ADMIN_SESSION_TTL_MS / 1000)) });
      return true;
    } catch (e) {
      json(res, 400, { error: e.message || 'Invalid setup payload' });
      return true;
    }
  }

  // ---------- Admin / Local Password Login ----------
  if (req.method === 'POST' && p === '/api/desktop-auth/login') {
    try {
      const b = await readBody(req);
      const username = String(b.username || '').trim();
      const password = String(b.password || '');
      if (!username || !password) {
        json(res, 400, { error: 'Username and password are required' });
        return true;
      }
      if (isLoginThrottled(username.toLowerCase())) {
        json(res, 429, { error: 'Too many failed attempts. Try again in 1 minute.' });
        return true;
      }
      const db = ensureSchema();
      const row = db.prepare(`SELECT * FROM desktop_users WHERE username = ?`).get(username);
      if (!row || !verifyPassword(password, row.pass_salt, row.pass_hash)) {
        recordLoginFailure(username.toLowerCase());
        logAudit(username || 'unknown', 'login_failed', username, 'Invalid credentials');
        json(res, 401, { error: 'ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ' });
        return true;
      }
      if (!row.active) {
        logAudit(username, 'login_blocked', username, 'Account disabled');
        json(res, 403, { error: 'គណនីនេះត្រូវបានផ្អាកដោយ Admin' });
        return true;
      }
      loginFailures.delete(username.toLowerCase());
      db.prepare(`UPDATE desktop_users SET last_login_at = ?, updated_at = ? WHERE id = ?`).run(Date.now(), Date.now(), row.id);
      const user = sanitizeUser(db.prepare(`SELECT * FROM desktop_users WHERE id = ?`).get(row.id));
      const sess = createSession({ userId: user.id, username: user.username, role: user.role });
      logAudit(user.username, 'login', user.username, `Role: ${user.role}`);
      json(res, 200, { ok: true, user }, { 'Set-Cookie': sessionCookieHeader(sess.signed, Math.floor(ADMIN_SESSION_TTL_MS / 1000)) });
      return true;
    } catch (e) {
      json(res, 400, { error: e.message || 'Invalid login payload' });
      return true;
    }
  }

  if (req.method === 'POST' && p === '/api/desktop-auth/logout') {
    const sess = getDesktopSessionUser(req);
    if (sess) {
      ensureSchema().prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(sess.tokenHash);
      logAudit(sess.user.username, 'logout', sess.user.username);
    }
    json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookieHeader('', 0) });
    return true;
  }

  if (req.method === 'POST' && p === '/api/desktop-auth/change-password') {
    const sess = getDesktopSessionUser(req);
    if (!sess) { json(res, 401, { error: 'Authentication required' }); return true; }
    if (sess.isLicensedUser) { json(res, 403, { error: 'Licensed accounts do not use passwords' }); return true; }
    try {
      const b = await readBody(req);
      const currentPw = String(b.currentPassword || '');
      const newPw = String(b.newPassword || '');
      if (newPw.length < MIN_PASSWORD_LEN) {
        json(res, 400, { error: `Password must be at least ${MIN_PASSWORD_LEN} characters` });
        return true;
      }
      const db = ensureSchema();
      const row = db.prepare(`SELECT * FROM desktop_users WHERE id = ?`).get(sess.user.id);
      if (!row || !verifyPassword(currentPw, row.pass_salt, row.pass_hash)) {
        json(res, 401, { error: 'Current password is incorrect' });
        return true;
      }
      const { salt, hash } = hashPassword(newPw);
      db.prepare(`UPDATE desktop_users SET pass_salt = ?, pass_hash = ?, updated_at = ? WHERE id = ?`).run(salt, hash, Date.now(), row.id);
      logAudit(sess.user.username, 'change_password', sess.user.username);
      json(res, 200, { ok: true });
      return true;
    } catch (e) {
      json(res, 400, { error: e.message || 'Invalid request' });
      return true;
    }
  }

  // ---------- Admin Dashboard Routes (role === 'admin' ONLY) ----------
  if (p.startsWith('/api/desktop-admin/')) {
    const sess = getDesktopSessionUser(req);
    if (!sess) { json(res, 401, { error: 'Authentication required', desktopAuthRequired: true }); return true; }
    if (sess.user.role !== 'admin') { json(res, 403, { error: 'Admin access required' }); return true; }
    const db = ensureSchema();

    // ----- License Management (Ed25519) -----
    if (req.method === 'GET' && p === '/api/desktop-admin/licenses') {
      json(res, 200, {
        hasSigningKey: hasAdminSigningKey(),
        hasPublicKey: hasPublicKey(),
        adminMachineId: getMachineId(),
        plans: LICENSE_PLANS,
        licenses: listIssuedLicenses(),
      });
      return true;
    }

    if (req.method === 'POST' && p === '/api/desktop-admin/licenses/init-keys') {
      const resInit = initLicenseKeyPair({ force: false });
      logAudit(sess.user.username, 'license_keys_init', 'ed25519', `created=${resInit.created}`);
      json(res, 200, { ok: true, created: resInit.created });
      return true;
    }

    if (req.method === 'POST' && p === '/api/desktop-admin/licenses/generate') {
      try {
        const b = await readBody(req);
        const lic = generateLicenseToken({
          machineId: b.machineId,
          name: b.name,
          plan: b.plan,
          notes: b.notes || '',
          issuedBy: sess.user.username,
        });
        logAudit(sess.user.username, 'license_generate', lic.name, `plan=${lic.plan}, mid=${lic.machineId}, lid=${lic.lid}`);
        json(res, 201, { ok: true, license: lic });
        return true;
      } catch (e) {
        json(res, 400, { error: e.message || 'Could not generate license' });
        return true;
      }
    }

    if (req.method === 'POST' && p === '/api/desktop-admin/licenses/revoke') {
      try {
        const b = await readBody(req);
        const lid = String(b.lid || '').trim();
        if (!lid) { json(res, 400, { error: 'Missing license lid' }); return true; }
        revokeLicense(lid, b.reason || 'Revoked by admin');
        db.prepare(`DELETE FROM desktop_sessions WHERE license_id = ?`).run(lid);
        logAudit(sess.user.username, 'license_revoke', lid, b.reason || '');
        json(res, 200, { ok: true });
        return true;
      } catch (e) {
        json(res, 400, { error: e.message || 'Could not revoke license' });
        return true;
      }
    }

    if (req.method === 'DELETE' && p.startsWith('/api/desktop-admin/licenses/')) {
      const lid = decodeURIComponent(p.slice('/api/desktop-admin/licenses/'.length));
      deleteLicenseRecord(lid);
      db.prepare(`DELETE FROM desktop_sessions WHERE license_id = ?`).run(lid);
      logAudit(sess.user.username, 'license_delete', lid);
      json(res, 200, { ok: true });
      return true;
    }

    if (req.method === 'GET' && p === '/api/desktop-admin/overview') {
      const count = tbl => Number(db.prepare(`SELECT COUNT(*) AS n FROM ${tbl}`).get()?.n || 0);
      const exportBytes = Number(db.prepare(`SELECT COALESCE(SUM(size), 0) AS s FROM exports`).get()?.s || 0);
      const ttsBytes = Number(db.prepare(`SELECT COALESCE(SUM(size), 0) AS s FROM tts_cache`).get()?.s || 0);
      const activeSessions = Number(db.prepare(`SELECT COUNT(*) AS n FROM desktop_sessions WHERE expires_at > ?`).get(Date.now())?.n || 0);
      const activeUsers = Number(db.prepare(`SELECT COUNT(*) AS n FROM desktop_users WHERE active = 1`).get()?.n || 0);
      const jobRows = db.prepare(`SELECT status, COUNT(*) AS n FROM jobs GROUP BY status`).all();
      const jobsByStatus = Object.fromEntries(jobRows.map(r => [r.status, Number(r.n)]));
      const issued = listIssuedLicenses();
      json(res, 200, {
        version: readAppVersion(),
        mode: process.env.KAS_RUNTIME_MODE,
        hardwareProfile: process.env.KAS_HARDWARE_PROFILE || 'auto',
        nodeVersion: process.version,
        platform: `${os.platform()} ${os.release()}`,
        ramTotalGb: Math.round((os.totalmem() / 1024 ** 3) * 100) / 100,
        cpuCores: os.cpus().length,
        uptimeSeconds: Math.round(process.uptime()),
        users: { total: count('desktop_users'), active: activeUsers, admins: countActiveAdmins() },
        licenses: {
          total: issued.length,
          active: issued.filter(l => l.status === 'active').length,
          revoked: issued.filter(l => l.status === 'revoked').length,
        },
        activeSessions,
        exports: { count: count('exports'), totalMb: Math.round((exportBytes / 1024 ** 2) * 100) / 100 },
        ttsCache: { count: count('tts_cache'), totalMb: Math.round((ttsBytes / 1024 ** 2) * 100) / 100 },
        jobs: jobsByStatus,
      });
      return true;
    }

    if (req.method === 'GET' && p === '/api/desktop-admin/users') {
      const rows = db.prepare(`SELECT * FROM desktop_users ORDER BY role ASC, username ASC`).all();
      json(res, 200, { users: rows.map(sanitizeUser) });
      return true;
    }

    if (req.method === 'POST' && p === '/api/desktop-admin/users') {
      try {
        const b = await readBody(req);
        const username = String(b.username || '').trim();
        const displayName = String(b.displayName || username).trim() || username;
        const role = b.role === 'admin' ? 'admin' : 'user';
        const password = String(b.password || '');
        if (!USERNAME_RE.test(username)) { json(res, 400, { error: 'Username must be 3-32 characters' }); return true; }
        if (password.length < MIN_PASSWORD_LEN) { json(res, 400, { error: `Password must be at least ${MIN_PASSWORD_LEN} characters` }); return true; }
        if (db.prepare(`SELECT id FROM desktop_users WHERE username = ?`).get(username)) { json(res, 409, { error: 'Username already exists' }); return true; }
        const id = `usr_${randomBytes(6).toString('hex')}`;
        const now = Date.now();
        const { salt, hash } = hashPassword(password);
        db.prepare(
          `INSERT INTO desktop_users (id, username, display_name, role, active, pass_salt, pass_hash, created_at, updated_at)
           VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)`
        ).run(id, username, displayName.slice(0, 80), role, salt, hash, now, now);
        const created = sanitizeUser(db.prepare(`SELECT * FROM desktop_users WHERE id = ?`).get(id));
        logAudit(sess.user.username, 'user_create', username, `role=${role}`);
        json(res, 201, { ok: true, user: created });
        return true;
      } catch (e) { json(res, 400, { error: e.message || 'Invalid payload' }); return true; }
    }

    if (p.startsWith('/api/desktop-admin/users/')) {
      const targetId = decodeURIComponent(p.slice('/api/desktop-admin/users/'.length));
      const existing = db.prepare(`SELECT * FROM desktop_users WHERE id = ?`).get(targetId);
      if (!existing) { json(res, 404, { error: 'User not found' }); return true; }
      if (req.method === 'PATCH') {
        try {
          const b = await readBody(req);
          const newRole = b.role === 'admin' || b.role === 'user' ? b.role : existing.role;
          const newActive = typeof b.active === 'boolean' ? (b.active ? 1 : 0) : existing.active;
          const newDisplay = typeof b.displayName === 'string' && b.displayName.trim() ? b.displayName.trim().slice(0, 80) : existing.display_name;
          if (existing.role === 'admin' && existing.active === 1 && (newRole !== 'admin' || newActive === 0) && countActiveAdmins() <= 1) {
            json(res, 400, { error: 'Cannot disable or demote the last active admin' }); return true;
          }
          if (existing.id === sess.user.id && newActive === 0) {
            json(res, 400, { error: 'Cannot disable your own active account' }); return true;
          }
          db.prepare(`UPDATE desktop_users SET display_name = ?, role = ?, active = ?, updated_at = ? WHERE id = ?`).run(newDisplay, newRole, newActive, Date.now(), targetId);
          if (typeof b.password === 'string' && b.password.length > 0) {
            if (b.password.length < MIN_PASSWORD_LEN) { json(res, 400, { error: `Password must be at least ${MIN_PASSWORD_LEN} characters` }); return true; }
            const { salt, hash } = hashPassword(b.password);
            db.prepare(`UPDATE desktop_users SET pass_salt = ?, pass_hash = ?, updated_at = ? WHERE id = ?`).run(salt, hash, Date.now(), targetId);
            logAudit(sess.user.username, 'password_reset', existing.username);
          }
          if (newActive === 0) db.prepare(`DELETE FROM desktop_sessions WHERE user_id = ?`).run(targetId);
          else db.prepare(`UPDATE desktop_sessions SET role = ? WHERE user_id = ?`).run(newRole, targetId);
          logAudit(sess.user.username, 'user_update', existing.username, `role=${newRole}, active=${Boolean(newActive)}`);
          json(res, 200, { ok: true, user: sanitizeUser(db.prepare(`SELECT * FROM desktop_users WHERE id = ?`).get(targetId)) });
          return true;
        } catch (e) { json(res, 400, { error: e.message || 'Update failed' }); return true; }
      }
      if (req.method === 'DELETE') {
        if (existing.id === sess.user.id) { json(res, 400, { error: 'Cannot delete your own active account' }); return true; }
        if (existing.role === 'admin' && existing.active === 1 && countActiveAdmins() <= 1) { json(res, 400, { error: 'Cannot delete the last active admin' }); return true; }
        db.prepare(`DELETE FROM desktop_sessions WHERE user_id = ?`).run(targetId);
        db.prepare(`DELETE FROM desktop_users WHERE id = ?`).run(targetId);
        logAudit(sess.user.username, 'user_delete', existing.username);
        json(res, 200, { ok: true });
        return true;
      }
    }

    if (req.method === 'GET' && p === '/api/desktop-admin/sessions') {
      const rows = db.prepare(`SELECT token_hash, user_id, username, role, created_at, expires_at, license_plan FROM desktop_sessions WHERE expires_at > ? ORDER BY created_at DESC`).all(Date.now());
      json(res, 200, {
        sessions: rows.map(r => ({
          id: r.token_hash.slice(0, 12),
          userId: r.user_id,
          username: r.username,
          role: r.role,
          licensePlan: r.license_plan || null,
          createdAt: r.created_at,
          expiresAt: r.expires_at,
          isCurrent: r.token_hash === sess.tokenHash,
        })),
      });
      return true;
    }

    if (req.method === 'POST' && p === '/api/desktop-admin/sessions/revoke') {
      try {
        const b = await readBody(req);
        if (b.allOthers) {
          const info = db.prepare(`DELETE FROM desktop_sessions WHERE token_hash != ?`).run(sess.tokenHash);
          logAudit(sess.user.username, 'sessions_revoke_others', 'sessions', `count=${info.changes}`);
          json(res, 200, { ok: true, revoked: Number(info.changes || 0) });
          return true;
        }
        const prefix = String(b.id || '').trim();
        if (!/^[a-f0-9]{8,64}$/i.test(prefix)) { json(res, 400, { error: 'Invalid session id' }); return true; }
        const info = db.prepare(`DELETE FROM desktop_sessions WHERE token_hash LIKE ?`).run(`${prefix}%`);
        logAudit(sess.user.username, 'session_revoke', prefix);
        json(res, 200, { ok: true, revoked: Number(info.changes || 0) });
        return true;
      } catch (e) { json(res, 400, { error: e.message || 'Invalid request' }); return true; }
    }

    if (req.method === 'POST' && p === '/api/desktop-admin/maintenance/prune-sessions') {
      const info = db.prepare(`DELETE FROM desktop_sessions WHERE expires_at <= ?`).run(Date.now());
      logAudit(sess.user.username, 'prune_sessions', 'sessions', `removed=${info.changes}`);
      json(res, 200, { ok: true, removed: Number(info.changes || 0) });
      return true;
    }

    if (req.method === 'GET' && p === '/api/desktop-admin/exports') {
      json(res, 200, { exports: db.prepare(`SELECT id, name, mime, size, created_at FROM exports ORDER BY created_at DESC LIMIT 50`).all() });
      return true;
    }

    if (req.method === 'GET' && p === '/api/desktop-admin/jobs') {
      json(res, 200, { jobs: db.prepare(`SELECT id, type, status, progress, message, error, attempts, created_at, updated_at FROM jobs ORDER BY created_at DESC LIMIT 50`).all() });
      return true;
    }

    if (req.method === 'GET' && p === '/api/desktop-admin/audit') {
      json(res, 200, { events: db.prepare(`SELECT id, actor_username, action, target, detail, created_at FROM desktop_audit_log ORDER BY id DESC LIMIT 100`).all() });
      return true;
    }

    json(res, 404, { error: 'Unknown admin endpoint' });
    return true;
  }

  // Enforce license/login gate on ALL non-public API endpoints in Desktop mode
  if (p.startsWith('/api/') && !isPublicDesktopApi(p)) {
    const sess = getDesktopSessionUser(req);
    if (!sess) {
      json(res, 401, {
        error: 'សូមបញ្ចូលឈ្មោះ និង License ដើម្បីប្រើប្រាស់កម្មវិធី',
        desktopAuthRequired: true,
      });
      return true;
    }
  }

  return false;
}
