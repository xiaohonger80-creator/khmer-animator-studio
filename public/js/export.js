// Frame-exact MP4 export with WebCodecs.
// Optimized for long videos on Desktop WebView2:
//   - Direct-to-disk StreamTarget (`chunked: true`, 4 MB chunks) keeps JS RAM flat (~25 MB even on 1-hour videos)
//   - Higher hardware encoder queue depth (16) + 720p Fast mode (2.25x fewer pixels)
//   - Strict GPU/Canvas disposal in finally {} so the preview never turns black or runs out of VRAM
import { Muxer, ArrayBufferTarget, StreamTarget } from '/vendor/mp4-muxer.mjs';
import { Stage, FULL, SIZES } from './stage.js';
import { RATE } from './audio.js';
import { unregisterStage, trimAllStageCaches } from './perf-tabs.js';

const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
const yieldTask = (ms = 0) => new Promise(r => setTimeout(r, ms));
const FPS = 30;
const KEYFRAME_INTERVAL = FPS * 5; // 5s GOP cuts heavy I-frame CPU spikes & file size vs 2s GOP
const STREAM_CHUNK_BYTES = 8 * 1024 * 1024;
const MAX_PENDING_UPLOAD_BYTES = 24 * 1024 * 1024;
const FAST_PENDING_UPLOAD_BYTES = 48 * 1024 * 1024;

async function pickVideo(width, height, bitrate, fps = FPS, eco = false) {
  if (typeof VideoEncoder === 'undefined') return null;
  const codecs = Math.max(width, height) > 2560
    ? ['avc1.640033', 'avc1.4d0033', 'avc1.640034', 'avc1.640032']
    : Math.max(width, height) > 1920
    ? ['avc1.640032', 'avc1.640033', 'avc1.4d0032', 'avc1.64002a']
    : width <= 1280 && height <= 1280
    ? ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']
    : ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
  // On Web Chrome/Edge, latencyMode:'realtime' avoids heavy B-frame lookahead stalls (~1.5x-3x faster!)
  const modes = eco ? ['quality', null] : ['realtime', 'quality', null];
  for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
    for (const latencyMode of modes) {
      for (const codec of codecs) {
        const cfg = { codec, width, height, bitrate, framerate: fps, hardwareAcceleration, avc: { format: 'avc' } };
        if (latencyMode) cfg.latencyMode = latencyMode;
        if ((await VideoEncoder.isConfigSupported(cfg).catch(() => null))?.supported) return cfg;
      }
    }
  }
  return null;
}

async function pickAudio() {
  if (typeof AudioEncoder === 'undefined') return null;
  for (const [codec, name] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    const cfg = { codec, sampleRate: RATE, numberOfChannels: 2, bitrate: 192_000 };
    if ((await AudioEncoder.isConfigSupported(cfg).catch(() => null))?.supported) return { cfg, name };
  }
  return null;
}

function resolveExportSize(ratio, quality = '1080p') {
  const [bw, bh] = FULL[ratio] || FULL['16:9'];
  if (quality === '720p24') {
    const [w, h] = SIZES[ratio] || SIZES['16:9'];
    return { width: w, height: h, bitrate: 2_600_000, fps: 24 };
  }
  if (quality === '720p') {
    const [w, h] = SIZES[ratio] || SIZES['16:9'];
    return { width: w, height: h, bitrate: 3_200_000, fps: FPS };
  }
  if (quality === '1080p24') {
    return { width: bw, height: bh, bitrate: 6_500_000, fps: 24 };
  }
  if (quality === '1440p') {
    return { width: Math.round(bw * 4 / 3 / 2) * 2, height: Math.round(bh * 4 / 3 / 2) * 2, bitrate: 14_000_000, fps: FPS };
  }
  if (quality === '2160p') {
    return { width: bw * 2, height: bh * 2, bitrate: 28_000_000, fps: FPS };
  }
  return { width: bw, height: bh, bitrate: 7_500_000, fps: FPS };
}

