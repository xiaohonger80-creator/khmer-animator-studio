// Shared Persistent Database Layer (SQLite WAL mode built-in via node:sqlite, zero dependencies).
// Safe across ALL workers in cluster-server.js and survives restarts cleanly.
// Replaces per-worker in-memory Maps (`saved` exports, stale caches, race-prone JSON rewrites).
import { existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DB_PATH = process.env.STUDIO_DB_PATH
  ? path.resolve(process.env.STUDIO_DB_PATH)
  : path.join(ROOT, 'cache', 'studio-shared.db');

let _db = null;

function initSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS exports (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      file_path TEXT,
      storage_key TEXT,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL DEFAULT 0,
      owner_key TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS series_locks (
      id TEXT PRIMARY KEY,
      title_km TEXT NOT NULL DEFAULT '',
      title_en TEXT NOT NULL DEFAULT '',
      locked INTEGER NOT NULL DEFAULT 1,
      cast_json TEXT NOT NULL,
      owner_key TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS custom_assets (
      id TEXT PRIMARY KEY,
      asset_key TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL,
      data_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tts_cache (
      hash TEXT PRIMARY KEY,
      voice TEXT NOT NULL DEFAULT '',
      emo TEXT NOT NULL DEFAULT '',
      ext TEXT NOT NULL DEFAULT 'wav',
      storage_key TEXT NOT NULL,
      size INTEGER NOT NULL DEFAULT 0,
      hits INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      last_used_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tts_cache_used ON tts_cache(last_used_at);

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      status TEXT NOT NULL,
      progress REAL NOT NULL DEFAULT 0,
      message TEXT NOT NULL DEFAULT '',
      payload_json TEXT NOT NULL,
      result_json TEXT,
      error TEXT,
      worker_pid INTEGER,
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 2,
      owner_key TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      finished_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_jobs_status_created ON jobs(status, created_at);

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS tts_leases (
      lease_key TEXT PRIMARY KEY,
      owner TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
  `);

  // Safe additive column migrations for existing databases
  for (const tbl of ['exports', 'series_locks']) {
    const cols = new Set(db.prepare(`PRAGMA table_info(${tbl})`).all().map(c => c.name));
    if (!cols.has('owner_key')) {
      db.exec(`ALTER TABLE ${tbl} ADD COLUMN owner_key TEXT NOT NULL DEFAULT '';`);
    }
  }
  db.exec(`CREATE INDEX IF NOT EXISTS idx_exports_owner_created ON exports(owner_key, created_at DESC);`);
}

export function getSharedDb() {
  if (_db) return _db;
  const targetPath = process.env.STUDIO_DB_PATH ? path.resolve(process.env.STUDIO_DB_PATH) : DB_PATH;
  mkdirSync(path.dirname(targetPath), { recursive: true });
  const db = new DatabaseSync(targetPath);
  initSchema(db);
  _db = db;
  return _db;
}

export function closeSharedDb() {
  if (!_db) return;
  try { _db.close(); } catch { /* ignore */ }
  _db = null;
}

export function sharedDbHealth() {
  try {
    const db = getSharedDb();
    const count = tbl => Number(db.prepare(`SELECT COUNT(*) AS n FROM ${tbl}`).get()?.n || 0);
    return {
      ok: true,
      engine: process.env.DATABASE_URL ? 'sqlite-wal (+DATABASE_URL configured)' : 'sqlite-wal',
      path: path.basename(DB_PATH),
      counts: {
        exports: count('exports'),
        seriesLocks: count('series_locks'),
        customAssets: count('custom_assets'),
        ttsCache: count('tts_cache'),
        jobsPending: Number(db.prepare(`SELECT COUNT(*) AS n FROM jobs WHERE status IN ('queued','running')`).get()?.n || 0),
        sessions: Number(db.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE expires_at > ?`).get(Date.now())?.n || 0),
      },
    };
  } catch (e) {
    return { ok: false, error: e.message || String(e) };
  }
}

