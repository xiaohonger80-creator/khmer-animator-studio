// Traditional & Ancient Khmer 48kHz Stereo Audio Engine (Pure Procedural DSP, Zero External Files, Acyclic ESM)
// Provides:
//   - 28 authentic Traditional Khmer solo instrument & ceremonial SFX hits (KHMER_ANCIENT_SFX_LIST)
//   - 240 curated Traditional Khmer music ensembles & historical/sacred ambiences (KHMER_ANCIENT_PACK)
//     across 12 categories × 20 entries:
//       Pinpeat, Mohaori, Phleng Kar (Wedding), Chhaiyam & Romvong, Angkor Royal & Apsara,
//       Ancient Battle, Arak & Folklore, Kun Khmer & Bokator, Chapei & Solo Instruments,
//       Sacred Pagoda & Temple, Angkor Ruins Ambience, Ancient Village Life
//   - Automatic scene/keyword detection, lock/override prefs, bounded LRU loop cache & live preview.

export const KHMER_ANCIENT_RATE = 48000;
const LS_PREFS = 'kas-khmer-ancient-v1';
const { sin, cos, exp, abs, min, max, floor, pow, PI, sqrt } = Math;
const TAU = PI * 2;

const KHMER_SCALES = {
  khmer_pent:       [0, 2, 4, 7, 9],
  khmer_phleng_kar: [0, 2, 5, 7, 9],
  khmer_sad_arak:   [0, 2, 3, 7, 9],
  khmer_royal:      [0, 2, 4, 7, 9, 11],
  khmer_war:        [0, 2, 3, 5, 7, 10],
  khmer_temple:     [0, 3, 5, 7, 10],
  khmer_fest:       [0, 2, 4, 7, 9, 12],
};

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

const midiHz = m => 440 * pow(2, (m - 69) / 12);

// Subtle Khmer hall / courtyard / temple wooden reverb (multi-tap stereo echo)
function applySpace(L, R, taps) {
  const n = L.length;
  for (const [sec, gain, pan] of taps) {
    const d = floor(sec * KHMER_ANCIENT_RATE);
    if (d <= 0 || d >= n) continue;
    const gl = gain * min(1, 1 - pan);
    const gr = gain * min(1, 1 + pan);
    for (let i = n - 1; i >= d; i--) {
      const m = (L[i - d] + R[i - d]) * 0.5;
      L[i] += m * gl;
      R[i] += m * gr;
    }
  }
}

function finalizeStereo(L, R, ceiling = 0.80) {
  let pk = 0;
  for (let i = 0; i < L.length; i++) {
    const vl = Number.isFinite(L[i]) ? L[i] : 0;
    const vr = Number.isFinite(R[i]) ? R[i] : 0;
    L[i] = vl; R[i] = vr;
    const m = max(abs(vl), abs(vr));
    if (m > pk) pk = m;
  }
  const gain = pk > 0.01 ? min(2.4, ceiling / pk) : 1;
  for (let i = 0; i < L.length; i++) {
    L[i] *= gain;
    R[i] *= gain;
  }
  return { L, R, sampleRate: KHMER_ANCIENT_RATE, length: L.length, duration: L.length / KHMER_ANCIENT_RATE };
}

function mixAt(dstL, dstR, startSec, monoFn, durSec, gain = 1, pan = 0) {
  const s0 = floor(max(0, startSec) * KHMER_ANCIENT_RATE);
  const len = max(1, floor(durSec * KHMER_ANCIENT_RATE));
  const end = min(dstL.length, s0 + len);
  if (end <= s0) return;
  const gl = gain * min(1, 1 - pan);
  const gr = gain * min(1, 1 + pan);
  for (let j = 0; s0 + j < end; j++) {
    const v = monoFn(j / KHMER_ANCIENT_RATE, j / len);
    if (!Number.isFinite(v)) continue;
    dstL[s0 + j] += v * gl;
    dstR[s0 + j] += v * gr;
  }
}

// ---------- Core Authentic Khmer Instrument Voice Primitives ----------
function roneatNote(f, t, wooden = true, bright = 1) {
  const dec = wooden ? 7.8 : 4.1;
  const p2 = wooden ? 3.92 : 2.76;
  const p3 = wooden ? 7.15 : 5.18;
  return (
    sin(TAU * f * t) * exp(-t * dec) +
    0.34 * bright * sin(TAU * f * p2 * t) * exp(-t * (dec * 2.3)) +
    0.14 * bright * sin(TAU * f * p3 * t) * exp(-t * (dec * 4.2))
  ) * min(1, t * 240);
}

function kongNote(f, t, size = 1) {
  const dec = 2.6 / max(0.55, size);
  // Bronze gong bossed partials: warm fundamental + gentle metallic beating
  return (
    sin(TAU * f * t) * 0.62 * exp(-t * dec * 0.72) +
    sin(TAU * f * 1.006 * t) * 0.18 * exp(-t * dec * 0.8) +
    sin(TAU * f * 2.02 * t) * 0.28 * exp(-t * dec * 1.45) +
    sin(TAU * f * 2.76 * t) * 0.16 * exp(-t * dec * 2.2) +
    sin(TAU * f * 4.07 * t) * 0.09 * exp(-t * dec * 3.6)
  ) * min(1, t * 180);
}

function troNote(f, t, dur, vibHz = 5.4, bright = 1) {
  const env = min(1, t * 13) * max(0, min(1, (dur - t) * 9));
  const slide = 1 - 0.045 * exp(-t * 16);
  const vib = 1 + 0.014 * sin(TAU * vibHz * t);
  const ff = f * slide * vib;
  return (
    sin(TAU * ff * t) * 0.56 +
    sin(TAU * ff * 2 * t) * 0.34 * bright +
    sin(TAU * ff * 3 * t) * 0.18 * bright +
    sin(TAU * ff * 4 * t) * 0.08 * bright
  ) * env;
}

function khloyNote(f, t, dur, breathSample = 0) {
  const env = min(1, t * 11) * max(0, min(1, (dur - t) * 7.5));
  const orn = t < 0.07 ? 1.045 - 0.045 * (t / 0.07) : 1 + 0.009 * sin(TAU * 4.8 * t);
  const ff = f * orn;
  return (
    sin(TAU * ff * t) * 0.68 +
    sin(TAU * ff * 2 * t) * 0.20 +
    sin(TAU * ff * 3 * t) * 0.06 +
    breathSample * 0.14
  ) * env;
}

function sralaiNote(f, t, dur, vibHz = 6.2) {
  const env = min(1, t * 24) * max(0, min(1, (dur - t) * 14));
  const vib = 1 + 0.016 * sin(TAU * vibHz * t) * min(1, t * 5);
  const ff = f * vib;
  // Reedy double-reed nasal harmonics characteristic of Cambodian Sralai oboe
  return (
    sin(TAU * ff * t) * 0.38 +
    sin(TAU * ff * 2 * t) * 0.34 +
    sin(TAU * ff * 3 * t) * 0.28 +
    sin(TAU * ff * 4 * t) * 0.16 +
    sin(TAU * ff * 5 * t) * 0.10
  ) * env * 0.85;
}

function chapeiNote(f, t, bend = 0.04, rSample = 0) {
  const fb = f * (1 + bend * exp(-t * 14) - bend * 0.25 * max(0, sin(TAU * 3.8 * t)) * exp(-t * 2));
  const pick = exp(-t * 75) * (0.28 + 0.18 * rSample);
  return (
    sin(TAU * fb * t) * exp(-t * 3.2) * 0.56 +
    sin(TAU * fb * 2 * t) * exp(-t * 4.6) * 0.36 +
    sin(TAU * fb * 3 * t) * exp(-t * 6.8) * 0.22 +
    sin(TAU * fb * 4 * t) * exp(-t * 9.5) * 0.10 +
    pick
  ) * min(1, t * 320);
}

function takheNote(f, t, slideSemi = 0) {
  const slideMult = pow(2, (slideSemi * exp(-t * 8.5)) / 12);
  const ff = f * slideMult;
  return (
    sin(TAU * ff * t) * exp(-t * 2.8) * 0.52 +
    sin(TAU * ff * 2 * t) * exp(-t * 3.9) * 0.34 +
    sin(TAU * ff * 3 * t) * exp(-t * 5.6) * 0.18 +
    sin(TAU * ff * 5 * t) * exp(-t * 10) * 0.08
  ) * min(1, t * 350);
}

function pinNote(f, t) {
  return (
    sin(TAU * f * t) * exp(-t * 2.2) * 0.62 +
    sin(TAU * f * 2 * t) * exp(-t * 3.8) * 0.28 +
    sin(TAU * f * 3 * t) * exp(-t * 6.2) * 0.12
  ) * min(1, t * 280);
}

function drumHit(t, f0, fDrop, dec, slap = 0.2, nSample = 0) {
  const ph = TAU * (f0 * t + fDrop * (1 - exp(-t * 24)));
  const body = sin(ph) * exp(-t * dec) + 0.24 * sin(ph * 1.56) * exp(-t * (dec * 1.9));
  const rim = nSample * slap * exp(-t * 38);
  return (body + rim) * min(1, t * 380);
}

function chhingHit(t, open = true, nSample = 0) {
  const dec = open ? 4.8 : 28;
  const metal =
    sin(TAU * 3140 * t) * 0.34 +
    sin(TAU * 4670 * t) * 0.26 +
    sin(TAU * 6290 * t) * 0.18 +
    sin(TAU * 7820 * t) * 0.11 +
    nSample * (open ? 0.16 : 0.35) * exp(-t * 46);
  return metal * exp(-t * dec) * min(1, t * 600);
}

function krapHit(t, nSample = 0) {
  return (
    sin(TAU * 1360 * t) * 0.45 +
    sin(TAU * 2410 * t) * 0.34 +
    sin(TAU * 3520 * t) * 0.22 +
    nSample * 0.32 * exp(-t * 85)
  ) * exp(-t * 44) * min(1, t * 700);
}

