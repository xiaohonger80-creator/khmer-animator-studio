// Expressive 2D Funny Khmer Cartoon Visual Emotion Engine & Reversible Chibi Style
// (following `2d-funny-khmer-cartoon/references/visual-style.md`).
// Wraps Stage.prototype.drawScene non-destructively so all 12 visual emotions render in
// Live Preview, Filmstrip, Thumbnails, AND full HD MP4 Export with ZERO edits to stage.js or rig.js!
import { Stage } from './stage.js';
import { LOOK, poseAt, INK } from './rig.js';
import { funnySettings, detectBeatEmotion } from './funny-emotion-audio.js';

const { sin, cos, abs, min, max, exp, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// ---------- Reversible Chibi 2D Proportions (head ~1/3 height, visual-style.md) ----------
const origBig = new Map();
export function applyChibiStyle(on) {
  for (const [k, L] of Object.entries(LOOK)) {
    if (!L || L._customSprite) continue;
    if (!origBig.has(k)) origBig.set(k, L.big);
    if (on) L.big = max(origBig.get(k) || 1, 1.32);
    else {
      const o = origBig.get(k);
      if (o === undefined) delete L.big; else L.big = o;
    }
  }
}

// ---------- Drawing Primitives for Crisp 2D Cartoon Emotions ----------
function star4(c, x, y, r, fill, stroke = INK) {
  c.save(); c.translate(x, y);
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4, rr = i % 2 === 0 ? r : r * 0.34;
    i ? c.lineTo(cos(a) * rr, sin(a) * rr) : c.moveTo(cos(a) * rr, sin(a) * rr);
  }
  c.closePath();
  c.fillStyle = fill; c.fill();
  c.strokeStyle = stroke; c.lineWidth = max(1.4, r * 0.14); c.lineJoin = 'round'; c.stroke();
  c.restore();
}

function heart(c, x, y, s, fill) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath();
  c.moveTo(0, 6);
  c.bezierCurveTo(-12, -4, -14, -14, -6, -15);
  c.bezierCurveTo(-1, -15, 0, -10, 0, -9);
  c.bezierCurveTo(0, -10, 1, -15, 6, -15);
  c.bezierCurveTo(14, -14, 12, -4, 0, 6);
  c.closePath();
  c.fillStyle = fill; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.1; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.65)';
  c.beginPath(); c.ellipse(-5, -9, 2.3, 1.4, -0.5, 0, PI * 2); c.fill();
  c.restore();
}

function sweatDrop(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath();
  c.moveTo(0, -14);
  c.quadraticCurveTo(10, 0, 8, 8);
  c.arc(0, 8, 8, 0, PI);
  c.quadraticCurveTo(-10, 0, 0, -14);
  c.closePath();
  c.fillStyle = '#7ad6f8'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.ellipse(-2.6, 5, 2.2, 4, -0.2, 0, PI * 2); c.fill();
  c.restore();
}

