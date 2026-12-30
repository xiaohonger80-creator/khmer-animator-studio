// Cinema-Realistic 48kHz Stereo Horror SFX Engine (Pure Procedural DSP, Zero External Files, Acyclic ESM)
// Includes: distant dog barking, eerie dog/wolf howl, echoing ghostly laughter (ខ្មោចសើចឡងៗ),
// haunted woman wail, creaking wooden door, midnight owl hoot, creaking footsteps, iron chains,
// binaural swirling whispers, raven/crow caw, deep heartbeat, and jump-scare horror stinger.
// Every effect supports multi-tap stereo cavern echo for genuine movie atmosphere.

export const HORROR_RATE = 48000;
const { sin, cos, exp, abs, min, max, floor, pow, PI } = Math;
const TAU = PI * 2;

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Multi-tap stereo cavern / midnight village echo (gives eerie "ឡងៗ" depth!)
function applyEcho(L, R, taps = [[0.23, 0.34, -0.4], [0.47, 0.24, 0.45], [0.76, 0.16, -0.35], [1.12, 0.10, 0.3]]) {
  const n = L.length;
  for (const [sec, gain, pan] of taps) {
    const d = floor(sec * HORROR_RATE);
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

function finalizeStereo(L, R, ceiling = 0.85) {
  let pk = 0;
  for (let i = 0; i < L.length; i++) {
    const m = max(abs(L[i]), abs(R[i]));
    if (m > pk) pk = m;
  }
  const gain = pk > 0.01 ? min(2.4, ceiling / pk) : 1;
  for (let i = 0; i < L.length; i++) {
    L[i] *= gain;
    R[i] *= gain;
  }
  return { L, R, sampleRate: HORROR_RATE, length: L.length, duration: L.length / HORROR_RATE };
}

function mixMono(dst, src, startSec, g = 1) {
  const s0 = floor(max(0, startSec) * HORROR_RATE);
  const end = min(src.length, dst.length - s0);
  for (let i = 0; i < end; i++) dst[s0 + i] += src[i] * g;
}

// 1. Distant Dog Barking (ឆ្កែព្រុសរាត្រីឆ្ងាយ) — realistic rhythmic formant bursts + echo
function synthDogBark(seed = 101) {
  const r = rng(seed);
  const dur = 2.6;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  const barks = [0.06, 0.44 + r() * 0.08, 1.02 + r() * 0.14];
  for (let bi = 0; bi < barks.length; bi++) {
    const bDur = 0.17 + r() * 0.05;
    const bn = floor(bDur * HORROR_RATE);
    const mono = new Float32Array(bn);
    const baseF = 300 + r() * 70 - bi * 14;
    let ph = 0, lp = 0, bp = 0;
    for (let i = 0; i < bn; i++) {
      const u = i / bn;
      const t = i / HORROR_RATE;
      // Sharp attack, quick vocal formant drop ("woof-arf!")
      const f = baseF * (1.28 - 0.58 * u + 0.25 * sin(u * PI));
      ph += TAU * f / HORROR_RATE;
      const env = min(1, u * 16) * exp(-max(0, u - 0.14) * 5.2);
      const glottal = sin(ph) * 0.55 + sin(2 * ph) * 0.35 + sin(3 * ph) * 0.22 + sin(4 * ph) * 0.1;
      const breath = (r() * 2 - 1);
      lp += (breath - lp) * 0.18;
      bp += (lp - bp) * (0.09 + 0.12 * sin(u * PI));
      mono[i] = (glottal * 0.62 + bp * 1.9) * env;
    }
    const pan = -0.35 + bi * 0.08;
    mixMono(L, mono, barks[bi], 0.9 * min(1, 1 - pan));
    mixMono(R, mono, barks[bi], 0.9 * min(1, 1 + pan));
  }
  applyEcho(L, R, [[0.29, 0.30, 0.5], [0.62, 0.18, -0.45], [0.98, 0.09, 0.3]]);
  return finalizeStereo(L, R, 0.78);
}

// 2. Eerie Midnight Dog / Wolf Howl (ឆ្កែលូរន្ធត់) — mournful gliding harmonics + night cavern tail
function synthDogHowl(seed = 202) {
  const r = rng(seed);
  const dur = 4.0;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  let ph = 0, lp = 0;
  const startF = 240 + r() * 35;
  for (let i = 0; i < n; i++) {
    const t = i / HORROR_RATE;
    if (t > 2.95) continue;
    const u = t / 2.95;
    const glide = u < 0.24 ? (startF + 235 * sin((u / 0.24) * PI * 0.5))
      : u < 0.72 ? (startF + 235 + 18 * sin(t * 1.8) + 6 * sin(TAU * 4.9 * t))
      : (startF + 235 - 195 * ((u - 0.72) / 0.28));
    ph += TAU * glide / HORROR_RATE;
    const env = min(1, t * 2.2) * (u > 0.74 ? max(0, 1 - (u - 0.74) / 0.26) : 1);
    const breathRaw = r() * 2 - 1;
    lp += (breathRaw - lp) * 0.045;
    const voice = sin(ph) * 0.62 + sin(2 * ph) * 0.28 + sin(3 * ph) * 0.11 + lp * 0.45;
    const val = voice * env;
    L[i] = val * 0.72;
    R[i] = val * 0.52;
  }
  applyEcho(L, R, [[0.34, 0.36, 0.55], [0.71, 0.25, -0.45], [1.14, 0.15, 0.4]]);
  return finalizeStereo(L, R, 0.76);
}

// 3. Echoing Ghostly Laughter (ខ្មោចសើចបែបឡងៗ — "ហិៗ... ហាៗៗ... ហិៗ!")
function synthGhostLaugh(seed = 303) {
  const r = rng(seed);
  const dur = 4.2;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  // 7 uneven eerie cackle syllables sweeping downward with ghostly shimmer + cavernous echo
  const syllables = [
    [0.08, 0.20, 760], [0.33, 0.18, 725], [0.57, 0.17, 690],
    [0.82, 0.16, 650], [1.07, 0.18, 600], [1.34, 0.20, 540], [1.64, 0.30, 470],
  ];
  for (let si = 0; si < syllables.length; si++) {
    const [at, sDur, fBase] = syllables[si];
    const sn = floor(sDur * HORROR_RATE);
    const mono = new Float32Array(sn);
    let ph1 = 0, ph2 = 0, ph3 = 0, lp = 0, bp = 0;
    const fStart = fBase + (r() - 0.5) * 30;
    for (let i = 0; i < sn; i++) {
      const u = i / sn;
      const vib = 1 + 0.045 * sin(TAU * 13 * (i / HORROR_RATE));
      const f = fStart * (1.06 - 0.22 * u) * vib;
      ph1 += TAU * f / HORROR_RATE;
      ph2 += TAU * (f * 1.495) / HORROR_RATE; // eerie hollow fifth-flat beating
      ph3 += TAU * (f * 2.02) / HORROR_RATE;
      const env = min(1, u * 18) * exp(-max(0, u - 0.16) * 4.2) * (1 - 0.1 * si);
      const breath = r() * 2 - 1;
      lp += (breath - lp) * 0.26;
      bp += (lp - bp) * 0.14;
      mono[i] = (sin(ph1) * 0.48 + sin(ph2) * 0.26 + sin(ph3) * 0.22 + bp * 1.35) * env;
    }
    const pan = sin(si * 1.3) * 0.55;
    mixMono(L, mono, at, 0.85 * min(1, 1 - pan));
    mixMono(R, mono, at, 0.85 * min(1, 1 + pan));
  }
  // Long haunting cavern echo ("ឡងៗ" receding into darkness!)
  applyEcho(L, R, [
    [0.24, 0.40, -0.5],
    [0.51, 0.31, 0.55],
    [0.84, 0.23, -0.45],
    [1.22, 0.16, 0.45],
    [1.68, 0.11, -0.3],
  ]);
  return finalizeStereo(L, R, 0.78);
}

// 4. Ghost Woman Wail / Cry (ខ្មោចស្រីយំ/ថ្ងូរ)
function synthGhostCry(seed = 404) {
  const r = rng(seed);
  const dur = 4.1;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  let ph1 = 0, ph2 = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HORROR_RATE;
    if (t > 2.8) continue;
    const u = t / 2.8;
    const pitch = (720 - 210 * pow(u, 0.75)) * (1 + 0.025 * sin(TAU * 6.2 * t));
    ph1 += TAU * pitch / HORROR_RATE;
    ph2 += TAU * (pitch * 1.015) / HORROR_RATE;
    const env = min(1, t * 1.7) * max(0, 1 - pow(max(0, u - 0.55) / 0.45, 1.4));
    const sob = 0.75 + 0.25 * abs(sin(TAU * 2.4 * t));
    lp += ((r() * 2 - 1) - lp) * 0.07;
    const val = (sin(ph1) * 0.45 + sin(ph2) * 0.38 + sin(2 * ph1) * 0.16 + lp * 0.75) * env * sob;
    L[i] = val * 0.65;
    R[i] = val * 0.72;
  }
  applyEcho(L, R, [[0.28, 0.38, -0.55], [0.62, 0.28, 0.5], [1.05, 0.18, -0.4]]);
  return finalizeStereo(L, R, 0.75);
}

// 5. Creaking Old Wooden Door (ទ្វារឈើខ្មោចលាន់)
function synthDoorCreak(seed = 505) {
  const r = rng(seed);
  const dur = 2.6;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  let phase = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HORROR_RATE;
    if (t > 1.85) continue;
    const u = t / 1.85;
    // Irregular stick-slip wood friction pulses sweeping slowly
    const rate = 42 + 68 * sin(u * PI) + 18 * sin(t * 19);
    phase += rate / HORROR_RATE;
    if (phase >= 1) phase -= 1;
    const pulse = phase < 0.08 ? (1 - phase / 0.08) : 0;
    const excit = (pulse * 2 - 0.15) * (0.65 + 0.35 * sin(t * 11)) + (r() * 2 - 1) * 0.08;
    const fc = 260 + 280 * sin(u * PI * 0.9);
    const k = min(0.55, fc / HORROR_RATE * TAU);
    y1 += (excit - y1) * k;
    y2 += (y1 - y2) * 0.22;
    const env = min(1, t * 8) * (u > 0.85 ? max(0, (1 - u) / 0.15) : 1);
    const v = (y1 * 0.7 + y2 * 1.4) * env;
    L[i] = v * 0.78;
    R[i] = v * 0.62;
  }
  applyEcho(L, R, [[0.18, 0.26, 0.45], [0.42, 0.16, -0.35]]);
  return finalizeStereo(L, R, 0.76);
}