// ---------- 28 Authentic Traditional Khmer Solo Instrument & Ceremony SFX ----------
export const KHMER_ANCIENT_SFX_LIST = [
  { key: 'roneat_ek_hit',   icon: '🥁', km: 'រនាតឯក (Roneat Ek)' },
  { key: 'roneat_ek_roll',  icon: '🎶', km: 'រនាតឯកក្រឡ (Roneat Roll)' },
  { key: 'roneat_thung',    icon: '🪵', km: 'រនាតធុង (Roneat Thung)' },
  { key: 'roneat_dek',      icon: '🔔', km: 'រនាតដែក (Roneat Dek)' },
  { key: 'kong_vong_thom',  icon: '🟠', km: 'គងវង់ធំ (Kong Vong Thom)' },
  { key: 'kong_vong_toch',  icon: '🟡', km: 'គងវង់តូច (Kong Vong Toch)' },
  { key: 'kong_chai_big',   icon: '🥇', km: 'គងជ័យបុរាណ (Victory Gong)' },
  { key: 'sampho_hit',      icon: '🪘', km: 'សម្ភោរ (Sampho Drum)' },
  { key: 'skor_thom_war',   icon: '🥁', km: 'ស្គរធំអង្គរ (Angkor War Drum)' },
  { key: 'skor_chhaiyam',   icon: '💃', km: 'ស្គរឆៃយ៉ាំ (Chhaiyam Drum)' },
  { key: 'skor_arak',       icon: '🔮', km: 'ស្គរអារក្ស (Arak Spirit Drum)' },
  { key: 'skor_dai',        icon: '🙌', km: 'ស្គរដៃ (Skor Dai)' },
  { key: 'chhing_pair',     icon: '🥢', km: 'ឈឹង (Chhing Cymbals)' },
  { key: 'krap_clack',      icon: '🪵', km: 'ក្រាប (Krap Clappers)' },
  { key: 'chapei_pluck',    icon: '🎸', km: 'ចាប៉ីដងវែង (Chapei Lute)' },
  { key: 'takhe_slide',     icon: '🐊', km: 'តាខេ (Takhe Zither)' },
  { key: 'pin_angkor_arp',  icon: '🪕', km: 'ពិណអង្គរ (Angkor Harp)' },
  { key: 'tro_sau_phrase',  icon: '🎻', km: 'ទ្រសោ (Tro Sau Fiddle)' },
  { key: 'tro_ou_low',      icon: '🎻', km: 'ទ្រអ៊ូ (Tro Ou Low Fiddle)' },
  { key: 'tro_khmer_sad',   icon: '🎻', km: 'ទ្រខ្មែរ (Tro Khmer)' },
  { key: 'khloy_call',      icon: '🪈', km: 'ខ្លុយឫស្សី (Khloy Flute)' },
  { key: 'sralai_fanfare',  icon: '📯', km: 'ស្រឡៃ (Sralai Oboe)' },
  { key: 'royal_conch_horn',icon: '🐚', km: 'ស័ង្ខរាជវាំង (Royal Conch)' },
  { key: 'temple_bell_deep',icon: '🔔', km: 'ជួងវត្តបុរាណ (Temple Bell)' },
  { key: 'temple_gong_3x',  icon: '🛕', km: 'គងវត្ត ៣ ដង (Pagoda Gong)' },
  { key: 'kun_khmer_intro', icon: '🥊', km: 'ភ្លេងគុនខ្មែរ (Kun Khmer Call)' },
  { key: 'apsara_chime',    icon: '👑', km: 'របាំអប្សរា (Apsara Chime)' },
  { key: 'phleng_kar_ding', icon: '💒', km: 'ភ្លេងការបុរាណ (Wedding Ding)' },
];

