// Painted sets. Each place has back() (drawn once, cached) and live() (every frame).
import { blob, shape, limb, INK, shade, basket, notes, steam, inHand, registerPropLookup, setRenderLight, getRenderLight } from './rig.js';
import { infoOf } from './names.js';
import { rng } from './rng.js';
import { OBJECTS } from './objects.js';
const { sin, cos, PI, abs, max, min } = Math;

const SKY = {
  dawn: ['#6f9fcb', '#f3b48c', '#ffe7b8'], day: ['#3f9fdc', '#9bd6ef', '#e4f6ee'],
  golden_hour: ['#b66b4c', '#f0a65a', '#ffe8a8'],
  dusk: ['#3d3873', '#c65f72', '#ffc07a'], night: ['#0b1534', '#1d3260', '#43618f'],
  blood_moon: ['#2b0a14', '#6b1c26', '#9e3838'],
};
export const INDOOR = new Set(['home', 'kitchen', 'lab', 'cave', 'hospital', 'cafe', 'office', 'mall', 'restaurant']);
const grad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

// ---------- scenery ----------
export function sky(c, S) {
  if (S.noSky) return;
  c.fillStyle = grad(c, 0, S.h + 20, SKY[S.time] || SKY.day); c.fillRect(0, 0, S.W, S.H);
  const r = S.rand, sx = S.W * (S.time === 'dusk' || S.time === 'golden_hour' ? .24 : .76), sy = { dawn: S.h * .72, day: S.h * .2, golden_hour: S.h * .68, dusk: S.h * .78, night: S.h * .24, blood_moon: S.h * .25 }[S.time] ?? S.h * .2;
  if (S.time === 'night' || S.time === 'blood_moon') {
    c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = .25 + r() * .7; c.beginPath(); c.arc(r() * S.W, r() * S.h * .9, (.6 + r() * 1.5) * S.u, 0, 7); c.fill(); } c.globalAlpha = 1;
    if (!globalThis.__KAS_DYNAMIC_SKY__ && S.weather !== 'storm' && S.weather !== 'rain') { glow(c, sx, sy, 190 * S.u, 'rgba(255,248,210,.4)'); c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(sx, sy, 42 * S.u, 0, 7); c.fill(); c.fillStyle = 'rgba(214,200,160,.5)'; for (const [a, b, d] of [[-12, -8, 8], [14, 6, 11], [-6, 18, 6]]) { c.beginPath(); c.arc(sx + a * S.u, sy + b * S.u, d * S.u, 0, 7); c.fill(); } }
  } else if (!globalThis.__KAS_DYNAMIC_SKY__ && S.weather !== 'rain' && S.weather !== 'storm') {
    glow(c, sx, sy, 270 * S.u, S.time === 'day' ? 'rgba(255,255,225,.75)' : 'rgba(255,222,150,.85)'); c.fillStyle = S.time === 'day' ? '#fffbe2' : '#ffe9a8'; c.beginPath(); c.arc(sx, sy, 46 * S.u, 0, 7); c.fill();
  }
  if (S.weather === 'rain' || S.weather === 'storm') { c.fillStyle = 'rgba(62,74,98,.55)'; c.fillRect(0, 0, S.W, S.h + 20); }
  // Aerial perspective horizon mist band blends sky softly into distant hills/buildings
  const hz = S.time === 'dawn' ? 'rgba(255,228,186,.34)' : S.time === 'golden_hour' ? 'rgba(255,204,118,.38)' : S.time === 'dusk' ? 'rgba(255,176,120,.30)' : S.time === 'blood_moon' ? 'rgba(165,48,54,.26)' : S.time === 'night' ? 'rgba(64,92,148,.22)' : 'rgba(228,248,246,.32)';
  c.fillStyle = grad(c, S.h - 110 * S.u, S.h + 28 * S.u, ['rgba(255,255,255,0)', hz]);
  c.fillRect(0, S.h - 110 * S.u, S.W, 138 * S.u);
}
const far = (S, col) => ({ dawn: shade(col, .22), day: col, golden_hour: shade(col, .08), dusk: shade(col, -.22), night: shade(col, -.45), blood_moon: shade(col, -.52) }[S.time] || col);
function hills(c, S, y, amp, col, seed) {
  c.fillStyle = far(S, col); c.beginPath(); c.moveTo(0, S.H);
  for (let x = 0; x <= S.W; x += 8) { const k = x / S.W * 6 + seed; c.lineTo(x, y - (sin(k) * .5 + sin(k * 2.3 + 1) * .3 + .5) * amp); }
  c.lineTo(S.W, S.H); c.fill();
  // Soft valley fog base for multi-plane cinematic distance depth
  const mist = S.time === 'night' ? 'rgba(28,44,82,.24)' : S.time === 'blood_moon' ? 'rgba(92,24,32,.26)' : S.time === 'golden_hour' ? 'rgba(255,206,128,.22)' : S.time === 'dusk' ? 'rgba(255,190,150,.18)' : 'rgba(232,248,246,.22)';
  c.fillStyle = grad(c, y - amp * .35, y + 18 * S.u, ['rgba(255,255,255,0)', mist]);
  c.fillRect(0, y - amp * .35, S.W, amp * .35 + 18 * S.u);
}
function peaks(c, S, y, amp, col, seed) {
  const r = rng(seed); c.fillStyle = far(S, col); c.beginPath(); c.moveTo(-20, S.H); let x = -60 * S.u;
  while (x < S.W + 80) { const w = (120 + r() * 170) * S.u; c.lineTo(x, y - r() * amp * .25); c.lineTo(x + w * .5, y - amp * (.55 + r() * .45)); x += w; }
  c.lineTo(S.W + 90, S.H); c.fill();
}
function ground(c, S, a, b) {
  c.fillStyle = grad(c, S.h, S.H, [a, b]); c.fillRect(0, S.h, S.W, S.H - S.h);
  const r = rng(S.seed + 5);
  // Soft warm dappled sun pools & darker soil patches
  c.fillStyle = 'rgba(0,0,0,.055)';
  for (let i = 0; i < 24; i++) { c.beginPath(); c.ellipse(r() * S.W, S.h + r() * (S.H - S.h), (20 + r() * 60) * S.u, (2 + r() * 5) * S.u, 0, 0, 7); c.fill(); }
  if (S.time !== 'night' && S.weather !== 'rain' && S.weather !== 'storm') {
    c.fillStyle = S.time === 'dusk' ? 'rgba(255,205,130,.08)' : 'rgba(255,252,215,.085)';
    for (let i = 0; i < 10; i++) { c.beginPath(); c.ellipse(r() * S.W, S.h + (0.12 + r() * 0.78) * (S.H - S.h), (38 + r() * 88) * S.u, (6 + r() * 14) * S.u, 0, 0, 7); c.fill(); }
  }
  // Fine tactile earth pebbles & tiny grass tufts so ground feels richly painted instead of flat
  const isGreen = typeof a === 'string' && a.startsWith('#') && a.length >= 7 && parseInt(a.slice(3, 5), 16) > parseInt(a.slice(1, 3), 16) + 8;
  for (let i = 0; i < 34; i++) {
    const px = r() * S.W, py = S.h + (0.04 + r() * 0.92) * (S.H - S.h), sz = (1.5 + r() * 2.8) * S.u;
    if (isGreen && i % 2 === 0) {
      c.strokeStyle = 'rgba(42,84,38,.36)'; c.lineWidth = max(1, 1.5 * S.u); c.lineCap = 'round';
      c.beginPath(); c.moveTo(px, py); c.lineTo(px - 2.5 * sz, py - 3.6 * sz); c.moveTo(px, py); c.lineTo(px + 2 * sz, py - 3.2 * sz); c.stroke();
    } else {
      c.fillStyle = i % 3 === 0 ? 'rgba(255,244,220,.16)' : 'rgba(48,30,18,.14)';
      c.beginPath(); c.ellipse(px, py, sz * 1.4, sz * 0.75, 0, 0, 7); c.fill();
    }
  }
}
function at(c, x, y, s, f, flip) { c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); f(c); c.restore(); }
function sugarPalm(c, x, y, s) { // Cambodia's thnot palm
  at(c, x, y, s, c => {
    limb(c, [[0, 0], [-3, -90], [2, -188]], 12, '#6d5443');
    for (let i = 0; i < 13; i++) { const a = PI * .86 + i * PI * 1.28 / 12; c.save(); c.translate(2, -194); c.rotate(a); shape(c, i % 2 ? '#3f7a45' : '#4f9450', c => { c.moveTo(0, -2); c.lineTo(26, -4); c.lineTo(62, -19); c.lineTo(56, -8); c.lineTo(70, -6); c.lineTo(58, 1); c.lineTo(68, 9); c.lineTo(54, 9); c.lineTo(56, 18); c.lineTo(26, 5); c.closePath(); }, 1.8); c.restore(); }
    for (const q of [-9, 1, 11]) blob(c, q, -183, 7, 7, '#5a3b4c', 1.8);
  });
}
function tree(c, x, y, s, col = '#4f9148', fruit) {
  at(c, x, y, s, c => {
    limb(c, [[0, 0], [-2, -62], [4, -100]], 17, '#7a5538'); limb(c, [[0, -60], [-30, -98]], 9, '#7a5538'); limb(c, [[2, -66], [32, -104]], 9, '#7a5538');
    shape(c, col, c => { c.moveTo(-74, -104); c.bezierCurveTo(-96, -142, -62, -176, -34, -168); c.bezierCurveTo(-22, -208, 34, -208, 42, -170); c.bezierCurveTo(78, -176, 96, -136, 72, -106); c.bezierCurveTo(56, -78, 20, -88, 6, -88); c.bezierCurveTo(-22, -76, -58, -78, -74, -104); });
    // Multi-tone canopy depth: shaded underside cluster + soft sunlit crown foliage
    const baseHex = col.startsWith('#') ? col : '#4f9148', lx = getRenderLight().lx;
    c.fillStyle = 'rgba(18,46,24,.20)'; for (const [a, b, r] of [[-28, -98, 28], [24, -100, 26], [0, -96, 30]]) { c.beginPath(); c.ellipse(a - lx * 6, b, r, r * .44, 0, 0, 7); c.fill(); }
    c.fillStyle = shade(baseHex, .18); for (const [a, b, r] of [[-30, -138, 22], [16, -166, 24], [46, -128, 16]]) { c.beginPath(); c.ellipse(a + lx * 4, b - 2, r, r * .52, -.25 * lx, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,252,210,.14)'; for (const [a, b, r] of [[lx * 14, -172, 18], [lx * 38, -136, 13]]) { c.beginPath(); c.ellipse(a, b, r, r * .42, -.2 * lx, 0, 7); c.fill(); }
    if (fruit) for (const [a, b] of [[-46, -96], [-14, -104], [24, -98], [54, -112], [2, -138]]) blob(c, a, b, 7, 9, '#f0a93a', 2);
  });
}
function bush(c, x, y, s, col = '#4a8a44') { at(c, x, y, s, c => { shape(c, col, c => { c.moveTo(-50, 0); c.bezierCurveTo(-66, -28, -38, -44, -26, -34); c.bezierCurveTo(-16, -60, 18, -58, 24, -34); c.bezierCurveTo(46, -42, 62, -20, 50, 0); c.closePath(); }); }); }
function banana(c, x, y, s) { at(c, x, y, s, c => { limb(c, [[0, 0], [2, -70]], 13, '#93a85a'); for (const a of [-2.75, -2.2, -1.75, -1.3, -.85, -.35]) { c.save(); c.translate(2, -72); c.rotate(a); shape(c, '#5fae4e', c => { c.moveTo(0, 0); c.quadraticCurveTo(38, -18, 80, 4); c.quadraticCurveTo(38, 14, 0, 0); }, 2); c.strokeStyle = '#3d8138'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2, 0); c.lineTo(72, 3); c.stroke(); c.restore(); } }); }
function grass(c, x, y, s, col = '#4b8f44') { at(c, x, y, s, c => { c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round'; for (const a of [-12, -5, 1, 7, 13]) { c.beginPath(); c.moveTo(a * .4, 0); c.quadraticCurveTo(a * .6, -10, a, -19 + abs(a) * .4); c.stroke(); } }); }
function stiltHouse(c, x, y, s, wall = '#a9764a', roof = '#b04f3c', flip, dark) {
  at(c, x, y, s, c => {
    for (const q of [-92, -46, 0, 46, 92]) limb(c, [[q, 0], [q, -64]], 8, '#6b4a33');
    shape(c, wall, c => c.rect(-106, -140, 212, 78)); c.strokeStyle = 'rgba(50,25,15,.28)'; c.lineWidth = 2; for (let i = -96; i < 106; i += 14) { c.beginPath(); c.moveTo(i, -139); c.lineTo(i, -63); c.stroke(); }
    shape(c, roof, c => { c.moveTo(-128, -134); c.lineTo(-74, -206); c.lineTo(-88, -220); c.lineTo(0, -212); c.lineTo(88, -220); c.lineTo(74, -206); c.lineTo(128, -134); c.closePath(); });
    c.strokeStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-118 + i * 12, -147 - i * 15); c.lineTo(118 - i * 12, -147 - i * 15); c.stroke(); }
    shape(c, dark ? '#141421' : '#4a2f24', c => c.rect(-18, -124, 34, 62)); for (const q of [-78, 44]) shape(c, dark ? '#141421' : '#ffe2a0', c => c.rect(q, -120, 34, 28));
    limb(c, [[-16, -62], [-34, 0]], 5, '#8a6242'); limb(c, [[14, -62], [-4, 0]], 5, '#8a6242'); for (let i = 1; i < 6; i++) limb(c, [[-16 - i * 3, -62 + i * 10.5], [14 - i * 3, -62 + i * 10.5]], 3, '#8a6242');
  }, flip);
}
function lily(c, x, y, s) { at(c, x, y, s, c => { blob(c, 0, 0, 27, 8, '#4f9a5b', 2); blob(c, 5, -9, 6, 12, '#f2a0bd', 1.8, .5); blob(c, -5, -9, 6, 12, '#f2a0bd', 1.8, -.5); blob(c, 0, -11, 6, 13, '#f8c1d3', 1.8); }); }
function tower(c, x, y, s) { // prasat tower
  at(c, x, y, s, c => {
    const st = '#a39a88'; shape(c, st, c => c.rect(-52, -120, 104, 120)); shape(c, '#2b2730', c => { c.moveTo(-17, 0); c.lineTo(-17, -62); c.quadraticCurveTo(0, -84, 17, -62); c.lineTo(17, 0); c.closePath(); });
    let w = 60, yy = -120; for (let i = 0; i < 6; i++) { const h = 30 - i * 2; shape(c, i % 2 ? '#978d7a' : '#aca391', c => { c.moveTo(-w, yy); c.lineTo(-w + 6, yy - h); c.lineTo(w - 6, yy - h); c.lineTo(w, yy); c.closePath(); }); yy -= h; w -= 9; } shape(c, st, c => { c.moveTo(-9, yy); c.quadraticCurveTo(0, yy - 38, 9, yy); c.closePath(); });
    c.strokeStyle = 'rgba(40,40,45,.25)'; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-51, -i * 20); c.lineTo(51, -i * 20); c.stroke(); } c.fillStyle = 'rgba(85,130,70,.6)'; c.beginPath(); c.ellipse(-36, -118, 20, 7, 0, 0, 7); c.ellipse(34, -60, 13, 6, 0, 0, 7); c.fill();
  });
}
function room(c, S, wallA, wallB, floorA, floorB) {
  const f = S.h + (S.g - S.h) * .35; S.f = f;
  c.fillStyle = grad(c, 0, f, [wallA, wallB]); c.fillRect(0, 0, S.W, f);
  // Crown molding + soft ceiling ambient shadow
  c.fillStyle = 'rgba(255,255,255,.24)'; c.fillRect(0, 0, S.W, 11 * S.u);
  c.fillStyle = grad(c, 11 * S.u, 52 * S.u, ['rgba(28,16,22,.16)', 'rgba(28,16,22,0)']); c.fillRect(0, 11 * S.u, S.W, 41 * S.u);
  // Subtle wood wall paneling + lower wainscot trim
  c.strokeStyle = 'rgba(50,25,15,.12)'; c.lineWidth = 1.8 * S.u;
  for (let x = 0; x < S.W; x += 54 * S.u) { c.beginPath(); c.moveTo(x, 11 * S.u); c.lineTo(x, f); c.stroke(); }
  const wh = 82 * S.u;
  c.fillStyle = 'rgba(42,24,16,.10)'; c.fillRect(0, f - wh, S.W, wh);
  c.strokeStyle = 'rgba(42,24,16,.20)'; c.beginPath(); c.moveTo(0, f - wh); c.lineTo(S.W, f - wh); c.stroke();
  // Corner AO shading (left & right walls feel genuinely enclosed!)
  const leftAo = c.createLinearGradient(0, 0, S.W * .16, 0);
  leftAo.addColorStop(0, 'rgba(20,12,24,.22)'); leftAo.addColorStop(1, 'rgba(20,12,24,0)');
  c.fillStyle = leftAo; c.fillRect(0, 0, S.W * .16, f);
  const rightAo = c.createLinearGradient(S.W, 0, S.W * .84, 0);
  rightAo.addColorStop(0, 'rgba(20,12,24,.22)'); rightAo.addColorStop(1, 'rgba(20,12,24,0)');
  c.fillStyle = rightAo; c.fillRect(S.W * .84, 0, S.W * .16, f);

  // Perspective wooden floor with plank joints & soft wood grain highlights
  c.fillStyle = grad(c, f, S.H, [floorA, floorB]); c.fillRect(0, f, S.W, S.H - f);
  c.strokeStyle = 'rgba(50,25,15,.18)'; c.lineWidth = 1.8 * S.u;
  for (let i = 1; i <= 6; i++) {
    const y = f + (S.H - f) * (i / 6) ** 1.4;
    c.beginPath(); c.moveTo(0, y); c.lineTo(S.W, y); c.stroke();
  }
  for (let x = 0; x < S.W; x += 92 * S.u) {
    c.beginPath(); c.moveTo(x, f); c.lineTo(x + (x - S.W / 2) * .28, S.H); c.stroke();
  }
  c.fillStyle = 'rgba(255,235,200,.06)';
  for (let i = 0; i < 6; i += 2) {
    const y0 = f + (S.H - f) * (i / 6) ** 1.4;
    const y1 = f + (S.H - f) * ((i + 1) / 6) ** 1.4;
    c.fillRect(0, y0, S.W, y1 - y0);
  }
  // Baseboard + wall-meets-floor AO crease shadow
  c.fillStyle = shade(floorA, -.3); c.fillRect(0, f - 10 * S.u, S.W, 10 * S.u);
  c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(0, f - 10 * S.u, S.W, 2 * S.u);
  c.fillStyle = grad(c, f, f + 24 * S.u, ['rgba(18,10,16,.24)', 'rgba(18,10,16,0)']); c.fillRect(0, f, S.W, 24 * S.u);
}
function windowView(c, S, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = grad(c, y, y + h, SKY[S.time]); c.fillRect(x, y, w, h);
  if (S.time === 'night') { c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(x + w * .7, y + h * .3, 14 * S.u, 0, 7); c.fill(); }
  else if (S.weather !== 'rain' && S.weather !== 'storm') { c.fillStyle = 'rgba(255,246,198,.85)'; c.beginPath(); c.arc(x + w * (S.time === 'dusk' ? .25 : .75), y + h * .28, 16 * S.u, 0, 7); c.fill(); }
  c.fillStyle = far(S, '#5c9c58'); c.beginPath(); c.ellipse(x + w * .3, y + h * 1.05, w * .6, h * .35, 0, 0, 7); c.ellipse(x + w * .9, y + h * 1.1, w * .5, h * .4, 0, 0, 7); c.fill();
  // Diagonal glass reflection sheen
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.beginPath(); c.moveTo(x + w * .12, y + h); c.lineTo(x + w * .34, y); c.lineTo(x + w * .48, y); c.lineTo(x + w * .26, y + h); c.closePath(); c.fill();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 13 * S.u; c.strokeRect(x, y, w, h); c.strokeStyle = '#8c5d3a'; c.lineWidth = 8 * S.u; c.strokeRect(x, y, w, h);
  c.lineWidth = 5 * S.u; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * .52); c.lineTo(x + w, y + h * .52); c.stroke();
  shape(c, '#a87d56', c => c.roundRect(x - 10 * S.u, y + h - 2 * S.u, w + 20 * S.u, 10 * S.u, 2 * S.u), 2 * S.u);
  // Soft diagonal window light shaft across floor
  if (S.weather !== 'rain' && S.weather !== 'storm') {
    const col = S.time === 'night' ? 'rgba(170,210,255,.09)' : S.time === 'dusk' ? 'rgba(255,180,120,.16)' : S.time === 'dawn' ? 'rgba(255,220,160,.14)' : 'rgba(255,250,210,.13)';
    c.save(); c.fillStyle = grad(c, y + h, S.H, [col, 'rgba(255,255,255,0)']);
    c.beginPath(); c.moveTo(x + 4 * S.u, y + h); c.lineTo(x + w - 4 * S.u, y + h); c.lineTo(x + w + 110 * S.u, S.H); c.lineTo(x - 36 * S.u, S.H); c.closePath(); c.fill(); c.restore();
  }
  (S.windows ||= []).push([x, y, w, h]);
}
function bunting(c, S, y, n = 2) {
  for (let k = 0; k < n; k++) { const y0 = y + k * 46 * S.u; c.strokeStyle = 'rgba(40,20,20,.6)'; c.lineWidth = 2 * S.u; c.beginPath(); c.moveTo(0, y0); c.quadraticCurveTo(S.W / 2, y0 + 78 * S.u, S.W, y0); c.stroke(); const m = Math.round(S.W / (48 * S.u)); for (let i = 0; i < m; i++) { const q = (i + .5) / m, yy = y0 + 78 * S.u * 2 * q * (1 - q); c.fillStyle = ['#e0503f', '#f3c94b', '#2f9a94', '#f2ebe2'][(i + k) % 4]; c.beginPath(); c.moveTo(q * S.W - 13 * S.u, yy); c.lineTo(q * S.W + 13 * S.u, yy); c.lineTo(q * S.W, yy + 25 * S.u); c.fill(); } }
}
const water = (c, S, y0, y1, a, b) => { c.fillStyle = grad(c, y0, y1, [far(S, a), far(S, b)]); c.fillRect(0, y0, S.W, y1 - y0); };
function ripples(c, S, y0, y1) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2.5 * S.u; c.lineCap = 'round'; const r = rng(S.seed); for (let i = 0; i < 24; i++) { const y = y0 + r() * (y1 - y0), x = ((r() * S.W + S.t * (14 + r() * 22) * S.u) % (S.W + 90)) - 45, w = (16 + r() * 34) * S.u; c.globalAlpha = .3 + .5 * abs(sin(S.t * 1.4 + i)); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 4 * S.u, x + w, y); c.stroke(); } c.globalAlpha = 1; }