// 6. Midnight Owl Hoot (សត្វទីទុយយំ — "ហ៊ូ... ហ៊ូ-ហ៊ូ")
function synthOwlHoot(seed = 606) {
  const r = rng(seed);
  const dur = 3.0;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  const hoots = [[0.12, 0.48, 390], [0.88, 0.30, 355], [1.26, 0.56, 338]];
  for (const [at, hDur, f0] of hoots) {
    const hn = floor(hDur * HORROR_RATE);
    const mono = new Float32Array(hn);
    let ph = 0, lp = 0;
    for (let i = 0; i < hn; i++) {
      const u = i / hn;
      const f = f0 * (1.03 - 0.1 * u) * (1 + 0.015 * sin(TAU * 5.2 * (i / HORROR_RATE)));
      ph += TAU * f / HORROR_RATE;
      const env = sin(u * PI) * (0.85 + 0.15 * sin(u * PI * 2));
      lp += ((r() * 2 - 1) - lp) * 0.06;
      mono[i] = (sin(ph) * 0.72 + sin(2 * ph) * 0.1 + lp * 0.35) * env;
    }
    mixMono(L, mono, at, 0.55);
    mixMono(R, mono, at, 0.85);
  }
  applyEcho(L, R, [[0.32, 0.32, -0.5], [0.68, 0.2, 0.4]]);
  return finalizeStereo(L, R, 0.7);
}

