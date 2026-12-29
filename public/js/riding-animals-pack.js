// Detailed Rideable Animals Pack (Horses, War Horses, Elephants, Angkor War Elephants, Camels, Buffaloes, Oxen)
// + Realistic Swimming Water / Splash Physics (`drawSwimWaterBack`, `drawSwimWaterFront`).
// Every mount connects real leather reins / hemp ropes directly from bit/nose-ring/harness into the rider's hands!
// Strict 60fps hygiene: ZERO shadowBlur, cel-shaded thick outlines, far legs darkened -18%, dust puffs, banners.
import { blob, shape, limb, INK, shade } from './rig.js';
const { sin, cos, abs, max, min, PI } = Math;
const TAU = PI * 2;

const line = (c, pts, w, col) => limb(c, pts, w, col);
const shadow = (c, a, b) => {
  c.fillStyle = 'rgba(24,14,30,.26)';
  c.beginPath(); c.ellipse((a + b) / 2, 2, (b - a) / 2, 9.5, 0, 0, TAU); c.fill();
};
const dustKick = (c, x, m, n = 4, col = '214,174,132') => {
  if ((m.go || 0) < 0.08 && m.parked) return;
  const g = max(0.25, m.go || 0);
  for (let i = 0; i < n; i++) {
    const k = (m.t * (1.8 + g * 1.4) + i / n) % 1;
    c.fillStyle = `rgba(${col},${0.46 * g * (1 - k)})`;
    c.beginPath(); c.ellipse(x - k * (46 + g * 58), -4 - k * 18, 5 + k * 16, 3.5 + k * 9, 0, 0, TAU); c.fill();
  }
};

// Draws a natural slightly-sagging leather rein / hemp rope directly from animal bit/nose-ring to rider hands!
function drawReinLine(c, ax, ay, hx, hy, sag = 8, col = '#5a321e', lw = 2.6, gold = false) {
  c.save(); c.lineCap = 'round';
  const mx = (ax + hx) / 2, my = (ay + hy) / 2 + sag;
  c.strokeStyle = INK; c.lineWidth = lw + 2;
  c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, hx, hy); c.stroke();
  c.strokeStyle = col; c.lineWidth = lw;
  c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, hx, hy); c.stroke();
  if (gold) {
    // Brass buckle / ornament ring midway along rein
    blob(c, mx, my - sag * 0.5, 3, 3, '#f3c94b', 1.2);
  }
  c.restore();
}

function drawWarBanner(c, x, y, t, col = '#b91c1c', trim = '#f3c94b') {
  const fl = sin(t * 5.2) * 8;
  line(c, [[x, y], [x - 6, y - 134]], 4.2, '#6b4226');
  blob(c, x - 6, y - 138, 5.5, 5.5, trim, 1.6);
  shape(c, col, c => {
    c.moveTo(x - 6, y - 132);
    c.quadraticCurveTo(x - 36, y - 124 + fl * 0.6, x - 68, y - 130 + fl);
    c.lineTo(x - 52, y - 110 + fl * 0.8);
    c.lineTo(x - 68, y - 92 + fl);
    c.quadraticCurveTo(x - 34, y - 98 + fl * 0.5, x - 6, y - 92);
    c.closePath();
  }, 2);
  // Gold Angkor-inspired diamond emblem
  shape(c, trim, c => { c.moveTo(x - 34, y - 120 + fl * 0.4); c.lineTo(x - 24, y - 110 + fl * 0.4); c.lineTo(x - 34, y - 100 + fl * 0.4); c.lineTo(x - 44, y - 110 + fl * 0.4); c.closePath(); }, 1.2);
}

