// Ultra 10 Storytelling & Cinema Polish Visual FX (Brings total suite to 43 features!).
// Strictly additive, zero edits to core engine files, Eco-throttled, try/catch safe.
import { branding } from './branding-overlay.js';
import { INDOOR } from './places.js';
import { PLACES, MOODS } from './catalog.js';
import { claimOverlaySlot } from './overlay-slots.js';

const _epThumbCache = new Map();
let _epMiniStage = null;
function getEpMiniStage(stage, ratio, w = 360) {
  if (typeof document === 'undefined' || !stage?.constructor) return null;
  if (!_epMiniStage) {
    _epMiniStage = new stage.constructor(document.createElement('canvas'));
  }
  if (_epMiniStage.ratio !== ratio || Math.abs((_epMiniStage.canvas.width || 0) - w) > 8) {
    _epMiniStage.setSize(ratio, w);
  }
  return _epMiniStage;
}
function getEpisodeThumb(stage, tl, pick, key) {
  if (_epThumbCache.has(key)) return _epThumbCache.get(key);
  try {
    const mini = getEpMiniStage(stage, stage.ratio || '16:9', 360);
    if (!mini) return null;
    mini.drawScene(pick, Math.min(pick.t1 - 0.05, pick.t0 + 1.0), tl, { plain: true, wide: true });
    const out = document.createElement('canvas');
    out.width = mini.canvas.width;
    out.height = mini.canvas.height;
    out.getContext('2d').drawImage(mini.canvas, 0, 0);
    if (_epThumbCache.size >= 8) {
      const oldest = _epThumbCache.keys().next().value;
      const c0 = _epThumbCache.get(oldest);
      if (c0) { c0.width = 0; c0.height = 0; }
      _epThumbCache.delete(oldest);
    }
    _epThumbCache.set(key, out);
    return out;
  } catch (e) {
    console.warn('[cinema:epThumb]', e?.message || e);
    return null;
  }
}

const { sin, cos, abs, min, max, floor, PI } = Math;
const TAU = PI * 2;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const easeOutBack = k => {
  k = clamp(k, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};
const kmDigitsToAscii = s => String(s || '').replace(/[០-៩]/g, ch => String(ch.charCodeAt(0) - 0x17E0));
const asciiToKmDigits = s => String(s || '').replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);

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

// ---------- #1 Emotion-Animated Subtitle Style Resolver (Pure White base + Yellow active highlight only!) ----------
export function resolveEmotionSubStyle(beat, t) {
  if (!beat) return { fill: '#ffffff', activeFill: '#ffe94d', dx: 0, dy: 0 };
  const txt = `${beat.km || ''} ${beat.en || ''}`;
  const acts = beat.acts || [];
  const rawEmo = acts.find(a => a.role === beat.who)?.emo || acts[0]?.emo || '';

  if (rawEmo === 'angry' || /ខឹង|មួម៉ៅ|ឈ្លោះ|ស្រែក|angry|mad|furious/i.test(txt)) {
    return { fill: '#ffffff', activeFill: '#ffe94d', dx: sin(t * 42) * 2.2, dy: cos(t * 36) * 0.9 };
  }
  if (rawEmo === 'scared' || /ភ័យ|ខ្លាច|ញ័រ|រន្ធត់|ខ្មោច|scared|fear|panic/i.test(txt)) {
    return { fill: '#ffffff', activeFill: '#ffe94d', dx: sin(t * 34) * 1.4, dy: sin(t * 28) * 1.2 };
  }
  if (rawEmo === 'surprised' || /ហា៎|អុញ|ភ្ញាក់|shock|wow/i.test(txt)) {
    const bt = max(0, t - (beat.v0 ?? beat.t0 ?? 0));
    return { fill: '#ffffff', activeFill: '#ffe94d', dx: 0, dy: -max(0, 1 - bt * 4) * 7 };
  }
  if (rawEmo === 'happy' || /សប្បាយ|រីករាយ|សើច|ហាៗ|រំភើប|happy|laugh|yay/i.test(txt)) {
    return { fill: '#ffffff', activeFill: '#ffe94d', dx: 0, dy: -abs(sin(t * 6.5)) * 3.2 };
  }
  if (rawEmo === 'sad' || /យំ|សោកស្តាយ|កម្សត់|ទឹកភ្នែក|sad|cry|miss/i.test(txt)) {
    return { fill: '#ffffff', activeFill: '#ffe94d', dx: 0, dy: sin(t * 1.8) * 2.2 + 1.5 };
  }
  return { fill: '#ffffff', activeFill: '#ffe94d', dx: 0, dy: 0 };
}

