// Edge TTS Service (DEFAULT Engine for Web & Desktop App) with RAM + Disk Caching & Health Probe.
// Wraps the persistent Python `edge-tts-daemon.py` + `lib/builtin-tts.js` (30 character archetypes + Google Translate emergency fallback).
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dbGetKv } from './shared-db.js';
import { scopedKvKey } from './request-ctx.js';
import {
  getEdgeWordTimings,
  prewarmEdgeDaemon,
  shutdownEdgeDaemon,
  speakBuiltinUnlimitedTts,
  stripEmotionTagsAndExtractProsody,
  VOICE_PROFILES,
} from './builtin-tts.js';

export { getEdgeWordTimings, prewarmEdgeDaemon, shutdownEdgeDaemon, speakBuiltinUnlimitedTts, stripEmotionTagsAndExtractProsody, VOICE_PROFILES };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KV_DICT_KEY = 'tts_custom_dict';
const MAX_MEM_BYTES = Math.max(8, Number(process.env.TTS_MEM_CACHE_MB) || 64) * 1024 * 1024;
const resolveCacheRoot = () => (process.env.KAS_CACHE_DIR ? path.resolve(process.env.KAS_CACHE_DIR) : path.join(ROOT, 'cache'));
export const EDGE_CACHE_DIR = path.join(resolveCacheRoot(), 'tts');

const memCache = new Map(); // cacheKey -> { buffer, contentType, engineUsed }
let memBytes = 0;

function memSet(key, entry) {
  const prev = memCache.get(key);
  if (prev) { memCache.delete(key); memBytes -= prev.buffer.length; }
  const sz = entry?.buffer?.length || 0;
  if (sz > MAX_MEM_BYTES * 0.25) return;
  while (memBytes + sz > MAX_MEM_BYTES && memCache.size > 0) {
    const oldest = memCache.keys().next().value;
    const oe = memCache.get(oldest);
    memCache.delete(oldest);
    memBytes -= oe?.buffer?.length || 0;
  }
  memCache.set(key, entry);
  memBytes += sz;
}

function loadCustomDict() {
  try {
    const d = dbGetKv(scopedKvKey(KV_DICT_KEY));
    return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {};
  } catch {
    return {};
  }
}

export function isVoxCpmRequest(payload = {}) {
  return String(payload?.provider || '').trim().toLowerCase() === 'voxcpm';
}

export function computeEdgeCacheKey(payload = {}) {
  const dict = payload.customDict || loadCustomDict();
  const dictSig = dict && Object.keys(dict).length
    ? crypto.createHash('sha1').update(JSON.stringify(dict)).digest('hex').slice(0, 12)
    : '';
  const data = {
    engine: 'edge-v1',
    text: String(payload.text || '').trim(),
    voice: String(payload.voice || 'Aoede').trim(),
    isNarrator: Boolean(payload.isNarrator),
    stylePrompt: payload.isNarrator ? '' : String(payload.stylePrompt || payload.emotionStyle || '').trim(),
    rateOffset: Number(payload.rateOffset) || 0,
    pitchOffset: Number(payload.pitchOffset) || 0,
    lang: String(payload.languageCode || 'km-KH').trim(),
    dictSig,
  };
  return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 32);
}

function edgeCacheFile(key) {
  return path.join(EDGE_CACHE_DIR, `${key}.mp3`);
}

export async function tryReadEdgeTtsCache(payload = {}) {
  const key = computeEdgeCacheKey(payload);
  const mem = memCache.get(key);
  if (mem) return { ...mem, cacheKey: key };
  const fp = edgeCacheFile(key);
  try {
    const st = await stat(fp);
    if (!st.isFile() || st.size <= 200) return null;
    const buffer = await readFile(fp);
    const entry = { buffer, contentType: 'audio/mpeg', engineUsed: 'builtin-neural:cache', ext: 'mp3' };
    memSet(key, entry);
    return { ...entry, cacheKey: key };
  } catch {
    return null;
  }
}

async function writeEdgeDiskCache(key, buffer, engineUsed) {
  try {
    await mkdir(EDGE_CACHE_DIR, { recursive: true });
    const fp = edgeCacheFile(key);
    const tmp = `${fp}.${process.pid}.part`;
    await writeFile(tmp, buffer);
    await rename(tmp, fp);
    memSet(key, { buffer, contentType: 'audio/mpeg', engineUsed, ext: 'mp3' });
  } catch { /* non-fatal cache write error */ }
}

const inFlightEdge = new Map(); // cacheKey -> Promise (single-flight deduplication for repeated phrases!)