// =========================================================================
// 1. SHARED ARTICULATED HORSE & WAR HORSE (with real bridle, saddle, stirrup & reins!)
// =========================================================================
function horseRig(c, m, opts = {}) {
  const { body = '#9a5b34', mane = '#3a221c', armored = false, armorCol = '#9e1c2c', trim = '#f3c94b', layer = 'back' } = opts;
  const g = max(0, m.go || 0);
  const spd = g > 0.1 ? (m.roll || 0) / 34 : (m.t || 0) * 1.4;
  const bob = m.parked ? sin(m.t * 2) * 1.2 : abs(sin(spd)) * (g > 0.25 ? 6.5 : 2.5);
  const headBob = sin(spd + 0.6) * (g > 0.2 ? 6.5 : 2.2);
  const farCol = shade(body, -0.18);
  const legAng = ph => m.parked ? 0 : sin(spd + ph) * (g > 0.15 ? 24 : 5) * g;
  const legUp = ph => m.parked ? 0 : -max(0, cos(spd + ph)) * (g > 0.15 ? 16 : 3) * g;

  const bx = 18, by = -102 - bob;
  const hx = bx + 68, hy = by - 58 + headBob;
  const bitX = hx + 24, bitY = hy + 16;

  if (layer === 'back') {
    shadow(c, -66, 108);
    dustKick(c, -48, m, 4);
    // Flowing tail behind rump
    const sw = sin((m.t || 0) * 4.5) * 9 + g * 12;
    line(c, [[bx - 56, by - 4], [bx - 80 - sw * 0.4, by + 22], [bx - 84 - sw, by + 62]], 11, mane);

    // Far legs (darkened -18% for crisp 3D depth)
    for (const [lx, ph] of [[bx - 38, PI], [bx + 36, 0]]) {
      const dx = legAng(ph), dy = legUp(ph);
      line(c, [[lx, by + 16], [lx + dx * 0.55 - 3, -52 + dy * 0.5], [lx + dx, -5 + dy]], 11, farCol);
      blob(c, lx + dx * 0.55 - 3, -52 + dy * 0.5, 5.5, 5.5, farCol, 0);
      blob(c, lx + dx + 2, -3 + dy, 7, 5, '#2b242c', 1.8);
    }

    // Neck + sculpted horse chest & barrel torso
    limb(c, [[bx + 38, by - 10], [hx - 8, hy + 8]], 26, body);
    // Flowing mane crest along arched neck
    shape(c, mane, c => {
      c.moveTo(bx + 26, by - 26); c.quadraticCurveTo(bx + 44, by - 64, hx - 14, hy - 14);
      c.lineTo(hx - 2, hy - 4); c.quadraticCurveTo(bx + 36, by - 42, bx + 20, by - 16); c.closePath();
    }, 1.8);
    // Plumed royal war crest on forehead!
    if (armored) {
      shape(c, armorCol, c => {
        c.moveTo(hx - 10, hy - 18); c.quadraticCurveTo(hx - 22, hy - 54, hx + 6, hy - 48);
        c.quadraticCurveTo(hx + 2, hy - 28, hx - 2, hy - 16); c.closePath();
      }, 2);
      blob(c, hx - 4, hy - 18, 5, 5, trim, 1.5);
    }

    // Main barrel body + sculpted rump/chest highlights
    blob(c, bx, by, 58, 28, body, 2.8);
    // Woven blanket / royal war barding caparison
    if (armored) {
      shape(c, armorCol, c => {
        c.moveTo(bx - 56, by - 12); c.lineTo(bx + 54, by - 14);
        c.lineTo(bx + 50, by + 28); c.lineTo(bx - 52, by + 28); c.closePath();
      }, 2.4);
      c.strokeStyle = trim; c.lineWidth = 3.2;
      c.strokeRect(bx - 50, by - 10, 98, 34);
      blob(c, bx + 44, by + 4, 8, 8, trim, 1.6); // chest armor boss
      for (const tx of [-38, -14, 10, 34]) blob(c, bx + tx, by + 28, 3.2, 5.5, trim, 1.1);
    } else {
      shape(c, '#b91c1c', c => c.roundRect(bx - 30, by - 26, 48, 32, 6), 2);
      c.strokeStyle = '#f3c94b'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(bx - 28, by + 1); c.lineTo(bx + 16, by + 1); c.stroke();
    }

    // Near legs
    for (const [lx, ph] of [[bx - 30, 0], [bx + 44, PI]]) {
      const dx = legAng(ph), dy = legUp(ph);
      line(c, [[lx, by + 18], [lx + dx * 0.55 - 3, -50 + dy * 0.5], [lx + dx, -5 + dy]], 11.5, body);
      blob(c, lx + dx * 0.55 - 3, -50 + dy * 0.5, 6, 5.5, body, 0);
      blob(c, lx + dx + 2, -3 + dy, 7.5, 5, '#2b242c', 1.8);
    }

    // Leather saddle seat + pommel & cantle
    shape(c, '#59331e', c => {
      c.moveTo(bx - 28, by - 22); c.quadraticCurveTo(bx - 16, by - 36, bx - 6, by - 22);
      c.lineTo(bx + 10, by - 22); c.quadraticCurveTo(bx + 18, by - 38, bx + 26, by - 22);
      c.closePath();
    }, 2.2);

    // Sculpted horse head + ears + eye + nostril
    shape(c, body, c => {
      c.moveTo(hx - 14, hy - 12); c.quadraticCurveTo(hx + 2, hy - 22, hx + 18, hy - 6);
      c.lineTo(hx + 30, hy + 10); c.quadraticCurveTo(hx + 28, hy + 24, hx + 14, hy + 20);
      c.quadraticCurveTo(hx - 2, hy + 24, hx - 16, hy + 6); c.closePath();
    }, 2.6);
    // Pointed ears
    shape(c, body, c => { c.moveTo(hx - 12, hy - 12); c.lineTo(hx - 18, hy - 30); c.lineTo(hx - 4, hy - 16); c.closePath(); }, 2);
    // Armored forehead chamfron plate
    if (armored) {
      shape(c, trim, c => { c.moveTo(hx + 4, hy - 15); c.lineTo(hx + 24, hy + 8); c.lineTo(hx + 16, hy + 13); c.lineTo(hx - 2, hy - 9); c.closePath(); }, 1.6);
    }
    // Glossy eye + double catchlight
    blob(c, hx + 2, hy - 4, 3.8, 4.2, '#1e161c', 0);
    blob(c, hx + 3.2, hy - 5.4, 1.4, 1.4, '#fff', 0);
    blob(c, hx + 23, hy + 12, 2.2, 2.2, '#2d1c1e', 0);

    // Leather bridle headstall + noseband + gleaming brass bit ring!
    c.strokeStyle = armored ? trim : '#4a2818'; c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(hx - 8, hy - 12); c.lineTo(hx + 12, hy + 16);
    c.moveTo(hx + 12, hy - 1); c.lineTo(hx + 22, hy + 16);
    c.stroke();
    blob(c, bitX - 3, bitY, 4.2, 4.2, '#f3c94b', 1.5);

    if (armored && !m.riders) {
      drawWarBanner(c, bx - 44, by - 8, m.t || 0, armorCol, trim);
    }
    return;
  }

  // Front layer (drawn OVER rider's boot & hip!): leather stirrup strap + iron stirrup right under rider's boot + taut reins!
  const handR = [44, -128 - bob * 0.5], handL = [36, -126 - bob * 0.5];
  // Stirrup strap & iron stirrup aligned cleanly under rider's boot ([+18..+24, -76])
  line(c, [[bx - 2, by - 12], [bx + 6, by + 26]], 3.2, '#4a2818');
  shape(c, '#cbd5e1', c => c.roundRect(bx - 1, by + 22, 16, 10, 4), 1.8);
  // Real dual reins from brass bit ring directly into rider's hands (flexing live with gallop!)
  drawReinLine(c, bitX - 3, bitY, handR[0], handR[1], g > 0.25 ? 4 : 11, armored ? '#6e2028' : '#59331e', 2.8, armored);
  drawReinLine(c, bitX - 5, bitY - 1, handL[0], handL[1], g > 0.25 ? 6 : 13, armored ? '#9a2c38' : '#6e4228', 2.2, false);
  if (armored && m.riders >= 0) {
    drawWarBanner(c, bx - 48, by - 8, m.t || 0, armorCol, trim);
  }
}