// ---------- #2 Depth-of-Field Bokeh Close-Up ----------
export function drawBokehCloseUp(c, frame, eco) {
  const { zoom, W, H, S, t } = frame;
  if (!zoom || zoom < 1.38) return; // Only active on close-up/medium-close shots!
  const k = clamp((zoom - 1.38) / 0.9, 0, 1);
  const u = S?.u || min(W, H) / 720;

  c.save();
  // Soft peripheral focus falloff
  const vg = c.createRadialGradient(W / 2, H * 0.44, min(W, H) * 0.28, W / 2, H * 0.5, max(W, H) * 0.68);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(12, 10, 20, ${0.22 * k})`);
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);

  // Translucent warm & cool bokeh orbs drifting gently near the outer edges
  const count = eco ? 5 : 10;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const ox = W * (side < 0 ? 0.06 + (i % 3) * 0.06 : 0.94 - (i % 3) * 0.06) + sin(t * 0.6 + i) * 14 * u;
    const oy = H * (0.14 + ((i * 0.19) % 0.68)) + cos(t * 0.5 + i * 1.3) * 10 * u;
    const rad = (24 + (i % 4) * 14) * u;
    const col = i % 3 === 0 ? 'rgba(255, 240, 190,' : i % 3 === 1 ? 'rgba(186, 230, 253,' : 'rgba(254, 215, 170,';
    const g = c.createRadialGradient(ox, oy, rad * 0.1, ox, oy, rad);
    g.addColorStop(0, `${col} ${0.15 * k})`);
    g.addColorStop(0.75, `${col} ${0.06 * k})`);
    g.addColorStop(1, `${col} 0)`);
    c.fillStyle = g;
    c.beginPath(); c.arc(ox, oy, rad, 0, TAU); c.fill();
  }
  c.restore();
}

// ---------- #3 Dynamic Weather Shift + Rainbow (High in the Sky, NEVER over characters/indoors/night!) ----------
export function drawRainbowShift(c, frame) {
  const { sg, W, H, S, t, zoom = 1, heads } = frame;
  const scene = sg?.scene;
  if (!scene) return;
  // Rainbows appear ONLY outdoors during daytime/dawn/dusk weather shifts and NEVER on close-ups or indoors!
  if (INDOOR?.has?.(scene.place) || scene.place === 'planet' || scene.place === 'cave' || scene.time === 'night') return;
  if (zoom > 1.32) return;
  const lt = max(0, t - sg.t0);
  const dur = max(1, sg.t1 - sg.t0);
  const p = clamp(lt / dur, 0, 1);
  const eligible = scene.weather === 'rain' || scene.weather === 'storm';
  if (!eligible || p < 0.52) return;

  const tall = H > W * 1.2;
  const u = S?.u || min(W, H) / 720;
  // Compute upper-sky ceiling strictly ABOVE every visible character's head
  let skyClipY = H * (tall ? 0.34 : 0.42);
  if (heads && typeof heads === 'object') {
    for (const h of Object.values(heads)) {
      if (!h) continue;
      const sy = H / 2 + (h.y - (frame.cy ?? H / 2)) * zoom;
      const topOfHead = sy - (h.r || 30 * u) * zoom * 1.45;
      if (topOfHead > H * 0.14 && topOfHead < skyClipY) skyClipY = topOfHead;
    }
  }
  if (skyClipY < H * 0.16) return;

  const alpha = ease((p - 0.52) / 0.25) * 0.36;
  const cx = W * 0.5;
  const baseR = min(W * 0.52, max(120 * u, skyClipY * (tall ? 0.92 : 1.05)));
  const cy = skyClipY + baseR * (tall ? 0.12 : 0.18);
  const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#6366f1', '#a855f7'];

  c.save();
  // Clip strictly to the upper sky so the rainbow NEVER touches or covers any character!
  c.beginPath();
  c.rect(0, 0, W, skyClipY);
  c.clip();

  // Warm golden sun-break glow in the upper sky
  const sglow = c.createRadialGradient(W * 0.78, H * 0.14, 12, W * 0.78, H * 0.14, max(W, H) * 0.48);
  sglow.addColorStop(0, `rgba(254, 240, 138, ${alpha * 0.75})`);
  sglow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  c.fillStyle = sglow; c.fillRect(0, 0, W, skyClipY);

  // Crisp translucent 7-band rainbow arc high across the sky
  c.lineCap = 'round';
  bands.forEach((col, i) => {
    c.globalAlpha = alpha * (0.9 - i * 0.05);
    c.strokeStyle = col;
    c.lineWidth = 5.4 * u;
    c.beginPath();
    c.arc(cx, cy, baseR - i * 5.8 * u, PI * 1.06, PI * 1.94);
    c.stroke();
  });
  c.restore();
}

// ---------- #5 Animated Brand Logo Sting (1.35s Opening Bumper) ----------
const stingImgCache = new Map();
function getStingImg(src) {
  if (!src || typeof Image === 'undefined') return null;
  let img = stingImgCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    stingImgCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function drawBrandLogoSting(stage, c, tl, sg, t) {
  const lt = max(0, t - sg.t0);
  if (lt > 1.38) return;
  const { W, H } = stage;
  const u = min(W, H) / 720;
  const k = easeOutBack(lt / 0.36) * ease((1.38 - lt) / 0.3);
  const src = branding?.sponsor?.image || '';
  const img = getStingImg(src);

  c.save();
  c.translate(W / 2, H * 0.24);
  c.scale(clamp(k, 0.2, 1.2), clamp(k, 0.2, 1.2));
  c.globalAlpha = clamp(ease(lt / 0.2) * ease((1.38 - lt) / 0.28), 0, 1);

  // Soft glowing emblem ring
  const rg = c.createRadialGradient(0, 0, 8, 0, 0, 74 * u);
  rg.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
  rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
  c.fillStyle = rg;
  c.beginPath(); c.arc(0, 0, 74 * u, 0, TAU); c.fill();

  if (img) {
    const s = min((112 * u) / img.naturalWidth, (72 * u) / img.naturalHeight);
    c.drawImage(img, -img.naturalWidth * s / 2, -img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s);
  } else {
    const wm = (branding?.watermark?.text || 'Khmer Animator Pro').slice(0, 22);
    c.fillStyle = 'rgba(23, 16, 28, 0.85)';
    c.strokeStyle = '#f3c94b'; c.lineWidth = 2.6 * u;
    rrect(c, -118 * u, -22 * u, 236 * u, 44 * u, 999);
    c.fill(); c.stroke();
    c.font = stage.font(15 * u, 700);
    c.fillStyle = '#ffe27a';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`★ ${wm}`, 0, 1 * u);
  }
  c.restore();
}

// ---------- #6 Phone / Video Call Split Frame ----------
export function drawPhoneCallFrame(stage, c, frame) {
  const { beat, t, W, H, S } = frame;
  if (!beat) return;
  const txt = `${beat.km || ''} ${beat.en || ''}`;
  if (!/ទូរស័ព្ទ|ខល|តេមក|សន្ទនាតាមទូរស័ព្ទ|video call|phone call|calling/i.test(txt)) return;
  if (!claimOverlaySlot('top-left', 'phoneCall', 85)) return;

  const u = S?.u || min(W, H) / 720;
  const cw = min(W * 0.34, 198 * u), ch = 128 * u;
  const cx = 20 * u, cy = H * 0.14;
  const sec = floor(max(0, t));
  const timer = `${String(floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  c.save();
  // Outer phone frame border
  c.fillStyle = 'rgba(15, 23, 42, 0.88)';
  c.strokeStyle = '#22c55e'; c.lineWidth = 3 * u;
  rrect(c, cx, cy, cw, ch, 18 * u); c.fill(); c.stroke();
  // Header pill
  c.fillStyle = '#22c55e';
  const dotAlpha = 0.5 + 0.5 * sin(t * 7);
  c.globalAlpha = dotAlpha;
  c.beginPath(); c.arc(cx + 20 * u, cy + 20 * u, 5 * u, 0, TAU); c.fill();
  c.globalAlpha = 1;
  c.fillStyle = '#bbf7d0';
  c.font = stage.font(13 * u, 700);
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(`📞 Call · ${timer}`, cx + 32 * u, cy + 20 * u);
  // Animated audio wave bars
  const bars = 7;
  for (let i = 0; i < bars; i++) {
    const h = (10 + abs(sin(t * 9 + i * 0.9)) * 34) * u;
    c.fillStyle = i % 2 ? '#4ade80' : '#facc15';
    rrect(c, cx + 28 * u + i * 20 * u, cy + ch * 0.68 - h / 2, 10 * u, h, 5 * u);
    c.fill();
  }
  c.fillStyle = '#e2e8f0';
  c.font = stage.font(12 * u, 600);
  c.textAlign = 'center';
  c.fillText('ភ្នំពេញ ↔ ភូមិ', cx + cw / 2, cy + ch - 16 * u);
  c.restore();
}

// ---------- #7 Animated Number / Money / Day Counter ----------
export function extractNumericCounter(text) {
  const ascii = kmDigitsToAscii(text);
  const m = /(\d[\d,]*)\s*(រៀល|៛|\$|ដុល្លារ|ថ្ងៃ|ខែ|ឆ្នាំ|បាវ|គីឡូ|នាក់|%|kg|days?|years?|percent)/i.exec(ascii);
  if (!m) return null;
  const val = parseInt(m[1].replace(/,/g, ''), 10);
  if (!Number.isFinite(val) || val <= 0 || val > 999999999) return null;
  return { val, unit: m[2], hasKmDigits: /[០-៩]/.test(String(text || '')) };
}

export function drawNumberCounter(stage, c, frame) {
  const { beat, t, W, H, S } = frame;
  if (!beat) return;
  const bt = t - (beat.v0 ?? beat.t0 ?? 0);
  if (bt < 0.05 || bt > 2.6) return;
  const hit = extractNumericCounter(`${beat.km || ''} ${beat.en || ''}`);
  if (!hit) return;
  if (!claimOverlaySlot('upper-center', 'counter', 70)) return;

  const u = S?.u || min(W, H) / 720;
  const prog = ease(clamp(bt / 1.15, 0, 1));
  const cur = Math.round(hit.val * prog);
  const formatted = cur.toLocaleString('en-US');
  const display = `${hit.hasKmDigits ? asciiToKmDigits(formatted) : formatted} ${hit.unit}`;
  const a = ease(bt / 0.2) * ease((2.6 - bt) / 0.3);

  c.save();
  c.globalAlpha = a;
  c.font = stage.font(26 * u, 700);
  const tw = min(W * 0.65, max(168 * u, c.measureText(display).width + 44 * u));
  const bx = (W - tw) / 2, by = H * 0.16;
  c.fillStyle = 'rgba(20, 14, 28, 0.90)';
  c.strokeStyle = '#facc15'; c.lineWidth = 3 * u;
  rrect(c, bx, by, tw, 48 * u, 999); c.fill(); c.stroke();
  c.fillStyle = '#fde047';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(display, W / 2, by + 25 * u);
  c.restore();
}

// ---------- #8 Quiz Countdown 3-2-1 ----------
export function isQuizBeat(beat) {
  if (!beat || beat.who === '-') return false;
  const dur = (beat.t1 ?? 0) - (beat.t0 ?? 0);
  if (dur < 2.4) return false;
  return /\?|តើ|ទាយ|ចម្លើយ|ប៉ុន្មាន|quiz|guess/i.test(`${beat.km || ''} ${beat.en || ''}`);
}

export function drawQuizCountdown(stage, c, frame) {
  const { beat, t, W, H, S } = frame;
  if (!isQuizBeat(beat)) return;
  const bt = t - (beat.v0 ?? beat.t0 ?? 0);
  if (bt < 0 || bt > 3.4) return;
  if (!claimOverlaySlot('top-left', 'quiz', 75)) return;
  const u = S?.u || min(W, H) / 720;
  const n = bt < 1 ? '3' : bt < 2 ? '2' : bt < 3 ? '1' : '💡!';
  const frac = bt < 3 ? 1 - (bt % 1) : 1;
  const cx = 56 * u, cy = H * 0.22, r = 30 * u;

  c.save();
  c.fillStyle = 'rgba(15, 23, 42, 0.88)';
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
  c.strokeStyle = bt >= 3 ? '#22c55e' : '#facc15';
  c.lineWidth = 5 * u;
  c.beginPath(); c.arc(cx, cy, r, -PI / 2, -PI / 2 + frac * TAU); c.stroke();
  c.font = stage.font(24 * u, 700);
  c.fillStyle = '#fff';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(n, cx, cy + 1 * u);
  c.restore();
}

// ---------- #9 "Next Episode" Montage Preview (End Card) ----------
export function drawNextEpisodeMontage(stage, c, tl, sg, t) {
  const lt = max(0, t - sg.t0);
  const scenes = (tl?.segs || []).filter(s => s.scene);
  if (!scenes.length || lt < 0.6) return;
  const { W, H } = stage;
  const u = min(W, H) / 720;
  const hasNext = Boolean(tl?.story?.episode && tl.story.episode.n < tl.story.episode.total);
  const idx = floor((lt - 0.6) / 1.1) % scenes.length;
  const pick = scenes[scenes.length - 1 - idx];

  // Draw crisp mini cinema preview window at upper-center
  const mw = min(W * 0.56, 360 * u), mh = mw * 0.56;
  const mx = (W - mw) / 2, my = H * 0.08;
  c.save();
  c.fillStyle = 'rgba(18, 12, 24, 0.92)';
  c.strokeStyle = '#f3c94b'; c.lineWidth = 3 * u;
  rrect(c, mx - 6 * u, my - 6 * u, mw + 12 * u, mh + 42 * u, 14 * u); c.fill(); c.stroke();
  c.save();
  rrect(c, mx, my, mw, mh, 9 * u); c.clip();
  const pickIdx = scenes.length - 1 - idx;
  const cacheKey = `${tl?.story?.title?.km || ''}|${tl?.story?.episode?.n || 0}|${stage.ratio || '16:9'}|${pickIdx}`;
  const thumb = getEpisodeThumb(stage, tl, pick, cacheKey);
  if (thumb) {
    const s = max(mw / thumb.width, mh / thumb.height);
    const dw = thumb.width * s, dh = thumb.height * s;
    c.drawImage(thumb, mx + (mw - dw) / 2, my + (mh - dh) / 2, dw, dh);
    const scrim = c.createLinearGradient(0, my + mh * 0.35, 0, my + mh);
    scrim.addColorStop(0, 'rgba(15, 23, 42, 0.08)');
    scrim.addColorStop(1, 'rgba(15, 23, 42, 0.86)');
    c.fillStyle = scrim;
    c.fillRect(mx, my, mw, mh);
  } else {
    c.fillStyle = '#1e293b';
    c.fillRect(mx, my, mw, mh);
  }
  const en = tl?.lang === 'en';
  const label = en ? (pick.scene?.title?.en || pick.scene?.title?.km || `Scene ${pickIdx + 1}`) : (pick.scene?.title?.km || `ឈុតទី ${pickIdx + 1}`);
  const placeKm = en ? (pick.scene?.place || '') : (PLACES[pick.scene?.place] || pick.scene?.place || '');
  const moodKm = en ? (pick.mood || '') : (MOODS[pick.mood] || pick.mood || '');
  const metaTxt = [placeKm, moodKm].filter(Boolean).join(' · ');
  c.fillStyle = '#f8fafc';
  c.font = stage.font(18 * u, 700);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  stage.fit(label, mw - 22 * u);
  c.fillText(label, mx + mw / 2, my + mh * (thumb ? 0.68 : 0.44));
  if (metaTxt) {
    c.fillStyle = '#fde047';
    c.font = stage.font(13 * u, 600);
    c.fillText(`▶ ${metaTxt}`, mx + mw / 2, my + mh * (thumb ? 0.86 : 0.68));
  }
  c.restore();
  c.fillStyle = '#ffe27a';
  c.font = stage.font(14.5 * u, 700);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(hasNext ? '🎬 នៅវគ្គបន្ទាប់...' : '🔥 ឈុតសំខាន់ឡើងវិញ!', W / 2, my + mh + 18 * u);
  c.restore();
}

// ---------- #10 TikTok / Reels / Shorts Safe-Zone Guide (PREVIEW #stage ONLY!) ----------
export function drawSafeZoneGuide(c, W, H, u, canvasEl) {
  // CRITICAL: Only draw on the interactive preview canvas (#stage), NEVER in MP4 export or Thumbnail!
  if (!canvasEl || canvasEl.id !== 'stage') return false;
  c.save();
  c.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  c.fillStyle = 'rgba(56, 189, 248, 0.10)';
  c.lineWidth = max(1.5, 2 * u);
  c.setLineDash([8 * u, 6 * u]);

  // Right-side Like/Comment/Share button rail
  const rw = W * 0.16, rh = H * 0.42;
  c.fillRect(W - rw, H * 0.34, rw, rh);
  c.strokeRect(W - rw, H * 0.34, rw, rh);

  // Bottom caption / music bar danger zone
  const bh = H * 0.19;
  c.fillRect(0, H - bh, W, bh);
  c.strokeRect(0, H - bh, W, bh);

  c.setLineDash([]);
  c.fillStyle = 'rgba(224, 242, 254, 0.9)';
  c.font = `700 ${max(11, 13 * u)}px "Kantumruy Pro", sans-serif`;
  c.textAlign = 'left'; c.textBaseline = 'top';
  c.fillText('Safe Zone (Preview តែប៉ុណ្ណោះ — មិនចេញក្នុង MP4)', 12 * u, 12 * u);
  c.restore();
  return true;
}
