// Cinema Audio Enhancer & SFX Board (Features #5, #13, #21).
// Strictly additive & fail-safe: pure procedural 48kHz Web Audio synthesis (zero external files, zero TTS changes!).
// Enhances playback & MP4 export via non-destructive hooks with recursion-safe WeakSet tracking.
import { cinemaConfig, getManualSfx } from './cinema-config.js';
import { INDOOR } from './places.js';
import { getSoundLibraryPrefs, matchSoundPairForSegment, synthesizeLibraryLoop } from './music-ambience-library.js';
import { HORROR_SFX_LIST, synthHorrorStereo, synthHorrorMono } from './horror-sfx-cinema.js';
import {
  KHMER_ANCIENT_SFX_LIST,
  synthKhmerAncientStereo,
  synthKhmerAncientMono,
  getKhmerAncientPrefs,
  matchKhmerAncientForSegment,
  synthesizeKhmerAncientLoop,
} from './khmer-ancient-audio.js';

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
  { key: 'whoosh',        icon: '💨', km: 'ប្តូរឈុត (Whoosh)' },
  { key: 'pop',           icon: '💥', km: 'លោតពាក្យ (Pop)' },
  { key: 'sword_clash',   icon: '⚔️', km: 'ដាវប៉ះគ្នា (Sword)' },
  { key: 'arrow_fire',    icon: '🏹', km: 'ព្រួញភ្លើង (Arrow)' },
  { key: 'war_drum',      icon: '🪘', km: 'ស្គរចម្បាំង (War Drum)' },
  { key: 'elephant_roar', icon: '🐘', km: 'ដំរីស្រែក (Elephant)' },
  { key: 'horse_gallop',  icon: '🐎', km: 'សេះរត់ (Gallop)' },
  { key: 'ghost_wind',    icon: '🌬️', km: 'ខ្យល់យប់ខ្មោច (Wind)' },
  { key: 'ghost_shimmer', icon: '👻', km: 'សំឡេងរន្ធត់ (Ghost)' },
  { key: 'laser_blast',   icon: '⚡', km: 'ថាមពលវីរបុរស (Beam)' },
  ...HORROR_SFX_LIST,
  ...KHMER_ANCIENT_SFX_LIST,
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
    case 'sword_clash':
      return cache('s_sword', () => synth(0.55, t => (
        sin(TAU * (1480 + 340 * sin(TAU * 19 * t)) * t) * 0.34 +
        sin(TAU * 2310 * t) * 0.24 +
        sin(TAU * 3490 * t) * 0.14 +
        noise() * 0.38 * exp(-t * 28)
      ) * exp(-t * 7.8) * 0.56));
    case 'arrow_fire':
      return cache('s_arrow', () => { let p = 0; return synth(0.62, t => {
        const sweep = 0.04 + 0.36 * sin(t / 0.62 * PI);
        p += (noise() - p) * sweep;
        const crack = noise() * (t > 0.18 && t < 0.45 ? 0.22 : 0.06);
        return (p * 0.7 + crack) * pow(sin(t / 0.62 * PI), 1.1) * 0.52;
      }); });
    case 'war_drum':
      return cache('s_wardrum', () => synth(1.15, t => {
        const hit = d => d < 0 ? 0 : (sin(TAU * (68 * d + 12 * (1 - exp(-d * 20)))) + 0.25 * sin(TAU * 134 * d)) * exp(-d * 5.2);
        return (hit(t - 0.02) + hit(t - 0.42) * 0.85 + hit(t - 0.64) * 0.96) * 0.68;
      }));
    case 'elephant_roar':
      return cache('s_elephant', () => synth(1.25, t => {
        const f = t < 0.28 ? 310 + t * 1450 : 715 - (t - 0.28) * 260 + sin(TAU * 26 * t) * 48;
        const env = min(1, t * 14) * exp(-max(0, t - 0.25) * 2.1);
        return (sin(TAU * f * t) * 0.48 + sin(TAU * f * 1.98 * t) * 0.3 + noise() * 0.14) * env * 0.44;
      }));
    case 'horse_gallop':
      return cache('s_gallop', () => synth(1.1, t => {
        const hoof = d => (d >= 0 && d < 0.09) ? (sin(TAU * 175 * d) * 0.55 + noise() * 0.32 * exp(-d * 55)) * exp(-d * 34) : 0;
        let v = 0;
        for (const base of [0.0, 0.38, 0.76]) v += hoof(t - base) + hoof(t - base - 0.09) * 0.82 + hoof(t - base - 0.2) * 0.9;
        return v * 0.46;
      }));
    case 'ghost_wind':
      return cache('s_ghostwind', () => { let p = 0; return synth(2.2, t => {
        const cut = 0.03 + 0.07 * (0.5 + 0.5 * sin(TAU * 0.6 * t));
        p += (noise() - p) * cut;
        const whistle = sin(TAU * (340 + 75 * sin(TAU * 0.55 * t)) * t) * 0.08;
        return (p * 0.8 + whistle) * sin(t / 2.2 * PI) * 0.46;
      }); });
    case 'ghost_shimmer':
      return cache('s_ghostshim', () => synth(1.8, t => (
        sin(TAU * 622 * t) * 0.26 + sin(TAU * 631 * t) * 0.24 +
        sin(TAU * 932 * t) * 0.18 + sin(TAU * 1244 * t) * 0.12
      ) * min(1, t * 5) * exp(-t * 1.5) * 0.36));
    case 'laser_blast':
      return cache('s_laser', () => synth(0.72, t => {
        const f = 540 * exp(-t * 3.2) + 64;
        return (sin(TAU * f * t) * 0.52 + sin(TAU * f * 2.5 * t) * 0.22 + noise() * 0.18 * exp(-t * 8)) * exp(-t * 3.4) * 0.5;
      }));
    case 'slap':
      return cache('s_slap', () => synth(0.24, t => (noise() * exp(-t * 48) * 0.72 + sin(TAU * 280 * t) * exp(-t * 32) * 0.35)));
    case 'trip_fall':
      return cache('s_trip', () => synth(0.58, t => (sin(TAU * (150 - t * 180) * t) * exp(-t * 7.5) * 0.55 + noise() * exp(-t * 14) * 0.32)));
    case 'pour_water':
      return cache('s_pour', () => { let p = 0; return synth(0.85, t => { p += (noise() - p) * (0.20 + 0.14 * sin(t * 17)); return p * sin(t / 0.85 * PI) * 0.38; }); });
    case 'cast_spell':
      return cache('s_spell', () => synth(1.2, t => (sin(TAU * (420 + t * 680) * t) * 0.34 + sin(TAU * (840 + sin(TAU * 9 * t) * 90) * t) * 0.24 + noise() * 0.12 * exp(-t * 4)) * min(1, t * 10) * exp(-t * 2.1) * 0.45));
    default: {
      const kaPcm = synthKhmerAncientMono(key, 101);
      if (kaPcm) return kaPcm;
      const hPcm = synthHorrorMono(key, 101);
      if (hPcm) return hPcm;
      return cache('s_pop', () => synth(0.12, t => sin(TAU * 600 * t) * exp(-t * 26) * 0.25));
    }
  }
}

