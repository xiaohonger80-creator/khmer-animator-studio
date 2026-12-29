// Rich procedural 2D canvas renderers for all 500 new Animals/Mythical Creatures + 700 new Objects/Vehicles/Weapons.
import { blob, shape, limb, INK, shade, getRenderLight } from './rig.js';
import { WORLD_ANIMALS_LIST, WORLD_OBJECTS_LIST } from './world-pack-data.js';
const { sin, cos, abs, max, PI } = Math;

const packEye = (c, x, y, r = 3.2) => {
  const lx = getRenderLight().lx;
  blob(c, x, y, r * 1.15, r * 1.3, '#fff', 0);
  blob(c, x + r * 0.08, y + r * 0.04, r * 0.9, r * 1.08, '#3a241e', 0);
  blob(c, x + r * 0.08, y + r * 0.04, r * 0.58, r * 0.72, '#140d14', 0);
  blob(c, x + r * 0.36 * lx, y - r * 0.4, r * 0.36, r * 0.36, '#fff', 0);
  blob(c, x - r * 0.28 * lx, y + r * 0.38, r * 0.16, r * 0.16, 'rgba(255,255,255,.78)', 0);
};

const glow = (c, x, y, r, col) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
};

function drawAnimal(c, t, a, m = {}) {
  const { body, accent, belly, arch, glow: isGlow, glowCol, wings, horns } = a;
  const go = m.go || 0, sw = sin(t * 6) * 6 * go, bob = sin(t * 3.2) * 3;
  c.save();
  if (isGlow) glow(c, 0, -48, 86, glowCol || 'rgba(150,235,255,0.45)');

  if (arch === 'jelly') {
    c.translate(0, -52 + bob * 2);
    for (let i = -2; i <= 2; i++) limb(c, [[i * 10, 0], [i * 10 + sin(t * 4 + i) * 6, 36]], 3, accent);
    shape(c, body, c => { c.moveTo(-28, 0); c.quadraticCurveTo(0, -48, 28, 0); c.closePath(); }, 2.2);
    blob(c, -8, -14, 7, 5, belly, 0);
    c.restore(); return;
  }
  if (arch === 'sea_monster' || arch === 'sea_small') {
    c.translate(0, -34 + bob);
    shape(c, body, c => c.ellipse(0, 0, a.w * 0.44, a.h * 0.34, 0, 0, 7), 2.4);
    shape(c, accent, c => { c.moveTo(-a.w * 0.42, 0); c.lineTo(-a.w * 0.62, -20 + sin(t * 5) * 6); c.lineTo(-a.w * 0.62, 20 + sin(t * 5) * 6); c.closePath(); }, 2);
    if (horns) shape(c, '#fff6dc', c => { c.moveTo(a.w * 0.36, -6); c.lineTo(a.w * 0.68, -12); c.lineTo(a.w * 0.36, 4); c.closePath(); }, 1.8);
    packEye(c, a.w * 0.24, -6, 3.8);
    c.restore(); return;
  }
  if (arch.includes('bird')) {
    const fl = sin(t * 7) * 0.45;
    c.translate(0, a.air ? -92 + bob * 2 : -44);
    for (const q of [-1, 1]) {
      c.save(); c.translate(q * 10, -4); c.rotate(q * fl);
      shape(c, accent, c => { c.moveTo(0, 0); c.quadraticCurveTo(q * 36, -34, q * 54, -8); c.quadraticCurveTo(q * 30, 12, 0, 8); c.closePath(); }, 2);
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(q * 8, -4); c.quadraticCurveTo(q * 28, -18, q * 44, -8); c.stroke();
      c.restore();
    }
    if (!a.air) { limb(c, [[-8, 12], [-10, 42]], 4, '#e09030'); limb(c, [[8, 12], [10, 42]], 4, '#e09030'); }
    shape(c, body, c => c.ellipse(0, 0, 26, 20, 0, 0, 7), 2.4);
    blob(c, 22, -20, 14, 13, body, 2.2);
    shape(c, '#f3b93b', c => { c.moveTo(32, -22); c.lineTo(48, -18); c.lineTo(32, -13); c.closePath(); }, 1.6);
    packEye(c, 26, -23, 2.6);
    c.restore(); return;
  }
  if (arch === 'dragon_myth' || arch === 'serpent') {
    c.translate(0, -14 + (a.air ? -34 + bob * 2 : 0));
    const pts = [[-56, -12], [-28, -32 + sin(t * 3) * 6], [4, -18], [32, -52 + sin(t * 3 + 1) * 5], [46, -86]];
    limb(c, pts, 22, body);
    if (wings) {
      c.save(); c.translate(4, -36); c.rotate(-0.35 + sin(t * 6) * 0.28);
      shape(c, accent, c => { c.moveTo(0, 0); c.lineTo(-42, -52); c.lineTo(14, -44); c.lineTo(28, -12); c.closePath(); }, 2.2);
      c.restore();
    }
    blob(c, 50, -90, 20, 15, body, 2.4);
    shape(c, accent, c => { c.moveTo(42, -104); c.lineTo(32, -124); c.lineTo(50, -106); c.closePath(); }, 1.8);
    packEye(c, 58, -94, 3.6);
    c.restore(); return;
  }
  if (arch === 'bug') {
    c.translate(0, -14);
    for (const lx of [-18, 0, 18]) { limb(c, [[lx, 0], [lx - 4, 14]], 3, '#2c2224'); }
    shape(c, body, c => c.ellipse(0, -6, 26, 15, 0, 0, 7), 2.2);
    if (horns) limb(c, [[20, -10], [38, -28]], 4, accent);
    blob(c, 22, -8, 10, 9, accent, 2);
    blob(c, 26, -10, 2.4, 2.4, INK, 0);
    c.restore(); return;
  }
  // Standard / mythical / dino / dog / cat / equine quadrupeds
  const L = arch === 'dino_big' ? 38 : arch === 'cute_small' ? 28 : 42;
  const H = arch === 'equine_myth' || arch === 'equine_wing' || arch === 'deer_myth' ? 48 : 30;
  const R = arch === 'beast_big' || arch === 'dino_quad' ? 28 : 20;
  const by = -(H + R * 0.72) + bob * 0.5;
  if (wings) {
    c.save(); c.translate(-4, by - R * 0.5); c.rotate(-0.2 + sin(t * 6) * 0.25);
    shape(c, accent, c => { c.moveTo(0, 0); c.quadraticCurveTo(-24, -56, 28, -42); c.quadraticCurveTo(38, -16, 8, -4); c.closePath(); }, 2.2);
    c.restore();
  }
  // Tail
  limb(c, [[-L * 0.85, by], [-L * 1.25, by - 12 + sin(t * 4) * 6]], arch === 'fox_myth' ? 14 : 7, accent);
  // Far legs darkened for 3D depth, then body, then near legs
  const legW = arch === 'beast_big' ? 14 : 9;
  const farBody = /^#[0-9a-f]{6}$/i.test(body) ? shade(body, -0.18) : body;
  for (const [lx, ph] of [[-L * 0.24, PI], [L * 0.58, PI]]) {
    const dx = sin(t * 7 + ph) * 8 * go;
    limb(c, [[lx, by + R * 0.4], [lx + dx, -4]], legW, farBody);
  }
  // Body
  blob(c, 0, by, L, R, body, 2.6);
  blob(c, 4, by + R * 0.42, L * 0.72, R * 0.36, belly, 0);
  // Near legs
  for (const [lx, ph] of [[-L * 0.58, 0], [L * 0.28, 0]]) {
    const dx = sin(t * 7 + ph) * 8 * go;
    limb(c, [[lx, by + R * 0.4], [lx + dx, -4]], legW, body);
  }
  // Head
  const hx = L * 0.88, hy = by - (arch.includes('equine') || arch.includes('deer') || arch === 'dino_big' ? 32 : 14);
  limb(c, [[L * 0.55, by - 6], [hx, hy + 8]], 14, body);
  blob(c, hx, hy, 19, 16, body, 2.4);
  if (horns) {
    shape(c, accent, c => { c.moveTo(hx + 2, hy - 14); c.lineTo(hx + 18, hy - 42); c.lineTo(hx + 10, hy - 12); c.closePath(); }, 1.8);
  }
  if (arch === 'deer_myth') {
    limb(c, [[hx - 2, hy - 12], [hx - 14, hy - 42]], 4, '#b88648');
    limb(c, [[hx + 4, hy - 12], [hx + 16, hy - 44]], 4, '#b88648');
  }
  packEye(c, hx + 8, hy - 3, 3.2);
  c.restore();
}