// 7. Haunted Floorboard Footsteps (ជើងដើរលើក្តារចាស់)
function synthCreakFootsteps(seed = 707) {
  const r = rng(seed);
  const dur = 3.2;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let s = 0; s < 4; s++) {
    const at = 0.12 + s * 0.68;
    const len = floor(0.24 * HORROR_RATE);
    const mono = new Float32Array(len);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / HORROR_RATE;
      const thud = sin(TAU * (85 * exp(-t * 14) + 38) * t) * exp(-t * 18) * 0.85;
      lp += ((r() * 2 - 1) - lp) * 0.22;
      const creak = sin(TAU * (310 + 90 * sin(t * 28)) * t) * exp(-t * 11) * (s % 2 ? 0.24 : 0.12);
      mono[i] = thud + lp * exp(-t * 22) * 0.45 + creak;
    }
    const pan = s % 2 ? 0.28 : -0.28;
    mixMono(L, mono, at, 0.85 * min(1, 1 - pan));
    mixMono(R, mono, at, 0.85 * min(1, 1 + pan));
  }
  applyEcho(L, R, [[0.22, 0.28, 0.4], [0.49, 0.17, -0.4]]);
  return finalizeStereo(L, R, 0.78);
}

// 8. Dragging Iron Chains (ច្រវាក់ដែកអូស)
function synthChainRattle(seed = 808) {
  const r = rng(seed);
  const dur = 2.8;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let k = 0; k < 14; k++) {
    const at = 0.08 + k * 0.15 + r() * 0.04;
    const len = floor(0.18 * HORROR_RATE);
    const mono = new Float32Array(len);
    const f1 = 1100 + r() * 1400;
    const f2 = f1 * (1.41 + r() * 0.35);
    for (let i = 0; i < len; i++) {
      const t = i / HORROR_RATE;
      const clang = sin(TAU * f1 * t) * 0.4 + sin(TAU * f2 * t) * 0.3 + sin(TAU * (f1 * 2.71) * t) * 0.2;
      mono[i] = (clang + (r() * 2 - 1) * 0.25) * exp(-t * 26);
    }
    const pan = -0.6 + (k / 13) * 1.2;
    mixMono(L, mono, at, 0.65 * min(1, 1 - pan));
    mixMono(R, mono, at, 0.65 * min(1, 1 + pan));
  }
  applyEcho(L, R, [[0.2, 0.3, -0.45], [0.44, 0.2, 0.45]]);
  return finalizeStereo(L, R, 0.72);
}

