// Direct-to-disk streaming MP4 export handler.
// Avoids holding hundreds of MB / 1+ GB of video data in WebView2 RAM during long exports,
// preventing GPU/compositor blackouts and eliminating end-of-export upload stalls.
import crypto from 'node:crypto';
import path from 'node:path';
import { open, rename, rm, stat } from 'node:fs/promises';
import { folderState, freeFile, profileFromReq, rememberLastExport, resolveExportFormat } from './folder.js';
import { putExportRecord } from './shared-db.js';
import { isRemoteObjectStoreEnabled } from './object-store.js';
import { enqueueJob } from './job-queue.js';

const streams = new Map();
const MAX_ACTIVE_STREAMS = 16;
const STALE_MS = 30 * 60 * 1000;

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};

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
  const rec = streams.get(sid);
  if (!rec) return false;
  streams.delete(sid);
  await rec.fh.close().catch(() => {});
  if (removePart) await rm(rec.tmp, { force: true }).catch(() => {});
  return true;
}

export async function pruneStaleExportStreams() {
  const now = Date.now();
  const stale = [];
  for (const [sid, rec] of streams) {
    if (now - rec.updatedAt > STALE_MS) stale.push(sid);
  }
  for (const sid of stale) await destroyStream(sid, true);
  return stale.length;
}

export async function handleExportStream(req, res, p, url, { ownerKey = null } = {}) {
  if (!p.startsWith('/api/export-stream')) return false;

  if (req.method === 'POST' && p === '/api/export-stream/start') {
    await pruneStaleExportStreams();
    if (streams.size >= MAX_ACTIVE_STREAMS) {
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
    const fh = await open(tmp, 'w+');
    const sid = crypto.randomBytes(12).toString('hex');
    streams.set(sid, {
      sid,
      fh,
      file,
      tmp,
      profileId,
      ownerKey: ownerKey || '',
      mime: fmt.mime,
      updatedAt: Date.now(),
      maxBytes: 0,
      writeQueue: Promise.resolve(),
    });
    json(res, 200, { sid, name: path.basename(file), mime: fmt.mime, file, profile: profileId });
    return true;
  }

  const mFinish = /^\/api\/export-stream\/([a-f0-9]{16,40})\/finish$/.exec(p);
  if (req.method === 'POST' && mFinish) {
    const sid = mFinish[1];
    const rec = streams.get(sid);
    if (!rec) {
      json(res, 404, { error: 'រកមិនឃើញ Export stream នេះទេ' });
      return true;
    }
    if (rec.ownerKey && ownerKey && rec.ownerKey !== ownerKey) {
      json(res, 403, { error: 'forbidden' });
      return true;
    }
    streams.delete(sid);
    try {
      await rec.writeQueue;
      await rec.fh.sync().catch(() => {});
      await rec.fh.close();
      await rename(rec.tmp, rec.file);
      rememberLastExport(rec.profileId, rec.file);
      const st = await stat(rec.file).catch(() => ({ size: rec.maxBytes }));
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
      await rec.fh.close().catch(() => {});
      await rm(rec.tmp, { force: true }).catch(() => {});
      json(res, 500, { error: e?.message || 'រក្សាទុកមិនបាន' });
    }
    return true;
  }

  const mSid = /^\/api\/export-stream\/([a-f0-9]{16,40})$/.exec(p);
  if (mSid) {
    const sid = mSid[1];
    const rec = streams.get(sid);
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
      await rec.writeQueue.catch(() => {});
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
      rec.updatedAt = Date.now();
      const op = rec.writeQueue.then(async () => {
        let written = 0;
        while (written < buf.length) {
          const { bytesWritten } = await rec.fh.write(buf, written, buf.length - written, pos + written);
          written += bytesWritten;
        }
        if (pos + buf.length > rec.maxBytes) rec.maxBytes = pos + buf.length;
      });
      rec.writeQueue = op.catch(() => {});
      await op;
      json(res, 200, { ok: true, bytes: buf.length, pos });
      return true;
    }
  }

  json(res, 405, { error: 'method' });
  return true;
}
