// Next-Gen 11 Retention & All-Age Polish Visual FX (Features #1-#5, #7-#10).
// Pure additive drawing helpers composed cleanly inside cinema-stage.js (try/catch + Eco Mode + plain skip).
import { cinemaConfig } from './cinema-config.js';
import { INDOOR } from './places.js';
import { spokenWeight } from './stage.js';
import { claimOverlaySlot } from './overlay-slots.js';

const { sin, cos, abs, min, max, floor, PI } = Math;
const TAU = PI * 2;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const easeOutBack = k => {
  k = clamp(k, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};

function rrect(c, x, y, w, h, r) {
  const rr = min(r, max(0, w / 2), max(0, h / 2));
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, rr);
  else {
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y); c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr); c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h); c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr); c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }
}

// ---------- #1 Karaoke Word-Highlight Subtitle Helper ----------
const kmSeg = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('km', { granularity: 'word' })
  : null;

export function segmentSubtitleWords(line) {
  const text = String(line || '');
  if (!text) return [];
  if (kmSeg) {
    const out = [];
    for (const s of kmSeg.segment(text)) out.push(s.segment);
    return out;
  }
  return text.split(/(\s+)/).filter(Boolean);
}

export function drawKaraokeCard(stage, c, lines, centerX, startY, lh, px, progress01, baseFill = '#ffffff', activeFill = '#ffe94d') {
  if (!Array.isArray(lines) || !lines.length) return;
  const lineData = lines.map(text => {
    const tokens = segmentSubtitleWords(text);
    const wordIdxs = [];
    const wordWeights = [];
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].trim()) {
        wordIdxs.push(i);
        wordWeights.push(spokenWeight(tokens[i]));
      }
    }
    return { text: String(text || ''), tokens, wordIdxs, wordWeights };
  });
  const totalWords = lineData.reduce((sum, d) => sum + d.wordIdxs.length, 0);
  const totalWeight = lineData.reduce((sum, d) => sum + d.wordWeights.reduce((a, w) => a + w, 0), 0);
  // Pre-roll (progress01 < 0): draw crisp full white subtitle with ZERO premature yellow highlight!
  let globalActive = -1;
  if (progress01 >= 0 && totalWords > 0) {
    const target = clamp(progress01, 0, 0.9999) * (totalWeight || totalWords);
    let acc = 0, idx = 0;
    outer: for (const d of lineData) {
      for (const w of d.wordWeights) {
        acc += w;
        if (target < acc) { globalActive = idx; break outer; }
        idx++;
      }
    }
    if (globalActive < 0) globalActive = totalWords - 1;
  }

  c.save();
  let seen = 0;
  for (let li = 0; li < lineData.length; li++) {
    const { text, tokens, wordIdxs } = lineData[li];
    const y = startY + li * lh;

    // 1. Draw the full line first so Chromium/HarfBuzz shapes all Khmer clusters & subscripts seamlessly!
    c.textAlign = 'center';
    stage.outline(text, centerX, y, px, baseFill, '#17101c');

    // 2. Highlight ONLY the single currently-spoken word across the entire card (no clunky box, no vertical jump!).
    if (globalActive >= seen && globalActive < seen + wordIdxs.length) {
      const localTokIdx = wordIdxs[globalActive - seen];
      const tok = tokens[localTokIdx];
      const prefix = tokens.slice(0, localTokIdx).join('');
      const lineW = c.measureText(text).width;
      const prefixW = prefix ? c.measureText(prefix).width : 0;
      const wx = centerX - lineW / 2 + prefixW;

      c.textAlign = 'left';
      // Crisp active word fill over the exact shaped baseline (matching outline thickness so borders stay razor-sharp).
      c.save();
      c.lineJoin = 'round';
      c.lineWidth = px * 0.24;
      c.strokeStyle = '#17101c';
      c.strokeText(tok, wx, y);
      c.fillStyle = activeFill;
      c.fillText(tok, wx, y);
      c.restore();
    }
    seen += wordIdxs.length;
  }
  c.restore();
}

export function drawKaraokeLine(stage, c, text, centerX, y, px, progress01, baseFill = '#ffffff', activeFill = '#ffe94d') {
  return drawKaraokeCard(stage, c, [text], centerX, y, px * 1.5, px, progress01, baseFill, activeFill);
}

