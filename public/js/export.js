// Frame-exact MP4 export with WebCodecs. Runs faster than real time and keeps working in a background tab.
import { Muxer, ArrayBufferTarget } from '/vendor/mp4-muxer.mjs';
import { Stage, FULL } from './stage.js';
import { RATE } from './audio.js';

const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
const FPS = 30;

async function pickVideo(width, height) {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
    const cfg = { codec, width, height, bitrate: 5_500_000, framerate: FPS, hardwareAcceleration, avc: { format: 'avc' } };
    if ((await VideoEncoder.isConfigSupported(cfg).catch(() => null))?.supported) return cfg;
  }
  return null;
}
async function pickAudio() {
  if (typeof AudioEncoder === 'undefined') return null;
  for (const [codec, name] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    const cfg = { codec, sampleRate: RATE, numberOfChannels: 2, bitrate: 160_000 };
    if ((await AudioEncoder.isConfigSupported(cfg).catch(() => null))?.supported) return { cfg, name };
  }
  return null;
}

export async function exportMp4({ tl, audio, ratio, subs, onProgress, cancelled }) {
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

  const [width, height] = FULL[ratio], v = await pickVideo(width, height), a = await pickAudio();
  if (!v || !a) throw new Error('កម្មវិធីអ៊ីនធឺណិតនេះមិនអាច Export MP4 បានទេ។ សូមបើក Studio ក្នុង Chrome ឬ Edge ជំនាន់ថ្មី។');
  const canvas = document.createElement('canvas'), stage = new Stage(canvas); stage.setSize(ratio, width);
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, fastStart: 'in-memory', video: { codec: 'avc', width, height, frameRate: FPS }, audio: { codec: a.name, numberOfChannels: 2, sampleRate: RATE } });
  let failed = null; const error = e => { failed ||= e; };
  const ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error }), ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error });
  if (typeof window !== 'undefined') { window.__KAS_BUSY_EXPORT__ = true; window.__KAS_EXPORT_PCT__ = 0; }
  try {
    ve.configure(v); ae.configure(a.cfg);
    const total = Math.floor(tl.dur * FPS), L = audio.getChannelData(0), R = audio.getChannelData(1), len = Math.min(L.length, Math.round(total / FPS * RATE)), chunk = RATE;
    let pos = 0;
    for (let i = 0; i < total; i++) {
      if (cancelled()) return null;
      if (failed) throw failed;
      // keep sound slightly ahead of picture so the file stays interleaved
      while (pos < len && pos / RATE <= i / FPS + .5) {
        const n = Math.min(chunk, len - pos), data = new Float32Array(n * 2); data.set(L.subarray(pos, pos + n)); data.set(R.subarray(pos, pos + n), n);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(pos / RATE * 1e6), data }); ae.encode(ad); ad.close(); pos += n;
      }
      stage.draw(tl, i / FPS, { subs });
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      ve.encode(frame, { keyFrame: i % 60 === 0 }); frame.close();
      while (ve.encodeQueueSize > 6 && !failed && !cancelled()) await tick();
      if (i % 6 === 0) {
        const pct = i / total;
        if (typeof window !== 'undefined') window.__KAS_EXPORT_PCT__ = Math.round(pct * 100);
        onProgress(pct);
        await tick();
      }
    }
    await ve.flush(); await ae.flush(); if (failed) throw failed;
    muxer.finalize();
    const outBlob = new Blob([target.buffer], { type: 'video/mp4' });
    try {
      const api = window?.pywebview?.api || window?.parent?.pywebview?.api;
      api?.notifyUser?.('Export វីដេអូរួចរាល់! 🎉', `ទំហំ ${ratio} · ${(outBlob.size / 1e6).toFixed(1)} MB`);
    } catch { /* ignore */ }
    return outBlob;
  } finally {
    if (typeof window !== 'undefined') { window.__KAS_BUSY_EXPORT__ = false; window.__KAS_EXPORT_PCT__ = null; }
    if (ve.state !== 'closed') ve.close(); if (ae.state !== 'closed') ae.close();
  }
}
