// High-Concurrency Performance & Production Scaling Layer for Khmer Animator AI Studio.
// Provides:
//   1. Bounded LRU in-memory static cache with pre-compressed Brotli & Gzip variants (zero blocking disk I/O after warm-up).
//   2. Strong ETags + 304 Not Modified + smart Cache-Control headers.
//   3. Sliding-window rate limiting + concurrency queueing for heavy AI/TTS endpoints.
//   4. Configurable remote/internet hosting (ALLOW_REMOTE=1, PUBLIC_HOSTS=...) with security headers & /api/health.
//   5. HTTP keep-alive tuning for 100–10,000+ concurrent browser tabs/connections.
import http from 'node:http';
import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { brotliCompress, gzip, constants as zlibConst } from 'node:zlib';
import { promisify } from 'node:util';
import os from 'node:os';

import { sharedDbHealth } from './shared-db.js';
import { objectStoreHealth } from './object-store.js';
import { redisHealth } from './redis-cache.js';
import { authHealth } from './auth.js';
import { jobQueueStats } from './job-queue.js';

const gzipAsync = promisify(gzip);
const brotliAsync = promisify(brotliCompress);

const MAX_CACHE_BYTES = Math.max(16, Number(process.env.STATIC_CACHE_MB) || 128) * 1024 * 1024;
const MAX_SINGLE_FILE = Math.max(1, Number(process.env.STATIC_MAX_FILE_MB) || 6) * 1024 * 1024;
const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.srt', '.xml']);
const IMMUTABLE_PREFIXES = ['/vendor/'];

const staticCache = new Map(); // absPath -> { mtimeMs, size, etag, raw, gz, br, type, cacheControl, bytes }
const inflightReads = new Map();
let cacheBytes = 0;

function evictIfNeeded(need) {
  while (cacheBytes + need > MAX_CACHE_BYTES && staticCache.size > 0) {
    const oldestKey = staticCache.keys().next().value;
    const item = staticCache.get(oldestKey);
    staticCache.delete(oldestKey);
    if (item) cacheBytes -= item.bytes;
  }
}

export function isHostAllowed(host) {
  if (!host) return false;
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) return true;
  if (process.env.ALLOW_REMOTE === '1' || process.env.ALLOW_REMOTE === 'true') {
    const list = (process.env.PUBLIC_HOSTS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    if (!list.length) return true;
    const bare = host.toLowerCase().replace(/:\d+$/, '');
    return list.some(h => bare === h || (h.startsWith('*.') && bare.endsWith(h.slice(1))));
  }
  return false;
}

export function requestOriginAllowed(req, host) {
  if (req.method === 'GET' || req.method === 'HEAD' || !req.headers.origin) return true;
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const origin = req.headers.origin.toLowerCase();
  const h = String(host || '').toLowerCase();
  if (origin === `http://${h}` || origin === `https://${h}` || origin === `${proto}://${h}`) return true;
  if (process.env.ALLOW_REMOTE === '1' || process.env.ALLOW_REMOTE === 'true') {
    const allowed = (process.env.PUBLIC_ORIGINS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    if (allowed.includes(origin)) return true;
  }
  return false;
}

export function applySecurityHeaders(res, req = null) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Worker-Pid', String(process.pid));
  const proto = req ? String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() : '';
  if (proto === 'https' || req?.socket?.encrypted) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

export function tuneHttpServer(server) {
  http.globalAgent.maxSockets = Math.max(http.globalAgent.maxSockets || 50, 512);
  server.keepAliveTimeout = Number(process.env.KEEP_ALIVE_MS) || 65_000;
  server.headersTimeout = Math.max(server.keepAliveTimeout + 1000, 66_000);
  server.requestTimeout = Number(process.env.REQUEST_TIMEOUT_MS) || 300_000;
  server.maxRequestsPerSocket = 0; // unlimited HTTP keep-alive reuse per socket
  return server;
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd && (process.env.ALLOW_REMOTE === '1' || process.env.ALLOW_REMOTE === 'true')) {
    return String(fwd).split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'local';
}

// Lightweight sliding-window rate limiter (per IP + route bucket)
const rateBuckets = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets) if (now - v.reset > 120_000) rateBuckets.delete(k);
}, 60_000).unref?.();

