// Sponsor (Logo / Banner) & Watermark Overlay Engine + Interactive Studio UI.
// Renders live on Stage Preview, Full HD MP4 Export (WebCodecs), and optionally Thumbnails!
import { Stage, SIZES } from './stage.js';

const { min, max, round, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const LS_KEY = 'kas-branding-v1';

export const SPONSOR_STYLES = [
  { key: 'clean',      km: 'ស្អាត (គ្មានផ្ទៃ)' },
  { key: 'glass',      km: 'កាតកញ្ចក់ (Glass)' },
  { key: 'gold',       km: 'ស៊ុមមាស (Gold)' },
  { key: 'white',      km: 'ស៊ុមពណ៌ស (White)' },
  { key: 'banner-bar', km: 'បដាផ្សាយពាណិជ្ជកម្ម (Banner)' },
  { key: 'neon',       km: 'ស៊ុមភ្លឺស្អាត (Glow)' },
];

export const SPONSOR_MOTIONS = [
  { key: 'static', km: '📌 នៅទីតាំងដដែល (ពីដើមដល់ចប់)' },
  { key: 'ltr',    km: '➡️ រត់ពីឆ្វេង → ស្តាំ (Loop)' },
  { key: 'rtl',    km: '⬅️ រត់ពីស្តាំ → ឆ្វេង (Loop)' },
  { key: 'ttb',    km: '⬇️ រត់ពីលើ → ក្រោម (Loop)' },
  { key: 'btt',    km: '⬆️ រត់ពីក្រោម → លើ (Loop)' },
];
const SPONSOR_MOTION_KEYS = new Set(SPONSOR_MOTIONS.map(m => m.key));

export const WATERMARK_STYLES = [
  { key: 'shadow',   km: 'ស្រមោលស្អាត (Shadow)' },
  { key: 'pill',     km: 'ផ្ទៃកញ្ចក់ងងឹត (Pill)' },
  { key: 'gold',     km: 'ពណ៌មាស (Gold)' },
  { key: 'outline',  km: 'ស៊ុមខ្មៅច្បាស់ (Outline)' },
  { key: 'emboss',   km: 'ឆ្លាក់ថ្លាស្រាល (Subtle)' },
  { key: 'diagonal', km: 'ទ្រេតកណ្តាល (Diagonal)' },
];

export const POS_PRESETS_SPONSOR = [
  { key: 'top-left',      km: 'លើឆ្វេង',      x: 3,  y: 4 },
  { key: 'top-center',    km: 'លើកណ្តាល',    x: 50, y: 4 },
  { key: 'top-right',     km: 'លើស្តាំ',       x: 97, y: 4 },
  { key: 'bottom-left',   km: 'ក្រោមឆ្វេង',   x: 3,  y: 96 },
  { key: 'bottom-center', km: 'ក្រោមកណ្តាល', x: 50, y: 96 },
  { key: 'bottom-right',  km: 'ក្រោមស្តាំ',    x: 97, y: 96 },
];

export const POS_PRESETS_WATERMARK = [
  { key: 'top-left',      km: 'លើឆ្វេង',      x: 3,  y: 4 },
  { key: 'top-center',    km: 'លើកណ្តាល',    x: 50, y: 4 },
  { key: 'top-right',     km: 'លើស្តាំ',       x: 97, y: 4 },
  { key: 'center',        km: 'កណ្តាល',       x: 50, y: 50 },
  { key: 'bottom-left',   km: 'ក្រោមឆ្វេង',   x: 3,  y: 96 },
  { key: 'bottom-center', km: 'ក្រោមកណ្តាល', x: 50, y: 96 },
  { key: 'bottom-right',  km: 'ក្រោមស្តាំ',    x: 97, y: 96 },
  { key: 'tile',          km: 'ក្រឡាពេញអេក្រង់', x: 50, y: 50 },
];

export const WM_COLORS = [
  { hex: '#ffffff', km: 'ស' },
  { hex: '#f3c94b', km: 'មាស' },
  { hex: '#7ce8ff', km: 'ខៀវស្រាល' },
  { hex: '#ff8fa3', km: 'ផ្កាឈូក' },
  { hex: '#17101c', km: 'ខ្មៅ' },
];

export function defaultBranding() {
  return {
    showOnThumb: false,
    sponsor: {
      enabled: false,
      mode: 'logo',       // 'logo' | 'banner'
      image: '',
      imageName: '',
      label: '',
      position: 'top-right',
      x: 97,
      y: 4,
      size: 20,           // % (6..55 for logo, 20..96 for banner)
      opacity: 0.92,      // 0.05..1
      style: 'clean',
      styleManual: false,
      radius: 12,
      showOn: 'all',      // 'all' | 'scenes' | 'cards'
      motion: 'static',   // 'static' | 'ltr' | 'rtl' | 'ttb' | 'btt'
      speed: 120,         // px/sec at 720p base unit u (20..400)
      gap: 60,            // loop spacing in base unit u (0..400)
    },
    watermark: {
      enabled: false,
      kind: 'text',       // 'text' | 'image' | 'both'
      text: '',
      image: '',
      imageName: '',
      position: 'bottom-right',
      x: 97,
      y: 96,
      size: 24,           // 10..70
      opacity: 0.55,      // 0.05..1
      style: 'shadow',
      color: '#ffffff',
      rotation: 0,        // -45..45 deg
    },
  };
}

function isTransparentImage(src, name = '') {
  return /^data:image\/(png|webp|svg\+xml)/i.test(String(src || '')) || /\.(png|webp|svg)$/i.test(String(name || ''));
}

function loadSaved() {
  const base = defaultBranding();
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (typeof raw.showOnThumb === 'boolean') base.showOnThumb = raw.showOnThumb;
      if (raw.sponsor && typeof raw.sponsor === 'object') {
        Object.assign(base.sponsor, raw.sponsor);
        if (!SPONSOR_MOTION_KEYS.has(base.sponsor.motion)) base.sponsor.motion = 'static';
        base.sponsor.speed = clamp(Number(base.sponsor.speed) || 120, 20, 400);
        base.sponsor.gap = clamp(Number.isFinite(Number(raw.sponsor.gap)) ? Number(raw.sponsor.gap) : 60, 0, 400);
        // Auto-migrate previously saved PNG/WebP/SVG logos off the old dark 'glass' box default
        if (base.sponsor.mode === 'logo' && base.sponsor.style === 'glass' && !raw.sponsor.styleManual && isTransparentImage(base.sponsor.image, base.sponsor.imageName)) {
          base.sponsor.style = 'clean';
        }
      }
      if (raw.watermark && typeof raw.watermark === 'object') Object.assign(base.watermark, raw.watermark);
    }
  } catch { /* ignore */ }
  return base;
}

export const branding = loadSaved();

const imgCache = new Map(); // dataUrl -> { img, ready, w, h }
let onImageReadyCb = null;

