// Pure Google AI Studio Gemini TTS 48kHz Human Voices, studio mastering, music, sound effects and stereo mix.
import { rng } from './story.js';
import { INDOOR } from './places.js';
import { detectBeatEmotion, applyVoiceEmotionDsp, emotionDuckFactor, injectEmotionAudio, funnySettings } from './funny-emotion-audio.js';
import { injectCinemaAudio } from './cinema-audio.js';
import { isGhostVoiceRole, processGhostVoiceStereo } from './horror-sfx-cinema.js';
import { getStoryVoicePrefs, geminiVoiceSpecFor, getActiveTtsProvider } from './gemini-tts-studio.js';

export const RATE = 48000;
const { sin, PI, exp, max, min, abs, floor, sqrt, pow } = Math;
const TAU = PI * 2;

// ---------- Google Gemini AI Studio Realistic Human Voices ----------
export function voiceFor(story, who, lang, narrator, emo = null, providerOverride = null) {
  return geminiVoiceSpecFor(story, who, lang, narrator, funnySettings.emotionVoice ? emo : null, providerOverride);
}

// Studio broadcast voice polish: when server already mastered at 48 kHz (VoxCPM2), skip double-EQ!
function masterHumanVoice(raw, { alreadyMastered = false } = {}) {
  // Trim only dead digital silence while preserving soft Khmer initial consonants (45ms lead-in) and natural tail (175ms)
  const th = 0.0012;
  let s = 0, e = raw.length - 1;
  while (s < e && abs(raw[s]) < th) s++;
  while (e > s && abs(raw[e]) < th) e--;
  s = max(0, s - floor(RATE * 0.045));
  e = min(raw.length, e + floor(RATE * 0.175));

  const len = max(1, e - s);
  const pcm = new Float32Array(len);

  if (alreadyMastered) {
    // Preserve VoxCPM2 FFmpeg 48 kHz cinema mastering untouched; apply only silky edge fades + safety ceiling
    const fadeIn = min(floor(RATE * 0.010), floor(len * 0.25));
    const fadeOut = min(floor(RATE * 0.024), floor(len * 0.25));
    for (let i = 0; i < len; i++) {
      let v = raw[s + i];
      if (v > 0.92) v = 0.92;
      else if (v < -0.92) v = -0.92;
      if (i < fadeIn) v *= 0.5 - 0.5 * Math.cos((i / fadeIn) * PI);
      if (i >= len - fadeOut) v *= 0.5 - 0.5 * Math.cos(((len - 1 - i) / max(1, fadeOut)) * PI);
      pcm[i] = v;
    }
    return pcm;
  }

  // Fallback polish for unmastered sources: 75Hz high-pass + gentle presence + RMS leveling
  const rc = 1 / (TAU * 75);
  const dt = 1 / RATE;
  const alphaHp = rc / (rc + dt);
  let prevIn = 0, prevOut = 0;
  let lpPrev = 0;
  const lpAlpha = 0.18;

  let sumSq = 0, activeN = 0, pk = 0;
  for (let i = 0; i < len; i++) {
    const x = raw[s + i];
    const hp = alphaHp * (prevOut + x - prevIn);
    prevIn = x;
    prevOut = hp;
    lpPrev += (hp - lpPrev) * lpAlpha;
    const air = hp - lpPrev;
    const v = hp + air * 0.12;
    pcm[i] = v;
    const q = abs(v);
    if (q > 0.012) { sumSq += v * v; activeN++; }
    if (q > pk) pk = q;
  }

  const rms = sqrt(sumSq / max(1, activeN));
  const gain = min(0.17 / max(0.01, rms), 1.05 / max(0.01, pk));
  const fadeIn = min(floor(RATE * 0.012), floor(len * 0.25));
  const fadeOut = min(floor(RATE * 0.028), floor(len * 0.25));

  for (let i = 0; i < len; i++) {
    let v = pcm[i] * gain;
    const av = abs(v);
    if (av > 0.78) {
      const excess = (av - 0.78) / 0.22;
      v = Math.sign(v) * (0.78 + 0.17 * (excess / (1 + excess)));
    }
    if (i < fadeIn) v *= 0.5 - 0.5 * Math.cos((i / fadeIn) * PI);
    if (i >= len - fadeOut) v *= 0.5 - 0.5 * Math.cos(((len - 1 - i) / max(1, fadeOut)) * PI);
    pcm[i] = v;
  }
  return pcm;
}

const decoder = new OfflineAudioContext(1, 1, RATE);
const clipCache = new Map();
const MAX_CLIP_CACHE_ENTRIES = 160;
const MAX_CLIP_CACHE_SAMPLES = RATE * 360; // ~6 min decoded PCM (~69 MB Float32 per tab ceiling)
let clipCacheSamples = 0;

function clipCacheSet(key, clip) {
  const prev = clipCache.get(key);
  if (prev) { clipCache.delete(key); clipCacheSamples -= prev.pcm?.length || 0; }
  const len = clip?.pcm?.length || 0;
  while ((clipCache.size >= MAX_CLIP_CACHE_ENTRIES || clipCacheSamples + len > MAX_CLIP_CACHE_SAMPLES) && clipCache.size > 0) {
    const oldest = clipCache.keys().next().value;
    const oc = clipCache.get(oldest);
    clipCache.delete(oldest);
    clipCacheSamples -= oc?.pcm?.length || 0;
  }
  clipCache.set(key, clip);
  clipCacheSamples += len;
}

export function clearAudioClipCache() {
  const count = clipCache.size;
  clipCache.clear();
  clipCacheSamples = 0;
  return count;
}

export function audioClipCacheStats() {
  return { entries: clipCache.size, approxMB: Number(((clipCacheSamples * 4) / 1e6).toFixed(1)) };
}

function buildClip(raw, emoTag = '', look = null, isNarrator = false, { alreadyMastered = false } = {}) {
  let pcm = masterHumanVoice(raw, { alreadyMastered });
  // Narrator stays smooth, even, and natural from start to end (no per-beat volume/emotion jumps!)
  if (emoTag && !isNarrator) pcm = applyVoiceEmotionDsp(pcm, emoTag, look);
  const hop = RATE / 50, env = new Float32Array(Math.ceil(pcm.length / hop));
  for (let i = 0; i < env.length; i++) {
    let q = 0;
    for (let j = i * hop; j < min(pcm.length, (i + 1) * hop); j++) q = max(q, abs(pcm[j]));
    env[i] = min(1, max(0, q - 0.04) * 2.4);
  }
  return { pcm, env, dur: pcm.length / RATE };
}

function readBeatTune(beatId) {
  try {
    const all = JSON.parse(localStorage.getItem('kas-beat-tune-v1') || '{}');
    const t = all && beatId ? all[beatId] : null;
    return {
      rateOffset: Number(t?.rateOffset) || 0,
      pitchOffset: Number(t?.pitchOffset) || 0,
    };
  } catch {
    return { rateOffset: 0, pitchOffset: 0 };
  }
}

function clipCacheKey(req, emoTag, look, provider = 'auto') {
  return JSON.stringify({
    v: 3,
    text: req.text,
    voice: req.voice,
    nar: req.isNarrator ? 1 : 0,
    prov: provider || 'auto',
    tune: req.tune || 'normal',
    em: req.emotionStyleMode || 'strict',
    mast: req.mastering || 'cinema',
    voicePrompt: req.personaPrompt || req.voicePrompt || '',
    stylePrompt: req.isNarrator ? '' : (req.emotionStyle || req.stylePrompt || ''),
    anchorKey: req.anchorKey || '',
    ref: req.referenceVoiceId || '',
    cfg: req.cfgValue || 2.0,
    steps: req.inferenceTimesteps || 12,
    emo: req.isNarrator ? '' : (emoTag || ''),
    ro: Number(req.rateOffset) || 0,
    po: Number(req.pitchOffset) || 0,
    look: look || '',
  });
}

// Cancellable wait helper: exits immediately when user clicks Cancel (បោះបង់).
async function sleepCancellable(ms, cancelled = null) {
  const end = Date.now() + Math.max(0, ms);
  while (Date.now() < end) {
    if (cancelled?.()) return false;
    await new Promise(res => setTimeout(res, Math.min(150, end - Date.now())));
  }
  return !cancelled?.();
}

export const MAX_FETCH_TRANSIENT_ATTEMPTS = 3;
export const MAX_TRANSIENT_RETRY_ROUNDS = 3;

export function isPermanentTtsError(msg = '', status = 0) {
  const code = Number(status) || 0;
  if ([400, 401, 403, 404, 422].includes(code)) return true;
  const text = String(msg || '');
  return /unauthorized|forbidden|invalid.?api.?key|missing.?engine|engine.?missing|not.?installed|no.?such.?file|enoent|module.?not.?found|modulenotfounderror|importerror|daemon.?exit|exited.?repeatedly|crash.?loop|អស់ Quota ប្រចាំថ្ងៃ|daily.?quota|license.?invalid|permission.?denied|disabled/i.test(text);
}

export function isTransientTtsError(msg = '', status = 0) {
  if (isPermanentTtsError(msg, status)) return false;
  if ([408, 425, 429, 500, 502, 503, 504].includes(Number(status))) return true;
  return /សំណើច្រើនពេក|too many|rate.?limit|busy|queue|timeout|timed out|failed to fetch|network|econnreset|etimedout|socket|502|503|504|429/i.test(String(msg || ''));
}