const SFX_SYNTH = {
  roneat_ek_hit(seed) {
    const r = rng(seed), n = floor(1.6 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const phrase = [74, 76, 78, 81, 78, 81, 86];
    phrase.forEach((m, idx) => {
      const f = midiHz(m);
      mixAt(L, R, 0.03 + idx * 0.14 + r() * 0.01, t => roneatNote(f, t, true, 1.15), 0.72, 0.72, -0.35 + idx * 0.1);
    });
    applySpace(L, R, [[0.14, 0.24, 0.45], [0.29, 0.14, -0.35]]);
    return finalizeStereo(L, R, 0.80);
  },
  roneat_ek_roll(seed) {
    const r = rng(seed), n = floor(2.0 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const notes = [74, 78, 81, 86];
    for (let i = 0; i < 20; i++) {
      const m = notes[floor(i / 5)] + (i % 2 === 0 ? 0 : 12);
      const f = midiHz(m);
      mixAt(L, R, 0.03 + i * 0.055 + r() * 0.005, t => roneatNote(f, t, true, 1.1), 0.55, 0.56, (i % 2 ? 0.35 : -0.35));
    }
    mixAt(L, R, 1.18, t => roneatNote(midiHz(86), t, true, 1.25), 0.8, 0.8, 0);
    applySpace(L, R, [[0.16, 0.26, -0.4], [0.33, 0.16, 0.4]]);
    return finalizeStereo(L, R, 0.80);
  },
  roneat_thung(seed) {
    const r = rng(seed), n = floor(2.0 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    [50, 52, 55, 57, 50].forEach((m, i) => {
      const f = midiHz(m);
      mixAt(L, R, 0.04 + i * 0.26 + r() * 0.01, t => roneatNote(f, t, true, 0.65) * (1 + 0.18 * sin(TAU * 4 * t)), 1.0, 0.78, -0.25 + i * 0.1);
    });
    applySpace(L, R, [[0.18, 0.26, 0.4], [0.38, 0.15, -0.4]]);
    return finalizeStereo(L, R, 0.80);
  },
  roneat_dek(seed) {
    const r = rng(seed), n = floor(2.2 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    [74, 76, 81, 86, 88].forEach((m, i) => {
      const f = midiHz(m);
      mixAt(L, R, 0.04 + i * 0.20 + r() * 0.008, t => roneatNote(f, t, false, 1.25), 1.2, 0.68, -0.4 + i * 0.2);
    });
    applySpace(L, R, [[0.19, 0.30, 0.5], [0.41, 0.18, -0.45]]);
    return finalizeStereo(L, R, 0.80);
  },
  kong_vong_thom(seed) {
    const r = rng(seed), n = floor(2.6 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    [62, 64, 67, 69, 74, 69].forEach((m, i) => {
      const f = midiHz(m);
      mixAt(L, R, 0.04 + i * 0.22 + r() * 0.01, t => kongNote(f, t, 1.15), 1.35, 0.66, -0.45 + i * 0.18);
    });
    applySpace(L, R, [[0.22, 0.28, -0.45], [0.47, 0.18, 0.45]]);
    return finalizeStereo(L, R, 0.80);
  },
  kong_vong_toch(seed) {
    const r = rng(seed), n = floor(2.3 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    [74, 76, 79, 81, 86, 81, 79].forEach((m, i) => {
      const f = midiHz(m);
      mixAt(L, R, 0.03 + i * 0.16 + r() * 0.008, t => kongNote(f, t, 0.72), 1.1, 0.65, 0.4 - i * 0.12);
    });
    applySpace(L, R, [[0.20, 0.26, 0.45], [0.42, 0.15, -0.45]]);
    return finalizeStereo(L, R, 0.80);
  },
  kong_chai_big(seed) {
    const r = rng(seed), n = floor(4.2 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const f = 92 + r() * 8;
    mixAt(L, R, 0.04, t => (
      kongNote(f, t, 2.3) * 0.85 +
      sin(TAU * f * 0.5 * t) * exp(-t * 0.9) * 0.48 +
      sin(TAU * f * 1.48 * t) * exp(-t * 1.8) * 0.28 +
      (r() * 2 - 1) * 0.24 * exp(-t * 18)
    ), 4.0, 0.95, 0);
    applySpace(L, R, [[0.28, 0.34, -0.5], [0.58, 0.24, 0.5], [0.95, 0.15, -0.35]]);
    return finalizeStereo(L, R, 0.84);
  },
  sampho_hit(seed) {
    const r = rng(seed), n = floor(1.6 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const seq = [[0.03, 138, 12, 8.5, 0.28], [0.24, 196, 8, 13, 0.35], [0.40, 140, 12, 8.0, 0.24], [0.68, 210, 9, 14, 0.38], [0.84, 132, 14, 7.5, 0.26]];
    for (const [at, f0, fd, dec, slap] of seq) {
      mixAt(L, R, at, t => drumHit(t, f0, fd, dec, slap, r() * 2 - 1), 0.55, 0.82, f0 > 170 ? 0.28 : -0.28);
    }
    applySpace(L, R, [[0.14, 0.22, 0.4], [0.30, 0.12, -0.4]]);
    return finalizeStereo(L, R, 0.82);
  },
  skor_thom_war(seed) {
    const r = rng(seed), n = floor(2.4 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const hits = [[0.04, 62, 14, 4.0, -0.25], [0.42, 66, 15, 4.5, 0.25], [0.64, 58, 16, 3.6, 0], [1.08, 62, 15, 4.2, -0.2], [1.28, 68, 13, 4.8, 0.2], [1.48, 56, 18, 3.2, 0]];
    for (const [at, f0, fd, dec, pan] of hits) {
      mixAt(L, R, at, t => drumHit(t, f0, fd, dec, 0.26, r() * 2 - 1), 0.95, 0.92, pan);
    }
    applySpace(L, R, [[0.22, 0.30, -0.45], [0.49, 0.18, 0.45]]);
    return finalizeStereo(L, R, 0.85);
  },
  skor_chhaiyam(seed) {
    const r = rng(seed), n = floor(2.1 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    // Iconic upbeat Chhaiyam goblet-drum festival call: "ទុំ-ពាក់ ទុំ-ពាក់ ទុំៗ-ពាក់!"
    const pat = [[0.02, 108, 0.9], [0.22, 224, 0.72], [0.38, 112, 0.85], [0.58, 228, 0.72], [0.78, 108, 0.92], [0.92, 116, 0.85], [1.06, 232, 0.78], [1.30, 108, 0.95], [1.46, 224, 0.80]];
    for (const [at, f0, g] of pat) {
      const dec = f0 > 180 ? 15 : 8.5;
      mixAt(L, R, at, t => drumHit(t, f0, 12, dec, 0.36, r() * 2 - 1), 0.45, g, f0 > 180 ? 0.26 : -0.2);
    }
    mixAt(L, R, 0.02, t => chhingHit(t, true, r() * 2 - 1), 0.35, 0.26, 0.38);
    mixAt(L, R, 0.78, t => chhingHit(t, false, r() * 2 - 1), 0.2, 0.28, 0.38);
    mixAt(L, R, 1.30, t => chhingHit(t, true, r() * 2 - 1), 0.4, 0.30, 0.38);
    applySpace(L, R, [[0.15, 0.20, 0.35]]);
    return finalizeStereo(L, R, 0.82);
  },
  skor_arak(seed) {
    const r = rng(seed), n = floor(2.4 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const pat = [0.04, 0.34, 0.56, 0.92, 1.18, 1.48, 1.72];
    pat.forEach((at, i) => {
      const deep = i % 3 !== 2;
      mixAt(L, R, at, t => drumHit(t, deep ? 88 : 162, 10, deep ? 6.2 : 12, 0.22, r() * 2 - 1), 0.65, deep ? 0.88 : 0.65, deep ? -0.22 : 0.28);
    });
    applySpace(L, R, [[0.24, 0.32, -0.45], [0.51, 0.20, 0.45]]);
    return finalizeStereo(L, R, 0.80);
  },
  skor_dai(seed) {
    const r = rng(seed), n = floor(1.6 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    [[0.02, 146, 0.8], [0.22, 232, 0.65], [0.42, 146, 0.78], [0.62, 240, 0.62], [0.78, 148, 0.82], [0.98, 228, 0.68], [1.14, 152, 0.85]].forEach(([at, f, g]) => {
      mixAt(L, R, at, t => drumHit(t, f, 9, f > 200 ? 18 : 10, 0.34, r() * 2 - 1), 0.35, g, f > 200 ? 0.25 : -0.22);
    });
    applySpace(L, R, [[0.12, 0.18, 0.3]]);
    return finalizeStereo(L, R, 0.78);
  },
  chhing_pair(seed) {
    const r = rng(seed), n = floor(1.7 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    mixAt(L, R, 0.04, t => chhingHit(t, true, r() * 2 - 1), 0.8, 0.72, -0.15);
    mixAt(L, R, 0.56, t => chhingHit(t, false, r() * 2 - 1), 0.25, 0.80, 0.15);
    mixAt(L, R, 0.96, t => chhingHit(t, true, r() * 2 - 1), 0.7, 0.68, -0.1);
    applySpace(L, R, [[0.16, 0.24, 0.45]]);
    return finalizeStereo(L, R, 0.74);
  },
  krap_clack(seed) {
    const r = rng(seed), n = floor(1.2 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    [0.04, 0.26, 0.48, 0.64, 0.82].forEach((at, i) => {
      mixAt(L, R, at, t => krapHit(t, r() * 2 - 1), 0.18, 0.82 - i * 0.04, i % 2 ? 0.2 : -0.2);
    });
    applySpace(L, R, [[0.11, 0.20, 0.35]]);
    return finalizeStereo(L, R, 0.76);
  },
  chapei_pluck(seed) {
    const r = rng(seed), n = floor(2.4 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const phrase = [[0.03, 55, 0.05], [0.34, 57, 0.03], [0.58, 60, 0.06], [0.88, 62, 0.04], [1.18, 60, 0.02], [1.46, 55, 0.05]];
    phrase.forEach(([at, m, bend], i) => {
      mixAt(L, R, at, t => chapeiNote(midiHz(m), t, bend, r() * 2 - 1), 0.95, 0.78, -0.2 + i * 0.07);
    });
    applySpace(L, R, [[0.18, 0.26, 0.4], [0.38, 0.14, -0.4]]);
    return finalizeStereo(L, R, 0.80);
  },
  takhe_slide(seed) {
    const r = rng(seed), n = floor(2.4 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const phrase = [[0.04, 57, -2], [0.36, 62, 2], [0.68, 64, -1], [0.98, 67, 2], [1.34, 62, 0]];
    phrase.forEach(([at, m, sl], i) => {
      mixAt(L, R, at, t => takheNote(midiHz(m), t, sl), 1.05, 0.75, -0.25 + i * 0.12);
    });
    applySpace(L, R, [[0.20, 0.25, -0.4], [0.42, 0.15, 0.4]]);
    return finalizeStereo(L, R, 0.80);
  },
  pin_angkor_arp(seed) {
    const r = rng(seed), n = floor(2.9 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    [62, 64, 67, 69, 74, 76, 79, 81].forEach((m, i) => {
      mixAt(L, R, 0.04 + i * 0.16 + r() * 0.008, t => pinNote(midiHz(m), t), 1.65, 0.65, -0.48 + i * 0.14);
    });
    applySpace(L, R, [[0.26, 0.32, 0.5], [0.56, 0.20, -0.45]]);
    return finalizeStereo(L, R, 0.78);
  },
  tro_sau_phrase(seed) {
    const n = floor(2.5 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const seq = [[0.04, 69, 0.46], [0.50, 71, 0.38], [0.88, 74, 0.52], [1.40, 76, 0.42], [1.82, 74, 0.58]];
    for (const [at, m, d] of seq) mixAt(L, R, at, t => troNote(midiHz(m), t, d, 5.8, 1.15), d, 0.72, -0.15);
    applySpace(L, R, [[0.20, 0.26, 0.45], [0.44, 0.16, -0.45]]);
    return finalizeStereo(L, R, 0.78);
  },
  tro_ou_low(seed) {
    const n = floor(2.6 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const seq = [[0.05, 57, 0.58], [0.62, 60, 0.48], [1.10, 62, 0.55], [1.65, 57, 0.80]];
    for (const [at, m, d] of seq) mixAt(L, R, at, t => troNote(midiHz(m), t, d, 4.6, 0.65), d, 0.78, 0.15);
    applySpace(L, R, [[0.22, 0.28, -0.45], [0.48, 0.16, 0.45]]);
    return finalizeStereo(L, R, 0.78);
  },
  tro_khmer_sad(seed) {
    const n = floor(3.0 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const seq = [[0.05, 62, 0.65], [0.70, 65, 0.52], [1.22, 64, 0.58], [1.80, 62, 0.45], [2.25, 57, 0.70]];
    for (const [at, m, d] of seq) mixAt(L, R, at, t => troNote(midiHz(m), t, d, 5.2, 0.85), d, 0.75, 0);
    applySpace(L, R, [[0.28, 0.34, 0.5], [0.60, 0.20, -0.5]]);
    return finalizeStereo(L, R, 0.78);
  },
  khloy_call(seed) {
    const r = rng(seed), n = floor(2.7 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    let bp = 0;
    const seq = [[0.04, 74, 0.52], [0.56, 76, 0.40], [0.96, 79, 0.62], [1.58, 76, 0.36], [1.94, 74, 0.65]];
    for (const [at, m, d] of seq) {
      mixAt(L, R, at, t => { bp += ((r() * 2 - 1) - bp) * 0.16; return khloyNote(midiHz(m), t, d, bp); }, d, 0.78, -0.18);
    }
    applySpace(L, R, [[0.26, 0.32, 0.5], [0.56, 0.20, -0.45]]);
    return finalizeStereo(L, R, 0.76);
  },
  sralai_fanfare(seed) {
    const n = floor(2.4 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const seq = [[0.04, 67, 0.34], [0.38, 69, 0.24], [0.62, 74, 0.56], [1.18, 72, 0.28], [1.46, 74, 0.68]];
    for (const [at, m, d] of seq) mixAt(L, R, at, t => sralaiNote(midiHz(m), t, d, 6.4), d, 0.68, 0.15);
    applySpace(L, R, [[0.20, 0.26, -0.45], [0.44, 0.16, 0.45]]);
    return finalizeStereo(L, R, 0.76);
  },
  royal_conch_horn(seed) {
    const r = rng(seed), n = floor(3.4 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    let lp = 0;
    mixAt(L, R, 0.06, t => {
      const u = t / 3.1;
      const f = 196 + 34 * sin(min(1, u * 3.5) * PI * 0.5) + 4 * sin(TAU * 4.5 * t);
      const env = min(1, t * 2.8) * (u > 0.76 ? max(0, (1 - u) / 0.24) : 1);
      lp += ((r() * 2 - 1) - lp) * 0.05;
      return (sin(TAU * f * t) * 0.48 + sin(TAU * f * 2 * t) * 0.32 + sin(TAU * f * 3 * t) * 0.18 + sin(TAU * f * 4 * t) * 0.09 + lp * 0.22) * env;
    }, 3.1, 0.76, 0);
    applySpace(L, R, [[0.30, 0.36, -0.5], [0.66, 0.24, 0.5], [1.05, 0.14, -0.3]]);
    return finalizeStereo(L, R, 0.78);
  },
  temple_bell_deep(seed) {
    const r = rng(seed), n = floor(4.2 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const f = 174 + r() * 6;
    mixAt(L, R, 0.04, t => (
      sin(TAU * f * t) * 0.58 * exp(-t * 0.72) +
      sin(TAU * f * 1.004 * t) * 0.22 * exp(-t * 0.78) +
      sin(TAU * f * 2.01 * t) * 0.32 * exp(-t * 1.15) +
      sin(TAU * f * 2.74 * t) * 0.16 * exp(-t * 1.9) +
      sin(TAU * f * 4.02 * t) * 0.10 * exp(-t * 2.8)
    ) * min(1, t * 240), 4.0, 0.85, 0);
    applySpace(L, R, [[0.32, 0.34, 0.45], [0.68, 0.22, -0.45]]);
    return finalizeStereo(L, R, 0.80);
  },
  temple_gong_3x(seed) {
    const r = rng(seed), n = floor(4.2 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    const f = 112 + r() * 4;
    [0.05, 1.18, 2.30].forEach((at, i) => {
      mixAt(L, R, at, t => kongNote(f, t, 2.0) * (1 + 0.06 * i), 1.9, 0.78 + i * 0.06, -0.2 + i * 0.2);
    });
    applySpace(L, R, [[0.28, 0.32, -0.45], [0.62, 0.20, 0.45]]);
    return finalizeStereo(L, R, 0.82);
  },
  kun_khmer_intro(seed) {
    const r = rng(seed), n = floor(2.8 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    // Authentic ring intro: Sralai rising call + Sampho groove + Chhing + dramatic Kong!
    [[0.04, 67, 0.46], [0.50, 70, 0.44], [0.94, 74, 0.56], [1.50, 77, 0.44], [1.94, 74, 0.72]].forEach(([at, m, d]) => {
      mixAt(L, R, at, t => sralaiNote(midiHz(m), t, d, 6.8), d, 0.62, -0.15);
    });
    [0.04, 0.42, 0.80, 1.18, 1.56, 1.94, 2.18].forEach((at, i) => {
      mixAt(L, R, at, t => drumHit(t, i % 2 ? 200 : 124, 11, i % 2 ? 12 : 7.5, 0.34, r() * 2 - 1), 0.45, 0.74, 0.22);
      mixAt(L, R, at, t => chhingHit(t, i % 2 === 0, r() * 2 - 1), 0.32, 0.24, 0.4);
    });
    mixAt(L, R, 1.94, t => kongNote(98, t, 1.8), 0.9, 0.52, 0);
    applySpace(L, R, [[0.18, 0.26, 0.45]]);
    return finalizeStereo(L, R, 0.82);
  },
  apsara_chime(seed) {
    const r = rng(seed), n = floor(2.8 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    [74, 78, 81, 86, 81, 78].forEach((m, i) => {
      mixAt(L, R, 0.04 + i * 0.22, t => pinNote(midiHz(m), t) * 0.7 + kongNote(midiHz(m), t, 0.6) * 0.45, 1.5, 0.62, -0.4 + i * 0.16);
    });
    mixAt(L, R, 0.04, t => chhingHit(t, true, r() * 2 - 1), 0.9, 0.24, 0.3);
    applySpace(L, R, [[0.25, 0.34, -0.45], [0.54, 0.22, 0.45]]);
    return finalizeStereo(L, R, 0.76);
  },
  phleng_kar_ding(seed) {
    const r = rng(seed), n = floor(2.5 * KHMER_ANCIENT_RATE);
    const L = new Float32Array(n), R = new Float32Array(n);
    // Warm traditional wedding Tro + Krap + Chhing joyful cadence
    [[0.04, 62, 0.48], [0.52, 67, 0.42], [0.94, 69, 0.44], [1.38, 74, 0.82]].forEach(([at, m, d]) => {
      mixAt(L, R, at, t => troNote(midiHz(m), t, d, 5.2, 0.95), d, 0.62, -0.2);
    });
    [0.04, 0.48, 0.94, 1.38].forEach((at, i) => {
      mixAt(L, R, at, t => krapHit(t, r() * 2 - 1), 0.18, 0.42, 0.28);
      mixAt(L, R, at, t => chhingHit(t, i % 2 === 0, r() * 2 - 1), 0.42, 0.26, 0.4);
    });
    mixAt(L, R, 1.38, t => pinNote(midiHz(74), t), 1.0, 0.48, -0.15);
    applySpace(L, R, [[0.18, 0.28, 0.45]]);
    return finalizeStereo(L, R, 0.78);
  },
};

const sfxCache = new Map();
export function synthKhmerAncientStereo(key, seed = 101) {
  const fn = SFX_SYNTH[key];
  if (!fn) return null;
  const ck = `${key}:${seed % 4}`;
  if (sfxCache.has(ck)) return sfxCache.get(ck);
  const res = fn(seed);
  if (sfxCache.size > 36) sfxCache.delete(sfxCache.keys().next().value);
  sfxCache.set(ck, res);
  return res;
}

export function synthKhmerAncientMono(key, seed = 101) {
  const st = synthKhmerAncientStereo(key, seed);
  if (!st) return null;
  const out = new Float32Array(st.length);
  for (let i = 0; i < st.length; i++) out[i] = (st.L[i] + st.R[i]) * 0.5;
  return out;
}

export function overlayKhmerAncientStereo(dstL, dstR, key, startSec, gain = 0.45, seed = 101) {
  const st = synthKhmerAncientStereo(key, seed);
  if (!st) return;
  const s0 = floor(max(0, startSec) * KHMER_ANCIENT_RATE);
  const end = min(st.length, dstL.length - s0);
  if (end <= 0) return;
  for (let i = 0; i < end; i++) {
    dstL[s0 + i] += st.L[i] * gain;
    dstR[s0 + i] += st.R[i] * gain;
  }
}

// ---------- 12 Traditional Khmer Categories × 20 Tracks = 240 Curated Sound Entries ----------
export const KHMER_ANCIENT_CATEGORIES = [
  { key: 'pinpeat',         kind: 'music',    icon: '🥁', km: 'ពិណពាទ្យ',            en: 'Pinpeat Court Ensemble' },
  { key: 'mohaori',         kind: 'music',    icon: '🎻', km: 'មហោរី',              en: 'Mohaori Chamber Music' },
  { key: 'phleng_kar',      kind: 'music',    icon: '💒', km: 'ភ្លេងការបុរាណ',       en: 'Traditional Wedding' },
  { key: 'chhaiyam',        kind: 'music',    icon: '💃', km: 'ឆៃយ៉ាំ & រាំវង់',     en: 'Chhaiyam & Romvong' },
  { key: 'angkor_royal',    kind: 'music',    icon: '👑', km: 'រាជវាំងអង្គរ & អប្សរា', en: 'Angkor Royal & Apsara' },
  { key: 'battle_ancient',  kind: 'music',    icon: '⚔️', km: 'ចម្បាំងបុរាណខ្មែរ',   en: 'Ancient Khmer War' },
  { key: 'arak_mystic',     kind: 'music',    icon: '🔮', km: 'ភ្លេងអារក្ស & ព្រេង',  en: 'Arak Spirit & Folklore' },
  { key: 'kun_khmer',       kind: 'music',    icon: '🥊', km: 'គុនខ្មែរ & បុកកតោ',    en: 'Kun Khmer & Bokator' },
  { key: 'chapei_solo',     kind: 'music',    icon: '🎸', km: 'ចាប៉ី & ឧបករណ៍ទោល',   en: 'Chapei & Solo Masters' },
  { key: 'temple_sacred',   kind: 'ambience', icon: '🛕', km: 'វត្តអារាម & ព្រះសង្ឃ', en: 'Sacred Pagoda & Chant' },
  { key: 'angkor_amb',      kind: 'ambience', icon: '🏛️', km: 'ប្រាសាទ & ព្រៃអង្គរ',  en: 'Angkor Ruins Ambience' },
  { key: 'village_ancient', kind: 'ambience', icon: '🏡', km: 'ភូមិខ្មែរ & រាត្រីបុរាណ', en: 'Ancient Village Dusk' },
];

export const KHMER_ANCIENT_CAT_MAP = Object.fromEntries(KHMER_ANCIENT_CATEGORIES.map(c => [c.key, c]));

const CAT_DEFS = {
  pinpeat: {
    kind: 'music', scale: 'khmer_pent', roots: [50, 52, 55, 57, 60], bpms: [86, 94, 102, 112],
    lead: 'roneat', lead2: 'kong', perc: 'sampho',
    moods: ['calm', 'happy', 'epic'],
    places: ['palace', 'palace_hall', 'temple', 'pagoda', 'ruins', 'arena', 'festival'],
    times: ['day', 'morning', 'dawn'], weathers: ['clear'],
    keywords: ['ពិណពាទ្យ', 'រនាត', 'គងវង់', 'សម្ភោរ', 'ស្រឡៃ', 'ប្រាសាទ', 'អង្គរ', 'រាជវាំង', 'របាំ', 'pinpeat', 'roneat', 'kong', 'royal', 'angkor', 'temple'],
    themesKm: ['សាធុការពិណពាទ្យ', 'រនាតឯកនាំមុខ', 'គងវង់ធំប្រគំ', 'ស្រឡៃបើកឆាក', 'សម្ភោរហៅទ័ព', 'រនាតដែកខ្ទរ', 'គងជ័យអធិកអធម', 'របាំទេពអប្សរ', 'ក្បាច់ពិណពាទ្យបុរាណ', 'ចុងបញ្ចប់ព្រះរាជពិធី'],
    themesEn: ['Sathukar Pinpeat', 'Roneat Ek Lead', 'Kong Vong Ensemble', 'Sralai Opening', 'Sampho Procession', 'Iron Roneat Dek', 'Grand Victory Gong', 'Celestial Dance', 'Classical Pinpeat', 'Royal Finale'],
  },
  mohaori: {
    kind: 'music', scale: 'khmer_pent', roots: [57, 60, 62, 64, 67], bpms: [78, 86, 94, 104],
    lead: 'tro', lead2: 'khloy', perc: 'skor_dai',
    moods: ['calm', 'happy', 'sad'],
    places: ['village', 'home', 'garden', 'river', 'lake', 'palace', 'yard'],
    times: ['morning', 'day', 'dusk'], weathers: ['clear'],
    keywords: ['មហោរី', 'ទ្រសោ', 'ខ្លុយ', 'តាខេ', 'ស្រទន់', 'ផ្កា', 'ទន្លេ', 'mohaori', 'flute', 'khloy', 'tro', 'gentle', 'garden'],
    themesKm: ['មហោរីព្រឹកស្រស់', 'ខ្លុយឫស្សីមាត់ទន្លេ', 'ទ្រសោស្នេហ៍បុរាណ', 'ផ្កាចំប៉ីរាត្រី', 'តាខេបណ្ដែតចិត្ត', 'រាត្រីខែភ្លឺ', 'សុបិនអង្គរ', 'រំដួលក្រអូប', 'ខ្យល់បក់វាលស្រែ', 'សំនៀងមហោរីសុខ'],
    themesEn: ['Morning Mohaori', 'River Bamboo Khloy', 'Sweet Tro Sau', 'Champa Blossom Night', 'Floating Takhe', 'Moonlit Chamber', 'Dream of Angkor', 'Romduol Breeze', 'Paddy Field Wind', 'Peaceful Mohaori'],
  },
  phleng_kar: {
    kind: 'music', scale: 'khmer_phleng_kar', roots: [55, 57, 60, 62, 64], bpms: [84, 92, 98, 106],
    lead: 'tro', lead2: 'pin', perc: 'krap',
    moods: ['happy', 'calm'],
    places: ['khmer_wedding', 'festival', 'village', 'home', 'yard'],
    times: ['morning', 'day'], weathers: ['clear'],
    keywords: ['ភ្លេងការ', 'រោងការ', 'មង្គលការ', 'កូនកំលោះ', 'កូនក្រមុំ', 'ហែកូនកំលោះ', 'កាត់សក់', 'បង្វិលពពិល', 'ផ្ទឹម', 'wedding', 'bride', 'groom', 'phleng kar', 'ceremony'],
    themesKm: ['ហែកូនកំលោះ', 'កាត់សក់បង្កក់សិរី', 'បង្វិលពពិលជ័យ', 'សំពះផ្ទឹមមង្គល', 'បាយខុនចងដៃ', 'ហ្លួងព្រះនាង', 'ផ្កាស្លាមង្គល', 'ជ័យជម្នះគូស្វាមី', 'ចងចាំស្នេហា', 'បទបើកវាំងនន'],
    themesEn: ['Groom Procession', 'Hair-Cutting Blessing', 'Popil Candle Circle', 'Silk Knot Tying', 'Bay Khon Blessing', 'Royal Bride', 'Areca Blossom', 'Couple Victory', 'Love Promise', 'Curtain Opening'],
  },
  chhaiyam: {
    kind: 'music', scale: 'khmer_fest', roots: [57, 60, 62, 65, 67], bpms: [112, 120, 128, 136],
    lead: 'roneat', lead2: 'sralai', perc: 'chhaiyam',
    moods: ['happy', 'funny'],
    places: ['festival', 'village', 'temple', 'pagoda', 'market', 'koh_pich', 'school'],
    times: ['day', 'morning', 'dusk'], weathers: ['clear'],
    keywords: ['ឆៃយ៉ាំ', 'រាំវង់', 'រាំក្បាច់', 'សារ៉ាវ៉ាន់', 'ចូលឆ្នាំ', 'ភ្ជុំបិណ្ឌ', 'អុំទូក', 'បុណ្យ', 'chhaiyam', 'romvong', 'new year', 'festival', 'dance', 'parade'],
    themesKm: ['ឆៃយ៉ាំចូលឆ្នាំថ្មី', 'រាំវង់ភូមិស្រុក', 'ក្បាច់ខ្មែររីករាយ', 'សារ៉ាវ៉ាន់សប្បាយ', 'ដង្ហែក្បួនវត្ត', 'បុណ្យអុំទូកជ័យ', 'ទះដៃលោតកំប្លែង', 'ស្គរឆៃយ៉ាំជជែក', 'បទកន្ទ្រឹមជនបទ', 'សំណើចរាំជុំវិញ'],
    themesEn: ['New Year Chhaiyam', 'Village Romvong', 'Joyful Roam Kbach', 'Upbeat Saravan', 'Pagoda Parade', 'Water Festival Cheer', 'Playful Handclap', 'Call-Response Chhaiyam', 'Rural Kantrum', 'Circle Dance Joy'],
  },
  angkor_royal: {
    kind: 'music', scale: 'khmer_royal', roots: [50, 52, 55, 57, 60], bpms: [72, 80, 88, 96],
    lead: 'pin', lead2: 'kong', perc: 'apsara',
    moods: ['calm', 'epic'],
    places: ['palace', 'palace_hall', 'ruins', 'citadel', 'temple'],
    times: ['dawn', 'morning', 'dusk'], weathers: ['clear', 'fog'],
    keywords: ['រាជវាំង', 'ព្រះបាទ', 'អប្សរា', 'អង្គរវត្ត', 'បាយ័ន', 'ពិណ', 'ស័ង្ខ', 'រាជធានី', 'ក្សត្រ', 'palace', 'king', 'queen', 'apsara', 'angkor', 'bayon', 'royal', 'throne'],
    themesKm: ['របាំអប្សរាអង្គរ', 'ពិណមាសព្រះរាជា', 'ព្រះបាទជ័យវរ្ម័ន', 'ទង់ជ័យប្រាសាទបាយ័ន', 'ព្រះអាទិត្យរះអង្គរ', 'ស័ង្ខបើកទ្វារវាំង', 'ក្បួនទ័ពព្រះមហាក្សត្រ', 'ទេពធីតាធ្លាក់ពីមេឃ', 'ចម្លាក់ថ្មរស់រវើក', 'សិរីមង្គលមហានគរ'],
    themesEn: ['Angkor Apsara Dance', 'Golden Royal Harp', 'Jayavarman March', 'Bayon Banner', 'Angkor Sunrise Court', 'Conch Palace Gate', 'Royal Procession', 'Celestial Maiden', 'Living Stone Carving', 'Glory of Maha Nokor'],
  },
  battle_ancient: {
    kind: 'music', scale: 'khmer_war', roots: [43, 45, 48, 50, 52], bpms: [104, 114, 124, 134],
    lead: 'sralai', lead2: 'kong', perc: 'war',
    moods: ['epic', 'tense'],
    places: ['battlefield', 'fortress', 'citadel', 'volcano', 'mountain'],
    times: ['dusk', 'night', 'dawn', 'day'], weathers: ['wind', 'storm', 'clear'],
    keywords: ['ចម្បាំង', 'កងទ័ព', 'ដំរីសឹក', 'សេះ', 'ដាវ', 'លំពែង', 'ស្គរធំ', 'សត្រូវ', 'ការពារ', 'ជ័យជម្នះ', 'battle', 'war', 'army', 'elephant', 'cavalry', 'sword', 'warrior', 'angkor war'],
    themesKm: ['ស្គរធំប្រកាសសង្គ្រាម', 'ដំរីសឹកបុកបំបែក', 'ទ័ពសេះជួរមុខ', 'ស្រឡៃជម្រុញចិត្ត', 'ការពារកំពែងអង្គរ', 'ដាវគុណខ្មែរប្រហារ', 'ព្រួញភ្លើងរាត្រី', 'ស្បថចិត្តវីរជន', 'ដង្ហែទ័ពវិលជ័យ', 'គងជ័យបំបែកមេឃ'],
    themesEn: ['War Drum Call', 'War Elephant Charge', 'Cavalry Vanguard', 'Battle Sralai Charge', 'Angkor Wall Defense', 'Ancient Blade Strike', 'Night Fire Arrows', 'Hero Oath March', 'Victorious Return', 'Sky-Breaking Gong'],
  },
  arak_mystic: {
    kind: 'music', scale: 'khmer_sad_arak', roots: [48, 50, 52, 55, 57], bpms: [68, 76, 86, 96],
    lead: 'tro', lead2: 'khloy', perc: 'arak',
    moods: ['tense', 'sad', 'calm'],
    places: ['banyan', 'haunted', 'cemetery', 'bananatree', 'cave', 'forest', 'ruins'],
    times: ['night', 'dusk'], weathers: ['fog', 'wind'],
    keywords: ['អារក្ស', 'បញ្ចូលរូប', 'បារមី', 'អ្នកតា', 'ព្រេងនិទាន', 'អាថ៌កំបាំង', 'ព្រៃ', 'ខ្មោច', 'ស្គរអារក្ស', 'arak', 'spirit', 'mystic', 'folklore', 'ritual', 'legend', 'shaman'],
    themesKm: ['ស្គរអារក្សហៅបារមី', 'ទ្រខ្មែរយប់អាថ៌កំបាំង', 'អ្នកតាដើមពោធិ៍', 'ស្នូរខ្លុយព្រៃជ្រៅ', 'អញ្ជើញវិញ្ញាណបុព្វបុរស', 'ភ្លើងទៀនបន់ស្រន់', 'ចំណងមន្តអាគម', 'រឿងព្រេងនគរភ្នំ', 'រាត្រីអន្ទាក់ស្បៃ', 'ទ្រអ៊ូដំណើរយប់'],
    themesEn: ['Arak Spirit Call', 'Mystic Night Tro', 'Banyan Guardian', 'Deep Jungle Khloy', 'Ancestor Invocation', 'Candlelight Vow', 'Ancient Spell Pulse', 'Funan Legend', 'Veiled Midnight', 'Tro Ou Night Walk'],
  },
  kun_khmer: {
    kind: 'music', scale: 'khmer_war', roots: [48, 50, 53, 55, 58], bpms: [98, 108, 118, 128],
    lead: 'sralai', lead2: 'roneat', perc: 'sampho',
    moods: ['epic', 'tense'],
    places: ['arena', 'battlefield', 'village', 'festival'],
    times: ['day', 'night', 'dusk'], weathers: ['clear'],
    keywords: ['គុនខ្មែរ', 'បុកកតោ', 'ប្រដាល់', 'គោម', 'សង្វៀន', 'កែង', 'ជង្គង់', 'ទាត់', 'ថ្វាយបង្គំគ្រូ', 'kun khmer', 'bokator', 'boxing', 'muay', 'fight', 'ring', 'martial'],
    themesKm: ['ថ្វាយបង្គំគ្រូគុនខ្មែរ', 'ស្រឡៃសង្វៀនទឹក១', 'ទឹក២ កម្លាំងពុះកញ្ជ្រោល', 'ក្បាច់បុកកតោតោ', 'ស្នៀតកែងជង្គង់រន្ទះ', 'សម្ភោររញ្ជួយសង្វៀន', 'ទឹកចុងក្រោយកាចសាហាវ', 'ម្ចាស់ខ្សែក្រវាត់ជ័យ', 'កូនខ្មែរមិនថយក្រោយ', 'អបអរជើងឯក'],
    themesEn: ['Kun Khmer Wai Kru', 'Ring Round 1 Sralai', 'Round 2 Rising Fire', 'Bokator Lion Stance', 'Elbow-Knee Thunder', 'Sampho Ring Shake', 'Final Round Fury', 'Champion Belt March', 'Fearless Khmer Soul', 'Champion Celebration'],
  },
  chapei_solo: {
    kind: 'music', scale: 'khmer_pent', roots: [50, 52, 55, 57, 60], bpms: [68, 76, 84, 92],
    lead: 'chapei', lead2: 'takhe', perc: 'krap',
    moods: ['calm', 'funny', 'sad'],
    places: ['village', 'home', 'yard', 'temple', 'pagoda', 'cafe', 'market'],
    times: ['dusk', 'morning', 'night', 'day'], weathers: ['clear'],
    keywords: ['ចាប៉ី', 'តាខេ', 'ពិណ', 'ទ្រអ៊ូ', 'ទ្រសោ', 'ខ្លុយ', 'និទាន', 'កំណាព្យ', 'ដូនតា', 'chapei', 'takhe', 'solo', 'lute', 'zither', 'storyteller', 'elder'],
    themesKm: ['ចាប៉ីដងវែងនិទានរឿង', 'តាខេកណ្តាលភូមិ', 'ទ្រអ៊ូសូរទឹកហូរ', 'ខ្លុយលួងចិត្តរាត្រី', 'ពិណអង្គរប៉ាហ៊ី', 'ចម្រៀងចាស់បុរាណ', 'ចាប៉ីកំប្លែងភូមិ', 'ចាប៉ីអប់រំកូនចៅ', 'តាខេបុណ្យភ្ជុំ', 'ទ្រខ្មែរទឹកភ្នែក'],
    themesEn: ['Storyteller Chapei', 'Village Takhe', 'Flowing Tro Ou', 'Night Soothing Khloy', 'Angkor Pin Solo', 'Ancestral Ballad', 'Witty Chapei Joke', 'Moral Chapei Verse', 'Pchum Ben Takhe', 'Weeping Tro Khmer'],
  },
  temple_sacred: {
    kind: 'ambience', scale: 'khmer_temple', roots: [45, 48, 50, 52, 55], bpms: [48, 54, 60, 66],
    lead: 'bell', lead2: 'kong', perc: 'temple',
    moods: ['calm', 'sad'],
    places: ['temple', 'pagoda', 'banyan', 'grave'],
    times: ['dawn', 'morning', 'dusk', 'night'], weathers: ['clear', 'fog'],
    keywords: ['វត្ត', 'ព្រះសង្ឃ', 'ជួងវត្ត', 'គងវត្ត', 'ធម៌', 'សូត្រធម៌', 'ធូប', 'សាធុ', 'សីល', 'temple', 'pagoda', 'monk', 'chant', 'bell', 'sacred', 'incense', 'meditation'],
    themesKm: ['សំឡេងជួងវត្តព្រលឹម', 'គងធំវត្តលាន់រន្ទឺ', 'សូត្រធម៌រាត្រីស្ងាត់', 'ក្លិនធូបវិហារបុរាណ', 'ខ្យល់បក់ចេតិយ', 'ស្មឹងស្មាធិ៍ក្រោមដើមពោធិ៍', 'សាធុការពរបុណ្យ', 'ទឹកស្រះវត្តស្ងប់', 'រោងធម៌ថ្ងៃសីល', 'ព្រះអាទិត្យលិចវត្ត'],
    themesEn: ['Dawn Pagoda Bell', 'Deep Temple Gong', 'Quiet Night Chant', 'Old Shrine Incense', 'Stupa Breeze', 'Bodhi Meditation', 'Blessing Drone', 'Still Temple Pond', 'Holy Day Hall', 'Pagoda Sunset'],
  },
  angkor_amb: {
    kind: 'ambience', scale: 'khmer_royal', roots: [45, 48, 50, 53, 55], bpms: [50, 56, 62, 68],
    lead: 'khloy', lead2: 'conch', perc: 'temple',
    moods: ['calm', 'tense'],
    places: ['ruins', 'palace', 'palace_hall', 'forest', 'cave', 'mountain', 'waterfall'],
    times: ['dawn', 'dusk', 'night', 'morning'], weathers: ['fog', 'wind', 'clear'],
    keywords: ['អង្គរ', 'ប្រាសាទ', 'ថ្មបុរាណ', 'ព្រៃ', 'ទឹកគូទ', 'ស័ង្ខ', 'រន្ធថ្ម', 'តាព្រហ្ម', 'angkor', 'ruins', 'stone', 'ancient', 'jungle', 'conch', 'ta prohm'],
    themesKm: ['ខ្យល់បក់ប្រាសាទអង្គរ', 'ស័ង្ខរាជវាំងពីចម្ងាយ', 'ព្រៃក្រាស់តាព្រហ្ម', 'ទឹកហូរជុំវិញកសិណ', 'ព្រលឹមអ័ព្ទបាយ័ន', 'រាត្រីប្រាសាទភ្នំ', 'សំឡេងថ្មខ្ទររូង', 'បក្សីហោះលើកំពូលប្រាសាទ', 'សំឡេងជួងបុរាណឆ្ងាយ', 'រដូវភ្លៀងប្រាសាទ'],
    themesEn: ['Angkor Stone Wind', 'Distant Royal Conch', 'Ta Prohm Jungle', 'Ancient Moat Water', 'Bayon Morning Mist', 'Mountain Shrine Night', 'Echoing Stone Cave', 'Temple Canopy Birds', 'Far Bronze Bell', 'Monsoon Ruins'],
  },
  village_ancient: {
    kind: 'ambience', scale: 'khmer_pent', roots: [50, 52, 55, 57, 60], bpms: [56, 64, 72, 80],
    lead: 'khloy', lead2: 'chapei', perc: 'krap',
    moods: ['calm', 'happy'],
    places: ['village', 'farm', 'yard', 'river', 'lake', 'home', 'beach', 'market'],
    times: ['morning', 'dawn', 'dusk', 'night'], weathers: ['clear', 'wind'],
    keywords: ['ភូមិខ្មែរ', 'រទេះគោ', 'ត្បាញ', 'វាលស្រែ', 'ដើមត្នោត', 'ក្តាម', 'កង្កែប', 'ចង្រិត', 'ភ្លើងចង្កៀង', 'village', 'oxcart', 'sugar palm', 'rice field', 'dusk', 'crickets', 'rural'],
    themesKm: ['សំឡេងរទេះគោលំអាន', 'ខ្យល់បក់ស្លឹកត្នោត', 'កង្កែបចង្រិតវាលស្រែ', 'រាត្រីចង្កៀងប្រេងកាត', 'ទូកឈើចែវមាត់ទន្លេ', 'ភូមិខ្មែរព្រលឹមស្រាងៗ', 'ស្នូរត្បាញសូត្របុរាណ', 'ចាប៉ីពីឆ្ងាយយប់ស្ងាត់', 'កុមារលេងមុខផ្ទះឈើ', 'ម្លប់ឬស្សីរសៀលត្រជាក់'],
    themesEn: ['Ox-Cart Trail', 'Sugar Palm Breeze', 'Paddy Frogs & Crickets', 'Oil Lamp Night', 'Wooden Boat River', 'Dawn Khmer Village', 'Ancient Silk Loom', 'Far Chapei Night', 'Stilt House Evening', 'Bamboo Shade Afternoon'],
  },
};

const MODS_KM = ['បុរាណ', 'ពិសិដ្ឋ'];
const MODS_EN = ['Classic', 'Sacred'];

function buildPack() {
  const list = [];
  for (const cat of KHMER_ANCIENT_CATEGORIES) {
    const def = CAT_DEFS[cat.key];
    for (let i = 0; i < 20; i++) {
      const thIdx = i % def.themesKm.length;
      const mIdx = floor(i / def.themesKm.length) % MODS_KM.length;
      const num = String(list.length + 1).padStart(3, '0');
      const id = `ka_${cat.kind === 'music' ? 'mus' : 'amb'}_${cat.key}_${num}`;
      const seed = hashStr(id) ^ 0x5A3C9E17;
      list.push({
        id,
        khmerAncient: true,
        category: cat.key,
        catIcon: cat.icon,
        catKm: cat.km,
        catEn: cat.en,
        kind: cat.kind,
        titleKm: `${def.themesKm[thIdx]} (${MODS_KM[mIdx]})`,
        titleEn: `${def.themesEn[thIdx]} (${MODS_EN[mIdx]})`,
        moods: def.moods,
        places: def.places,
        times: def.times,
        weathers: def.weathers,
        keywords: def.keywords,
        idx: i,
        params: {
          root: def.roots[i % def.roots.length],
          scale: def.scale,
          lead: def.lead,
          lead2: def.lead2,
          perc: def.perc,
          bpm: def.bpms[i % def.bpms.length],
          variant: i % 5,
          seed,
          brightness: 0.72 + ((i % 4) * 0.14),
        },
      });
    }
  }
  return list;
}

export const KHMER_ANCIENT_PACK = buildPack();
export const KHMER_ANCIENT_MUSIC = KHMER_ANCIENT_PACK.filter(e => e.kind === 'music');
export const KHMER_ANCIENT_AMBIENCE = KHMER_ANCIENT_PACK.filter(e => e.kind === 'ambience');
const BY_ID = new Map(KHMER_ANCIENT_PACK.map(e => [e.id, e]));

export function getKhmerAncientById(id) {
  return BY_ID.get(id) || null;
}

export function searchKhmerAncientPack({ query = '', category = 'all', kind = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  return KHMER_ANCIENT_PACK.filter(e => {
    if (category && category !== 'all' && e.category !== category) return false;
    if (kind && kind !== 'all' && e.kind !== kind) return false;
    if (!q) return true;
    return (
      e.titleKm.toLowerCase().includes(q) ||
      e.titleEn.toLowerCase().includes(q) ||
      e.catKm.toLowerCase().includes(q) ||
      e.catEn.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q) ||
      e.keywords.some(k => k.toLowerCase().includes(q))
    );
  });
}

// ---------- Preferences & Scene Overrides (Independent of 1,000 Library Prefs!) ----------
let cachedPrefs = null;
function defaultPrefs() {
  return {
    autoMatch: true,
    lockedMusicId: '',
    lockedAmbienceId: '',
    musicGain: 0.28,
    ambienceGain: 0.20,
    sceneOverrides: {},
  };
}

export function getKhmerAncientPrefs() {
  if (cachedPrefs) return cachedPrefs;
  const base = defaultPrefs();
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = JSON.parse(localStorage.getItem(LS_PREFS) || '{}');
      if (raw && typeof raw === 'object') Object.assign(base, raw);
      if (!base.sceneOverrides || typeof base.sceneOverrides !== 'object') base.sceneOverrides = {};
    }
  } catch { /* ignore */ }
  cachedPrefs = base;
  return cachedPrefs;
}

export function setKhmerAncientPrefs(patch = {}) {
  const cur = getKhmerAncientPrefs();
  const next = { ...cur, ...patch };
  if (patch.sceneOverrides) next.sceneOverrides = { ...patch.sceneOverrides };
  cachedPrefs = next;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LS_PREFS, JSON.stringify(next));
  } catch { /* ignore */ }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('kas:khmer-ancient-changed', { detail: next }));
  }
  return next;
}

export function setAncientSceneOverride(sceneIdx, { musicId, ambienceId } = {}) {
  const prefs = getKhmerAncientPrefs();
  const ov = { ...(prefs.sceneOverrides || {}) };
  const key = String(sceneIdx);
  const entry = { ...(ov[key] || {}) };
  if (musicId !== undefined) { if (musicId) entry.musicId = musicId; else delete entry.musicId; }
  if (ambienceId !== undefined) { if (ambienceId) entry.ambienceId = ambienceId; else delete entry.ambienceId; }
  if (!entry.musicId && !entry.ambienceId) delete ov[key]; else ov[key] = entry;
  return setKhmerAncientPrefs({ sceneOverrides: ov });
}

// ---------- Smart Khmer Cultural / Ancient Scene Detection & Matching ----------
const KHMER_TRAD_PLACE_RE = /^(ruins|angkor|temple|pagoda|palace|palace_hall|khmer_wedding|festival|battlefield|fortress|citadel|arena|banyan|wp_kh_)/i;
const KHMER_TRAD_TEXT_RE = /អង្គរ|ប្រាសាទ|បាយ័ន|តាព្រហ្ម|រាជវាំង|ព្រះបាទ|អប្សរា|វត្ត|ព្រះសង្ឃ|សូត្រធម៌|ជួងវត្ត|សំពះ|រោងការ|មង្គលការ|ហែកូនកំលោះ|ចូលឆ្នាំ|ភ្ជុំបិណ្ឌ|អុំទូក|ឆៃយ៉ាំ|រាំវង់|គុនខ្មែរ|បុកកតោ|ប្រដាល់|ចាប៉ី|រនាត|គង|ស្គរ|ខ្លុយ|ទ្រ|ពិណ|ស័ង្ខ|ពិណពាទ្យ|មហោរី|អារក្ស|បារមី|អ្នកតា|ចម្បាំង|កងទ័ព|ដំរីសឹក|រទេះគោ|បុរាណ|នគរ|angkor|pinpeat|mohaori|chhaiyam|romvong|apsara|kun khmer|bokator|chapei|roneat|khmer wedding|pagoda|arak/i;

export function isKhmerTraditionalSegment(seg) {
  const scene = seg?.scene || {};
  const place = String(scene.place || '');
  if (KHMER_TRAD_PLACE_RE.test(place)) return true;
  const text = `${scene.title?.km || ''} ${scene.title?.en || ''} ${(seg?.beats || []).map(b => `${b.km || ''} ${b.en || ''}`).join(' ')}`;
  return KHMER_TRAD_TEXT_RE.test(text);
}

function scoreEntry(e, { mood, place, time, weather, text, seed }) {
  let sc = 0;
  if (e.moods.includes(mood)) sc += 5;
  if (place && e.places.some(p => place === p || place.includes(p))) sc += 8;
  if (time && e.times.includes(time)) sc += 2;
  if (weather && weather !== 'clear' && e.weathers.includes(weather)) sc += 3;
  if (text) {
    const low = text.toLowerCase();
    for (const kw of e.keywords) {
      if (low.includes(kw)) sc += 4.5;
    }
  }
  sc += ((e.params.seed ^ (seed * 2654435761)) >>> 0) % 100 / 100 * 1.4;
  return sc;
}

export function matchKhmerAncientForSegment(seg, storySeed = 1, { forceAuto = false } = {}) {
  const prefs = getKhmerAncientPrefs();
  const scIdx = seg?.index ?? 0;
  const ov = prefs.sceneOverrides?.[String(scIdx)] || {};

  let music = ov.musicId ? getKhmerAncientById(ov.musicId) : null;
  if (!music && prefs.lockedMusicId) music = getKhmerAncientById(prefs.lockedMusicId);

  let ambience = ov.ambienceId ? getKhmerAncientById(ov.ambienceId) : null;
  if (!ambience && prefs.lockedAmbienceId) ambience = getKhmerAncientById(prefs.lockedAmbienceId);

  const shouldAuto = forceAuto || (prefs.autoMatch !== false && isKhmerTraditionalSegment(seg));
  if (!shouldAuto) return { music, ambience, matched: Boolean(music || ambience) };

  const scene = seg?.scene || {};
  const mood = String(seg?.mood || scene.mood || 'calm').toLowerCase();
  const place = String(scene.place || '').toLowerCase();
  const time = String(scene.time || 'day').toLowerCase();
  const weather = String(scene.weather || 'clear').toLowerCase();
  const beatText = (seg?.beats || []).map(b => `${b.km || ''} ${b.en || ''}`).join(' ').slice(0, 700);
  const ctx = { mood, place, time, weather, text: `${scene.title?.km || ''} ${scene.title?.en || ''} ${beatText}`, seed: (Number(storySeed) || 1) + scIdx * 23 };

  if (!music) {
    let best = KHMER_ANCIENT_MUSIC[0], bs = -1;
    for (const e of KHMER_ANCIENT_MUSIC) {
      const s = scoreEntry(e, ctx);
      if (s > bs) { bs = s; best = e; }
    }
    music = best;
  }
  if (!ambience) {
    let best = KHMER_ANCIENT_AMBIENCE[0], bs = -1;
    for (const e of KHMER_ANCIENT_AMBIENCE) {
      const s = scoreEntry(e, ctx);
      if (s > bs) { bs = s; best = e; }
    }
    ambience = best;
  }
  return { music, ambience, matched: true };
}

// ---------- Authentic Multi-Instrument Ensemble Loop Synthesizer (Bounded LRU Cache) ----------
const loopCache = new Map();
const MAX_CACHE = 12;

export function clearKhmerAncientCache() {
  loopCache.clear();
  sfxCache.clear();
}

function playLeadSample(lead, hz, age, dur, bright, nSample) {
  if (lead === 'roneat') return roneatNote(hz, age, true, bright) * 0.62;
  if (lead === 'kong') return kongNote(hz, age, 1.05) * 0.62;
  if (lead === 'tro') return troNote(hz, age, dur, 5.4, bright) * 0.44;
  if (lead === 'khloy') return khloyNote(hz, age, dur, nSample) * 0.56;
  if (lead === 'sralai') return sralaiNote(hz, age, dur, 6.2) * 0.38;
  if (lead === 'chapei') return chapeiNote(hz, age, 0.04, nSample) * 0.58;
  if (lead === 'takhe') return takheNote(hz, age, 1) * 0.56;
  if (lead === 'pin') return pinNote(hz, age) * 0.58;
  if (lead === 'bell') return (sin(TAU * hz * age) * exp(-age * 0.9) * 0.55 + sin(TAU * hz * 2.01 * age) * exp(-age * 1.6) * 0.25) * min(1, age * 180);
  if (lead === 'conch') return (sin(TAU * hz * age) * 0.45 + sin(TAU * hz * 2 * age) * 0.26) * sin(min(1, age / max(0.05, dur)) * PI) * 0.4;
  return roneatNote(hz, age, true, bright) * 0.55;
}

export function synthesizeKhmerAncientLoop(entryOrId, durSec = 6) {
  const entry = typeof entryOrId === 'string' ? getKhmerAncientById(entryOrId) : entryOrId;
  if (!entry) return null;
  const sec = max(1, min(16, Number(durSec) || 6));
  const key = `${entry.id}:${sec}`;
  if (loopCache.has(key)) {
    const hit = loopCache.get(key);
    loopCache.delete(key);
    loopCache.set(key, hit);
    return hit;
  }

  const p = entry.params;
  const r = rng(p.seed);
  const n = floor(sec * KHMER_ANCIENT_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  const scale = KHMER_SCALES[p.scale] || KHMER_SCALES.khmer_pent;
  const stepSec = 60 / max(44, p.bpm) / (entry.kind === 'music' ? 2 : 1);

  if (entry.kind === 'music') {
    // 1. Construct idiomatic Khmer heterophonic melody motif (stepwise pentatonic movement + grace notes)
    const totalSteps = max(4, floor(sec / stepSec));
    const motif = [];
    let cur = p.variant % scale.length;
    for (let s = 0; s < totalSteps; s++) {
      if (s % 4 === 0 && r() < 0.35) cur = (cur + 2) % scale.length;
      else cur = (cur + (r() < 0.55 ? 1 : scale.length - 1)) % scale.length;
      const oct = (p.lead === 'chapei' || p.lead === 'takhe') ? 0 : (r() < 0.25 ? 12 : 0);
      motif.push(p.root + 12 + scale[cur] + oct);
    }

    // Main Lead Voice + Heterophonic Counter-Melody (Kong Vong / Pin / Khloy / Takhe)
    let lp = 0;
    for (let s = 0; s < totalSteps; s++) {
      const t0 = s * stepSec;
      const midi = motif[s];
      const f = midiHz(midi);
      const rest = (s % 8 === 7 && p.perc !== 'chhaiyam' && p.perc !== 'war');
      if (!rest) {
        const dur = stepSec * (p.lead === 'tro' || p.lead === 'khloy' || p.lead === 'sralai' ? 1.35 : 2.1);
        mixAt(L, R, t0, age => { lp += ((r() * 2 - 1) - lp) * 0.16; return playLeadSample(p.lead, f, age, dur, p.brightness, lp); }, dur, 0.52, -0.22);
        // Subtle traditional Roneat/Kong grace echo on alternating beats
        if (s % 2 === 0 && s + 1 < totalSteps) {
          const f2 = midiHz(motif[s] - (p.lead2 === 'kong' ? 0 : 12));
          mixAt(L, R, t0 + stepSec * 0.03, age => playLeadSample(p.lead2, f2, age, stepSec * 2.4, p.brightness * 0.85, lp), stepSec * 2.4, 0.34, 0.26);
        }
      }
      // Subtle root bass drone pulse for depth
      if (s % 4 === 0) {
        const bf = midiHz(p.root);
        mixAt(L, R, t0, age => (p.perc === 'war' || p.perc === 'arak'
          ? kongNote(bf * 0.5, age, 1.8) * 0.35
          : roneatNote(bf, age, true, 0.5) * 0.30), stepSec * 3.8, 0.42, 0);
      }
    }

    // 2. Authentic Khmer Percussion Section (Chhing "ឈឹង-ឆាប់", Krap, Sampho/Skor/Chhaiyam/War!)
    const beatSec = stepSec * 2;
    const totalBeats = max(2, floor(sec / beatSec));
    for (let b = 0; b < totalBeats; b++) {
      const tb = b * beatSec;
      const isOpen = b % 2 === 0;
      if (p.perc === 'chhaiyam') {
        mixAt(L, R, tb, age => drumHit(age, isOpen ? 108 : 226, 12, isOpen ? 8.5 : 15, 0.34, r() * 2 - 1), 0.35, 0.48, isOpen ? -0.2 : 0.2);
        mixAt(L, R, tb + beatSec * 0.5, age => drumHit(age, isOpen ? 114 : 234, 10, 14, 0.30, r() * 2 - 1), 0.28, 0.32, 0.15);
        mixAt(L, R, tb, age => chhingHit(age, isOpen, r() * 2 - 1), 0.35, 0.18, 0.36);
      } else if (p.perc === 'war') {
        mixAt(L, R, tb, age => drumHit(age, isOpen ? 60 : 68, 15, 4.4, 0.24, r() * 2 - 1), 0.65, 0.62, isOpen ? -0.22 : 0.22);
        if (b % 4 === 3) mixAt(L, R, tb + beatSec * 0.5, age => drumHit(age, 64, 16, 4.8, 0.28, r() * 2 - 1), 0.45, 0.44, 0);
        if (b % 4 === 0) mixAt(L, R, tb, age => kongNote(midiHz(p.root - 12), age, 2.1), 1.6, 0.34, 0);
      } else if (p.perc === 'arak') {
        mixAt(L, R, tb, age => drumHit(age, isOpen ? 88 : 162, 10, isOpen ? 6.5 : 12, 0.20, r() * 2 - 1), 0.45, 0.48, isOpen ? -0.2 : 0.24);
        mixAt(L, R, tb, age => chhingHit(age, isOpen, r() * 2 - 1), 0.32, 0.13, 0.38);
      } else if (p.perc === 'krap') {
        mixAt(L, R, tb, age => krapHit(age, r() * 2 - 1), 0.18, 0.28, 0.26);
        mixAt(L, R, tb, age => chhingHit(age, isOpen, r() * 2 - 1), 0.38, 0.16, -0.32);
      } else if (p.perc === 'apsara') {
        if (b % 2 === 0) mixAt(L, R, tb, age => chhingHit(age, b % 4 === 0, r() * 2 - 1), 0.65, 0.18, 0.34);
        if (b % 4 === 0) mixAt(L, R, tb, age => drumHit(age, 128, 9, 8.5, 0.16, r() * 2 - 1), 0.45, 0.28, -0.15);
      } else if (p.perc === 'skor_dai') {
        mixAt(L, R, tb, age => drumHit(age, isOpen ? 148 : 234, 9, isOpen ? 10 : 18, 0.30, r() * 2 - 1), 0.30, 0.36, isOpen ? -0.2 : 0.25);
        mixAt(L, R, tb, age => chhingHit(age, isOpen, r() * 2 - 1), 0.34, 0.15, 0.34);
      } else {
        // Sampho / Pinpeat classical cycle
        mixAt(L, R, tb, age => drumHit(age, isOpen ? 136 : 204, 10, isOpen ? 8.5 : 13, 0.24, r() * 2 - 1), 0.42, 0.40, isOpen ? -0.24 : 0.24);
        mixAt(L, R, tb, age => chhingHit(age, isOpen, r() * 2 - 1), 0.42, 0.17, 0.38);
      }
    }
    applySpace(L, R, [[0.19, 0.24, 0.45], [0.40, 0.14, -0.45]]);
  } else {
    // 3. Sacred Pagoda / Angkor Ruins / Ancient Village Ambience (stereo breeze + bronze harmonics + distant instruments)
    let lp0 = 0, lp1 = 0;
    const droneHz = midiHz(p.root);
    const isTemple = entry.category === 'temple_sacred';
    const isVillage = entry.category === 'village_ancient';
    for (let i = 0; i < n; i++) {
      const t = i / KHMER_ANCIENT_RATE;
      lp0 += ((r() * 2 - 1) - lp0) * (isTemple ? 0.015 : 0.028);
      lp1 += ((r() * 2 - 1) - lp1) * (isTemple ? 0.015 : 0.028);
      const gust = 0.65 + 0.35 * sin(TAU * (0.14 + p.variant * 0.03) * t);
      let vl = lp0 * gust * 1.15;
      let vr = lp1 * gust * 1.15;
      if (isTemple) {
        // Warm monastic chant fifth drone ("ឱម / សាធុ")
        const vib = 1 + 0.004 * sin(TAU * 3.8 * t);
        const ch = (sin(TAU * droneHz * 0.5 * vib * t) * 0.18 + sin(TAU * droneHz * 0.75 * vib * t) * 0.11 + sin(TAU * droneHz * vib * t) * 0.06);
        vl += ch; vr += ch * 0.96;
      } else if (entry.category === 'angkor_amb') {
        const stone = sin(TAU * droneHz * 0.5 * t) * 0.10 + sin(TAU * droneHz * 1.003 * t) * 0.04;
        vl += stone; vr += stone * 0.94;
      } else if (isVillage) {
        // Soft cricket shimmer pulse
        const cr = sin(TAU * 4250 * t) * pow(max(0, sin(TAU * 4.5 * t)), 6) * 0.028;
        vl += cr; vr += cr * 0.6;
      }
      L[i] = vl; R[i] = vr;
    }
    if (isTemple) {
      mixAt(L, R, 0.35, t => kongNote(midiHz(p.root), t, 2.2), min(sec - 0.4, 3.8), 0.46, 0.15);
      if (sec >= 3.5) mixAt(L, R, sec * 0.55, t => sin(TAU * 180 * t) * exp(-t * 0.78) * 0.48 + sin(TAU * 362 * t) * exp(-t * 1.25) * 0.24, min(sec * 0.45, 3.0), 0.42, -0.2);
    } else if (entry.category === 'angkor_amb') {
      mixAt(L, R, 0.5, t => (sin(TAU * 210 * t) * 0.4 + sin(TAU * 420 * t) * 0.26) * sin(min(1, t / 2.2) * PI), min(sec - 0.6, 2.2), 0.26, -0.35);
      if (sec >= 3.5) { let bp = 0; mixAt(L, R, sec * 0.52, t => { bp += ((r() * 2 - 1) - bp) * 0.12; return khloyNote(midiHz(p.root + 24), t, 1.4, bp); }, 1.4, 0.22, 0.3); }
    } else if (isVillage) {
      // Distant ox-cart wooden creak or quiet village frog & far Chapei pluck
      mixAt(L, R, 0.7, t => chapeiNote(midiHz(p.root), t, 0.04, r() * 2 - 1), 1.4, 0.22, -0.4);
      if (sec >= 3.2) mixAt(L, R, sec * 0.6, t => sin(TAU * (190 + 30 * sin(TAU * 18 * t)) * t) * sin(min(1, t / 0.38) * PI) * 0.18, 0.38, 0.32, 0.38);
    }
    applySpace(L, R, [[0.28, 0.28, -0.45], [0.60, 0.18, 0.45]]);
  }

  // Seamless crossfade loop edges + safe peak cap
  const fade = min(floor(KHMER_ANCIENT_RATE * 0.20), floor(n / 6));
  for (let i = 0; i < fade; i++) {
    const w = i / fade;
    L[i] = L[i] * w + L[n - fade + i] * (1 - w);
    R[i] = R[i] * w + R[n - fade + i] * (1 - w);
  }
  const out = finalizeStereo(L, R, 0.74);
  loopCache.set(key, out);
  if (loopCache.size > MAX_CACHE) loopCache.delete(loopCache.keys().next().value);
  return out;
}

// ---------- Live Audition Preview Player ----------
let previewCtx = null;
let previewSrc = null;
let previewId = '';

export function stopKhmerAncientPreview() {
  if (previewSrc) {
    try { previewSrc.stop(); } catch { /* ignore */ }
    previewSrc = null;
  }
  previewId = '';
}

export async function playKhmerAncientPreview(entryOrId, seconds = 6) {
  const entry = typeof entryOrId === 'string' ? getKhmerAncientById(entryOrId) : entryOrId;
  if (!entry || typeof AudioContext === 'undefined') return false;
  stopKhmerAncientPreview();
  const loop = synthesizeKhmerAncientLoop(entry, seconds);
  if (!loop) return false;
  previewCtx ||= new AudioContext();
  await previewCtx.resume();
  const buf = previewCtx.createBuffer(2, loop.length, loop.sampleRate);
  buf.getChannelData(0).set(loop.L);
  buf.getChannelData(1).set(loop.R);
  const src = previewCtx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.connect(previewCtx.destination);
  src.onended = () => { if (previewSrc === src) { previewSrc = null; previewId = ''; } };
  src.start();
  previewSrc = src;
  previewId = entry.id;
  return true;
}

export async function playKhmerAncientSfxPreview(key) {
  const st = synthKhmerAncientStereo(key, 101);
  if (!st || typeof AudioContext === 'undefined') return false;
  stopKhmerAncientPreview();
  previewCtx ||= new AudioContext();
  await previewCtx.resume();
  const buf = previewCtx.createBuffer(2, st.length, st.sampleRate);
  buf.getChannelData(0).set(st.L);
  buf.getChannelData(1).set(st.R);
  const src = previewCtx.createBufferSource();
  src.buffer = buf;
  src.connect(previewCtx.destination);
  src.onended = () => { if (previewSrc === src) { previewSrc = null; previewId = ''; } };
  src.start();
  previewSrc = src;
  previewId = `sfx:${key}`;
  return true;
}

export function getPreviewingKhmerAncientId() {
  return previewId;
}