// 9. Cinema Horror String/Brass Jump-Scare Stinger (ខ្ទរភ្ញាក់ផ្អើលបែបកុនខ្មោច)
function synthHorrorSting(seed = 909) {
  const r = rng(seed);
  const dur = 3.2;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  let p1 = 0, p2 = 0, p3 = 0, pSub = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HORROR_RATE;
    const env = min(1, t * 24) * exp(-t * 1.35);
    const boom = sin(TAU * (56 * exp(-t * 3) + 30) * t) * exp(-t * 2.2) * 0.9;
    // Dissonant minor-second + tritone bowed cluster
    p1 += TAU * (440 + 4 * sin(t * 21)) / HORROR_RATE;
    p2 += TAU * (466.2 + 5 * cos(t * 17)) / HORROR_RATE;
    p3 += TAU * (622.3 - 18 * t) / HORROR_RATE;
    pSub += TAU * 110 / HORROR_RATE;
    const screech = (sin(p1) * 0.25 + sin(p2) * 0.25 + sin(p3) * 0.22 + sin(2 * p1) * 0.14 + sin(pSub) * 0.22) * env;
    const gr = (r() * 2 - 1) * 0.08 * exp(-t * 3);
    L[i] = boom + screech + gr;
    R[i] = boom + screech * 0.9 + sin(p2 * 1.004) * 0.12 * env;
  }
  applyEcho(L, R, [[0.26, 0.34, 0.5], [0.58, 0.22, -0.5]]);
  return finalizeStereo(L, R, 0.85);
}

// 10. Binaural Swirling Whispers (សម្លេងខ្សឹបជុំវិញត្រចៀក)
function synthWhisperSwirl(seed = 1010) {
  const r = rng(seed);
  const dur = 3.6;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  let lp = 0, bp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HORROR_RATE;
    const raw = r() * 2 - 1;
    lp += (raw - lp) * (0.28 + 0.18 * sin(TAU * 1.4 * t));
    bp += (lp - bp) * (0.09 + 0.08 * cos(TAU * 2.1 * t));
    const cadence = pow(max(0, sin(TAU * 1.8 * t) * 0.6 + sin(TAU * 4.3 * t) * 0.4), 2);
    const fade = min(1, t * 2) * min(1, (dur - t) * 1.5);
    const v = bp * 2.5 * cadence * fade;
    const pan = sin(TAU * 0.45 * t);
    L[i] = v * min(1, 1 - pan);
    R[i] = v * min(1, 1 + pan);
  }
  applyEcho(L, R, [[0.21, 0.28, -0.6], [0.46, 0.2, 0.6]]);
  return finalizeStereo(L, R, 0.68);
}

