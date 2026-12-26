// Asymmetric Ed25519 Machine-Locked Offline Licensing Engine for Desktop App.
// - Signing PRIVATE key lives strictly on the Admin's PC (%LOCALAPPDATA%\KhmerAnimatorStudio\admin-keys\ed25519-private.pem)
//   and is NEVER committed to GitHub or bundled in distributed app builds.
// - Verification PUBLIC key (lib/keys/license-public.pem) ships safely inside the app so users
//   cannot forge licenses even if they inspect the client files.
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, sign, verify } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSharedDb } from './shared-db.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function getPublicKeyPath() {
  if (process.env.KAS_LICENSE_PUBLIC_KEY_PATH) {
    return path.resolve(process.env.KAS_LICENSE_PUBLIC_KEY_PATH);
  }
  return path.join(ROOT, 'lib', 'keys', 'license-public.pem');
}
export const PUBLIC_KEY_PATH = getPublicKeyPath();

export function getPrivateKeyPath() {
  if (process.env.KAS_LICENSE_PRIVATE_KEY_PATH) {
    return path.resolve(process.env.KAS_LICENSE_PRIVATE_KEY_PATH);
  }
  if (process.platform === 'win32') {
    const lad = process.env.LOCALAPPDATA || process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(lad, 'KhmerAnimatorStudio', 'admin-keys', 'ed25519-private.pem');
  }
  const xdg = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
  return path.join(xdg, 'khmer-animator-studio', 'admin-keys', 'ed25519-private.pem');
}

export const LICENSE_PLANS = {
  '1w': { label: '1 Week', labelKm: '១ សប្តាហ៍', days: 7 },
  '1m': { label: '1 Month', labelKm: '១ ខែ', days: 30 },
  '3m': { label: '3 Months', labelKm: '៣ ខែ', days: 90 },
  '6m': { label: '6 Months', labelKm: '៦ ខែ', days: 180 },
  lifetime: { label: 'Lifetime', labelKm: 'អចិន្ត្រៃយ៍ (Lifetime)', days: null },
};

const MACHINE_ID_RE = /^KAS-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/;
const CLOCK_ROLLBACK_TOLERANCE_MS = 10 * 60 * 1000; // 10 minutes tolerance
const KV_LAST_SEEN = 'desktop_license_last_seen_ts_v1';

let _cachedMachineId = null;
let _schemaReadyForDb = null;

