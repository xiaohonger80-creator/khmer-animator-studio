// Zero-dependency Auth & Public-Mode Security Middleware.
// Supports:
//   - Open local mode (default when neither STUDIO_API_KEY nor STUDIO_AUTH_PASS is set).
//   - API Key auth via `X-API-Key` or `Authorization: Bearer <key>` (`STUDIO_API_KEY=k1,k2`).
//   - Login session auth via `STUDIO_AUTH_USER` + `STUDIO_AUTH_PASS` (HttpOnly SameSite=Lax cookie stored in SQLite WAL).
//   - Disables `/api/open-exports` & local Windows folder picker in public/production mode automatically.
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { dbDeleteSession, dbGetSession, dbPruneSessions, dbPutSession, getSharedDb } from './shared-db.js';

const COOKIE_NAME = 'kas_session';
const SESSION_TTL_MS = Math.max(3600_000, Number(process.env.STUDIO_SESSION_TTL_HOURS || 24) * 3600_000);
const FALLBACK_SECRET = randomBytes(32).toString('hex');
let _secretWarned = false;
let _usersSchemaDb = null;

const sha256 = s => createHash('sha256').update(String(s)).digest();
const safeEqual = (a, b) => timingSafeEqual(sha256(a), sha256(b));

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(String(password), salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, expectedHex] = String(stored || '').split(':');
  if (!salt || !expectedHex) return false;
  try {
    const actual = scryptSync(String(password), salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function ensureUsersTable() {
  const db = getSharedDb();
  if (_usersSchemaDb === db) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS web_users (
      username TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at INTEGER NOT NULL
    );
  `);
  _usersSchemaDb = db;
  return db;
}

function loadEnvUsers() {
  const raw = String(process.env.STUDIO_AUTH_USERS_JSON || '').trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(u => u && u.username && u.password).map(u => ({
          username: String(u.username).trim(),
          password: String(u.password),
          role: u.role === 'admin' ? 'admin' : 'user',
        }))
      : [];
  } catch {
    return [];
  }
}

function hasMultiUsers() {
  if (loadEnvUsers().length > 0) return true;
  try {
    const row = ensureUsersTable().prepare(`SELECT COUNT(*) AS n FROM web_users`).get();
    return Number(row?.n || 0) > 0;
  } catch {
    return false;
  }
}

function findAuthenticatedUser(username, password) {
  const u = String(username || '').trim();
  const pw = String(password || '');
  if (!u || !pw) return null;

  const creds = getLoginCreds();
  if (creds && safeEqual(u, creds.user) && safeEqual(pw, creds.pass)) {
    return { user: creds.user, role: 'admin' };
  }
  for (const envUser of loadEnvUsers()) {
    if (safeEqual(u, envUser.username) && safeEqual(pw, envUser.password)) {
      return { user: envUser.username, role: envUser.role };
    }
  }
  try {
    const row = ensureUsersTable().prepare(`SELECT username, password_hash, role FROM web_users WHERE username = ?`).get(u);
    if (row && verifyPassword(pw, row.password_hash)) {
      return { user: row.username, role: row.role === 'admin' ? 'admin' : 'user' };
    }
  } catch { /* ignore */ }
  return null;
}

function getUserRole(username) {
  const creds = getLoginCreds();
  if (creds && username === creds.user) return 'admin';
  if (username === 'api-user' || username === 'api-key') return 'admin';
  const envMatch = loadEnvUsers().find(u => u.username === username);
  if (envMatch) return envMatch.role;
  try {
    const row = ensureUsersTable().prepare(`SELECT role FROM web_users WHERE username = ?`).get(String(username || ''));
    if (row) return row.role === 'admin' ? 'admin' : 'user';
  } catch { /* ignore */ }
  return 'user';
}

const loginAttempts = new Map();
function clientIpOf(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || String(req.socket?.remoteAddress || 'local');
}
function isWebLoginThrottled(ip) {
  const e = loginAttempts.get(ip);
  if (!e) return false;
  if (Date.now() > e.until) { loginAttempts.delete(ip); return false; }
  return e.count >= 10;
}
function recordWebLoginFailure(ip) {
  const now = Date.now();
  const cur = loginAttempts.get(ip);
  loginAttempts.set(ip, { count: cur && now <= cur.until ? cur.count + 1 : 1, until: now + 60_000 });
  if (loginAttempts.size > 500) {
    for (const [k, v] of loginAttempts) if (now > v.until) loginAttempts.delete(k);
  }
}

function sessionSecret() {
  const explicit = String(process.env.STUDIO_SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  if (!_secretWarned && isPublicMode() && isAuthEnabled()) {
    _secretWarned = true;
    console.warn('[auth] STUDIO_SESSION_SECRET not set; using ephemeral secret (sessions reset on restart).');
  }
  return FALLBACK_SECRET;
}

export function getApiKeys() {
  return String(process.env.STUDIO_API_KEY || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

export function getLoginCreds() {
  const pass = String(process.env.STUDIO_AUTH_PASS || '');
  if (!pass) return null;
  const user = String(process.env.STUDIO_AUTH_USER || 'admin').trim() || 'admin';
  return { user, pass };
}

export function isAuthEnabled() {
  return getApiKeys().length > 0 || Boolean(getLoginCreds()) || hasMultiUsers();
}

export function isPublicMode() {
  return (
    process.env.STUDIO_PUBLIC_MODE === '1' ||
    process.env.STUDIO_PUBLIC_MODE === 'true' ||
    process.env.NODE_ENV === 'production' ||
    process.env.ALLOW_REMOTE === '1' ||
    process.env.ALLOW_REMOTE === 'true'
  );
}

export function isOpenExportsAllowed() {
  if (process.env.STUDIO_ALLOW_OPEN_EXPORTS === '1' || process.env.STUDIO_ALLOW_OPEN_EXPORTS === 'true') return true;
  if (isPublicMode()) return false;
  return true;
}

export function isFolderPickerAllowed() {
  if (process.env.STUDIO_ALLOW_FOLDER_PICKER === '1') return true;
  if (isPublicMode()) return false;
  return process.platform === 'win32';
}

export function authHealth() {
  return {
    enabled: isAuthEnabled(),
    apiKeyEnabled: getApiKeys().length > 0,
    loginEnabled: Boolean(getLoginCreds()),
    publicMode: isPublicMode(),
    openExportsAllowed: isOpenExportsAllowed(),
  };
}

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

function signToken(rawToken) {
  const sig = createHmac('sha256', sessionSecret()).update(rawToken).digest('base64url');
  return `${rawToken}.${sig}`;
}

function verifySignedToken(cookieVal) {
  if (!cookieVal || !cookieVal.includes('.')) return null;
  const idx = cookieVal.lastIndexOf('.');
  const rawToken = cookieVal.slice(0, idx);
  const sig = cookieVal.slice(idx + 1);
  if (!rawToken || !sig) return null;
  const expect = createHmac('sha256', sessionSecret()).update(rawToken).digest('base64url');
  if (!safeEqual(sig, expect)) return null;
  return rawToken;
}

function extractApiKey(req) {
  const hdr = req.headers['x-api-key'];
  if (hdr) return String(hdr).trim();
  const auth = String(req.headers.authorization || '');
  if (/^bearer\s+/i.test(auth)) return auth.replace(/^bearer\s+/i, '').trim();
  return '';
}

export function checkRequestAuth(req) {
  if (!isAuthEnabled()) return { ok: true, mode: 'open', user: 'local' };

  const keys = getApiKeys();
  const presented = extractApiKey(req);
  if (presented && keys.length) {
    for (const k of keys) {
      if (safeEqual(presented, k)) return { ok: true, mode: 'api-key', user: 'api-key' };
    }
  }

  const cookieVal = parseCookies(req)[COOKIE_NAME];
  const rawToken = verifySignedToken(cookieVal);
  if (rawToken) {
    const hash = createHash('sha256').update(rawToken).digest('hex');
    const sess = dbGetSession(hash);
    if (sess) return { ok: true, mode: 'session', user: sess.username, role: getUserRole(sess.username) };
  }

  return { ok: false, mode: 'denied', user: null, role: null };
}

export function isProtectedRoute(method, p) {
  if (p === '/api/health' || p.startsWith('/api/auth/')) return false;
  if (p === '/api/story' || p === '/api/local-story' || p === '/api/tts' || p === '/api/tts-async' || p === '/api/ai-draw') return true;
  if (p.startsWith('/api/free-ai/')) return method !== 'GET' || p === '/api/free-ai/config';
  if (p.startsWith('/api/genres/')) return method !== 'GET';
  if (p.startsWith('/api/explainer/')) return method !== 'GET';
  if (p.startsWith('/api/brand-presets') || p.startsWith('/api/drafts')) return method !== 'GET';
  if (p.startsWith('/api/post-kit/')) return true;
  if (p === '/api/export-folder' || p.startsWith('/api/export/') || p.startsWith('/api/exports')) return true;
  if (p.startsWith('/api/jobs')) return true;
  if (p.startsWith('/api/gemini-tts/')) {
    if (p.endsWith('/status') || p.endsWith('/cache-stats') || p.endsWith('/voices')) return false;
    return method !== 'GET' || p.includes('/refs') || p.endsWith('/config');
  }
  if (p.startsWith('/api/ai-assets/')) {
    if (method === 'GET' && p.startsWith('/api/ai-assets/file/')) return false;
    return method !== 'GET';
  }
  if (p.startsWith('/api/series-locks') && method !== 'GET') return true;
  return false;
}

const json = (res, code, body, extra = {}) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(body));
};

async function readBody(req, limit = 16_000) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

function isHttpsReq(req) {
  return String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https' || Boolean(req.socket?.encrypted);
}

export async function handleAuth(req, res, p) {
  if (!p.startsWith('/api/auth/')) return false;

  if (req.method === 'GET' && p === '/api/auth/status') {
    const check = checkRequestAuth(req);
    json(res, 200, {
      authEnabled: isAuthEnabled(),
      authenticated: check.ok,
      user: check.user,
      role: check.role || (check.mode === 'open' ? 'admin' : null),
      mode: check.mode,
      loginEnabled: Boolean(getLoginCreds()) || hasMultiUsers(),
      apiKeyEnabled: getApiKeys().length > 0,
      multiUserEnabled: hasMultiUsers(),
      publicMode: isPublicMode(),
      openExportsAllowed: isOpenExportsAllowed(),
    });
    return true;
  }

  if (req.method === 'POST' && p === '/api/auth/login') {
    if (!isAuthEnabled()) return json(res, 200, { ok: true, mode: 'open' }), true;
    const ip = clientIpOf(req);
    if (isWebLoginThrottled(ip)) {
      return json(res, 429, { error: 'ព្យាយាមខុសច្រើនដងពេក — សូមរង់ចាំ ១ នាទីរួចសាកម្តងទៀត' }), true;
    }
    try {
      const b = await readBody(req);
      let authedUser = null;
      let authedRole = 'user';

      // Option 1: API key login (creates persistent session cookie too)
      const apiKey = String(b.apiKey || '').trim();
      if (apiKey && getApiKeys().some(k => safeEqual(apiKey, k))) {
        authedUser = 'api-user';
        authedRole = 'admin';
      }

      // Option 2: Username + password login (single env admin, STUDIO_AUTH_USERS_JSON, or web_users SQLite table)
      if (!authedUser) {
        const hit = findAuthenticatedUser(b.username, b.password);
        if (hit) {
          authedUser = hit.user;
          authedRole = hit.role;
        }
      }

      if (!authedUser) {
        recordWebLoginFailure(ip);
        return json(res, 401, { error: 'ឈ្មោះអ្នកប្រើ ពាក្យសម្ងាត់ ឬ API Key មិនត្រឹមត្រូវ' }), true;
      }
      loginAttempts.delete(ip);

      dbPruneSessions();
      const rawToken = randomBytes(32).toString('base64url');
      const tokenHash = createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = Date.now() + SESSION_TTL_MS;
      dbPutSession(tokenHash, authedUser, expiresAt);

      const signed = signToken(rawToken);
      const secureFlag = isHttpsReq(req) ? '; Secure' : '';
      const maxAge = Math.floor(SESSION_TTL_MS / 1000);
      json(res, 200, { ok: true, user: authedUser, role: authedRole, expiresAt }, {
        'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureFlag}`,
      });
      return true;
    } catch (e) {
      return json(res, 400, { error: e.message || 'Invalid login request' }), true;
    }
  }

  // Optional Multi-User Account Management (admin-only when auth is enabled)
  if (p === '/api/auth/users' || p.startsWith('/api/auth/users/')) {
    const check = checkRequestAuth(req);
    if (!check.ok || (isAuthEnabled() && check.role !== 'admin')) {
      return json(res, 403, { error: 'Admin access required' }), true;
    }
    const db = ensureUsersTable();
    if (req.method === 'GET' && p === '/api/auth/users') {
      const rows = db.prepare(`SELECT username, role, created_at FROM web_users ORDER BY created_at DESC`).all();
      return json(res, 200, { ok: true, users: rows }), true;
    }
    if (req.method === 'POST' && p === '/api/auth/users') {
      try {
        const b = await readBody(req);
        const username = String(b.username || '').trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 48);
        const password = String(b.password || '');
        const role = b.role === 'admin' ? 'admin' : 'user';
        if (username.length < 2 || password.length < 6) {
          return json(res, 400, { error: 'Username >= 2 chars and password >= 6 chars required' }), true;
        }
        db.prepare(
          `INSERT INTO web_users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)
           ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, role = excluded.role`
        ).run(username, hashPassword(password), role, Date.now());
        return json(res, 200, { ok: true, username, role }), true;
      } catch (e) {
        return json(res, 400, { error: e.message || 'Invalid user payload' }), true;
      }
    }
    if (req.method === 'DELETE' && p.startsWith('/api/auth/users/')) {
      const username = decodeURIComponent(p.slice('/api/auth/users/'.length));
      const changed = db.prepare(`DELETE FROM web_users WHERE username = ?`).run(username).changes > 0;
      return json(res, 200, { ok: true, deleted: changed }), true;
    }
    return json(res, 405, { error: 'method' }), true;
  }

  if (req.method === 'POST' && p === '/api/auth/logout') {
    const rawToken = verifySignedToken(parseCookies(req)[COOKIE_NAME]);
    if (rawToken) {
      dbDeleteSession(createHash('sha256').update(rawToken).digest('hex'));
    }
    json(res, 200, { ok: true }, {
      'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    });
    return true;
  }

  return json(res, 405, { error: 'method' }), true;
}

export function enforceApiAuth(req, res, p) {
  if (!isProtectedRoute(req.method, p)) return true;
  const check = checkRequestAuth(req);
  if (check.ok) return true;
  json(res, 401, {
    error: 'ត្រូវការចូលគណនី ឬ API Key ដើម្បីប្រើមុខងារនេះ',
    authRequired: true,
    loginEnabled: Boolean(getLoginCreds()),
    apiKeyEnabled: getApiKeys().length > 0,
  });
  return false;
}
