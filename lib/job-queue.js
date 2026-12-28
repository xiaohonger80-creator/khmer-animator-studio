// Persistent Multi-Worker Background Job Queue (SQLite WAL atomic claims).
// Decouples heavy TTS synthesis & MP4/Object-Storage export tasks from HTTP web workers
// so 100+ Chrome tabs remain snappy while background workers crunch jobs safely.
import { randomBytes } from 'node:crypto';
import { getSharedDb } from './shared-db.js';
import { getRequestCtx, sanitizeUserScopeId } from './request-ctx.js';

export const ALLOWED_JOB_TYPES = new Set(['tts', 'tts_voxcpm', 'tts_batch', 'export_upload']);

function currentOwnerKey() {
  const ctx = getRequestCtx();
  if (!ctx.isolatePerUser || !ctx.userId) return null;
  const uid = sanitizeUserScopeId(ctx.userId);
  return uid && uid !== 'local' && uid !== 'api-key' ? uid : null;
}

function rowToJob(r) {
  if (!r) return null;
  let payload = null, result = null;
  try { payload = JSON.parse(r.payload_json); } catch { payload = {}; }
  try { result = r.result_json ? JSON.parse(r.result_json) : null; } catch { result = null; }
  return {
    id: r.id,
    type: r.type,
    status: r.status,
    progress: Number(r.progress) || 0,
    message: r.message || '',
    payload,
    result,
    error: r.error || null,
    workerPid: r.worker_pid || null,
    attempts: r.attempts,
    maxAttempts: r.max_attempts,
    ownerKey: r.owner_key || null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    finishedAt: r.finished_at || null,
  };
}

export function enqueueJob(type, payload = {}, { maxAttempts = 2, ownerKey = null } = {}) {
  if (!ALLOWED_JOB_TYPES.has(type)) throw new Error(`Unsupported job type: ${type}`);
  const db = getSharedDb();
  const id = `job_${Date.now().toString(36)}_${randomBytes(5).toString('hex')}`;
  const now = Date.now();
  db.prepare(`
    INSERT INTO jobs (id, type, status, progress, message, payload_json, max_attempts, owner_key, created_at, updated_at)
    VALUES (?, ?, 'queued', 0, 'Queued', ?, ?, ?, ?, ?)
  `).run(id, type, JSON.stringify(payload || {}), Math.max(1, Math.min(5, Number(maxAttempts) || 2)), ownerKey || null, now, now);
  return getJob(id);
}

export function getJob(id) {
  const r = getSharedDb().prepare(`SELECT * FROM jobs WHERE id = ?`).get(String(id || ''));
  return rowToJob(r);
}

export function listJobs({ status = null, limit = 40, ownerKey = null } = {}) {
  const db = getSharedDb();
  const n = Math.max(1, Math.min(100, Number(limit) || 40));
  let rows;
  if (ownerKey && status) {
    rows = db.prepare(`SELECT * FROM jobs WHERE owner_key = ? AND status = ? ORDER BY created_at DESC LIMIT ?`).all(String(ownerKey), String(status), n);
  } else if (ownerKey) {
    rows = db.prepare(`SELECT * FROM jobs WHERE owner_key = ? ORDER BY created_at DESC LIMIT ?`).all(String(ownerKey), n);
  } else if (status) {
    rows = db.prepare(`SELECT * FROM jobs WHERE status = ? ORDER BY created_at DESC LIMIT ?`).all(String(status), n);
  } else {
    rows = db.prepare(`SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?`).all(n);
  }
  return rows.map(rowToJob);
}

export function jobQueueStats() {
  const rows = getSharedDb().prepare(`SELECT status, COUNT(*) AS n FROM jobs GROUP BY status`).all();
  const counts = { queued: 0, running: 0, done: 0, failed: 0, cancelled: 0 };
  for (const r of rows) counts[r.status] = Number(r.n) || 0;
  return counts;
}

// Atomic cross-process claim using BEGIN IMMEDIATE so two workers NEVER grab the same job!
// Supports optional onlyTypes / excludeTypes so slow VoxCPM jobs run in a separate lane from fast Edge/Google TTS.
export function claimNextJob(workerPid = process.pid, { onlyTypes = null, excludeTypes = null } = {}) {
  const db = getSharedDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    let sql = `SELECT * FROM jobs WHERE status = 'queued'`;
    const params = [];
    if (Array.isArray(onlyTypes) && onlyTypes.length) {
      sql += ` AND type IN (${onlyTypes.map(() => '?').join(',')})`;
      params.push(...onlyTypes);
    }
    if (Array.isArray(excludeTypes) && excludeTypes.length) {
      sql += ` AND type NOT IN (${excludeTypes.map(() => '?').join(',')})`;
      params.push(...excludeTypes);
    }
    sql += ` ORDER BY created_at ASC LIMIT 1`;
    const row = db.prepare(sql).get(...params);
    if (!row) {
      db.exec('COMMIT');
      return null;
    }
    const now = Date.now();
    const res = db.prepare(`
      UPDATE jobs
      SET status = 'running', worker_pid = ?, attempts = attempts + 1, message = 'Running', updated_at = ?
      WHERE id = ? AND status = 'queued'
    `).run(workerPid, now, row.id);
    db.exec('COMMIT');
    if (res.changes !== 1) return null;
    return getJob(row.id);
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    throw e;
  }
}

