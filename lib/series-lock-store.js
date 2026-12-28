// Shared Persistent Store for Locked Series Casts (/api/series-locks).
// Backed by SQLite WAL (shared across ALL cluster workers & survives restarts) + optional Redis L2 cache.
// Backward-compatible with existing GET/POST/DELETE routes; adds PATCH & POST /import for full modal management.
import {
  dbDeleteSeriesLock,
  dbGetSeriesLock,
  dbListSeriesLocks,
  dbUpsertSeriesLock,
  migrateLegacyJsonOnce,
} from './shared-db.js';
import { redisDel, redisGetText, redisSetText } from './redis-cache.js';
import { getRequestCtx, sanitizeUserScopeId } from './request-ctx.js';

const REDIS_KEY = 'kas:series-locks:all';

function activeOwnerKey() {
  const ctx = getRequestCtx();
  if (!ctx.isolatePerUser || !ctx.userId) return null;
  const uid = sanitizeUserScopeId(ctx.userId);
  return uid && uid !== 'local' && uid !== 'api-key' ? uid : null;
}

function redisKeyFor(ownerKey) {
  return ownerKey ? `${REDIS_KEY}:${ownerKey}` : REDIS_KEY;
}

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};

async function readBody(req, limit = 2_000_000) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

async function loadAll(ownerKey) {
  await migrateLegacyJsonOnce();
  const rKey = redisKeyFor(ownerKey);
  const cached = await redisGetText(rKey);
  if (cached) {
    try { return JSON.parse(cached); } catch { /* fall through */ }
  }
  const all = dbListSeriesLocks({ ownerKey });
  redisSetText(rKey, JSON.stringify(all), 60).catch(() => {});
  return all;
}

async function bustCache(ownerKey) {
  await redisDel(redisKeyFor(ownerKey)).catch(() => {});
}

export async function handleSeriesLocks(req, res, p) {
  if (!p.startsWith('/api/series-locks')) return false;
  const ownerKey = activeOwnerKey();
  try {
    await migrateLegacyJsonOnce();
    if (req.method === 'GET' && p === '/api/series-locks') {
      return json(res, 200, { locks: await loadAll(ownerKey) }), true;
    }
    if (req.method === 'POST' && p === '/api/series-locks/import') {
      const b = await readBody(req, 4_000_000);
      const source = Array.isArray(b.locks)
        ? b.locks
        : (b.locks && typeof b.locks === 'object' ? Object.entries(b.locks).map(([id, v]) => ({ ...v, id: v?.id || id })) : []);
      if (!source.length) return json(res, 400, { error: 'No series locks found to import' }), true;
      let imported = 0;
      for (const item of source.slice(0, 300)) {
        if (!item || typeof item !== 'object') continue;
        const id = String(item.id || '').trim().slice(0, 120);
        if (!id) continue;
        dbUpsertSeriesLock({
          id,
          titleKm: item.titleKm || item.title_km || '',
          titleEn: item.titleEn || item.title_en || '',
          locked: item.locked !== false,
          cast: item.cast && typeof item.cast === 'object' ? item.cast : {},
          ownerKey: ownerKey || '',
          updatedAt: Number(item.updatedAt) || Date.now(),
        });
        imported++;
      }
      await bustCache(ownerKey);
      return json(res, 200, { ok: true, imported, locks: dbListSeriesLocks({ ownerKey }) }), true;
    }
    if (req.method === 'POST' && p === '/api/series-locks') {
      const b = await readBody(req);
      const id = String(b.id || '').trim().slice(0, 120);
      if (!id) return json(res, 400, { error: 'Missing series id' }), true;
      const lock = dbUpsertSeriesLock({
        id,
        titleKm: b.titleKm,
        titleEn: b.titleEn,
        locked: b.locked !== false,
        cast: b.cast,
        ownerKey: ownerKey || '',
        updatedAt: Date.now(),
      });
      await bustCache(ownerKey);
      return json(res, 200, { ok: true, lock }), true;
    }
    if (req.method === 'PATCH' && p.startsWith('/api/series-locks/')) {
      const id = decodeURIComponent(p.slice('/api/series-locks/'.length));
      const existing = dbGetSeriesLock(id, { ownerKey });
      if (!existing) return json(res, 404, { error: 'Series lock not found' }), true;
      const b = await readBody(req);
      const lock = dbUpsertSeriesLock({
        ...existing,
        id,
        titleKm: b.titleKm !== undefined ? b.titleKm : existing.titleKm,
        titleEn: b.titleEn !== undefined ? b.titleEn : existing.titleEn,
        locked: b.locked !== undefined ? Boolean(b.locked) : existing.locked,
        cast: b.cast && typeof b.cast === 'object' ? b.cast : existing.cast,
        ownerKey: ownerKey || '',
        updatedAt: Date.now(),
      });
      await bustCache(ownerKey);
      return json(res, 200, { ok: true, lock }), true;
    }
    if (req.method === 'DELETE' && p.startsWith('/api/series-locks/')) {
      const id = decodeURIComponent(p.slice('/api/series-locks/'.length));
      const deleted = dbDeleteSeriesLock(id, { ownerKey });
      await bustCache(ownerKey);
      return json(res, 200, { ok: true, deleted }), true;
    }
    return json(res, 405, { error: 'method' }), true;
  } catch (e) {
    return json(res, 400, { error: e.message || 'series-lock error' }), true;
  }
}