// 11. Deep Cinema Heartbeat (បេះដូងលោតញាប់ក្នុងទ្រូង)
function synthHeartbeatDeep() {
  const dur = 2.4;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  const beats = [[0.08, 56, 0.95], [0.34, 46, 0.65], [1.18, 56, 0.95], [1.44, 46, 0.65]];
  for (const [at, f0, amp] of beats) {
    const len = floor(0.26 * HORROR_RATE);
    const mono = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / HORROR_RATE;
      mono[i] = sin(TAU * (f0 * exp(-t * 8) + 28) * t) * min(1, t * 70) * exp(-t * 14) * amp;
    }
    mixMono(L, mono, at, 0.95);
    mixMono(R, mono, at, 0.95);
  }
  return finalizeStereo(L, R, 0.82);
}

// 12. Eerie Crow / Raven Caw (ក្អែកយំទីស្មសាន)
function synthCrowCaw(seed = 1212) {
  const r = rng(seed);
  const dur = 2.5;
  const n = floor(dur * HORROR_RATE);
  const L = new Float32Array(n), R = new Float32Array(n);
  const caws = [[0.1, 0.34, 590], [0.64, 0.42, 540]];
  for (let ci = 0; ci < caws.length; ci++) {
    const [at, cDur, f0] = caws[ci];
    const cn = floor(cDur * HORROR_RATE);
    const mono = new Float32Array(cn);
    let ph = 0, lp = 0;
    for (let i = 0; i < cn; i++) {
      const u = i / cn;
      const f = (f0 - 95 * u) * (1 + 0.08 * sin(TAU * 42 * (i / HORROR_RATE)));
      ph += TAU * f / HORROR_RATE;
      const env = min(1, u * 16) * (u > 0.72 ? max(0, (1 - u) / 0.28) : 1);
      lp += ((r() * 2 - 1) - lp) * 0.22;
      mono[i] = (sin(ph) * 0.4 + sin(2 * ph) * 0.38 + sin(3 * ph) * 0.22 + lp * 0.9) * env;
    }
    mixMono(L, mono, at, ci === 0 ? 0.75 : 0.45);
    mixMono(R, mono, at, ci === 0 ? 0.45 : 0.78);
  }
  applyEcho(L, R, [[0.30, 0.28, -0.5], [0.65, 0.16, 0.5]]);
  return finalizeStereo(L, R, 0.72);
}

export const HORROR_SFX_LIST = [
  { key: 'dog_bark',        icon: '🐕', km: 'ឆ្កែព្រុសរាត្រី (Dog Bark)' },
  { key: 'dog_howl',        icon: '🐺', km: 'ឆ្កែលូរន្ធត់ (Wolf Howl)' },
  { key: 'ghost_laugh',     icon: '😈', km: 'ខ្មោចសើចឡងៗ (Ghost Laugh)' },
  { key: 'ghost_cry',       icon: '😭', km: 'ខ្មោចស្រីយំ (Ghost Wail)' },
  { key: 'door_creak',      icon: '🚪', km: 'ទ្វារឈើលាន់ (Door Creak)' },
  { key: 'owl_hoot',        icon: '🦉', km: 'សត្វទីទុយយំ (Owl Hoot)' },
  { key: 'footsteps_creak', icon: '👣', km: 'ជើងដើរក្តារចាស់ (Creak Steps)' },
  { key: 'chain_rattle',    icon: '⛓️', km: 'ច្រវាក់ដែកអូស (Chains)' },
  { key: 'horror_sting',    icon: '🔪', km: 'ខ្ទរភ្ញាក់ផ្អើល (Horror Sting)' },
  { key: 'whisper_swirl',   icon: '🗣️', km: 'ខ្សឹបជុំវិញត្រចៀក (Whispers)' },
  { key: 'heartbeat_deep',  icon: '💓', km: 'បេះដូងលោតខ្លាំង (Heartbeat)' },
  { key: 'crow_caw',        icon: '🐦‍⬛', km: 'ក្អែកយំទីស្មសាន (Crow Caw)' },
];

const SYNTH_MAP = {
  dog_bark: synthDogBark,
  dog_howl: synthDogHowl,
  ghost_laugh: synthGhostLaugh,
  ghost_cry: synthGhostCry,
  door_creak: synthDoorCreak,
  owl_hoot: synthOwlHoot,
  footsteps_creak: synthCreakFootsteps,
  chain_rattle: synthChainRattle,
  horror_sting: synthHorrorSting,
  whisper_swirl: synthWhisperSwirl,
  heartbeat_deep: synthHeartbeatDeep,
  crow_caw: synthCrowCaw,
};