export function updateJobProgress(id, progress, message = '') {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  getSharedDb().prepare(`
    UPDATE jobs SET progress = ?, message = ?, updated_at = ?
    WHERE id = ? AND status = 'running'
  `).run(p, String(message || '').slice(0, 180), Date.now(), String(id));
}

export function completeJob(id, result = {}) {
  const now = Date.now();
  getSharedDb().prepare(`
    UPDATE jobs
    SET status = 'done', progress = 1, message = 'Completed', result_json = ?, error = NULL, updated_at = ?, finished_at = ?
    WHERE id = ? AND status != 'cancelled'
  `).run(JSON.stringify(result), now, now, String(id));
  return getJob(id);
}

export function failJob(id, errMessage = 'Job failed', retryable = true) {
  const db = getSharedDb();
  const row = db.prepare(`SELECT attempts, max_attempts, status FROM jobs WHERE id = ?`).get(String(id));
  if (!row || row.status === 'cancelled') return getJob(id);
  const now = Date.now();
  const msg = String(errMessage || 'Job failed').slice(0, 500);
  if (retryable && row.attempts < row.max_attempts) {
    db.prepare(`
      UPDATE jobs SET status = 'queued', error = ?, message = 'Retrying', updated_at = ?
      WHERE id = ?
    `).run(msg, now, String(id));
  } else {
    db.prepare(`
      UPDATE jobs SET status = 'failed', error = ?, message = 'Failed', updated_at = ?, finished_at = ?
      WHERE id = ?
    `).run(msg, now, now, String(id));
  }
  return getJob(id);
}

export function cancelJob(id) {
  const now = Date.now();
  const res = getSharedDb().prepare(`
    UPDATE jobs SET status = 'cancelled', message = 'Cancelled', updated_at = ?, finished_at = ?
    WHERE id = ? AND status IN ('queued', 'running')
  `).run(now, now, String(id));
  return { ok: res.changes > 0, job: getJob(id) };
}

// Re-queue jobs left 'running' by a crashed worker older than staleMs
export function recoverStaleJobs(staleMs = 10 * 60_000) {
  const cutoff = Date.now() - staleMs;
  return getSharedDb().prepare(`
    UPDATE jobs SET status = 'queued', worker_pid = NULL, message = 'Recovered', updated_at = ?
    WHERE status = 'running' AND updated_at < ? AND attempts < max_attempts
  `).run(Date.now(), cutoff).changes;
}

export function pruneOldJobs(maxAgeMs = 24 * 60 * 60_000) {
  const cutoff = Date.now() - maxAgeMs;
  return getSharedDb().prepare(`
    DELETE FROM jobs WHERE status IN ('done', 'failed', 'cancelled') AND finished_at IS NOT NULL AND finished_at < ?
  `).run(cutoff).changes;
}

// REST API handler mounted in server.js
const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};

async function readBody(req, limit = 1_000_000) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export async function handleJobsApi(req, res, p, url) {
  if (!p.startsWith('/api/jobs')) return false;
  const ownerKey = currentOwnerKey();
  try {
    if (req.method === 'GET' && p === '/api/jobs') {
      const status = url?.searchParams?.get('status') || null;
      const limit = url?.searchParams?.get('limit') || 40;
      return json(res, 200, { stats: jobQueueStats(), jobs: listJobs({ status, limit, ownerKey }) }), true;
    }
    if (req.method === 'POST' && p === '/api/jobs') {
      const b = await readBody(req);
      const job = enqueueJob(String(b.type || ''), b.payload || {}, { maxAttempts: b.maxAttempts, ownerKey });
      return json(res, 202, { ok: true, job }), true;
    }
    if (req.method === 'GET' && p.startsWith('/api/jobs/')) {
      const id = decodeURIComponent(p.slice('/api/jobs/'.length));
      const job = getJob(id);
      if (!job || (ownerKey && job.ownerKey && job.ownerKey !== ownerKey)) return json(res, 404, { error: 'Job not found' }), true;
      return json(res, 200, { job }), true;
    }
    if (req.method === 'DELETE' && p.startsWith('/api/jobs/')) {
      const id = decodeURIComponent(p.slice('/api/jobs/'.length));
      const existing = getJob(id);
      if (ownerKey && existing?.ownerKey && existing.ownerKey !== ownerKey) return json(res, 404, { error: 'Job not found' }), true;
      return json(res, 200, cancelJob(id)), true;
    }
    return json(res, 405, { error: 'method' }), true;
  } catch (e) {
    return json(res, 400, { error: e.message || 'jobs error' }), true;
  }
}
