// Cinema Audio Enhancer & SFX Board (Features #5, #13, #21).
// Strictly additive & fail-safe: pure procedural 48kHz Web Audio synthesis (zero external files, zero TTS changes!).
// Enhances playback & MP4 export via non-destructive hooks with recursion-safe WeakSet tracking.
import { cinemaConfig, getManualSfx } from './cinema-config.js';
import { INDOOR } from './places.js';

const { sin, cos, exp, abs, min, max, pow, sqrt, PI, floor } = Math;
const TAU = PI * 2;
const RATE = 48000;

export const SFX_BOARD_ITEMS = [
  { key: 'boing',     icon: '🦘', km: 'លោតកំប្លែង (Boing)' },
  { key: 'shock',     icon: '⚡', km: 'ភ្ញាក់ផ្អើល (Shock)' },
  { key: 'chime',     icon: '✨', km: 'ជោគជ័យ (Chime)' },
  { key: 'drum',      icon: '🥁', km: 'ស្គរដៃ (Drum)' },
  { key: 'rain',      icon: '🌧️', km: 'ទឹកភ្លៀង (Rain)' },
  { key: 'rooster',   icon: '🐓', km: 'មាន់រងាវព្រឹក (Rooster)' },
  { key: 'bell',      icon: '🔔', km: 'ជួងវត្ត (Temple Bell)' },
  { key: 'applause',  icon: '👏', km: 'ទះដៃអបអរ (Applause)' },
  { key: 'laugh',     icon: '😂', km: 'សើចសប្បាយ (Laugh)' },
  { key: 'heartbeat', icon: '💓', km: 'បេះដូងលោត (Heartbeat)' },
  { key: 'whoosh',    icon: '💨', km: 'ប្តូរឈុត (Whoosh)' },
  { key: 'pop',       icon: '💥', km: 'លោតពាក្យ (Pop)' },
];

const memo = new Map();
const cache = (k, fn) => { if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };
const noise = () => Math.random() * 2 - 1;
const hz = m => 440 * pow(2, (m - 69) / 12);
const synth = (sec, fn) => {
  const n = max(1, floor(sec * RATE));
  const b = new Float32Array(n);
  const fade = max(1, floor(RATE * 0.01));
  for (let i = 0; i < n; i++) {
    const k = min(1, i / (fade * 0.4), (n - i) / fade);
    const v = fn(i / RATE) * k;
    b[i] = Number.isFinite(v) ? v : 0;
  }
  return b;
};