// =========================================================================
// 2. SHARED ARTICULATED ELEPHANT & ANGKOR WAR ELEPHANT (with Howdah & Reins!)
// =========================================================================
function elephantRig(c, m, opts = {}) {
  const { body = '#8c95a6', armored = false, armorCol = '#a81c2c', trim = '#f3c94b', layer = 'back' } = opts;
  const g = max(0, m.go || 0);
  const spd = g > 0.1 ? (m.roll || 0) / 48 : (m.t || 0) * 1.1;
  const bob = m.parked ? sin(m.t * 1.5) * 1.2 : abs(sin(spd)) * (g > 0.15 ? 4.2 : 1.8);
  const trunkSw = sin((m.t || 0) * 1.9) * 10 + g * 8;
  const farCol = shade(body, -0.18);
  const legAng = ph => m.parked ? 0 : sin(spd + ph) * (g > 0.12 ? 14 : 3) * g;
  const legUp = ph => m.parked ? 0 : -max(0, cos(spd + ph)) * (g > 0.12 ? 8 : 2) * g;

  const bx = -10, by = -126 - bob;
  const hx = bx + 98, hy = by - 24 + sin(spd + 0.4) * 3;
  const harnessX = hx - 8, harnessY = hy + 6;

  if (layer === 'back') {
    shadow(c, -110, 148);
    dustKick(c, -66, m, 5, '196,164,126');
    // Tufted tail
    line(c, [[bx - 76, by + 6], [bx - 96, by + 42]], 5.5, body);
    blob(c, bx - 98, by + 48, 6, 8, '#3a3842', 1.6);

    // Far thick column legs
    for (const [lx, ph] of [[bx - 56, PI], [bx + 44, 0]]) {
      const dx = legAng(ph), dy = legUp(ph);
      line(c, [[lx, by + 32], [lx + dx, -6 + dy]], 24, farCol);
      for (const nx of [-6, 2, 9]) blob(c, lx + dx + nx, -3 + dy, 4, 3.2, '#e8e0cc', 1);
    }

    // Massive barrel torso + curved back
    blob(c, bx, by, 82, 54, body, 3);
    // Draped woven Khmer carpet blanket / royal Angkor battle caparison
    shape(c, armorCol, c => {
      c.moveTo(bx - 64, by - 46); c.lineTo(bx + 62, by - 46);
      c.lineTo(bx + 56, by + 34); c.lineTo(bx - 58, by + 34); c.closePath();
    }, 2.6);
    c.strokeStyle = trim; c.lineWidth = 4;
    c.strokeRect(bx - 56, by - 42, 112, 70);
    // Gold diamond motif + hanging brass bells & tassels
    if (armored) {
      for (const dx of [-32, 0, 32]) {
        shape(c, trim, c => { c.moveTo(bx + dx, by - 26); c.lineTo(bx + dx + 12, by - 12); c.lineTo(bx + dx, by + 2); c.lineTo(bx + dx - 12, by - 12); c.closePath(); }, 1.6);
        blob(c, bx + dx, by + 35, 5, 6.5, trim, 1.5);
      }
    }

    // Near thick column legs + ivory toenails
    for (const [lx, ph] of [[bx - 42, 0], [bx + 58, PI]]) {
      const dx = legAng(ph), dy = legUp(ph);
      line(c, [[lx, by + 34], [lx + dx, -6 + dy]], 26, body);
      for (const nx of [-7, 2, 10]) blob(c, lx + dx + nx, -3 + dy, 4.5, 3.6, '#f4ecda', 1.1);
    }

    // Wooden / Gilded Battle Howdah (`ហោដា / រាជបល្ល័ង្កសឹក`) backrest BEHIND rider!
    shape(c, armored ? '#b45309' : '#7c4f35', c => c.roundRect(bx - 48, by - 96, 86, 52, 8), 2.6);
    c.strokeStyle = trim; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(bx - 44, by - 78); c.lineTo(bx + 34, by - 78); c.stroke();
    // Ornate Angkor spire corners for War Elephant
    if (armored) {
      for (const sx of [bx - 46, bx + 36]) {
        shape(c, trim, c => { c.moveTo(sx - 6, by - 96); c.lineTo(sx, by - 122); c.lineTo(sx + 6, by - 96); c.closePath(); }, 1.8);
      }
    }

    // Giant elephant head + swinging wrinkled trunk + tusks + flapping ear!
    limb(c, [[hx + 22, hy + 6], [hx + 34 + trunkSw * 0.4, hy + 46], [hx + 24 + trunkSw, hy + 88], [hx + 38 + trunkSw, hy + 98]], 17, body);
    c.strokeStyle = 'rgba(40,42,56,.34)'; c.lineWidth = 2;
    for (const wy of [28, 46, 64]) { c.beginPath(); c.moveTo(hx + 22 + trunkSw * 0.3, hy + wy); c.lineTo(hx + 38 + trunkSw * 0.3, hy + wy); c.stroke(); }
    // Sharp curved ivory tusks + royal gold tusk rings hugging the curved ivory!
    shape(c, '#fffdf4', c => {
      c.moveTo(hx + 16, hy + 18); c.quadraticCurveTo(hx + 66, hy + 26, hx + 84, hy - 8);
      c.quadraticCurveTo(hx + 60, hy + 14, hx + 16, hy + 8); c.closePath();
    }, 2.2);
    if (armored) {
      c.strokeStyle = trim; c.lineWidth = 4.6; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(hx + 45, hy + 13); c.lineTo(hx + 47, hy + 20);
      c.moveTo(hx + 65, hy + 7); c.lineTo(hx + 69, hy + 13);
      c.stroke();
    }
    blob(c, hx, hy, 40, 38, body, 3);
    // Flapping big ear with pink inner shadow
    const ef = sin((m.t || 0) * 2.2) * 0.08;
    c.save(); c.translate(hx - 24, hy - 4); c.rotate(ef);
    blob(c, -10, 4, 24, 34, shade(body, -0.08), 2.6);
    blob(c, -10, 4, 15, 22, '#dfb3b6', 0);
    c.restore();
    // Royal golden forehead armor plate (`មុខសឹក`)
    if (armored) {
      shape(c, trim, c => {
        c.moveTo(hx - 8, hy - 34); c.lineTo(hx + 24, hy - 28); c.lineTo(hx + 34, hy + 4); c.lineTo(hx - 4, hy + 2); c.closePath();
      }, 2);
      blob(c, hx + 10, hy - 14, 5.5, 5.5, '#dc2626', 1.4);
    }
    // Glossy elephant eye
    blob(c, hx + 16, hy - 6, 4.2, 4.2, '#1c1820', 0);
    blob(c, hx + 17.5, hy - 7.5, 1.5, 1.5, '#fff', 0);
    // Head harness collar strap
    c.strokeStyle = armored ? trim : '#5c3c24'; c.lineWidth = 3.6;
    c.beginPath(); c.moveTo(hx - 26, hy - 30); c.quadraticCurveTo(hx - 8, hy + 10, hx + 20, hy + 22); c.stroke();
    blob(c, harnessX, harnessY, 5, 5, trim, 1.6);
    return;
  }

  // Front layer (OVER rider!): lower waist-height gilded howdah rail (clear of faces & arms!) + taut reins straight into hands!
  shape(c, armored ? '#92400e' : '#8c5838', c => c.roundRect(bx - 52, by - 48, 96, 17, 4), 2.4);
  c.strokeStyle = trim; c.lineWidth = 2.4;
  c.strokeRect(bx - 48, by - 45, 88, 11);
  if (armored) drawWarBanner(c, bx - 52, by - 44, m.t || 0, armorCol, trim);
  // Real dual control reins from brass harness ring straight to rider's hands!
  drawReinLine(c, harnessX, harnessY, 44, -196 - bob * 0.4, 9, armored ? '#f3c94b' : '#7c4f35', 3, armored);
  drawReinLine(c, harnessX - 2, harnessY + 4, 34, -194 - bob * 0.4, 13, armored ? '#a81c2c' : '#59331e', 2.4, false);
}

