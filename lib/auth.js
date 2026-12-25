// Zero-dependency Auth & Public-Mode Security Middleware.
// Supports:
//   - Open local mode (default when neither STUDIO_API_KEY nor STUDIO_AUTH_PASS is set).
//   - API Key auth via `X-API-Key` or `Authorization: Bearer <key>` (`STUDIO_API_KEY=k1,k2`).
//   - Login session auth via `STUDIO_AUTH_USER` + `STUDIO_AUTH_PASS` (HttpOnly SameSite=Lax cookie stored in SQLite WAL).
//   - Disables `/api/open-exports` & local Windows folder picker in public/production mode automatically.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { dbDeleteSession, dbGetSession, dbPruneSessions, dbPutSession } from './shared-db.js';

const COOKIE_NAME = 'kas_session';
const SESSION_TTL_MS = Math.max(3600_000, Number(process.env.STUDIO_SESSION_TTL_HOURS || 24) * 3600_000);
const FALLBACK_SECRET = randomBytes(32).toString('hex');

const sha256 = s => createHash('sha256').update(String(s)).digest();
const safeEqual = (a, b) => timingSafeEqual(sha256(a), sha256(b));

function sessionSecret() {
  return process.env.STUDIO_SESSION_SECRET || process.env.STUDIO_API_KEY || process.env.STUDIO_AUTH_PASS || FALLBACK_SECRET;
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
  return getApiKeys().length > 0 || Boolean(getLoginCreds());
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
    if (sess) return { ok: true, mode: 'session', user: sess.username };
  }

  return { ok: false, mode: 'denied', user: null };
}

export function isProtectedRoute(method, p) {
  if (p === '/api/health' || p.startsWith('/api/auth/')) return false;
  if (p === '/api/story' || p === '/api/local-story' || p === '/api/tts' || p === '/api/tts-async' || p === '/api/ai-draw') return true;
  if (p.startsWith('/api/free-ai/')) return method !== 'GET' || p === '/api/free-ai/config';
  if (p.startsWith('/api/genres/')) return method !== 'GET';
  if (p.startsWith('/api/explainer/')) return method !== 'GET';
  if (p.startsWith('/api/brand-presets') || p.startsWith('/api/drafts')) return method !== 'GET';
  if (p.startsWith('/api/post-kit/')) return true;
  if (p === '/api/export-folder' || p.startsWith('/api/export/') || p === '/api/exports') return true;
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
      mode: check.mode,
      loginEnabled: Boolean(getLoginCreds()),
      apiKeyEnabled: getApiKeys().length > 0,
      publicMode: isPublicMode(),
      openExportsAllowed: isOpenExportsAllowed(),
    });
    return true;
  }

  if (req.method === 'POST' && p === '/api/auth/login') {
    if (!isAuthEnabled()) return json(res, 200, { ok: true, mode: 'open' }), true;
    try {
      const b = await readBody(req);
      let authedUser = null;

      // Option 1: API key login (creates persistent session cookie too)
      const apiKey = String(b.apiKey || '').trim();
      if (apiKey && getApiKeys().some(k => safeEqual(apiKey, k))) {
        authedUser = 'api-user';
      }

      // Option 2: Username + password login
      const creds = getLoginCreds();
      if (!authedUser && creds) {
        const u = String(b.username || '').trim();
        const pw = String(b.password || '');
        if (safeEqual(u, creds.user) && safeEqual(pw, creds.pass)) {
          authedUser = creds.user;
        }
      }

      if (!authedUser) return json(res, 401, { error: 'ឈ្មោះអ្នកប្រើ ពាក្យសម្ងាត់ ឬ API Key មិនត្រឹមត្រូវ' }), true;

      dbPruneSessions();
      const rawToken = randomBytes(32).toString('base64url');
      const tokenHash = createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = Date.now() + SESSION_TTL_MS;
      dbPutSession(tokenHash, authedUser, expiresAt);

      const signed = signToken(rawToken);
      const secureFlag = isHttpsReq(req) ? '; Secure' : '';
      const maxAge = Math.floor(SESSION_TTL_MS / 1000);
      json(res, 200, { ok: true, user: authedUser, expiresAt }, {
        'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureFlag}`,
      });
      return true;
    } catch (e) {
      return json(res, 400, { error: e.message || 'Invalid login request' }), true;
    }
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
