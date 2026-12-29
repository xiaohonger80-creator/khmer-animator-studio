// Dedicated Background Queue Worker for TTS Synthesis & Export Object-Storage Sync.
// Runs in its own OS process (spawned automatically by cluster-server.js) so HTTP workers stay ultra-responsive!
// Standalone usage: node worker-jobs.js
import { readFile } from 'node:fs/promises';
import {
  claimNextJob,
  completeJob,
  failJob,
  getJob,
  pruneOldJobs,
  recoverStaleJobs,
  updateJobProgress,
} from './lib/job-queue.js';
import { dbSetKv, getExportRecord, putExportRecord } from './lib/shared-db.js';
import { isRemoteObjectStoreEnabled, putObject } from './lib/object-store.js';
import { isVoxCpmRequest, speakEdgeTts } from './lib/edge-tts-service.js';
import { speakVoxCpm } from './lib/voxcpm-tts.js';

const POLL_MS = Math.max(50, Number(process.env.JOB_POLL_MS) || 80);
const CONCURRENCY = Math.max(1, Math.min(16, Number(process.env.JOB_WORKER_CONCURRENCY) || 8));
const VOXCPM_CONCURRENCY = Math.max(1, Math.min(4, Number(process.env.VOXCPM_CONCURRENCY) || 2));

let stopping = false;
let fastActive = 0;
let voxActive = 0;

export async function processSingleJob(job) {
  if (!job) return;
  try {
    if (job.type === 'tts' || job.type === 'tts_voxcpm') {
      const payload = job.payload || {};
      const useVox = job.type === 'tts_voxcpm' || isVoxCpmRequest(payload);
      let actualProvider = useVox ? 'voxcpm' : 'edge';
      let out;
      updateJobProgress(job.id, 0.25, useVox ? 'Synthesizing Khmer voice (VoxCPM2-Khmer)' : 'Synthesizing Khmer voice (Edge TTS)');
      if (useVox) {
        try {
          out = await speakVoxCpm(payload);
        } catch (voxErr) {
          if (!payload.hybridFallback) throw voxErr;
          console.warn(`[job-worker ${process.pid}] Hybrid VoxCPM2 narrator offline, falling back to Edge TTS:`, voxErr.message || voxErr);
          const fbOut = await speakEdgeTts({ ...payload, provider: 'edge', voice: payload.edgeFallbackVoice || 'Aoede', hybridFallback: false });
          out = { ...fbOut, cacheKey: null, cacheable: false, fallbackUsed: true };
          actualProvider = 'edge';
        }
      } else {
        out = await speakEdgeTts(payload);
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
      return;
    }

    if (job.type === 'tts_batch') {
      const items = Array.isArray(job.payload?.items) ? job.payload.items.slice(0, 120) : [];
      const results = [];
      for (let i = 0; i < items.length; i++) {
        const latest = getJob(job.id);
        if (!latest || latest.status === 'cancelled') return;
        updateJobProgress(job.id, i / Math.max(1, items.length), `Synthesizing ${i + 1}/${items.length}`);
        try {
          const item = items[i] || {};
          const useVox = isVoxCpmRequest(item);
          let actualProvider = useVox ? 'voxcpm' : 'edge';
          let out;
          if (useVox) {
            try {
              out = await speakVoxCpm(item);
            } catch (voxErr) {
              if (!item.hybridFallback) throw voxErr;
              const fbOut = await speakEdgeTts({ ...item, provider: 'edge', voice: item.edgeFallbackVoice || 'Aoede', hybridFallback: false });
              out = { ...fbOut, cacheKey: null, cacheable: false, fallbackUsed: true };
              actualProvider = 'edge';
            }
          } else {
            out = await speakEdgeTts(item);
          }
          const usedVox = actualProvider === 'voxcpm';
          results.push({
            index: i,
            ok: true,
            cacheKey: out.cacheKey || null,
            engineUsed: out.engineUsed,
            size: out.buffer?.length || 0,
            audioUrl: out.cacheKey ? `${usedVox ? '/api/voxcpm/cached' : '/api/edge-tts/cached'}/${out.cacheKey}` : null,
            provider: actualProvider,
            ...(out.fallbackUsed ? { fallbackUsed: true } : {}),
          });
        } catch (e) {
          results.push({ index: i, ok: false, error: e.message || String(e) });
        }
      }
      completeJob(job.id, { total: items.length, results });
      return;
    }

    if (job.type === 'export_upload') {
      const exportId = String(job.payload?.exportId || '');
      const rec = getExportRecord(exportId);
      if (!rec) throw new Error('Export record not found: ' + exportId);
      if (!isRemoteObjectStoreEnabled()) {
        completeJob(job.id, { exportId, mode: 'local-disk', skipped: true, reason: 'No S3/R2 configured' });
        return;
      }
      if (!rec.filePath) throw new Error('Local export file missing for upload');
      updateJobProgress(job.id, 0.35, 'Uploading export to S3/R2');
      const buf = await readFile(rec.filePath);
      const storageKey = `exports/${exportId}-${encodeURIComponent(rec.name).slice(0, 80)}`;
      const up = await putObject(storageKey, buf, rec.mime || 'video/mp4');
      putExportRecord({ ...rec, storageKey: up.key });
      completeJob(job.id, { exportId, storageKey: up.key, publicUrl: up.publicUrl, size: buf.length });
      return;
    }

    failJob(job.id, `Unknown job type: ${job.type}`, false);
  } catch (e) {
    console.error(`[job-worker ${process.pid}] Job ${job.id} error:`, e.message || e);
    failJob(job.id, e.message || String(e), true);
  }
}

async function tick() {
  if (stopping) return;
  // Separate fast TTS / upload lane so slow VoxCPM jobs can never starve Edge/Google TTS
  while (!stopping && fastActive < CONCURRENCY) {
    const job = claimNextJob(process.pid, { excludeTypes: ['tts_voxcpm'] });
    if (!job) break;
    fastActive++;
    processSingleJob(job).finally(() => { fastActive--; });
  }
  while (!stopping && voxActive < VOXCPM_CONCURRENCY) {
    const job = claimNextJob(process.pid, { onlyTypes: ['tts_voxcpm'] });
    if (!job) break;
    voxActive++;
    processSingleJob(job).finally(() => { voxActive--; });
  }
}

// Run standalone loop when executed directly or forked as dedicated worker
const isMain = process.argv[1]?.endsWith('worker-jobs.js') || process.env.KAS_JOB_WORKER_PROC === '1';
if (isMain) {
  console.log(`[job-worker] PID ${process.pid} started (fast=${CONCURRENCY}, voxcpm=${VOXCPM_CONCURRENCY}, poll=${POLL_MS}ms)`);
  const beat = () => { try { dbSetKv('job_worker_heartbeat', Date.now()); } catch { /* ignore */ } };
  beat();
  recoverStaleJobs();
  pruneOldJobs();
  const timer = setInterval(() => { tick().catch(() => {}); }, POLL_MS);
  const hbTimer = setInterval(beat, 4000);
  hbTimer.unref?.();
  const maint = setInterval(() => {
    try { recoverStaleJobs(); pruneOldJobs(); } catch { /* ignore */ }
  }, 60_000);
  maint.unref?.();

  const stop = () => {
    if (stopping) return;
    stopping = true;
    clearInterval(timer);
    clearInterval(hbTimer);
    clearInterval(maint);
    const wait = setInterval(() => {
      if (fastActive + voxActive <= 0) { clearInterval(wait); process.exit(0); }
    }, 100);
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