export function checkRateLimit(req, bucket, { max = 120, windowMs = 60_000 } = {}) {
  const ip = clientIp(req);
  const isLocal = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  const isDesktop = process.env.KAS_RUNTIME_MODE === 'python-desktop';
  if (bucket === 'tts' && (isLocal || isDesktop)) {
    // Local / Desktop TTS is already bounded by ConcurrencyGate; never fail long 500+ line stories with 429!
    return true;
  }
  if (isLocal) {
    // Generous ceiling locally so 100+ local tabs never hit false 429s
    max = Math.max(max * 10, 1200);
  }
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  let b = rateBuckets.get(key);
  if (!b || now - b.reset >= windowMs) {
    b = { count: 0, reset: now };
    rateBuckets.set(key, b);
  }
  b.count++;
  return b.count <= max;
}

// Bounded async concurrency gate for expensive server endpoints
export class ConcurrencyGate {
  constructor(limit, maxQueue = 200) {
    this.limit = Math.max(1, limit);
    this.maxQueue = maxQueue;
    this.active = 0;
    this.queue = [];
  }
  async run(fn) {
    if (this.active >= this.limit) {
      if (this.queue.length >= this.maxQueue) {
        const err = new Error('Server busy: too many concurrent jobs, please retry shortly');
        err.statusCode = 503;
        throw err;
      }
      await new Promise((resolve, reject) => this.queue.push({ resolve, reject }));
    }
    this.active++;
    try { return await fn(); }
    finally {
      this.active--;
      const next = this.queue.shift();
      if (next) next.resolve();
    }
  }
  stats() { return { active: this.active, queued: this.queue.length, limit: this.limit }; }
}

export const ttsGate = new ConcurrencyGate(Number(process.env.TTS_CONCURRENCY) || 32, 600);
export const voxcpmGate = new ConcurrencyGate(Number(process.env.VOXCPM_CONCURRENCY) || 2, 60);
export const storyGate = new ConcurrencyGate(Number(process.env.STORY_CONCURRENCY) || 8, 160);

let stats = { hits: 0, misses: 0, revalidations: 0, requests: 0, startedAt: Date.now() };

export function healthPayload() {
  const mem = process.memoryUsage();
  return {
    ok: true,
    pid: process.pid,
    uptimeSec: Math.round((Date.now() - stats.startedAt) / 1000),
    node: process.version,
    cpus: os.cpus().length,
    loadAvg: os.loadavg().map(n => Number(n.toFixed(2))),
    memoryMB: {
      rss: Number((mem.rss / 1e6).toFixed(1)),
      heapUsed: Number((mem.heapUsed / 1e6).toFixed(1)),
      staticCache: Number((cacheBytes / 1e6).toFixed(2)),
    },
    cacheEntries: staticCache.size,
    cacheHits: stats.hits,
    cacheMisses: stats.misses,
    revalidations304: stats.revalidations,
    requests: stats.requests,
    queues: { tts: ttsGate.stats(), voxcpm: voxcpmGate.stats(), story: storyGate.stats(), bgJobs: jobQueueStats() },
    sharedDb: sharedDbHealth(),
    objectStore: objectStoreHealth(),
    redis: redisHealth(),
    auth: authHealth(),
    remoteEnabled: process.env.ALLOW_REMOTE === '1' || process.env.ALLOW_REMOTE === 'true',
  };
}

function cacheControlFor(urlPath, ext) {
  if (IMMUTABLE_PREFIXES.some(px => urlPath.startsWith(px)) || ext === '.woff2') {
    return 'public, max-age=31536000, immutable';
  }
  if (ext === '.html') return 'public, max-age=0, must-revalidate';
  if (['.js', '.mjs', '.css', '.svg', '.png', '.jpg', '.webp'].includes(ext)) {
    const isProd = process.env.NODE_ENV === 'production' || process.env.ALLOW_REMOTE === '1' || process.env.ALLOW_REMOTE === 'true';
    // Local dev: always revalidate via ETag (instant 304) so Chrome never runs stale JS/CSS after updates!
    return isProd ? 'public, max-age=600, stale-while-revalidate=86400' : 'no-cache';
  }
  return 'no-cache';
}

