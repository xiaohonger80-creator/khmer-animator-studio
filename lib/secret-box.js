// Zero-dependency AES-256-GCM encryption at rest for user API keys & HF tokens in SQLite.
// Backwards-compatible: unencrypted legacy values still read cleanly and upgrade on next save.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENC_PREFIX = 'enc:v1:';
let cachedKey = null;
let cachedKeySource = '';

function resolveKeyFilePath() {
  if (process.env.KAS_DATA_DIR) {
    return path.join(path.resolve(process.env.KAS_DATA_DIR), '.secret.key');
  }
  if (process.env.STUDIO_DB_PATH) {
    return path.join(path.dirname(path.resolve(process.env.STUDIO_DB_PATH)), '.secret.key');
  }
  return path.join(ROOT, 'cache', '.secret.key');
}

function getMasterKey() {
  const envSecret = String(process.env.KAS_SECRET_KEY || process.env.STUDIO_SESSION_SECRET || '').trim();
  const keyFile = resolveKeyFilePath();
  const srcId = envSecret ? `env:${envSecret.length}` : `file:${keyFile}`;
  if (cachedKey && cachedKeySource === srcId) return cachedKey;

  if (envSecret) {
    cachedKey = createHash('sha256').update(envSecret).digest();
    cachedKeySource = srcId;
    return cachedKey;
  }

  try {
    const existing = fs.readFileSync(keyFile, 'utf8').trim();
    if (/^[a-f0-9]{64}$/i.test(existing)) {
      cachedKey = Buffer.from(existing, 'hex');
      cachedKeySource = srcId;
      return cachedKey;
    }
  } catch { /* generate new key */ }

  const raw = randomBytes(32);
  fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  fs.writeFileSync(keyFile, raw.toString('hex'), { mode: 0o600 });
  cachedKey = raw;
  cachedKeySource = srcId;
  return cachedKey;
}

export function isEncryptedSecret(value) {
  return typeof value === 'string' && value.startsWith(ENC_PREFIX);
}

export function encryptSecret(plain) {
  const s = String(plain ?? '');
  if (!s || isEncryptedSecret(s)) return s;
  const key = getMasterKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(s, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptSecret(stored) {
  const s = String(stored ?? '');
  if (!s) return '';
  if (!isEncryptedSecret(s)) return s;
  const parts = s.slice(ENC_PREFIX.length).split(':');
  if (parts.length !== 3) return '';
  try {
    const key = getMasterKey();
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const data = Buffer.from(parts[2], 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

export function resetSecretKeyCacheForTests() {
  cachedKey = null;
  cachedKeySource = '';
}