// ---------- #2 Dynamic Camera Choreography (Dutch-Angle / Dolly-In / Handheld) ----------
export function computeCameraChoreo(sg, beat, t) {
  if (!sg?.scene || !beat) return { rot: 0, zoom: 1, dx: 0, dy: 0 };
  const mood = sg.mood || 'calm';
  const txt = `${beat.km || ''} ${beat.en || ''}`;
  const acts = beat.acts || [];
  const lt = max(0, t - sg.t0);
  const bt = max(0, t - (beat.v0 ?? beat.t0 ?? 0));
  const dur = max(1, (beat.t1 ?? sg.t1) - (beat.t0 ?? sg.t0));
  const bp = clamp((t - (beat.t0 ?? sg.t0)) / dur, 0, 1);

  const isShock = mood === 'tense' || /ភ្ញាក់|ហា៎|រន្ធត់|ខ្មោច|shock|scared|panic/i.test(txt) || acts.some(a => a.action === 'shock' || a.emo === 'scared');
  const isRunOrFight = /រត់|ឈ្លោះ|ប្រញាប់|លឿន|run|fight|angry/i.test(txt) || acts.some(a => a.action === 'run' || a.action === 'angry');
  const isEmotional = mood === 'sad' || /សោកស្តាយ|នឹក|ស្រឡាញ់|អរគុណ|sad|love|miss|tears/i.test(txt) || acts.some(a => a.emo === 'sad' || a.action === 'cry');

  if (isRunOrFight) {
    return {
      rot: sin(lt * 14) * 0.012,
      zoom: 1.055,
      dx: sin(lt * 29) * 5.5,
      dy: cos(lt * 23) * 4.0,
    };
  }
  if (isShock && bt < 2.2) {
    const k = ease((2.2 - bt) / 0.8);
    return {
      rot: 0.036 * k * (sg.index % 2 ? -1 : 1),
      zoom: 1.085,
      dx: sin(lt * 34) * 3.0 * k,
      dy: cos(lt * 28) * 2.0 * k,
    };
  }
  if (isEmotional) {
    return {
      rot: 0,
      zoom: 1.0 + bp * 0.048,
      dx: 0,
      dy: -bp * 8,
    };
  }
  return { rot: 0, zoom: 1, dx: 0, dy: 0 };
}

// ---------- #3 Cartoon Object-Wipe Transitions ----------
function pickWipeStyle(sg) {
  const mode = cinemaConfig.objectWipe || 'auto';
  if (mode === 'off') return '';
  if (mode !== 'auto') return mode;
  const place = sg?.scene?.place || '';
  if (INDOOR?.has?.(place)) return 'doors';
  if (place === 'city' || place === 'market' || place === 'street' || place === 'town') return 'vehicle';
  if (place === 'mountain' || place === 'sky' || place === 'river' || place === 'lake') return 'cloud';
  return 'palm';
}