const cache = new Map();
export function synthHorrorStereo(key, seed = 101) {
  const fn = SYNTH_MAP[key];
  if (!fn) return null;
  const ck = `${key}:${seed % 4}`;
  if (cache.has(ck)) return cache.get(ck);
  const res = fn(seed);
  if (cache.size > 32) cache.delete(cache.keys().next().value);
  cache.set(ck, res);
  return res;
}

export function synthHorrorMono(key, seed = 101) {
  const st = synthHorrorStereo(key, seed);
  if (!st) return null;
  const out = new Float32Array(st.length);
  for (let i = 0; i < st.length; i++) out[i] = (st.L[i] + st.R[i]) * 0.5;
  return out;
}

export function overlayHorrorStereo(dstL, dstR, key, startSec, gain = 0.55, seed = 101) {
  const st = synthHorrorStereo(key, seed);
  if (!st) return;
  const s0 = floor(max(0, startSec) * HORROR_RATE);
  const end = min(st.length, dstL.length - s0);
  if (end <= 0) return;
  for (let i = 0; i < end; i++) {
    dstL[s0 + i] += st.L[i] * gain;
    dstR[s0 + i] += st.R[i] * gain;
  }
}

// ---------- Cinema Ghost Voice Processor ("ឡងៗ & ខ្សាវៗ" — Echoing & Breathy/Raspy Speech) ----------
const GHOST_LOOK_RE = /^(ghost|ghost_kh|ap|preta|prey|bananaghost|kanto_kh|sorcerer|taihong|banyanghost|mummy|mummy_queen|zombie|vampire|skeleton|franken|wellghost|clown_scary|ugly_witch|plague_doc|g_doll|skull_knight|dark_witch|jiangshi|werewolf|demon|yaksha|monster)$/i;
const GHOST_NAME_RE = /ខ្មោច|អាប|ព្រាយ|ប្រេត|ម៉ាំមី|មាំមី|វិញ្ញាណ|បិសាច|ធ្មប់|យក្ស|សព|ghost|spirit|zombie|mummy|vampire|demon|witch|specter|wraith|ghoul/i;
const DEEP_GHOST_RE = /^(preta|mummy|zombie|franken|skeleton|vampire|taihong|sorcerer|demon|yaksha|monster|skull_knight|jiangshi|werewolf|plague_doc|clown_scary)$/i;

export function isGhostVoiceRole(look = '', castMember = null) {
  const lk = String(look || '');
  if (GHOST_LOOK_RE.test(lk)) return true;
  if (/ghost|demon|mummy|zombie|vampire|witch|spirit|undead|skeleton/i.test(lk)) return true;
  const label = `${castMember?.name?.km || ''} ${castMember?.name?.en || ''} ${castMember?.role || ''}`;
  return GHOST_NAME_RE.test(label);
}

const ghostVoiceCache = new Map();
const MAX_GHOST_CACHE = 16;