// ---------- #13 Gentle Harmonic BGM Variety Layer (6 selectable styles + Per-Mood Auto-Switch!) ----------
const BGM_PROFILES = {
  roneat:    { notes: [62, 64, 66, 69, 71, 69], step: 0.42, timbre: 'bright', gain: 0.065 },
  flute:     { notes: [62, 67, 69, 64, 62],     step: 0.95, timbre: 'soft',   gain: 0.070 },
  pin:       { notes: [60, 64, 67, 72, 67, 64], step: 0.55, timbre: 'pluck',  gain: 0.062 },
  comedy:    { notes: [64, 67, 71, 69, 72, 67], step: 0.28, timbre: 'bouncy', gain: 0.055 },
  cinematic: { notes: [50, 57, 53, 55],         step: 1.45, timbre: 'deep',   gain: 0.078 },
  calm:      { notes: [60, 62, 64, 67, 64],     step: 1.20, timbre: 'soft',   gain: 0.050 },
  tense:     { notes: [50, 51, 50, 48],         step: 1.15, timbre: 'deep',   gain: 0.064 },
  sad:       { notes: [57, 60, 55, 52],         step: 1.35, timbre: 'soft',   gain: 0.052 },
  epic:      { notes: [50, 57, 62, 57, 53, 60], step: 0.72, timbre: 'deep',   gain: 0.074 },
};
const MOOD_TO_BGM = { calm: 'calm', happy: 'roneat', tense: 'tense', sad: 'sad', funny: 'comedy', epic: 'epic' };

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

