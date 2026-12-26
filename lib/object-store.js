// Unified Object Storage Adapter: Local Disk (default) OR S3 / Cloudflare R2 (zero dependencies via AWS SigV4).
// Configure for production multi-server scaling with:
//   S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com   (or https://s3.amazonaws.com)
//   S3_BUCKET=khmer-animator-media
//   S3_ACCESS_KEY_ID=...
//   S3_SECRET_ACCESS_KEY=...
//   S3_REGION=auto
//   S3_PUBLIC_URL=https://cdn.your-domain.com   (optional CDN prefix for public reads)
import { createHash, createHmac } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCAL_ROOT = process.env.OBJECT_STORE_DIR
  ? path.resolve(process.env.OBJECT_STORE_DIR)
  : process.env.KAS_CACHE_DIR
    ? path.join(path.resolve(process.env.KAS_CACHE_DIR), 'objects')
    : path.join(ROOT, 'cache', 'objects');

const sha256Hex = buf => createHash('sha256').update(buf).digest('hex');
const hmac = (key, data) => createHmac('sha256', key).update(data).digest();
const rfc3986 = str => encodeURIComponent(str).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

function readS3Config() {
  const endpoint = (process.env.S3_ENDPOINT || '').trim().replace(/\/$/, '');
  const bucket = (process.env.S3_BUCKET || '').trim();
  const accessKeyId = (process.env.S3_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.S3_SECRET_ACCESS_KEY || '').trim();
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint,
    bucket,
    accessKeyId,
    secretAccessKey,
    region: (process.env.S3_REGION || 'auto').trim(),
    publicUrl: (process.env.S3_PUBLIC_URL || '').trim().replace(/\/$/, ''),
    pathStyle: process.env.S3_FORCE_PATH_STYLE !== '0',
  };
}

export function isRemoteObjectStoreEnabled() {
  return Boolean(readS3Config());
}

export function objectStoreHealth() {
  const s3 = readS3Config();
  return s3
    ? { ok: true, mode: 's3-r2', bucket: s3.bucket, region: s3.region, cdnConfigured: Boolean(s3.publicUrl) }
    : { ok: true, mode: 'local-disk', dir: path.basename(LOCAL_ROOT), cdnConfigured: false };
}

function sanitizeKey(key) {
  const clean = String(key || '').replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!clean || clean.includes('..') || /[\u0000-\u001f]/.test(clean)) {
    throw new Error('Invalid object storage key');
  }
  return clean;
}

function localPathFor(key) {
  const clean = sanitizeKey(key);
  const full = path.resolve(LOCAL_ROOT, clean);
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new Error('Object path traversal rejected');
  return full;
}

function signS3Request(cfg, method, key, bodyBuf = Buffer.alloc(0), contentType = '') {
  const cleanKey = sanitizeKey(key);
  const encodedKey = cleanKey.split('/').map(rfc3986).join('/');
  const u = new URL(cfg.endpoint);
  const host = cfg.pathStyle ? u.host : `${cfg.bucket}.${u.host}`;
  const canonicalUri = cfg.pathStyle
    ? `/${rfc3986(cfg.bucket)}/${encodedKey}`
    : `/${encodedKey}`;
  const targetUrl = `${u.protocol}//${host}${canonicalUri}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(bodyBuf);

  const headers = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  if (contentType) headers['content-type'] = contentType;

  const sortedKeys = Object.keys(headers).sort();
  const canonicalHeaders = sortedKeys.map(k => `${k}:${String(headers[k]).trim()}\n`).join('');
  const signedHeaders = sortedKeys.join(';');
  const canonicalRequest = [method, canonicalUri, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');

  const scope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');

  const kDate = hmac('AWS4' + cfg.secretAccessKey, dateStamp);
  const kRegion = hmac(kDate, cfg.region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const fetchHeaders = { ...headers };
  delete fetchHeaders.host;
  fetchHeaders.Authorization = `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  return { url: targetUrl, headers: fetchHeaders };
}

export function publicUrlFor(key) {
  const s3 = readS3Config();
  if (!s3?.publicUrl) return null;
  const encodedKey = sanitizeKey(key).split('/').map(rfc3986).join('/');
  return `${s3.publicUrl}/${encodedKey}`;
}

export async function putObject(key, buffer, contentType = 'application/octet-stream') {
  const cleanKey = sanitizeKey(key);
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  const s3 = readS3Config();
  if (s3) {
    const signed = signS3Request(s3, 'PUT', cleanKey, buf, contentType);
    const r = await fetch(signed.url, {
      method: 'PUT',
      headers: signed.headers,
      body: buf,
      signal: AbortSignal.timeout(60_000),
    });
    if (!r.ok) {
      const msg = await r.text().catch(() => '');
      throw new Error(`ObjectStore PUT failed (${r.status}): ${msg.slice(0, 180)}`);
    }
    return { key: cleanKey, mode: 's3-r2', size: buf.length, publicUrl: publicUrlFor(cleanKey) };
  }

  const dest = localPathFor(cleanKey);
  await mkdir(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(tmp, buf);
  await rename(tmp, dest);
  return { key: cleanKey, mode: 'local-disk', size: buf.length, localPath: dest, publicUrl: null };
}

export async function getObject(key) {
  const cleanKey = sanitizeKey(key);
  const s3 = readS3Config();
  if (s3) {
    const signed = signS3Request(s3, 'GET', cleanKey);
    const r = await fetch(signed.url, { method: 'GET', headers: signed.headers, signal: AbortSignal.timeout(45_000) });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`ObjectStore GET failed (${r.status})`);
    return {
      buffer: Buffer.from(await r.arrayBuffer()),
      contentType: r.headers.get('content-type') || 'application/octet-stream',
      mode: 's3-r2',
    };
  }
  try {
    const full = localPathFor(cleanKey);
    const buffer = await readFile(full);
    return { buffer, contentType: 'application/octet-stream', mode: 'local-disk', localPath: full };
  } catch {
    return null;
  }
}

export async function headObject(key) {
  const cleanKey = sanitizeKey(key);
  const s3 = readS3Config();
  if (s3) {
    const signed = signS3Request(s3, 'HEAD', cleanKey);
    const r = await fetch(signed.url, { method: 'HEAD', headers: signed.headers, signal: AbortSignal.timeout(10_000) });
    if (r.status === 404) return null;
    if (!r.ok) return null;
    return { size: Number(r.headers.get('content-length') || 0), mode: 's3-r2' };
  }
  try {
    const st = await stat(localPathFor(cleanKey));
    return st.isFile() ? { size: st.size, mode: 'local-disk' } : null;
  } catch {
    return null;
  }
}

export async function deleteObject(key) {
  const cleanKey = sanitizeKey(key);
  const s3 = readS3Config();
  if (s3) {
    const signed = signS3Request(s3, 'DELETE', cleanKey);
    const r = await fetch(signed.url, { method: 'DELETE', headers: signed.headers, signal: AbortSignal.timeout(15_000) });
    return r.ok || r.status === 404;
  }
  await rm(localPathFor(cleanKey), { force: true }).catch(() => {});
  return true;
}
