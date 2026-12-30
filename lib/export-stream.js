// Direct-to-disk streaming MP4 export handler (Cluster-Safe via SQLite WAL!).
// Avoids holding hundreds of MB / 1+ GB of video data in WebView2/Browser RAM during long exports,
// prevents GPU/compositor blackouts, eliminates end-of-export upload stalls, and shares stream
// sessions cleanly across ALL workers in `cluster-server.js` (e.g. WEB_CONCURRENCY=8).
import crypto from 'node:crypto';
import path from 'node:path';
import { open, rename, rm, stat } from 'node:fs/promises';
import { folderState, freeFile, profileFromReq, rememberLastExport, resolveExportFormat } from './folder.js';
import { getSharedDb, dbGetKv, dbSetKv, putExportRecord } from './shared-db.js';
import { isRemoteObjectStoreEnabled } from './object-store.js';
import { enqueueJob } from './job-queue.js';

const KV_PREFIX = 'exp_stream:';
const MAX_ACTIVE_STREAMS = 32;
const STALE_MS = 6 * 60 * 60 * 1000; // 6 hours so long 2-3h+ Eco exports never expire mid-run
const localWriteQueues = new Map();

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};

function kvKey(sid) {
  return KV_PREFIX + sid;
}

function getStreamRec(sid) {
  const rec = dbGetKv(kvKey(sid));
  return rec && rec.sid === sid && rec.tmp ? rec : null;
}

function saveStreamRec(rec) {
  dbSetKv(kvKey(rec.sid), rec);
}

function deleteStreamRec(sid) {
  localWriteQueues.delete(sid);
  try {
    getSharedDb().prepare(`DELETE FROM kv_store WHERE key = ?`).run(kvKey(sid));
  } catch { /* ignore */ }
}

function listAllStreamRecs() {
  try {
    const rows = getSharedDb()
      .prepare(`SELECT value_json FROM kv_store WHERE key LIKE ?`)
      .all(`${KV_PREFIX}%`);
    return rows.map(r => { try { return JSON.parse(r.value_json); } catch { return null; } }).filter(Boolean);
  } catch {
    return [];
  }
}

async function readJsonBody(req, limit = 64 * 1024) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Request body too large');
    chunks.push(c);
  }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}

async function destroyStream(sid, removePart = true) {
  const rec = getStreamRec(sid);
  deleteStreamRec(sid);
  if (!rec) return false;
  if (removePart) await rm(rec.tmp, { force: true }).catch(() => {});
  return true;
}

export async function pruneStaleExportStreams() {
  const now = Date.now();
  const all = listAllStreamRecs();
  let removed = 0;
  for (const rec of all) {
    if (now - (Number(rec.updatedAt) || 0) > STALE_MS) {
      await destroyStream(rec.sid, true);
      removed++;
    }
  }
  return removed;
}

async function renameWithRetry(tmp, target, attempts = 8) {
  let lastErr = null;
  for (let i = 0; i < attempts; i++) {
    try {
      await rename(tmp, target);
      return;
    } catch (e) {
      lastErr = e;
      if (e?.code !== 'EBUSY' && e?.code !== 'EPERM' && e?.code !== 'EACCES') throw e;
      await new Promise(r => setTimeout(r, 80 * (i + 1)));
    }
  }
  throw lastErr;
}