// =========================================================================
// 3. CAMEL, WATER BUFFALO & OX MOUNTS (all with nose-ring reins & saddle pads!)
// =========================================================================
function rusticMountRig(c, m, kind = 'buffalo', layer = 'back') {
  const g = max(0, m.go || 0);
  const spd = g > 0.1 ? (m.roll || 0) / 36 : (m.t || 0) * 1.2;
  const bob = m.parked ? sin(m.t * 1.8) * 1.1 : abs(sin(spd)) * (g > 0.2 ? 4.5 : 1.5);
  const body = kind === 'camel' ? '#d4a668' : kind === 'ox' ? '#c89b6e' : '#5c5866';
  const farCol = shade(body, -0.18);
  const isCamel = kind === 'camel';
  const by = (isCamel ? -124 : -92) - bob;
  const bx = 6;
  const hx = bx + (isCamel ? 72 : 66), hy = by + (isCamel ? -46 : -14) + sin(spd + 0.5) * 3;
  const noseX = hx + (isCamel ? 22 : 20), noseY = hy + (isCamel ? 8 : 6);

  if (layer === 'back') {
    shadow(c, -66, 98);
    dustKick(c, -44, m, 3);
    line(c, [[bx - 52, by - 2], [bx - 70, by + 32 + sin(m.t * 2.5) * 5]], 5, body);
    const lAng = ph => m.parked ? 0 : sin(spd + ph) * (g > 0.15 ? 16 : 3) * g;
    const lUp = ph => m.parked ? 0 : -max(0, cos(spd + ph)) * (g > 0.15 ? 10 : 2) * g;
    for (const [lx, ph] of [[bx - 36, PI], [bx + 34, 0]]) {
      line(c, [[lx, by + 16], [lx + lAng(ph), -4 + lUp(ph)]], isCamel ? 10 : 12, farCol);
    }
    if (isCamel) {
      shape(c, body, c => { c.moveTo(bx - 28, by - 12); c.bezierCurveTo(bx - 16, by - 66, bx + 20, by - 66, bx + 32, by - 12); c.closePath(); }, 2.6);
      limb(c, [[bx + 42, by + 2], [hx - 8, hy + 8]], 18, body);
    }
    blob(c, bx, by, isCamel ? 56 : 58, isCamel ? 26 : 30, body, 2.8);
    if (!isCamel) blob(c, bx + 28, by - 22, 18, 12, body, 2.4); // ox/buffalo shoulder hump
    // Woven Khmer krama / Bedouin camel rug saddle blanket!
    const rugCol = isCamel ? '#c8343a' : kind === 'ox' ? '#b8323c' : '#c8343a';
    shape(c, rugCol, c => c.roundRect(bx - 28, by - (isCamel ? 44 : 28), 52, 32, 5), 2.2);
    c.strokeStyle = isCamel ? '#f3c94b' : 'rgba(255,255,255,.78)'; c.lineWidth = 2.2;
    for (const sx of [-16, -2, 12]) { c.beginPath(); c.moveTo(bx + sx, by - (isCamel ? 42 : 26)); c.lineTo(bx + sx, by - (isCamel ? 14 : -2)); c.stroke(); }

    for (const [lx, ph] of [[bx - 28, 0], [bx + 42, PI]]) {
      line(c, [[lx, by + 18], [lx + lAng(ph), -4 + lUp(ph)]], isCamel ? 10.5 : 13, body);
      blob(c, lx + lAng(ph) + 1.5, -2 + lUp(ph), 6.5, 4.5, '#3b2f30', 1.6);
    }
    // Head + horns + nose-ring
    blob(c, hx, hy, isCamel ? 20 : 24, isCamel ? 14 : 18, body, 2.6);
    if (kind === 'buffalo') {
      for (const q of [-1, 1]) {
        c.strokeStyle = INK; c.lineWidth = 8.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(hx - 2 + q * 8, hy - 14); c.quadraticCurveTo(hx - 14 + q * 32, hy - 22, hx - 16 + q * 24, hy - 44); c.stroke();
        c.strokeStyle = '#d8cfc0'; c.lineWidth = 4.6; c.stroke();
      }
    } else if (kind === 'ox') {
      for (const q of [-1, 1]) {
        c.strokeStyle = INK; c.lineWidth = 7.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(hx - 2 + q * 8, hy - 14); c.quadraticCurveTo(hx - 4 + q * 18, hy - 34, hx + q * 10, hy - 44); c.stroke();
        c.strokeStyle = '#f2e8d2'; c.lineWidth = 3.8; c.stroke();
      }
    }
    blob(c, hx + 8, hy - 5, 3.6, 3.8, '#1e161c', 0);
    blob(c, hx + 9.2, hy - 6.2, 1.3, 1.3, '#fff', 0);
    // Brass nose-ring tether anchor
    c.strokeStyle = '#d9b277'; c.lineWidth = 2.6; c.beginPath(); c.arc(noseX - 4, noseY, 4.8, 0, TAU); c.stroke();
    return;
  }

  // Front layer: taut hemp rope / tasseled rein straight to rider's hands!
  drawReinLine(c, noseX - 4, noseY + 4, 42, isCamel ? -154 - bob * 0.4 : -114 - bob * 0.4, 12, '#c9a66b', 2.6, isCamel);
}