export async function speakEdgeTts(payload = {}) {
  const useCache = payload.useCache !== false && payload.use_cache !== false;
  const customDict = payload.customDict || loadCustomDict();
  const fullPayload = { ...payload, customDict };
  const cacheKey = computeEdgeCacheKey(fullPayload);

  if (useCache) {
    const hit = await tryReadEdgeTtsCache(fullPayload);
    if (hit) {
      return {
        buffer: hit.buffer,
        contentType: 'audio/mpeg',
        ext: 'mp3',
        cacheKey,
        cacheable: true,
        fallbackUsed: false,
        engineUsed: hit.engineUsed,
      };
    }
    const existing = inFlightEdge.get(cacheKey);
    if (existing) return existing;
  }

  const task = (async () => {
    const out = await speakBuiltinUnlimitedTts(fullPayload);
    const cacheable = out.cacheable !== false;
    if (useCache && cacheable && out.buffer?.length > 200) {
      // Non-blocking cache write keeps response latency minimal!
      writeEdgeDiskCache(cacheKey, out.buffer, out.engineUsed).catch(() => {});
      memSet(cacheKey, { buffer: out.buffer, contentType: 'audio/mpeg', engineUsed: out.engineUsed, ext: 'mp3' });
    }
    return {
      buffer: out.buffer,
      contentType: out.contentType || 'audio/mpeg',
      ext: out.ext || 'mp3',
      cacheKey: cacheable ? cacheKey : null,
      cacheable,
      fallbackUsed: !cacheable,
      engineUsed: out.engineUsed || 'builtin-neural',
    };
  })();

  if (useCache) {
    inFlightEdge.set(cacheKey, task);
    task.finally(() => { if (inFlightEdge.get(cacheKey) === task) inFlightEdge.delete(cacheKey); }).catch(() => {});
  }
  return task;
}

function runCheckCmd(bin, args) {
  return new Promise(resolve => {
    execFile(bin, args, { timeout: 3500, windowsHide: true }, (err, stdout, stderr) => {
      if (err) return resolve({ ok: false, detail: err.code === 'ENOENT' ? 'not found' : 'unavailable' });
      const line = String(stdout || stderr || '').split(/\r?\n/)[0].trim().slice(0, 72);
      resolve({ ok: true, detail: line || 'OK' });
    });
  });
}

let healthCache = { at: 0, value: null };
export async function probeEdgeTtsHealth({ force = false } = {}) {
  if (!force && healthCache.value && Date.now() - healthCache.at < 15_000) return healthCache.value;
  const pyBin = process.env.PYTHON_BIN || 'python';
  const embedded = process.env.KAS_EDGE_TTS_EMBEDDED === '1';
  const [py, edgePkg, ffmpeg] = await Promise.all([
    runCheckCmd(pyBin, ['--version']),
    embedded
      ? Promise.resolve({ ok: true, detail: 'embedded' })
      : runCheckCmd(pyBin, ['-c', 'import edge_tts; print("edge-tts " + getattr(edge_tts, "__version__", "ok"))']),
    runCheckCmd(process.env.FFMPEG_BIN || 'ffmpeg', ['-version']),
  ]);
  const value = {
    ok: edgePkg.ok,
    ready: edgePkg.ok,
    provider: 'edge',
    engine: 'edge-tts',
    python: py,
    edgeTts: edgePkg,
    ffmpeg,
    recommendedConcurrency: edgePkg.ok ? Math.min(32, Math.max(8, Number(process.env.EDGE_CONCURRENCY) || 24)) : 4,
    voices: [
      { id: 'Aoede', label: '👩 ស្រីមុំ (km-KH-SreymomNeural)' },
      { id: 'Charon', label: '👨 ពិសិដ្ឋ (km-KH-PisethNeural)' },
    ],
    detail: edgePkg.ok
      ? `Edge TTS (${edgePkg.detail}) · km-KH-SreymomNeural / PisethNeural`
      : 'edge-tts មិនទាន់ដំឡើង (ប្រើ Google Translate fallback បណ្តោះអាសន្ន)',
  };
  healthCache = { at: Date.now(), value };
  return value;
}

const sendJson = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};