export async function exportMp4({ tl, audio, ratio, subs, quality = '1080p', eco = false, streamSave = null, onProgress, cancelled }) {
  // Fast non-blocking disk space pre-check (fails open if endpoint unreachable)
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    const resp = await fetch('/api/system/disk-free', { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(timer);
    if (resp.ok) {
      const disk = await resp.json();
      if (disk?.ok && disk.lowSpace && !confirm(`⚠ ទំហំ Disk ទំនេរតិច (${disk.freeGB} GB)! តើអ្នកពិតជាចង់បន្ត Export MP4 ដែរឬទេ?`)) {
        return null;
      }
    }
  } catch { /* fail open */ }

  const { width, height, bitrate, fps } = resolveExportSize(ratio, quality);
  const keyframeInterval = fps * 5;
  const [v, a] = await Promise.all([pickVideo(width, height, bitrate, fps, eco), pickAudio()]);
  if (!v || !a) throw new Error('កម្មវិធីអ៊ីនធឺណិតនេះមិនអាច Export MP4 បានទេ។ សូមបើក Studio ក្នុង Chrome ឬ Edge ជំនាន់ថ្មី។');

  // Optional direct-to-disk streaming target (eliminates giant JS ArrayBuffer growth on long videos)
  let streamSid = '';
  let streamFinished = false;
  let streamErr = null;
  let pendingBytes = 0;
  let writeChain = Promise.resolve();
  let useStream = false;
  const sHeaders = streamSave?.headers || {};

  if (streamSave?.name && typeof StreamTarget === 'function') {
    try {
      const sr = await fetch('/api/export-stream/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...sHeaders },
        body: JSON.stringify({ name: streamSave.name, ext: 'mp4', mime: 'video/mp4' }),
      });
      if (sr.ok) {
        const sj = await sr.json();
        if (sj?.sid) {
          streamSid = sj.sid;
          useStream = true;
        }
      } else if (sr.status === 409) {
        const ej = await sr.json().catch(() => ({}));
        throw new Error(ej.error || 'រក Folder ដាក់វីដេអូមិនឃើញ');
      } else {
        console.warn('[export-stream] unavailable, status:', sr.status);
      }
    } catch (e) {
      if (/រក Folder/.test(e?.message || '')) throw e;
      console.warn('[export-stream] start failed, falling back to Blob:', e?.message || e);
    }
  }

  const canvas = document.createElement('canvas');
  const stage = new Stage(canvas);
  stage.exportMode = true;
  stage.setSize(ratio, width);
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  // High-quality smoothing keeps Khmer glyphs, outlines & scaled sprites crisp in ALL exports (including Eco)
  if (stage.c && 'imageSmoothingQuality' in stage.c) stage.c.imageSmoothingQuality = 'high';

  const arrayTarget = useStream ? null : new ArrayBufferTarget();
  const target = useStream
    ? new StreamTarget({
        chunked: true,
        chunkSize: STREAM_CHUNK_BYTES,
        onData(data, position) {
          // Copy synchronously because mp4-muxer may reuse its internal chunk buffer
          const chunkCopy = data.slice();
          pendingBytes += chunkCopy.byteLength;
          writeChain = writeChain.then(async () => {
            if (streamErr) return;
            const wr = await fetch(`/api/export-stream/${streamSid}?pos=${position}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/octet-stream', ...sHeaders },
              body: chunkCopy,
            });
            if (!wr.ok) {
              const ej = await wr.json().catch(() => ({}));
              const rawMsg = ej.error || `Stream write HTTP ${wr.status}`;
              const hint = (wr.status === 404 || /រកមិនឃើញ Export stream/.test(rawMsg))
                ? `${rawMsg} — សូមបិទ-បើក Server (start-cluster.bat) ឬ Desktop App ឡើងវិញ រួចសាក Export ម្តងទៀត`
                : rawMsg;
              throw new Error(hint);
            }
          }).catch(e => {
            streamErr ||= e;
          }).finally(() => {
            pendingBytes = Math.max(0, pendingBytes - chunkCopy.byteLength);
          });
        },
      })
    : arrayTarget;

  const muxer = new Muxer({
    target,
    fastStart: useStream ? false : 'in-memory',
    video: { codec: 'avc', width, height, frameRate: fps },
    audio: { codec: a.name, numberOfChannels: 2, sampleRate: RATE },
  });

  let failed = null;
  const error = e => { failed ||= e; };
  const ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error });
  const ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error });
  const isHw = v.hardwareAcceleration === 'prefer-hardware';
  // Deeper non-eco encoder queue overlaps CPU canvas draw & GPU encode with zero stalls
  const maxQueue = eco ? (isHw ? 6 : 3) : (isHw ? 32 : 12);
  const maxPendingUpload = eco ? MAX_PENDING_UPLOAD_BYTES : FAST_PENDING_UPLOAD_BYTES;
  const yieldEveryMs = eco ? 40 : 110;
  try { trimAllStageCaches(false); } catch { /* ignore */ }

  if (typeof window !== 'undefined') { window.__KAS_BUSY_EXPORT__ = true; window.__KAS_EXPORT_PCT__ = 0; }
  try {
    ve.configure(v);
    ae.configure(a.cfg);
    const total = Math.max(1, Math.floor(tl.dur * fps));
    const frameDurUs = Math.round(1e6 / fps);
    const isVirtualAudio = Boolean(audio?.isVirtualAudio && typeof audio.renderRange === 'function');
    const L = isVirtualAudio ? null : audio.getChannelData(0);
    const R = isVirtualAudio ? null : audio.getChannelData(1);
    const chunk = RATE;
    const vL = isVirtualAudio ? new Float32Array(chunk) : null;
    const vR = isVirtualAudio ? new Float32Array(chunk) : null;
    const len = Math.min(isVirtualAudio ? audio.length : L.length, Math.round(total / fps * RATE));
    const reusablePcm = new Float32Array(chunk * 2);
    const startedAt = performance.now();
    let pos = 0;
    let lastProgressAt = 0;

    for (let i = 0; i < total; i++) {
      if (cancelled()) return null;
      if (failed) throw failed;
      if (streamErr) throw streamErr;

      // Keep audio slightly ahead of video so the MP4 stays interleaved
      const curSec = i / fps;
      while (pos < len && pos / RATE <= curSec + 0.75) {
        const n = Math.min(chunk, len - pos);
        const data = n === chunk ? reusablePcm : new Float32Array(n * 2);
        if (isVirtualAudio) {
          audio.renderRange(pos, n, vL, vR);
          data.set(vL.subarray(0, n), 0);
          data.set(vR.subarray(0, n), n);
        } else {
          data.set(L.subarray(pos, pos + n), 0);
          data.set(R.subarray(pos, pos + n), n);
        }
        const ad = new AudioData({
          format: 'f32-planar',
          sampleRate: RATE,
          numberOfFrames: n,
          numberOfChannels: 2,
          timestamp: Math.round(pos / RATE * 1e6),
          data,
        });
        ae.encode(ad);
        ad.close();
        pos += n;
      }

      stage.draw(tl, curSec, { subs });
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: frameDurUs });
      ve.encode(frame, { keyFrame: i % keyframeInterval === 0 });
      frame.close();

      // Bounded upload backpressure keeps JS memory flat even on 60+ minute videos
      if (useStream && pendingBytes >= maxPendingUpload) {
        await writeChain;
        if (streamErr) throw streamErr;
      }
      while (ve.encodeQueueSize > maxQueue && !failed && !streamErr && !cancelled()) {
        await (eco ? yieldTask(2) : tick());
      }

      const now = performance.now();
      if (now - lastProgressAt >= yieldEveryMs || i === total - 1) {
        lastProgressAt = now;
        const pct = (i + 1) / total;
        const elapsedSec = Math.max(0.05, (now - startedAt) / 1000);
        const encFps = Math.round((i + 1) / elapsedSec);
        const etaSec = pct > 0.02 ? Math.max(0, (elapsedSec / pct) * (1 - pct)) : 0;
        if (typeof window !== 'undefined') window.__KAS_EXPORT_PCT__ = Math.round(pct * 100);
        onProgress?.(pct, { fps: encFps, etaSec, encoder: isHw ? 'HW' : 'SW', targetFps: fps });
        // MessageChannel yield avoids Chrome's 4ms/1000ms setTimeout clamp on Web & background tabs!
        await (eco ? yieldTask(2) : tick());
      }
    }

    await ve.flush();
    await ae.flush();
    if (failed) throw failed;
    if (streamErr) throw streamErr;
    muxer.finalize();

    if (useStream) {
      await writeChain;
      if (streamErr) throw streamErr;
      const fr = await fetch(`/api/export-stream/${streamSid}/finish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...sHeaders },
      });
      const fj = await fr.json().catch(() => ({}));
      if (!fr.ok) throw new Error(fj.error || 'រក្សាទុកមិនបាន');
      streamFinished = true;
      try {
        const api = window?.pywebview?.api || window?.parent?.pywebview?.api;
        api?.notifyUser?.('Export វីដេអូរួចរាល់! 🎉', `${quality} ${ratio} · ${((fj.size || 0) / 1e6).toFixed(1)} MB`);
      } catch { /* ignore */ }
      return { ...fj, streamed: true, quality };
    }

    const outBlob = new Blob([arrayTarget.buffer], { type: 'video/mp4' });
    try {
      const api = window?.pywebview?.api || window?.parent?.pywebview?.api;
      api?.notifyUser?.('Export វីដេអូរួចរាល់! 🎉', `ទំហំ ${quality} ${ratio} · ${(outBlob.size / 1e6).toFixed(1)} MB`);
    } catch { /* ignore */ }
    return outBlob;
  } finally {
    if (typeof window !== 'undefined') { window.__KAS_BUSY_EXPORT__ = false; window.__KAS_EXPORT_PCT__ = null; }
    try { if (ve.state !== 'closed') ve.close(); } catch { /* ignore */ }
    try { if (ae.state !== 'closed') ae.close(); } catch { /* ignore */ }
    // Strictly free GPU backing stores & remove temporary export Stage from liveStages
    try { unregisterStage(stage); } catch { /* ignore */ }
    try { canvas.width = 0; canvas.height = 0; } catch { /* ignore */ }
    if (useStream && streamSid && !streamFinished) {
      fetch(`/api/export-stream/${streamSid}`, { method: 'DELETE', headers: sHeaders, keepalive: true }).catch(() => {});
    }
  }
}