// =========================================================================
// 4. ULTRA-REALISTIC SWIMMING WATER & SPLASH PHYSICS (`ទឹកខ្ទាត`!)
// =========================================================================
export function drawSwimWaterBack(c, x, y, sc, dir, t) {
  c.save();
  c.translate(x, y);
  // Subtle dark underwater submerged body reflection tint
  c.fillStyle = 'rgba(14, 52, 82, 0.28)';
  c.beginPath(); c.ellipse(0, 18 * sc, 52 * sc, 16 * sc, 0, 0, TAU); c.fill();
  // Churning flutter-kick whitewater splash bubbles behind swimmer!
  const kickX = -dir * 42 * sc;
  for (let i = 0; i < 6; i++) {
    const k = (t * 2.8 + i / 6) % 1;
    c.globalAlpha = (1 - k) * 0.78;
    blob(c, kickX - dir * k * 48 * sc, -2 * sc - sin(k * PI) * 14 * sc, (4.5 - k * 2) * sc, (3.2 - k * 1.4) * sc, '#eefaff', 0);
  }
  c.globalAlpha = 1;
  // Expanding concentric surface ripple rings behind body
  c.strokeStyle = 'rgba(255,255,255,0.68)'; c.lineWidth = 2.4 * sc;
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.75 + i / 3) % 1;
    c.globalAlpha = (1 - k) * 0.72;
    c.beginPath(); c.ellipse(0, 0, (38 + k * 68) * sc, (5 + k * 10) * sc, 0, PI, TAU); c.stroke();
  }
  c.restore();
}

