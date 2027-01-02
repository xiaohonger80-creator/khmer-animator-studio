// Khmer Animator AI Studio: local & production cluster server. Start with `node server.js`, start.bat, or start-cluster.bat.
import http from 'node:http';
import path from 'node:path';
import { createReadStream, createWriteStream } from 'node:fs';
import { rename, rm, stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { clearJob, jobState, models, startJob } from './lib/local-ai.js';
import { exportDir, folderState, freeFile, lastExportDir, pickFolder, profileFromReq, rememberLastExport, resetFolder, resolveExportFormat } from './lib/folder.js';
import { handleAiAssets } from './lib/ai-draw.js';
import { handleEdgeTts, isVoxCpmRequest, speakEdgeTts, tryReadEdgeTtsCache } from './lib/edge-tts-service.js';
import { handleVoxCpmTts, pruneTtsCache, speakVoxCpm, tryReadVoxCpmCache } from './lib/voxcpm-tts.js';
import { applySecurityHeaders, checkRateLimit, healthPayload, isHostAllowed, requestOriginAllowed, storyGate, tryServeCached, ttsGate, tuneHttpServer, voxcpmGate } from './lib/perf-scale.js';
import { handleSeriesLocks } from './lib/series-lock-store.js';
import { backupDatabaseSnapshot, dbGetKv, deleteExportRecord, getExportRecord, getLatestExportRecord, listExports, migrateLegacyJsonOnce, pruneOldExports, putExportRecord } from './lib/shared-db.js';
import { getObject, isRemoteObjectStoreEnabled, publicUrlFor } from './lib/object-store.js';
import { completeJob, enqueueJob, failJob, handleJobsApi } from './lib/job-queue.js';
import { checkRequestAuth, enforceApiAuth, handleAuth, isFolderPickerAllowed, isOpenExportsAllowed, isPublicMode } from './lib/auth.js';
import { runWithRequestCtx, sanitizeUserScopeId } from './lib/request-ctx.js';
import { handleFreeAiStory } from './lib/free-ai-story.js';
import { handleCustomGenres } from './lib/custom-genres.js';
import { handleExplainer } from './lib/explainer-skills.js';
import { handleStudioProApi } from './lib/studio-pro-api.js';
import { handleUpdatesApi } from './lib/updater.js';
import { handleDesktopAuthAndAdmin, isDesktopMode, shouldRedactDeveloperLinks } from './lib/desktop-auth.js';
import { handleDesktopToolsApi } from './lib/desktop-tools-api.js';
import { handleExportStream } from './lib/export-stream.js';
import { syncOnlineClock, syncRevocationList } from './lib/licensing.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 4173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.srt': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const VENDOR = {
  '/vendor/mp4-muxer.mjs': 'node_modules/mp4-muxer/build/mp4-muxer.mjs',
  ...Object.fromEntries(['400', '600', '700'].flatMap(w => ['khmer', 'latin'].map(s => [`/vendor/kantumruy-${s}-${w}.woff2`, `node_modules/@fontsource/kantumruy-pro/files/kantumruy-pro-${s}-${w}-normal.woff2`]))),
  ...Object.fromEntries(['khmer', 'latin'].map(s => [`/vendor/moul-${s}.woff2`, `node_modules/@fontsource/moul/files/moul-${s}-400-normal.woff2`])),
};

await migrateLegacyJsonOnce().catch(e => console.warn('[shared-db] migration notice:', e.message));

const json = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); };
async function body(req, limit = 2e6) {
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > limit) throw new Error('too large'); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function sendFile(req, res, file, extra = {}) {
  const s = await stat(file).catch(() => null);
  if (!s?.isFile()) return json(res, 404, { error: 'not found' });
  const head = { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes', ...extra };
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (m) {
    const a = +m[1], b = m[2] ? Math.min(+m[2], s.size - 1) : s.size - 1;
    if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${s.size}` }); return res.end(); }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${a}-${b}/${s.size}`, 'Content-Length': b - a + 1 });
    return pipeline(createReadStream(file, { start: a, end: b }), res).catch(() => {}); // pipeline closes the file when the player stops early
  }
  res.writeHead(200, { ...head, 'Content-Length': s.size });
  await pipeline(createReadStream(file), res).catch(() => {});
}