export function drawObjectWipe(c, W, H, u, sg, lt) {
  if (!sg || sg.index === 0 || lt < 0 || lt > 0.36) return;
  const kind = pickWipeStyle(sg);
  if (!kind) return;
  const k = clamp(lt / 0.36, 0, 1);
  const p = ease(k);

  c.save();
  if (kind === 'doors') {
    // Warm carved wooden house doors sliding open outward
    const half = W * 0.52 * (1 - p);
    c.fillStyle = '#5c3317';
    c.strokeStyle = '#2a160a'; c.lineWidth = 6 * u;
    c.fillRect(0, 0, half, H); c.strokeRect(0, 0, half, H);
    c.fillRect(W - half, 0, half, H); c.strokeRect(W - half, 0, half, H);
    if (half > 24 * u) {
      c.fillStyle = '#f3c94b';
      c.beginPath(); c.arc(half - 18 * u, H / 2, 7 * u, 0, TAU); c.fill();
      c.beginPath(); c.arc(W - half + 18 * u, H / 2, 7 * u, 0, TAU); c.fill();
    }
  } else if (kind === 'cloud') {
    // Fluffy cartoon clouds parting left/right
    const sep = p * W * 0.72;
    c.fillStyle = 'rgba(248, 250, 252, 0.96)';
    c.strokeStyle = 'rgba(148, 163, 184, 0.45)'; c.lineWidth = 3 * u;
    for (const side of [-1, 1]) {
      const cx = W / 2 + side * sep;
      for (let i = 0; i < 4; i++) {
        const cy = H * (0.16 + i * 0.24);
        const rad = max(W, H) * 0.24;
        c.beginPath(); c.arc(cx, cy, rad, 0, TAU); c.fill(); c.stroke();
      }
    }
  } else if (kind === 'vehicle') {
    // Brisk scooter/speed banner wiping horizontally across frame
    const x = -W * 0.35 + p * W * 1.7;
    c.fillStyle = '#f59e0b';
    c.beginPath();
    c.moveTo(x - 160 * u, 0);
    c.lineTo(x + 90 * u, 0);
    c.lineTo(x - 30 * u, H);
    c.lineTo(x - 280 * u, H);
    c.closePath();
    c.fill();
    c.fillStyle = '#17101c';
    c.font = `${64 * u}px "Segoe UI Emoji", sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('🛺', x - 80 * u, H * 0.55);
  } else {
    // Sweeping Khmer palm leaves parting across the screen
    const drift = p * W * 0.75;
    c.fillStyle = '#15803d';
    c.strokeStyle = '#052e16'; c.lineWidth = 4 * u;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(W / 2 + side * drift, H * 0.5);
      c.rotate(side * (0.15 + p * 0.45));
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.ellipse(0, i * H * 0.16, W * 0.34, H * 0.14, side * 0.18, 0, TAU);
        c.fill(); c.stroke();
      }
      c.restore();
    }
  }
  c.restore();
}

// ---------- #4 Living Micro-Acting (listening nod wave + alive blink cue) ----------
export function drawMicroActing(c, frame) {
  const { beat, heads, t, W, H, S } = frame;
  if (!beat || !heads) return;
  const u = S?.u || min(W, H) / 720;
  const spRole = beat.who;

  c.save();
  for (const [role, h] of Object.entries(heads)) {
    const sx = W / 2 + (h.x - frame.cx) * frame.zoom;
    const sy = H / 2 + (h.y - frame.cy) * frame.zoom;
    const sr = max(18 * u, h.r * frame.zoom);

    if (role === spRole && spRole !== 'n' && spRole !== '-') {
      // Subtle animated acoustic speaking ring pulses near speaker mouth side
      const ph = (t * 2.8) % 1;
      const mx = sx + (h.dir || 1) * sr * 0.92;
      const my = sy + sr * 0.18;
      c.strokeStyle = `rgba(255, 240, 140, ${(1 - ph) * 0.55})`;
      c.lineWidth = max(1.5, 2.2 * u);
      c.beginPath();
      const ang = (h.dir || 1) > 0 ? 0 : PI;
      c.arc(mx, my, sr * (0.14 + ph * 0.34), ang - 0.65, ang + 0.65);
      c.stroke();
    } else if (spRole && spRole !== 'n' && spRole !== '-' && role !== 'n') {
      // Gentle listening nod pulse dots beside active listener
      const nod = abs(sin(t * 2.4 + role.charCodeAt(0))) > 0.86;
      if (nod) {
        c.globalAlpha = 0.65;
        c.strokeStyle = '#e0f2fe';
        c.lineWidth = max(1.5, 2 * u);
        c.beginPath();
        c.arc(sx, sy - sr * 1.05, sr * 0.18, PI * 1.15, PI * 1.85);
        c.stroke();
      }
    }
  }
  c.restore();
}

// ---------- #5 Khmer Comic Onomatopoeia Popups ----------
const COMIC_WORDS = [
  [/ប៉ះ|វាយ|ទះ|ធ្លាក់|បុក|crash|bang|hit|slap/i, 'ផាំង!', '#fef08a', '#dc2626'],
  [/កាត់|បំបែក|បាក់|ទំពារ|snap|crack|break/i, 'គ្រឹប!', '#fed7aa', '#b91c1c'],
  [/លោត|ទាត់|វឹង|jump|kick|bounce|boing/i, 'ឌុង!', '#bbf7d0', '#15803d'],
  [/ឈឺ|ដួល|ភ្លាត់|ouch|fall|hurt/i, 'អូយ!', '#fecaca', '#991b1b'],
  [/លឿន|ហោះ|រត់|រលូន|fast|zoom|dash/i, 'ឈឹប!', '#bae6fd', '#0369a1'],
  [/ធូលី|ផ្សែង|កំដៅ|dust|smoke|hot/i, 'ហុយៗ!', '#e5e7eb', '#475569'],
  [/សើច|កំប្លែង|haha|laugh/i, 'ហាៗ!', '#fde047', '#ca8a04'],
];

export function drawComicOnomatopoeia(stage, c, frame) {
  const { beat, t, W, H, S, heads } = frame;
  if (!beat) return;
  const bt = t - (beat.v0 ?? beat.t0 ?? 0);
  if (bt < 0 || bt > 1.05) return;
  const txt = `${beat.km || ''} ${beat.en || ''}`;
  let match = null;
  for (const row of COMIC_WORDS) if (row[0].test(txt)) { match = row; break; }
  if (!match) return;

  const [, word, fill, stroke] = match;
  const u = S?.u || min(W, H) / 720;
  const h = heads?.[beat.who] || (heads ? Object.values(heads)[0] : null);
  const bx = h ? clamp(W / 2 + (h.x - frame.cx) * frame.zoom - (h.dir || 1) * 90 * u, 95 * u, W - 95 * u) : W * 0.28;
  const by = h ? clamp(H / 2 + (h.y - frame.cy) * frame.zoom - 52 * u, 72 * u, H * 0.56) : H * 0.3;
  const pop = easeOutBack(bt / 0.22) * ease((1.05 - bt) / 0.28);

  c.save();
  c.globalAlpha = clamp(pop, 0, 1);
  c.translate(bx, by - bt * 20 * u);
  c.rotate(-0.18 + sin(bt * 18) * 0.04);
  c.scale(0.8 + pop * 0.35, 0.8 + pop * 0.35);
  c.font = stage.font(44 * u, 700);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  stage.outline(word, 0, 0, 44 * u, fill, stroke);
  c.restore();
}

// ---------- #7 Adaptive Color Grading LUTs ----------
export function drawColorLut(c, W, H, lut, t, eco) {
  if (!lut || lut === 'none') return;
  c.save();
  if (lut === 'pastel') {
    c.fillStyle = 'rgba(255, 224, 240, 0.09)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(254, 249, 195, 0.07)';
    c.fillRect(0, 0, W, H);
  } else if (lut === 'golden') {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(251, 191, 36, 0.14)');
    g.addColorStop(1, 'rgba(234, 88, 12, 0.10)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  } else if (lut === 'teal') {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(13, 148, 136, 0.14)');
    g.addColorStop(1, 'rgba(15, 23, 42, 0.22)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  } else if (lut === 'vintage') {
    c.fillStyle = 'rgba(161, 114, 58, 0.18)';
    c.fillRect(0, 0, W, H);
    // Subtle retro vignette
    const vg = c.createRadialGradient(W / 2, H / 2, min(W, H) * 0.3, W / 2, H / 2, max(W, H) * 0.68);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(30, 18, 6, 0.36)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    // Light vintage film dust specks (eco-throttled)
    const specks = eco ? 4 : 10;
    c.fillStyle = 'rgba(255, 248, 220, 0.24)';
    const seed = floor(t * 12);
    for (let i = 0; i < specks; i++) {
      const px = ((seed * 97 + i * 211) % 997) / 997 * W;
      const py = ((seed * 173 + i * 131) % 991) / 991 * H;
      c.fillRect(px, py, 2, 2);
    }
  }
  c.restore();
}

// ---------- #8 Auto B-Roll / Product Photo / Cambodia Map Cutaway ----------
const brollImgCache = new Map();
function getBrollImage(src) {
  if (!src || typeof Image === 'undefined') return null;
  let rec = brollImgCache.get(src);
  if (!rec) {
    const img = new Image();
    img.src = src;
    rec = { img };
    brollImgCache.set(src, rec);
  }
  return rec.img.complete && rec.img.naturalWidth > 0 ? rec.img : null;
}

export function drawBrollCutaway(stage, c, frame) {
  const { beat, t, W, H, S } = frame;
  if (!beat) return;
  const bt = t - (beat.v0 ?? beat.t0 ?? 0);
  if (bt < 0.25 || bt > 2.45) return;
  const txt = `${beat.km || ''} ${beat.en || ''}`;

  let kind = '';
  if (cinemaConfig.brollCustomImg && /ផលិតផល|ទិញ|លក់|ជីកំប៉ុស|brand|product|buy|order/i.test(txt)) kind = 'custom';
  else if (/ជីកំប៉ុស|ទិន្នផល|ដំណាំ|compost|harvest|yield/i.test(txt)) kind = 'growth';
  else if (/លុយ|ប្រាក់|ចំណេញ|លក់ដាច់|money|profit|sale|riel|\$/i.test(txt)) kind = 'money';
  else if (/ខេត្ត|ផែនទី|កម្ពុជា|ភ្នំពេញ|សៀមរាប|បាត់ដំបង|map|cambodia|province/i.test(txt)) kind = 'map';
  if (!kind) return;
  if (!claimOverlaySlot('top-right', 'broll', 85)) return;

  const u = S?.u || min(W, H) / 720;
  const a = ease((bt - 0.25) / 0.25) * ease((2.45 - bt) / 0.3);
  const cw = min(W * 0.36, 232 * u), ch = 152 * u;
  const cx = W - cw - 20 * u, cy = H * 0.14;

  c.save();
  c.globalAlpha = a;
  c.translate(cx + cw / 2, cy + ch / 2);
  c.scale(0.86 + 0.14 * a, 0.86 + 0.14 * a);
  c.translate(-cw / 2, -ch / 2);

  // Polaroid card shell
  c.fillStyle = 'rgba(255, 255, 255, 0.96)';
  c.strokeStyle = '#17101c'; c.lineWidth = 3.5 * u;
  rrect(c, 0, 0, cw, ch, 14 * u); c.fill(); c.stroke();

  if (kind === 'custom') {
    const img = getBrollImage(cinemaConfig.brollCustomImg);
    if (img) {
      c.save();
      rrect(c, 8 * u, 8 * u, cw - 16 * u, ch - 40 * u, 9 * u); c.clip();
      const s = max((cw - 16 * u) / img.naturalWidth, (ch - 40 * u) / img.naturalHeight);
      const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
      c.drawImage(img, (cw - iw) / 2, 8 * u + ((ch - 40 * u) - ih) / 2, iw, ih);
      c.restore();
    }
    c.fillStyle = '#0f172a';
    c.font = stage.font(14 * u, 700);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    stage.fit(cinemaConfig.brollLabel || '⭐ ផលិតផលណែនាំ', cw - 18 * u);
    c.fillText(cinemaConfig.brollLabel || '⭐ ផលិតផលណែនាំ', cw / 2, ch - 16 * u);
  } else if (kind === 'growth' || kind === 'money') {
    const col = kind === 'growth' ? '#16a34a' : '#ca8a04';
    const bars = [0.28, 0.45, 0.66, 0.94];
    const bw = 24 * u, gap = 14 * u, startX = (cw - (bars.length * bw + (bars.length - 1) * gap)) / 2;
    bars.forEach((v, i) => {
      const h = v * 72 * u * ease((bt - 0.25) / 0.55);
      c.fillStyle = i === 3 ? col : `${col}99`;
      rrect(c, startX + i * (bw + gap), ch - 42 * u - h, bw, h, 5 * u);
      c.fill();
    });
    c.fillStyle = col;
    c.font = stage.font(16 * u, 700);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(kind === 'growth' ? '🌱 +150% ទិន្នផល' : '💰 ចំណេញកើនឡើង!', cw / 2, ch - 18 * u);
  } else {
    // Stylized minimal Cambodia silhouette + pulsing red pin
    c.fillStyle = '#bae6fd';
    rrect(c, 10 * u, 10 * u, cw - 20 * u, ch - 42 * u, 9 * u); c.fill();
    c.fillStyle = '#22c55e'; c.strokeStyle = '#14532d'; c.lineWidth = 2 * u;
    c.beginPath();
    c.moveTo(cw * 0.28, ch * 0.28);
    c.lineTo(cw * 0.68, ch * 0.24);
    c.lineTo(cw * 0.78, ch * 0.48);
    c.lineTo(cw * 0.58, ch * 0.68);
    c.lineTo(cw * 0.30, ch * 0.62);
    c.closePath();
    c.fill(); c.stroke();
    const pulse = 6 * u + sin(bt * 8) * 2.5 * u;
    c.fillStyle = '#ef4444';
    c.beginPath(); c.arc(cw * 0.52, ch * 0.48, pulse, 0, TAU); c.fill();
    c.fillStyle = '#0f172a';
    c.font = stage.font(14 * u, 700);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('📍 ប្រទេសកម្ពុជា', cw / 2, ch - 16 * u);
  }
  c.restore();
}

// ---------- #9 Top Segmented Progress Bar & Story Chapters ----------
export function drawStoryProgressBar(c, W, H, u, tl, t) {
  const dur = max(0.1, Number(tl?.dur || 0));
  const p = clamp(t / dur, 0, 1);
  const bh = max(5, 6 * u);

  c.save();
  c.fillStyle = 'rgba(15, 23, 42, 0.55)';
  c.fillRect(0, 0, W, bh);
  const grad = c.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#facc15');
  grad.addColorStop(0.5, '#fb923c');
  grad.addColorStop(1, '#f43f5e');
  c.fillStyle = grad;
  c.fillRect(0, 0, W * p, bh);

  // Subtle chapter tick markers along the bar (Hook / Problem / Climax / Resolution)
  c.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (const frac of [0.15, 0.5, 0.82]) {
    c.fillRect(W * frac - 1, 0, 2, bh + 1);
  }
  c.restore();
}

// ---------- #10 Cute Pet / Mascot Companion ----------
export function drawMascotPet(c, frame, petKind) {
  if (!petKind || petKind === 'none') return;
  const { W, H, S, t, beat, heads } = frame;
  const u = S?.u || min(W, H) / 720;
  // Place in bottom corner opposite active speaker, cleanly above subtitle zone!
  const spH = beat?.who && heads?.[beat.who];
  const spOnRight = spH ? (W / 2 + (spH.x - frame.cx) * frame.zoom) > W / 2 : false;
  const mx = spOnRight ? 62 * u : W - 62 * u;
  const my = H * (H > W ? 0.68 : 0.72);
  const emo = beat?.acts?.find(a => a.role === beat.who)?.emo || 'neutral';
  const hop = (emo === 'happy' || emo === 'excited' ? abs(sin(t * 9)) * 10 : abs(sin(t * 3)) * 2.5) * u;
  const shake = emo === 'scared' ? sin(t * 36) * 3 * u : 0;

  c.save();
  c.translate(mx + shake, my - hop);
  c.scale(u * 0.92, u * 0.92);
  c.strokeStyle = '#17101c';
  c.lineWidth = 3.2;

  if (petKind === 'dog') {
    // Fluffy golden puppy
    c.fillStyle = '#d97706';
    c.beginPath(); c.ellipse(-20, -14, 9, 16, 0.4, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(20, -14, 9, 16, -0.4, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#fbbf24';
    c.beginPath(); c.ellipse(0, 12, 20, 18, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, -10, 20, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#fef3c7';
    c.beginPath(); c.ellipse(0, -3, 11, 8, 0, 0, TAU); c.fill();
  } else if (petKind === 'cat') {
    // Cute white/peach kitten
    c.fillStyle = '#fdba74';
    c.beginPath(); c.moveTo(-18, -16); c.lineTo(-10, -34); c.lineTo(-2, -18); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(18, -16); c.lineTo(10, -34); c.lineTo(2, -18); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0, 12, 18, 17, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, -10, 19, 0, TAU); c.fill(); c.stroke();
  } else {
    // Cheerful green-gold Khmer parrot
    c.fillStyle = '#16a34a';
    c.beginPath(); c.ellipse(0, 8, 18, 22, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#22c55e';
    c.beginPath(); c.arc(0, -14, 16, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#facc15';
    c.beginPath(); c.moveTo(4, -14); c.lineTo(18, -10); c.lineTo(4, -6); c.closePath(); c.fill(); c.stroke();
  }

  // Expressive eyes (shared)
  const blink = (t % 3.7) > 3.55;
  c.fillStyle = '#17101c';
  if (blink) {
    c.beginPath(); c.moveTo(-10, -12); c.lineTo(-3, -12); c.moveTo(3, -12); c.lineTo(10, -12); c.stroke();
  } else {
    c.beginPath(); c.arc(-6.5, -12, 3.2, 0, TAU); c.arc(6.5, -12, 3.2, 0, TAU); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(-7.5, -13, 1.1, 0, TAU); c.arc(5.5, -13, 1.1, 0, TAU); c.fill();
  }

  // Small emotion badge over mascot
  if (emo === 'happy' || emo === 'excited') {
    c.font = '16px "Segoe UI Emoji", sans-serif'; c.textAlign = 'center';
    c.fillText('❤️', 0, -40);
  } else if (emo === 'scared' || emo === 'surprised') {
    c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ef4444';
    c.fillText('!', 0, -38);
  } else if (emo === 'sad') {
    c.font = '15px "Segoe UI Emoji", sans-serif'; c.textAlign = 'center';
    c.fillText('💧', 0, -38);
  }
  c.restore();
}