export function synthSfx(key) {
  switch (key) {
    case 'boing':
      return cache('s_boing', () => synth(0.45, t => sin(TAU * (210 * t + 320 * t * t)) * exp(-t * 6.5) * 0.36));
    case 'shock':
      return cache('s_shock', () => synth(0.65, t => (sin(TAU * (620 - t * 420) * t) * 0.38 + sin(TAU * 112 * t) * 0.42 + noise() * 0.25 * exp(-t * 14)) * exp(-t * 4.2) * 0.6));
    case 'chime':
      return cache('s_chime', () => synth(1.2, t => [0, 0.08, 0.16, 0.26].reduce((a, d, i) => t < d ? a : a + sin(TAU * hz(79 + [0, 4, 7, 12][i]) * (t - d)) * exp(-(t - d) * 3.8), 0) * 0.18));
    case 'drum':
      return cache('s_drum', () => synth(0.55, t => sin(TAU * (92 * t + 6 * (1 - exp(-t * 28)))) * exp(-t * 7.5) * 0.72));
    case 'rain':
      return cache('s_rain', () => { let p = 0; return synth(1.8, t => { p += (noise() - p) * 0.35; return p * (0.28 + 0.08 * sin(t * 9)); }); });
    case 'rooster':
      return cache('s_rooster', () => synth(1.1, t => {
        const f = t < 0.22 ? 620 + t * 900 : t < 0.46 ? 820 - (t - 0.22) * 400 : t < 0.85 ? 740 + sin(t * 36) * 140 - (t - 0.46) * 360 : 520;
        const env = t < 0.9 ? min(1, t * 20) * exp(-(t - 0.1) * 1.6) : 0;
        return (sin(TAU * f * t) * 0.6 + sin(TAU * 2 * f * t) * 0.28) * env * 0.28;
      }));
    case 'bell':
      return cache('s_bell', () => synth(2.2, t => (sin(TAU * 260 * t) * 0.55 + sin(TAU * 524 * t) * 0.3 + sin(TAU * 792 * t) * 0.18) * exp(-t * 1.75) * 0.38));
    case 'applause':
      return cache('s_applause', () => synth(1.2, t => {
        const bursts = [0.02, 0.11, 0.19, 0.26, 0.33, 0.41, 0.5, 0.62, 0.74, 0.88];
        let v = 0;
        for (const s of bursts) {
          const dt = t - s;
          if (dt >= 0 && dt < 0.09) v += noise() * exp(-dt * 42) * 0.24;
        }
        return v * (1 - t / 1.35);
      }));
    case 'laugh':
      return cache('s_laugh', () => synth(0.7, t => {
        let v = 0;
        for (const [s, f0] of [[0, 520], [0.15, 480], [0.3, 450], [0.46, 410]]) {
          const dt = t - s;
          if (dt >= 0 && dt < 0.12) v += sin(TAU * f0 * (1 + 0.1 * sin(dt * 40)) * dt) * sin(dt / 0.12 * PI) * 0.3;
        }
        return v;
      }));
    case 'heartbeat':
      return cache('s_heartbeat', () => synth(0.9, t => {
        const beat = d => (d > 0 && d < 0.16) ? sin(TAU * (64 - d * 180) * d) * exp(-d * 18) : 0;
        return (beat(t - 0.02) + beat(t - 0.24) * 0.82 + beat(t - 0.56) * 0.72) * 0.65;
      }));
    case 'whoosh':
      return cache('s_whoosh', () => { let p = 0; return synth(0.55, t => { p += (noise() - p) * (0.04 + 0.24 * sin(t / 0.55 * PI)); return p * pow(sin(t / 0.55 * PI), 1.4) * 0.65; }); });
    case 'pop':
      return cache('s_pop', () => synth(0.14, t => sin(TAU * (420 * t + 1900 * t * t)) * exp(-t * 24) * 0.42));
    case 'frog':
      return cache('s_frog', () => synth(0.42, t => sin(TAU * (190 + 35 * sin(TAU * 18 * t)) * t) * sin(t / 0.42 * PI) * 0.14));
    case 'chatter':
      return cache('s_chatter', () => { let p = 0; return synth(2.2, t => { p += (noise() - p) * 0.14; return p * (0.09 + 0.05 * sin(t * 7.3) * cos(t * 3.1)); }); });
    case 'traffic':
      return cache('s_traffic', () => { let p = 0; return synth(2.4, t => { p += (noise() - p) * 0.055; return p * (0.14 + 0.06 * sin(t * 2.1)); }); });
    case 'step':
      return cache('s_step', () => synth(0.11, t => sin(TAU * 115 * t) * exp(-t * 36) * 0.22 + noise() * exp(-t * 48) * 0.08));
    case 'tick':
      return cache('s_tick', () => synth(0.06, t => sin(TAU * 1240 * t) * exp(-t * 58) * 0.24));
    case 'oar':
      return cache('s_oar', () => { let p = 0; return synth(0.75, t => { p += (noise() - p) * 0.18; return p * sin(t / 0.75 * PI) * 0.22; }); });
    default:
      return cache('s_pop', () => synth(0.12, t => sin(TAU * 600 * t) * exp(-t * 26) * 0.25));
  }
}

// ---------- #13 Gentle Harmonic BGM Variety Layer (6 selectable styles) ----------
const BGM_PROFILES = {
  roneat:    { notes: [62, 64, 66, 69, 71, 69], step: 0.42, timbre: 'bright', gain: 0.065 },
  flute:     { notes: [62, 67, 69, 64, 62],     step: 0.95, timbre: 'soft',   gain: 0.070 },
  pin:       { notes: [60, 64, 67, 72, 67, 64], step: 0.55, timbre: 'pluck',  gain: 0.062 },
  comedy:    { notes: [64, 67, 71, 69, 72, 67], step: 0.28, timbre: 'bouncy', gain: 0.055 },
  cinematic: { notes: [50, 57, 53, 55],         step: 1.45, timbre: 'deep',   gain: 0.078 },
  calm:      { notes: [60, 62, 64, 67, 64],     step: 1.20, timbre: 'soft',   gain: 0.050 },
};