const server = http.createServer(async (req, res) => {
  try {
    applySecurityHeaders(res, req);
    // Allows localhost by default; set ALLOW_REMOTE=1 (+ optional PUBLIC_HOSTS) for internet servers.
    const host = req.headers.host || '';
    if (!isHostAllowed(host)) return json(res, 403, { error: 'forbidden' });
    if (!requestOriginAllowed(req, host)) return json(res, 403, { error: 'forbidden' });
    const url = new URL(req.url, `http://${host}`), p = decodeURIComponent(url.pathname);
    if (req.method === 'GET' && p === '/api/health') return json(res, 200, healthPayload());
    if (await handleUpdatesApi(req, res, p, url, { redactDevLinks: shouldRedactDeveloperLinks(req) })) return;
    if (await handleDesktopAuthAndAdmin(req, res, p)) return;
    if (await handleAuth(req, res, p)) return;
    if (!enforceApiAuth(req, res, p)) return;

    const reqAuth = checkRequestAuth(req);
    const reqCtx = {
      isolatePerUser: isPublicMode() && reqAuth.mode === 'session',
      userId: reqAuth.user || '',
    };
    const ownerKey = (reqCtx.isolatePerUser && reqCtx.userId && reqCtx.userId !== 'local' && reqCtx.userId !== 'api-key')
      ? sanitizeUserScopeId(reqCtx.userId)
      : null;

    const handled = await runWithRequestCtx(reqCtx, async () => {
      if (await handleJobsApi(req, res, p, url)) return true;
      if (await handleFreeAiStory(req, res, p, url)) return true;
      if (await handleCustomGenres(req, res, p)) return true;
      if (await handleExplainer(req, res, p)) return true;
      if (await handleStudioProApi(req, res, p, url)) return true;
      if (await handleSeriesLocks(req, res, p)) return true;
      if (await handleAiAssets(req, res, p)) return true;
      if (await handleEdgeTts(req, res, p)) return true;
      if (await handleVoxCpmTts(req, res, p)) return true;
      if (await handleDesktopToolsApi(req, res, p, url, { redactDevLinks: shouldRedactDeveloperLinks(req) })) return true;
      if (await handleExportStream(req, res, p, url, { ownerKey })) return true;
      return false;
    });
    if (handled) return;

    if (req.method === 'POST' && p === '/api/tts-async') {
      if (!checkRateLimit(req, 'tts', { max: 600 })) {
        res.setHeader('Retry-After', '3');
        return json(res, 429, { error: 'សំណើច្រើនពេក សូមរង់ចាំបន្តិច', retryAfterMs: 3000 });
      }
      try {
        const payload = await body(req, 26_000_000);
        const useVox = isVoxCpmRequest(payload);
        // Fast path: serve cached audio immediately in <3ms without touching the job queue!
        if (payload.useCache !== false && payload.use_cache !== false) {
          const cached = await runWithRequestCtx(reqCtx, () => (useVox ? tryReadVoxCpmCache(payload) : tryReadEdgeTtsCache(payload)));
          if (cached) {
            res.writeHead(200, {
              'Content-Type': cached.contentType,
              'X-TTS-Engine': cached.engineUsed,
              'X-TTS-Provider': useVox ? 'voxcpm' : 'edge',
              ...(cached.cacheKey ? { 'X-TTS-Cache-Hash': cached.cacheKey } : {}),
            });
            return res.end(cached.buffer);
          }
        }
        // Cache miss: return 202 immediately so Chrome's HTTP/1.1 6-socket pool is NEVER blocked!
        // Slow VoxCPM2-Khmer uses dedicated `tts_voxcpm` lane; fast Edge TTS uses `tts` lane!
        const job = enqueueJob(useVox ? 'tts_voxcpm' : 'tts', payload, { maxAttempts: 1, ownerKey });
        const hb = Number(dbGetKv('job_worker_heartbeat') || 0);
        if (Date.now() - hb > 15_000) {
          // Standalone `node server.js` fallback (no dedicated worker-jobs.js running): execute in background.
          const gate = useVox ? voxcpmGate : ttsGate;
          setImmediate(async () => {
            try {
              let out;
              let actualProvider = useVox ? 'voxcpm' : 'edge';
              if (useVox) {
                try {
                  out = await gate.run(() => runWithRequestCtx(reqCtx, () => speakVoxCpm(payload)));
                } catch (voxErr) {
                  if (!payload.hybridFallback) throw voxErr;
                  console.warn('[hybrid-tts:async] VoxCPM2 narrator offline, falling back to Edge TTS:', voxErr.message || voxErr);
                  const fbPayload = { ...payload, provider: 'edge', voice: payload.edgeFallbackVoice || 'Aoede', hybridFallback: false };
                  const fbOut = await ttsGate.run(() => runWithRequestCtx(reqCtx, () => speakEdgeTts(fbPayload)));
                  out = { ...fbOut, cacheKey: null, cacheable: false, fallbackUsed: true };
                  actualProvider = 'edge';
                }
              } else {
                out = await gate.run(() => runWithRequestCtx(reqCtx, () => speakEdgeTts(payload)));
              }
              const usedVox = actualProvider === 'voxcpm';
              completeJob(job.id, {
                cacheKey: out.cacheKey || null,
                engineUsed: out.engineUsed,
                contentType: out.contentType,
                ext: out.ext || (usedVox ? 'wav' : 'mp3'),
                size: out.buffer?.length || 0,
                audioUrl: out.cacheKey ? `${usedVox ? '/api/voxcpm/cached' : '/api/edge-tts/cached'}/${out.cacheKey}` : null,
                provider: actualProvider,
                ...(out.fallbackUsed ? { fallbackUsed: true } : {}),
                ...(usedVox ? {
                  endpointName: out.endpointName || '',
                  lineTunes: out.lineTunes || [],
                  failoverFrom: out.failoverFrom || [],
                } : {}),
              });
            } catch (err) {
              failJob(job.id, err.message || (useVox ? 'VoxCPM2-Khmer TTS failed' : 'Edge TTS failed'), false);
            }
          });
        }
        return json(res, 202, { ok: true, jobId: job.id, status: job.status, queue: useVox ? 'voxcpm' : 'tts', provider: useVox ? 'voxcpm' : 'edge' });
      } catch (e) {
        console.error('[tts:async]', e.message || e);
        return json(res, e.statusCode || 502, { error: e.message || 'ភ្ជាប់សេវាសម្លេងមិនបាន' });
      }
    }
    if (req.method === 'POST' && p === '/api/tts') {
      if (!checkRateLimit(req, 'tts', { max: 600 })) {
        res.setHeader('Retry-After', '3');
        return json(res, 429, { error: 'សំណើច្រើនពេក សូមរង់ចាំបន្តិច', retryAfterMs: 3000 });
      }
      try {
        const payload = await body(req, 26_000_000);
        const useVox = isVoxCpmRequest(payload);
        let out;
        let actualProvider = useVox ? 'voxcpm' : 'edge';
        if (useVox) {
          try {
            out = await voxcpmGate.run(() => runWithRequestCtx(reqCtx, () => speakVoxCpm(payload)));
          } catch (voxErr) {
            if (!payload.hybridFallback) throw voxErr;
            console.warn('[hybrid-tts] VoxCPM2 narrator offline, falling back to Edge TTS:', voxErr.message || voxErr);
            const fbPayload = { ...payload, provider: 'edge', voice: payload.edgeFallbackVoice || 'Aoede', hybridFallback: false };
            const fbOut = await ttsGate.run(() => runWithRequestCtx(reqCtx, () => speakEdgeTts(fbPayload)));
            out = { ...fbOut, cacheKey: null, cacheable: false, fallbackUsed: true };
            actualProvider = 'edge';
          }
        } else {
          out = await ttsGate.run(() => runWithRequestCtx(reqCtx, () => speakEdgeTts(payload)));
        }
        const usedVox = actualProvider === 'voxcpm';
        res.writeHead(200, {
          'Content-Type': out.contentType,
          'X-TTS-Engine': out.engineUsed,
          'X-TTS-Provider': actualProvider,
          'X-Voice-Anchored': usedVox ? '1' : '0',
          ...(out.fallbackUsed ? { 'X-TTS-Fallback': '1' } : {}),
          ...(out.endpointName ? { 'X-VoxCPM-Endpoint': encodeURIComponent(out.endpointName) } : {}),
          ...(out.cacheKey ? { 'X-TTS-Cache-Hash': out.cacheKey } : {}),
        });
        return res.end(out.buffer);
      }
      catch (e) { console.error('[tts]', e.message || e); return json(res, e.statusCode || 502, { error: e.message || 'ភ្ជាប់សេវាសម្លេងមិនបាន' }); }
    }
    if (p === '/api/local-story') {
      if (req.method === 'GET') return json(res, 200, { job: jobState() });
      if (req.method === 'DELETE') { clearJob(); return json(res, 200, { job: null }); }
      if (req.method === 'POST') {
        const b = await body(req);
        try { const m = await models(); return json(res, 200, { ...m, job: startJob({ idea: String(b.idea || '').slice(0, 2000), scenes: Math.max(4, Math.min(600, b.scenes | 0 || 8)), previous: b.previous, batchId: b.batchId || null }) }); } catch (e) { return json(res, 503, { error: e.message }); }
      }
    }
    if (req.method === 'POST' && p === '/api/story') {
      if (!checkRateLimit(req, 'story', { max: 20 })) return json(res, 429, { error: 'សំណើច្រើនពេក សូមរង់ចាំបន្តិច' });
      const { writeStory } = await import('./lib/ai.js');
      const b = await body(req);
      try { return json(res, 200, await storyGate.run(() => writeStory({ idea: String(b.idea || '').slice(0, 4000), scenes: Math.max(4, Math.min(600, b.scenes | 0 || 10)), previous: b.previous, batchId: b.batchId || null }))); }
      catch (e) { console.error('[story]', e.message); return json(res, e.statusCode || 502, { error: e.message }); }
    }
    if (req.method === 'GET' && p === '/api/exports') {
      return json(res, 200, { exports: listExports(url.searchParams.get('limit') || 50, { ownerKey, q: url.searchParams.get('q') || '' }) });
    }
    if (req.method === 'DELETE' && p.startsWith('/api/exports/')) {
      const eid = decodeURIComponent(p.slice('/api/exports/'.length));
      const rec = getExportRecord(eid, { ownerKey });
      if (!rec) return json(res, 404, { error: 'រកមិនឃើញឯកសារ Export នេះទេ' });
      deleteExportRecord(eid, { ownerKey });
      if (rec.filePath) await rm(rec.filePath, { force: true }).catch(() => {});
      return json(res, 200, { ok: true, id: eid });
    }
    if (req.method === 'PUT' && p.startsWith('/api/export/')) {
      const profileId = profileFromReq(req, url);
      if (!(await folderState(profileId)).ok) return json(res, 409, { error: 'រក Folder ដាក់វីដេអូមិនឃើញ' });
      const rawName = p.slice('/api/export/'.length);
      const fmt = resolveExportFormat(url.searchParams.get('ext'), req.headers['content-type'], rawName);
      if (!fmt) return json(res, 400, { error: 'Unsupported export format' });
      const { ext, mime } = fmt;
      const file = await freeFile(rawName, ext, profileId), tmp = file + '.part';
      try { await pipeline(req, createWriteStream(tmp)); await rename(tmp, file); } catch (e) { await rm(tmp, { force: true }); throw e; }
      rememberLastExport(profileId, file);
      const st = await stat(file).catch(() => ({ size: 0 }));
      const rec = putExportRecord({
        name: path.basename(file),
        filePath: file,
        mime,
        size: st.size,
        ownerKey: ownerKey || '',
      });
      if (isRemoteObjectStoreEnabled()) {
        try { enqueueJob('export_upload', { exportId: rec.id }); } catch { /* non-fatal */ }
      }
      return json(res, 200, { id: rec.id, url: '/exports/' + rec.id, name: rec.name, mime: rec.mime, file, profile: profileId, sharedDb: true });
    }
    if (req.method === 'POST' && p === '/api/open-exports') {
      if (!isOpenExportsAllowed()) return json(res, 403, { error: 'Disabled on public/production server' });
      const profileId = profileFromReq(req, url);
      const targetDir = lastExportDir(profileId) || exportDir(profileId);
      if (process.platform === 'win32') spawn('explorer.exe', [targetDir], { detached: true, stdio: 'ignore' }).unref();
      return json(res, 200, { ok: true, dir: targetDir, profile: profileId });
    }
    if (req.method === 'POST' && p === '/api/export-folder') {
      if (!isFolderPickerAllowed()) return json(res, 403, { error: 'Folder picker is available only in local Windows mode' });
      const profileId = profileFromReq(req, url);
      try { return json(res, 200, await ((await body(req)).reset ? resetFolder(profileId) : pickFolder(profileId))); } catch (e) { return json(res, 400, { error: e.message }); }
    }
    if (req.method === 'GET' && p === '/api/export-folder') return json(res, 200, await folderState(profileFromReq(req, url)));
    if (req.method !== 'GET') return json(res, 405, { error: 'method' });
    if (p.startsWith('/exports/')) {
      const rec = getExportRecord(p.slice(9), { ownerKey });
      if (!rec) return json(res, 404, { error: 'not found' });
      const dlExt = path.extname(rec.name).toLowerCase() || (rec.mime === 'image/png' ? '.png' : rec.mime === 'image/jpeg' ? '.jpg' : rec.mime === 'image/webp' ? '.webp' : '.mp4');
      const dlBase = (/^image\//i.test(rec.mime || '') || /^\.(?:png|jpe?g|webp)$/.test(dlExt)) ? 'image' : dlExt === '.mp4' ? 'video' : 'export';
      const dl = url.searchParams.has('dl')
        ? { 'Content-Disposition': `attachment; filename="${dlBase}${dlExt}"; filename*=UTF-8''${encodeURIComponent(rec.name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))}` }
        : {};
      if (rec.filePath) {
        const st = await stat(rec.filePath).catch(() => null);
        if (st?.isFile()) return sendFile(req, res, rec.filePath, dl);
      }
      if (rec.storageKey) {
        const cdn = publicUrlFor(rec.storageKey);
        if (cdn) {
          res.writeHead(302, { Location: cdn, 'Cache-Control': 'no-cache' });
          return res.end();
        }
        const obj = await getObject(rec.storageKey).catch(() => null);
        if (obj?.buffer) {
          res.writeHead(200, { 'Content-Type': rec.mime || obj.contentType, 'Content-Length': obj.buffer.length, ...dl });
          return res.end(obj.buffer);
        }
      }
      return json(res, 404, { error: 'not found' });
    }
    if (VENDOR[p]) {
      const vf = path.join(ROOT, VENDOR[p]);
      if (await tryServeCached(req, res, vf, p, TYPES)) return;
      return sendFile(req, res, vf);
    }
    const file = path.join(PUBLIC, p === '/' ? 'index.html' : p);
    if (!file.startsWith(PUBLIC + path.sep)) return json(res, 403, { error: 'forbidden' });
    if (await tryServeCached(req, res, file, p, TYPES)) return;
    return sendFile(req, res, file);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: 'server error' }); else res.destroy();
  }
});
tuneHttpServer(server);
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. The studio may already be open at http://localhost:${PORT}` : e); process.exit(1); });
server.listen(PORT, HOST, () => {
  console.log(`Khmer Animator AI Studio Pro: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  // Smart background TTS cache cleanup (10s after boot & every 6h)
  const runCachePrune = () => { pruneTtsCache({ maxBytes: 1024 * 1024 * 1024, maxAgeDays: 30 }).catch(() => {}); };
  setTimeout(runCachePrune, 10_000).unref?.();
  setInterval(runCachePrune, 6 * 60 * 60 * 1000).unref?.();
  // Non-blocking anti-clock-rollback & optional remote revocation check (fails open when offline)
  if (isDesktopMode()) {
    const runSecuritySync = () => {
      syncOnlineClock().catch(() => {});
      syncRevocationList().catch(() => {});
    };
    setTimeout(runSecuritySync, 5_000).unref?.();
    setInterval(runSecuritySync, 6 * 60 * 60 * 1000).unref?.();
  }
  // Daily SQLite WAL snapshot backup (keeps last 3 snapshots)
  const runDbBackup = () => { try { backupDatabaseSnapshot({ maxKeep: 3 }); } catch { /* non-fatal */ } };
  setTimeout(runDbBackup, 60_000).unref?.();
  setInterval(runDbBackup, 24 * 60 * 60 * 1000).unref?.();
  // Server-only export retention pruning (never silently deletes local personal exports)
  if (isPublicMode() || process.env.STUDIO_EXPORT_MAX_AGE_DAYS) {
    const maxAgeDays = Math.max(1, Number(process.env.STUDIO_EXPORT_MAX_AGE_DAYS) || 30);
    const runExportPrune = () => { try { pruneOldExports({ maxAgeDays }); } catch { /* non-fatal */ } };
    setTimeout(runExportPrune, 90_000).unref?.();
    setInterval(runExportPrune, 12 * 60 * 60 * 1000).unref?.();
  }
});