function ensureLicenseSchema() {
  const db = getSharedDb();
  if (_schemaReadyForDb === db) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS desktop_licenses (
      lid TEXT PRIMARY KEY,
      user_name TEXT NOT NULL,
      machine_id TEXT NOT NULL,
      plan TEXT NOT NULL,
      token TEXT NOT NULL,
      issued_at INTEGER NOT NULL,
      expires_at INTEGER,
      revoked INTEGER NOT NULL DEFAULT 0,
      issued_by TEXT NOT NULL DEFAULT 'admin',
      notes TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_desk_lic_mid ON desktop_licenses(machine_id);

    CREATE TABLE IF NOT EXISTS desktop_revoked_lids (
      lid TEXT PRIMARY KEY,
      revoked_at INTEGER NOT NULL,
      reason TEXT NOT NULL DEFAULT ''
    );
  `);
  _schemaReadyForDb = db;
  return db;
}

export function normalizeMachineId(mid) {
  return String(mid || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidMachineId(mid) {
  return MACHINE_ID_RE.test(normalizeMachineId(mid));
}

function readWindowsMachineGuid() {
  if (process.platform !== 'win32') return '';
  try {
    const out = execFileSync(
      'reg',
      ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'],
      { encoding: 'utf8', timeout: 3000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
    );
    const m = /MachineGuid\s+REG_SZ\s+([A-Za-z0-9\-{}]+)/i.exec(out);
    return m ? m[1].trim() : '';
  } catch {
    return '';
  }
}

export function getMachineId() {
  if (_cachedMachineId) return _cachedMachineId;
  const guid = readWindowsMachineGuid();
  const cpuModel = os.cpus()?.[0]?.model || '';
  const material = guid
    ? `KAS-MID-V1|WIN|${guid}`
    : `KAS-MID-V1|${os.platform()}|${os.arch()}|${os.hostname()}|${cpuModel}|${os.totalmem()}`;
  const hex = createHash('sha256').update(material).digest('hex').toUpperCase().slice(0, 16);
  _cachedMachineId = `KAS-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
  return _cachedMachineId;
}

export function hasAdminSigningKey() {
  return fs.existsSync(getPrivateKeyPath());
}

export function hasPublicKey() {
  return fs.existsSync(getPublicKeyPath());
}

export function initLicenseKeyPair({ force = false } = {}) {
  const privPath = getPrivateKeyPath();
  const pubPath = getPublicKeyPath();
  if (fs.existsSync(privPath) && fs.existsSync(pubPath) && !force) {
    return { created: false, privateKeyPath: privPath, publicKeyPath: pubPath };
  }
  const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  fs.mkdirSync(path.dirname(privPath), { recursive: true });
  fs.mkdirSync(path.dirname(pubPath), { recursive: true });
  fs.writeFileSync(privPath, privateKey, { encoding: 'utf8', mode: 0o600 });
  fs.writeFileSync(pubPath, publicKey, { encoding: 'utf8' });
  return { created: true, privateKeyPath: privPath, publicKeyPath: pubPath };
}

function loadPrivateKey() {
  const privPath = getPrivateKeyPath();
  if (!fs.existsSync(privPath)) {
    throw new Error('Admin signing private key not found on this machine.');
  }
  return createPrivateKey(fs.readFileSync(privPath, 'utf8'));
}

function loadPublicKey() {
  const pubPath = getPublicKeyPath();
  if (!fs.existsSync(pubPath)) {
    throw new Error('License public verification key missing.');
  }
  return createPublicKey(fs.readFileSync(pubPath, 'utf8'));
}

export function generateLicenseToken({ machineId, name, plan, issuedAt = Date.now(), notes = '', issuedBy = 'admin', persist = true }) {
  const mid = normalizeMachineId(machineId);
  if (!isValidMachineId(mid)) {
    throw new Error('Invalid Machine ID format (expected KAS-XXXX-XXXX-XXXX-XXXX)');
  }
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new Error('User name must be between 2 and 80 characters');
  }
  const planMeta = LICENSE_PLANS[plan];
  if (!planMeta) {
    throw new Error(`Invalid plan "${plan}". Use: ${Object.keys(LICENSE_PLANS).join(', ')}`);
  }

  const lid = `lic_${randomBytes(6).toString('hex')}`;
  const exp = planMeta.days === null ? null : issuedAt + planMeta.days * 86_400_000;
  const payload = {
    v: 1,
    lid,
    name: cleanName,
    mid,
    plan,
    iat: issuedAt,
    exp,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigBuf = sign(null, Buffer.from(payloadB64, 'ascii'), loadPrivateKey());
  const token = `KAS1.${payloadB64}.${sigBuf.toString('base64url')}`;

  if (persist) {
    ensureLicenseSchema().prepare(
      `INSERT INTO desktop_licenses (lid, user_name, machine_id, plan, token, issued_at, expires_at, revoked, issued_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    ).run(lid, cleanName, mid, plan, token, issuedAt, exp, String(issuedBy || 'admin'), String(notes || '').slice(0, 200));
  }

  return { lid, name: cleanName, machineId: mid, plan, planLabel: planMeta.label, issuedAt, expiresAt: exp, token };
}

export function getLastSeenTimestamp() {
  const db = ensureLicenseSchema();
  const row = db.prepare(`SELECT value_json FROM kv_store WHERE key = ?`).get(KV_LAST_SEEN);
  if (!row) return 0;
  try {
    return Number(JSON.parse(row.value_json)) || 0;
  } catch {
    return 0;
  }
}

export function touchLastSeenTimestamp(nowMs = Date.now()) {
  const db = ensureLicenseSchema();
  const prev = getLastSeenTimestamp();
  if (nowMs > prev) {
    db.prepare(
      `INSERT INTO kv_store (key, value_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(KV_LAST_SEEN, JSON.stringify(nowMs), nowMs);
  }
}

export function isLicenseRevoked(lid) {
  if (!lid) return false;
  const db = ensureLicenseSchema();
  const r = db.prepare(`SELECT lid FROM desktop_revoked_lids WHERE lid = ?`).get(String(lid));
  return Boolean(r);
}

export function revokeLicense(lid, reason = '') {
  const db = ensureLicenseSchema();
  const now = Date.now();
  db.prepare(`INSERT OR IGNORE INTO desktop_revoked_lids (lid, revoked_at, reason) VALUES (?, ?, ?)`).run(String(lid), now, String(reason || '').slice(0, 200));
  const info = db.prepare(`UPDATE desktop_licenses SET revoked = 1 WHERE lid = ?`).run(String(lid));
  return { ok: true, updated: Number(info.changes || 0) };
}

export function deleteLicenseRecord(lid) {
  const db = ensureLicenseSchema();
  revokeLicense(lid, 'deleted');
  const info = db.prepare(`DELETE FROM desktop_licenses WHERE lid = ?`).run(String(lid));
  return { ok: true, deleted: Number(info.changes || 0) };
}

export function listIssuedLicenses() {
  const db = ensureLicenseSchema();
  const rows = db.prepare(`SELECT * FROM desktop_licenses ORDER BY issued_at DESC LIMIT 200`).all();
  const now = Date.now();
  return rows.map(r => {
    const expired = r.expires_at !== null && Number(r.expires_at) <= now;
    const status = r.revoked ? 'revoked' : expired ? 'expired' : 'active';
    const daysLeft = r.expires_at === null ? null : Math.max(0, Math.ceil((Number(r.expires_at) - now) / 86_400_000));
    return {
      lid: r.lid,
      userName: r.user_name,
      machineId: r.machine_id,
      plan: r.plan,
      planLabel: LICENSE_PLANS[r.plan]?.label || r.plan,
      token: r.token,
      issuedAt: r.issued_at,
      expiresAt: r.expires_at,
      daysLeft,
      status,
      revoked: Boolean(r.revoked),
      issuedBy: r.issued_by,
      notes: r.notes,
    };
  });
}

export function verifyLicenseToken({ token, expectedName = null, expectedMachineId = null, nowMs = Date.now(), checkClock = true }) {
  const raw = String(token || '').trim();
  const parts = raw.split('.');
  if (parts.length !== 3 || parts[0] !== 'KAS1') {
    return { ok: false, error: 'Invalid license key format' };
  }
  const [, payloadB64, sigB64] = parts;
  let pub;
  try {
    pub = loadPublicKey();
  } catch (e) {
    return { ok: false, error: e.message };
  }
  try {
    const sigBuf = Buffer.from(sigB64, 'base64url');
    const validSig = verify(null, Buffer.from(payloadB64, 'ascii'), pub, sigBuf);
    if (!validSig) {
      return { ok: false, error: 'License signature is invalid or tampered' };
    }
  } catch {
    return { ok: false, error: 'License signature verification failed' };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, error: 'License payload corrupted' };
  }

  if (payload.v !== 1 || !payload.lid || !payload.mid || !payload.name || !LICENSE_PLANS[payload.plan]) {
    return { ok: false, error: 'Unsupported license payload' };
  }

  const targetMid = normalizeMachineId(expectedMachineId || getMachineId());
  if (normalizeMachineId(payload.mid) !== targetMid) {
    return { ok: false, error: 'License does not match this Machine ID' };
  }

  if (expectedName !== null) {
    const given = String(expectedName).trim().toLowerCase();
    const licensed = String(payload.name).trim().toLowerCase();
    if (!given || given !== licensed) {
      return { ok: false, error: 'Name does not match the licensed user name' };
    }
  }

  if (isLicenseRevoked(payload.lid)) {
    return { ok: false, error: 'License has been revoked by admin' };
  }

  if (checkClock) {
    const lastSeen = getLastSeenTimestamp();
    if (lastSeen > 0 && nowMs + CLOCK_ROLLBACK_TOLERANCE_MS < lastSeen) {
      return { ok: false, error: 'System clock appears rolled back; please fix your PC date/time' };
    }
  }

  if (payload.exp !== null && Number(payload.exp) <= nowMs) {
    return { ok: false, error: 'License has expired. Please contact admin to renew.' };
  }

  if (checkClock) touchLastSeenTimestamp(nowMs);
  const daysLeft = payload.exp === null ? null : Math.max(0, Math.ceil((Number(payload.exp) - nowMs) / 86_400_000));
  return {
    ok: true,
    license: {
      lid: payload.lid,
      name: payload.name,
      machineId: payload.mid,
      plan: payload.plan,
      planLabel: LICENSE_PLANS[payload.plan].label,
      planLabelKm: LICENSE_PLANS[payload.plan].labelKm,
      issuedAt: payload.iat,
      expiresAt: payload.exp,
      daysLeft,
      isLifetime: payload.exp === null,
    },
  };
}