// ---------- Atomic Export Registry (replaces `saved` Map in server.js) ----------
export function putExportRecord({ id, name, filePath = null, storageKey = null, mime = 'video/mp4', size = 0, ownerKey = '' }) {
  const db = getSharedDb();
  const eid = id || `exp_${Date.now().toString(36)}_${randomBytes(5).toString('hex')}`;
  const now = Date.now();
  const ok = String(ownerKey || '');
  db.prepare(`
    INSERT INTO exports (id, name, file_path, storage_key, mime, size, owner_key, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      file_path = excluded.file_path,
      storage_key = excluded.storage_key,
      mime = excluded.mime,
      size = excluded.size,
      owner_key = COALESCE(NULLIF(excluded.owner_key, ''), exports.owner_key)
  `).run(eid, String(name || 'video.mp4'), filePath, storageKey, mime, Number(size) || 0, ok, now);
  return { id: eid, name, filePath, storageKey, mime, size: Number(size) || 0, ownerKey: ok, createdAt: now };
}

export function getExportRecord(id, { ownerKey = null } = {}) {
  const r = ownerKey
    ? getSharedDb().prepare(`SELECT * FROM exports WHERE id = ? AND owner_key = ?`).get(String(id || ''), String(ownerKey))
    : getSharedDb().prepare(`SELECT * FROM exports WHERE id = ?`).get(String(id || ''));
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    filePath: r.file_path,
    storageKey: r.storage_key,
    mime: r.mime,
    size: r.size,
    ownerKey: r.owner_key || '',
    createdAt: r.created_at,
  };
}

export function getLatestExportRecord({ ownerKey = null } = {}) {
  const r = ownerKey
    ? getSharedDb().prepare(`SELECT * FROM exports WHERE owner_key = ? ORDER BY created_at DESC LIMIT 1`).get(String(ownerKey))
    : getSharedDb().prepare(`SELECT * FROM exports ORDER BY created_at DESC LIMIT 1`).get();
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    filePath: r.file_path,
    storageKey: r.storage_key,
    mime: r.mime,
    size: r.size,
    ownerKey: r.owner_key || '',
    createdAt: r.created_at,
  };
}

export function listExports(limit = 50, { ownerKey = null, q = '' } = {}) {
  const n = Math.max(1, Math.min(200, Number(limit) || 50));
  const query = String(q || '').trim().toLowerCase();
  const rows = ownerKey
    ? getSharedDb().prepare(`SELECT * FROM exports WHERE owner_key = ? ORDER BY created_at DESC LIMIT ?`).all(String(ownerKey), n)
    : getSharedDb().prepare(`SELECT * FROM exports ORDER BY created_at DESC LIMIT ?`).all(n);
  return rows
    .filter(r => !query || String(r.name || '').toLowerCase().includes(query))
    .map(r => ({
      id: r.id,
      name: r.name,
      filePath: r.file_path,
      storageKey: r.storage_key,
      mime: r.mime,
      size: r.size,
      ownerKey: r.owner_key || '',
      createdAt: r.created_at,
      url: '/exports/' + r.id,
    }));
}

export function deleteExportRecord(id, { ownerKey = null } = {}) {
  const rec = getExportRecord(id, { ownerKey });
  if (!rec) return false;
  const changed = ownerKey
    ? getSharedDb().prepare(`DELETE FROM exports WHERE id = ? AND owner_key = ?`).run(String(id || ''), String(ownerKey)).changes > 0
    : getSharedDb().prepare(`DELETE FROM exports WHERE id = ?`).run(String(id || '')).changes > 0;
  return changed;
}

export function pruneOldExports({ maxAgeDays = 30, maxBytes = 5 * 1024 * 1024 * 1024, unlinkFiles = true } = {}) {
  const db = getSharedDb();
  const rows = db.prepare(`SELECT id, file_path, size, created_at FROM exports ORDER BY created_at DESC`).all();
  const cutoff = Date.now() - maxAgeDays * 86_400_000;
  let totalBytes = 0;
  let removed = 0;
  let freedBytes = 0;
  for (const r of rows) {
    const sz = Number(r.size) || 0;
    const expired = Number(r.created_at) < cutoff;
    const overCap = totalBytes + sz > maxBytes;
    if (expired || overCap) {
      db.prepare(`DELETE FROM exports WHERE id = ?`).run(r.id);
      if (unlinkFiles && r.file_path && existsSync(r.file_path)) {
        try { unlinkSync(r.file_path); } catch { /* ignore */ }
      }
      removed++;
      freedBytes += sz;
    } else {
      totalBytes += sz;
    }
  }
  return { removed, freedBytes };
}