function renderBgmBar(styleKey) {
  const p = BGM_PROFILES[styleKey] || BGM_PROFILES.roneat;
  const key = `bgm_${styleKey}`;
  return cache(key, () => {
    const dur = p.notes.length * p.step;
    return synth(dur, t => {
      const idx = min(p.notes.length - 1, floor(t / p.step));
      const lt = t - idx * p.step;
      const f = hz(p.notes[idx]);
      if (p.timbre === 'bright') return (sin(TAU * f * lt) + 0.3 * sin(TAU * 3.9 * f * lt) * exp(-lt * 16)) * exp(-lt * 5.2) * p.gain;
      if (p.timbre === 'soft') return (sin(TAU * f * lt) + 0.2 * sin(TAU * 2 * f * lt)) * sin(min(1, lt / p.step) * PI) * p.gain;
      if (p.timbre === 'pluck') return (sin(TAU * f * lt) + 0.4 * sin(TAU * 2 * f * lt) * exp(-lt * 6)) * exp(-lt * 3.8) * p.gain;
      if (p.timbre === 'bouncy') return sin(TAU * f * lt) * exp(-lt * 9.5) * p.gain;
      return (sin(TAU * f * lt) + 0.45 * sin(TAU * f * 0.5 * lt)) * sin(min(1, lt / p.step) * PI) * p.gain;
    });
  });
}

// ---------- Soft Loudness Normalization (~-14 LUFS feel, peak <= 0.90, zero NaN/Inf) ----------
export function normalizeChannelsLoudness(L, R, targetRms = 0.19, peakCap = 0.90) {
  const n = L.length;
  if (!n) return { gain: 1, rms: 0, peak: 0 };
  let sumSq = 0, peak = 0;
  const step = n > 480000 ? 4 : 1;
  let count = 0;
  for (let i = 0; i < n; i += step) {
    const vl = Number.isFinite(L[i]) ? L[i] : 0;
    const vr = R && Number.isFinite(R[i]) ? R[i] : vl;
    const m = max(abs(vl), abs(vr));
    if (m > peak) peak = m;
    sumSq += (vl * vl + vr * vr) * 0.5;
    count++;
  }
  const rms = count ? sqrt(sumSq / count) : 0;
  if (rms < 0.004 || peak < 0.004) return { gain: 1, rms, peak };
  const gain = min(2.2, max(0.55, targetRms / rms));
  const softLimit = v => {
    const x = Number.isFinite(v) ? v * gain : 0;
    if (x > peakCap) return peakCap + (x - peakCap) * 0.1;
    if (x < -peakCap) return -peakCap + (x + peakCap) * 0.1;
    return max(-0.98, min(0.98, x));
  };
  for (let i = 0; i < n; i++) {
    L[i] = softLimit(L[i]);
    if (R && R !== L) R[i] = softLimit(R[i]);
  }
  return { gain, rms, peak };
}

// ---------- Live SFX Board Preview ----------
let previewCtx = null;
export async function playSfxPreview(key) {
  if (typeof AudioContext === 'undefined' && typeof webkitAudioContext === 'undefined') return false;
  const Ctx = AudioContext || webkitAudioContext;
  previewCtx ||= new Ctx();
  if (previewCtx.state === 'suspended') await previewCtx.resume();
  const pcm = synthSfx(key);
  const buf = previewCtx.createBuffer(1, pcm.length, RATE);
  buf.getChannelData(0).set(pcm);
  const src = previewCtx.createBufferSource();
  const gain = previewCtx.createGain();
  gain.gain.value = min(1.2, max(0.1, cinemaConfig.sfxBoardVol || 0.85));
  src.buffer = buf;
  src.connect(gain).connect(previewCtx.destination);
  src.start();
  return true;
}

// ---------- Main AudioBuffer Enhancer (Playback + MP4 Export) ----------
const cinemaInjected = new WeakSet();