// Zero-socket-hold async TTS fetch with bounded retries:
// stops immediately on permanent errors (401/403/missing engine/daemon crash) and caps transient retries at 3 attempts.
async function fetchVoxAudio(payload, cancelled = null, onWait = null) {
  let attempt = 0;
  while (!cancelled?.()) {
    let r;
    try {
      r = await fetch('/api/tts-async', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      // Fallback if an older server instance lacks /api/tts-async
      if (r.status === 404) {
        r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (!r.ok) {
          const errJson = await r.json().catch(() => ({}));
          const msg = errJson.error || 'TTS HTTP ' + r.status;
          if (isTransientTtsError(msg, r.status) && attempt < MAX_FETCH_TRANSIENT_ATTEMPTS) {
            attempt++;
            const waitMs = min(6_000, max(600, (Number(r.headers?.get?.('Retry-After')) * 1000) || Number(errJson.retryAfterMs) || (1000 * attempt)));
            onWait?.(`⏳ ${msg} — រង់ចាំ ${Math.ceil(waitMs / 1000)}s រួចសាកវិញ (${attempt}/${MAX_FETCH_TRANSIENT_ATTEMPTS})`);
            if (!(await sleepCancellable(waitMs, cancelled))) throw new Error('cancelled');
            continue;
          }
          throw Object.assign(new Error(msg), { status: r.status, permanent: isPermanentTtsError(msg, r.status) });
        }
        const eng = r.headers?.get?.('X-TTS-Engine') || '';
        return { pcm: (await decoder.decodeAudioData(await r.arrayBuffer())).getChannelData(0), engineUsed: eng };
      }
      if (r.status === 200) {
        const eng = r.headers?.get?.('X-TTS-Engine') || '';
        const fallbackUsed = r.headers?.get?.('X-TTS-Fallback') === '1';
        return { pcm: (await decoder.decodeAudioData(await r.arrayBuffer())).getChannelData(0), engineUsed: eng, fallbackUsed };
      }
      if (r.status !== 202) {
        const errJson = await r.json().catch(() => ({}));
        const msg = errJson.error || 'TTS HTTP ' + r.status;
        if (isTransientTtsError(msg, r.status) && attempt < MAX_FETCH_TRANSIENT_ATTEMPTS) {
          attempt++;
          const waitMs = min(6_000, max(600, (Number(r.headers?.get?.('Retry-After')) * 1000) || Number(errJson.retryAfterMs) || (1000 * attempt)));
          onWait?.(`⏳ ${msg} — រង់ចាំ ${Math.ceil(waitMs / 1000)}s រួចសាកវិញ (${attempt}/${MAX_FETCH_TRANSIENT_ATTEMPTS})`);
          if (!(await sleepCancellable(waitMs, cancelled))) throw new Error('cancelled');
          continue;
        }
        throw Object.assign(new Error(msg), { status: r.status, permanent: isPermanentTtsError(msg, r.status) });
      }
    } catch (netErr) {
      if (netErr?.message === 'cancelled' || cancelled?.()) throw new Error('cancelled');
      if (netErr?.permanent) throw netErr;
      const msg = netErr?.message || String(netErr);
      if (isTransientTtsError(msg, netErr?.status || 0) && attempt < MAX_FETCH_TRANSIENT_ATTEMPTS) {
        attempt++;
        const waitMs = min(6_000, 1000 * attempt);
        onWait?.(`⏳ កំពុងរង់ចាំការភ្ជាប់សម្លេង ${Math.ceil(waitMs / 1000)}s... (${attempt}/${MAX_FETCH_TRANSIENT_ATTEMPTS})`);
        if (!(await sleepCancellable(waitMs, cancelled))) throw new Error('cancelled');
        continue;
      }
      throw Object.assign(new Error(msg), { status: netErr?.status || 0, permanent: isPermanentTtsError(msg, netErr?.status || 0) });
    }

    const { jobId } = await r.json();
    if (!jobId) throw new Error('Server returned no TTS jobId');

    const deadline = Date.now() + 90_000;
    let pollMs = 60;
    let timedOut = false;
    while (Date.now() < deadline) {
      if (cancelled?.()) {
        fetch(`/api/jobs/${encodeURIComponent(jobId)}`, { method: 'DELETE' }).catch(() => {});
        throw new Error('cancelled');
      }
      await new Promise(res => setTimeout(res, pollMs));
      pollMs = min(320, Math.round(pollMs * 1.25));
      let jr;
      try { jr = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`); } catch { continue; }
      if (!jr.ok) continue;
      const { job } = await jr.json().catch(() => ({}));
      if (!job) continue;
      if (job.status === 'done') {
        const audioUrl = job.result?.audioUrl;
        if (!audioUrl) throw new Error('TTS job completed without audioUrl');
        const ar = await fetch(audioUrl);
        if (!ar.ok) {
          if (isTransientTtsError('', ar.status) && attempt < MAX_FETCH_TRANSIENT_ATTEMPTS) { attempt++; timedOut = true; break; }
          throw Object.assign(new Error('Failed to download cached TTS audio HTTP ' + ar.status), { status: ar.status, permanent: isPermanentTtsError('', ar.status) });
        }
        const eng = job.result?.engineUsed || ar.headers?.get?.('X-TTS-Engine') || '';
        const fallbackUsed = Boolean(job.result?.fallbackUsed);
        return { pcm: (await decoder.decodeAudioData(await ar.arrayBuffer())).getChannelData(0), engineUsed: eng, fallbackUsed };
      }
      if (job.status === 'failed' || job.status === 'cancelled') {
        const msg = job.error || 'TTS job failed';
        if (isTransientTtsError(msg, 0) && attempt < MAX_FETCH_TRANSIENT_ATTEMPTS) {
          attempt++;
          const waitMs = min(6_000, 1200 * attempt);
          onWait?.(`⏳ ${msg.slice(0, 80)} — រង់ចាំ ${Math.ceil(waitMs / 1000)}s រួចសាកវិញ (${attempt}/${MAX_FETCH_TRANSIENT_ATTEMPTS})`);
          if (!(await sleepCancellable(waitMs, cancelled))) throw new Error('cancelled');
          timedOut = true;
          break;
        }
        throw Object.assign(new Error(msg), { permanent: isPermanentTtsError(msg, 0) });
      }
    }
    if (!timedOut) {
      if (attempt >= MAX_FETCH_TRANSIENT_ATTEMPTS) throw new Error('TTS job timed out');
      attempt++;
      onWait?.(`⏳ TTS job យឺត — កំពុងសាកម្តងទៀត (${attempt}/${MAX_FETCH_TRANSIENT_ATTEMPTS})`);
      if (!(await sleepCancellable(1200, cancelled))) throw new Error('cancelled');
    }
  }
  throw new Error('cancelled');
}

async function fetchVoxPcm(payload, cancelled = null) {
  return (await fetchVoxAudio(payload, cancelled)).pcm;
}

// Estimate Khmer/English acoustic speaking bounds so skipped words, dropped lines, or runaway loops are caught!
export function expectedSpeechBounds(text) {
  const clean = String(text || '').replace(/[\u200B-\u200D\u2060\uFEFF\s។៖,!?;…"'«»]+/g, '');
  // Count base pronounceable units (ignoring Khmer subscript coeng marker \u17D2 so weights stay fair)
  const units = clean.replace(/\u17D2/g, '').length;
  const minDur = max(0.32, units * 0.036); // fast speech ceiling (~27 units/s) -> below this = skipped words!
  const maxDur = max(2.8, units * 0.24 + 1.8); // slow expressive ceiling -> above this = runaway/loop!
  return { units, minDur, maxDur };
}

export function verifyClipCompleteness(raw, text, sampleRate = RATE) {
  if (!raw || raw.length < floor(sampleRate * 0.2)) return { ok: false, reason: 'too_short_raw' };
  const th = 0.003;
  let s = 0, e = raw.length - 1, peak = 0, active = 0;
  for (let i = 0; i < raw.length; i += 4) {
    const a = abs(raw[i]);
    if (a > peak) peak = a;
    if (a > th) active++;
  }
  if (peak < 0.025) return { ok: false, reason: 'silent' };
  while (s < e && abs(raw[s]) < th) s++;
  while (e > s && abs(raw[e]) < th) e--;
  const speechDur = (e - s) / sampleRate;
  const activeRatio = active / max(1, Math.ceil(raw.length / 4));
  const { units, minDur, maxDur } = expectedSpeechBounds(text);
  if (units >= 6 && speechDur < minDur) return { ok: false, reason: 'skipped_or_truncated', speechDur, minDur };
  if (units >= 6 && speechDur > maxDur) return { ok: false, reason: 'runaway_or_merged', speechDur, maxDur };
  if (activeRatio < 0.04) return { ok: false, reason: 'low_speech_density', activeRatio };
  return { ok: true, speechDur, peak, activeRatio };
}

function encodePcm16WavBase64(pcm, sampleRate = RATE) {
  const n = pcm.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const ws = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE');
  ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  ws(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const s = max(-1, min(1, pcm[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function persistSplitSliceAsync(req, pcm, provider = 'gemini') {
  if (typeof fetch !== 'function' || !pcm || pcm.length < RATE * 0.25) return;
  try {
    const audio_b64 = encodePcm16WavBase64(pcm, RATE);
    fetch('/api/gemini-tts/cache-put', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: req.text,
        voice: req.voice,
        isNarrator: Boolean(req.isNarrator),
        provider,
        stylePrompt: req.isNarrator ? '' : (req.stylePrompt || ''),
        languageCode: req.languageCode || 'km-KH',
        model: req.model || 'auto',
        audio_b64,
      }),
    }).catch(() => {});
  } catch { /* non-fatal */ }
}

async function loadClip(req, emo = null, look = null, { forceFresh = false, stepsOverride = null, cancelled = null, provider = 'auto', onStatus = null } = {}) {
  const isNarrator = Boolean(req.isNarrator);
  const emoTag = !isNarrator && funnySettings.emotionVoice ? (emo || '') : '';
  const key = clipCacheKey(req, emoTag, look, provider);
  if (!forceFresh && clipCache.has(key)) return clipCache.get(key);

  const effProvider = provider === 'voxcpm' || provider === 'edge' ? provider : (req.provider === 'voxcpm' ? 'voxcpm' : 'edge');
  const isVox = effProvider === 'voxcpm';
  const steps = stepsOverride ?? (req.inferenceTimesteps || (isVox ? 12 : 1));
  const res = await fetchVoxAudio({
    text: req.text,
    voice: req.voice,
    voiceId: req.voiceId || req.voice,
    cloneMode: isVox ? (req.cloneMode || 'reference') : undefined,
    tune: isVox ? (req.tune || 'normal') : undefined,
    mastering: isVox ? (req.mastering || 'cinema') : undefined,
    emotionStyleMode: isVox ? (req.emotionStyleMode || 'strict') : undefined,
    useStyleTag: isVox ? (req.useStyleTag !== false) : undefined,
    cleanRefNoise: isVox ? (req.cleanRefNoise !== false) : undefined,
    isNarrator,
    provider: effProvider,
    hybridFallback: isVox ? Boolean(req.hybridFallback) : false,
    edgeFallbackVoice: isVox ? (req.edgeFallbackVoice || '') : '',
    anchorKey: isVox ? (req.anchorKey || '') : '',
    personaPrompt: isVox ? (req.personaPrompt || req.voicePrompt || '') : '',
    emotionStyle: isNarrator ? '' : (req.emotionStyle || req.stylePrompt || ''),
    stylePrompt: isNarrator ? '' : (req.emotionStyle || req.stylePrompt || ''),
    steps,
    cfgValue: Number(req.cfgValue) || 2.0,
    languageCode: req.languageCode || 'km-KH',
    model: isVox ? (req.model || 'sumnim/VoxCPM2-Khmer') : 'edge-tts',
    rateOffset: Number(req.rateOffset) || 0,
    pitchOffset: Number(req.pitchOffset) || 0,
    useCache: !forceFresh,
  }, cancelled, onStatus);
  let a = res.pcm;
  let engineUsed = String(res.engineUsed || '');
  let fallbackUsed = Boolean(res.fallbackUsed);
  let check = verifyClipCompleteness(a, req.text, RATE);
  // Automatic integrity retry on stronger Flash model ONLY when using Gemini (never switch engines on Edge/VoxCPM!)
  if (!check.ok && !forceFresh && effProvider !== 'edge' && effProvider !== 'voxcpm' && /^gemini-tts/i.test(engineUsed)) {
    const retryRes = await fetchVoxAudio({
      text: req.text,
      voice: req.voice,
      isNarrator,
      provider,
      stylePrompt: isNarrator ? '' : (req.stylePrompt || ''),
      languageCode: req.languageCode || 'km-KH',
      model: 'gemini-3.8-flash-tts',
      useCache: false,
    }, cancelled, onStatus);
    a = retryRes.pcm;
    engineUsed = String(retryRes.engineUsed || engineUsed);
    fallbackUsed = Boolean(retryRes.fallbackUsed);
    check = verifyClipCompleteness(a, req.text, RATE);
  }
  const alreadyMastered = /^voxcpm/i.test(engineUsed);
  const clip = buildClip(a, emoTag, look, isNarrator, { alreadyMastered });
  clip.verified = check.ok;
  clip.engineUsed = engineUsed;
  clip.fallbackUsed = fallbackUsed;
  // Never permanently cache a transient Google Translate or VoxCPM-offline fallback clip in browser memory!
  if (check.ok && !fallbackUsed && !/^builtin-instant/i.test(engineUsed)) clipCacheSet(key, clip);
  return clip;
}

// ---------- Fast Multi-Beat Acoustic Pause-Valley Splitter (DP alignment) ----------
// Weighted Khmer/Latin speech length (ignores silent ZW chars & coeng marker, counts punctuation pauses).
function speechWeight(text) {
  const s = String(text || '').replace(/[\u200B-\u200D\uFEFF]/g, '');
  let w = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], code = ch.charCodeAt(0);
    if (code === 0x17D2) continue;
    if (i > 0 && s.charCodeAt(i - 1) === 0x17D2) { w += 0.55; continue; }
    if ((code >= 0x17B6 && code <= 0x17D3) || code === 0x17DD) { w += 0.25; continue; }
    if (/\s/.test(ch)) { w += 0.1; continue; }
    if (/[។៕!?…]/.test(ch)) { w += 3.0; continue; }
    if (/[,;៖]/.test(ch)) { w += 1.8; continue; }
    w += 1;
  }
  return max(4, w);
}

export function splitBatchedAudio(raw, texts, sampleRate = RATE) {
  const k = texts.length;
  if (k <= 1) return [raw];

  // Trim outer leading/trailing silence first so expected proportional targets align accurately
  const outerTh = 0.0045;
  let s0 = 0, s1 = raw.length - 1;
  while (s0 < s1 && abs(raw[s0]) < outerTh) s0++;
  while (s1 > s0 && abs(raw[s1]) < outerTh) s1--;
  s0 = max(0, s0 - floor(sampleRate * 0.04));
  s1 = min(raw.length, s1 + floor(sampleRate * 0.06));
  const audio = raw.subarray(s0, s1);
  const L = audio.length;
  if (L < k * sampleRate * 0.4) return null;

  // 10ms RMS energy frames
  const hop = max(1, floor(sampleRate / 100));
  const nF = floor(L / hop);
  const rms = new Float32Array(nF);
  const active = [];
  for (let f = 0; f < nF; f++) {
    let sum = 0;
    const base = f * hop;
    for (let j = 0; j < hop; j++) { const v = audio[base + j]; sum += v * v; }
    const val = sqrt(sum / hop);
    rms[f] = val;
    if (val > 0.01) active.push(val);
  }
  active.sort((a, b) => a - b);
  const medActive = active.length ? active[floor(active.length * 0.5)] : 0.08;

  const weights = texts.map(speechWeight);
  const totalW = weights.reduce((a, b) => a + b, 0);
  const targets = [];
  let accW = 0;
  for (let m = 0; m < k - 1; m++) {
    accW += weights[m];
    targets.push(L * (accW / totalW));
  }

  const findValleys = (thresh, minFrames) => {
    const out = [];
    const marginF = floor(0.32 * 100);
    let i = marginF;
    while (i < nF - marginF) {
      if (rms[i] < thresh) {
        const start = i;
        let minR = rms[i], minAt = i;
        while (i < nF - marginF && rms[i] < thresh) {
          if (rms[i] < minR) { minR = rms[i]; minAt = i; }
          i++;
        }
        const frames = i - start;
        if (frames >= minFrames) {
          const mid = floor(((start + i) * 0.5) * hop);
          out.push({ pos: mid, quietAt: minAt * hop, durMs: frames * 10, depth: 1 - minR / max(0.001, thresh) });
        }
      } else i++;
    }
    return out;
  };

  const solveDp = valleys => {
    const M = k - 1, V = valleys.length;
    if (V < M) return null;
    const INF = 1e9;
    const minSeg = floor(sampleRate * 0.36);
    const maxShift = L * 0.34;
    const dp = Array.from({ length: M }, () => new Float64Array(V).fill(INF));
    const prev = Array.from({ length: M }, () => new Int32Array(V).fill(-1));

    for (let j = 0; j < V; j++) {
      const p = valleys[j].pos;
      if (p < minSeg || L - p < (M) * minSeg) continue;
      const dist = abs(p - targets[0]);
      if (dist > maxShift) continue;
      dp[0][j] = dist / L - 0.14 * min(1, valleys[j].durMs / 420) - 0.04 * valleys[j].depth;
    }

    for (let m = 1; m < M; m++) {
      for (let j = m; j < V; j++) {
        const p = valleys[j].pos;
        if (L - p < (M - m) * minSeg) continue;
        const dist = abs(p - targets[m]);
        if (dist > maxShift) continue;
        const localCost = dist / L - 0.14 * min(1, valleys[j].durMs / 420) - 0.04 * valleys[j].depth;
        let best = INF, bestI = -1;
        for (let i = m - 1; i < j; i++) {
          if (dp[m - 1][i] >= INF * 0.5) continue;
          if (p - valleys[i].pos < minSeg) continue;
          const cand = dp[m - 1][i] + localCost;
          if (cand < best) { best = cand; bestI = i; }
        }
        dp[m][j] = best;
        prev[m][j] = bestI;
      }
    }

    let bestEnd = INF, bestJ = -1;
    for (let j = M - 1; j < V; j++) {
      if (dp[M - 1][j] < bestEnd) { bestEnd = dp[M - 1][j]; bestJ = j; }
    }
    if (bestJ < 0 || bestEnd >= INF * 0.5) return null;

    const cuts = new Array(M);
    let cur = bestJ;
    for (let m = M - 1; m >= 0; m--) {
      cuts[m] = valleys[cur].pos;
      cur = prev[m][cur];
    }
    return cuts;
  };

  // Pass 1: crisp inter-sentence pause valleys (>= 120ms)
  const silTh1 = max(0.006, min(0.032, medActive * 0.18));
  let cuts = solveDp(findValleys(silTh1, 12));
  // Pass 2: slightly softer sentence pauses (>= 70ms)
  if (!cuts) cuts = solveDp(findValleys(min(0.040, silTh1 * 1.4), 7));
  if (!cuts) return null;

  const slices = [];
  let prevCut = 0;
  for (const c of cuts) {
    slices.push(audio.slice(prevCut, c));
    prevCut = c;
  }
  slices.push(audio.slice(prevCut));

  // Strict Acoustic Integrity Guard: reject the ENTIRE split if ANY line dropped words, stole phrases, or drifted!
  const totalSliceDur = slices.reduce((sum, s) => sum + s.length, 0) / sampleRate;
  for (let i = 0; i < k; i++) {
    const chk = verifyClipCompleteness(slices[i], texts[i], sampleRate);
    if (!chk.ok) return null;
    const expectedShare = weights[i] / totalW;
    const actualShare = (slices[i].length / sampleRate) / max(0.01, totalSliceDur);
    const ratio = actualShare / max(0.01, expectedShare);
    if (ratio < 0.68 || ratio > 1.48) return null;
  }
  return slices;
}

function joinBatchTexts(texts) {
  return texts.map(t => {
    const s = String(t || '').trim();
    return /[។!?….]$/.test(s) ? s : s + '។';
  }).join('\n\n');
}

// Per-line inline emotion tags inside Gemini Mega-Batch so EVERY line acts its own real emotion
// while finishing 16 lines in ONE single ~7s API call!
function joinBatchWithEmotions(batch) {
  return batch.map(it => {
    const s = String(it.req.text || '').trim();
    const punct = /[។!?….]$/.test(s) ? s : s + '។';
    const tag = String(it.req.stylePrompt || '').trim().replace(/[\[\]]/g, '');
    return tag ? `[${tag}] ${punct}` : punct;
  }).join('\n\n');
}

// Fast cached backend concurrency + active engine probe.
// Built-In Unlimited TTS has zero quota, so we ALWAYS synthesize 1 beat = 1 pure clip (ZERO cross-scene slicing bugs!).
let transportProbe = { ts: 0, concurrency: 24, isBuiltin: true, isVoxCpm: false, provider: 'auto', keyCount: 0 };
export function invalidateTtsTransportCache() {
  transportProbe.ts = 0;
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('kas:tts-provider-changed', invalidateTtsTransportCache);
}
async function detectTransportInfo(speedProfile) {
  const active = getActiveTtsProvider();
  const now = Date.now();
  if (now - transportProbe.ts < 6_000 && transportProbe.provider === active) return transportProbe;
  if (active === 'hybrid') {
    let voxOnline = false;
    let voxConc = 2;
    let edgeConc = max(8, min(32, Number(speedProfile?.maxParallelLocal) || 24));
    await Promise.all([
      fetch('/api/voxcpm/status', { signal: AbortSignal.timeout(3500) })
        .then(r => (r.ok ? r.json() : null))
        .then(st => { if (st?.online) { voxOnline = true; voxConc = Number(st.recommendedConcurrency) || 2; } })
        .catch(() => {}),
      fetch('/api/edge-tts/status', { signal: AbortSignal.timeout(3500) })
        .then(r => (r.ok ? r.json() : null))
        .then(st => { if (st?.recommendedConcurrency) edgeConc = Number(st.recommendedConcurrency) || edgeConc; })
        .catch(() => {}),
    ]);
    transportProbe = { ts: now, concurrency: edgeConc, voxConcurrency: voxConc, voxOnline, isBuiltin: !voxOnline, isVoxCpm: false, isHybrid: true, provider: 'hybrid', keyCount: 0 };
    return transportProbe;
  }
  if (active === 'voxcpm') {
    try {
      const r = await fetch('/api/voxcpm/status', { signal: AbortSignal.timeout(4000) });
      if (r.ok) {
        const st = await r.json();
        transportProbe = { ts: now, concurrency: Number(st.recommendedConcurrency) || 2, voxOnline: Boolean(st.online), isBuiltin: false, isVoxCpm: true, isHybrid: false, provider: 'voxcpm', keyCount: 0 };
        return transportProbe;
      }
    } catch { /* fallback */ }
    return { concurrency: 2, voxOnline: false, isBuiltin: false, isVoxCpm: true, isHybrid: false, provider: 'voxcpm', keyCount: 0 };
  }
  try {
    const r = await fetch('/api/edge-tts/status', { signal: AbortSignal.timeout(4000) });
    if (r.ok) {
      const st = await r.json();
      transportProbe = { ts: now, concurrency: Number(st.recommendedConcurrency) || 24, voxOnline: false, isBuiltin: true, isVoxCpm: false, isHybrid: false, provider: 'edge', keyCount: 0 };
      return transportProbe;
    }
  } catch { /* fallback */ }
  return { concurrency: max(8, min(32, Number(speedProfile?.maxParallelLocal) || 24)), voxOnline: false, isBuiltin: true, isVoxCpm: false, isHybrid: false, provider: 'edge', keyCount: 0 };
}

export async function loadVoices(story, lang, narrator, onProgress, cancelled, onStatus = null, opts = {}) {
  const clips = new Map(opts?.existingClips instanceof Map ? opts.existingClips : []);
  const retryIdSet = opts?.retryIds ? new Set(opts.retryIds) : null;
  const maxRetryRounds = Math.max(0, Number.isFinite(Number(opts?.maxRetryRounds)) ? Number(opts.maxRetryRounds) : MAX_TRANSIENT_RETRY_ROUNDS);
  const retryDelays = Array.isArray(opts?.retryDelaysMs) && opts.retryDelaysMs.length ? opts.retryDelaysMs : [2000, 4000, 6000];
  const prefs = getStoryVoicePrefs();
  const profile = prefs.speedProfile || { steps: 5, batchMaxBeats: 20, batchMaxChars: 1400, groupByEmotion: false, maxParallelCloud: 2, maxParallelLocal: 8 };

  const transport = await detectTransportInfo(profile);
  const mode = getActiveTtsProvider(); // 'hybrid' | 'edge' | 'voxcpm'
  // In Hybrid mode, if Colab GPU is currently offline, route Narrator cleanly to Edge TTS right away (zero doomed timeouts!).
  const effectiveMode = (mode === 'hybrid' && !transport.voxOnline) ? 'edge' : mode;
  const allJobs = [];
  for (const s of story.scenes) {
    for (const b of s.beats) {
      if (b.who === '-' || !(b[lang] || b.km || b.en)) continue;
      const say = b[lang] ? lang : lang === 'km' ? 'en' : 'km';
      const isNarrator = b.who === 'n';
      const emo = isNarrator ? null : detectBeatEmotion(b, s);
      const emoTag = !isNarrator && funnySettings.emotionVoice ? (emo || '') : '';
      const look = story.cast[b.who]?.look || null;
      const spec = voiceFor(story, b.who, say, narrator, emo, effectiveMode);
      const tune = readBeatTune(b.id);
      const req = { text: b[say], ...spec, isNarrator, rateOffset: tune.rateOffset, pitchOffset: tune.pitchOffset };
      allJobs.push({ b, s, say, emo, emoTag, look, isNarrator, req });
    }
  }

  let isHybrid = effectiveMode === 'hybrid';
  let hasVoxJobs = allJobs.some(j => j.req.provider === 'voxcpm');
  let isVoxCpm = effectiveMode === 'voxcpm' || (isHybrid && hasVoxJobs);
  let builtinActive = !isVoxCpm;
  let storyProvider = effectiveMode;
  const voxLabel = isHybrid ? 'អ្នកនិទាន VoxCPM2' : 'VoxCPM2-Khmer';

  const emitVoxProgress = (active, curDone, totalN, startedAtMs, completedCold) => {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    const elapsedSec = Math.max(0.1, (Date.now() - startedAtMs) / 1000);
    const avgSec = completedCold > 0 ? (elapsedSec / completedCold) : 12;
    const remaining = Math.max(0, totalN - curDone);
    window.dispatchEvent(new CustomEvent('kas:voxcpm-progress', {
      detail: { active, done: curDone, total: totalN, avgSec: Number(avgSec.toFixed(1)), etaSec: Math.round(remaining * avgSec), label: voxLabel },
    }));
  };
  let voxStartedAt = Date.now();
  let voxColdDone = 0;
  let voxTotalCount = allJobs.filter(j => j.req.provider === 'voxcpm').length;
  let voxSwitchedToEdge = false;

  for (const job of allJobs) {
    job.cacheKey = clipCacheKey(job.req, job.emoTag, job.look, job.req.provider || 'edge');
  }

  const total = allJobs.length;
  let done = 0;
  const uncached = [];
  // 0ms instant hit for already-supplied clips or in-memory cached beats (strictly matching per-job provider!)
  for (const job of allJobs) {
    if (clips.has(job.b.id) && (!retryIdSet || !retryIdSet.has(job.b.id))) {
      onProgress(++done / total, done, total);
    } else if (clipCache.has(job.cacheKey) && (!retryIdSet || !retryIdSet.has(job.b.id))) {
      clips.set(job.b.id, clipCache.get(job.cacheKey));
      onProgress(++done / total, done, total);
    } else if (retryIdSet && !retryIdSet.has(job.b.id)) {
      onProgress(++done / total, done, total);
    } else {
      uncached.push(job);
    }
  }
  if (!uncached.length || cancelled()) return { clips, failed: [], failedDetails: [], lastError: '', permanentError: false, quotaExhausted: false, roundsUsed: 0 };

  // Parallel server disk/RAM cache pre-check split cleanly by per-job provider (Edge + VoxCPM2)!
  const serverHits = new Set();
  const edgeUncached = uncached.map((j, idx) => ({ j, idx })).filter(x => x.j.req.provider !== 'voxcpm');
  const voxUncached = uncached.map((j, idx) => ({ j, idx })).filter(x => x.j.req.provider === 'voxcpm');
  const precheckTasks = [];
  if (edgeUncached.length > 0) {
    precheckTasks.push(
      fetch('/api/edge-tts/cache-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: edgeUncached.map(({ j }) => ({
            text: j.req.text,
            voice: j.req.voice,
            isNarrator: j.isNarrator,
            stylePrompt: j.isNarrator ? '' : (j.req.stylePrompt || ''),
            rateOffset: Number(j.req.rateOffset) || 0,
            pitchOffset: Number(j.req.pitchOffset) || 0,
            languageCode: j.req.languageCode || 'km-KH',
          })),
        }),
        signal: AbortSignal.timeout(3000),
      })
        .then(r => (r.ok ? r.json() : null))
        .then(data => { for (const h of data?.hits || []) if (edgeUncached[h]) serverHits.add(edgeUncached[h].idx); })
        .catch(() => {})
    );
  }
  if (voxUncached.length > 0) {
    precheckTasks.push(
      fetch('/api/voxcpm/cache-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: voxUncached.map(({ j }) => ({
            text: j.req.text,
            voiceId: j.req.voiceId || j.req.voice,
            anchorKey: j.req.anchorKey || '',
            personaPrompt: j.req.personaPrompt || j.req.voicePrompt || '',
            cloneMode: j.req.cloneMode || 'reference',
            tune: j.req.tune || 'normal',
            mastering: j.req.mastering || 'cinema',
            emotionStyleMode: j.req.emotionStyleMode || 'strict',
            useStyleTag: j.req.useStyleTag !== false,
            isNarrator: j.isNarrator,
            emotionStyle: j.isNarrator ? '' : (j.req.emotionStyle || j.req.stylePrompt || ''),
            stylePrompt: j.isNarrator ? '' : (j.req.emotionStyle || j.req.stylePrompt || ''),
            steps: Number(j.req.inferenceTimesteps) || 12,
            cfgValue: Number(j.req.cfgValue) || 2.0,
            rateOffset: Number(j.req.rateOffset) || 0,
          })),
        }),
        signal: AbortSignal.timeout(3000),
      })
        .then(r => (r.ok ? r.json() : null))
        .then(data => { for (const h of data?.hits || []) if (voxUncached[h]) serverHits.add(voxUncached[h].idx); })
        .catch(() => {})
    );
  }
  if (precheckTasks.length) await Promise.all(precheckTasks);

  const coldJobs = [];
  const warmJobs = [];
  uncached.forEach((j, idx) => (serverHits.has(idx) ? warmJobs : coldJobs).push(j));

  const edgeConcurrency = max(4, min(32, transport.concurrency || 24));
  const voxConcurrency = max(1, min(2, transport.voxConcurrency || 2));
  // Edge TTS & VoxCPM2-Khmer ALWAYS run 1 beat = 1 pure audio file (ZERO word drops, ZERO cross-scene bleed!).
  const effectiveMaxBeats = 1;
  const effectiveMaxChars = 9999;
  const halfFallback = [];
  const individualFallback = [];
  const failed = [];
  let lastError = '';
  let quotaExhausted = false;
  let permanentError = false;
  let daemonExitHits = 0;
  const recordJobError = (it, e, status = 0) => {
    const msg = e?.message || String(e || 'TTS error');
    lastError = msg;
    it._err = msg;
    if (/អស់ Quota ប្រចាំថ្ងៃ|daily.?quota/i.test(msg)) quotaExhausted = true;
    if (/daemon.?exit|exited.?repeatedly|crash.?loop|enoent/i.test(msg)) {
      daemonExitHits++;
      if (daemonExitHits >= 2 || /enoent|not.?installed|exited.?repeatedly/i.test(msg)) permanentError = true;
    }
    if (e?.permanent || isPermanentTtsError(msg, status || e?.status || 0)) permanentError = true;
  };
  const finalizeResult = (roundUsed = 0) => {
    const seen = new Set();
    const uniqueFailed = [];
    for (const it of failed) {
      if (!clips.has(it.b.id) && !seen.has(it.b.id)) {
        seen.add(it.b.id);
        uniqueFailed.push(it);
      }
    }
    if (permanentError || quotaExhausted || cancelled()) {
      for (const it of uncached) {
        if (!clips.has(it.b.id) && !seen.has(it.b.id)) {
          seen.add(it.b.id);
          if (!it._err) it._err = lastError;
          uniqueFailed.push(it);
        }
      }
    }
    return {
      clips,
      failed: uniqueFailed.map(x => x.b),
      failedDetails: uniqueFailed.map(x => ({
        id: x.b.id,
        who: x.b.who,
        text: String(x.req?.text || '').slice(0, 70),
        reason: x._err || lastError || 'TTS error',
      })),
      lastError,
      permanentError,
      quotaExhausted,
      roundsUsed: roundUsed,
    };
  };

  // Pull server-cached beats first at high concurrency (<2ms each from RAM/disk cache)
  if (warmJobs.length && !cancelled()) {
    let wi = 0;
    const warmWorker = async () => {
      while (wi < warmJobs.length && !cancelled()) {
        const it = warmJobs[wi++];
        try {
          clips.set(it.b.id, await loadClip(it.req, it.emo, it.look, { cancelled, provider: it.req.provider || 'edge' }));
          onProgress(++done / total, done, total);
        } catch {
          coldJobs.push(it);
        }
      }
    };
    await Promise.all(Array.from({ length: min(12, warmJobs.length) }, warmWorker));
  }
  if (!coldJobs.length || cancelled()) return finalizeResult(0);

  voxTotalCount = coldJobs.filter(j => j.req.provider === 'voxcpm').length;
  hasVoxJobs = voxTotalCount > 0;
  isVoxCpm = effectiveMode === 'voxcpm' || (isHybrid && hasVoxJobs);
  builtinActive = !isVoxCpm;

  // Turbo 10x One-Shot Bulk Edge TTS Fast Path:
  // Sends 24-beat chunks in 1 HTTP call (no SQLite job polling, no extra GET /cached round-trips,
  // 24x persistent Python asyncio keep-alive sockets + parallel WebAudio MP3 decoding!).
  const edgeCold = coldJobs.filter(j => j.req.provider !== 'voxcpm');
  if (edgeCold.length >= 1 && !cancelled()) {
    const CHUNK = 24;
    const chunks = [];
    for (let i = 0; i < edgeCold.length; i += CHUNK) chunks.push(edgeCold.slice(i, i + CHUNK));
    const bulkFailedSet = new Set();
    let batchDisabled = false;

    const decodeB64ToClip = async (it, resItem) => {
      const bin = atob(resItem.b64);
      const bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      const pcm = (await decoder.decodeAudioData(bytes.buffer)).getChannelData(0);
      const engineUsed = String(resItem.engineUsed || 'builtin-neural');
      const fallbackUsed = Boolean(resItem.fallbackUsed);
      const check = verifyClipCompleteness(pcm, it.req.text, RATE);
      if (!check.ok) throw new Error('incomplete_bulk_clip');
      const clip = buildClip(pcm, it.emoTag, it.look, Boolean(it.isNarrator), { alreadyMastered: false });
      clip.verified = check.ok;
      clip.engineUsed = engineUsed;
      clip.fallbackUsed = fallbackUsed;
      if (check.ok && !fallbackUsed && !/^builtin-instant/i.test(engineUsed)) clipCacheSet(it.cacheKey, clip);
      return clip;
    };

    const runBulkChunk = async chunk => {
      if (cancelled() || batchDisabled || permanentError || quotaExhausted) { for (const it of chunk) bulkFailedSet.add(it); return; }
      try {
        const resp = await fetch('/api/edge-tts/batch-synth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: chunk.map(it => ({
              text: it.req.text,
              voice: it.req.voice,
              isNarrator: Boolean(it.isNarrator),
              stylePrompt: it.isNarrator ? '' : (it.req.stylePrompt || ''),
              rateOffset: Number(it.req.rateOffset) || 0,
              pitchOffset: Number(it.req.pitchOffset) || 0,
              languageCode: it.req.languageCode || 'km-KH',
            })),
          }),
          signal: AbortSignal.timeout(95_000),
        });
        if (resp.status === 404) { batchDisabled = true; for (const it of chunk) bulkFailedSet.add(it); return; }
        if (!resp.ok) {
          const errJson = await resp.json().catch(() => ({}));
          const msg = errJson.error || 'TTS HTTP ' + resp.status;
          for (const it of chunk) { recordJobError(it, Object.assign(new Error(msg), { status: resp.status }), resp.status); bulkFailedSet.add(it); }
          return;
        }
        const data = await resp.json();
        const arr = Array.isArray(data?.results) ? data.results : [];
        await Promise.all(chunk.map(async (it, i) => {
          const ri = arr[i];
          if (ri?.ok && ri.b64) {
            try {
              const clip = await decodeB64ToClip(it, ri);
              clips.set(it.b.id, clip);
              onProgress(min(1, ++done / total), min(done, total), total);
              return;
            } catch (decErr) { recordJobError(it, decErr); }
          } else if (ri?.error) {
            recordJobError(it, new Error(ri.error));
          }
          bulkFailedSet.add(it);
        }));
      } catch (bulkErr) {
        for (const it of chunk) { recordJobError(it, bulkErr); bulkFailedSet.add(it); }
      }
    };

    // Fire up to 2 bulk HTTP requests concurrently (never starves Chrome's 6-socket pool!)
    let ci = 0;
    const bulkWorker = async () => {
      while (ci < chunks.length && !cancelled() && !permanentError && !quotaExhausted) {
        const ch = chunks[ci++];
        await runBulkChunk(ch);
      }
    };
    await Promise.all(Array.from({ length: min(2, chunks.length) }, bulkWorker));

    if (permanentError || quotaExhausted) {
      for (const it of coldJobs) if (!clips.has(it.b.id)) failed.push(it);
      return finalizeResult(0);
    }

    // Remove succeeded Edge jobs from coldJobs; only failed items go through laneWorker retries
    for (let i = coldJobs.length - 1; i >= 0; i--) {
      if (coldJobs[i].req.provider !== 'voxcpm' && !bulkFailedSet.has(coldJobs[i])) {
        coldJobs.splice(i, 1);
      }
    }
    if (!coldJobs.length || cancelled()) return finalizeResult(0);
  }

  // Group cold beats strictly within the SAME SCENE + speaker + language + voice identity.
  // Never batch lines across different scenes — eliminates cross-scene stolen words 100%!
  const groupByEmo = profile.groupByEmotion !== false;
  const groups = new Map();
  for (const job of coldJobs) {
    const scId = job.s?.id || 'sc0';
    const gKey = effectiveMaxBeats <= 1
      ? `single|${job.b.id}`
      : (groupByEmo
          ? `${scId}|${job.b.who}|${job.say}|${job.emoTag}|${job.req.anchorKey}|${job.req.referenceVoiceId}|${job.req.voice}`
          : `${scId}|${job.b.who}|${job.say}|${job.req.anchorKey}|${job.req.referenceVoiceId}|${job.req.voice}`);
    if (!groups.has(gKey)) groups.set(gKey, []);
    groups.get(gKey).push(job);
  }

  // Split each group into safe same-scene batches (1 beat on VoxCPM2-Khmer; <=5 beats / 380 chars on Gemini).
  // For Design-mode role locking, pick the BEST calm/normal medium-length line (18..85 chars) as the
  // priority anchor beat so every character & narrator locks onto their clearest, most natural voice!
  const anchorGroups = new Map(); // anchorKey -> batches[]
  const readyBatches = [];
  const allBatches = [];

  for (const items of groups.values()) {
    let cur = [], curChars = 0;
    const localBatches = [];
    for (const it of items) {
      const len = it.req.text.length;
      if (cur.length && (cur.length >= effectiveMaxBeats || curChars + len > effectiveMaxChars)) {
        localBatches.push(cur);
        cur = [];
        curChars = 0;
      }
      cur.push(it);
      curChars += len;
    }
    if (cur.length) localBatches.push(cur);
    allBatches.push(...localBatches);
  }

  const scoreAnchorBatch = batch => {
    const it = batch[0];
    const txt = String(it.req.text || '').trim();
    const len = txt.length;
    const hasEmo = !it.isNarrator && Boolean(it.emoTag);
    let score = 0;
    if (!hasEmo) score += 50; // calm neutral line yields the cleanest locked timbre!
    if (len >= 18 && len <= 85) score += 30;
    else if (len >= 12 && len <= 120) score += 15;
    score += Math.min(20, len * 0.3);
    if (!/[!?]/.test(txt)) score += 6;
    return score;
  };

  const bestAnchorByKey = new Map();
  for (const batch of allBatches) {
    const ak = batch[0].req.anchorKey;
    const hasManualRef = Boolean(batch[0].req.referenceVoiceId);
    if (!ak || hasManualRef) continue;
    const sc = scoreAnchorBatch(batch);
    const curBest = bestAnchorByKey.get(ak);
    if (!curBest || sc > curBest.score) bestAnchorByKey.set(ak, { batch, score: sc });
  }

  for (const batch of allBatches) {
    const ak = batch[0].req.anchorKey;
    const hasManualRef = Boolean(batch[0].req.referenceVoiceId);
    if (ak && !hasManualRef) {
      if (bestAnchorByKey.get(ak)?.batch === batch) {
        batch._unlockAnchor = ak;
        readyBatches.unshift(batch); // priority: lock this role's cleanest voice ASAP!
      } else {
        if (!anchorGroups.has(ak)) anchorGroups.set(ak, []);
        anchorGroups.get(ak).push(batch);
      }
    } else {
      readyBatches.push(batch);
    }
  }

  const switchToConsistentUnlimited = () => {
    if (storyProvider === 'edge' && builtinActive) return;
    storyProvider = 'edge';
    isVoxCpm = false;
    builtinActive = true;
    invalidateTtsTransportCache();
    // Re-spec every remaining job for Edge TTS and unlock any pending VoxCPM role-anchor waits immediately!
    const rewriteJob = job => {
      if (!job || clips.has(job.b.id)) return;
      const spec = voiceFor(story, job.b.who, job.say, narrator, job.emo, 'edge');
      const tune = readBeatTune(job.b.id);
      job.req = { text: job.b[job.say], ...spec, isNarrator: job.isNarrator, rateOffset: tune.rateOffset, pitchOffset: tune.pitchOffset };
      job.cacheKey = clipCacheKey(job.req, job.emoTag, job.look, 'edge');
    };
    for (const batch of readyBatches) {
      batch._unlockAnchor = '';
      for (const job of batch) rewriteJob(job);
    }
    for (const batches of anchorGroups.values()) {
      for (const batch of batches) {
        batch._unlockAnchor = '';
        for (const job of batch) rewriteJob(job);
        readyBatches.push(batch);
      }
    }
    anchorGroups.clear();
    wake();
  };

  const onSwitchToEdge = () => {
    if (!isVoxCpm) return;
    voxSwitchedToEdge = true;
    switchToConsistentUnlimited();
  };
  if (isVoxCpm && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('kas:voxcpm-switch-edge', onSwitchToEdge, { once: true });
    voxStartedAt = Date.now();
    emitVoxProgress(true, 0, voxTotalCount, voxStartedAt, 0);
  }

  const runBatch = async batch => {
    if (cancelled() || quotaExhausted || permanentError) {
      for (const it of batch) if (!clips.has(it.b.id)) failed.push(it);
      return;
    }
    if (batch.length === 1) {
      const it = batch[0];
      const itemProvider = it.req.provider === 'voxcpm' ? 'voxcpm' : 'edge';
      try {
        const clip = await loadClip(it.req, it.emo, it.look, { cancelled, provider: itemProvider, onStatus });
        clips.set(it.b.id, clip);
        onProgress(min(1, ++done / total), min(done, total), total);
        if (itemProvider === 'voxcpm' && !voxSwitchedToEdge) {
          voxColdDone++;
          emitVoxProgress(true, min(voxColdDone, voxTotalCount), max(1, voxTotalCount), voxStartedAt, voxColdDone);
        }
      } catch (e) {
        if (e?.message === 'cancelled') return;
        recordJobError(it, e);
        console.warn('[tts]', it.b.id, lastError);
        failed.push(it);
      }
      return;
    }

    if (builtinActive) {
      individualFallback.push(...batch);
      return;
    }

    const head = batch[0];
    const texts = batch.map(it => it.req.text);
    const mixedEmo = batch.some(it => it.emoTag !== head.emoTag);
    const batchSpec = mixedEmo ? voiceFor(story, head.b.who, head.say, narrator, null) : head.req;
    try {
      const { pcm: rawPcm, engineUsed } = await fetchVoxAudio({
        text: joinBatchWithEmotions(batch),
        voice: batchSpec.voice,
        isNarrator: Boolean(head.isNarrator),
        provider: storyProvider,
        stylePrompt: '',
        languageCode: batchSpec.languageCode || 'km-KH',
        model: batchSpec.model || 'auto',
      }, cancelled, onStatus);
      // Safety net: if Gemini hit 429 mid-flight and server auto-fell back to Built-In Unlimited TTS,
      // NEVER slice the multi-line Built-In audio! Switch to pure 1-beat-per-call + re-sync narrator immediately.
      if (/^builtin-|^tts-cache-mp3/i.test(String(engineUsed || ''))) {
        switchToConsistentUnlimited();
        individualFallback.push(...batch);
        return;
      }
      const slices = splitBatchedAudio(rawPcm, texts, RATE);
      if (slices && slices.length === batch.length) {
        for (let idx = 0; idx < batch.length; idx++) {
          const it = batch[idx];
          const clip = buildClip(slices[idx], it.emoTag, it.look, it.isNarrator);
          clip.verified = true;
          clip.engineUsed = String(engineUsed || '');
          clipCacheSet(it.cacheKey, clip);
          clips.set(it.b.id, clip);
          // Persist only tightly-verified Gemini slices (never Built-In MP3 slices!)
          if (batch.length <= 5 && /^gemini-tts/i.test(String(engineUsed || ''))) {
            persistSplitSliceAsync(it.req, slices[idx], storyProvider);
          }
          onProgress(min(1, ++done / total), min(done, total), total);
        }
        return;
      }
      if (batch.length >= 4 && !batch._noHalfSplit) {
        const mid = Math.ceil(batch.length / 2);
        const left = batch.slice(0, mid); left._noHalfSplit = true;
        const right = batch.slice(mid); right._noHalfSplit = true;
        halfFallback.push(left, right);
      } else {
        individualFallback.push(...batch);
      }
    } catch (e) {
      lastError = e?.message || String(e || 'Batch TTS error');
      console.warn('[tts:batch]', lastError);
      if (/អស់ Quota ប្រចាំថ្ងៃ/i.test(lastError)) {
        // Daily Free Tier quota exhausted: stop immediately instead of spamming dozens of doomed fallback calls!
        quotaExhausted = true;
        failed.push(...batch);
        return;
      }
      if (batch.length >= 4 && !batch._noHalfSplit) {
        const mid = Math.ceil(batch.length / 2);
        const left = batch.slice(0, mid); left._noHalfSplit = true;
        const right = batch.slice(mid); right._noHalfSplit = true;
        halfFallback.push(left, right);
      } else {
        individualFallback.push(...batch);
      }
    }
  };

  // Dual-lane streaming pool: Edge TTS character beats finish immediately in parallel (8x)
  // while VoxCPM2-Khmer narrator beats lock & synthesize on their own lane (2x)!
  const waiters = [];
  const wake = () => { while (waiters.length) waiters.shift()(); };
  let activeCount = 0;

  const pickNextForLane = lane => {
    const anyLane = lane === 'vox' && voxSwitchedToEdge;
    const idx = readyBatches.findIndex(b => (anyLane || (lane === 'vox' ? b[0]?.req?.provider === 'voxcpm' : b[0]?.req?.provider !== 'voxcpm')));
    if (idx < 0) return null;
    return readyBatches.splice(idx, 1)[0];
  };

  const laneWorker = async lane => {
    while (!cancelled()) {
      const item = pickNextForLane(lane);
      if (!item) {
        if (activeCount === 0 && anchorGroups.size === 0 && readyBatches.length === 0) break;
        const anyLane = lane === 'vox' && voxSwitchedToEdge;
        const stillAnyForLane = readyBatches.some(b => (anyLane || (lane === 'vox' ? b[0]?.req?.provider === 'voxcpm' : b[0]?.req?.provider !== 'voxcpm')))
          || [...anchorGroups.values()].flat().some(b => (anyLane || (lane === 'vox' ? b[0]?.req?.provider === 'voxcpm' : b[0]?.req?.provider !== 'voxcpm')));
        if (!stillAnyForLane && activeCount === 0) break;
        await new Promise(r => waiters.push(r));
        continue;
      }
      activeCount++;
      try {
        await runBatch(item);
      } finally {
        if (item._unlockAnchor && anchorGroups.has(item._unlockAnchor)) {
          const unlocked = anchorGroups.get(item._unlockAnchor);
          anchorGroups.delete(item._unlockAnchor);
          readyBatches.push(...unlocked);
        }
        activeCount--;
        wake();
      }
    }
  };

  const laneTasks = [];
  if (coldJobs.some(j => j.req.provider !== 'voxcpm')) {
    laneTasks.push(...Array.from({ length: edgeConcurrency }, () => laneWorker('edge')));
  }
  if (coldJobs.some(j => j.req.provider === 'voxcpm')) {
    laneTasks.push(...Array.from({ length: voxConcurrency }, () => laneWorker('vox')));
  }
  await Promise.all(laneTasks);
  if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
    window.removeEventListener('kas:voxcpm-switch-edge', onSwitchToEdge);
  }
  if (isVoxCpm || voxSwitchedToEdge) {
    emitVoxProgress(false, min(voxColdDone, voxTotalCount), max(1, voxTotalCount), voxStartedAt, voxColdDone);
  }

  const runPool = async (queue, workers) => {
    let idx = 0;
    const worker = async () => {
      while (idx < queue.length && !cancelled()) {
        const item = queue[idx++];
        await runBatch(item);
      }
    };
    await Promise.all(Array.from({ length: min(workers, queue.length) }, worker));
  };

  // Smart half-split retry queue runs before falling back to single-beat calls
  if (halfFallback.length && !cancelled() && !quotaExhausted) {
    await runPool(halfFallback, edgeConcurrency);
  }

  // Any remaining beat that failed strict acoustic completeness verification runs individually
  if (individualFallback.length && !cancelled() && !quotaExhausted) {
    await runPool(individualFallback.map(it => [it]), edgeConcurrency);
  }

  // Bounded retry loop: stops immediately on permanent errors (401/403/missing engine/daemon crash)
  // and caps transient retries at maxRetryRounds (default 3) so the studio never locks forever.
  let round = 0;
  while (failed.length && round < maxRetryRounds && !cancelled() && !quotaExhausted && !permanentError) {
    round++;
    const waitMs = retryDelays[min(round - 1, retryDelays.length - 1)];
    const remCount = failed.length;
    for (let s = Math.ceil(waitMs / 1000); s > 0; s--) {
      if (cancelled() || permanentError || quotaExhausted) break;
      onStatus?.(`⏳ នៅខ្វះ ${remCount} ប្រយោគ — រង់ចាំ ${s}s រួចសាកវិញ (ជុំទី ${round}/${maxRetryRounds})`);
      if (!(await sleepCancellable(Math.min(1000, waitMs), cancelled))) break;
    }
    if (cancelled() || permanentError || quotaExhausted) break;
    onStatus?.(`🎙️ កំពុងសាកបញ្ចូល ${remCount} ប្រយោគដែលនៅសល់ (ជុំទី ${round}/${maxRetryRounds})...`);
    const retry = failed.splice(0).map(it => [it]);
    await runPool(retry, max(1, min(3, edgeConcurrency)));
  }

  return finalizeResult(round);
}

// ---------- instruments ----------
const bank = new Map();
const memo = (k, f) => { if (!bank.has(k)) bank.set(k, f()); return bank.get(k); };
const render = (sec, f) => { const n = floor(sec * RATE), b = new Float32Array(n), fade = RATE * .008; for (let i = 0; i < n; i++) b[i] = f(i / RATE) * min(1, (n - i) / fade); return b; };
const hz = m => 440 * pow(2, (m - 69) / 12);
const noise = () => Math.random() * 2 - 1;
const I = {
  roneat: m => memo('r' + m, () => { const f = hz(m); return render(1.1, t => (sin(TAU * f * t) * exp(-t * 4.6) + .34 * sin(TAU * f * 3.93 * t) * exp(-t * 15) + .1 * sin(TAU * f * 9.4 * t) * exp(-t * 45)) * min(1, t * 900) * .55); }),
  pluck: m => memo('p' + m, () => { const f = hz(m); return render(1.5, t => (sin(TAU * f * t) + .5 * sin(TAU * 2 * f * t) * exp(-t * 4) + .26 * sin(TAU * 3 * f * t) * exp(-t * 8)) * exp(-t * 3) * min(1, t * 500) * .4); }),
  bass: m => memo('b' + m, () => { const f = hz(m); return render(1.2, t => (sin(TAU * f * t) + .3 * sin(TAU * 2 * f * t)) * exp(-t * 2.6) * min(1, t * 200) * .6); }),
  flute: (m, d) => memo('f' + m + '_' + d.toFixed(2), () => { const f = hz(m); let ph = 0; return render(d + .12, t => { ph += TAU * f * (1 + .006 * sin(TAU * 5.3 * t) * min(1, t * 3)) / RATE; return (sin(ph) + .22 * sin(2 * ph) + .07 * sin(3 * ph) + noise() * .012) * min(1, t * 14) * min(1, max(0, (d + .1 - t) * 9)) * .34; }); }),
  pad: (m, d) => memo('d' + m + '_' + d.toFixed(2), () => { const f = hz(m); return render(d + .9, t => (sin(TAU * f * t) + sin(TAU * f * 1.004 * t + 1) + .4 * sin(TAU * f * 2.003 * t) + .15 * sin(TAU * f * 3 * t)) * min(1, t * 1.6) * min(1, max(0, (d + .9 - t) * 1.2)) * .13); }),
  low: () => memo('low', () => render(.5, t => sin(TAU * (62 * t + 5.5 * (1 - exp(-t * 26)))) * exp(-t * 8.5) * .95)),
  high: () => memo('high', () => render(.22, t => (sin(TAU * (215 * t + 2 * (1 - exp(-t * 50)))) * exp(-t * 22) + noise() * .22 * exp(-t * 70)) * .55)),
  shake: () => memo('shake', () => { let p = 0; return render(.09, t => { const n = noise(), h = n - p; p = n; return h * exp(-t * 55) * .2; }); }),
  ching: () => memo('ching', () => render(.9, t => (sin(TAU * 2630 * t) + .7 * sin(TAU * 3985 * t) + .4 * sin(TAU * 6120 * t)) * exp(-t * 6.5) * .13)),
};
const filtered = (sec, k, env) => { let p = 0, q = 0; return render(sec, t => { const c = typeof k === 'function' ? k(t) : k; p += (noise() - p) * c; q += (p - q) * c; return q * env(t); }); };
const FX = {
  low: () => I.low(),
  step: () => filtered(.11, .12, t => exp(-t * 38) * 1.5), dig: () => filtered(.3, .16, t => exp(-t * 17) * 3.2 * min(1, t * 200)),
  knock: () => render(.16, t => (sin(TAU * 420 * t) * exp(-t * 46) + sin(TAU * 910 * t) * .5 * exp(-t * 62) + noise() * .25 * exp(-t * 130)) * .62),
  swish: () => filtered(.36, t => .12 + .3 * sin(min(1, t / .36) * PI), t => sin(min(1, t / .36) * PI) * .8), clap: () => filtered(.13, .65, t => exp(-t * 36) * .55),
  pour: () => filtered(1, .3, t => .55 + .3 * sin(t * 61) * sin(t * 37)),
  boing: () => render(.4, t => sin(TAU * (210 * t + 330 * t * t)) * exp(-t * 7) * .32), pop: () => render(.12, t => sin(TAU * (420 * t + 2100 * t * t)) * exp(-t * 26) * .45),
  engine: () => filtered(.56, .5, t => .5 * sin(min(1, t / .56) * PI)).map((v, i) => { const t = i / RATE, e = sin(min(1, t / .56) * PI); return v * .12 + e * (sin(TAU * 74 * t) * .3 + sin(TAU * 148 * t + 1) * .16 + sin(TAU * 37 * t) * .18) * (.75 + .25 * sin(TAU * 25 * t)); }),
  truck: () => filtered(.56, .4, t => .7 * sin(min(1, t / .56) * PI)).map((v, i) => { const t = i / RATE, e = sin(min(1, t / .56) * PI); return v * .2 + e * (sin(TAU * 48 * t) * .36 + sin(TAU * 96 * t + 1) * .2) * (.65 + .35 * sin(TAU * 16 * t)); }),
  tick: () => render(.05, t => noise() * exp(-t * 150) * .5), hoof: () => render(.14, t => (sin(TAU * 260 * t) * exp(-t * 50) + noise() * .3 * exp(-t * 90)) * .6),
  horn: () => render(.42, t => (t < .14 || t > .2 ? 1 : 0) * (sin(TAU * 415 * t) + sin(TAU * 523 * t) + .4 * sin(TAU * 830 * t)) * .13 * min(1, t * 90)),
  whoosh: () => filtered(.8, t => .02 + .22 * pow(sin(min(1, t / .8) * PI), 2), t => pow(sin(min(1, t / .8) * PI), 1.6) * 1.9),
  thunder: () => filtered(2.8, t => .05 * exp(-t * .7) + .006, t => (exp(-t * 1.4) + .45 * exp(-abs(t - .55) * 5)) * 5 * min(1, t * 60)),
  cricket: () => render(.5, t => { const k = t * 22 % 1; return t < .27 ? sin(TAU * 4350 * t) * sin(k * PI) * .07 : 0; }),
  bird: () => render(.55, t => { const k = t * 5.4 % 1, f = 2300 + 900 * sin(k * PI); return t < .5 ? sin(TAU * f * t) * pow(sin(k * PI), 2) * .085 : 0; }),
  drip: () => render(.25, t => sin(TAU * (900 * t + 1500 * t * t)) * exp(-t * 20) * .3), chime: () => render(1.6, t => [0, .09, .18, .3].reduce((a, d, i) => t < d ? a : a + sin(TAU * hz(79 + [0, 4, 7, 12][i]) * (t - d)) * exp(-(t - d) * 4.2), 0) * .17),
  beep: () => render(.22, t => sin(TAU * (t < .1 ? 880 : 1175) * t) * .12 * (t % .11 < .09 ? 1 : 0)), splash: () => filtered(.5, .3, t => exp(-t * 8) * 1.5 * min(1, t * 60)),
};
const fx = k => memo('x' + k, FX[k]);

// ---------- score ----------
const MOOD = {
  calm: { bpm: 78, scale: [0, 2, 4, 7, 9], ch: [0, 9, 5, 7], lead: 'roneat', dens: .5, drum: 0, root: 62 },
  happy: { bpm: 112, scale: [0, 2, 4, 7, 9], ch: [0, 7, 9, 5], lead: 'roneat', dens: .78, drum: 2, root: 62 },
  funny: { bpm: 122, scale: [0, 2, 4, 7, 9], ch: [0, 5, 7, 0], lead: 'pluck', dens: .68, drum: 1, root: 64 },
  tense: { bpm: 88, scale: [0, 3, 5, 7, 10], ch: [0, 0, 8, 7], lead: 'pluck', dens: .4, drum: 1, root: 57, minor: 1 },
  sad: { bpm: 64, scale: [0, 3, 5, 7, 10], ch: [0, 8, 3, 10], lead: 'flute', dens: .34, drum: 0, root: 57, minor: 1 },
  epic: { bpm: 100, scale: [0, 2, 4, 7, 9], ch: [0, 9, 5, 7], lead: 'flute', dens: .55, drum: 3, root: 62, arp: 1 },
};
function score(seg, seed, put, win0 = -Infinity, win1 = Infinity) {
  const M = MOOD[seg.mood], beat = 60 / M.bpm, r = rng(seed), bar = beat * 4;
  const deg = k => M.root + 12 * floor(k / 5) + M.scale[((k % 5) + 5) % 5];
  const motif = []; let k = 5; for (let i = 0; i < 16; i++) { if (i % 4 === 0 || r() < M.dens) { k = max(2, min(10, k + floor(r() * 5) - 2)); motif.push([i, k]); } }
  const firstN = win0 > seg.t0 ? max(0, floor((win0 - bar - 2.0 - seg.t0) / bar)) : 0;
  for (let n = firstN, t = seg.t0 + firstN * bar; t < seg.t1 && t <= win1 + 0.05; t += bar, n++) {
    const ch = M.ch[n % 4], lift = n % 8 > 5 ? 1 : 0, third = M.minor ? (ch === 0 ? 3 : 4) : (ch === 9 ? 3 : 4), lo = M.root + ch - (ch > 6 ? 12 : 0);
    const P = (b, at, g, pan = 0) => { if (at < seg.t1 - .05) put(b, at, g, pan, seg); };
    for (const x of [0, third, 7]) P(I.pad(lo + x, bar), t, .34, x / 14 - .25);
    P(I.bass(lo - 24 + (lo < 60 ? 12 : 0)), t, .42); if (M.drum) P(I.bass(lo - 12), t + beat * 2, .34);
    const half = n % 2 ? 8 : 0, rest = n % 8 === 7;
    motif.filter(([i]) => i >= half && i < half + 8).forEach(([i, d], j, a) => {
      if (rest && j > 1) return; const at = t + (i - half) * beat / 2, note = deg(d + lift);
      if (M.lead === 'flute') P(I.flute(note, min(1.6, ((a[j + 1]?.[0] ?? half + 8) - i) * beat / 2 * .92)), at, .5, .15); else { P(I[M.lead](note), at, .46, .22); if (M.drum === 2 && j % 2) P(I.roneat(note + 12), at + beat / 4, .2, -.35); }
    });
    if (M.arp) for (let i = 0; i < 8; i++) P(I.roneat(lo + 12 + [0, third, 7, 12][i % 4]), t + i * beat / 2, .2, -.3);
    if (M.drum === 1) for (const q of [0, 1.5, 2.5]) P(I[q ? 'high' : 'low'](), t + q * beat, .36, -.1);
    if (M.drum >= 2) { for (const q of [0, 2, 2.5]) P(I.low(), t + q * beat, M.drum === 3 ? .6 : .46); for (const q of [1, 1.75, 3, 3.5]) P(I.high(), t + q * beat, .38, .12); for (let i = 0; i < 8; i++) P(I.shake(), t + i * beat / 2, i % 2 ? .7 : .4, .4); }
    if (seg.mood !== 'tense' && seg.mood !== 'sad') P(I.ching(), t, .4, -.45);
  }
}

const yieldNow = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

// Videos longer than 12 min stream stereo audio in 4s windows (zero multi-GB AudioBuffer crashes!).
export const MAX_SINGLE_AUDIO_BUFFER_SAMPLES = RATE * 60 * 12;

function createMixEngine(tl, clips, { music = .8, sfx = .8, song = null } = {}) {
  const totalSamples = max(1, Math.ceil(max(0.05, Number(tl?.dur) || 0) * RATE));
  const preRoll = floor(RATE * 0.35); // Covers 0.23s stereo music delay + warms up duck/limiter envelopes
  const delaySamples = floor(RATE * 0.23);
  const runs = [];
  for (const s of tl.segs || []) {
    const p = runs.at(-1);
    if (p && s.scene?.cut && s.cut !== 'iris' && p.mood === s.mood) p.t1 = s.t1;
    else runs.push({ t0: s.t0, t1: s.t1, mood: s.mood });
  }
  const beatDucks = (tl.beats || []).map(b => {
    const sg = tl.segs?.[b.seg];
    return {
      s0: floor(b.v0 * RATE),
      s1: floor(b.v1 * RATE),
      t0: b.v0,
      t1: b.v1,
      duck: emotionDuckFactor(detectBeatEmotion(b, sg?.scene)),
    };
  });
  const songL = song ? song.getChannelData(0) : null;
  const songR = song ? (song.numberOfChannels > 1 ? song.getChannelData(1) : songL) : null;
  const at = 1 - exp(-1 / (RATE * .012));
  const rel = 1 - exp(-1 / (RATE * .5));
  const duckAt = 1 - exp(-1 / (RATE * .08));
  const lr = 1 - exp(-1 / (RATE * .18));

  // Reusable scratch buses (max ~9 MB even for a 10-hour video!)
  let cap = 0;
  let V0, V1, M0, M1, F0, F1;
  const ensureCap = len => {
    if (len <= cap) return;
    cap = len;
    V0 = new Float32Array(cap); V1 = new Float32Array(cap);
    M0 = new Float32Array(cap); M1 = new Float32Array(cap);
    F0 = new Float32Array(cap); F1 = new Float32Array(cap);
  };

  const renderCore = (outStart, outLen, outL, outR) => {
    const win0 = max(0, outStart - preRoll);
    const winEnd = min(totalSamples, outStart + outLen);
    const winLen = winEnd - win0;
    const win0Sec = win0 / RATE;
    const winEndSec = winEnd / RATE;
    ensureCap(winLen);
    V0.fill(0, 0, winLen); V1.fill(0, 0, winLen);
    M0.fill(0, 0, winLen); M1.fill(0, 0, winLen);
    F0.fill(0, 0, winLen); F1.fill(0, 0, winLen);

    const add = (B0, B1, b, atSec, g, pan = 0, seg) => {
      if (!b || !b.length) return;
      const sLocal = floor(atSec * RATE) - win0;
      const i0 = max(0, -sLocal);
      const e = min(b.length, winLen - sLocal);
      if (e <= i0) return;
      const gl = g * min(1, 1 - pan), gr = g * min(1, 1 + pan);
      const start = seg ? seg.t0 * RATE : 0, end = seg ? seg.t1 * RATE : 0, fi = RATE * .95, fo = RATE * 1.1;
      for (let i = i0; i < e; i++) {
        let k = b[i];
        if (seg) {
          const pos = win0 + sLocal + i;
          const qOut = (end - pos) / fo;
          if (qOut <= 0) break;
          if (qOut < 1) k *= qOut;
          const qIn = (pos - start) / fi;
          if (qIn >= 0 && qIn < 1) k *= qIn;
        }
        B0[sLocal + i] += k * gl;
        B1[sLocal + i] += k * gr;
      }
    };
    const loop = (b, t0, t1, g, pan = 0) => {
      if (!b || !b.length) return;
      const g0 = floor(t0 * RATE), g1 = min(totalSamples, floor(t1 * RATE));
      const s0 = max(win0, g0), s1 = min(winEnd, g1);
      if (s1 <= s0) return;
      const f = RATE * .5;
      for (let gIdx = s0; gIdx < s1; gIdx++) {
        const k = b[(gIdx - g0) % b.length] * g * min(1, (gIdx - g0) / f, (g1 - gIdx) / f);
        const idx = gIdx - win0;
        F0[idx] += k * (1 - pan);
        F1[idx] += k * (1 + pan);
      }
    };

    // Voices (natural stereo placement + echoing whispery cinema ghost voice + cave air)
    for (const b of tl.beats || []) {
      const clip = clips.get(b.id); if (!clip) continue;
      const castMember = tl.story?.cast?.[b.who];
      const look = castMember?.look;
      const isGhost = b.who !== 'n' && isGhostVoiceRole(look, castMember);
      const endEst = b.v0 + clip.pcm.length / RATE + (isGhost ? 1.85 : 0.4);
      if (endEst < win0Sec || b.v0 > winEndSec) continue;
      if (isGhost) {
        const gSt = processGhostVoiceStereo(clip.pcm, look);
        if (gSt) {
          const sLocal = floor(b.v0 * RATE) - win0;
          const i0 = max(0, -sLocal);
          const e = min(gSt.length, winLen - sLocal);
          for (let i = i0; i < e; i++) {
            V0[sLocal + i] += gSt.L[i] * 1.05;
            V1[sLocal + i] += gSt.R[i] * 1.05;
          }
          continue;
        }
      }
      const pan = b.who === 'h' ? -0.06 : b.who === 'f' ? 0.06 : 0;
      add(V0, V1, clip.pcm, b.v0, 1, pan);
      if (tl.segs?.[b.seg]?.scene?.place === 'cave') {
        add(V0, V1, clip.pcm, b.v0 + .16, .24, -.48);
        add(V0, V1, clip.pcm, b.v0 + .34, .15, .48);
        add(V0, V1, clip.pcm, b.v0 + .55, .09, -.35);
      }
    }

    // Music
    if (songL && songL.length) {
      const fadeEnd = RATE * 2.5;
      for (let i = 0; i < winLen; i++) {
        const gIdx = win0 + i;
        const k = .3 * min(1, gIdx / RATE, (totalSamples - gIdx) / fadeEnd);
        M0[i] = songL[gIdx % songL.length] * k;
        M1[i] = songR[gIdx % songR.length] * k;
      }
    } else {
      const baseSeed = tl.story?.seed || 1;
      for (const s of runs) {
        if (s.t1 < win0Sec - 2 || s.t0 > winEndSec + 0.1) continue;
        score(s, baseSeed * 101 + s.mood.length * 7 + s.mood.charCodeAt(0), (b, atSec, g, pan, seg) => add(M0, M1, b, atSec, g * .42, pan, seg), win0Sec, winEndSec);
      }
      for (let i = delaySamples; i < winLen; i++) {
        M0[i] += M1[i - delaySamples] * .2;
        M1[i] += M0[i - delaySamples] * .2;
      }
    }

    // Ambience & timeline effects
    for (const s of tl.segs || []) {
      if (!s.scene) continue;
      if (s.t1 < win0Sec - 4 || s.t0 > winEndSec + 1) continue;
      const { place, time, weather } = s.scene, r = rng(s.scene.beats.length * 97 + floor(s.t0)), out = !INDOOR.has(place), a = s.scene.cut && s.cut !== 'iris' ? s.t0 - .25 : s.t0, z = s.out && s.out !== 'iris' ? s.t1 + .25 : s.t1;
      if (weather === 'rain' || weather === 'storm') loop(memo('rain', () => filtered(3, .42, () => .16)), a, z, out ? 1 : .42);
      if (weather === 'wind' || weather === 'storm' || place === 'mountain') loop(memo('wind', () => filtered(6, t => .018 + .014 * sin(t * TAU / 6), t => .9 + .45 * sin(t * TAU / 3))), a, z, weather === 'storm' ? 1 : .55);
      if (place === 'river') loop(memo('river', () => filtered(4, .1, t => .3 + .09 * sin(t * TAU * 1.5))), a, z, .6);
      if (weather === 'storm') for (let t = s.t0; t < s.t1 - 1; t += 5.3) if (t + 3 >= win0Sec && t <= winEndSec) add(F0, F1, fx('thunder'), t + .12, .8);
      const calm = weather !== 'rain' && weather !== 'storm' && place !== 'planet' && place !== 'cave' && place !== 'lab';
      if (calm && time === 'night') for (let t = s.t0 + .3; t < s.t1 - .6; t += .62 + r() * .3) { const p = r() * 1.4 - .7; if (t + .6 >= win0Sec && t <= winEndSec) add(F0, F1, fx('cricket'), t, out ? .5 : .2, p); }
      if (calm && time !== 'night' && out) for (let t = s.t0 + r() * 2; t < s.t1 - .7; t += 1.6 + r() * 3) { const p = r() * 1.6 - .8; if (t + .6 >= win0Sec && t <= winEndSec) add(F0, F1, fx('bird'), t, .55, p); }
      if (place === 'cave') for (let t = s.t0 + 1; t < s.t1; t += 1.5 + r() * 2) { const p = r() * 1.6 - .8; if (t + .3 >= win0Sec && t <= winEndSec) add(F0, F1, fx('drip'), t, .3, p); }
      if (s.t0 > 1 && (!s.scene.cut || s.cut === 'iris' || s.cut === 'wipe') && s.t0 + .5 >= win0Sec && s.t0 - .5 <= winEndSec) add(F0, F1, fx('whoosh'), s.t0 - .4, .3);
    }
    for (const e of tl.sounds || []) {
      if (e.t + 3.0 < win0Sec || e.t > winEndSec) continue;
      add(F0, F1, fx(e.k), e.t, e.g, e.pan || 0);
    }

    // Smooth broadcast ducking + soft peak limiter
    let bd = 0;
    while (bd < beatDucks.length && beatDucks[bd].s1 < win0) bd++;
    let env = 0, duck = 1, lim = 1;
    const copyFrom = outStart - win0;
    const copyLen = min(outLen, winLen - copyFrom);
    for (let i = 0; i < winLen; i++) {
      const gIdx = win0 + i;
      while (bd < beatDucks.length && beatDucks[bd].s1 < gIdx) bd++;
      const activeDuck = bd < beatDucks.length && gIdx >= beatDucks[bd].s0 ? beatDucks[bd].duck : .32;
      const v = max(abs(V0[i]), abs(V1[i]));
      env += (v - env) * (v > env ? at : rel * .7);
      const target = env > .01 ? activeDuck : 1;
      duck += (target - duck) * (target < duck ? duckAt : rel);
      const l = V0[i] * 1.15 + M0[i] * music * duck * 1.2 + F0[i] * sfx * .68;
      const q = V1[i] * 1.15 + M1[i] * music * duck * 1.2 + F1[i] * sfx * .68;
      const pk = max(abs(l), abs(q));
      const want = pk > .86 ? .86 / pk : 1;
      lim = want < lim ? want : lim + (1 - lim) * lr * .2;
      if (i >= copyFrom && i < copyFrom + copyLen) {
        const oi = i - copyFrom;
        outL[oi] = l * lim;
        outR[oi] = q * lim;
      }
    }
    if (copyLen < outLen) {
      outL.fill(0, copyLen, outLen);
      outR.fill(0, copyLen, outLen);
    }
  };

  return { totalSamples, renderCore, music };
}

export function createVirtualAudioTrack(tl, clips, opts = {}) {
  const engine = createMixEngine(tl, clips, opts);
  const BLOCK = RATE * 4; // 4s cached window = ~1.5 MB stereo
  let cachedStart = -1;
  let cachedLen = 0;
  const cacheL = new Float32Array(BLOCK);
  const cacheR = new Float32Array(BLOCK);

  const ensureBlock = blockStart => {
    if (blockStart === cachedStart) return;
    cachedStart = blockStart;
    cachedLen = min(BLOCK, max(0, engine.totalSamples - blockStart));
    if (cachedLen <= 0) return;
    engine.renderCore(blockStart, cachedLen, cacheL, cacheR);
    const winBuf = {
      sampleRate: RATE,
      numberOfChannels: 2,
      length: cachedLen,
      duration: cachedLen / RATE,
      getChannelData: ch => (ch === 0 ? cacheL.subarray(0, cachedLen) : cacheR.subarray(0, cachedLen)),
    };
    try { injectEmotionAudio(winBuf, tl, { isWindow: true, offsetSamples: blockStart }); } catch { /* non-fatal */ }
    try { injectCinemaAudio(winBuf, tl, undefined, { isWindow: true, offsetSamples: blockStart, skipLoudnessNorm: true, music: engine.music }); } catch { /* non-fatal */ }
  };

  const track = {
    isVirtualAudio: true,
    sampleRate: RATE,
    numberOfChannels: 2,
    length: engine.totalSamples,
    duration: engine.totalSamples / RATE,
    gainScale: 1,
    renderRange(startSample, frameCount, outL, outR) {
      const s0 = max(0, floor(Number(startSample) || 0));
      const n = max(0, floor(Number(frameCount) || 0));
      const gain = Number(track.gainScale) || 1;
      let written = 0;
      while (written < n) {
        const gPos = s0 + written;
        if (gPos >= engine.totalSamples) {
          outL.fill(0, written, n);
          outR.fill(0, written, n);
          break;
        }
        const bStart = floor(gPos / BLOCK) * BLOCK;
        ensureBlock(bStart);
        const off = gPos - bStart;
        const take = min(n - written, cachedLen - off);
        if (take <= 0) break;
        if (gain === 1) {
          outL.set(cacheL.subarray(off, off + take), written);
          outR.set(cacheR.subarray(off, off + take), written);
        } else {
          for (let i = 0; i < take; i++) {
            const vl = cacheL[off + i] * gain;
            const vr = cacheR[off + i] * gain;
            outL[written + i] = vl > 0.94 ? 0.94 : vl < -0.94 ? -0.94 : vl;
            outR[written + i] = vr > 0.94 ? 0.94 : vr < -0.94 ? -0.94 : vr;
          }
        }
        written += take;
      }
    },
    createAudioBuffer(startSample, frameCount, audioCtx = null) {
      const n = max(1, min(floor(Number(frameCount) || 0), max(1, engine.totalSamples - floor(Number(startSample) || 0))));
      const buf = audioCtx?.createBuffer
        ? audioCtx.createBuffer(2, n, RATE)
        : new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: RATE });
      track.renderRange(startSample, n, buf.getChannelData(0), buf.getChannelData(1));
      return buf;
    },
  };
  return track;
}

// Produces a 48kHz stereo AudioBuffer for short videos (<= 12 min), or a zero-OOM streaming
// VirtualAudioTrack for long videos (12 min .. 10+ hours) / low-RAM devices.
export async function mixAudio(tl, clips, { music = .8, sfx = .8, song = null }, onProgress = () => {}) {
  const n = max(1, Math.ceil(max(0.05, Number(tl?.dur) || 0) * RATE));
  if (n > MAX_SINGLE_AUDIO_BUFFER_SAMPLES || typeof AudioBuffer === 'undefined') {
    const virtual = createVirtualAudioTrack(tl, clips, { music, sfx, song });
    onProgress(1);
    return virtual;
  }
  let out;
  try {
    out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: RATE });
  } catch (allocErr) {
    console.warn('[audio] AudioBuffer allocation failed, switching to streaming VirtualAudioTrack:', allocErr?.message || allocErr);
    const virtual = createVirtualAudioTrack(tl, clips, { music, sfx, song });
    onProgress(1);
    return virtual;
  }
  const engine = createMixEngine(tl, clips, { music, sfx, song });
  const O0 = out.getChannelData(0), O1 = out.getChannelData(1);
  const BLOCK = RATE * 8;
  const bL = new Float32Array(min(BLOCK, n)), bR = new Float32Array(min(BLOCK, n));
  for (let pos = 0; pos < n; pos += BLOCK) {
    const len = min(BLOCK, n - pos);
    engine.renderCore(pos, len, bL, bR);
    O0.set(bL.subarray(0, len), pos);
    O1.set(bR.subarray(0, len), pos);
    onProgress(min(0.96, (pos + len) / n));
    await yieldNow();
  }
  injectEmotionAudio(out, tl);
  onProgress(1);
  return out;
}