const rows = (S, n) => Array.from({ length: n }, (_, i) => (i + .5) / n * S.W);

export const SETS = {
  village: {
    back(c, S) { sky(c, S); hills(c, S, S.h + 8, 90 * S.u, '#7fb58a', 2); sugarPalm(c, S.W * .88, S.h + 12, S.u * .95); sugarPalm(c, S.W * .1, S.h + 16, S.u * 1.05); ground(c, S, '#b9a06a', '#c98f5c'); c.fillStyle = far(S, '#83b265'); c.fillRect(0, S.h, S.W, 26 * S.u); stiltHouse(c, S.W * .26, S.h + 62 * S.u, S.u * 1.08); stiltHouse(c, S.W * .72, S.h + 44 * S.u, S.u * .86, '#b98a58', '#47707a', 1); banana(c, S.W * .5, S.h + 42 * S.u, S.u * 1.1); bush(c, S.W * .97, S.h + 62 * S.u, S.u); },
  },
  field: {
    back(c, S) { sky(c, S); hills(c, S, S.h + 4, 74 * S.u, '#86b9a0', 5); for (const [x, s] of [[.1, .8], [.18, .62], [.62, .7], [.86, 1]]) sugarPalm(c, S.W * x, S.h + 8, S.u * s); ground(c, S, '#8fbf5d', '#a88552'); for (let i = 0; i < 4; i++) { const y = S.h + (14 + i * 26) * S.u; c.fillStyle = i % 2 ? far(S, '#a5cc66') : far(S, '#78ad52'); c.fillRect(0, y, S.W, 13 * S.u); } if (S.grow < .2) { c.fillStyle = '#b58d5e'; c.fillRect(0, S.g - 58 * S.u, S.W, S.H); c.strokeStyle = 'rgba(75,45,25,.5)'; c.lineWidth = 3 * S.u; const r = rng(9); for (let i = 0; i < 22; i++) { let x = r() * S.W, y = S.g - 40 * S.u + r() * (S.H - S.g + 30 * S.u); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .3) * 44 * S.u; y += (r() - .5) * 18 * S.u; c.lineTo(x, y); } c.stroke(); } } },
    live(c, S) { if (S.grow < .2) return; const col = S.grow > .6 ? '#e3b64a' : '#69ac4c', n = Math.round(S.W / (19 * S.u)); for (const [y, s] of [[S.g - 46 * S.u, .8], [S.g - 26 * S.u, 1]]) for (const x of rows(S, n)) rice(c, x, y, S.u * s * (.6 + S.grow * .6), col, sin(S.t * 1.8 + x * .012) * .11 * S.wind, S.grow); },
    front(c, S) { if (S.grow < .2) return; const n = Math.round(S.W / (26 * S.u)); for (const x of rows(S, n)) rice(c, x, S.H + 8 * S.u, S.u * 1.25 * (.6 + S.grow * .5), S.grow > .6 ? '#d4a43c' : '#5a9d42', sin(S.t * 1.8 + x * .01) * .11 * S.wind, S.grow); },
  },
  garden: {
    back(c, S) { sky(c, S); hills(c, S, S.h + 4, 80 * S.u, '#79b184', 1); tree(c, S.W * .08, S.h + 34 * S.u, S.u * 1.1); banana(c, S.W * .93, S.h + 40 * S.u, S.u * 1.25); ground(c, S, '#8dba61', '#7f5a3c'); for (let x = 0; x < S.W + 40; x += 40 * S.u) limb(c, [[x, S.h + 42 * S.u], [x, S.h + 2 * S.u]], 5 * S.u, '#b98a58'); for (const q of [12, 28]) limb(c, [[-5, S.h + q * S.u], [S.W + 5, S.h + q * S.u]], 4 * S.u, '#a9764a'); for (const [y, h] of [[S.g - 46 * S.u, 22], [S.H - 34 * S.u, 40]]) { c.fillStyle = '#5f3f2a'; c.beginPath(); c.roundRect(-20, y, S.W + 40, h * S.u, 12 * S.u); c.fill(); c.fillStyle = 'rgba(255,220,170,.12)'; c.fillRect(0, y, S.W, 5 * S.u); } },
    live(c, S) { crops(c, S, S.g - 34 * S.u, 1.05, Math.round(S.W / (92 * S.u)), 0); },
    front(c, S) { crops(c, S, S.H - 14 * S.u, 1.4, Math.round(S.W / (118 * S.u)), 1); },
  },
  home: { back(c, S) { room(c, S, '#d9b382', '#c6965f', '#9c6b43', '#7c5033'); windowView(c, S, S.W * .62, S.f - 290 * S.u, 170 * S.u, 150 * S.u); at(c, S.W * .2, S.f, S.u, c => { shape(c, '#7c4f35', c => c.roundRect(-66, -146, 132, 146, 5)); for (const y of [-136, -92, -48]) shape(c, '#986644', c => c.roundRect(-58, y, 116, 38, 3), 2); blob(c, -32, -158, 13, 16, '#5d8a91'); blob(c, 4, -155, 12, 13, '#d0803f'); blob(c, 36, -160, 10, 18, '#d8c06a'); }); at(c, S.W * .42, S.f - 190 * S.u, S.u, c => { shape(c, '#6f4b30', c => c.rect(-44, -34, 88, 68)); shape(c, '#f1e4c0', c => c.rect(-36, -26, 72, 52), 1.5); c.fillStyle = '#7fb58a'; c.fillRect(-35, 4, 70, 21); c.fillStyle = '#b04f3c'; c.beginPath(); c.moveTo(-14, 4); c.lineTo(4, -14); c.lineTo(22, 4); c.fill(); }); c.fillStyle = '#b5423c'; c.beginPath(); c.ellipse(S.W * .5, S.g + 10 * S.u, min(S.W * .42, 420 * S.u), 48 * S.u, 0, 0, 7); c.fill(); c.strokeStyle = '#f0d69c'; c.lineWidth = 4 * S.u; c.beginPath(); c.ellipse(S.W * .5, S.g + 10 * S.u, min(S.W * .39, 390 * S.u), 40 * S.u, 0, 0, 7); c.stroke(); } },
  kitchen: { back(c, S) { room(c, S, '#e6cfa0', '#d8ae72', '#a8785a', '#805740'); windowView(c, S, S.W * .14, S.f - 280 * S.u, 150 * S.u, 130 * S.u); at(c, S.W * .72, S.f, S.u, c => { shape(c, '#8d6a50', c => c.rect(-150, -82, 300, 82)); shape(c, '#b7936f', c => c.rect(-158, -94, 316, 15)); for (const x of [-92, 4]) { shape(c, '#2d2326', c => { c.moveTo(x - 24, -8); c.lineTo(x - 24, -44); c.quadraticCurveTo(x, -62, x + 24, -44); c.lineTo(x + 24, -8); c.closePath(); }); blob(c, x, -108, 36, 18, '#4d545c'); } shape(c, '#7c4f35', c => c.rect(-150, -226, 300, 11)); for (let i = 0; i < 6; i++) blob(c, -122 + i * 48, -242, 14, 16, ['#d0803f', '#5d8a91', '#d8c06a', '#b5423c', '#6f9e3f', '#efe4cf'][i]); }); } },
  school: { back(c, S) { sky(c, S); hills(c, S, S.h + 4, 70 * S.u, '#7fb58a', 3); ground(c, S, '#c9a86d', '#b98558'); at(c, S.W * .5, S.h + 52 * S.u, S.u * min(1.15, S.W / S.u / 640), c => { shape(c, '#f0dca6', c => c.rect(-270, -150, 540, 150)); shape(c, '#b04f3c', c => { c.moveTo(-296, -146); c.lineTo(-236, -214); c.lineTo(236, -214); c.lineTo(296, -146); c.closePath(); }); for (let i = 0; i < 5; i++) { const x = -226 + i * 113; if (i === 2) shape(c, '#6b4a33', c => c.rect(x - 28, -108, 56, 108)); else shape(c, '#6fb0c4', c => c.rect(x - 30, -108, 60, 54)); } shape(c, '#2f6da3', c => c.roundRect(-92, -182, 184, 31, 4)); c.fillStyle = '#fff'; c.font = '700 20px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText('សាលារៀន', 0, -160); }); tree(c, S.W * .05, S.h + 70 * S.u, S.u * 1.2); tree(c, S.W * .96, S.h + 64 * S.u, S.u, '#5c9c4c'); } },
  market: { back(c, S) { sky(c, S); ground(c, S, '#c7a878', '#a97d56'); const n = max(2, Math.round(S.W / (300 * S.u))); for (let i = 0; i < n; i++) at(c, (i + .5) / n * S.W, S.h + 72 * S.u, S.u * 1.12, c => { for (const x of [-112, 112]) limb(c, [[x, 0], [x, -206]], 6, '#7c5a3c'); const cols = [['#d9483f', '#f6ead2'], ['#2f8f88', '#f6ead2'], ['#e2a032', '#f6ead2'], ['#4b6fb0', '#f6ead2']][i % 4]; for (let k = 0; k < 8; k++) { c.fillStyle = cols[k % 2]; c.beginPath(); c.moveTo(-112 + k * 28, -238); c.lineTo(-84 + k * 28, -238); c.lineTo(-96 + k * 32, -188); c.arc(-112 + k * 32, -188, 16, 0, PI); c.closePath(); c.fill(); } c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-112, -238); c.lineTo(112, -238); c.lineTo(128, -188); c.lineTo(-128, -188); c.closePath(); c.stroke(); shape(c, '#9c6b43', c => c.rect(-122, -66, 244, 66)); for (let k = 0; k < 4; k++) basket(c, -90 + k * 60, -78, 27); }); bunting(c, S, 14 * S.u, 1); } },
  forest: {
    back(c, S) { sky(c, S); c.fillStyle = far(S, '#8fbf94'); c.globalAlpha = .75; c.fillRect(0, S.h * .35, S.W, S.h); c.globalAlpha = 1; const r = rng(S.seed + 1); for (let i = 0; i < 12; i++) { c.fillStyle = far(S, '#6b9c78'); const x = (i + r() * .7) / 12 * S.W; c.fillRect(x, 0, (14 + r() * 16) * S.u, S.h + 30); } ground(c, S, '#5f9050', '#6b5a3c'); const n = max(3, Math.round(S.W / (210 * S.u))); for (let i = 0; i < n; i++) tree(c, (i + .2 + r() * .6) / n * S.W, S.h + (26 + r() * 40) * S.u, S.u * (1.35 + r() * .55), ['#417c42', '#4f9148', '#3a7049'][i % 3]); for (let i = 0; i < 7; i++) bush(c, r() * S.W, S.h + (46 + r() * 34) * S.u, S.u * (.6 + r() * .5), '#3f7a3f'); c.fillStyle = '#d08a35'; for (let i = 0; i < 40; i++) { c.globalAlpha = .8; c.beginPath(); c.ellipse(r() * S.W, S.g - 20 * S.u + r() * (S.H - S.g + 20 * S.u), 7 * S.u, 3 * S.u, r() * 3, 0, 7); c.fill(); } c.globalAlpha = 1; },
    live(c, S) { if (S.time === 'night') fireflies(c, S); else if (S.time !== 'dusk') { c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 4; i++) { c.globalAlpha = .1 + .05 * sin(S.t * .7 + i); c.fillStyle = '#fff0b8'; c.beginPath(); const x = S.W * (.12 + i * .25); c.moveTo(x, 0); c.lineTo(x + 70 * S.u, 0); c.lineTo(x - 70 * S.u, S.g); c.lineTo(x - 210 * S.u, S.g); c.fill(); } c.restore(); } },
  },
  river: {
    back(c, S) { sky(c, S); hills(c, S, S.h - 6, 110 * S.u, '#6ea27e', 4); sugarPalm(c, S.W * .86, S.h + 4, S.u * .8); sugarPalm(c, S.W * .12, S.h + 4, S.u * .64); water(c, S, S.h, S.H, '#5db6cf', '#2c7796'); c.fillStyle = grad(c, S.g - 24 * S.u, S.H, ['#93a860', '#8a6a44']); c.beginPath(); c.moveTo(0, S.g - 20 * S.u); for (let x = 0; x <= S.W; x += 20) c.lineTo(x, S.g - 22 * S.u + sin(x * .011) * 7 * S.u); c.lineTo(S.W, S.H); c.lineTo(0, S.H); c.fill(); for (let i = 0; i < 12; i++) grass(c, S.W * (i + .4) / 12, S.g - 12 * S.u, S.u * 1.2, far(S, '#4b8f44')); },
    live(c, S) { ripples(c, S, S.h + 8, S.g - 34 * S.u); for (const [x, y] of [[.18, .4], [.44, .22], [.8, .5]]) lily(c, S.W * x, S.h + (S.g - S.h) * y + sin(S.t + x * 9) * 2, S.u * .8); },
  },
  mountain: { back(c, S) { sky(c, S); peaks(c, S, S.h + 10, 300 * S.u, '#9db9cf', 8); peaks(c, S, S.h + 20, 200 * S.u, '#7aa08f', 3); ground(c, S, '#86a565', '#857052'); const r = rng(4); for (let i = 0; i < 8; i++) blob(c, r() * S.W, S.h + (26 + r() * 60) * S.u, (18 + r() * 30) * S.u, (12 + r() * 15) * S.u, '#9a948a', 2.4 * S.u); bush(c, S.W * .04, S.h + 50 * S.u, S.u * 1.2); tree(c, S.W * .93, S.h + 40 * S.u, S.u * 1.15, '#4a8a4c'); for (let i = 0; i < 9; i++) grass(c, S.W * (i + .3) / 9, S.g - 30 * S.u, S.u); } },
  ruins: { back(c, S) { sky(c, S); hills(c, S, S.h, 60 * S.u, '#6f9c78', 6); const m = S.W / 2; tower(c, m - min(S.W * .33, 330 * S.u), S.h + 44 * S.u, S.u * .92); tower(c, m + min(S.W * .33, 330 * S.u), S.h + 44 * S.u, S.u * .92); tower(c, m, S.h + 40 * S.u, S.u * 1.4); ground(c, S, '#8f9a6b', '#8d8470'); c.fillStyle = '#b3aa97'; c.beginPath(); c.moveTo(m - 80 * S.u, S.h + 40 * S.u); c.lineTo(m + 80 * S.u, S.h + 40 * S.u); c.lineTo(m + 330 * S.u, S.H); c.lineTo(m - 330 * S.u, S.H); c.fill(); c.strokeStyle = 'rgba(60,55,50,.3)'; c.lineWidth = 2.5 * S.u; for (let i = 0; i < 6; i++) { const y = S.h + 40 * S.u + (S.H - S.h) * (i / 6) ** 1.5; c.beginPath(); c.moveTo(m - 340 * S.u, y); c.lineTo(m + 340 * S.u, y); c.stroke(); } tree(c, S.W * .03, S.h + 60 * S.u, S.u * 1.5, '#417c42'); tree(c, S.W * .98, S.h + 66 * S.u, S.u * 1.4, '#417c42'); } },
  road: { loop: 1, far(c, S) { hills(c, S, S.h + 4, 80 * S.u, '#82b98c', 7); }, back(c, S) { for (const [x, s] of [[.13, 1.05], [.33, .7], [.66, .8], [.87, 1.1]]) sugarPalm(c, S.W * x, S.h + 14, S.u * s); ground(c, S, '#8bb85e', '#7da652'); c.fillStyle = grad(c, S.g - 56 * S.u, S.H, ['#c4714a', '#a9573a']); c.fillRect(0, S.g - 52 * S.u, S.W, S.H); c.fillStyle = 'rgba(255,230,190,.22)'; for (const y of [S.g - 22 * S.u, S.g + 44 * S.u]) c.fillRect(0, y, S.W, 7 * S.u); stiltHouse(c, S.W * .48, S.h + 42 * S.u, S.u * .62); for (let i = 0; i < 12; i++) grass(c, S.W * (i + .5) / 12, S.g - 50 * S.u, S.u * 1.1); } },
  park: { back(c, S) { sky(c, S); hills(c, S, S.h + 6, 70 * S.u, '#8cc491', 3.4); ground(c, S, '#8fc763', '#6ea64c'); tree(c, S.W * .1, S.h + 46 * S.u, S.u * 1.3); tree(c, S.W * .9, S.h + 40 * S.u, S.u * 1.2, '#5da650'); tree(c, S.W * .62, S.h + 20 * S.u, S.u * .8, '#6aae58'); c.fillStyle = '#dcc493'; c.beginPath(); c.ellipse(S.W * .5, S.g + 10 * S.u, S.W * .62, 40 * S.u, 0, 0, 7); c.fill(); at(c, S.W * .34, S.h + 60 * S.u, S.u, c => { shape(c, '#b07a45', c => c.roundRect(-58, -34, 116, 9, 3)); shape(c, '#b07a45', c => c.roundRect(-58, -56, 116, 9, 3)); for (const x of [-46, 46]) limb(c, [[x, -56], [x, 0]], 5, '#4d545c'); }); flowers(c, S.W * .78, S.h + 66 * S.u, S.u); flowers(c, S.W * .2, S.h + 80 * S.u, S.u); } },
  haunted: {
    back(c, S) {
      sky(c, S); hills(c, S, S.h + 4, 60 * S.u, '#4a6462', 2); ground(c, S, '#4d6448', '#42362e');
      // Rusted wrought-iron spooky fence with spiked finials behind house foreground
      c.strokeStyle = '#1f1b24'; c.lineWidth = 3 * S.u;
      c.beginPath(); c.moveTo(0, S.h + 52 * S.u); c.lineTo(S.W, S.h + 52 * S.u); c.stroke();
      for (let x = 18 * S.u; x < S.W; x += 34 * S.u) {
        if (abs(x - S.W * .5) < 58 * S.u) continue;
        c.beginPath(); c.moveTo(x, S.h + 74 * S.u); c.lineTo(x, S.h + 18 * S.u); c.stroke();
      }
      stiltHouse(c, S.W * .5, S.h + 64 * S.u, S.u * 1.7, '#645452', '#423446', 0, 1);
      // Hanging moss strands + dead gnarled trees on both sides
      c.strokeStyle = '#384f34'; c.lineWidth = 2.6 * S.u;
      for (const ox of [-92, -48, 22, 74, 118]) {
        c.beginPath(); c.moveTo(S.W * .5 + ox * S.u, S.h - 142 * S.u); c.lineTo(S.W * .5 + (ox + 4) * S.u, S.h - (108 + abs(ox % 17)) * S.u); c.stroke();
      }
      at(c, S.W * .1, S.h + 60 * S.u, S.u * 1.5, c => { limb(c, [[0, 0], [4, -90], [-6, -150]], 14, '#362830'); limb(c, [[3, -80], [44, -126], [56, -168]], 8, '#362830'); limb(c, [[0, -100], [-40, -136]], 7, '#362830'); limb(c, [[40, -122], [72, -126]], 5, '#362830'); });
      bush(c, S.W * .93, S.h + 70 * S.u, S.u * 1.4, '#324834');
      for (let i = 0; i < 12; i++) grass(c, S.W * (i + .4) / 12, S.g - 34 * S.u, S.u * 1.4, '#3e5438');
      // Subtle cobweb in upper eaves corner
      c.strokeStyle = 'rgba(220,230,245,.26)'; c.lineWidth = 1.4 * S.u;
      for (let i = 0; i <= 4; i++) { const a = i / 4 * (PI / 2); c.beginPath(); c.moveTo(S.W * .5 - 152 * S.u, S.h - 148 * S.u); c.lineTo(S.W * .5 - 152 * S.u + cos(a) * 44 * S.u, S.h - 148 * S.u + sin(a) * 44 * S.u); c.stroke(); }
    },
    live(c, S) {
      if (S.time === 'night' || S.time === 'dusk') {
        const k = .55 + .45 * sin(S.t * 2.3) * sin(S.t * 5.1);
        glow(c, S.W * .5 - 104 * S.u, S.h - 114 * S.u, 72 * S.u, `rgba(120,225,255,${.52 * k})`);
        glow(c, S.W * .5 + 96 * S.u, S.h - 112 * S.u, 48 * S.u, `rgba(255,175,85,${.28 + sin(S.t * 6) * .08})`);
        // Blinking eerie red eyes peeking out under stilts at night
        const cy = S.t % 4.5;
        if (cy < 2.2 && !(cy > 1.1 && cy < 1.24)) {
          c.fillStyle = '#ff3838';
          for (const dx of [-5, 5]) { c.beginPath(); c.ellipse(S.W * .5 + (28 + dx) * S.u, S.h + 24 * S.u, 2.5 * S.u, 1.8 * S.u, 0, 0, 7); c.fill(); }
        }
        fireflies(c, S, '#9ffbe6');
      }
      // Silky radial-gradient fog drifting past bottom of haunted yard
      for (let i = 0; i < 3; i++) {
        const cx = S.W * (.2 + i * .3) + sin(S.t * .25 + i * 2) * 42 * S.u, cy = S.g - 14 * S.u, rx = 240 * S.u, ry = 36 * S.u;
        c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
        const fg = c.createRadialGradient(0, 0, rx * .1, 0, 0, rx);
        fg.addColorStop(0, 'rgba(175,205,220,.16)'); fg.addColorStop(1, 'rgba(175,205,220,0)');
        c.fillStyle = fg; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill();
        c.restore();
      }
    },
  },
  cave: { back(c, S) { c.fillStyle = grad(c, 0, S.H, ['#231f33', '#4a4157', '#574a4c']); c.fillRect(0, 0, S.W, S.H); const r = rng(S.seed + 3); c.fillStyle = '#352e45'; c.beginPath(); c.moveTo(0, S.h + 50 * S.u); for (let x = 0; x <= S.W; x += 40 * S.u) c.lineTo(x, S.h - r() * 120 * S.u); c.lineTo(S.W, S.h + 60 * S.u); c.fill(); for (const [top, n] of [[1, 13], [0, 9]]) for (let i = 0; i < n; i++) { const x = (i + r()) / n * S.W, w = (24 + r() * 40) * S.u, l = (50 + r() * 150) * S.u; shape(c, top ? '#2b2539' : '#3d3549', c => { const b = top ? -4 : S.g - 30 * S.u; c.moveTo(x - w, b); c.lineTo(x + w, b); c.lineTo(x + w * .1, top ? l : b - l * .7); c.closePath(); }, 2 * S.u); } c.fillStyle = grad(c, S.g - 34 * S.u, S.H, ['#6d5f5c', '#443a40']); c.fillRect(0, S.g - 34 * S.u, S.W, S.H); for (let i = 0; i < 9; i++) blob(c, r() * S.W, S.g - 26 * S.u + r() * 10, (12 + r() * 20) * S.u, (8 + r() * 9) * S.u, '#7d6f6c', 2 * S.u); }, live(c, S) { c.fillStyle = 'rgba(170,220,255,.7)'; for (let i = 0; i < 3; i++) { const k = (S.t * .5 + i * .37) % 1; c.beginPath(); c.ellipse(S.W * (.2 + i * .32), 130 * S.u + k * k * (S.g - 140 * S.u), 2 * S.u, 5 * S.u, 0, 0, 7); c.fill(); } } },
  lab: { back(c, S) { room(c, S, '#50677a', '#6f8797', '#5b5560', '#423d49'); windowView(c, S, S.W * .08, S.f - 280 * S.u, 140 * S.u, 120 * S.u); at(c, S.W * .64, S.f, S.u, c => { shape(c, '#80593c', c => c.rect(-170, -74, 340, 13)); for (const x of [-156, 156]) limb(c, [[x, -62], [x, 0]], 9, '#6b4a33'); shape(c, '#33454f', c => c.roundRect(-140, -164, 104, 78, 6)); shape(c, '#7df4e6', c => c.roundRect(-130, -154, 84, 58, 3), 1.5); blob(c, 12, -96, 17, 21, '#d9483f'); blob(c, 58, -93, 13, 18, '#f3c94b'); c.strokeStyle = '#c8cfd4'; c.lineWidth = 7; c.beginPath(); c.arc(112, -92, 15, 0, 7); c.stroke(); shape(c, '#8d6a50', c => c.rect(-170, -262, 340, 9)); for (let i = 0; i < 7; i++) { c.save(); c.translate(-142 + i * 46, -248); limb(c, [[0, 0], [0, 34]], 5, ['#c9ced3', '#b5423c', '#e2a032'][i % 3]); c.restore(); } }); } },
  planet: { back(c, S) { c.fillStyle = grad(c, 0, S.h + 20, S.time === 'night' ? ['#140f38', '#4a2a73', '#b04f8c'] : ['#3c2f78', '#c4679a', '#ffcf9a']); c.fillRect(0, 0, S.W, S.H); const r = S.rand; c.fillStyle = '#fff'; for (let i = 0; i < 80; i++) { c.globalAlpha = r(); c.beginPath(); c.arc(r() * S.W, r() * S.h * .8, (1 + r() * 1.4) * S.u, 0, 7); c.fill(); } c.globalAlpha = 1; blob(c, S.W * .78, S.h * .34, 68 * S.u, 68 * S.u, '#f0a56b', 0); c.strokeStyle = '#ffe0b0'; c.lineWidth = 9 * S.u; c.beginPath(); c.ellipse(S.W * .78, S.h * .34, 112 * S.u, 24 * S.u, -.3, 0, 7); c.stroke(); peaks(c, { ...S, time: 'day' }, S.h + 16, 150 * S.u, '#6a4a94', 5); c.fillStyle = grad(c, S.h, S.H, ['#58a89e', '#385c86']); c.fillRect(0, S.h, S.W, S.H); for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(20,40,80,.25)'; c.beginPath(); c.ellipse(r() * S.W, S.h + 20 + r() * (S.H - S.h), (30 + r() * 50) * S.u, (6 + r() * 8) * S.u, 0, 0, 7); c.fill(); } for (let i = 0; i < 8; i++) at(c, (i + r()) / 8 * S.W, S.h + (24 + r() * 40) * S.u, S.u * (.6 + r() * .6), c => { limb(c, [[0, 0], [3, -56]], 10, '#e6d3ea'); shape(c, i % 2 ? '#f07fa8' : '#7de0d0', c => { c.moveTo(-40, -50); c.bezierCurveTo(-36, -96, 40, -96, 44, -50); c.closePath(); }); }); }, live(c, S) { fireflies(c, S, '#9ffbe6'); } },
  festival: {
    back(c, S) { sky(c, S); hills(c, S, S.h, 60 * S.u, '#6f9c88', 2); stiltHouse(c, S.W * .1, S.h + 50 * S.u, S.u * .85); stiltHouse(c, S.W * .9, S.h + 50 * S.u, S.u * .85, '#b98a58', '#47707a', 1); ground(c, S, '#a98a5c', '#96704a'); at(c, S.W * .5, S.g - 26 * S.u, S.u, c => { const w = min(440, S.W / S.u * .43); shape(c, '#7c2740', c => c.rect(-w, -300, w * 2, 290)); c.fillStyle = 'rgba(0,0,0,.13)'; for (let x = -w; x < w; x += 44) c.fillRect(x, -300, 18, 290); for (const x of [-w, w]) limb(c, [[x, 0], [x, -318]], 14, '#e2a032'); shape(c, '#e2a032', c => { c.moveTo(-w - 30, -300); c.lineTo(-w * .4, -350); c.lineTo(0, -398); c.lineTo(w * .4, -350); c.lineTo(w + 30, -300); c.closePath(); }); blob(c, 0, -336, 17, 21, '#b04f3c'); }); c.fillStyle = grad(c, S.g - 34 * S.u, S.H, ['#b97b4b', '#8a5636']); c.fillRect(0, S.g - 34 * S.u, S.W, S.H); bunting(c, S, 10 * S.u); },
    live(c, S) { const n = Math.round(S.W / (130 * S.u)); for (let i = 0; i < n; i++) { const x = (i + .5) / n * S.W, y = (118 + (i % 2) * 34 + sin(S.t * 1.4 + i) * 5) * S.u; glow(c, x, y, 66 * S.u, `rgba(255,205,110,${.5 + .1 * sin(S.t * 3 + i)})`); blob(c, x, y, 17 * S.u, 21 * S.u, ['#e0503f', '#f3a43b', '#e87aa0'][i % 3], 2 * S.u); } },
  },
};
function rice(c, x, y, s, col, sway, g) { c.save(); c.translate(x, y); c.rotate(sway); c.scale(s, s); c.strokeStyle = col; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, -42); c.moveTo(0, 0); c.lineTo(1, -54); c.moveTo(0, 0); c.lineTo(9, -40); c.stroke(); if (g > .6) { c.fillStyle = shade(col.startsWith('#') ? col : '#e3b64a', -.12); for (const [a, b] of [[2, -55], [4, -49], [-8, -42], [10, -40]]) { c.beginPath(); c.ellipse(a, b, 2.6, 5, .5, 0, 7); c.fill(); } } c.restore(); }
function crops(c, S, y, k, n, seed) {
  const g = S.grow; if (g < .03) return;
  rows(S, n).forEach((x, i) => {
    const s = S.u * k * (.3 + g * .95), sw = sin(S.t * 1.9 + i * 1.3 + seed) * .06 * S.wind, kind = (i + seed) % 3;
    c.save(); c.translate(x, y); c.rotate(sw); c.scale(s, s);
    if (g < .3) { limb(c, [[0, 0], [0, -24]], 4, '#68ad4e'); blob(c, -9, -27, 11, 5, '#7cc45f', 2, .4); blob(c, 9, -28, 11, 5, '#7cc45f', 2, -.4); }
    else if (kind === 0) { for (const a of [-.95, -.5, 0, .5, .95]) { c.save(); c.rotate(a); blob(c, 0, -27, 11, 27, a ? '#5cab50' : '#7cc45f', 2.2); c.restore(); } }
    else if (kind === 1) { limb(c, [[0, 0], [0, -78]], 4, '#8d6a42'); for (const q of [-18, -38, -58, -74]) { blob(c, -13, q, 14, 8, '#58a44c', 2, .4); blob(c, 13, q - 8, 14, 8, '#68b558', 2, -.4); } if (g > .7) for (const [a, b] of [[-14, -30], [13, -46], [-10, -62]]) blob(c, a, b, 7, 8, '#e0503f', 2); }
    else { limb(c, [[0, 0], [2, -62]], 4, '#8d6a42'); for (const [a, b] of [[-15, -22], [15, -34], [-13, -50], [9, -64]]) blob(c, a, b, 15, 11, '#4d9a49', 2); if (g > .7) for (const [a, b] of [[-16, -6], [16, -16], [-18, -34]]) blob(c, a, b, 5, 14, '#86c552', 2); }
    c.restore();
  });
}
function flowers(c, x, y, s) { at(c, x, y, s, c => { for (let i = 0; i < 7; i++) { const a = -42 + i * 14, h = 26 + (i * 7) % 15; limb(c, [[a * .6, 0], [a, -h]], 2.4, '#4f9a45'); for (let k = 0; k < 5; k++) blob(c, a + cos(k * 1.257) * 5.5, -h + sin(k * 1.257) * 5.5, 4, 4, i % 2 ? '#fffaf0' : '#f7d9e4', 1.2); blob(c, a, -h, 3, 3, '#f3c94b', 1); } }); }
function fireflies(c, S, col = '#ffe98a') { for (let i = 0; i < 18; i++) { const a = max(0, sin(S.t * (1 + i % 3 * .4) + i * 2.1)); c.globalAlpha = a; const x = (i * 97.3 % 100) / 100 * S.W + sin(S.t * .6 + i) * 34 * S.u, y = S.h * .65 + (i * 53.7 % 100) / 100 * (S.g - S.h * .7) + cos(S.t * .8 + i) * 17 * S.u; glow(c, x, y, 13 * S.u, col); } c.globalAlpha = 1; }

const lampPost = (c, S, x, y) => at(c, x, y, S.u, c => { limb(c, [[0, 0], [0, -230], [34, -246]], 6, '#6d7680'); if (S.time === 'night' || S.time === 'dusk' || S.time === 'blood_moon') glow(c, 40, -240, 110, 'rgba(255,226,150,.7)'); blob(c, 40, -242, 14, 6, '#ffe9a8', 2); });
Object.assign(SETS, {
  // A street of Cambodian shophouses.
  town: { loop: 1,
    far(c, S) { c.fillStyle = far(S, '#9fb9c9'); const r = rng(11); for (let x = -20; x < S.W + 20;) { const w = (60 + r() * 90) * S.u, h = (90 + r() * 170) * S.u; c.fillRect(x, S.h - h, w, h + 20); x += w + r() * 22 * S.u; } },
    back(c, S) {
      const base = S.h + 46 * S.u, w = 152 * S.u, n = Math.ceil(S.W / w), step = S.W / n, lit = S.time === 'night' || S.time === 'dusk' || S.time === 'blood_moon', cols = ['#f0dca6', '#e8b4a0', '#a9cfc6', '#f2ebe2', '#c9d6ea'], signs = ['ហាងកាហ្វេ', 'ហាងលក់ទំនិញ', 'បណ្ណាគារ', 'ជាងជួសជុល', 'ឱសថស្ថាន', 'ហាងបាយ'];
      for (let i = 0; i < n; i++) at(c, (i + .5) * step, base, step / 152, c => {
        const h = 222 + (i * 37 % 3) * 26; shape(c, cols[i % 5], c => c.rect(-76, -h, 152, h)); shape(c, '#b04f3c', c => c.rect(-80, -h - 12, 160, 14), 2); for (const y of [-h + 24, -h + 92]) if (y < -120) { for (const x of [-54, 14]) shape(c, lit ? '#ffe2a0' : '#7fb3c4', c => c.rect(x, y, 40, 40), 2); c.strokeStyle = 'rgba(60,40,40,.6)'; c.lineWidth = 2; c.strokeRect(-66, y + 30, 132, 20); for (let k = -60; k < 66; k += 12) { c.beginPath(); c.moveTo(k, y + 30); c.lineTo(k, y + 50); c.stroke(); } }
        shape(c, lit ? '#ffd98a' : '#4d4450', c => c.rect(-62, -76, 124, 76), 2); for (let k = 0; k < 3; k++) shape(c, ['#c99757', '#8fc763', '#e0607a'][(i + k) % 3], c => c.rect(-52 + k * 37, -30, 30, 30), 1.8); shape(c, ['#2f6da3', '#c8343a', '#2f8f7a', '#7a4f9a'][i % 4], c => c.rect(-70, -106, 140, 28), 2.4); c.fillStyle = '#fff'; c.font = '700 17px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText(signs[i % 6], 0, -86);
        for (let k = 0; k < 7; k++) { c.fillStyle = k % 2 ? '#fff5dc' : ['#e2a032', '#2f8f88'][i % 2]; c.fillRect(-70 + k * 20, -78, 20, 13); }
      });
      c.fillStyle = grad(c, base, S.g - 30 * S.u, [far(S, '#c9c2b6'), far(S, '#aaa398')]); c.fillRect(0, base, S.W, S.H); c.strokeStyle = 'rgba(60,55,60,.25)'; c.lineWidth = 2 * S.u; for (let x = 0; x < S.W; x += 46 * S.u) { c.beginPath(); c.moveTo(x, base); c.lineTo(x, S.g - 34 * S.u); c.stroke(); }
      c.fillStyle = far(S, '#e9e4d6'); c.fillRect(0, S.g - 38 * S.u, S.W, 9 * S.u); c.fillStyle = grad(c, S.g - 30 * S.u, S.H, [far(S, '#6a6b76'), far(S, '#4e4f5a')]); c.fillRect(0, S.g - 29 * S.u, S.W, S.H); c.fillStyle = '#f2e6b8'; const m = Math.round(S.W / (128 * S.u)); for (let i = 0; i < m; i++) c.fillRect((i + .25) / m * S.W, S.g + 46 * S.u, S.W / m * .5, 8 * S.u);
      for (const x of [.2, .7]) lampPost(c, S, S.W * x, S.g - 34 * S.u); c.strokeStyle = 'rgba(40,35,45,.6)'; c.lineWidth = 2 * S.u; for (const y of [196, 204, 212]) { c.beginPath(); c.moveTo(0, S.g - y * S.u); c.quadraticCurveTo(S.W / 2, S.g - (y - 26) * S.u, S.W, S.g - y * S.u); c.stroke(); }
    },
  },
  // Standing or driving on a long bridge, with the river below.
  bridge: { loop: 1,
    far(c, S) { hills(c, S, S.h - 6, 120 * S.u, '#6ea27e', 4); c.fillStyle = far(S, '#4f8f5a'); c.fillRect(0, S.h - 12 * S.u, S.W, 16 * S.u); },
    back(c, S) {
      water(c, S, S.h, S.H, '#5db6cf', '#2c7796'); const top = S.g - 44 * S.u, n = Math.max(2, Math.round(S.W / (330 * S.u)));
      c.fillStyle = grad(c, top, S.g + 64 * S.u, [far(S, '#8b8f98'), far(S, '#6d7079')]); c.fillRect(0, top, S.W, 112 * S.u); c.fillStyle = far(S, '#d8d2c2'); c.fillRect(0, top, S.W, 7 * S.u); c.fillStyle = '#f2e6b8'; const m = Math.round(S.W / (128 * S.u)); for (let i = 0; i < m; i++) c.fillRect((i + .25) / m * S.W, S.g + 24 * S.u, S.W / m * .5, 6 * S.u);
      c.fillStyle = far(S, '#b9b2a4'); c.fillRect(0, S.g + 66 * S.u, S.W, 26 * S.u); c.fillStyle = 'rgba(30,25,40,.25)'; c.fillRect(0, S.g + 86 * S.u, S.W, 8 * S.u); for (let i = 0; i < n; i++) { c.fillStyle = far(S, '#a39c8f'); c.fillRect((i + .5) / n * S.W - 30 * S.u, S.g + 92 * S.u, 60 * S.u, S.H); }
      const k = Math.round(S.W / (64 * S.u)); for (let i = 0; i < k; i++) limb(c, [[(i + .5) / k * S.W, top + 4 * S.u], [(i + .5) / k * S.W, top - 58 * S.u]], 6 * S.u, '#e9e4d6'); for (const y of [-58, -32]) limb(c, [[-9, top + y * S.u], [S.W + 9, top + y * S.u]], 6 * S.u, '#e9e4d6'); lampPost(c, S, S.W * .25, top); lampPost(c, S, S.W * .75, top);
    },
    live(c, S) { ripples(c, S, S.h + 6, S.g - 110 * S.u); },
  },
  hospital: { back(c, S) {
    room(c, S, '#dcebe6', '#c3dcd6', '#b9c3c6', '#97a3a8'); windowView(c, S, S.W * .64, S.f - 280 * S.u, 160 * S.u, 140 * S.u);
    at(c, S.W * .22, S.f + 6 * S.u, S.u * 1.1, c => { for (const x of [-100, 100]) limb(c, [[x, 0], [x, -78]], 6, '#9aa6ad'); shape(c, '#f7f9fa', c => c.roundRect(-104, -62, 210, 24, 8)); shape(c, '#8fc7d6', c => c.roundRect(-30, -66, 136, 30, 6)); shape(c, '#fff', c => c.roundRect(-98, -80, 56, 22, 9)); limb(c, [[-124, 0], [-124, -176]], 4, '#9aa6ad'); shape(c, '#cfeaf5', c => c.roundRect(-140, -172, 30, 42, 6), 2); });
    at(c, S.W * .45, S.f - 190 * S.u, S.u, c => { shape(c, '#fff', c => c.roundRect(-38, -38, 76, 76, 10)); c.fillStyle = '#d8403a'; c.fillRect(-9, -27, 18, 54); c.fillRect(-27, -9, 54, 18); });
    at(c, S.W * .9, S.f, S.u, c => { shape(c, '#f2f5f6', c => c.roundRect(-44, -130, 88, 130, 5)); for (const y of [-120, -76]) { shape(c, '#cfe3e8', c => c.roundRect(-36, y, 72, 36, 3), 1.8); for (let i = 0; i < 4; i++) blob(c, -24 + i * 16, y + 24, 5, 9, ['#e0607a', '#6fb0c4', '#f3c94b', '#8fc763'][i], 1.3); } });
  } },
  // ---------- city, urban & royal palace locations ----------
  city: { loop: 1,
    far(c, S) {
      const r = rng(21), cols = ['#8aa5bc', '#96b1c8', '#7993ab'];
      for (let x = -20, i = 0; x < S.W + 40; i++) {
        const w = (54 + r() * 78) * S.u, h = (140 + r() * 230) * S.u;
        c.fillStyle = far(S, cols[i % 3]); c.fillRect(x, S.h - h + 20 * S.u, w, h);
        if (S.time === 'night' || S.time === 'dusk' || S.time === 'blood_moon') {
          c.fillStyle = 'rgba(255,232,155,.55)';
          for (let wy = S.h - h + 38 * S.u; wy < S.h - 24 * S.u; wy += 24 * S.u)
            for (let wx = x + 10 * S.u; wx < x + w - 14 * S.u; wx += 18 * S.u) if ((wx + wy) % 3 > .5) c.fillRect(wx, wy, 9 * S.u, 11 * S.u);
        }
        x += w + 8 * S.u;
      }
    },
    back(c, S) {
      const base = S.h + 44 * S.u, lit = S.time === 'night' || S.time === 'dusk' || S.time === 'blood_moon';
      const bcols = ['#c8d8e6', '#e6d8be', '#b8ccd8', '#d9c6be', '#cdd4e0'];
      const n = max(3, Math.ceil(S.W / (175 * S.u))), step = S.W / n;
      for (let i = 0; i < n; i++) at(c, (i + .5) * step, base, step / 175, c => {
        const h = 230 + (i * 53 % 4) * 34, w = 154;
        shape(c, far(S, bcols[i % 5]), c => c.rect(-w / 2, -h, w, h));
        shape(c, '#4b5568', c => c.rect(-w / 2 - 4, -h - 10, w + 8, 12), 2);
        for (let fy = -h + 20; fy < -58; fy += 34)
          for (let fx = -w / 2 + 16; fx < w / 2 - 22; fx += 34)
            shape(c, lit ? '#ffe6a3' : '#7cb8d4', c => c.roundRect(fx, fy, 24, 22, 3), 1.6);
        shape(c, lit ? '#ffe49e' : '#3d4c63', c => c.rect(-30, -52, 60, 52), 2);
      });
      c.fillStyle = grad(c, base, S.g - 34 * S.u, [far(S, '#d4cec2'), far(S, '#b7b0a4')]); c.fillRect(0, base, S.W, S.H);
      c.fillStyle = far(S, '#ebe6da'); c.fillRect(0, S.g - 40 * S.u, S.W, 10 * S.u);
      c.fillStyle = grad(c, S.g - 30 * S.u, S.H, [far(S, '#595d68'), far(S, '#3e424c')]); c.fillRect(0, S.g - 30 * S.u, S.W, S.H);
      c.fillStyle = '#f5ecd0'; for (let i = 0; i < 6; i++) c.fillRect(S.W * .42 + i * 34 * S.u, S.g + 16 * S.u, 22 * S.u, 52 * S.u);
      const m = Math.round(S.W / (128 * S.u)); for (let i = 0; i < m; i++) c.fillRect((i + .25) / m * S.W, S.g + 46 * S.u, S.W / m * .5, 8 * S.u);
      for (const x of [.16, .5, .84]) lampPost(c, S, S.W * x, S.g - 34 * S.u);
    },
  },
  cafe: { back(c, S) {
    room(c, S, '#f4e4ce', '#dfc7a8', '#9e6b43', '#7a4f2f');
    windowView(c, S, S.W * .08, S.f - 285 * S.u, 190 * S.u, 150 * S.u);
    at(c, S.W * .66, S.f, S.u, c => {
      shape(c, '#313a34', c => c.roundRect(-140, -290, 220, 105, 8));
      c.fillStyle = '#ffeeb0'; c.font = '700 22px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText('☕ ហាងកាហ្វេ', -30, -245);
      c.fillStyle = '#fff'; c.font = '700 15px "Kantumruy Pro"'; c.fillText('កាហ្វេទឹកកក · តែគុជ · នំខេក', -30, -214);
      shape(c, '#8c5a38', c => c.rect(-190, -86, 380, 86)); shape(c, '#f3e7d2', c => c.roundRect(-198, -96, 396, 14, 4));
      shape(c, '#cfecf5', c => c.roundRect(70, -158, 104, 62, 6));
      for (let i = 0; i < 3; i++) blob(c, 92 + i * 28, -112, 11, 8, ['#f4a4b8', '#f3c94b', '#d98a4a'][i], 1.6);
      shape(c, '#3d424b', c => c.roundRect(-145, -172, 60, 76, 5)); shape(c, '#cfd6dc', c => c.roundRect(-139, -158, 48, 36, 3), 1.6);
    });
    for (const x of [.34, .68]) at(c, S.W * x, 0, S.u, c => { limb(c, [[0, 0], [0, 72]], 4, '#3a2d24'); glow(c, 0, 86, 75, 'rgba(255,220,140,.45)'); shape(c, '#d98a3b', c => { c.moveTo(-26, 92); c.quadraticCurveTo(0, 60, 26, 92); c.closePath(); }); });
  } },
  office: { back(c, S) {
    room(c, S, '#dce6ef', '#c4d4e3', '#8c96a4', '#6d7785');
    // panoramic skyline window
    at(c, S.W * .5, S.f - 110 * S.u, S.u, c => {
      shape(c, SKY[S.time][1], c => c.roundRect(-240, -195, 480, 175, 6), 3);
      c.save(); c.beginPath(); c.rect(-236, -191, 472, 167); c.clip();
      for (let i = 0; i < 7; i++) { c.fillStyle = far(S, '#708aa8'); c.fillRect(-230 + i * 70, -110 - (i * 31 % 60), 54, 150); }
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(-240, -195, 480, 175);
      for (const x of [-80, 80]) limb(c, [[x, -195], [x, -20]], 4, '#5a6370');
    });
    at(c, S.W * .16, S.f, S.u, c => { shape(c, '#fff', c => c.roundRect(-70, -240, 140, 90, 5)); c.strokeStyle = '#2f78b7'; c.lineWidth = 3; c.beginPath(); c.moveTo(-50, -170); c.lineTo(-18, -196); c.lineTo(14, -182); c.lineTo(48, -220); c.stroke(); });
    at(c, S.W * .86, S.f, S.u, c => { shape(c, '#a4552f', c => c.roundRect(-24, -46, 48, 46, 6)); for (const a of [-.4, 0, .4]) { c.save(); c.translate(0, -46); c.rotate(a); blob(c, 0, -26, 11, 24, '#4f9a48', 2); c.restore(); } });
  } },
  mall: { back(c, S) {
    room(c, S, '#f2e8f4', '#e3d6eb', '#e9e4de', '#cfc8c0');
    at(c, S.W * .5, S.f - 175 * S.u, S.u, c => {
      shape(c, '#d8d2e2', c => c.rect(-S.W, -20, S.W * 2, 22));
      for (let x = -460; x <= 460; x += 48) limb(c, [[x, -20], [x, -66]], 4, '#b8a0c8');
      limb(c, [[-520, -66], [520, -66]], 6, '#9c7eb2');
    });
    const shops = [['ហាងសម្លៀកបំពាក់', '#e8688a'], ['ហាងអេឡិចត្រូនិក', '#3d8bc8'], ['ហាងនំ និងការ៉េម', '#e2983b']];
    for (let i = 0; i < 3; i++) at(c, S.W * (.2 + i * .3), S.f, S.u, c => {
      shape(c, '#cdeaf5', c => c.roundRect(-94, -152, 188, 152, 8), 2.6);
      shape(c, shops[i][1], c => c.roundRect(-98, -182, 196, 32, 5));
      c.fillStyle = '#fff'; c.font = '700 17px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText(shops[i][0], 0, -160);
      for (const x of [-42, 42]) blob(c, x, -64, 18, 38, ['#f2a0b8', '#68b4d8', '#f3c94b'][i], 1.8);
    });
  } },
  restaurant: { back(c, S) {
    room(c, S, '#f8e6d2', '#ecd0b4', '#b8764a', '#945a35');
    windowView(c, S, S.W * .14, S.f - 270 * S.u, 165 * S.u, 130 * S.u);
    at(c, S.W * .76, S.f, S.u, c => {
      shape(c, '#a84438', c => c.roundRect(-140, -190, 280, 190, 14));
      shape(c, '#f6e8d2', c => c.roundRect(-124, -170, 248, 92, 8));
      c.fillStyle = '#8c2824'; c.font = '700 22px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText('🍽 ភោជនីយដ្ឋាន', 0, -138);
      shape(c, '#f2c24b', c => c.rect(-146, -84, 292, 14), 2);
    });
    for (const x of [.32, .56]) at(c, S.W * x, 0, S.u, c => { limb(c, [[0, 0], [0, 74]], 3.5, '#7c4f35'); glow(c, 0, 88, 70, 'rgba(255,220,140,.45)'); blob(c, 0, 88, 18, 16, '#f6d67a', 2); });
  } },
  station: { loop: 1,
    far(c, S) { hills(c, S, S.h, 75 * S.u, '#7ea4b8', 5); },
    back(c, S) {
      for (const x of [.22, .78]) at(c, S.W * x, S.h + 44 * S.u, S.u, c => { limb(c, [[0, 0], [0, -210]], 11, '#586475'); shape(c, '#2d76b8', c => c.roundRect(-170, -238, 340, 34, 8)); });
      at(c, S.W * .5, S.h + 44 * S.u, S.u, c => { shape(c, '#242c3a', c => c.roundRect(-110, -212, 220, 44, 6)); c.fillStyle = '#58f29c'; c.font = '700 20px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText('ស្ថានីយ៍ក្រុង · EXPRESS', 0, -184); });
      c.fillStyle = grad(c, S.h + 44 * S.u, S.g - 20 * S.u, [far(S, '#d2cec6'), far(S, '#aea9a0')]); c.fillRect(0, S.h + 44 * S.u, S.W, S.H);
      c.fillStyle = '#f3c94b'; c.fillRect(0, S.g - 32 * S.u, S.W, 8 * S.u);
      c.fillStyle = far(S, '#4e5460'); c.fillRect(0, S.g - 24 * S.u, S.W, S.H);
      for (let x = 24 * S.u; x < S.W; x += 64 * S.u) c.fillRect(x, S.g + 14 * S.u, 20 * S.u, 8 * S.u);
    },
  },
  nightmarket: { loop: 1,
    far(c, S) { c.fillStyle = far(S, '#333b56'); for (let x = 0; x < S.W; x += 90 * S.u) c.fillRect(x, S.h - 140 * S.u, 74 * S.u, 160 * S.u); },
    back(c, S) {
      ground(c, S, '#7e7680', '#5a535e');
      const n = max(3, Math.round(S.W / (260 * S.u))), tints = ['#e0503f', '#f3a43b', '#38b6a4', '#d85a90'];
      for (let i = 0; i < n; i++) at(c, (i + .5) / n * S.W, S.h + 62 * S.u, S.u, c => {
        for (const x of [-92, 92]) limb(c, [[x, 0], [x, -172]], 5.5, '#594238');
        shape(c, tints[i % 4], c => { c.moveTo(-106, -168); c.lineTo(106, -168); c.lineTo(86, -206); c.lineTo(-86, -206); c.closePath(); });
        shape(c, '#a86e42', c => c.rect(-96, -54, 192, 54));
        glow(c, 0, -134, 85, 'rgba(255,215,120,.45)'); blob(c, 0, -142, 11, 14, '#ffe98a', 2);
      });
      bunting(c, S, 18 * S.u, 2);
    },
    live(c, S) {
      const m = 8; for (let i = 0; i < m; i++) { const x = (i + .5) / m * S.W, y = (70 + (i % 2) * 26) * S.u; glow(c, x, y, 48 * S.u, 'rgba(255,205,95,.45)'); blob(c, x, y, 11 * S.u, 14 * S.u, ['#f76b5c', '#ffd34d', '#58e0c8'][i % 3], 1.8 * S.u); }
    },
  },
  playground: {
    back(c, S) {
      sky(c, S);
      c.fillStyle = far(S, '#9ab2c4'); for (let i = 0; i < 7; i++) c.fillRect(S.W * (i * .15), S.h - (90 + (i * 43 % 80)) * S.u, S.W * .11, 120 * S.u);
      ground(c, S, '#7fc45a', '#64a246');
      // Colorful 2D slide & swing set
      at(c, S.W * .26, S.h + 62 * S.u, S.u * 1.15, c => {
        for (const x of [-42, 2]) limb(c, [[x, 0], [x, -124]], 6, '#3b78b8');
        shape(c, '#f3c23b', c => c.roundRect(-50, -138, 60, 18, 5));
        limb(c, [[2, -120], [56, -68], [108, -8]], 16, '#e85a4f');
        tree(c, -120, 0, .95);
      });
      at(c, S.W * .76, S.h + 58 * S.u, S.u * 1.1, c => {
        for (const q of [-1, 1]) limb(c, [[q * 66, 0], [q * 54, -132]], 6, '#2f8a58');
        limb(c, [[-62, -132], [62, -132]], 7, '#2f8a58');
        for (const sx of [-24, 24]) { limb(c, [[sx - 12, -132], [sx - 12, -32]], 2, '#6d7680'); limb(c, [[sx + 12, -132], [sx + 12, -32]], 2, '#6d7680'); shape(c, '#f39838', c => c.roundRect(sx - 16, -34, 32, 8, 3)); }
      });
    },
  },
  construction: {
    back(c, S) {
      sky(c, S);
      c.fillStyle = far(S, '#9aa8b8'); for (let i = 0; i < 6; i++) c.fillRect(S.W * (i * .18), S.h - (80 + i * 24) * S.u, S.W * .12, 100 * S.u);
      ground(c, S, '#bfa278', '#987c56');
      at(c, S.W * .28, S.h + 56 * S.u, S.u * 1.2, c => {
        for (const x of [-18, 18]) limb(c, [[x, 0], [x, -260]], 6, '#e8a428');
        limb(c, [[-50, -246], [190, -246]], 8, '#e8a428');
        limb(c, [[0, -278], [-50, -246]], 4, '#59616b'); limb(c, [[0, -278], [150, -246]], 4, '#59616b');
        limb(c, [[120, -246], [120, -148]], 3, '#3b424d');
      });
      at(c, S.W * .76, S.h + 56 * S.u, S.u * 1.15, c => {
        shape(c, '#b9c0c8', c => c.rect(-96, -158, 192, 158));
        for (let y = -132; y < -20; y += 44) for (let x = -72; x <= 48; x += 56) shape(c, SKY[S.time][1], c => c.rect(x, y, 36, 30), 2);
        shape(c, '#f29f24', c => c.roundRect(-124, -46, 86, 16, 4));
        for (const x of [-114, -52]) limb(c, [[x, -30], [x, 0]], 5, '#4a525e');
      });
    },
  },
  palace: {
    back(c, S) {
      sky(c, S);
      const m = S.W / 2;
      tower(c, m - min(S.W * .34, 340 * S.u), S.h + 44 * S.u, S.u * .95);
      tower(c, m + min(S.W * .34, 340 * S.u), S.h + 44 * S.u, S.u * .95);
      // Golden Khmer Royal Palace Pavilion
      at(c, m, S.g - 24 * S.u, S.u, c => {
        const w = min(460, S.W / S.u * .42);
        shape(c, '#8c222a', c => c.rect(-w, -280, w * 2, 270));
        shape(c, '#f0c23c', c => { c.moveTo(-w - 28, -278); c.lineTo(-w * .36, -342); c.lineTo(0, -408); c.lineTo(w * .36, -342); c.lineTo(w + 28, -278); c.closePath(); });
        for (const q of [-1, 1]) limb(c, [[q * (w - 18), 0], [q * (w - 18), -278]], 14, '#f3c342');
        for (const q of [-.45, .45]) limb(c, [[w * q, 0], [w * q, -278]], 11, '#f3c342');
        glow(c, 0, -180, 170, 'rgba(255,228,125,.42)');
      });
      c.fillStyle = grad(c, S.g - 32 * S.u, S.H, ['#ebe2cc', '#c9bc9c']); c.fillRect(0, S.g - 32 * S.u, S.W, S.H);
      c.fillStyle = '#b52834'; c.beginPath(); c.moveTo(m - 74 * S.u, S.g - 32 * S.u); c.lineTo(m + 74 * S.u, S.g - 32 * S.u); c.lineTo(m + 185 * S.u, S.H); c.lineTo(m - 185 * S.u, S.H); c.fill();
      flowers(c, S.W * .12, S.g - 8 * S.u, S.u); flowers(c, S.W * .88, S.g - 8 * S.u, S.u);
    },
    live(c, S) {
      if (S.time === 'night' || S.time === 'dusk') fireflies(c, S, '#ffe888');
    },
  },
});

// ---------- props ----------
const PROP = {
  ...OBJECTS,
  compost(c) { shape(c, '#4d3526', c => { c.moveTo(-72, 0); c.bezierCurveTo(-58, -40, -26, -62, 2, -62); c.bezierCurveTo(32, -60, 58, -36, 74, 0); c.closePath(); }); const r = rng(2); for (let i = 0; i < 24; i++) { const a = r() * 2 - 1; blob(c, a * 50, -8 - r() * (44 - abs(a) * 34), 6, 3, ['#d08a35', '#6f9e3f', '#e1b95e', '#3a2619'][i % 4], 0, r() * 3); } },
  chest(c) { shape(c, '#8a5a38', c => c.roundRect(-40, -34, 80, 34, 3)); shape(c, '#9c6b43', c => { c.moveTo(-42, -34); c.quadraticCurveTo(-40, -66, 0, -66); c.quadraticCurveTo(40, -66, 42, -34); c.closePath(); }); shape(c, '#e2b23c', c => c.roundRect(-8, -42, 16, 18, 2)); },
  boat(c, t) { c.translate(0, sin(t * 1.8) * 3); c.rotate(sin(t * 1.3) * .015); shape(c, '#8a5a38', c => { c.moveTo(-196, -38); c.quadraticCurveTo(-150, -18, 0, -18); c.quadraticCurveTo(150, -18, 196, -38); c.quadraticCurveTo(160, 36, 70, 38); c.lineTo(-70, 38); c.quadraticCurveTo(-160, 36, -196, -38); }); c.strokeStyle = 'rgba(40,20,10,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-168, 2); c.quadraticCurveTo(0, 18, 168, 2); c.stroke(); c.fillStyle = 'rgba(60,150,180,.8)'; c.beginPath(); c.ellipse(0, 40, 196, 13, 0, 0, 7); c.fill(); },
  fire(c, t) { for (const a of [-.35, .35]) { c.save(); c.rotate(a); limb(c, [[-30, -5], [30, -5]], 9, '#6b4a33'); c.restore(); } glow(c, 0, -30, 130, 'rgba(255,170,70,.45)'); for (const [w, h, col, s] of [[25, 72, '#e8612c', 9], [17, 50, '#f7a338', 12], [9, 29, '#ffe58a', 15]]) shape(c, col, c => { c.moveTo(-w, -6); c.quadraticCurveTo(-w - 3, -h * .5, sin(t * s) * 6, -h - sin(t * s * .7) * 7); c.quadraticCurveTo(w + 3, -h * .5, w, -6); c.closePath(); }, 0); for (let i = 0; i < 5; i++) { const k = (t * .7 + i / 5) % 1; c.globalAlpha = 1 - k; c.fillStyle = '#ffcf6a'; c.beginPath(); c.arc(sin(i * 5 + t * 2) * 17, -50 - k * 80, 2, 0, 7); c.fill(); } c.globalAlpha = 1; },
  table(c, t) { for (const x of [-60, 60]) limb(c, [[x, 0], [x, -44]], 7, '#7c4f35'); shape(c, '#a9764a', c => c.roundRect(-78, -54, 156, 12, 3)); for (const [x, col] of [[-40, '#6f9e3f'], [4, '#e0a640'], [44, '#d9694f']]) { shape(c, '#f4f1ea', c => { c.moveTo(x - 19, -64); c.lineTo(x + 19, -64); c.quadraticCurveTo(x + 13, -53, x, -53); c.quadraticCurveTo(x - 13, -53, x - 19, -64); }, 2); blob(c, x, -65, 16, 5, col, 1.5); } steam(c, 4, -72, t); },
  well(c) { for (const x of [-38, 38]) limb(c, [[x, -30], [x, -112]], 7, '#7c4f35'); shape(c, '#b04f3c', c => { c.moveTo(-60, -104); c.lineTo(0, -140); c.lineTo(60, -104); c.closePath(); }); limb(c, [[-38, -88], [38, -88]], 5, '#8a6242'); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -86); c.lineTo(0, -56); c.stroke(); shape(c, '#8d99a5', c => c.roundRect(-10, -58, 20, 17, 2)); shape(c, '#a39a88', c => { c.moveTo(-50, -38); c.lineTo(50, -38); c.lineTo(46, 0); c.lineTo(-46, 0); c.closePath(); }); blob(c, 0, -38, 50, 9, '#3d7f9c'); },
  basket(c) { basket(c, 0, -20, 34); },
  bridge(c) { for (const x of [-150, -50, 50, 150]) limb(c, [[x, -98], [x, 26]], 9, '#7c4f35'); for (let i = -6; i <= 6; i++) shape(c, i % 2 ? '#b98a58' : '#a9764a', c => c.rect(i * 27 - 13, -46, 26, 15), 2); for (const y of [-92, -70]) limb(c, [[-168, y], [168, y]], 5, '#9a6a3e'); },
  brokenbridge(c) { c.fillStyle = '#4c93ab'; c.beginPath(); c.ellipse(0, 4, 108, 17, 0, 0, 7); c.fill(); for (const [x, h] of [[-112, 72], [-62, 44], [64, 36], [112, 72]]) limb(c, [[x, -h], [x + 3, 8]], 9, '#7c4f35'); for (const i of [-4, -3, -2, 3, 4]) { c.save(); c.translate(i * 29, -34); c.rotate(i === -2 ? .6 : i === 3 ? -.5 : 0); shape(c, '#b98a58', c => c.rect(-14, -7, 28, 13), 2); c.restore(); } limb(c, [[-118, -66], [-70, -58], [-44, -30]], 5, '#9a6a3e'); limb(c, [[118, -66], [80, -54]], 5, '#9a6a3e'); limb(c, [[-12, 2], [26, 8]], 8, '#8a5a38'); },
  sign(c) { limb(c, [[0, 0], [0, -88]], 7, '#7c4f35'); shape(c, '#c99757', c => { c.moveTo(-46, -104); c.lineTo(38, -104); c.lineTo(58, -84); c.lineTo(38, -64); c.lineTo(-46, -64); c.closePath(); }); c.fillStyle = '#4a2f24'; c.font = '700 22px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText('ភូមិយើង', -2, -78); },
  drum(c) { shape(c, '#a4552f', c => { c.moveTo(-34, -78); c.lineTo(34, -78); c.quadraticCurveTo(50, -40, 32, 0); c.lineTo(-32, 0); c.quadraticCurveTo(-50, -40, -34, -78); }); blob(c, 0, -78, 35, 10, '#f3e6c8'); c.strokeStyle = '#e2b23c'; c.lineWidth = 3; for (const y of [-58, -18]) { c.beginPath(); c.moveTo(-40, y); c.quadraticCurveTo(0, y + 8, 40, y); c.stroke(); } },
  mango(c) { tree(c, 0, 0, 1.35, '#417c42', true); },
  radio(c, t) { shape(c, '#b5423c', c => c.roundRect(-36, -44, 72, 44, 6)); blob(c, -14, -20, 13, 13, '#33313c', 2); shape(c, '#f1e4c0', c => c.rect(6, -34, 22, 11), 1.5); limb(c, [[26, -44], [44, -76]], 2.4, '#c9ced3'); notes(c, 0, -54, t); },
  ship(c, t) { glow(c, 0, -40, 190, `rgba(120,255,230,${.35 + .1 * sin(t * 4)})`); for (const x of [-56, 56]) limb(c, [[x * .7, -30], [x, 0]], 7, '#8d99a5'); blob(c, 0, -76, 46, 42, '#9fe8ea'); blob(c, 0, -46, 112, 29, '#c9d4dc'); for (let i = -3; i <= 3; i++) blob(c, i * 29, -42 + abs(i) * -1.5, 6.5, 6.5, (Math.floor(t * 4) + i) % 2 ? '#f3c94b' : '#f07fa8', 2); },
  cart(c) { shape(c, '#b07a45', c => { c.moveTo(-70, -68); c.lineTo(70, -68); c.lineTo(60, -28); c.lineTo(-60, -28); c.closePath(); }); limb(c, [[66, -60], [112, -74]], 6, '#7c4f35'); for (const [x, col] of [[-44, '#f0a93a'], [-20, '#e0503f'], [4, '#7db34c'], [28, '#f0a93a'], [49, '#d0803f']]) blob(c, x, -76, 14, 13, col, 2); for (const x of [-34, 36]) { blob(c, x, -20, 21, 21, '#7c4f35'); blob(c, x, -20, 13, 13, '#d8ae72', 2); limb(c, [[x - 15, -20], [x + 15, -20]], 2, '#7c4f35'); limb(c, [[x, -35], [x, -5]], 2, '#7c4f35'); } },
  dog(c, t, m = {}) { const col = '#4b3d3a', g = m.go || 0; limb(c, [[-32, -34], [-50, -52 + sin(t * 13) * 8]], 6, col); for (const [i, x] of [-24, -13, 15, 25].entries()) { const p = t * 6.5 + i * 1.5; limb(c, [[x, -24], [x + sin(p) * 7 * g, -3 - max(0, cos(p)) * 5 * g]], 7, col); } blob(c, 0, -33, 35, 17, col); blob(c, 36, -54, 20, 18, col); blob(c, 51, -49, 11, 8, '#c79a6b', 2); blob(c, 59, -52, 4, 3.4, INK, 0); blob(c, 26, -64, 7, 13, '#33292a', 2, .4); blob(c, 40, -58, 3, 3.6, '#fff', 0); blob(c, 41, -58, 2, 2.6, INK, 0); blob(c, 51, -39 + abs(sin(t * 7)) * 2, 4, 5.5, '#ea7c86', 1.5); },
  ox(c, t, m = {}) { const col = '#c9a27c', g = m.go || 0; limb(c, [[-62, -78], [-76, -44 + sin(t * 2.2) * 5]], 4, col); for (const [i, x] of [-48, -32, 30, 46].entries()) { const p = t * 4.2 + i * 1.5; limb(c, [[x, -46], [x + sin(p) * 10 * g, -4 - max(0, cos(p)) * 6 * g]], 12, col); } blob(c, 0, -68, 66, 34, col); blob(c, 20, -97, 21, 13, col); const n = sin(t * .9) * 5; blob(c, 76, -84 + n, 25, 19, col); blob(c, 94, -76 + n, 14, 12, '#ecd3ba'); for (const q of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(68 + q * 7, -100 + n); c.quadraticCurveTo(62 + q * 20, -118 + n, 72 + q * 19, -128 + n); c.stroke(); c.strokeStyle = '#efe3cb'; c.lineWidth = 4; c.stroke(); } blob(c, 80, -88 + n, 3, 4, INK, 0); blob(c, 99, -78 + n, 2, 2.4, INK, 0); blob(c, 58, -90 + n, 13, 6, col, 2, .4); },
  chicken(c, t) { const p = max(0, sin(t * 3.4)) * 13; limb(c, [[-3, -13], [-3, 0]], 2.5, '#e2a032'); limb(c, [[7, -13], [7, 0]], 2.5, '#e2a032'); blob(c, -23, -33, 12, 10, '#7a3b24', 2, -.6); blob(c, 0, -25, 21, 15, '#d9803f'); blob(c, 19, -41 + p, 10, 10, '#d9803f'); blob(c, 19, -52 + p, 5, 5, '#e0503f', 1.6); shape(c, '#f3c94b', c => { c.moveTo(27, -43 + p); c.lineTo(38, -39 + p); c.lineTo(27, -36 + p); c.closePath(); }, 1.6); blob(c, 22, -43 + p, 1.8, 2.2, INK, 0); },
  tent(c) { shape(c, '#e28a3c', c => { c.moveTo(-84, 0); c.lineTo(0, -108); c.lineTo(84, 0); c.closePath(); }); shape(c, '#5c3a2c', c => { c.moveTo(-28, 0); c.lineTo(0, -80); c.lineTo(28, 0); c.closePath(); }); },
  crystal(c, t) { glow(c, 0, -50, 170, `rgba(90,200,255,${.55 + .12 * sin(t * 2.5)})`); for (const [x, h, w, a] of [[-25, 54, 12, -.22], [22, 60, 13, .22], [0, 94, 18, 0]]) { c.save(); c.translate(x, 0); c.rotate(a); shape(c, '#58c9f0', c => { c.moveTo(-w, 0); c.lineTo(-w, -h * .7); c.lineTo(0, -h); c.lineTo(w, -h * .7); c.lineTo(w, 0); c.closePath(); }); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(-w * .6, -4); c.lineTo(-w * .6, -h * .68); c.lineTo(0, -h * .9); c.lineTo(-w * .1, -4); c.fill(); c.restore(); } },
  flowers(c) { flowers(c, 0, 0, 1.3); },
  trophy(c) { shape(c, '#7c4f35', c => c.rect(-23, -17, 46, 17)); limb(c, [[0, -17], [0, -38]], 7, '#e2b23c'); c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.arc(0, -66, 29, -.3, PI + .3); c.stroke(); c.strokeStyle = '#e2b23c'; c.lineWidth = 4; c.stroke(); shape(c, '#f3c94b', c => { c.moveTo(-25, -90); c.lineTo(25, -90); c.quadraticCurveTo(21, -38, 0, -38); c.quadraticCurveTo(-21, -38, -25, -90); }); },
  lamp(c, t) { limb(c, [[0, 0], [0, -120]], 5, '#5b4630'); blob(c, 0, 0, 20, 5, '#5b4630'); glow(c, 0, -134, 150, `rgba(255,214,120,${.55 + .04 * sin(t * 7)})`); shape(c, '#ffe2a0', c => { c.moveTo(-17, -152); c.lineTo(17, -152); c.lineTo(27, -117); c.lineTo(-27, -117); c.closePath(); }); },
  sack(c) { shape(c, '#f2efe6', c => { c.moveTo(-34, 0); c.quadraticCurveTo(-41, -40, -29, -80); c.lineTo(29, -80); c.quadraticCurveTo(41, -40, 34, 0); c.closePath(); }); c.fillStyle = '#2e6b3c'; c.fillRect(-35, -13, 70, 8); c.fillRect(-32, -74, 64, 7); blob(c, 0, -46, 8, 13, '#4f9a45', 1.6, .5); blob(c, 8, -41, 6, 11, '#74bd55', 1.6, 1); c.font = '700 13px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText('ជីកំប៉ុស', 0, -20); },
  skyscraper(c) { shape(c, '#8ba6be', c => c.rect(-56, -240, 112, 240)); shape(c, '#4b5568', c => c.rect(-60, -248, 120, 10), 2); for (let fy = -224; fy < -54; fy += 34) for (let fx = -42; fx <= 20; fx += 31) shape(c, '#a8ddf0', c => c.roundRect(fx, fy, 22, 22, 3), 1.6); shape(c, '#3b4a64', c => c.rect(-24, -48, 48, 48), 2); },
  fountain(c, t) { blob(c, 0, -8, 66, 14, '#8b939e'); blob(c, 0, -10, 56, 10, '#58b4d8', 1.6); limb(c, [[0, -10], [0, -68]], 16, '#9da5b0'); blob(c, 0, -56, 36, 9, '#9da5b0'); blob(c, 0, -70, 18, 6, '#9da5b0'); for (const q of [-1, 1]) { c.strokeStyle = '#9ee8ff'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(0, -74); c.quadraticCurveTo(q * 24, -104 + sin(t * 7 + q) * 4, q * 34, -12); c.stroke(); } },
  busstop(c) { for (const x of [-66, 66]) limb(c, [[x, 0], [x, -118]], 6, '#3f5a7a'); shape(c, '#3f5a7a', c => c.roundRect(-78, -130, 156, 16, 4)); shape(c, 'rgba(180,225,245,.55)', c => c.rect(-58, -112, 116, 76), 2); shape(c, '#c98e58', c => c.roundRect(-48, -32, 96, 10, 3)); for (const x of [-38, 38]) limb(c, [[x, -22], [x, 0]], 4.5, '#4c5460'); shape(c, '#2d76b8', c => c.roundRect(80, -118, 30, 30, 5)); c.fillStyle = '#fff'; c.font = '700 13px "Kantumruy Pro"'; c.textAlign = 'center'; c.fillText('BUS', 95, -98); },
  crane(c, t) { limb(c, [[0, 0], [0, -210]], 11, '#f0a928'); limb(c, [[-44, -200], [134, -200]], 9, '#f0a928'); limb(c, [[0, -224], [-44, -200]], 4, '#4c5460'); limb(c, [[0, -224], [108, -200]], 4, '#4c5460'); const hx = 86 + sin(t * .9) * 18; limb(c, [[hx, -196], [hx, -120]], 3, '#3b424d'); shape(c, '#59616b', c => c.roundRect(hx - 14, -120, 28, 22, 3)); },
  streetlight(c, t) { limb(c, [[0, 0], [0, -172], [26, -184]], 6, '#4d545e'); glow(c, 28, -180, 96, `rgba(255,224,135,${.45 + .05 * sin(t * 6)})`); blob(c, 28, -182, 12, 6, '#ffe9a0', 2); },
};
for (const [k, h] of [
  ['flowers', 56], ['money', 40], ['books', 40], ['trophy', 92],
  ['basket', 56], ['chest', 66], ['jar', 88], ['radio', 64], ['ball', 32],
  ['birthday', 84], ['sack', 80], ['ricesack', 76], ['log', 44],
  ['bamboo', 140], ['ladder', 150], ['drum', 78], ['chapei', 138],
]) if (PROP[k]) inHand[k] = { f: PROP[k], h };
registerPropLookup(k => PROP[k] ? { f: PROP[k], h: infoOf(k)?.h || 56, w: infoOf(k)?.w || 36 } : null);
// Small things stand on a stool, long ones in a stand, so they can be seen.
export const onStool = o => Boolean(o?.hand && o.h < 75), inRack = o => Boolean(o?.hand && o.h >= 75 && o.kind === 'weapon');
const STOOL = 34;
// How much room a prop takes: [half width, height], for the camera.
export const propSize = name => { const o = infoOf(name); return o ? [o.w, o.h + (onStool(o) ? STOOL : 0)] : null; };
// wet: the scene is at the river, so fish swim and crocodiles lie in the water.
export function drawProp(c, name, x, y, s, t, { wet, seed = 0 } = {}) {
  const f = PROP[name], o = infoOf(name); if (!f) return; c.save(); c.translate(x, y); c.scale(s, s);
  if (name === 'boat' && wet) c.translate(0, -64);
  if (wet && (o?.water || o?.sea)) { // everything below the water line is hidden
    const jump = o.h < 60 && name !== 'crocodile' ? 34 - max(0, sin(t * 1.5 + seed)) ** 2 * 78 : o.sea ? 30 + sin(t * 1.3 + seed) * 12 : name === 'crocodile' ? 8 + sin(t * 1.2) * 3 : name === 'hippo' ? 40 : name === 'swan' ? 2 : 14, way = sin(t * .3 + seed) * 42;
    c.translate(way, -44); if (cos(t * .3 + seed) < 0) c.scale(-1, 1); c.save(); c.beginPath(); c.rect(-400, -500, 800, 500); c.clip(); c.translate(0, jump); f(c, t, { swim: 1, go: .3 }); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.6; for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(0, 0, o.w * (.55 + k * .7), 4 + k * 6, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; c.restore(); return;
  }
  const m = { go: 0 }; let propFlip = 1;
  if (o?.roam) { const p = t * .55 + seed, v = cos(p); c.translate(sin(p) * 46, 0); if (v < 0) { c.scale(-1, 1); propFlip = -1; } m.go = min(1, abs(v) * 1.3); }
  if (name !== 'boat' && name !== 'plane') {
    const shDx = -getRenderLight().lx * propFlip * (S_LIGHT_DX[name] ?? 9);
    c.fillStyle = o?.air ? 'rgba(24,14,30,.1)' : 'rgba(24,14,30,.16)'; c.beginPath(); c.ellipse(shDx, 2, o ? max(16, onStool(o) ? 34 : o.air ? 24 : o.w * .92) : 52, o ? 5.5 + min(6.5, o.w * .04) : 7.5, 0, 0, 7); c.fill();
    c.fillStyle = o?.air ? 'rgba(24,14,30,.08)' : 'rgba(24,14,30,.24)'; c.beginPath(); c.ellipse(0, 1, o ? max(11, onStool(o) ? 24 : o.air ? 16 : o.w * .68) : 36, o ? 4 + min(4.5, o.w * .03) : 5.5, 0, 0, 7); c.fill();
  }
  if (onStool(o)) {
    const w = max(24, o.w * .8);
    // Stool legs + top plank bevel highlight + resting object AO contact shadow directly under item!
    for (const q of [-1, 1]) limb(c, [[q * w * .7, -STOOL + 4], [q * w * .85, 0]], 5, '#7c4f35');
    shape(c, '#b98350', c => c.roundRect(-w - 4, -STOOL - 2, w * 2 + 8, 8, 3));
    c.fillStyle = 'rgba(255,244,216,0.28)'; c.fillRect(-w - 1, -STOOL - 1, w * 2 + 2, 2.2);
    c.fillStyle = 'rgba(24,14,22,0.30)';
    c.beginPath(); c.ellipse(0, -STOOL - 1, max(10, o.w * 0.56), 3.4, 0, 0, 7); c.fill();
    c.translate(0, -STOOL - 1);
  }
  f(c, t, m); if (inRack(o)) shape(c, '#7c4f35', c => c.roundRect(-22, -11, 44, 12, 3));
  c.restore();
}
export const FRONT_PROPS = new Set(['boat']);

// ---------- weather and light ----------
export function clouds(c, S) {
  if (INDOOR.has(S.place) || S.place === 'planet') return;
  const r = rng(S.seed + 11), dark = S.weather === 'rain' || S.weather === 'storm', n = dark ? 7 : 4;
  const bellyCol = dark ? '#3c4558' : S.time === 'blood_moon' ? '#6c2c38' : S.time === 'golden_hour' ? '#d8a678' : S.time === 'dusk' ? '#c9888c' : S.time === 'dawn' ? '#c9b4b8' : S.time === 'night' ? '#2c3d62' : '#c6dfee';
  const topCol = dark ? '#6c778e' : S.time === 'blood_moon' ? '#c4646a' : S.time === 'golden_hour' ? '#ffe5ad' : S.time === 'dusk' ? '#ffd2a8' : S.time === 'dawn' ? '#fff3e2' : '#fff';
  const drawPuff = (x, y, s, oy = 0) => {
    c.beginPath();
    for (const [a, b, q] of [[-50, 4, 24], [-20, -12, 34], [18, -8, 30], [50, 5, 22]]) {
      c.moveTo(x + a * s + q * s, y + (b + oy) * s);
      c.arc(x + a * s, y + (b + oy) * s, q * s, 0, 7);
    }
    c.rect(x - 58 * s, y + (2 + oy) * s, 116 * s, 25 * s);
    c.fill();
  };
  for (let i = 0; i < n; i++) {
    const s = (.6 + r() * .8) * S.u * (dark ? 1.5 : 1), x = ((r() * 1.4 * S.W + S.t * (5 + r() * 8) * S.wind) % (S.W * 1.4)) - S.W * .2, y = (.06 + r() * .42) * S.h;
    c.globalAlpha = dark ? .8 : S.time === 'night' ? .18 : .86;
    c.fillStyle = bellyCol; drawPuff(x, y, s, 4.5);
    c.fillStyle = topCol; drawPuff(x, y, s, 0);
  }
  c.globalAlpha = 1;
  if (!dark && S.time !== 'night') { c.strokeStyle = 'rgba(45,40,60,.6)'; c.lineWidth = 2.4 * S.u; for (let i = 0; i < 5; i++) { const x = ((S.t * 34 * S.u + i * 60 * S.u + S.seed * 31) % (S.W + 300)) - 150, y = S.h * (.28 + i * .045), f = sin(S.t * 8 + i) * 6 * S.u; c.beginPath(); c.moveTo(x - 11 * S.u, y - f); c.quadraticCurveTo(x - 4 * S.u, y - 2, x, y); c.quadraticCurveTo(x + 4 * S.u, y - 2, x + 11 * S.u, y - f); c.stroke(); } }
}
export function tint(c, S) {
  const tintMap = {
    dawn: ['#ffd9ad', .3], day: ['#fff', 0], golden_hour: ['#ffc86e', .32], dusk: ['#f0a58c', .42],
    night: S.place === 'cave' ? ['#a8a2c8', .25] : INDOOR.has(S.place) ? ['#8b86b4', .5] : S.place === 'festival' ? ['#8c86b8', .42] : ['#6f83bd', .55],
    blood_moon: ['#b24848', .44],
  };
  const [col, a] = tintMap[S.time] || tintMap.day;
  if (a) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, S.W, S.H); c.restore(); }
  // Directional key-light sun/moon atmospheric wash matched to sky() position
  if (!INDOOR.has(S.place) && S.weather !== 'storm' && S.weather !== 'rain') {
    const sx = S.W * (S.time === 'dusk' || S.time === 'golden_hour' ? .24 : .76), sy = { dawn: S.h * .6, day: S.h * .16, golden_hour: S.h * .62, dusk: S.h * .65, night: S.h * .2, blood_moon: S.h * .25 }[S.time] ?? S.h * .2;
    const washCol = S.time === 'blood_moon' ? 'rgba(210,72,68,.16)' : S.time === 'night' ? 'rgba(180,210,255,.10)' : S.time === 'golden_hour' ? 'rgba(255,204,110,.20)' : S.time === 'dusk' ? 'rgba(255,190,115,.16)' : S.time === 'dawn' ? 'rgba(255,222,165,.14)' : 'rgba(255,250,220,.10)';
    c.save(); c.globalCompositeOperation = 'screen'; glow(c, sx, sy, max(S.W, S.H) * .55, washCol); c.restore();
  }
  if (S.time !== 'day' && S.lights) { c.save(); c.globalCompositeOperation = 'screen'; for (const [x, y, r] of S.lights) glow(c, x, y, r, `rgba(255,180,90,${.42 + .04 * sin(S.t * 9)})`); c.restore(); }
}
export function weather(c, S) {
  if (INDOOR.has(S.place)) {
    if (S.weather === 'rain' || S.weather === 'storm') for (const [x, y, w, h] of S.windows || []) { c.save(); c.beginPath(); c.rect(x + 5, y + 5, w - 10, h - 10); c.clip(); rain(c, S, 40, x, y, w, h); c.restore(); }
    return;
  }
  if (S.weather === 'rain' || S.weather === 'storm') rain(c, S, S.weather === 'storm' ? 230 : 130, 0, 0, S.W, S.H);
  if (S.weather === 'storm') { const k = S.t % 5.3; if (k < .34) { c.fillStyle = `rgba(235,240,255,${(k < .08 || (k > .15 && k < .22)) ? .55 : .14})`; c.fillRect(0, 0, S.W, S.H); } }
  if (S.weather === 'wind' || S.weather === 'storm') for (let i = 0; i < 16; i++) { const k = (S.t * (.16 + (i % 4) * .03) + i * .0731 * 5) % 1; c.save(); c.translate(k * (S.W + 80) - 40, S.h * .4 + (i * 61 % 100) / 100 * S.h + sin(S.t * 2 + i) * 32 * S.u); c.rotate(S.t * 3 + i); c.fillStyle = ['#7db34c', '#d08a35', '#e1b95e'][i % 3]; c.beginPath(); c.ellipse(0, 0, 8 * S.u, 3.6 * S.u, 0, 0, 7); c.fill(); c.restore(); }
  if (S.weather === 'fog') for (let i = 0; i < 4; i++) { const y = S.h * (.82 + i * .16), x = sin(S.t * .16 + i * 2) * 110 * S.u; const g = c.createLinearGradient(0, y - 66 * S.u, 0, y + 66 * S.u); g.addColorStop(0, 'rgba(232,240,246,0)'); g.addColorStop(.5, `rgba(232,240,246,${S.time === 'night' ? .16 : .34})`); g.addColorStop(1, 'rgba(232,240,246,0)'); c.fillStyle = g; c.fillRect(x - 130 * S.u, y - 66 * S.u, S.W + 260 * S.u, 132 * S.u); }
}
function rain(c, S, n, x0, y0, w, h) { c.strokeStyle = 'rgba(205,228,245,.6)'; c.lineWidth = 2 * S.u; c.beginPath(); for (let i = 0; i < n; i++) { const a = (i * 73.13 % 97) / 97, k = (S.t * (1.5 + (i % 5) * .14) + i * .377) % 1, x = x0 + ((a * 1.2 - k * .1 + 1) % 1) * w, y = y0 + k * h * 1.06 - 20; c.moveTo(x, y); c.lineTo(x - 5 * S.u, y + 23 * S.u); } c.stroke(); }
const S_LIGHT_DX = { house: 12, tree: 14, mango: 14, skyscraper: 16 };
export { PROP, setRenderLight };