export function injectCinemaAudio(audioBuf, tl, getCh = (b, i) => b.getChannelData(i), opts = {}) {
  if (!cinemaConfig.enabled || !audioBuf || !tl) return false;
  const isWin = Boolean(opts.isWindow);
  if (!isWin) {
    if (cinemaInjected.has(audioBuf)) return false;
    cinemaInjected.add(audioBuf);
  }

  const L = getCh(audioBuf, 0);
  const R = audioBuf.numberOfChannels > 1 ? getCh(audioBuf, 1) : L;
  const totalN = L.length;
  if (!totalN) return false;
  const winStart = isWin ? max(0, floor(Number(opts.offsetSamples) || 0)) : 0;
  const winStartSec = winStart / RATE;
  const winEndSec = (winStart + totalN) / RATE;
  const winEnd = winStart + totalN;

  const mix = (pcm, atSec, gain = 0.45, pan = 0) => {
    if (!pcm || !pcm.length) return;
    const sLocal = floor(max(0, atSec) * RATE) - winStart;
    if (sLocal >= totalN || sLocal + pcm.length <= 0) return;
    const i0 = max(0, -sLocal);
    const end = min(pcm.length, totalN - sLocal);
    if (end <= i0) return;
    const gl = gain * min(1, 1 - pan), gr = gain * min(1, 1 + pan);
    for (let i = i0; i < end; i++) {
      const idx = sLocal + i;
      L[idx] += pcm[i] * gl;
      if (R !== L) R[idx] += pcm[i] * gr;
    }
  };

  const mixStereo = (st, atSec, gain = 0.34) => {
    if (!st || !st.length) return;
    const sLocal = floor(max(0, atSec) * RATE) - winStart;
    if (sLocal >= totalN || sLocal + st.length <= 0) return;
    const i0 = max(0, -sLocal);
    const end = min(st.length, totalN - sLocal);
    for (let i = i0; i < end; i++) {
      const idx = sLocal + i;
      L[idx] += st.L[i] * gain;
      if (R !== L) R[idx] += st.R[i] * gain;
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

  // #13 1,000-Entry Music & Ambience Auto-Matched Library + 240 Traditional/Ancient Khmer Pack
  const musicSlider = opts.music != null ? opts.music : (typeof window !== 'undefined' && window?.studio?.set?.music != null ? window.studio.set.music : 0.8);
  const sfxSlider = opts.sfx != null ? opts.sfx : (typeof window !== 'undefined' && window?.studio?.set?.sfx != null ? window.studio.set.sfx : 0.8);
  const moodSegs = (tl.segs || []).filter(s => s.scene && s.mood);
  const libPrefs = getSoundLibraryPrefs();
  const ancPrefs = getKhmerAncientPrefs();
  const hasLibOverrides = Boolean(libPrefs.lockedMusicId || libPrefs.lockedAmbienceId || Object.keys(libPrefs.sceneOverrides || {}).length);
  const hasAncOverrides = Boolean(ancPrefs.lockedMusicId || ancPrefs.lockedAmbienceId || Object.keys(ancPrefs.sceneOverrides || {}).length);
  const useSoundLib = (libPrefs.autoMatch !== false || hasLibOverrides || ancPrefs.autoMatch !== false || hasAncOverrides) && (musicSlider > 0.02 || sfxSlider > 0.02);
  let libMusicApplied = false;

  if (useSoundLib && moodSegs.length) {
    const fadeN = floor(0.55 * RATE);
    const storySeed = tl.story?.seed || 1;
    const mBase = max(0, min(0.7, Number(libPrefs.musicGain ?? 0.28))) * musicSlider;
    const aBase = max(0, min(0.7, Number(libPrefs.ambienceGain ?? 0.22))) * sfxSlider;
    const amBase = max(0, min(0.7, Number(ancPrefs.musicGain ?? 0.28))) * musicSlider;
    const aaBase = max(0, min(0.7, Number(ancPrefs.ambienceGain ?? 0.20))) * sfxSlider;
    for (const sg of moodSegs) {
      if (isWin && (sg.t1 < winStartSec || sg.t0 > winEndSec)) continue;
      const sgKey = String(sg.index);
      const ancOv = ancPrefs.sceneOverrides?.[sgKey] || {};
      const ancForcedMus = Boolean(ancOv.musicId || ancPrefs.lockedMusicId);
      const ancForcedAmb = Boolean(ancOv.ambienceId || ancPrefs.lockedAmbienceId);
      const ancPair = matchKhmerAncientForSegment(sg, storySeed);
      const pair = matchSoundPairForSegment(sg, storySeed);
      const sgS0 = floor(max(0, sg.t0) * RATE);
      const sgS1 = floor(sg.t1 * RATE);
      const loopS0 = max(winStart, sgS0);
      const loopS1 = min(winEnd, isWin ? sgS1 : min(totalN, sgS1));
      if (loopS1 <= loopS0) continue;

      const allowAutoMus = cinemaConfig.bgmStyle === 'auto' || cinemaConfig.bgmStyle === 'roneat' || libPrefs.lockedMusicId || libPrefs.sceneOverrides?.[sgKey]?.musicId || ancForcedMus;
      const useAncMus = Boolean(ancPair.music && amBase > 0.008 && (ancForcedMus || (ancPair.matched && (cinemaConfig.bgmStyle === 'auto' || cinemaConfig.bgmStyle === 'roneat') && !libPrefs.lockedMusicId && !libPrefs.sceneOverrides?.[sgKey]?.musicId)));
      const useAncAmb = Boolean(ancPair.ambience && aaBase > 0.008 && (ancForcedAmb || (ancPair.matched && !libPrefs.lockedAmbienceId && !libPrefs.sceneOverrides?.[sgKey]?.ambienceId)));

      const musLoop = useAncMus
        ? synthesizeKhmerAncientLoop(ancPair.music, 6)
        : (pair.music && mBase > 0.008 && allowAutoMus ? synthesizeLibraryLoop(pair.music, 6) : null);
      const ambLoop = useAncAmb
        ? synthesizeKhmerAncientLoop(ancPair.ambience, 6)
        : (pair.ambience && aBase > 0.008 ? synthesizeLibraryLoop(pair.ambience, 6) : null);
      const musVol = useAncMus ? amBase : mBase;
      const ambVol = useAncAmb ? aaBase : aBase;
      if (musLoop) libMusicApplied = true;
      if (!musLoop && !ambLoop) continue;

      let curDuck = isSpeakingAt(loopS0 / RATE) ? 0.30 : 1.0;
      for (let gIdx = loopS0; gIdx < loopS1; gIdx++) {
        if ((gIdx - sgS0) % 4800 === 0) curDuck = isSpeakingAt(gIdx / RATE) ? 0.30 : 1.0;
        const f = min(1, (gIdx - sgS0) / max(1, fadeN), (sgS1 - gIdx) / max(1, fadeN));
        const i = gIdx - winStart;
        if (musLoop) {
          const mp = (gIdx - sgS0) % musLoop.length;
          const mg = musVol * f * curDuck;
          L[i] += musLoop.L[mp] * mg;
          if (R !== L) R[i] += musLoop.R[mp] * mg;
        }
        if (ambLoop) {
          const ap = (gIdx - sgS0) % ambLoop.length;
          const ag = ambVol * f * (0.65 + 0.35 * curDuck);
          L[i] += ambLoop.L[ap] * ag;
          if (R !== L) R[i] += ambLoop.R[ap] * ag;
        }
      }
    }
  }

  const hasMoodVariety = new Set(moodSegs.map(s => s.mood)).size > 1;
  if (!libMusicApplied && cinemaConfig.bgmStyle && cinemaConfig.bgmStyle !== 'roneat' && (cinemaConfig.bgmBedLevel || 0) > 0.02) {
    const bar = renderBgmBar(cinemaConfig.bgmStyle);
    const bedLvl = min(0.55, cinemaConfig.bgmBedLevel) * musicSlider;
    if (bedLvl > 0.01 && bar.length) {
      let curDuck = isSpeakingAt(winStartSec) ? 0.3 : 1.0;
      for (let i = 0; i < totalN; i++) {
        const gIdx = winStart + i;
        if (gIdx % 4800 === 0) curDuck = isSpeakingAt(gIdx / RATE) ? 0.3 : 1.0;
        const v = bar[gIdx % bar.length] * bedLvl * curDuck;
        L[i] += v;
        if (R !== L) R[i] += v;
      }
    }
  } else if (!libMusicApplied && hasMoodVariety && musicSlider > 0.05) {
    const fadeN = floor(0.45 * RATE);
    for (const sg of moodSegs) {
      if (isWin && (sg.t1 < winStartSec || sg.t0 > winEndSec)) continue;
      const style = MOOD_TO_BGM[sg.mood] || 'calm';
      const bar = renderBgmBar(style);
      const sgS0 = floor(max(0, sg.t0) * RATE);
      const sgS1 = isWin ? min(winEnd, floor(sg.t1 * RATE)) : min(totalN, floor(sg.t1 * RATE));
      const loopS0 = max(winStart, sgS0);
      const loopS1 = min(winEnd, sgS1);
      if (loopS1 <= loopS0) continue;
      const lvl = 0.28 * musicSlider;
      let curDuck = isSpeakingAt(loopS0 / RATE) ? 0.32 : 1.0;
      for (let gIdx = loopS0; gIdx < loopS1; gIdx++) {
        if ((gIdx - sgS0) % 4800 === 0) curDuck = isSpeakingAt(gIdx / RATE) ? 0.32 : 1.0;
        const f = min(1, (gIdx - sgS0) / max(1, fadeN), (floor(sg.t1 * RATE) - gIdx) / max(1, fadeN));
        const v = bar[(gIdx - sgS0) % bar.length] * lvl * f * curDuck;
        const i = gIdx - winStart;
        L[i] += v;
        if (R !== L) R[i] += v;
      }
    }
  }

  // #5 Khmer Cultural, Battle, Horror & Hero Ambient Beds / SFX
  if (cinemaConfig.culturalAmbience) {
    const SCARY_SET = new Set(['haunted', 'cemetery', 'banyan', 'bananatree', 'crypt', 'asylum', 'well_yard', 'attic', 'egypt_pyramid']);
    const HORROR_TXT_RE = /ខ្មោច|អាប|ព្រាយ|មាំមី|រន្ធត់|ទីស្មសាន|ghost|horror|mummy|zombie|vampire|witch|haunted/i;
    const HORROR_SCATTER = ['dog_bark', 'ghost_laugh', 'dog_howl', 'owl_hoot', 'door_creak', 'ghost_cry', 'crow_caw', 'whisper_swirl', 'chain_rattle', 'footsteps_creak'];
    for (const sg of tl.segs || []) {
      if (!sg.scene) continue;
      if (isWin && (sg.t1 < winStartSec - 5 || sg.t0 > winEndSec + 1)) continue;
      const { place, time } = sg.scene;
      const out = !INDOOR?.has?.(place);
      const segText = (sg.beats || []).map(x => `${x.km || ''} ${x.en || ''}`).join(' ');
      const isHorrorScene = SCARY_SET.has(place) || (sg.mood === 'tense' && HORROR_TXT_RE.test(segText));
      if (sg.index > 0 && sg.t0 > 0.4) {
        mix(synthSfx(sg.mood === 'epic' || place === 'battlefield' ? 'war_drum' : sg.mood === 'tense' ? 'drum' : sg.mood === 'funny' ? 'pop' : 'whoosh'), max(0, sg.t0 - 0.22), 0.28, 0);
      }
      if (place === 'battlefield') {
        mix(synthSfx('war_drum'), sg.t0 + 0.15, 0.34, 0);
        if (sg.mood !== 'happy' && time !== 'dawn') {
          for (let t = sg.t0 + 1.2; t < sg.t1 - 0.6; t += 3.6) {
            if (isWin && (t < winStartSec - 3 || t > winEndSec + 0.5)) continue;
            mix(synthSfx('arrow_fire'), t, 0.24, t % 7 < 3.5 ? -0.35 : 0.35);
          }
        }
      }
      if (isHorrorScene) {
        mix(synthSfx('ghost_wind'), sg.t0 + 0.2, 0.26, 0);
        // Cinema-realistic stereo horror layers: dog bark, wolf howl, echoing ghost laugh, door creak, owl, whispers, chains, crow!
        const si = sg.index || 0;
        const firstKey = HORROR_SCATTER[si % HORROR_SCATTER.length];
        mixStereo(synthHorrorStereo(firstKey, 101 + si * 7), sg.t0 + 0.6, 0.34);
        let slot = 0;
        for (let t = sg.t0 + 4.8; t < sg.t1 - 1.2; t += 5.8) {
          slot++;
          if (isWin && (t < winStartSec - 4.5 || t > winEndSec + 0.5)) continue;
          const k = HORROR_SCATTER[(si + slot * 3) % HORROR_SCATTER.length];
          const g = k === 'ghost_laugh' || k === 'ghost_cry' ? 0.30 : k === 'dog_bark' || k === 'dog_howl' ? 0.32 : 0.26;
          mixStereo(synthHorrorStereo(k, 211 + si * 11 + slot * 5), t, g);
        }
      }
      if (place === 'volcano' || place === 'kaiju_city') {
        mix(synthSfx('war_drum'), sg.t0 + 0.1, 0.26, 0);
      }
      if (out && (time === 'morning' || time === 'dawn')) {
        mix(synthSfx('rooster'), sg.t0 + 0.4, 0.24, -0.35);
      }
      if (place === 'temple' || place === 'pagoda') {
        mix(synthSfx('bell'), sg.t0 + 0.25, 0.22, 0.25);
        mixStereo(synthKhmerAncientStereo(time === 'dawn' || time === 'morning' ? 'temple_bell_deep' : 'temple_gong_3x', 101 + (sg.index || 0)), sg.t0 + 0.45, 0.24);
      }
      // Traditional / Ancient Khmer ceremonial cues by scene location
      if (place === 'palace' || place === 'palace_hall' || place === 'ruins') {
        mixStereo(synthKhmerAncientStereo(sg.mood === 'epic' ? 'royal_conch_horn' : 'apsara_chime', 101 + (sg.index || 0)), sg.t0 + 0.25, 0.26);
      } else if (place === 'khmer_wedding') {
        mixStereo(synthKhmerAncientStereo('phleng_kar_ding', 101 + (sg.index || 0)), sg.t0 + 0.22, 0.28);
      } else if (place === 'festival') {
        mixStereo(synthKhmerAncientStereo('skor_chhaiyam', 101 + (sg.index || 0)), sg.t0 + 0.2, 0.26);
      } else if (place === 'arena' || /គុនខ្មែរ|បុកកតោ|ប្រដាល់|kun khmer|bokator/i.test(segText)) {
        mixStereo(synthKhmerAncientStereo('kun_khmer_intro', 101 + (sg.index || 0)), sg.t0 + 0.2, 0.28);
      } else if (place === 'battlefield' && sg.mood === 'epic') {
        mixStereo(synthKhmerAncientStereo('kong_chai_big', 101 + (sg.index || 0)), sg.t0 + 0.12, 0.28);
      }
      if (out && time === 'night' && !SCARY_SET.has(place) && place !== 'battlefield') {
        for (let t = sg.t0 + 1.4; t < sg.t1 - 0.8; t += 4.2) {
          if (isWin && (t < winStartSec - 2 || t > winEndSec + 0.5)) continue;
          mix(synthSfx('frog'), t, 0.16, t % 8 < 4 ? -0.4 : 0.4);
        }
      }
    }
    // Action-synced Battle / Ride / Hero Attack SFX
    const castMap = tl.story?.cast || {};
    for (const b of tl.beats || []) {
      if (isWin && (b.t1 < winStartSec - 4 || b.t0 > winEndSec + 1)) continue;
      const acts = b.acts || [];
      if (acts.some(a => a.action === 'sword' || a.action === 'spear' || a.action === 'shield')) {
        mix(synthSfx('sword_clash'), max(0, b.v0 + 0.12), 0.28, 0.15);
      }
      if (acts.some(a => a.action === 'slap')) mix(synthSfx('slap'), max(0, b.v0 + 0.08), 0.36, 0.08);
      if (acts.some(a => a.action === 'trip_fall')) mix(synthSfx('trip_fall'), max(0, b.v0 + 0.1), 0.34, -0.08);
      if (acts.some(a => a.action === 'pour_water')) mix(synthSfx('pour_water'), max(0, b.v0 + 0.08), 0.26, 0.12);
      if (acts.some(a => a.action === 'cast_spell')) mix(synthSfx('cast_spell'), max(0, b.v0 + 0.04), 0.30, 0);
      if (acts.some(a => a.action === 'bow')) {
        mix(synthSfx('arrow_fire'), max(0, b.v0 + 0.18), 0.26, -0.2);
      }
      if (acts.some(a => a.action === 'warhorse' || a.action === 'horse')) {
        mix(synthSfx('horse_gallop'), max(0, b.t0 + 0.1), 0.24, -0.15);
      }
      if (acts.some(a => a.action === 'warelephant' || a.action === 'elephant')) {
        mix(synthSfx('elephant_roar'), max(0, b.t0 + 0.25), 0.26, 0.18);
      }
      if (acts.some(a => /^(godzilla|hero_iron|hero_thor|hero_saiyan|hero_ultra)$/.test(castMap[a.role]?.look || '') && /angry|point|cheer/.test(a.action))) {
        mix(synthSfx('laser_blast'), max(0, b.v0 + 0.14), 0.25, 0);
      }
      if (acts.some(a => a.action === 'shock' || a.emo === 'scared') && HORROR_TXT_RE.test(`${b.km || ''} ${b.en || ''}`)) {
        mixStereo(synthHorrorStereo('horror_sting', 909), max(0, b.v0 - 0.08), 0.28);
      }
      // Dialogue-triggered Traditional Khmer instrument accents
      const bTxt = `${b.km || ''} ${b.en || ''}`;
      if (/ចាប៉ី|chapei/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('chapei_pluck', 101), max(0, b.v0 + 0.05), 0.24);
      else if (/រនាត|roneat/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('roneat_ek_roll', 101), max(0, b.v0 + 0.05), 0.24);
      else if (/តាខេ|takhe/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('takhe_slide', 101), max(0, b.v0 + 0.05), 0.24);
      else if (/ខ្លុយ|khloy/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('khloy_call', 101), max(0, b.v0 + 0.05), 0.22);
      else if (/ទ្រ(សោ|អ៊ូ|ខ្មែរ)?/.test(bTxt)) mixStereo(synthKhmerAncientStereo('tro_sau_phrase', 101), max(0, b.v0 + 0.05), 0.22);
      else if (/ពិណអង្គរ|ពិណ|angkor harp/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('pin_angkor_arp', 101), max(0, b.v0 + 0.05), 0.24);
      else if (/ស្រឡៃ|sralai/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('sralai_fanfare', 101), max(0, b.v0 + 0.05), 0.22);
      else if (/ឆៃយ៉ាំ|chhaiyam/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('skor_chhaiyam', 101), max(0, b.v0 + 0.05), 0.24);
      else if (/ស័ង្ខ|conch/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('royal_conch_horn', 101), max(0, b.v0 + 0.05), 0.24);
      else if (/គងជ័យ|victory gong/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('kong_chai_big', 101), max(0, b.v0 + 0.05), 0.25);
      else if (/សម្ភោរ|sampho/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('sampho_hit', 101), max(0, b.v0 + 0.05), 0.24);
      else if (/អារក្ស|arak/i.test(bTxt)) mixStereo(synthKhmerAncientStereo('skor_arak', 101), max(0, b.v0 + 0.05), 0.24);
    }
  }

  // #6 Silence Drop Before Punchline / Twist (comedy tension drop -> crisp pop!)
  if (cinemaConfig.silenceDrop) {
    const PUNCH_RE = /ហា៎\?!|អុញ|ប៉ុន្តែ|ស្រាប់តែ|ការពិតគឺ|ភ្ញាក់ផ្អើល|wait what|suddenly|plot twist|shock|joke/i;
    for (const b of tl.beats || []) {
      if (isWin && (b.v0 < winStartSec - 1 || b.v0 > winEndSec + 1)) continue;
      const txt = `${b.km || ''} ${b.en || ''}`;
      const isPunch = PUNCH_RE.test(txt) || (b.acts || []).some(a => a.action === 'shock' || a.emo === 'surprised');
      if (!isPunch || b.v0 < 0.5) continue;
      const gStart = max(0, floor((b.v0 - 0.44) * RATE));
      const gEnd = floor((b.v0 - 0.03) * RATE);
      const ramp = floor(0.05 * RATE);
      const lStart = max(winStart, gStart), lEnd = min(winEnd, gEnd);
      for (let gIdx = lStart; gIdx < lEnd; gIdx++) {
        const edge = min(1, (gIdx - gStart) / max(1, ramp), (gEnd - gIdx) / max(1, ramp));
        const att = 1 - 0.86 * edge;
        const i = gIdx - winStart;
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
      const sgS0 = floor(max(0, t0) * RATE), sgS1 = floor(t1 * RATE);
      const s0 = max(winStart, sgS0), s1 = min(winEnd, sgS1);
      if (s1 <= s0) return;
      const fade = floor(0.35 * RATE);
      for (let gIdx = s0; gIdx < s1; gIdx++) {
        const f = min(1, (gIdx - sgS0) / max(1, fade), (sgS1 - gIdx) / max(1, fade));
        const v = pcm[(gIdx - sgS0) % pcm.length] * gain * f;
        const i = gIdx - winStart;
        L[i] += v;
        if (R !== L) R[i] += v;
      }
    };
    for (const sg of tl.segs || []) {
      if (!sg.scene) continue;
      if (isWin && (sg.t1 < winStartSec - 3 || sg.t0 > winEndSec + 1)) continue;
      const pl = sg.scene.place || '';
      if (pl === 'market' || pl === 'nightmarket' || pl === 'school') {
        loopBed(synthSfx('chatter'), sg.t0, sg.t1, pl === 'school' ? 0.16 : 0.22);
      } else if (pl === 'city' || pl === 'street' || pl === 'town') {
        loopBed(synthSfx('traffic'), sg.t0, sg.t1, 0.2);
      } else if (pl === 'river' || pl === 'lake') {
        for (let t = sg.t0 + 0.5; t < sg.t1 - 0.8; t += 2.2) {
          if (isWin && (t < winStartSec - 2 || t > winEndSec + 0.5)) continue;
          mix(synthSfx('oar'), t, 0.18, 0);
        }
      }
    }
    for (const b of tl.beats || []) {
      if (isWin && (b.t1 < winStartSec - 3 || b.t0 > winEndSec + 1)) continue;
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
      if (isWin && (b.t1 < winStartSec - 3 || b.t0 > winEndSec + 1)) continue;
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
    if (isWin && (b.t1 < winStartSec - 4 || b.t0 > winEndSec + 1)) continue;
    const key = getManualSfx(b.id);
    if (key) mix(synthSfx(key), max(0, b.v0 - 0.05), manualVol, 0);
  }

  // #13 Safe Peak & Loudness Normalization (~-14 LUFS feel; skipped on streaming windows to prevent pumping!)
  if (cinemaConfig.loudnessNorm && !opts.skipLoudnessNorm) {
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