function comicBadge(c, text, x, y, px, fill, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.font = `700 ${px}px "Kantumruy Pro", "Noto Sans Khmer", sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = px * 0.28; c.strokeStyle = INK;
  c.strokeText(text, 0, 0);
  c.fillStyle = fill;
  c.fillText(text, 0, 0);
  c.restore();
}

function spiral(c, x, y, r, t) {
  c.save(); c.translate(x, y); c.rotate(t * 5);
  c.strokeStyle = INK; c.lineWidth = max(2, r * 0.24); c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = i * 0.45, rr = (i / 24) * r;
    i ? c.lineTo(cos(a) * rr, sin(a) * rr) : c.moveTo(0, 0);
  }
  c.stroke();
  c.restore();
}

// ---------- Draw Expressive 2D Visual Emotion around a Character's Head ----------
// (x, y) = head center, r = visual head radius, t = local beat time, dir = 1|-1, view = { W, H, zoom } (optional)
export function drawEmotionVisual(c, emo, x, y, r, t, dir = 1, view = null) {
  if (!emo) return;
  const pop = min(1, t * 5) * (1 + exp(-t * 7) * 0.35);
  const sr = r;
  // When zoomed in tight (close-up), keep comic icons crisp & tucked inside the visible safe frame!
  const ir = view ? min(sr, min(view.W, view.H) * 0.135) : sr;
  const safeX = view ? max(22, view.W * 0.055) : -1e9;
  const safeTop = view ? max(24, view.H * 0.065) : -1e9;
  const safeBot = view ? view.H * 0.79 : 1e9;
  const safeR = view ? view.W - safeX : 1e9;
  const clampPt = (px, py, padX = ir * 0.45, padY = ir * 0.4) => {
    if (!view) return [px, py];
    return [
      clamp(x + px, safeX + padX, safeR - padX) - x,
      clamp(y + py, safeTop + padY, safeBot - padY) - y,
    ];
  };
  const tightTop = view ? (y - sr * 1.04 - safeTop) < ir * 1.25 : false;
  const openSide = view ? (x > view.W * 0.52 ? -1 : 1) : dir;
  const topSpot = (ox = 0, oy = -sr * 1.05 - ir * 0.42, padX = ir * 0.55, padY = ir * 0.45) => {
    if (!tightTop) return clampPt(ox, oy, padX, padY);
    return clampPt(openSide * (sr * 0.94 + ir * 0.38) + ox * 0.35, -sr * 0.54 + (oy + sr * 1.45) * 0.28, padX, padY);
  };

  c.save();
  c.translate(x, y);

  switch (emo) {
    case 'happy': {
      // Radiant golden glow + twinkling stars + bouncing musical notes
      const g = c.createRadialGradient(0, 0, sr * 0.4, 0, 0, sr * 1.85);
      g.addColorStop(0, 'rgba(255,230,110,.30)'); g.addColorStop(1, 'rgba(255,230,110,0)');
      c.fillStyle = g; c.fillRect(-sr * 1.85, -sr * 1.85, sr * 3.7, sr * 3.7);
      for (let i = 0; i < 4; i++) {
        const a = -PI * 0.85 + i * 0.56 + sin(t * 2 + i) * 0.08;
        const dist = sr * 1.05 + ir * (0.38 + 0.14 * sin(t * 4 + i));
        const [sx, sy] = clampPt(cos(a) * dist, sin(a) * dist - ir * 0.16, ir * 0.32, ir * 0.32);
        star4(c, sx, sy, ir * (0.24 + 0.08 * sin(t * 5 + i)) * pop, i % 2 ? '#ffe566' : '#fff6c4');
      }
      const nk = (t * 0.75) % 1;
      c.globalAlpha = sin(nk * PI);
      const [nx, ny] = clampPt(openSide * (sr * 0.95 + ir * 0.35) + sin(t * 5) * 6, -sr * 0.55 - nk * ir * 0.8, ir * 0.4, ir * 0.4);
      comicBadge(c, '♪', nx, ny, ir * 0.55, '#f3c94b', sin(t * 4) * 0.15);
      break;
    }

    case 'excited': {
      // Energetic starburst rays + bouncing stars + exclamation bursts!
      c.save();
      c.strokeStyle = '#ffbe44'; c.lineWidth = max(2.5, ir * 0.09); c.lineCap = 'round';
      const rIn = sr * 1.08, rOut = sr * 1.08 + ir * 0.58;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2 + t * 0.5, k = 0.9 + 0.14 * sin(t * 9 + i);
        const [x1, y1] = clampPt(cos(a) * rIn * k, sin(a) * rIn * k, 4, 4);
        const [x2, y2] = clampPt(cos(a) * rOut * k, sin(a) * rOut * k, 4, 4);
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      }
      c.restore();
      const [s1x, s1y] = clampPt(-sr * 0.98 - ir * 0.35, -sr * 0.65 + sin(t * 8) * 6, ir * 0.36, ir * 0.36);
      const [s2x, s2y] = clampPt(sr * 0.98 + ir * 0.35, -sr * 0.75 + cos(t * 8) * 6, ir * 0.34, ir * 0.34);
      star4(c, s1x, s1y, ir * 0.34 * pop, '#ffe252');
      star4(c, s2x, s2y, ir * 0.3 * pop, '#ff7fa4');
      const [ex, ey] = topSpot(dir * ir * 0.9, -sr * 1.02 - ir * 0.42 - abs(sin(t * 7)) * ir * 0.22, ir * 0.45, ir * 0.5);
      comicBadge(c, '!', ex, ey, ir * 0.8 * pop, '#ff7e36', dir * 0.16);
      break;
    }

    case 'laugh': {
      // Bouncing Khmer comic "ហាៗ!" + joyful flying laugh tears!
      const hop = abs(sin(t * 10)) * ir * 0.2;
      const [l1x, l1y] = tightTop
        ? clampPt(openSide * (sr * 0.96 + ir * 0.42), -sr * 0.58 - hop, ir * 0.8, ir * 0.45)
        : clampPt(dir * (sr * 0.95 + ir * 0.4), -sr * 0.85 - ir * 0.3 - hop, ir * 0.8, ir * 0.45);
      const [l2x, l2y] = clampPt(-openSide * (sr * 0.92 + ir * 0.34), -sr * 0.48 - abs(cos(t * 10)) * ir * 0.16, ir * 0.6, ir * 0.4);
      comicBadge(c, 'ហាៗ!', l1x, l1y, ir * 0.62 * pop, '#ffe252', openSide * 0.12);
      comicBadge(c, 'ហា!', l2x, l2y, ir * 0.46 * pop, '#ff9a4a', -openSide * 0.16);
      for (const side of [-1, 1]) {
        const k = (t * 1.8 + (side > 0 ? 0.5 : 0)) % 1;
        const [tx, ty] = clampPt(side * (sr * 0.72 + k * ir * 0.72), -sr * 0.08 - sin(k * PI) * ir * 0.48 + k * ir * 0.26, ir * 0.25, ir * 0.25);
        c.save(); c.globalAlpha = 1 - k * 0.8;
        sweatDrop(c, tx, ty, (ir / 42) * 0.55);
        c.restore();
      }
      break;
    }

    case 'cry': {
      // Classic funny 2D cartoon twin blue waterfall tear streams pinned to eyes + safe-framed raincloud!
      const maxDropY = view ? min(sr * 1.65, max(sr * 0.6, safeBot - y)) : sr * 1.75;
      for (const side of [-1, 1]) {
        c.save();
        c.strokeStyle = '#4fb8ef'; c.lineWidth = max(4, sr * 0.18); c.lineCap = 'round';
        c.beginPath();
        c.moveTo(side * sr * 0.32, sr * 0.06);
        c.quadraticCurveTo(side * sr * 0.76, sr * 0.44 + sin(t * 14) * 3, side * sr * 0.64, maxDropY);
        c.stroke();
        c.strokeStyle = '#cbf0ff'; c.lineWidth = max(2, sr * 0.08);
        c.setLineDash([ir * 0.25, ir * 0.2]); c.lineDashOffset = -t * ir * 3.5;
        c.stroke();
        c.restore();
      }
      // Cute dark-blue gloom raincloud above or cleanly tucked beside head on close-up zoom
      const [cx, cy0] = topSpot(0, -sr * 1.08 - ir * 0.52, ir * 0.95, ir * 0.65);
      const cy = cy0 + sin(t * 3) * 3;
      c.save();
      c.fillStyle = '#5e7696'; c.strokeStyle = INK; c.lineWidth = max(2, ir * 0.06);
      c.beginPath();
      c.arc(cx - ir * 0.45, cy, ir * 0.36, 0, PI * 2);
      c.arc(cx, cy - ir * 0.14, ir * 0.44, 0, PI * 2);
      c.arc(cx + ir * 0.45, cy, ir * 0.34, 0, PI * 2);
      c.fill(); c.stroke();
      c.strokeStyle = '#8ad8fa'; c.lineWidth = max(1.8, ir * 0.05);
      for (let i = -1; i <= 1; i++) {
        const rk = (t * 2.2 + (i + 1) * 0.33) % 1;
        c.beginPath(); c.moveTo(cx + i * ir * 0.32, cy + ir * 0.3 + rk * ir * 0.42); c.lineTo(cx + i * ir * 0.32 - 3, cy + ir * 0.46 + rk * ir * 0.42); c.stroke();
      }
      c.restore();
      const [hx, hy] = clampPt((tightTop ? -openSide : dir) * (sr * 0.96 + ir * 0.46), -sr * 0.55 + sin(t * 8) * 4, ir * 0.65, ir * 0.4);
      comicBadge(c, 'ហ៊ឺៗ', hx, hy, ir * 0.46 * pop, '#9ae2ff', dir * -0.08);
      break;
    }

    case 'scared': {
      // Pale blue horror gloom stripes clamped to top safe margin + face-pinned tremble lines + sweat drops
      c.save();
      const topY = view ? max(safeTop - y, -sr * 1.85) : -sr * 2.0;
      const g = c.createLinearGradient(0, topY, 0, sr * 0.2);
      g.addColorStop(0, 'rgba(65,92,160,.62)'); g.addColorStop(1, 'rgba(65,92,160,0)');
      c.fillStyle = g;
      for (let i = -3; i <= 3; i++) c.fillRect(i * sr * 0.28 - sr * 0.06, topY, sr * 0.12, sr * 0.2 - topY);
      // Tremble zig-zag lines beside head
      c.strokeStyle = '#b4ccff'; c.lineWidth = max(2, ir * 0.07); c.lineCap = 'round';
      const sh = sin(t * 44) * 3;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(s * (sr * 1.08 + sh), 0, sr * 0.42, s > 0 ? -0.7 : PI - 0.7, s > 0 ? 0.7 : PI + 0.7);
        c.stroke();
      }
      c.restore();
      const sk = (t * 1.6) % 1;
      const [d1x, d1y] = clampPt(-dir * (sr * 0.92 + sk * ir * 0.42), -sr * 0.48 - sin(sk * PI) * ir * 0.38, ir * 0.3, ir * 0.35);
      const [d2x, d2y] = clampPt(dir * (sr * 0.9 + ((sk + 0.5) % 1) * ir * 0.36), -sr * 0.72, ir * 0.25, ir * 0.3);
      sweatDrop(c, d1x, d1y, (ir / 42) * 0.85);
      sweatDrop(c, d2x, d2y, (ir / 42) * 0.65);
      break;
    }

    case 'surprised': {
      // Shock lightning bolts + bold comic "!?" safely framed even at 3.5x zoom!
      const [bx, by] = topSpot(0, -sr * 1.08 - ir * 0.52 - abs(sin(t * 10)) * ir * 0.14, ir * 0.68, ir * 0.56);
      c.save();
      const drawBolt = (ox, oy, flip) => {
        const [x0, y0] = clampPt(ox, oy, ir * 0.62, ir * 0.95);
        c.strokeStyle = INK; c.lineWidth = max(4.5, ir * 0.15); c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x0 + flip * ir * 0.36, y0 - ir * 0.42);
        c.lineTo(x0 + flip * ir * 0.16, y0 - ir * 0.42);
        c.lineTo(x0 + flip * ir * 0.54, y0 - ir * 0.88);
        c.stroke();
        c.strokeStyle = '#ffdf44'; c.lineWidth = max(2.2, ir * 0.075);
        c.stroke();
      };
      drawBolt(-sr * 0.84, -sr * 0.55, -1);
      drawBolt(sr * 0.84, -sr * 0.55, 1);
      c.restore();
      comicBadge(c, '!?', bx, by, ir * 0.92 * pop, '#ff5244', sin(t * 18) * 0.08);
      break;
    }

    case 'angry': {
      // Throbbing comic anger vein pinned directly on forehead + safe-clamped rising steam puffs!
      const pulse = (1 + sin(t * 14) * 0.15) * pop;
      const [vx, vy] = clampPt(-dir * sr * 0.56, -sr * 0.68, ir * 0.35, ir * 0.35);
      c.save();
      c.translate(vx, vy); c.scale(pulse, pulse);
      c.strokeStyle = INK; c.lineWidth = max(5, ir * 0.18); c.lineCap = 'round';
      const drawVein = () => {
        const s = ir * 0.32;
        c.beginPath();
        c.moveTo(-s, -s * 0.3); c.quadraticCurveTo(-s * 0.2, -s * 0.2, -s * 0.3, -s);
        c.moveTo(s * 0.3, -s); c.quadraticCurveTo(s * 0.2, -s * 0.2, s, -s * 0.3);
        c.moveTo(-s, s * 0.3); c.quadraticCurveTo(-s * 0.2, s * 0.2, -s * 0.3, s);
        c.moveTo(s, s * 0.3); c.quadraticCurveTo(s * 0.2, s * 0.2, s * 0.3, s);
        c.stroke();
      };
      drawVein();
      c.strokeStyle = '#e8342e'; c.lineWidth = max(2.8, ir * 0.095);
      drawVein();
      c.restore();
      for (let i = 0; i < 4; i++) {
        const k = (t * 1.4 + i / 4) % 1, side = i % 2 ? 1 : -1;
        const rad = ir * (0.16 + k * 0.2);
        const [px, py] = clampPt(side * (sr * 0.88 + k * ir * 0.62), -sr * 0.34 - k * ir * 0.95, rad + 4, rad + 4);
        c.save(); c.globalAlpha = (1 - k) * 0.88;
        c.fillStyle = '#ffffff'; c.strokeStyle = INK; c.lineWidth = max(1.6, ir * 0.05);
        c.beginPath(); c.arc(px, py, rad, 0, PI * 2); c.fill(); c.stroke();
        c.restore();
      }
      break;
    }

    case 'love': {
      // Floating bouncing pink & ruby hearts clamped cleanly inside frame!
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.75 + i / 4) % 1;
        c.save(); c.globalAlpha = sin(k * PI);
        const rawX = tightTop ? (i % 2 ? 1 : -1) * (sr * 0.92 + ir * 0.3) + sin(i * 2 + t * 2.5) * ir * 0.25 : sin(i * 2.3 + t * 2.5) * (sr * 0.9 + ir * 0.25);
        const rawY = -sr * 0.55 - k * ir * 1.25;
        const [hx, hy] = clampPt(rawX, rawY, ir * 0.38, ir * 0.4);
        heart(c, hx, hy, (ir / 42) * (0.75 + (i % 2) * 0.3) * pop, i % 2 ? '#ff5c8a' : '#ff94b2');
        c.restore();
      }
      break;
    }

    case 'confused': {
      // Tilted bouncing comic ? ? ? marks tucked cleanly into headroom or open side!
      const [bx, by] = topSpot(0, -sr * 1.08 - ir * 0.48, ir * 0.95, ir * 0.52);
      const qs = [[-ir * 0.72, ir * 0.22, -0.25, 0.68], [0, 0, 0.05, 0.9], [ir * 0.72, ir * 0.26, 0.26, 0.64]];
      qs.forEach(([qx, qy, rot, sc], i) => {
        const [fx, fy] = clampPt(bx + qx, by + qy + sin(t * 5 + i * 1.4) * ir * 0.12, ir * 0.4, ir * 0.45);
        comicBadge(c, '?', fx, fy, ir * sc * pop, i === 1 ? '#d4a6ff' : '#f3c94b', rot + sin(t * 3 + i) * 0.08);
      });
      const [dx, dy] = clampPt(-dir * (sr * 0.88 + ir * 0.1), -sr * 0.42 + ((t * 0.8) % 1) * ir * 0.3, ir * 0.28, ir * 0.34);
      sweatDrop(c, dx, dy, (ir / 42) * 0.65);
      break;
    }

    case 'smug': {
      // Gleaming confident diamond star twinkle
      const pulse = 0.75 + 0.35 * sin(t * 6);
      const [s1x, s1y] = clampPt(dir * (sr * 0.96 + ir * 0.24), -sr * 0.68, ir * 0.45, ir * 0.45);
      const [s2x, s2y] = clampPt(-dir * (sr * 0.9 + ir * 0.18), -sr * 0.88, ir * 0.3, ir * 0.3);
      star4(c, s1x, s1y, ir * 0.42 * pulse * pop, '#fff6a8');
      star4(c, s2x, s2y, ir * 0.24 * (1.2 - pulse * 0.3) * pop, '#7cf0d8');
      break;
    }

    case 'dizzy': {
      // Orbiting golden dizzy stars & spinning spirals cleanly clamped inside top margin!
      const [ox, oy] = topSpot(0, -sr * 1.05 - ir * 0.28, ir * 1.08, ir * 0.42);
      const rx = min(sr * 0.95, ir * 1.08), ry = ir * 0.3;
      c.save();
      c.strokeStyle = 'rgba(255,235,140,.65)'; c.lineWidth = max(2, ir * 0.06);
      c.beginPath(); c.ellipse(ox, oy, rx, ry, 0, 0, PI * 2); c.stroke();
      for (let i = 0; i < 3; i++) {
        const a = t * 4.2 + (i * PI * 2) / 3;
        const sx = ox + cos(a) * rx, sy = oy + sin(a) * ry;
        if (i === 0) spiral(c, sx, sy, ir * 0.26, t);
        else star4(c, sx, sy, ir * 0.26, i === 1 ? '#ffe252' : '#ffad42');
      }
      c.restore();
      const [dx, dy] = clampPt(-dir * (sr * 0.9 + ir * 0.1), -sr * 0.42, ir * 0.3, ir * 0.35);
      sweatDrop(c, dx, dy, (ir / 42) * 0.75);
      break;
    }

    case 'comedy': {
      // Classic oversized cartoon sweat drop + cheeky punchline pop stars
      const slide = ((t * 0.9) % 1) * ir * 0.22;
      const [dx, dy] = clampPt(-dir * (sr * 0.92 + ir * 0.12), -sr * 0.48 + slide, ir * 0.35, ir * 0.42);
      const [sx, sy] = clampPt(dir * (sr * 0.96 + ir * 0.26), -sr * 0.82, ir * 0.3, ir * 0.3);
      sweatDrop(c, dx, dy, (ir / 42) * 1.02 * pop);
      star4(c, sx, sy, ir * 0.24 * pop, '#ffe252');
      break;
    }
  }
  c.restore();
}

// Screen-edge anime speed lines centered on the focused character (leaves bottom 20% clear for captions!)
function drawImpactLines(c, W, H, intensity, col = 'rgba(255,255,255,.55)', fx = W / 2, fy = H * 0.44) {
  if (intensity <= 0.02) return;
  c.save();
  c.beginPath(); c.rect(0, 0, W, H * 0.82); c.clip();
  c.globalAlpha = intensity;
  c.strokeStyle = col;
  c.lineCap = 'round';
  const cx = clamp(fx, W * 0.2, W * 0.8), cy = clamp(fy, H * 0.2, H * 0.65), R = Math.hypot(W, H) * 0.65;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * PI * 2;
    const inner = R * (0.48 + (i % 3) * 0.05);
    c.lineWidth = (i % 2 ? 3.5 : 2) * (W / 1280);
    c.beginPath();
    c.moveTo(cx + cos(a) * inner, cy + sin(a) * inner);
    c.lineTo(cx + cos(a) * R, cy + sin(a) * R);
    c.stroke();
  }
  c.restore();
}

// ---------- Exact Camera-Locked Hook via Stage.prototype._afterWorld ----------
let stageWrapped = false;

function mapRawEmo(raw) {
  if (raw === 'sad') return 'cry';
  if (raw === 'scared' || raw === 'angry' || raw === 'surprised' || raw === 'happy') return raw;
  return null;
}

export function installVisualEmotionHooks() {
  if (stageWrapped) return;
  stageWrapped = true;
  applyChibiStyle(Boolean(funnySettings.chibiStyle));

  Stage.prototype._afterWorld = function (c, frame) {
    if (!funnySettings.visualEmotions || !frame?.sg?.scene || frame.opts?.plain) return;
    const { sg, t, lt, W, H, zoom, cx, cy, shake, beat, cutTo, heads } = frame;
    if (!beat || t < beat.t0 || t > beat.t1) return;

    const scene = sg.scene;
    const beatEmo = detectBeatEmotion(beat, scene);
    const bt = max(0, t - beat.v0);

    const project = h => ({
      sx: W / 2 + shake + (h.x - cx) * zoom,
      sy: H / 2 + (h.y - cy) * zoom,
      sr: h.r * zoom,
      dir: h.dir || 1,
    });
    const inView = p => p.sx > -p.sr * 1.1 && p.sx < W + p.sr * 1.1 && p.sy > -p.sr * 1.1 && p.sy < H + p.sr * 1.1;

    // Decide which actor(s) visible in the current camera shot should display emotion overlays
    let targetRole = null, emo = beatEmo;
    const speaker = beat.who && beat.who !== 'n' && beat.who !== '-' && heads[beat.who] ? beat.who : null;

    if (cutTo?.size === 'prop') {
      // Only show on speaker if they happen to remain visible in the prop shot
      if (speaker && beatEmo && inView(project(heads[speaker]))) targetRole = speaker;
      else return;
    } else if (cutTo?.who?.length === 1 && heads[cutTo.who[0]]) {
      // Close-up or reaction shot focusing specifically on one character!
      const focused = cutTo.who[0];
      const fProj = project(heads[focused]);
      if (focused === speaker) {
        targetRole = focused;
      } else {
        const act = (beat.acts || []).find(a => a.role === focused);
        const reactEmo = mapRawEmo(act?.emo);
        if (reactEmo && inView(fProj)) {
          targetRole = focused;
          emo = reactEmo;
        } else if (speaker && beatEmo && inView(project(heads[speaker]))) {
          targetRole = speaker;
        } else if (beatEmo && !speaker && inView(fProj)) {
          targetRole = focused;
        }
      }
    } else {
      targetRole = speaker
        || (beat.acts?.[0]?.role && heads[beat.acts[0].role] ? beat.acts[0].role : null)
        || Object.keys(heads)[0];
    }

    if (!targetRole || !emo || !heads[targetRole]) return;
    const proj = project(heads[targetRole]);
    if (!inView(proj)) return;

    const edgeAlpha = min(1, clamp(lt / 0.25, 0, 1), clamp((sg.t1 - t) / 0.25, 0, 1));
    c.save();
    c.globalAlpha = edgeAlpha;
    if ((emo === 'surprised' || emo === 'excited') && bt < 0.72) {
      drawImpactLines(c, W, H, (1 - bt / 0.72) * 0.55, emo === 'surprised' ? 'rgba(255,245,190,.65)' : 'rgba(255,210,90,.55)', proj.sx, proj.sy);
    }
    drawEmotionVisual(c, emo, proj.sx, proj.sy, proj.sr, bt, proj.dir, { W, H, zoom });
    c.restore();
  };
}
