// Desktop-Only User License Login Gate (NO admin dashboard, NO license generator in the Video App!).
// Activates ONLY when KAS_RUNTIME_MODE === 'python-desktop'.
// Web mode stays 100% open & unchanged.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { getSharedDb } from './shared-db.js';
import { LICENSE_PLANS, getMachineId, isLicenseRevoked, touchLastSeenTimestamp, verifyLicenseToken } from './licensing.js';

const COOKIE_NAME = 'kas_desk_session';
const KV_SECRET_KEY = 'desktop_session_secret_v1';

let schemaReadyForDb = null;

export function isDesktopMode() {
  return String(process.env.KAS_RUNTIME_MODE || '').trim().toLowerCase() === 'python-desktop';
}

function ensureSchema() {
  const db = getSharedDb();
  if (schemaReadyForDb === db) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS desktop_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      username TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      license_id TEXT,
      license_plan TEXT,
      license_exp INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_desk_sess_exp ON desktop_sessions(expires_at);
  `);

  const sessSqlRow = db.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'desktop_sessions'`).get();
  if (sessSqlRow?.sql && /FOREIGN KEY/i.test(sessSqlRow.sql)) {
    db.exec(`
      CREATE TABLE desktop_sessions_new (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        license_id TEXT,
        license_plan TEXT,
        license_exp INTEGER
      );
      DROP TABLE desktop_sessions;
      ALTER TABLE desktop_sessions_new RENAME TO desktop_sessions;
      CREATE INDEX IF NOT EXISTS idx_desk_sess_exp ON desktop_sessions(expires_at);
    `);
  }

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

export function getDesktopSessionUser(req) {
  if (!isDesktopMode()) return null;
  const rawToken = verifySignedToken(parseCookies(req)[COOKIE_NAME]);
  if (!rawToken) return null;
  const db = ensureSchema();
  const hash = tokenHashOf(rawToken);
  const sessRow = db.prepare(`SELECT * FROM desktop_sessions WHERE token_hash = ?`).get(hash);
  if (!sessRow || sessRow.expires_at <= Date.now() || !sessRow.license_id) {
    if (sessRow) db.prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(hash);
    return null;
  }
  if (sessRow.license_exp !== null && Number(sessRow.license_exp) <= Date.now()) {
    db.prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(hash);
    return null;
  }
  if (isLicenseRevoked(sessRow.license_id)) {
    db.prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(hash);
    return null;
  }
  touchLastSeenTimestamp(Date.now());
  const daysLeft = sessRow.license_exp === null ? null : Math.max(0, Math.ceil((Number(sessRow.license_exp) - Date.now()) / 86_400_000));
  return {
    tokenHash: hash,
    user: {
      id: sessRow.user_id,
      displayName: sessRow.username,
      role: 'user',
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

// In Desktop Video Maker App, developer/GitHub links are ALWAYS hidden from users.
export function shouldRedactDeveloperLinks(_req) {
  return isDesktopMode();
}

const loginFailures = new Map();
function isLoginThrottled() {
  const entry = loginFailures.get('__lic__');
  if (!entry) return false;
  if (Date.now() > entry.until) { loginFailures.delete('__lic__'); return false; }
  return entry.count >= 10;
}
function recordLoginFailure() {
  const cur = loginFailures.get('__lic__');
  const now = Date.now();
  loginFailures.set('__lic__', { count: cur && now <= cur.until ? cur.count + 1 : 1, until: now + 60_000 });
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
      json(res, 200, { desktopOnly: false, authenticated: true, user: null, hideDeveloperLinks: false });
      return true;
    }
    const sess = getDesktopSessionUser(req);
    json(res, 200, {
      desktopOnly: true,
      machineId: getMachineId(),
      authenticated: Boolean(sess),
      user: sess?.user || null,
      hideDeveloperLinks: true,
    });
    return true;
  }

  // No admin endpoints exist in this app at all (separate License Manager app handles licensing)
  if (p.startsWith('/api/desktop-admin/')) {
    json(res, 404, { error: 'Not found' });
    return true;
  }

  if (!isDesktopMode()) {
    if (p.startsWith('/api/desktop-auth/')) {
      json(res, 404, { error: 'Desktop license login is available in desktop app mode only' });
      return true;
    }
    return false;
  }

  if (req.method === 'POST' && p === '/api/desktop-auth/license-login') {
    try {
      const b = await readBody(req);
      const name = String(b.name || '').trim();
      const licenseKey = String(b.licenseKey || b.license || '').trim();
      if (isLoginThrottled()) {
        json(res, 429, { error: 'Too many failed attempts. Please wait 1 minute.' });
        return true;
      }
      if (!name || !licenseKey) {
        json(res, 400, { error: 'សូមបញ្ចូលឈ្មោះ (Name) និង License Key ឱ្យបានពេញលេញ' });
        return true;
      }
      const check = verifyLicenseToken({ token: licenseKey, expectedName: name });
      if (!check.ok) {
        recordLoginFailure();
        json(res, 401, { error: check.error });
        return true;
      }
      loginFailures.delete('__lic__');
      const lic = check.license;
      const ttlMs = lic.expiresAt === null
        ? 365 * 86_400_000
        : Math.max(60_000, Number(lic.expiresAt) - Date.now());
      const db = ensureSchema();
      const now = Date.now();
      db.prepare(`DELETE FROM desktop_sessions WHERE expires_at <= ?`).run(now);
      const rawToken = randomBytes(32).toString('base64url');
      const hash = tokenHashOf(rawToken);
      db.prepare(
        `INSERT INTO desktop_sessions (token_hash, user_id, username, role, created_at, expires_at, license_id, license_plan, license_exp)
         VALUES (?, ?, ?, 'user', ?, ?, ?, ?, ?)`
      ).run(hash, `lic:${lic.lid}`, lic.name, now, now + ttlMs, lic.lid, lic.plan, lic.expiresAt);
      json(
        res,
        200,
        { ok: true, user: { id: `lic:${lic.lid}`, displayName: lic.name, role: 'user', license: lic } },
        { 'Set-Cookie': sessionCookieHeader(signToken(rawToken), Math.floor(ttlMs / 1000)) }
      );
      return true;
    } catch (e) {
      json(res, 400, { error: e.message || 'Invalid license login request' });
      return true;
    }
  }

  if (req.method === 'POST' && p === '/api/desktop-auth/logout') {
    const sess = getDesktopSessionUser(req);
    if (sess) {
      ensureSchema().prepare(`DELETE FROM desktop_sessions WHERE token_hash = ?`).run(sess.tokenHash);
    }
    json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookieHeader('', 0) });
    return true;
  }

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
