// Verify-Only Ed25519 Machine-Locked License Verifier for the User Video Maker Desktop App.
// NOTE: This module intentionally contains NO signing logic and NO private key access.
// Licenses are generated exclusively by the separate Admin app (`license-manager/`).
import { createHash, createPublicKey, verify } from 'node:crypto';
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

export const LICENSE_PLANS = {
  '1w': { label: '1 Week', labelKm: '១ សប្តាហ៍', days: 7 },
  '1m': { label: '1 Month', labelKm: '១ ខែ', days: 30 },
  '3m': { label: '3 Months', labelKm: '៣ ខែ', days: 90 },
  '6m': { label: '6 Months', labelKm: '៦ ខែ', days: 180 },
  lifetime: { label: 'Lifetime', labelKm: 'អចិន្ត្រៃយ៍ (Lifetime)', days: null },
};

const CLOCK_ROLLBACK_TOLERANCE_MS = 10 * 60 * 1000;
const KV_LAST_SEEN = 'desktop_license_last_seen_ts_v1';

let _cachedMachineId = null;

export function normalizeMachineId(mid) {
  return String(mid || '').trim().toUpperCase().replace(/\s+/g, '');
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

export function getLastSeenTimestamp() {
  const row = getSharedDb().prepare(`SELECT value_json FROM kv_store WHERE key = ?`).get(KV_LAST_SEEN);
  if (!row) return 0;
  try { return Number(JSON.parse(row.value_json)) || 0; } catch { return 0; }
}

export function touchLastSeenTimestamp(nowMs = Date.now()) {
  const prev = getLastSeenTimestamp();
  if (nowMs > prev) {
    getSharedDb().prepare(
      `INSERT INTO kv_store (key, value_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(KV_LAST_SEEN, JSON.stringify(nowMs), nowMs);
  }
}

function loadPublicKey() {
  const pubPath = getPublicKeyPath();
  if (!fs.existsSync(pubPath)) {
    throw new Error('License verification key missing.');
  }
  return createPublicKey(fs.readFileSync(pubPath, 'utf8'));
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
    const validSig = verify(null, Buffer.from(payloadB64, 'ascii'), pub, Buffer.from(sigB64, 'base64url'));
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