export function backupDatabaseSnapshot({ outDir = null, maxKeep = 3 } = {}) {
  const db = getSharedDb();
  const activeDbPath = process.env.STUDIO_DB_PATH ? path.resolve(process.env.STUDIO_DB_PATH) : DB_PATH;
  const backupDir = outDir || path.join(path.dirname(activeDbPath), 'backups');
  mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outPath = path.join(backupDir, `studio-backup-${stamp}.db`);
  const esc = outPath.replace(/'/g, "''");
  db.exec(`VACUUM INTO '${esc}';`);
  const files = readdirSync(backupDir)
    .filter(n => n.startsWith('studio-backup-') && n.endsWith('.db'))
    .sort()
    .reverse();
  for (const old of files.slice(Math.max(1, maxKeep))) {
    try { unlinkSync(path.join(backupDir, old)); } catch { /* ignore */ }
  }
  return { ok: true, file: outPath, kept: Math.min(files.length, Math.max(1, maxKeep)) };
}

// ---------- Series Locks Shared Store ----------
function rowToLock(r) {
  if (!r) return null;
  let cast = {};
  try { cast = JSON.parse(r.cast_json); } catch { cast = {}; }
  return {
    id: r.id,
    titleKm: r.title_km || '',
    titleEn: r.title_en || '',
    locked: Boolean(r.locked),
    cast,
    updatedAt: r.updated_at,
  };
}

export function dbListSeriesLocks({ ownerKey = null } = {}) {
  const rows = ownerKey
    ? getSharedDb().prepare(`SELECT * FROM series_locks WHERE owner_key = ? ORDER BY updated_at DESC`).all(String(ownerKey))
    : getSharedDb().prepare(`SELECT * FROM series_locks ORDER BY updated_at DESC`).all();
  const out = {};
  for (const r of rows) out[r.id] = rowToLock(r);
  return out;
}

export function dbGetSeriesLock(id, { ownerKey = null } = {}) {
  const row = ownerKey
    ? getSharedDb().prepare(`SELECT * FROM series_locks WHERE id = ? AND owner_key = ?`).get(String(id || ''), String(ownerKey))
    : getSharedDb().prepare(`SELECT * FROM series_locks WHERE id = ?`).get(String(id || ''));
  return rowToLock(row);
}

export function dbUpsertSeriesLock(entry, maxRows = 500) {
  const db = getSharedDb();
  const id = String(entry.id || '').trim().slice(0, 120);
  if (!id) throw new Error('Missing series id');
  const now = Number(entry.updatedAt) || Date.now();
  const ownerKey = String(entry.ownerKey || '');
  const clean = {
    id,
    titleKm: String(entry.titleKm || '').slice(0, 100),
    titleEn: String(entry.titleEn || '').slice(0, 100),
    locked: entry.locked !== false,
    cast: entry.cast && typeof entry.cast === 'object' ? entry.cast : {},
    ownerKey,
    updatedAt: now,
  };
  db.prepare(`
    INSERT INTO series_locks (id, title_km, title_en, locked, cast_json, owner_key, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title_km = excluded.title_km,
      title_en = excluded.title_en,
      locked = excluded.locked,
      cast_json = excluded.cast_json,
      owner_key = COALESCE(NULLIF(excluded.owner_key, ''), series_locks.owner_key),
      updated_at = excluded.updated_at
  `).run(clean.id, clean.titleKm, clean.titleEn, clean.locked ? 1 : 0, JSON.stringify(clean.cast), clean.ownerKey, clean.updatedAt);

  // Trim oldest entries if over maxRows
  const excess = Number(db.prepare(`SELECT COUNT(*) AS n FROM series_locks`).get()?.n || 0) - maxRows;
  if (excess > 0) {
    db.prepare(`DELETE FROM series_locks WHERE id IN (SELECT id FROM series_locks ORDER BY updated_at ASC LIMIT ?)`).run(excess);
  }
  return clean;
}

export function dbDeleteSeriesLock(id, { ownerKey = null } = {}) {
  return ownerKey
    ? getSharedDb().prepare(`DELETE FROM series_locks WHERE id = ? AND owner_key = ?`).run(String(id || ''), String(ownerKey)).changes > 0
    : getSharedDb().prepare(`DELETE FROM series_locks WHERE id = ?`).run(String(id || '')).changes > 0;
}

// ---------- Custom AI Assets Shared Store ----------
export function dbListCustomAssets() {
  return getSharedDb().prepare(`SELECT data_json FROM custom_assets ORDER BY updated_at ASC`).all().map(r => {
    try { return JSON.parse(r.data_json); } catch { return null; }
  }).filter(Boolean);
}

export function dbReplaceAllCustomAssets(list) {
  const db = getSharedDb();
  const now = Date.now();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM custom_assets').run();
    const stmt = db.prepare(`
      INSERT INTO custom_assets (id, asset_key, type, data_json, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const a of list || []) {
      if (!a?.id || !a?.key) continue;
      stmt.run(String(a.id), String(a.key), String(a.type || 'object'), JSON.stringify(a), Number(Date.parse(a.updatedAt || '')) || now);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export function dbUpsertCustomAsset(a) {
  if (!a?.id || !a?.key) return;
  getSharedDb().prepare(`
    INSERT INTO custom_assets (id, asset_key, type, data_json, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      asset_key = excluded.asset_key,
      type = excluded.type,
      data_json = excluded.data_json,
      updated_at = excluded.updated_at
  `).run(String(a.id), String(a.key), String(a.type || 'object'), JSON.stringify(a), Number(Date.parse(a.updatedAt || '')) || Date.now());
}

export function dbDeleteCustomAsset(id) {
  return getSharedDb().prepare(`DELETE FROM custom_assets WHERE id = ?`).run(String(id || '')).changes > 0;
}

// ---------- Generic KV Config Store ----------
export function dbGetKv(key) {
  const r = getSharedDb().prepare(`SELECT value_json FROM kv_store WHERE key = ?`).get(String(key));
  if (!r) return null;
  try { return JSON.parse(r.value_json); } catch { return null; }
}

export function dbSetKv(key, value) {
  getSharedDb().prepare(`
    INSERT INTO kv_store (key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(String(key), JSON.stringify(value), Date.now());
}

// ---------- TTS Hash Cache Index (hash -> text + voice + emo -> disk/R2 storageKey) ----------
export function dbRecordTtsCache({ hash, voice = '', emo = '', ext = 'wav', storageKey, size = 0 }) {
  const now = Date.now();
  getSharedDb().prepare(`
    INSERT INTO tts_cache (hash, voice, emo, ext, storage_key, size, hits, created_at, last_used_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
    ON CONFLICT(hash) DO UPDATE SET
      voice = excluded.voice,
      emo = excluded.emo,
      ext = excluded.ext,
      storage_key = excluded.storage_key,
      size = excluded.size,
      last_used_at = excluded.last_used_at
  `).run(String(hash), String(voice).slice(0, 120), String(emo).slice(0, 40), String(ext).slice(0, 10), String(storageKey), Number(size) || 0, now, now);
}

export function dbGetTtsCache(hash, bumpHit = true) {
  const db = getSharedDb();
  const r = db.prepare(`SELECT * FROM tts_cache WHERE hash = ?`).get(String(hash));
  if (!r) return null;
  if (bumpHit) {
    try { db.prepare(`UPDATE tts_cache SET hits = hits + 1, last_used_at = ? WHERE hash = ?`).run(Date.now(), String(hash)); } catch { /* ignore */ }
  }
  return {
    hash: r.hash,
    voice: r.voice,
    emo: r.emo,
    ext: r.ext,
    storageKey: r.storage_key,
    size: r.size,
    hits: r.hits + (bumpHit ? 1 : 0),
    createdAt: r.created_at,
    lastUsedAt: r.last_used_at,
  };
}

export function dbDeleteTtsCache(hash) {
  return getSharedDb().prepare(`DELETE FROM tts_cache WHERE hash = ?`).run(String(hash)).changes > 0;
}

export function dbTtsCacheStats() {
  const r = getSharedDb().prepare(`SELECT COUNT(*) AS cnt, COALESCE(SUM(size), 0) AS bytes, COALESCE(SUM(hits), 0) AS hits FROM tts_cache`).get();
  return { entries: Number(r?.cnt || 0), bytes: Number(r?.bytes || 0), hits: Number(r?.hits || 0) };
}

// ---------- Persistent Auth Sessions ----------
export function dbPutSession(tokenHash, username, expiresAt) {
  getSharedDb().prepare(`
    INSERT INTO sessions (token_hash, username, created_at, expires_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(token_hash) DO UPDATE SET username = excluded.username, expires_at = excluded.expires_at
  `).run(tokenHash, String(username || 'user'), Date.now(), Number(expiresAt));
}

export function dbGetSession(tokenHash) {
  const r = getSharedDb().prepare(`SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?`).get(tokenHash, Date.now());
  if (!r) return null;
  return { username: r.username, createdAt: r.created_at, expiresAt: r.expires_at };
}

export function dbDeleteSession(tokenHash) {
  getSharedDb().prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
}

export function dbPruneSessions() {
  return getSharedDb().prepare(`DELETE FROM sessions WHERE expires_at <= ?`).run(Date.now()).changes;
}

// ---------- Cross-Worker Distributed TTS Lease (prevents ZeroGPU collisions across cluster workers!) ----------
export function dbTryAcquireLease(leaseKey, owner, ttlMs = 90_000) {
  const db = getSharedDb();
  const now = Date.now();
  const exp = now + Math.max(5_000, Number(ttlMs) || 90_000);
  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db.prepare(`SELECT owner, expires_at FROM tts_leases WHERE lease_key = ?`).get(String(leaseKey));
    if (!row || row.expires_at <= now || row.owner === owner) {
      db.prepare(`
        INSERT INTO tts_leases (lease_key, owner, expires_at)
        VALUES (?, ?, ?)
        ON CONFLICT(lease_key) DO UPDATE SET owner = excluded.owner, expires_at = excluded.expires_at
      `).run(String(leaseKey), String(owner), exp);
      db.exec('COMMIT');
      return true;
    }
    db.exec('COMMIT');
    return false;
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    return false;
  }
}

export function dbRenewLease(leaseKey, owner, ttlMs = 90_000) {
  const exp = Date.now() + Math.max(5_000, Number(ttlMs) || 90_000);
  getSharedDb().prepare(`UPDATE tts_leases SET expires_at = ? WHERE lease_key = ? AND owner = ?`).run(exp, String(leaseKey), String(owner));
}

export function dbReleaseLease(leaseKey, owner) {
  getSharedDb().prepare(`DELETE FROM tts_leases WHERE lease_key = ? AND owner = ?`).run(String(leaseKey), String(owner));
}

// ---------- One-time safe migration from legacy JSON files ----------
let migrated = false;
export async function migrateLegacyJsonOnce() {
  if (migrated) return;
  migrated = true;
  const db = getSharedDb();

  // Migrate series-locks.json if table empty
  try {
    const hasLocks = Number(db.prepare(`SELECT COUNT(*) AS n FROM series_locks`).get()?.n || 0) > 0;
    if (!hasLocks) {
      const legacy = JSON.parse(await readFile(path.join(ROOT, 'custom-assets', 'series-locks.json'), 'utf8'));
      if (legacy && typeof legacy === 'object') {
        for (const [id, v] of Object.entries(legacy)) {
          if (v && typeof v === 'object') dbUpsertSeriesLock({ ...v, id });
        }
      }
    }
  } catch { /* no legacy locks file */ }

  // Migrate assets.json if table empty
  try {
    const hasAssets = Number(db.prepare(`SELECT COUNT(*) AS n FROM custom_assets`).get()?.n || 0) > 0;
    if (!hasAssets) {
      const legacy = JSON.parse(await readFile(path.join(ROOT, 'custom-assets', 'assets.json'), 'utf8'));
      if (Array.isArray(legacy) && legacy.length) dbReplaceAllCustomAssets(legacy);
    }
  } catch { /* no legacy assets file */ }

  // Migrate config.json if kv missing
  try {
    if (!dbGetKv('ai_assets_config')) {
      const cfg = JSON.parse(await readFile(path.join(ROOT, 'custom-assets', 'config.json'), 'utf8'));
      if (cfg && typeof cfg === 'object') dbSetKv('ai_assets_config', cfg);
    }
  } catch { /* no legacy config file */ }
}