export async function handleExportStream(req, res, p, url, { ownerKey = null } = {}) {
  if (!p.startsWith('/api/export-stream')) return false;

  if (req.method === 'POST' && p === '/api/export-stream/start') {
    await pruneStaleExportStreams();
    if (listAllStreamRecs().length >= MAX_ACTIVE_STREAMS) {
      json(res, 429, { error: 'Export streams ច្រើនពេក សូមរង់ចាំបន្តិច' });
      return true;
    }
    const profileId = profileFromReq(req, url);
    if (!(await folderState(profileId)).ok) {
      json(res, 409, { error: 'រក Folder ដាក់វីដេអូមិនឃើញ' });
      return true;
    }
    const b = await readJsonBody(req).catch(() => ({}));
    const rawName = String(b.name || 'khmer-story');
    const fmt = resolveExportFormat(b.ext || 'mp4', b.mime || 'video/mp4', rawName);
    if (!fmt) {
      json(res, 400, { error: 'Unsupported export format' });
      return true;
    }
    const file = await freeFile(rawName, fmt.ext, profileId);
    const tmp = `${file}.part`;
    // Create empty .part file and close immediately so ANY cluster worker can write/rename safely!
    const fh = await open(tmp, 'w+');
    await fh.close();
    const sid = crypto.randomBytes(12).toString('hex');
    saveStreamRec({
      sid,
      file,
      tmp,
      profileId,
      ownerKey: ownerKey || '',
      mime: fmt.mime,
      updatedAt: Date.now(),
      maxBytes: 0,
    });
    json(res, 200, { sid, name: path.basename(file), mime: fmt.mime, file, profile: profileId });
    return true;
  }

  const mFinish = /^\/api\/export-stream\/([a-f0-9]{16,40})\/finish$/.exec(p);
  if (req.method === 'POST' && mFinish) {
    const sid = mFinish[1];
    const rec = getStreamRec(sid);
    if (!rec) {
      json(res, 404, { error: 'រកមិនឃើញ Export stream នេះទេ' });
      return true;
    }
    if (rec.ownerKey && ownerKey && rec.ownerKey !== ownerKey) {
      json(res, 403, { error: 'forbidden' });
      return true;
    }
    const q = localWriteQueues.get(sid);
    deleteStreamRec(sid);
    try {
      if (q) await q.catch(() => {});
      await renameWithRetry(rec.tmp, rec.file);
      rememberLastExport(rec.profileId, rec.file);
      const st = await stat(rec.file).catch(() => ({ size: rec.maxBytes || 0 }));
      const out = putExportRecord({
        name: path.basename(rec.file),
        filePath: rec.file,
        mime: rec.mime,
        size: st.size,
        ownerKey: rec.ownerKey || '',
      });
      if (isRemoteObjectStoreEnabled()) {
        try { enqueueJob('export_upload', { exportId: out.id }); } catch { /* non-fatal */ }
      }
      json(res, 200, {
        id: out.id,
        url: '/exports/' + out.id,
        name: out.name,
        mime: out.mime,
        size: st.size,
        file: rec.file,
        profile: rec.profileId,
        sharedDb: true,
      });
    } catch (e) {
      await rm(rec.tmp, { force: true }).catch(() => {});
      json(res, 500, { error: e?.message || 'រក្សាទុកមិនបាន' });
    }
    return true;
  }

  const mSid = /^\/api\/export-stream\/([a-f0-9]{16,40})$/.exec(p);
  if (mSid) {
    const sid = mSid[1];
    const rec = getStreamRec(sid);
    if (!rec) {
      if (req.method === 'DELETE') { json(res, 200, { ok: true }); return true; }
      json(res, 404, { error: 'រកមិនឃើញ Export stream នេះទេ' });
      return true;
    }
    if (rec.ownerKey && ownerKey && rec.ownerKey !== ownerKey) {
      json(res, 403, { error: 'forbidden' });
      return true;
    }
    if (req.method === 'DELETE') {
      const q = localWriteQueues.get(sid);
      if (q) await q.catch(() => {});
      await destroyStream(sid, true);
      json(res, 200, { ok: true });
      return true;
    }
    if (req.method === 'PUT') {
      const pos = Number(url.searchParams.get('pos'));
      if (!Number.isFinite(pos) || pos < 0) {
        json(res, 400, { error: 'Invalid byte offset' });
        return true;
      }
      const chunks = [];
      let total = 0;
      const MAX_CHUNK = 32 * 1024 * 1024;
      for await (const c of req) {
        total += c.length;
        if (total > MAX_CHUNK) {
          json(res, 413, { error: 'Chunk too large' });
          return true;
        }
        chunks.push(c);
      }
      const buf = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, total);
      const prevQ = localWriteQueues.get(sid) || Promise.resolve();
      const op = prevQ.catch(() => {}).then(async () => {
        const fh = await open(rec.tmp, 'r+');
        try {
          let written = 0;
          while (written < buf.length) {
            const { bytesWritten } = await fh.write(buf, written, buf.length - written, pos + written);
            written += bytesWritten;
          }
        } finally {
          await fh.close().catch(() => {});
        }
        rec.updatedAt = Date.now();
        if (pos + buf.length > (rec.maxBytes || 0)) rec.maxBytes = pos + buf.length;
        saveStreamRec(rec);
      });
      localWriteQueues.set(sid, op.catch(() => {}));
      await op;
      json(res, 200, { ok: true, bytes: buf.length, pos });
      return true;
    }
  }

  json(res, 405, { error: 'method' });
  return true;
}