async function loadCachedAsset(file, urlPath, typeMap) {
  const s = await stat(file).catch(() => null);
  if (!s?.isFile()) return null;
  if (s.size > MAX_SINGLE_FILE) return { tooLarge: true, size: s.size };

  const prev = staticCache.get(file);
  if (prev && prev.mtimeMs === s.mtimeMs && prev.size === s.size) {
    // Refresh LRU position
    staticCache.delete(file);
    staticCache.set(file, prev);
    stats.hits++;
    return prev;
  }

  // Single-flight deduplication: 100 concurrent cold requests read disk ONLY ONCE
  const existing = inflightReads.get(file);
  if (existing) { stats.hits++; return existing; }

  stats.misses++;
  const promise = (async () => {
    const ext = path.extname(file).toLowerCase();
    const raw = await readFile(file);
    const hash = createHash('sha1').update(raw).digest('base64url').slice(0, 16);
    const etag = `"${hash}-${raw.length.toString(36)}"`;
    const type = typeMap[ext] || 'application/octet-stream';
    let gz = null, br = null;
    if (COMPRESSIBLE.has(ext) && raw.length >= 1024) {
      [gz, br] = await Promise.all([
        gzipAsync(raw, { level: 6 }).catch(() => null),
        brotliAsync(raw, { params: { [zlibConst.BROTLI_PARAM_QUALITY]: 5 } }).catch(() => null),
      ]);
    }
    const bytes = raw.length + (gz?.length || 0) + (br?.length || 0);
    const entry = {
      mtimeMs: s.mtimeMs,
      size: s.size,
      etag,
      raw,
      gz,
      br,
      type,
      cacheControl: cacheControlFor(urlPath, ext),
      bytes,
    };
    if (prev) { staticCache.delete(file); cacheBytes -= prev.bytes; }
    evictIfNeeded(bytes);
    staticCache.set(file, entry);
    cacheBytes += bytes;
    return entry;
  })();

  inflightReads.set(file, promise);
  try { return await promise; }
  finally { inflightReads.delete(file); }
}

// Fast non-blocking static file responder. Returns true if served from cache / 304, false to fall back to streaming.
export async function tryServeCached(req, res, file, urlPath, typeMap, extra = {}) {
  stats.requests++;
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  if (req.headers.range) return false; // Range requests stream directly via sendFile

  const entry = await loadCachedAsset(file, urlPath, typeMap).catch(() => null);
  if (!entry || entry.tooLarge) return false;

  const baseHeaders = {
    'Content-Type': entry.type,
    'Cache-Control': entry.cacheControl,
    'CDN-Cache-Control': entry.cacheControl.includes('immutable') ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
    'ETag': entry.etag,
    'Vary': 'Accept-Encoding',
    'Accept-Ranges': 'bytes',
    ...extra,
  };

  if (req.headers['if-none-match'] === entry.etag) {
    stats.revalidations++;
    res.writeHead(304, baseHeaders);
    res.end();
    return true;
  }

  const ae = String(req.headers['accept-encoding'] || '');
  let payload = entry.raw;
  if (entry.br && /\bbr\b/.test(ae)) {
    payload = entry.br;
    baseHeaders['Content-Encoding'] = 'br';
  } else if (entry.gz && /\bgzip\b/.test(ae)) {
    payload = entry.gz;
    baseHeaders['Content-Encoding'] = 'gzip';
  }
  baseHeaders['Content-Length'] = payload.length;
  res.writeHead(200, baseHeaders);
  res.end(req.method === 'HEAD' ? undefined : payload);
  return true;
}

export function clearStaticCache() {
  staticCache.clear();
  cacheBytes = 0;
}