function drawObject(c, t, o) {
  const { col, accent, arch, glow: isGlow, glowCol } = o;
  c.save();
  if (isGlow) glow(c, 0, -40, 74, glowCol || 'rgba(130,220,255,0.45)');

  switch (arch) {
    case 'orb':
      blob(c, 0, -24, 24, 24, col, 2.4);
      c.save(); c.globalAlpha = 0.58;
      blob(c, -7, -32, 8.5, 5.5, '#fff', 0, -0.5);
      blob(c, 10, -12, 3.5, 2.5, 'rgba(255,255,255,.7)', 0);
      c.restore();
      break;
    case 'crystal':
      shape(c, col, c => { c.moveTo(-18, 0); c.lineTo(-24, -68); c.lineTo(0, -112); c.lineTo(24, -68); c.lineTo(18, 0); c.closePath(); }, 2.4);
      shape(c, accent, c => { c.moveTo(-6, -12); c.lineTo(-8, -64); c.lineTo(0, -98); c.lineTo(4, -64); c.closePath(); }, 0);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(-14, -18); c.lineTo(-16, -62); c.lineTo(-3, -98); c.stroke();
      break;
    case 'book':
      shape(c, col, c => c.roundRect(-24, -42, 48, 42, 5), 2.4);
      shape(c, '#fff6dc', c => c.rect(-18, -36, 36, 30), 1.4);
      c.strokeStyle = '#f3c94b'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(-19, -40); c.lineTo(-19, -2); c.stroke();
      blob(c, 0, -21, 7, 7, accent, 1.4);
      break;
    case 'potion':
      blob(c, 0, -18, 17, 17, col, 2.2);
      shape(c, '#e8eef4', c => c.rect(-6, -42, 12, 14), 2);
      shape(c, '#8c5a34', c => c.roundRect(-8, -48, 16, 7, 2), 1.8);
      break;
    case 'scroll':
      shape(c, '#f4e0a8', c => c.roundRect(-24, -34, 48, 28, 4), 2.2);
      for (const sx of [-26, 20]) shape(c, col, c => c.roundRect(sx, -38, 7, 36, 3), 1.8);
      break;
    case 'portal':
      blob(c, 0, -76, 56, 76, '#38384e', 3);
      blob(c, 0, -76, 44, 62, col, 2.2);
      c.strokeStyle = accent; c.lineWidth = 4;
      c.beginPath(); c.ellipse(0, -76, 28 + sin(t * 4) * 5, 42 + sin(t * 4) * 5, 0, 0, 7); c.stroke();
      break;
    case 'carpet':
      c.translate(0, -16 + sin(t * 3) * 6);
      shape(c, col, c => { c.moveTo(-64, 0); c.quadraticCurveTo(0, -18, 64, 0); c.lineTo(52, 18); c.quadraticCurveTo(0, 2, -52, 18); c.closePath(); }, 2.4);
      shape(c, accent, c => { c.moveTo(-38, 2); c.quadraticCurveTo(0, -8, 38, 2); c.lineTo(32, 11); c.quadraticCurveTo(0, 2, -32, 11); c.closePath(); }, 1.2);
      break;
    case 'lantern':
      c.translate(0, o.air ? -92 + sin(t * 2) * 8 : -24);
      shape(c, col, c => c.roundRect(-18, -32, 36, 44, 12), 2.2);
      shape(c, '#fff6a0', c => c.roundRect(-10, -24, 20, 28, 6), 0);
      break;
    case 'lotus':
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
        c.save(); c.translate(0, -14); c.rotate(a);
        shape(c, col, c => { c.moveTo(0, 0); c.quadraticCurveTo(-12, -24, 0, -44); c.quadraticCurveTo(12, -24, 0, 0); c.closePath(); }, 2);
        c.restore();
      }
      blob(c, 0, -18, 10, 7, accent, 1.8);
      break;
    case 'chest':
      shape(c, col, c => c.roundRect(-38, -44, 76, 44, 6), 2.4);
      shape(c, accent, c => c.roundRect(-40, -56, 80, 18, 8), 2.2);
      shape(c, '#ffe066', c => c.roundRect(-8, -36, 16, 18, 3), 1.8);
      break;
    case 'mirror':
      shape(c, accent, c => c.ellipse(0, -64, 34, 52, 0, 0, 7), 2.6);
      shape(c, '#bff0ff', c => c.ellipse(0, -64, 25, 42, 0, 0, 7), 2);
      break;
    case 'egg':
      shape(c, col, c => c.ellipse(0, -24, 19, 25, 0, 0, 7), 2.4);
      blob(c, -6, -30, 5, 6, accent, 0);
      blob(c, 8, -16, 4, 5, accent, 0);
      break;
    case 'tree_fx':
      limb(c, [[0, 0], [0, -110]], 18, '#6e4c34');
      blob(c, 0, -138, 66, 48, col, 2.4);
      blob(c, -30, -124, 36, 28, accent, 0);
      break;
    case 'arch':
      for (const px of [-48, 48]) shape(c, col, c => c.rect(px - 10, -166, 20, 166), 2.4);
      shape(c, col, c => c.roundRect(-72, -182, 144, 22, 6), 2.4);
      shape(c, accent, c => c.rect(-60, -142, 120, 12), 1.8);
      break;
    case 'pyramid':
      shape(c, col, c => { c.moveTo(-64, 0); c.lineTo(0, -112); c.lineTo(64, 0); c.closePath(); }, 2.4);
      break;
    case 'food_plate':
    case 'food_bowl':
      shape(c, '#f8f6f0', c => c.ellipse(0, -10, 32, 12, 0, 0, 7), 2.2);
      blob(c, 0, -18, 22, 12, col, 2);
      blob(c, 6, -24, 8, 5, accent, 1.2);
      break;
    case 'crown':
      shape(c, col, c => { c.moveTo(-26, 0); c.lineTo(-28, -28); c.lineTo(-10, -14); c.lineTo(0, -38); c.lineTo(10, -14); c.lineTo(28, -28); c.lineTo(26, 0); c.closePath(); }, 2.2);
      blob(c, 0, -12, 5, 5, accent, 1.4);
      break;
    case 'scifi':
    case 'reactor':
    case 'pod':
      shape(c, '#2e3a4e', c => c.roundRect(-36, -120, 72, 120, 10), 2.6);
      shape(c, col, c => c.roundRect(-24, -104, 48, 72, 8), 2);
      blob(c, 0, -68, 12 + sin(t * 6) * 2, 12 + sin(t * 6) * 2, accent, 0);
      break;
    case 'shroom':
      limb(c, [[0, 0], [0, -56]], 12, '#efe2cc');
      shape(c, col, c => { c.moveTo(-40, -48); c.quadraticCurveTo(0, -102, 40, -48); c.closePath(); }, 2.4);
      blob(c, -12, -68, 6, 5, accent, 0); blob(c, 12, -62, 5, 4, accent, 0);
      break;
    case 'rock_fx':
      shape(c, '#3a343c', c => { c.moveTo(-48, 0); c.lineTo(-34, -56); c.lineTo(18, -68); c.lineTo(50, -24); c.lineTo(44, 0); c.closePath(); }, 2.4);
      shape(c, col, c => { c.moveTo(-18, -22); c.lineTo(6, -50); c.lineTo(18, -28); c.closePath(); }, 0);
      break;
    case 'anchor':
      limb(c, [[0, 0], [0, -76]], 8, '#586270');
      limb(c, [[-26, -64], [26, -64]], 7, '#586270');
      c.strokeStyle = '#586270'; c.lineWidth = 8;
      c.beginPath(); c.arc(0, -22, 26, 0.2, PI - 0.2); c.stroke();
      break;
    case 'cloud':
      blob(c, -28, -22, 28, 22, '#fff', 2.2); blob(c, 0, -34, 34, 28, '#fff', 2.2); blob(c, 30, -22, 28, 22, '#fff', 2.2);
      break;
    case 'rainbow':
      ['#ff5a5a', '#ffaa3a', '#ffe84a', '#52d669', '#3aa8ff', '#9c66ff'].forEach((rc, i) => {
        c.strokeStyle = rc; c.lineWidth = 10;
        c.beginPath(); c.arc(0, 0, 96 - i * 10, PI, 0); c.stroke();
      });
      break;
    case 'vehicle':
    case 'submarine':
      shape(c, col, c => c.roundRect(-78, -62, 156, 48, 18), 2.6);
      shape(c, '#a8e4f8', c => c.roundRect(-34, -84, 72, 32, 10), 2.2);
      if (arch === 'vehicle') { blob(c, -46, -14, 16, 16, '#26242c', 2.4); blob(c, 46, -14, 16, 16, '#26242c', 2.4); }
      break;
    case 'ufo':
      c.translate(0, -96 + sin(t * 2.5) * 9);
      shape(c, '#a8f0ff', c => c.ellipse(0, -14, 34, 28, 0, PI, 0), 2.4);
      shape(c, col, c => c.ellipse(0, 0, 74, 20, 0, 0, 7), 2.6);
      for (const lx of [-42, 0, 42]) blob(c, lx, 2, 7, 5, accent, 1.4);
      break;
    case 'spaceship':
    case 'airship':
      c.translate(0, o.air ? -108 + sin(t * 1.8) * 8 : -54);
      shape(c, col, c => c.ellipse(0, 0, 82, 34, 0, 0, 7), 2.6);
      shape(c, accent, c => c.roundRect(-34, 26, 68, 22, 6), 2);
      break;
    case 'balloon':
      c.translate(0, -110 + sin(t * 1.6) * 10);
      limb(c, [[-12, 32], [-10, 56]], 2.2, '#6e4c34'); limb(c, [[12, 32], [10, 56]], 2.2, '#6e4c34');
      shape(c, '#a87042', c => c.roundRect(-14, 54, 28, 20, 4), 2);
      blob(c, 0, -14, 46, 52, col, 2.4);
      blob(c, 0, -14, 22, 50, accent, 1.6);
      break;
    // Weapons
    case 'sword':
      shape(c, col, c => { c.moveTo(-6, -18); c.lineTo(-6, -86); c.lineTo(0, -106); c.lineTo(6, -86); c.lineTo(6, -18); c.closePath(); }, 2.2);
      shape(c, accent, c => c.roundRect(-16, -22, 32, 8, 3), 2);
      limb(c, [[0, 0], [0, -18]], 6, '#3e2c26');
      break;
    case 'staff':
      limb(c, [[0, 0], [0, -118]], 7, '#6b482e');
      blob(c, 0, -126, 14, 14, col, 2.2);
      blob(c, -4, -130, 5, 5, '#fff', 0);
      break;
    case 'hammer':
      limb(c, [[0, 0], [0, -72]], 7, '#6b482e');
      shape(c, col, c => c.roundRect(-26, -92, 52, 28, 6), 2.4);
      shape(c, accent, c => c.roundRect(-8, -92, 16, 28, 2), 1.6);
      break;
    case 'axe':
      limb(c, [[0, 0], [0, -96]], 7, '#6b482e');
      shape(c, col, c => { c.moveTo(0, -92); c.quadraticCurveTo(36, -102, 30, -56); c.lineTo(0, -72); c.closePath(); }, 2.4);
      break;
    case 'spear':
    case 'trident':
      limb(c, [[0, 0], [0, -126]], 6, '#7a5230');
      shape(c, col, c => { c.moveTo(-10, -120); c.lineTo(0, -158); c.lineTo(10, -120); c.closePath(); }, 2.2);
      if (arch === 'trident') for (const q of [-1, 1]) shape(c, accent, c => { c.moveTo(q * 18, -118); c.lineTo(q * 20, -148); c.lineTo(q * 8, -120); c.closePath(); }, 2);
      break;
    case 'bow':
      c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.arc(-10, -56, 46, -1.2, 1.2); c.stroke();
      limb(c, [[8, -98], [8, -14]], 2, '#fff');
      break;
    case 'shield':
      shape(c, col, c => { c.moveTo(-30, -76); c.lineTo(30, -76); c.lineTo(28, -28); c.lineTo(0, 0); c.lineTo(-28, -28); c.closePath(); }, 2.6);
      blob(c, 0, -44, 11, 11, accent, 2);
      break;
    case 'blaster':
      shape(c, '#343e52', c => c.roundRect(-24, -40, 56, 22, 6), 2.4);
      shape(c, col, c => c.roundRect(12, -36, 26, 12, 4), 1.8);
      shape(c, '#282e3c', c => c.roundRect(-18, -22, 14, 22, 3), 2);
      break;
    default:
      blob(c, 0, -28, 22, 22, col, 2.2);
  }
  c.restore();
}

export function registerWorldProps(PROP, inHand) {
  for (const a of WORLD_ANIMALS_LIST) {
    PROP[a.key] = (c, t, m) => drawAnimal(c, t, a, m);
  }
  for (const o of WORLD_OBJECTS_LIST) {
    const fn = (c, t) => drawObject(c, t, o);
    PROP[o.key] = fn;
    if (o.hand && inHand) inHand[o.key] = { f: fn, h: o.h, w: o.w, col: o.col, glowCol: o.glowCol };
  }
}

export function drawWorldPropPreview(canvas, spec, t = 0) {
  if (!canvas || !spec) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W * 0.5, H * 0.86);
  const sc = Math.min(1.05, (W * 0.65) / Math.max(40, spec.w * 2), (H * 0.72) / Math.max(40, spec.h));
  ctx.scale(sc, sc);
  if (spec.kind === 'animal') drawAnimal(ctx, t, spec, { go: 0.4 });
  else drawObject(ctx, t, spec);
  ctx.restore();
}