export function drawSwimWaterFront(c, x, y, sc, dir, t) {
  c.save();
  c.translate(x, y);
  // Translucent rolling sine-wave water crest overlapping swimmer's submerged chest cleanly!
  c.fillStyle = 'rgba(42, 138, 178, 0.56)';
  c.beginPath();
  c.moveTo(-78 * sc, 0);
  for (let px = -78; px <= 78; px += 12) {
    c.lineTo(px * sc, sin(px * 0.08 + t * 5.2) * 3.8 * sc);
  }
  c.lineTo(78 * sc, 20 * sc); c.lineTo(-78 * sc, 20 * sc); c.closePath();
  c.fill();

  // Bright front foam arcs wrapping across swimmer's arms/chest
  c.strokeStyle = 'rgba(240,252,255,0.9)'; c.lineWidth = 3 * sc; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.78 + i / 3) % 1;
    c.globalAlpha = (1 - k) * 0.85;
    c.beginPath(); c.ellipse(0, 2 * sc, (36 + k * 70) * sc, (5 + k * 10) * sc, 0, 0, PI); c.stroke();
  }

  // Parabolic flying splash droplets (`ទឹកខ្ទាត`) timed to LEFT & RIGHT freestyle arm entry!
  for (const [armSide, phase] of [[1, 0], [-1, 0.5]]) {
    const ck = (t * 1.28 + phase) % 1;
    if (ck > 0.62) continue;
    const p = ck / 0.62;
    const sx = dir * (28 * armSide) * sc;
    for (let i = 0; i < 4; i++) {
      const ang = -PI * (0.2 + i * 0.2);
      const dx = cos(ang) * (16 + i * 7) * p * sc * armSide;
      const dy = sin(ang) * (24 + (i % 2) * 10) * p * sc + p * p * 18 * sc;
      c.globalAlpha = (1 - p) * 0.92;
      blob(c, sx + dx, dy - 2 * sc, (3.2 - p * 1.4) * sc, (4.2 - p * 1.8) * sc, '#f0fbff', 0);
    }
  }
  c.globalAlpha = 1;
  c.restore();
}