function getLoadedImage(src) {
  if (!src) return null;
  let rec = imgCache.get(src);
  if (!rec) {
    rec = { img: null, ready: false, w: 0, h: 0 };
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        rec.ready = true;
        rec.w = img.naturalWidth || img.width || 100;
        rec.h = img.naturalHeight || img.height || 100;
        onImageReadyCb?.();
      };
      img.onerror = () => { rec.ready = false; };
      img.src = src;
      rec.img = img;
    }
    imgCache.set(src, rec);
  }
  return rec.ready && rec.img ? rec : null;
}

export function setCustomImageForTest(src, mockImg) {
  imgCache.set(src, { img: mockImg, ready: true, w: mockImg.width || 200, h: mockImg.height || 80 });
}

export function saveBranding() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(branding));
  } catch {
    // If localStorage quota is tight, keep in-memory session working cleanly
  }
}

// Compute box layout & draw Sponsor (Logo or Banner)
export function computeSponsorBox(W, H, sp, imgRec) {
  const u = min(W, H) / 720;
  const isBanner = sp.mode === 'banner';
  const ratio = imgRec && imgRec.h > 0 ? imgRec.w / imgRec.h : (isBanner ? 3.8 : 1.0);
  const pad = 18 * u;
  const labelText = (sp.label || '').trim();
  const labelPx = round(clamp((isBanner ? 15 : 14) * u * (0.75 + sp.size / 65), 11 * u, 24 * u));
  const labelH = labelText ? labelPx * 1.35 : 0;

  const isScroll = sp.motion && sp.motion !== 'static';
  let imgW = 0, imgH = 0;
  if (imgRec || !labelText) {
    if (isBanner) {
      const targetW = W * clamp(sp.size, 18, 96) / 100;
      const maxH = H * 0.24;
      imgW = targetW;
      imgH = imgW / max(1.2, ratio);
      if (imgH > maxH) { imgH = maxH; imgW = imgH * max(1.2, ratio); }
      imgW = min(imgW, W - pad * 2);
    } else {
      const target = min(W, H) * clamp(sp.size, 6, 55) / 100;
      if (ratio >= 1) { imgW = target * min(ratio, 2.4); imgH = imgW / ratio; }
      else { imgH = target; imgW = imgH * ratio; }
      const maxW = W * 0.48, maxH = H * 0.36;
      const sc = min(1, maxW / max(1, imgW), maxH / max(1, imgH));
      imgW *= sc; imgH *= sc;
    }
  }

  const innerPad = sp.style === 'clean' ? (labelH ? 6 * u : 0) : (isBanner ? 10 * u : 11 * u);
  const estLabelW = labelText ? labelText.length * labelPx * 0.62 + innerPad * 2 : 0;
  const maxLabelW = isScroll ? max(W * 1.4, estLabelW) : W * 0.65;
  const boxW = max(imgW + innerPad * 2, labelText ? min(maxLabelW, estLabelW) : 0);
  const boxH = imgH + labelH + innerPad * 2 + (imgH && labelH ? 4 * u : 0);
  const bx = pad + (clamp(sp.x, 0, 100) / 100) * max(0, W - pad * 2 - min(boxW, W - pad * 2));
  const by = pad + (clamp(sp.y, 0, 100) / 100) * max(0, H - pad * 2 - min(boxH, H - pad * 2));
  return { bx, by, boxW, boxH, imgW, imgH, innerPad, labelH, labelPx, labelText, u };
}

// Pure deterministic offset for continuous seamless Sponsor scrolling (LTR / RTL / TTB / BTT) across entire video!
export function computeSponsorScrollOffset(W, H, box, sp, t = 0) {
  const motion = sp?.motion || 'static';
  if (motion === 'static' || !SPONSOR_MOTION_KEYS.has(motion) || !Number.isFinite(Number(t))) {
    return { dx: 0, dy: 0 };
  }
  const u = box.u || min(W, H) / 720;
  const speedPx = clamp(Number(sp.speed) || 120, 20, 400) * u;
  const gapPx = clamp(Number.isFinite(Number(sp.gap)) ? Number(sp.gap) : 60, 0, 400) * u;
  const timeSec = max(0, Number(t) || 0);
  if (motion === 'ltr' || motion === 'rtl') {
    const span = max(1, W + box.boxW + gapPx);
    const travel = ((timeSec * speedPx) % span + span) % span;
    const x = motion === 'ltr' ? (-box.boxW + travel) : (W + gapPx - travel);
    return { dx: x - box.bx, dy: 0 };
  }
  const span = max(1, H + box.boxH + gapPx);
  const travel = ((timeSec * speedPx) % span + span) % span;
  const y = motion === 'ttb' ? (-box.boxH + travel) : (H + gapPx - travel);
  return { dx: 0, dy: y - box.by };
}

function drawRoundedPath(c, x, y, w, h, r) {
  const rr = min(r, w / 2, h / 2);
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, rr);
  else {
    c.moveTo(x + rr, y); c.lineTo(x + w - rr, y); c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr); c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h); c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr); c.quadraticCurveTo(x, y, x + rr, y); c.closePath();
  }
}