// Converts a dry mono voice Float32Array into an eerie 48kHz stereo echoing ("ឡងៗ") +
// syllable-synced breathy/raspy ("ខ្សាវៗ") cinema ghost voice while preserving Khmer clarity.
export function processGhostVoiceStereo(pcm, look = 'ghost') {
  if (!pcm || pcm.length < 256) return null;
  const isDeep = DEEP_GHOST_RE.test(String(look || ''));
  const ck = `${pcm.length}:${pcm[floor(pcm.length * 0.37)].toFixed(4)}:${isDeep ? 'd' : 'w'}`;
  if (ghostVoiceCache.has(ck)) {
    const hit = ghostVoiceCache.get(ck);
    ghostVoiceCache.delete(ck);
    ghostVoiceCache.set(ck, hit);
    return hit;
  }

  const tailSamples = floor(HORROR_RATE * 1.65); // Long haunting "ឡងៗ" decay tail
  const srcLen = pcm.length;
  const outLen = srcLen + tailSamples;
  const L = new Float32Array(outLen);
  const R = new Float32Array(outLen);
  const base = new Float32Array(srcLen);
  const r = rng(srcLen * 31 + (isDeep ? 7 : 19));

  let hpPrevX = 0, hpPrevY = 0;
  let env = 0;
  let bLp = 0, bBp = 0;
  const envAt = 1 - exp(-1 / (HORROR_RATE * 0.008));
  const envRel = 1 - exp(-1 / (HORROR_RATE * 0.065));
  const dblRate = isDeep ? 0.88 : 1.04;
  const raspGain = isDeep ? 0.19 : 0.25;

  // Step 1: Build eerie dry+whispery+chorused vocal core ("ខ្សាវៗ" + spirit double)
  for (let i = 0; i < srcLen; i++) {
    const x = pcm[i];
    // Gentle high-pass removes boxy low-mid so ghost feels hollow & airy
    const hp = x - hpPrevX + (isDeep ? 0.96 : 0.985) * hpPrevY;
    hpPrevX = x;
    hpPrevY = hp;

    // Envelope follower tracks exact Khmer spoken syllables (silent in pauses!)
    const ax = abs(x);
    env += (ax - env) * (ax > env ? envAt : envRel);

    // Band-passed spectral breath / rasp ("ខ្សាវៗ")
    const white = r() * 2 - 1;
    bLp += (white - bLp) * (isDeep ? 0.22 : 0.36);
    bBp += (bLp - bBp) * (isDeep ? 0.09 : 0.14);
    const breath = bBp * env * raspGain * 2.8;

    // Ghostly detuned double voice (deep shadow for monsters/mummies, high shimmer for ap/female ghosts)
    const dPos = i * dblRate;
    const dIdx = min(srcLen - 1, floor(dPos));
    const dFrac = dPos - dIdx;
    const dSample = dIdx + 1 < srcLen ? pcm[dIdx] * (1 - dFrac) + pcm[dIdx + 1] * dFrac : pcm[dIdx];

    // Subtle spectral chorus modulation (keeps Khmer consonants crystal clear!)
    const lfo = floor(HORROR_RATE * (0.011 + 0.005 * sin(TAU * 1.9 * (i / HORROR_RATE))));
    const cSample = i >= lfo ? pcm[i - lfo] : 0;

    // Gentle eerie tremolo shiver
    const trem = 0.90 + 0.10 * sin(TAU * (isDeep ? 4.8 : 6.4) * (i / HORROR_RATE));

    const v = (hp * 0.78 + dSample * (isDeep ? 0.28 : 0.24) + cSample * 0.20 + breath) * trem;
    base[i] = v;
    L[i] = v * 0.92;
    R[i] = v * 0.92;
  }

  // Step 2: 6-tap darkened stereo cavern echo ("ឡងៗ" receding into the night!)
  const taps = [
    [0.17, 0.40, -0.50, 0.18],
    [0.34, 0.31,  0.54, 0.15],
    [0.54, 0.24, -0.58, 0.13],
    [0.78, 0.18,  0.55, 0.11],
    [1.06, 0.13, -0.44, 0.09],
    [1.38, 0.09,  0.38, 0.08],
  ];
  for (const [sec, gain, pan, lpCut] of taps) {
    const d = floor(sec * HORROR_RATE);
    const gl = gain * min(1, 1 - pan);
    const gr = gain * min(1, 1 + pan);
    let lp = 0;
    for (let i = 0; i < srcLen; i++) {
      const dstIdx = i + d;
      if (dstIdx >= outLen) break;
      // Progressive low-pass darkening makes distant echoes sound hauntingly far away!
      lp += (base[i] - lp) * lpCut;
      L[dstIdx] += lp * gl;
      R[dstIdx] += lp * gr;
    }
  }

  // Step 3: Soft safety normalization so ghost voice stays loud, scary & clip-free
  let pk = 0;
  for (let i = 0; i < outLen; i++) {
    const m = max(abs(L[i]), abs(R[i]));
    if (m > pk) pk = m;
  }
  if (pk > 0.92) {
    const s = 0.92 / pk;
    for (let i = 0; i < outLen; i++) { L[i] *= s; R[i] *= s; }
  }

  const out = { L, R, length: outLen, sampleRate: HORROR_RATE };
  ghostVoiceCache.set(ck, out);
  if (ghostVoiceCache.size > MAX_GHOST_CACHE) ghostVoiceCache.delete(ghostVoiceCache.keys().next().value);
  return out;
}