export function injectCinemaAudio(audioBuf, tl, getCh = (b, i) => b.getChannelData(i)) {
  if (!cinemaConfig.enabled || !audioBuf || !tl || cinemaInjected.has(audioBuf)) return false;
  cinemaInjected.add(audioBuf);

  const L = getCh(audioBuf, 0);
  const R = audioBuf.numberOfChannels > 1 ? getCh(audioBuf, 1) : L;
  const totalN = L.length;
  if (!totalN) return false;

  const mix = (pcm, atSec, gain = 0.45, pan = 0) => {
    if (!pcm || !pcm.length) return;
    const s = floor(max(0, atSec) * RATE);
    const end = min(pcm.length, totalN - s);
    if (end <= 0) return;
    const gl = gain * min(1, 1 - pan), gr = gain * min(1, 1 + pan);
    for (let i = 0; i < end; i++) {
      const idx = s + i;
      L[idx] += pcm[i] * gl;
      if (R !== L) R[idx] += pcm[i] * gr;
    }
  };

  // Precompute speech duck mask (#5 Smart Voice Clarity Ducking)
  const isSpeakingAt = sec => {
    if (!cinemaConfig.smartDucking) return false;
    for (const b of tl.beats || []) {
      if (sec >= b.v0 - 0.08 && sec <= b.v1 + 0.1) return true;
      if (b.v0 > sec + 0.2) break;
    }
    return false;
  };

  // #13 Subtle BGM Variety Bed (only when user switched away from default or enabled bed level)
  if (cinemaConfig.bgmStyle && cinemaConfig.bgmStyle !== 'roneat' && (cinemaConfig.bgmBedLevel || 0) > 0.02) {
    const bar = renderBgmBar(cinemaConfig.bgmStyle);
    const bedLvl = min(0.55, cinemaConfig.bgmBedLevel) * (typeof window !== 'undefined' && window?.studio?.set?.music != null ? window.studio.set.music : 0.8);
    if (bedLvl > 0.01 && bar.length) {
      let curDuck = 1.0;
      for (let i = 0; i < totalN; i++) {
        if (i % 4800 === 0) curDuck = isSpeakingAt(i / RATE) ? 0.3 : 1.0;
        const v = bar[i % bar.length] * bedLvl * curDuck;
        L[i] += v;
        if (R !== L) R[i] += v;
      }
    }
  }

  // #5 Khmer Cultural Ambient Beds & Mood-Synced Transition SFX
  if (cinemaConfig.culturalAmbience) {
    for (const sg of tl.segs || []) {
      if (!sg.scene) continue;
      const { place, time } = sg.scene;
      const out = !INDOOR?.has?.(place);
      if (sg.index > 0 && sg.t0 > 0.4) {
        mix(synthSfx(sg.mood === 'tense' ? 'drum' : sg.mood === 'funny' ? 'pop' : 'whoosh'), max(0, sg.t0 - 0.22), 0.26, 0);
      }
      if (out && (time === 'morning' || time === 'dawn')) {
        mix(synthSfx('rooster'), sg.t0 + 0.4, 0.24, -0.35);
      }
      if (place === 'temple' || place === 'pagoda') {
        mix(synthSfx('bell'), sg.t0 + 0.25, 0.22, 0.25);
      }
      if (out && time === 'night') {
        for (let t = sg.t0 + 1.4; t < sg.t1 - 0.8; t += 4.2) {
          mix(synthSfx('frog'), t, 0.16, t % 8 < 4 ? -0.4 : 0.4);
        }
      }
    }
  }

  // #6 Silence Drop Before Punchline / Twist (comedy tension drop -> crisp pop!)
  if (cinemaConfig.silenceDrop) {
    const PUNCH_RE = /ហា៎\?!|អុញ|ប៉ុន្តែ|ស្រាប់តែ|ការពិតគឺ|ភ្ញាក់ផ្អើល|wait what|suddenly|plot twist|shock|joke/i;
    for (const b of tl.beats || []) {
      const txt = `${b.km || ''} ${b.en || ''}`;
      const isPunch = PUNCH_RE.test(txt) || (b.acts || []).some(a => a.action === 'shock' || a.emo === 'surprised');
      if (!isPunch || b.v0 < 0.5) continue;
      const dropStart = max(0, floor((b.v0 - 0.44) * RATE));
      const dropEnd = min(totalN, floor((b.v0 - 0.03) * RATE));
      const ramp = floor(0.05 * RATE);
      for (let i = dropStart; i < dropEnd; i++) {
        const edge = min(1, (i - dropStart) / max(1, ramp), (dropEnd - i) / max(1, ramp));
        const att = 1 - 0.86 * edge;
        L[i] *= att;
        if (R !== L) R[i] *= att;
      }
      mix(synthSfx('pop'), max(0, b.v0 - 0.02), 0.34, 0);
    }
  }

  // #5 Opening Brand Logo Sting chime
  if (cinemaConfig.brandSting) {
    mix(synthSfx('chime'), 0.08, 0.24, 0);
  }

  // #4 Village/City Live Soundscapes & Footsteps
  if (cinemaConfig.liveSoundscapes) {
    const loopBed = (pcm, t0, t1, gain) => {
      if (!pcm?.length) return;
      const s0 = floor(max(0, t0) * RATE), s1 = min(totalN, floor(t1 * RATE));
      const fade = floor(0.35 * RATE);
      for (let i = s0; i < s1; i++) {
        const f = min(1, (i - s0) / max(1, fade), (s1 - i) / max(1, fade));
        const v = pcm[(i - s0) % pcm.length] * gain * f;
        L[i] += v;
        if (R !== L) R[i] += v;
      }
    };
    for (const sg of tl.segs || []) {
      if (!sg.scene) continue;
      const pl = sg.scene.place || '';
      if (pl === 'market' || pl === 'nightmarket' || pl === 'school') {
        loopBed(synthSfx('chatter'), sg.t0, sg.t1, pl === 'school' ? 0.16 : 0.22);
      } else if (pl === 'city' || pl === 'street' || pl === 'town') {
        loopBed(synthSfx('traffic'), sg.t0, sg.t1, 0.2);
      } else if (pl === 'river' || pl === 'lake') {
        for (let t = sg.t0 + 0.5; t < sg.t1 - 0.8; t += 2.2) mix(synthSfx('oar'), t, 0.18, 0);
      }
    }
    for (const b of tl.beats || []) {
      const acts = b.acts || [];
      if (acts.some(a => a.action === 'walk' || a.action === 'run')) {
        const stepEvery = acts.some(a => a.action === 'run') ? 0.3 : 0.52;
        for (let t = b.t0; t < min(b.t1, b.t0 + 3.0); t += stepEvery) mix(synthSfx('step'), t, 0.16, 0);
      }
    }
  }

  // #8 Quiz Countdown 3-2-1 tick-tick-tick-ding!
  if (cinemaConfig.quizCountdown) {
    for (const b of tl.beats || []) {
      if (b.who === '-' || (b.t1 - b.t0) < 2.4) continue;
      if (!/\?|តើ|ទាយ|ចម្លើយ|ប៉ុន្មាន|quiz|guess/i.test(`${b.km || ''} ${b.en || ''}`)) continue;
      mix(synthSfx('tick'), max(0, b.v0 + 0.02), 0.22, 0);
      mix(synthSfx('tick'), max(0, b.v0 + 1.02), 0.22, 0);
      mix(synthSfx('tick'), max(0, b.v0 + 2.02), 0.22, 0);
    }
  }

  // #21 Manual SFX Board cues attached to individual beats
  const manualVol = min(1.0, cinemaConfig.sfxBoardVol || 0.85) * 0.65;
  for (const b of tl.beats || []) {
    const key = getManualSfx(b.id);
    if (key) mix(synthSfx(key), max(0, b.v0 - 0.05), manualVol, 0);
  }

  // #13 Safe Peak & Loudness Normalization (~-14 LUFS feel)
  if (cinemaConfig.loudnessNorm) {
    normalizeChannelsLoudness(L, R, 0.19, 0.90);
  }
  return true;
}

// ---------- Non-Destructive Audio Hooks ----------
let hooksInstalled = false;
export function installCinemaAudioHooks() {
  if (hooksInstalled || typeof AudioBuffer === 'undefined') return;
  hooksInstalled = true;

  const prevGet = AudioBuffer.prototype.getChannelData;
  const rawGet = (buf, i) => prevGet.call(buf, i);

  if (typeof AudioBufferSourceNode !== 'undefined' && AudioBufferSourceNode.prototype?.start) {
    const prevStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      try {
        if (this.buffer && window.studio?.audio && this.buffer === window.studio.audio && window.studio.tl) {
          injectCinemaAudio(this.buffer, window.studio.tl, rawGet);
        }
      } catch (e) { console.warn('[cinema-audio:play]', e?.message || e); }
      return prevStart.apply(this, args);
    };
  }

  AudioBuffer.prototype.getChannelData = function (ch) {
    try {
      if (window.studio?.audio && this === window.studio.audio && window.studio.tl && !cinemaInjected.has(this)) {
        injectCinemaAudio(this, window.studio.tl, rawGet);
      }
    } catch (e) { console.warn('[cinema-audio:export]', e?.message || e); }
    return prevGet.call(this, ch);
  };
}