function drawSponsor(c, W, H, sp, meta = {}) {
  if (!sp?.enabled) return null;
  if (sp.showOn === 'scenes' && meta.kind && meta.kind !== 'scene') return null;
  if (sp.showOn === 'cards' && meta.kind === 'scene') return null;

  const imgRec = getLoadedImage(sp.image);
  const hasLabel = Boolean((sp.label || '').trim());
  if (!imgRec && !hasLabel) return null;

  const box = computeSponsorBox(W, H, sp, imgRec);
  const isThumb = meta.kind === 'thumb';
  const scrollOff = (!isThumb && sp.motion && sp.motion !== 'static')
    ? computeSponsorScrollOffset(W, H, box, sp, meta.t ?? 0)
    : { dx: 0, dy: 0 };
  const bx = box.bx + scrollOff.dx;
  const by = box.by + scrollOff.dy;
  const { boxW, boxH, imgW, imgH, innerPad, labelH, labelPx, labelText, u } = box;
  const rad = clamp(sp.radius ?? 12, 0, 32) * u;

  c.save();
  c.globalAlpha = clamp(sp.opacity ?? 0.92, 0.05, 1);

  // Card background according to Style
  if (sp.style !== 'clean') {
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.42)';
    c.shadowBlur = 14 * u;
    c.shadowOffsetY = 4 * u;
    drawRoundedPath(c, bx, by, boxW, boxH, rad);
    if (sp.style === 'glass') {
      c.fillStyle = 'rgba(20, 14, 28, 0.72)'; c.fill();
      c.shadowBlur = 0; c.strokeStyle = 'rgba(255, 255, 255, 0.24)'; c.lineWidth = 1.6 * u; c.stroke();
    } else if (sp.style === 'gold') {
      const g = c.createLinearGradient(bx, by, bx + boxW, by + boxH);
      g.addColorStop(0, 'rgba(34, 22, 42, 0.88)'); g.addColorStop(1, 'rgba(20, 14, 28, 0.92)');
      c.fillStyle = g; c.fill();
      c.shadowBlur = 0; c.strokeStyle = '#f3c94b'; c.lineWidth = 2.6 * u; c.stroke();
    } else if (sp.style === 'white') {
      c.fillStyle = 'rgba(255, 255, 255, 0.94)'; c.fill();
      c.shadowBlur = 0; c.strokeStyle = 'rgba(23, 16, 28, 0.16)'; c.lineWidth = 1.5 * u; c.stroke();
    } else if (sp.style === 'banner-bar') {
      const g = c.createLinearGradient(bx, by, bx + boxW, by);
      g.addColorStop(0, 'rgba(23, 16, 28, 0.90)'); g.addColorStop(0.5, 'rgba(42, 26, 52, 0.90)'); g.addColorStop(1, 'rgba(23, 16, 28, 0.90)');
      c.fillStyle = g; c.fill();
      c.shadowBlur = 0;
      c.fillStyle = '#f3c94b';
      c.fillRect(bx + rad * 0.4, by + boxH - 3.5 * u, max(0, boxW - rad * 0.8), 3.5 * u);
      c.strokeStyle = 'rgba(243, 201, 75, 0.45)'; c.lineWidth = 1.5 * u; c.stroke();
    } else if (sp.style === 'neon') {
      c.fillStyle = 'rgba(18, 12, 28, 0.82)'; c.fill();
      c.shadowColor = 'rgba(243, 201, 75, 0.65)'; c.shadowBlur = 18 * u;
      const ng = c.createLinearGradient(bx, by, bx + boxW, by + boxH);
      ng.addColorStop(0, '#f3c94b'); ng.addColorStop(0.5, '#ff7a8a'); ng.addColorStop(1, '#7ce8ff');
      c.strokeStyle = ng; c.lineWidth = 2.8 * u; c.stroke();
    }
    c.restore();
  }

  // Optional label ("ឧបត្ថម្ភដោយ")
  let curY = by + innerPad;
  if (labelText) {
    c.font = `700 ${labelPx}px "Kantumruy Pro", "Noto Sans Khmer", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'top';
    const lx = bx + boxW / 2;
    if (sp.style === 'clean') {
      c.lineJoin = 'round'; c.lineWidth = labelPx * 0.26; c.strokeStyle = 'rgba(18,12,24,0.9)';
      c.strokeText(labelText, lx, curY);
      c.fillStyle = '#f3c94b';
    } else if (sp.style === 'white') {
      c.fillStyle = '#33243e';
    } else {
      c.fillStyle = '#f3c94b';
    }
    c.fillText(labelText, lx, curY);
    curY += labelH + 4 * u;
  }

  // Sponsor image (Logo or Banner)
  if (imgRec) {
    const ix = bx + (boxW - imgW) / 2;
    c.save();
    if (sp.style === 'clean') {
      c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10 * u; c.shadowOffsetY = 3 * u;
    } else if (rad > 1) {
      // Only clip inside a rounded rect when using a framed card style; never crop transparent PNG logo edges!
      drawRoundedPath(c, ix, curY, imgW, imgH, max(2, rad - innerPad * 0.4));
      c.clip();
    }
    c.drawImage(imgRec.img, ix, curY, imgW, imgH);
    c.restore();
  }
  c.restore();
  return { x: bx, y: by, w: boxW, h: boxH };
}

// Compute box layout & draw Watermark (Text, Image, or Both; plus Tiled Diagonal mode)
function drawWatermarkUnit(c, wm, imgRec, u) {
  const px = clamp(wm.size ?? 24, 10, 72) * u;
  const showImg = (wm.kind === 'image' || wm.kind === 'both') && imgRec;
  const showTxt = (wm.kind === 'text' || wm.kind === 'both') && (wm.text || '').trim();
  const txt = (wm.text || '').trim();
  const font = `700 ${px}px "Kantumruy Pro", "Noto Sans Khmer", sans-serif`;
  c.font = font;
  const textW = showTxt ? c.measureText(txt).width : 0;
  const ratio = imgRec && imgRec.h > 0 ? imgRec.w / imgRec.h : 1;
  const imgH = showImg ? (showTxt ? px * 1.35 : px * 2.1) : 0;
  const imgW = showImg ? imgH * clamp(ratio, 0.4, 3.2) : 0;
  const gap = showImg && showTxt ? px * 0.35 : 0;
  const padX = wm.style === 'pill' || wm.style === 'gold' ? px * 0.55 : 4 * u;
  const padY = wm.style === 'pill' || wm.style === 'gold' ? px * 0.3 : 2 * u;
  const w = imgW + gap + textW + padX * 2;
  const h = max(imgH, showTxt ? px * 1.25 : 0) + padY * 2;

  const drawAtOrigin = () => {
    const x0 = -w / 2, y0 = -h / 2;
    if (wm.style === 'pill') {
      drawRoundedPath(c, x0, y0, w, h, h / 2);
      c.fillStyle = 'rgba(20, 14, 28, 0.65)'; c.fill();
      c.strokeStyle = 'rgba(255, 255, 255, 0.22)'; c.lineWidth = 1.4 * u; c.stroke();
    } else if (wm.style === 'gold') {
      drawRoundedPath(c, x0, y0, w, h, 10 * u);
      c.fillStyle = 'rgba(23, 16, 28, 0.72)'; c.fill();
      c.strokeStyle = '#f3c94b'; c.lineWidth = 2 * u; c.stroke();
    }

    let cx = x0 + padX;
    if (showImg) {
      c.save();
      if (wm.style === 'shadow') { c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 6 * u; }
      c.drawImage(imgRec.img, cx, -imgH / 2, imgW, imgH);
      c.restore();
      cx += imgW + gap;
    }
    if (showTxt) {
      c.font = font;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      const fillCol = wm.style === 'gold' ? '#f3c94b' : (wm.color || '#ffffff');
      if (wm.style === 'outline' || wm.style === 'gold') {
        c.lineJoin = 'round'; c.lineWidth = px * 0.24; c.strokeStyle = 'rgba(20, 14, 28, 0.92)';
        c.strokeText(txt, cx, 1 * u);
        c.fillStyle = fillCol;
        c.fillText(txt, cx, 1 * u);
      } else if (wm.style === 'emboss') {
        c.fillStyle = 'rgba(0, 0, 0, 0.35)'; c.fillText(txt, cx + 1.5 * u, 2.5 * u);
        c.fillStyle = 'rgba(255, 255, 255, 0.78)'; c.fillText(txt, cx, 1 * u);
      } else {
        c.save();
        c.shadowColor = 'rgba(0, 0, 0, 0.65)'; c.shadowBlur = 8 * u; c.shadowOffsetY = 2 * u;
        c.fillStyle = fillCol;
        c.fillText(txt, cx, 1 * u);
        c.restore();
      }
    }
  };
  return { w, h, drawAtOrigin };
}

function drawWatermark(c, W, H, wm) {
  if (!wm?.enabled) return null;
  const imgRec = getLoadedImage(wm.image);
  const showImg = (wm.kind === 'image' || wm.kind === 'both') && imgRec;
  const showTxt = (wm.kind === 'text' || wm.kind === 'both') && Boolean((wm.text || '').trim());
  if (!showImg && !showTxt) return null;

  const u = min(W, H) / 720;
  const unit = drawWatermarkUnit(c, wm, imgRec, u);
  const deg = wm.style === 'diagonal' && !wm.rotation ? -28 : (wm.rotation || 0);
  const rad = (deg * PI) / 180;

  c.save();
  c.globalAlpha = clamp(wm.opacity ?? 0.55, 0.05, 1);

  if (wm.position === 'tile') {
    const tileAng = ((wm.rotation || -28) * PI) / 180;
    const stepX = max(unit.w * 1.65, 220 * u);
    const stepY = max(unit.h * 3.2, 160 * u);
    c.save();
    c.translate(W / 2, H / 2);
    c.rotate(tileAng);
    const span = Math.hypot(W, H) * 0.7;
    for (let yy = -span; yy <= span; yy += stepY) {
      const rowShift = (Math.round(yy / stepY) % 2) * (stepX * 0.5);
      for (let xx = -span; xx <= span; xx += stepX) {
        c.save(); c.translate(xx + rowShift, yy); unit.drawAtOrigin(); c.restore();
      }
    }
    c.restore();
    c.restore();
    return { x: 0, y: 0, w: W, h: H, tiled: true };
  }

  const pad = 18 * u;
  const bx = pad + (clamp(wm.x, 0, 100) / 100) * max(0, W - pad * 2 - unit.w);
  const by = pad + (clamp(wm.y, 0, 100) / 100) * max(0, H - pad * 2 - unit.h);
  c.translate(bx + unit.w / 2, by + unit.h / 2);
  if (rad) c.rotate(rad);
  unit.drawAtOrigin();
  c.restore();
  return { x: bx, y: by, w: unit.w, h: unit.h };
}

let _wmLayerCache = { key: '', canvas: null, box: null };
let _spLayerCache = { key: '', canvas: null, box: null };

function canCacheLayer() {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

function getCachedLayer(slot, key, W, H, px, drawFn) {
  if (!canCacheLayer()) return null;
  const cw = Math.max(1, Math.round(W * px));
  const ch = Math.max(1, Math.round(H * px));
  if (slot.key === key && slot.canvas && slot.canvas.width === cw && slot.canvas.height === ch) {
    return slot;
  }
  const off = slot.canvas || document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const oc = off.getContext('2d');
  if (!oc) return null;
  oc.setTransform(px, 0, 0, px, 0, 0);
  oc.clearRect(0, 0, W, H);
  const box = drawFn(oc);
  slot.key = key;
  slot.canvas = off;
  slot.box = box;
  return slot;
}

function fastImgSig(src, imgRec) {
  const s = String(src || '');
  return `${s.length}:${s.slice(0, 24)}:${s.slice(-24)}:${imgRec ? `${imgRec.w}x${imgRec.h}` : '0'}`;
}

export function drawBrandingOverlay(c, W, H, meta = {}) {
  const px = Math.max(0.5, Math.min(3, meta.px || (c.getTransform?.().a) || 1));
  const wm = branding.watermark;
  const sp = branding.sponsor;
  let wmBox = null;
  let spBox = null;

  if (wm?.enabled) {
    const imgRec = getLoadedImage(wm.image);
    const wmKey = `${W}x${H}@${px}|${wm.kind}|${wm.text}|${wm.position}|${wm.x}|${wm.y}|${wm.size}|${wm.opacity}|${wm.style}|${wm.color}|${wm.rotation}|${fastImgSig(wm.image, imgRec)}`;
    const cached = getCachedLayer(_wmLayerCache, wmKey, W, H, px, oc => drawWatermark(oc, W, H, wm));
    if (cached) {
      if (cached.box) c.drawImage(cached.canvas, 0, 0, W, H);
      wmBox = cached.box;
    } else {
      wmBox = drawWatermark(c, W, H, wm);
    }
  } else if (_wmLayerCache.canvas) {
    _wmLayerCache.canvas.width = 0; _wmLayerCache.canvas.height = 0; _wmLayerCache = { key: '', canvas: null, box: null };
  }

  if (sp?.enabled) {
    const kind = meta.kind || 'scene';
    const isScrolling = kind !== 'thumb' && sp.motion && sp.motion !== 'static';
    if (isScrolling) {
      // Direct translate render for looping LTR/RTL/TTB/BTT so wide banners/text never clip at canvas edges!
      spBox = drawSponsor(c, W, H, sp, meta);
    } else {
      const imgRec = getLoadedImage(sp.image);
      const spKey = `${W}x${H}@${px}|${kind}|${sp.mode}|${sp.label}|${sp.position}|${sp.x}|${sp.y}|${sp.size}|${sp.opacity}|${sp.style}|${sp.radius}|${sp.showOn}|${fastImgSig(sp.image, imgRec)}`;
      const cached = getCachedLayer(_spLayerCache, spKey, W, H, px, oc => drawSponsor(oc, W, H, sp, { ...meta, t: 0 }));
      if (cached) {
        if (cached.box) c.drawImage(cached.canvas, 0, 0, W, H);
        spBox = cached.box;
      } else {
        spBox = drawSponsor(c, W, H, sp, meta);
      }
    }
  } else if (_spLayerCache.canvas) {
    _spLayerCache.canvas.width = 0; _spLayerCache.canvas.height = 0; _spLayerCache = { key: '', canvas: null, box: null };
  }

  return { spBox, wmBox };
}

// ---------- Hook Stage.prototype.draw (Live Preview + MP4 Export!) ----------
let stageHooked = false;
export function installBrandingStageHook() {
  if (stageHooked) return;
  stageHooked = true;
  const origDraw = Stage.prototype.draw;
  Stage.prototype.draw = function (tl, t, opts = {}) {
    const sg = origDraw.call(this, tl, t, opts);
    if (!opts?.plain && (branding.sponsor.enabled || branding.watermark.enabled)) {
      const c = this.c;
      c.save();
      c.setTransform(this.px, 0, 0, this.px, 0, 0);
      drawBrandingOverlay(c, this.W, this.H, { kind: sg?.kind || 'scene', t, px: this.px });
      c.restore();
    }
    return sg;
  };
}

// ---------- Image Upload Helper (preserves PNG alpha, caps size safely for localStorage) ----------
function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('អានឯកសាររូបភាពមិនបាន'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('ឯកសារនេះមិនមែនជារូបភាពត្រឹមត្រូវទេ'));
      img.onload = () => {
        const nw = img.naturalWidth || img.width || 200;
        const nh = img.naturalHeight || img.height || 200;
        // Keep small PNG/WebP/SVG verbatim; resize oversized images to max 1400px for smooth localStorage & export
        if (dataUrl.length <= 700_000 && nw <= 1400 && nh <= 1400) {
          resolve({ dataUrl, w: nw, h: nh });
          return;
        }
        const sc = min(1, 1400 / max(nw, nh));
        const cv = document.createElement('canvas');
        cv.width = max(1, round(nw * sc));
        cv.height = max(1, round(nh * sc));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        const out = cv.toDataURL('image/png');
        resolve({ dataUrl: out, w: cv.width, h: cv.height });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// ---------- Interactive Modal & Setup Panel UI ----------
let hooks = null;
let modal = null;
let activeTab = 'sponsor';
let lastBoxes = { spBox: null, wmBox: null };

function notifyStudio() {
  saveBranding();
  updateStatusUI();
  hooks?.paint?.();
  if (modal?.open) drawPreview();
}

function updateStatusUI() {
  const spOn = branding.sponsor.enabled && (branding.sponsor.image || branding.sponsor.label);
  const wmOn = branding.watermark.enabled && (branding.watermark.text || branding.watermark.image);
  const cnt = (spOn ? 1 : 0) + (wmOn ? 1 : 0);
  const hdr = $('brandingBtn');
  if (hdr) {
    hdr.textContent = cnt ? `🏷️ Sponsor & Watermark (${cnt})` : '🏷️ Sponsor & Watermark';
    hdr.classList.toggle('brd-active', cnt > 0);
  }
  const side = $('brdSideStatus');
  if (side) {
    const parts = [];
    if (spOn) parts.push(`Sponsor (${branding.sponsor.mode === 'banner' ? 'Banner' : 'Logo'})`);
    if (wmOn) parts.push('Watermark');
    side.textContent = parts.length ? `កំពុងបើក៖ ${parts.join(' + ')}` : 'មិនទាន់ដាក់ Sponsor ឬ Watermark ទេ';
  }
}

function previewRatio() {
  return window.studio?.set?.ratio || '16:9';
}

let previewRaf = 0;
let previewStartMs = 0;

function stopPreviewLoop() {
  if (previewRaf) {
    cancelAnimationFrame(previewRaf);
    previewRaf = 0;
  }
}

function drawPreview(tOverride = null) {
  const cv = $('brdPreview');
  if (!cv) return;
  const ratio = previewRatio();
  const [W, H] = SIZES[ratio] || SIZES['16:9'];
  const maxW = 460, maxH = 380;
  const sc = min(maxW / W, maxH / H);
  cv.width = round(W * sc);
  cv.height = round(H * sc);
  const c = cv.getContext('2d');
  c.setTransform(sc, 0, 0, sc, 0, 0);

  // Mirror current studio stage canvas behind overlays so user sees exact real positioning!
  const mainStage = $('stage');
  if (mainStage && mainStage.width > 0 && mainStage.height > 0) {
    c.drawImage(mainStage, 0, 0, W, H);
  } else {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#3a6ea5'); g.addColorStop(0.65, '#86c5da'); g.addColorStop(0.65, '#6aa655'); g.addColorStop(1, '#4b7a3f');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  // Subtle subtitle safe-zone hint line at bottom
  c.save();
  c.strokeStyle = 'rgba(255,255,255,0.16)'; c.setLineDash([6, 6]); c.lineWidth = 2;
  c.strokeRect(16, 16, W - 32, H - 32);
  c.restore();

  const motionOn = branding.sponsor.enabled && branding.sponsor.motion && branding.sponsor.motion !== 'static';
  const prevT = tOverride !== null ? tOverride : (motionOn ? max(0, (performance.now() - previewStartMs) / 1000) : 0);
  lastBoxes = drawBrandingOverlay(c, W, H, { kind: 'scene', t: prevT });
  // Highlight currently edited element with subtle dashed gold selection box
  const activeBox = activeTab === 'sponsor' ? lastBoxes.spBox : (lastBoxes.wmBox && !lastBoxes.wmBox.tiled ? lastBoxes.wmBox : null);
  if (activeBox) {
    c.save();
    c.strokeStyle = 'rgba(243, 201, 75, 0.9)'; c.lineWidth = 3; c.setLineDash([8, 6]);
    c.strokeRect(activeBox.x - 3, activeBox.y - 3, activeBox.w + 6, activeBox.h + 6);
    c.restore();
  }

  // Run lightweight preview animation loop ONLY while modal is open & Sponsor scrolling is active
  if (modal?.open && motionOn) {
    if (!previewStartMs) previewStartMs = performance.now();
    if (!previewRaf) {
      previewRaf = requestAnimationFrame(() => {
        previewRaf = 0;
        if (modal?.open && branding.sponsor.enabled && branding.sponsor.motion !== 'static') {
          drawPreview();
        }
      });
    }
  } else {
    stopPreviewLoop();
    previewStartMs = 0;
  }
}

function wireDragOnPreview(cv) {
  let dragging = null;
  const toStage = e => {
    const rect = cv.getBoundingClientRect();
    const [W, H] = SIZES[previewRatio()] || SIZES['16:9'];
    return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H, W, H };
  };
  const hit = (pt, b) => b && !b.tiled && pt.x >= b.x - 12 && pt.x <= b.x + b.w + 12 && pt.y >= b.y - 12 && pt.y <= b.y + b.h + 12;

  cv.onpointerdown = e => {
    const pt = toStage(e);
    if (activeTab === 'sponsor' && hit(pt, lastBoxes.spBox)) dragging = 'sponsor';
    else if (activeTab === 'watermark' && hit(pt, lastBoxes.wmBox)) dragging = 'watermark';
    else if (hit(pt, lastBoxes.spBox)) { dragging = 'sponsor'; switchTab('sponsor'); }
    else if (hit(pt, lastBoxes.wmBox)) { dragging = 'watermark'; switchTab('watermark'); }
    else dragging = activeTab;
    cv.setPointerCapture?.(e.pointerId);
    moveTo(pt);
  };
  const moveTo = pt => {
    if (!dragging) return;
    const pctX = round(clamp((pt.x / pt.W) * 100, 0, 100));
    const pctY = round(clamp((pt.y / pt.H) * 100, 0, 100));
    if (dragging === 'sponsor') {
      branding.sponsor.x = pctX; branding.sponsor.y = pctY; branding.sponsor.position = 'custom';
    } else {
      if (branding.watermark.position === 'tile') branding.watermark.position = 'custom';
      branding.watermark.x = pctX; branding.watermark.y = pctY; branding.watermark.position = 'custom';
    }
    syncForm();
    notifyStudio();
  };
  cv.onpointermove = e => { if (dragging) moveTo(toStage(e)); };
  cv.onpointerup = cv.onpointercancel = () => { dragging = null; };
}

function switchTab(t) {
  activeTab = t;
  $('brdTabs').replaceChildren(...[
    ['sponsor', '📢 Sponsor (Logo / Banner)'],
    ['watermark', '💧 Watermark'],
  ].map(([k, label]) => {
    const b = el('button', { type: 'button', textContent: label, onclick: () => switchTab(k) });
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(activeTab === k));
    return b;
  }));
  $('brdTabSponsor').hidden = t !== 'sponsor';
  $('brdTabWatermark').hidden = t !== 'watermark';
  drawPreview();
}

function syncForm() {
  if (!modal) return;
  const sp = branding.sponsor, wm = branding.watermark;

  $('brdSpOn').checked = Boolean(sp.enabled);
  $('brdSpModeLogo').setAttribute('aria-checked', String(sp.mode === 'logo'));
  $('brdSpModeBanner').setAttribute('aria-checked', String(sp.mode === 'banner'));
  $('brdSpImgInfo').textContent = sp.image ? (sp.imageName || 'បានដាក់រូបភាពរួចរាល់') : 'មិនទាន់ជ្រើសរូបភាព Logo ឬ Banner ទេ';
  $('brdSpClear').hidden = !sp.image;
  $('brdSpLabel').value = sp.label || '';
  $('brdSpX').value = sp.x; $('brdSpXVal').textContent = `${round(sp.x)}%`;
  $('brdSpY').value = sp.y; $('brdSpYVal').textContent = `${round(sp.y)}%`;
  $('brdSpSize').min = sp.mode === 'banner' ? '18' : '6';
  $('brdSpSize').max = sp.mode === 'banner' ? '96' : '55';
  $('brdSpSize').value = sp.size; $('brdSpSizeVal').textContent = `${round(sp.size)}%`;
  $('brdSpOp').value = round((sp.opacity ?? 0.92) * 100); $('brdSpOpVal').textContent = `${round((sp.opacity ?? 0.92) * 100)}%`;
  $('brdSpRad').value = sp.radius ?? 12; $('brdSpRadVal').textContent = `${round(sp.radius ?? 12)}px`;
  $('brdSpStyle').value = sp.style || 'clean';
  $('brdSpShowOn').value = sp.showOn || 'all';
  if ($('brdSpMotion')) $('brdSpMotion').value = SPONSOR_MOTION_KEYS.has(sp.motion) ? sp.motion : 'static';
  if ($('brdSpSpeed')) { $('brdSpSpeed').value = round(sp.speed ?? 120); $('brdSpSpeedVal').textContent = `${round(sp.speed ?? 120)} px/s`; }
  if ($('brdSpGap')) { $('brdSpGap').value = round(sp.gap ?? 60); $('brdSpGapVal').textContent = `${round(sp.gap ?? 60)} px`; }
  if ($('brdSpMotionOpts')) $('brdSpMotionOpts').hidden = !sp.motion || sp.motion === 'static';
  for (const b of $('brdSpPosGrid').children) b.setAttribute('aria-pressed', String(b.dataset.pos === sp.position));

  $('brdWmOn').checked = Boolean(wm.enabled);
  for (const b of $('brdWmKind').children) b.setAttribute('aria-checked', String(b.dataset.kind === wm.kind));
  $('brdWmText').value = wm.text || '';
  $('brdWmImgInfo').textContent = wm.image ? (wm.imageName || 'បានដាក់ឡូហ្គោ Watermark រួចរាល់') : 'មិនទាន់ជ្រើសរូបភាព Watermark ទេ';
  $('brdWmClear').hidden = !wm.image;
  $('brdWmX').value = wm.x; $('brdWmXVal').textContent = `${round(wm.x)}%`;
  $('brdWmY').value = wm.y; $('brdWmYVal').textContent = `${round(wm.y)}%`;
  $('brdWmSize').value = wm.size; $('brdWmSizeVal').textContent = `${round(wm.size)}`;
  $('brdWmOp').value = round((wm.opacity ?? 0.55) * 100); $('brdWmOpVal').textContent = `${round((wm.opacity ?? 0.55) * 100)}%`;
  $('brdWmRot').value = wm.rotation ?? 0; $('brdWmRotVal').textContent = `${round(wm.rotation ?? 0)}°`;
  $('brdWmStyle').value = wm.style || 'shadow';
  for (const b of $('brdWmPosGrid').children) b.setAttribute('aria-pressed', String(b.dataset.pos === wm.position));
  for (const b of $('brdWmColors').children) b.setAttribute('aria-pressed', String(b.dataset.hex === wm.color));

  $('brdThumbOn').checked = Boolean(branding.showOnThumb);
}

function ensureModal() {
  if (modal) return modal;
  modal = el('dialog', { id: 'brandingBox' });
  modal.innerHTML = `
    <form method="dialog">
      <div class="brd-head">
        <h2>🏷️ ដាក់ Sponsor (Logo / Banner) និង Watermark</h2>
        <button type="button" id="brdClose" class="plain">បិទ</button>
      </div>
      <div class="brd-layout">
        <div class="brd-preview-col">
          <div class="brd-preview-wrap"><canvas id="brdPreview"></canvas></div>
          <p class="hint" style="margin:0;text-align:center">💡 អ្នកអាច <strong>អូស (Drag)</strong> រូប Sponsor ឬ Watermark ផ្ទាល់លើអេក្រង់ខាងលើ ដើម្បីប្តូរទីតាំងភ្លាមៗ! នឹងជាប់ទាំងពេលចាក់មើល និង Export វីដេអូ MP4។</p>
          <div class="brd-foot-row">
            <label class="brd-chk"><input type="checkbox" id="brdThumbOn"> ដាក់លើ Thumbnail ផង</label>
            <button type="button" id="brdReset" class="link">កំណត់ដើមវិញ</button>
          </div>
        </div>

        <div class="brd-ctrl-col">
          <div class="seg" id="brdTabs" role="radiogroup"></div>

          <!-- TAB 1: SPONSOR -->
          <div id="brdTabSponsor" class="brd-panel">
            <label class="brd-chk brd-toggle"><input type="checkbox" id="brdSpOn"> <strong>បើកបង្ហាញ Sponsor លើវីដេអូ</strong></label>

            <div class="brd-row">
              <span>ប្រភេទ Sponsor</span>
              <div class="seg" role="radiogroup">
                <button type="button" id="brdSpModeLogo" role="radio">🖼️ Logo</button>
                <button type="button" id="brdSpModeBanner" role="radio">🎞️ Banner</button>
              </div>
            </div>

            <div class="brd-upload">
              <button type="button" id="brdSpPick" class="gold">📁 ជ្រើសរូបភាព Logo / Banner</button>
              <button type="button" id="brdSpClear" class="plain" hidden>ដករូបចេញ</button>
              <span id="brdSpImgInfo" class="hint"></span>
              <input type="file" id="brdSpFile" accept="image/*" hidden>
            </div>

            <label class="brd-row"><span>ពាក្យភ្ជាប់ / អក្សររត់</span><input type="text" id="brdSpLabel" maxlength="160" placeholder="ឧ. ឧបត្ថម្ភដោយ / Sponsored by · លេខទូរស័ព្ទ..."></label>

            <label class="brd-row"><span>ចលនា Sponsor (Motion)</span><select id="brdSpMotion"></select></label>
            <div id="brdSpMotionOpts" class="brd-sliders" hidden>
              <label><span>ល្បឿនរត់ (Speed)</span><input type="range" id="brdSpSpeed" min="20" max="400" step="5"><output id="brdSpSpeedVal"></output></label>
              <label><span>ចន្លោះ Loop (Gap)</span><input type="range" id="brdSpGap" min="0" max="400" step="10"><output id="brdSpGapVal"></output></label>
            </div>

            <div class="brd-block">
              <span class="brd-lbl">ទីតាំង Sponsor</span>
              <div id="brdSpPosGrid" class="brd-pos-grid"></div>
            </div>

            <div class="brd-sliders">
              <label><span>ឆ្វេង ↔ ស្តាំ</span><input type="range" id="brdSpX" min="0" max="100" step="1"><output id="brdSpXVal"></output></label>
              <label><span>លើ ↕ ក្រោម</span><input type="range" id="brdSpY" min="0" max="100" step="1"><output id="brdSpYVal"></output></label>
              <label><span>ទំហំ</span><input type="range" id="brdSpSize" min="6" max="55" step="1"><output id="brdSpSizeVal"></output></label>
              <label><span>កម្រិតភាពច្បាស់</span><input type="range" id="brdSpOp" min="5" max="100" step="1"><output id="brdSpOpVal"></output></label>
              <label><span>កោងជ្រុង</span><input type="range" id="brdSpRad" min="0" max="32" step="1"><output id="brdSpRadVal"></output></label>
            </div>

            <label class="brd-row"><span>រចនាប័ទ្ម (Style)</span><select id="brdSpStyle"></select></label>
            <label class="brd-row"><span>បង្ហាញលើ</span>
              <select id="brdSpShowOn">
                <option value="all">វីដេអូទាំងមូល</option>
                <option value="scenes">តែក្នុងសាច់រឿង (មិនដាក់លើចំណងជើង)</option>
                <option value="cards">តែក្បាល និងចុងវីដេអូ</option>
              </select>
            </label>
          </div>

          <!-- TAB 2: WATERMARK -->
          <div id="brdTabWatermark" class="brd-panel" hidden>
            <label class="brd-chk brd-toggle"><input type="checkbox" id="brdWmOn"> <strong>បើកបង្ហាញ Watermark លើវីដេអូ</strong></label>

            <div class="brd-row">
              <span>ប្រភេទ</span>
              <div class="seg" id="brdWmKind" role="radiogroup">
                <button type="button" data-kind="text" role="radio">អក្សរ</button>
                <button type="button" data-kind="image" role="radio">រូបភាព</button>
                <button type="button" data-kind="both" role="radio">រូប + អក្សរ</button>
              </div>
            </div>

            <label class="brd-row"><span>អក្សរ Watermark</span><input type="text" id="brdWmText" maxlength="60" placeholder="ឧ. @MyKhmerChannel"></label>

            <div class="brd-upload">
              <button type="button" id="brdWmPick">🖼️ ជ្រើសរូបភាព Watermark</button>
              <button type="button" id="brdWmClear" class="plain" hidden>ដករូបចេញ</button>
              <span id="brdWmImgInfo" class="hint"></span>
              <input type="file" id="brdWmFile" accept="image/*" hidden>
            </div>

            <div class="brd-block">
              <span class="brd-lbl">ទីតាំង Watermark</span>
              <div id="brdWmPosGrid" class="brd-pos-grid brd-pos-4"></div>
            </div>

            <div class="brd-sliders">
              <label><span>ឆ្វេង ↔ ស្តាំ</span><input type="range" id="brdWmX" min="0" max="100" step="1"><output id="brdWmXVal"></output></label>
              <label><span>លើ ↕ ក្រោម</span><input type="range" id="brdWmY" min="0" max="100" step="1"><output id="brdWmYVal"></output></label>
              <label><span>ទំហំ</span><input type="range" id="brdWmSize" min="10" max="70" step="1"><output id="brdWmSizeVal"></output></label>
              <label><span>កម្រិតភាពច្បាស់</span><input type="range" id="brdWmOp" min="5" max="100" step="1"><output id="brdWmOpVal"></output></label>
              <label><span>មុំបង្វិល</span><input type="range" id="brdWmRot" min="-45" max="45" step="1"><output id="brdWmRotVal"></output></label>
            </div>

            <div class="brd-row"><span>ពណ៌អក្សរ</span><div id="brdWmColors" class="brd-colors"></div></div>
            <label class="brd-row"><span>រចនាប័ទ្ម (Style)</span><select id="brdWmStyle"></select></label>
          </div>

          <p id="brdMsg" class="hint" role="alert" style="margin:0;color:#ff9494"></p>
        </div>
      </div>
    </form>
  `;
  document.body.append(modal);

  // Populate dropdowns & preset buttons
  $('brdSpStyle').replaceChildren(...SPONSOR_STYLES.map(s => el('option', { value: s.key, textContent: s.km })));
  $('brdSpMotion').replaceChildren(...SPONSOR_MOTIONS.map(m => el('option', { value: m.key, textContent: m.km })));
  $('brdWmStyle').replaceChildren(...WATERMARK_STYLES.map(s => el('option', { value: s.key, textContent: s.km })));

  $('brdSpPosGrid').replaceChildren(...POS_PRESETS_SPONSOR.map(p => {
    const b = el('button', { type: 'button', textContent: p.km, onclick: () => { branding.sponsor.position = p.key; branding.sponsor.x = p.x; branding.sponsor.y = p.y; syncForm(); notifyStudio(); } });
    b.dataset.pos = p.key; return b;
  }));
  $('brdWmPosGrid').replaceChildren(...POS_PRESETS_WATERMARK.map(p => {
    const b = el('button', { type: 'button', textContent: p.km, onclick: () => { branding.watermark.position = p.key; branding.watermark.x = p.x; branding.watermark.y = p.y; syncForm(); notifyStudio(); } });
    b.dataset.pos = p.key; return b;
  }));
  $('brdWmColors').replaceChildren(...WM_COLORS.map(c => {
    const b = el('button', { type: 'button', title: c.km, className: 'brd-swatch', onclick: () => { branding.watermark.color = c.hex; syncForm(); notifyStudio(); } });
    b.dataset.hex = c.hex; b.style.background = c.hex; return b;
  }));

  // Sponsor handlers
  $('brdClose').onclick = () => { stopPreviewLoop(); modal.close(); };
  modal.addEventListener('close', stopPreviewLoop);
  $('brdSpOn').onchange = e => { branding.sponsor.enabled = e.target.checked; notifyStudio(); };
  $('brdSpModeLogo').onclick = () => {
    branding.sponsor.mode = 'logo';
    branding.sponsor.size = clamp(branding.sponsor.size, 6, 55);
    if (branding.sponsor.size > 36) branding.sponsor.size = 20;
    if (!branding.sponsor.styleManual && isTransparentImage(branding.sponsor.image, branding.sponsor.imageName)) branding.sponsor.style = 'clean';
    syncForm(); notifyStudio();
  };
  $('brdSpModeBanner').onclick = () => { branding.sponsor.mode = 'banner'; if (branding.sponsor.size < 30) branding.sponsor.size = 56; if (branding.sponsor.style === 'clean') branding.sponsor.style = 'banner-bar'; syncForm(); notifyStudio(); };
  $('brdSpPick').onclick = () => $('brdSpFile').click();
  $('brdSpFile').onchange = async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    $('brdMsg').textContent = '';
    try {
      const { dataUrl, w, h } = await readImageFile(f);
      branding.sponsor.image = dataUrl;
      branding.sponsor.imageName = f.name;
      branding.sponsor.enabled = true;
      if (w / max(1, h) >= 2.2) {
        branding.sponsor.mode = 'banner'; branding.sponsor.size = 58; branding.sponsor.position = 'bottom-center'; branding.sponsor.x = 50; branding.sponsor.y = 96;
        if (isTransparentImage(dataUrl, f.name)) { branding.sponsor.style = 'clean'; branding.sponsor.styleManual = false; }
      } else {
        branding.sponsor.mode = 'logo'; branding.sponsor.size = 20;
        if (isTransparentImage(dataUrl, f.name)) { branding.sponsor.style = 'clean'; branding.sponsor.styleManual = false; }
      }
      getLoadedImage(dataUrl);
      syncForm(); notifyStudio();
    } catch (err) { $('brdMsg').textContent = err.message; }
  };
  $('brdSpClear').onclick = () => { branding.sponsor.image = ''; branding.sponsor.imageName = ''; syncForm(); notifyStudio(); };
  $('brdSpLabel').oninput = e => { branding.sponsor.label = e.target.value; if (e.target.value.trim()) branding.sponsor.enabled = true; syncForm(); notifyStudio(); };
  $('brdSpX').oninput = e => { branding.sponsor.x = +e.target.value; branding.sponsor.position = 'custom'; syncForm(); notifyStudio(); };
  $('brdSpY').oninput = e => { branding.sponsor.y = +e.target.value; branding.sponsor.position = 'custom'; syncForm(); notifyStudio(); };
  $('brdSpSize').oninput = e => { branding.sponsor.size = +e.target.value; syncForm(); notifyStudio(); };
  $('brdSpOp').oninput = e => { branding.sponsor.opacity = +e.target.value / 100; syncForm(); notifyStudio(); };
  $('brdSpRad').oninput = e => { branding.sponsor.radius = +e.target.value; syncForm(); notifyStudio(); };
  $('brdSpStyle').onchange = e => { branding.sponsor.style = e.target.value; branding.sponsor.styleManual = true; notifyStudio(); };
  $('brdSpShowOn').onchange = e => { branding.sponsor.showOn = e.target.value; notifyStudio(); };
  $('brdSpMotion').onchange = e => { branding.sponsor.motion = e.target.value; previewStartMs = performance.now(); syncForm(); notifyStudio(); };
  $('brdSpSpeed').oninput = e => { branding.sponsor.speed = +e.target.value; syncForm(); notifyStudio(); };
  $('brdSpGap').oninput = e => { branding.sponsor.gap = +e.target.value; syncForm(); notifyStudio(); };

  // Watermark handlers
  $('brdWmOn').onchange = e => { branding.watermark.enabled = e.target.checked; notifyStudio(); };
  for (const b of $('brdWmKind').children) b.onclick = () => { branding.watermark.kind = b.dataset.kind; syncForm(); notifyStudio(); };
  $('brdWmText').oninput = e => { branding.watermark.text = e.target.value; if (e.target.value.trim()) branding.watermark.enabled = true; syncForm(); notifyStudio(); };
  $('brdWmPick').onclick = () => $('brdWmFile').click();
  $('brdWmFile').onchange = async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    $('brdMsg').textContent = '';
    try {
      const { dataUrl } = await readImageFile(f);
      branding.watermark.image = dataUrl;
      branding.watermark.imageName = f.name;
      branding.watermark.enabled = true;
      if (branding.watermark.kind === 'text') branding.watermark.kind = branding.watermark.text.trim() ? 'both' : 'image';
      getLoadedImage(dataUrl);
      syncForm(); notifyStudio();
    } catch (err) { $('brdMsg').textContent = err.message; }
  };
  $('brdWmClear').onclick = () => { branding.watermark.image = ''; branding.watermark.imageName = ''; syncForm(); notifyStudio(); };
  $('brdWmX').oninput = e => { branding.watermark.x = +e.target.value; branding.watermark.position = 'custom'; syncForm(); notifyStudio(); };
  $('brdWmY').oninput = e => { branding.watermark.y = +e.target.value; branding.watermark.position = 'custom'; syncForm(); notifyStudio(); };
  $('brdWmSize').oninput = e => { branding.watermark.size = +e.target.value; syncForm(); notifyStudio(); };
  $('brdWmOp').oninput = e => { branding.watermark.opacity = +e.target.value / 100; syncForm(); notifyStudio(); };
  $('brdWmRot').oninput = e => { branding.watermark.rotation = +e.target.value; syncForm(); notifyStudio(); };
  $('brdWmStyle').onchange = e => { branding.watermark.style = e.target.value; notifyStudio(); };

  $('brdThumbOn').onchange = e => { branding.showOnThumb = e.target.checked; notifyStudio(); };
  $('brdReset').onclick = () => {
    const fresh = defaultBranding();
    branding.showOnThumb = fresh.showOnThumb;
    Object.assign(branding.sponsor, fresh.sponsor);
    Object.assign(branding.watermark, fresh.watermark);
    syncForm(); notifyStudio();
  };

  wireDragOnPreview($('brdPreview'));
  return modal;
}

export function openBrandingModal(startTab = 'sponsor') {
  ensureModal();
  syncForm();
  switchTab(startTab);
  if (!modal.open) modal.showModal();
  drawPreview();
}

export function initBrandingOverlay(studioHooks) {
  hooks = studioHooks;
  installBrandingStageHook();

  if (typeof document === 'undefined') return;
  if (!document.querySelector('link[href="/branding-overlay.css"]')) {
    document.head.append(el('link', { rel: 'stylesheet', href: '/branding-overlay.css' }));
  }

  // Preload any saved Sponsor / Watermark images cleanly
  onImageReadyCb = () => { hooks?.paint?.(); if (modal?.open) drawPreview(); };
  if (branding.sponsor.image) getLoadedImage(branding.sponsor.image);
  if (branding.watermark.image) getLoadedImage(branding.watermark.image);

  // 1. Header Button in .top-actions
  const topActions = document.querySelector('.top-actions');
  if (topActions && !$('brandingBtn')) {
    const btn = el('button', { id: 'brandingBtn', type: 'button', onclick: () => openBrandingModal('sponsor') });
    const thumbBtn = $('thumb');
    if (thumbBtn) thumbBtn.before(btn); else topActions.prepend(btn);
  }

  // 2. Quick Panel in Left Setup Sidebar (under #ratio)
  const ratioEl = $('ratio');
  if (ratioEl && !$('brdSideCard')) {
    const h = el('h2', { textContent: 'Sponsor & Watermark' });
    const card = el('div', { id: 'brdSideCard', className: 'brd-side-card' },
      el('p', { id: 'brdSideStatus', className: 'hint' }),
      el('div', { className: 'brd-side-btns' },
        el('button', { type: 'button', textContent: '📢 Sponsor', onclick: () => openBrandingModal('sponsor') }),
        el('button', { type: 'button', textContent: '💧 Watermark', onclick: () => openBrandingModal('watermark') }),
      ),
    );
    ratioEl.after(h, card);
  }

  updateStatusUI();
  if (typeof window !== 'undefined' && window.studio) {
    window.studio.branding = { open: openBrandingModal, state: branding, draw: drawBrandingOverlay };
  }
}