// =========================================================================
// 5. REGISTER ALL 7 RIDEABLE ANIMALS INTO `RIDES` & `ACTIONS`!
// =========================================================================
export function registerRideableAnimals(RIDES, ACTIONS) {
  const mkHorse = (opts, km) => ({
    km, speed: opts.armored ? 0.86 : 0.78, roll: 340, w: 120, sound: 'hoof',
    pose: m => {
      const g = max(0, m.go || 0);
      const bob = m.parked ? sin(m.t * 2) * 1.2 : abs(sin((m.roll || 0) / 34)) * (g > 0.25 ? 6.5 : 2.5);
      return { bob: 10, y: -38 - bob * 0.6, lean: g > 0.2 ? 0.16 : 0.08, fL: [18, -10], fR: [24, -10], hR: [38, 22], hL: [30, 24], seat: 1 };
    },
    seats: [[-38, 114]],
    back: (c, m) => horseRig(c, m, { ...opts, layer: 'back' }),
    front: (c, m) => horseRig(c, m, { ...opts, layer: 'front' }),
  });

  const mkEle = (opts, km) => ({
    km, speed: 0.42, roll: 200, w: 165, sound: 'hoof',
    pose: m => {
      const g = max(0, m.go || 0);
      const bob = m.parked ? sin(m.t * 1.5) * 1.2 : abs(sin((m.roll || 0) / 48)) * (g > 0.15 ? 4.2 : 1.8);
      return { bob: 10, y: -104 - bob * 0.5, lean: 0.04, fL: [24, -10], fR: [30, -10], hR: [38, 22], hL: [28, 24], seat: 1 };
    },
    seats: [[-48, 178], [42, 158]],
    back: (c, m) => elephantRig(c, m, { ...opts, layer: 'back' }),
    front: (c, m) => elephantRig(c, m, { ...opts, layer: 'front' }),
  });

  const mkRustic = (kind, km, yOff) => ({
    km, speed: kind === 'camel' ? 0.54 : 0.34, roll: 210, w: 120, sound: 'hoof',
    pose: m => {
      const bob = m.parked ? sin(m.t * 1.8) * 1.1 : abs(sin((m.roll || 0) / 36)) * (max(0, m.go || 0) > 0.2 ? 4.5 : 1.5);
      return { bob: 10, y: yOff - bob * 0.5, lean: 0.06, fL: [20, -10], fR: [26, -10], hR: [36, 22], hL: [28, 24], seat: 1 };
    },
    seats: [[-36, -yOff + 76]],
    back: (c, m) => rusticMountRig(c, m, kind, 'back'),
    front: (c, m) => rusticMountRig(c, m, kind, 'front'),
  });

  RIDES.horse = mkHorse({ body: '#9a5b34', mane: '#3a221c', armored: false }, 'សេះ');
  RIDES.warhorse = mkHorse({ body: '#4a3a3c', mane: '#1f1618', armored: true, armorCol: '#9e1c2c', trim: '#f3c94b' }, 'សេះចម្បាំង');
  RIDES.elephant = mkEle({ body: '#8c95a6', armored: false, armorCol: '#9e1c2c', trim: '#f3c94b' }, 'ដំរី');
  RIDES.warelephant = mkEle({ body: '#7c8496', armored: true, armorCol: '#a81c2c', trim: '#f3c94b' }, 'ដំរីសឹក/ដំរីចម្បាំង');
  RIDES.camel = mkRustic('camel', 'អូដ្ឋ', -62);
  RIDES.buffalo = mkRustic('buffalo', 'ក្របី', -24);
  RIDES.ox = mkRustic('ox', 'គោ', -24);

  if (ACTIONS) {
    ACTIONS.horse = 'ជិះសេះ';
    ACTIONS.warhorse = 'ជិះសេះចម្បាំង';
    ACTIONS.elephant = 'ជិះដំរី';
    ACTIONS.warelephant = 'ជិះដំរីសឹក (កងទ័ព)';
    ACTIONS.camel = 'ជិះអូដ្ឋ';
    ACTIONS.buffalo = 'ជិះក្របី';
    ACTIONS.ox = 'ជិះគោ';
  }
}