async function readJson(req, limit = 8_000_000) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export async function handleEdgeTts(req, res, p) {
  if (!p.startsWith('/api/edge-tts/')) return false;
  const sub = p.slice('/api/edge-tts'.length);

  if (req.method === 'GET' && sub === '/status') {
    const h = await probeEdgeTtsHealth();
    if (h.ok) prewarmEdgeDaemon();
    return sendJson(res, 200, {
      ok: true,
      online: true, // Google Translate emergency fallback keeps service usable even if edge-tts is absent
      edgeReady: h.ok,
      engine: 'edge-tts',
      provider: 'edge',
      mode: 'edge',
      recommendedConcurrency: h.recommendedConcurrency,
      voices: h.voices,
      detail: h.detail,
    }), true;
  }
  if (req.method === 'GET' && sub === '/health') {
    const h = await probeEdgeTtsHealth({ force: true });
    return sendJson(res, 200, {
      ok: h.ok,
      node: process.version,
      platform: process.platform,
      ffmpeg: h.ffmpeg,
      python: h.python,
      edgeTts: h.edgeTts,
      tts: { ready: h.ready, detail: h.detail },
    }), true;
  }
  if (req.method === 'GET' && sub.startsWith('/cached/')) {
    const key = sub.slice('/cached/'.length).replace(/[^a-f0-9]/gi, '').slice(0, 64);
    const mem = memCache.get(key);
    if (mem) {
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': mem.buffer.length, 'Cache-Control': 'public, max-age=3600', 'X-TTS-Engine': mem.engineUsed, 'X-TTS-Provider': 'edge' });
      res.end(mem.buffer);
      return true;
    }
    const fp = edgeCacheFile(key);
    if (!existsSync(fp)) return sendJson(res, 404, { error: 'cache miss' }), true;
    const buffer = await readFile(fp);
    res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': buffer.length, 'Cache-Control': 'public, max-age=3600', 'X-TTS-Engine': 'builtin-neural:cache', 'X-TTS-Provider': 'edge' });
    res.end(buffer);
    return true;
  }
  if (req.method === 'POST' && sub === '/batch-synth') {
    const b = await readJson(req, 12_000_000);
    const items = Array.isArray(b.items) ? b.items.slice(0, 48) : [];
    const customDict = loadCustomDict();
    prewarmEdgeDaemon();
    const results = await Promise.all(items.map(async it => {
      if (!it || !String(it.text || '').trim()) return { ok: false, error: 'empty_text' };
      try {
        const out = await speakEdgeTts({ ...it, customDict });
        return {
          ok: true,
          b64: out.buffer.toString('base64'),
          engineUsed: out.engineUsed,
          cacheKey: out.cacheKey || null,
          fallbackUsed: Boolean(out.fallbackUsed),
        };
      } catch (e) {
        return { ok: false, error: e?.message || 'edge_batch_item_failed' };
      }
    }));
    return sendJson(res, 200, { ok: true, results }), true;
  }
  if (req.method === 'POST' && sub === '/cache-batch') {
    const b = await readJson(req);
    const items = Array.isArray(b.items) ? b.items : [];
    const customDict = loadCustomDict();
    const checks = await Promise.all(items.map(async (it, i) => {
      const k = computeEdgeCacheKey({ ...it, customDict });
      if (memCache.has(k)) return i;
      const st = await stat(edgeCacheFile(k)).catch(() => null);
      return (st?.isFile() && st.size > 200) ? i : -1;
    }));
    return sendJson(res, 200, { hits: checks.filter(i => i >= 0) }), true;
  }
  if (req.method === 'GET' && sub === '/cache-info') {
    let files = 0, bytes = 0;
    const list = await readdir(EDGE_CACHE_DIR).catch(() => []);
    for (const name of list) {
      if (!/\.(mp3|wav|ogg|m4a)$/i.test(name)) continue;
      const st = await stat(path.join(EDGE_CACHE_DIR, name)).catch(() => null);
      if (st?.isFile()) { files++; bytes += st.size; }
    }
    return sendJson(res, 200, {
      ramMB: Number((memBytes / 1e6).toFixed(2)),
      ramEntries: memCache.size,
      edge: { files, bytes, mb: Number((bytes / 1e6).toFixed(2)) },
      totalFiles: files,
      totalMB: Number(((bytes + memBytes) / 1e6).toFixed(2)),
    }), true;
  }
  if (req.method === 'POST' && sub === '/cache-clear') {
    let removed = 0, freedBytes = memBytes;
    memCache.clear();
    memBytes = 0;
    const list = await readdir(EDGE_CACHE_DIR).catch(() => []);
    for (const name of list) {
      const fp = path.join(EDGE_CACHE_DIR, name);
      const st = await stat(fp).catch(() => null);
      if (st?.isFile()) { await unlink(fp).catch(() => {}); removed++; freedBytes += st.size; }
    }
    return sendJson(res, 200, { ok: true, removed, freedMB: Number((freedBytes / 1e6).toFixed(2)) }), true;
  }
  if (req.method === 'POST' && sub === '/word-timings') {
    try {
      const b = await readJson(req);
      const resWords = await getEdgeWordTimings({ ...b, customDict: loadCustomDict() });
      return sendJson(res, 200, resWords), true;
    } catch (e) {
      return sendJson(res, 502, { error: e.message || 'edge word timings failed', words: [] }), true;
    }
  }
  return sendJson(res, 404, { error: 'not found' }), true;
}
