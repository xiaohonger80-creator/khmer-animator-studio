// Rich procedural 2D cartoon renderer for all 1,200 new locations (Underground, Cambodia, World Countries, Sky/Heaven/Space).
import { blob, shape, limb, INK, shade } from './rig.js';
import { rng } from './story.js';
import { WORLD_PLACES_LIST } from './world-pack-data.js';
const { sin, cos, PI, abs, max, min } = Math;

const grad = (c, x0, y0, x1, y1, stops) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => g.addColorStop(i / max(1, stops.length - 1), s));
  return g;
};
const glow = (c, x, y, r, col) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
const safeShade = (col, k) => (typeof col === 'string' && /^#[0-9a-f]{6}$/i.test(col) ? shade(col, k) : col);
const far = (S, col) => ({ dawn: safeShade(col, 0.16), day: col, dusk: safeShade(col, -0.2), night: safeShade(col, -0.45) }[S.time] || col);

const TIME_SKY = {
  dawn: ['#5f8ec4', '#efae88', '#ffe4b4'],
  day: ['#3896d6', '#8fd0ee', '#e4f6ee'],
  dusk: ['#352d68', '#b85072', '#ffb870'],
  night: ['#09122e', '#182b58', '#354f82'],
};

function drawSkyBackdrop(c, S, p, { darkBase = false } = {}) {
  if (p.realm === 'underground' && !p.motif.includes('underwater')) {
    c.fillStyle = grad(c, 0, 0, 0, S.H, [safeShade(p.dark, -0.48), p.dark, safeShade(p.main, -0.45)]);
    c.fillRect(0, 0, S.W, S.H);
    return;
  }
  if (p.motif === 'underwater') {
    c.fillStyle = grad(c, 0, 0, 0, S.H, ['#072642', safeShade(p.dark, -0.1), p.main, '#0e3c5c']);
    c.fillRect(0, 0, S.W, S.H);
    // Volumetric sun shafts underwater
    c.save();
    for (let i = 0; i < 5; i++) {
      const rx = S.W * (0.1 + i * 0.2);
      c.fillStyle = 'rgba(155,240,255,0.09)';
      c.beginPath(); c.moveTo(rx, 0); c.lineTo(rx + 60 * S.u, 0); c.lineTo(rx - 40 * S.u, S.H); c.lineTo(rx - 130 * S.u, S.H); c.closePath(); c.fill();
    }
    c.restore();
    return;
  }
  if (['s_space_stn', 's_moon', 's_galaxy', 's_alien', 's_mars', 's_bhole', 's_saturn'].includes(p.motif)) {
    const tops = p.motif === 's_mars' ? ['#421614', '#9e3b24', '#e88856']
      : p.motif === 's_galaxy' ? ['#0a0624', '#311a66', '#9e38a8']
      : p.motif === 's_bhole' ? ['#04020b', '#1b0f2c', '#3c1e2e']
      : p.motif === 's_saturn' ? ['#080c24', '#1d234a', '#4f4466']
      : p.motif === 's_alien' ? [safeShade(p.dark, -0.4), p.dark, p.main]
      : ['#040818', '#0d1838', '#1d2d5e'];
    c.fillStyle = grad(c, 0, 0, 0, S.h + 40 * S.u, tops);
    c.fillRect(0, 0, S.W, S.H);
    const r = rng(p.seed + 31);
    c.fillStyle = '#fff';
    for (let i = 0; i < 110; i++) {
      c.globalAlpha = 0.28 + r() * 0.72;
      const rad = (0.7 + r() * 1.9) * S.u;
      c.beginPath(); c.arc(r() * S.W, r() * S.h * 0.96, rad, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    if (p.motif === 's_bhole') {
      // Glowing relativistic accretion disk black hole
      const bx = S.W * 0.5, by = S.h * 0.44, br = 54 * S.u;
      glow(c, bx, by, br * 3.1, 'rgba(255,148,56,0.48)');
      c.save(); c.translate(bx, by); c.rotate(-0.14);
      c.strokeStyle = '#ff9838'; c.lineWidth = 18 * S.u;
      c.beginPath(); c.ellipse(0, 0, br * 2.55, br * 0.44, 0, 0, 7); c.stroke();
      c.strokeStyle = '#fff0a6'; c.lineWidth = 7 * S.u;
      c.beginPath(); c.ellipse(0, 0, br * 2.25, br * 0.36, 0, 0, 7); c.stroke();
      c.restore();
      blob(c, bx, by, br, br, '#05040a', 0);
      c.strokeStyle = '#ffd57a'; c.lineWidth = 3.2 * S.u;
      c.beginPath(); c.arc(bx, by, br * 1.03, 0, 7); c.stroke();
      return;
    }
    if (p.motif === 's_saturn') {
      // Giant golden-banded Saturn horizon with sweeping multi-rings
      const sx = S.W * 0.52, sy = S.h * 0.38, sr = 84 * S.u;
      glow(c, sx, sy, sr * 2.2, 'rgba(255,214,132,0.36)');
      c.save(); c.translate(sx, sy); c.rotate(-0.22);
      c.strokeStyle = '#e8c47a'; c.lineWidth = 22 * S.u;
      c.beginPath(); c.ellipse(0, 0, sr * 2.25, sr * 0.46, 0, PI, 0); c.stroke();
      c.restore();
      blob(c, sx, sy, sr, sr, '#e6c27a', 0);
      c.fillStyle = 'rgba(180,126,64,0.38)';
      c.fillRect(sx - sr * 0.92, sy - sr * 0.28, sr * 1.84, sr * 0.16);
      c.fillRect(sx - sr * 0.98, sy + sr * 0.08, sr * 1.96, sr * 0.18);
      c.save(); c.translate(sx, sy); c.rotate(-0.22);
      c.strokeStyle = '#f8dfa0'; c.lineWidth = 20 * S.u;
      c.beginPath(); c.ellipse(0, 0, sr * 2.25, sr * 0.46, 0, 0, PI); c.stroke();
      c.strokeStyle = 'rgba(110,82,48,0.6)'; c.lineWidth = 4 * S.u;
      c.beginPath(); c.ellipse(0, 0, sr * 2.0, sr * 0.4, 0, 0, PI); c.stroke();
      c.restore();
      return;
    }
    // Giant ringed planet in the sky
    const px = S.W * (0.25 + (p.variant % 2) * 0.52), py = S.h * 0.34, pr = 52 * S.u;
    glow(c, px, py, pr * 2.1, p.glow);
    blob(c, px, py, pr, pr, p.light, 0);
    c.save(); c.translate(px, py); c.rotate(-0.26);
    c.strokeStyle = p.accent; c.lineWidth = 7 * S.u;
    c.beginPath(); c.ellipse(0, 0, pr * 1.75, pr * 0.34, 0, 0, 7); c.stroke();
    c.restore();
    return;
  }
  const sk = darkBase ? ['#0c122e', '#1e2c5c', safeShade(p.main, -0.2)] : (TIME_SKY[S.time] || TIME_SKY.day);
  c.fillStyle = grad(c, 0, 0, 0, S.h + 30 * S.u, sk);
  c.fillRect(0, 0, S.W, S.H);
  const r = rng(p.seed + 7);
  if (S.time === 'night' || darkBase) {
    c.fillStyle = '#fff';
    for (let i = 0; i < 75; i++) {
      c.globalAlpha = 0.25 + r() * 0.75;
      c.beginPath(); c.arc(r() * S.W, r() * S.h * 0.85, (0.7 + r() * 1.4) * S.u, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }
  const sx = S.W * (S.time === 'dusk' ? 0.22 : 0.78), sy = S.h * (S.time === 'day' ? 0.24 : 0.52);
  glow(c, sx, sy, 210 * S.u, S.time === 'night' ? 'rgba(240,245,255,0.28)' : 'rgba(255,235,175,0.58)');
  c.fillStyle = S.time === 'night' ? '#eef4ff' : '#fff8d8';
  c.beginPath(); c.arc(sx, sy, (S.time === 'night' ? 32 : 42) * S.u, 0, 7); c.fill();
  // Aerial perspective horizon mist blends sky smoothly into distant World Pack terrain
  const hz = S.time === 'dawn' ? 'rgba(255,224,180,.30)' : S.time === 'dusk' ? 'rgba(255,174,118,.28)' : S.time === 'night' ? 'rgba(56,82,138,.20)' : 'rgba(226,246,244,.30)';
  c.fillStyle = grad(c, 0, S.h - 100 * S.u, 0, S.h + 26 * S.u, ['rgba(255,255,255,0)', hz]);
  c.fillRect(0, S.h - 100 * S.u, S.W, 126 * S.u);
}

function drawHills(c, S, y, amp, col, seed) {
  c.fillStyle = far(S, col);
  c.beginPath(); c.moveTo(0, S.H);
  for (let x = 0; x <= S.W; x += 10) {
    const k = x / S.W * 6.5 + seed;
    c.lineTo(x, y - (sin(k) * 0.48 + sin(k * 2.1 + 1.2) * 0.28 + 0.5) * amp);
  }
  c.lineTo(S.W, S.H); c.fill();
  // Misty valley fog base for multi-plane depth across all 1,200 locations
  const mist = S.time === 'night' ? 'rgba(28,44,82,.22)' : S.time === 'dusk' ? 'rgba(255,188,148,.16)' : 'rgba(232,248,246,.20)';
  c.fillStyle = grad(c, 0, y - amp * .35, 0, y + 18 * S.u, ['rgba(255,255,255,0)', mist]);
  c.fillRect(0, y - amp * .35, S.W, amp * .35 + 18 * S.u);
}

function drawGround(c, S, topCol, botCol, lineCol = null) {
  c.fillStyle = grad(c, 0, S.h, 0, S.H, [topCol, botCol]);
  c.fillRect(0, S.h, S.W, S.H - S.h);
  // Subtle dappled light pools & scattered pebbles/texture grains across all 1,200 locations
  const r = rng((S.seed || 7) + 19);
  if (S.time !== 'night') {
    c.fillStyle = 'rgba(255,250,218,.075)';
    for (let i = 0; i < 8; i++) {
      c.beginPath(); c.ellipse(r() * S.W, S.h + (0.1 + r() * 0.8) * (S.H - S.h), (40 + r() * 80) * S.u, (6 + r() * 14) * S.u, 0, 0, 7); c.fill();
    }
  }
  const isGreen = typeof topCol === 'string' && topCol.startsWith('#') && topCol.length >= 7 && parseInt(topCol.slice(3, 5), 16) > parseInt(topCol.slice(1, 3), 16) + 8;
  for (let i = 0; i < 24; i++) {
    const px = r() * S.W, py = S.h + (0.06 + r() * 0.88) * (S.H - S.h), sz = (1.5 + r() * 2.5) * S.u;
    if (isGreen && i % 2 === 0) {
      c.strokeStyle = 'rgba(34,76,34,.32)'; c.lineWidth = max(1, 1.4 * S.u); c.lineCap = 'round';
      c.beginPath(); c.moveTo(px, py); c.lineTo(px - 2.3 * sz, py - 3.3 * sz); c.moveTo(px, py); c.lineTo(px + 2 * sz, py - 3 * sz); c.stroke();
    } else {
      c.fillStyle = i % 3 === 0 ? 'rgba(255,244,220,.14)' : 'rgba(24,18,28,.14)';
      c.beginPath(); c.ellipse(px, py, sz * 1.4, sz * 0.72, 0, 0, 7); c.fill();
    }
  }
  if (lineCol) {
    c.strokeStyle = lineCol; c.lineWidth = 2.2 * S.u;
    for (let i = 1; i <= 5; i++) {
      const yy = S.h + (S.H - S.h) * (i / 6) ** 1.3;
      c.beginPath(); c.moveTo(0, yy); c.lineTo(S.W, yy); c.stroke();
    }
  }
}

function drawPrasat(c, x, y, s, col, moss = false, face = false) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, col, c => c.rect(-48, -110, 96, 110));
  shape(c, '#231e28', c => { c.moveTo(-16, 0); c.lineTo(-16, -54); c.quadraticCurveTo(0, -76, 16, -54); c.lineTo(16, 0); c.closePath(); });
  let w = 54, yy = -110;
  for (let i = 0; i < 6; i++) {
    const hh = 26 - i * 2;
    shape(c, i % 2 ? safeShade(col, -0.1) : col, c => {
      c.moveTo(-w, yy); c.lineTo(-w + 7, yy - hh); c.lineTo(w - 7, yy - hh); c.lineTo(w, yy); c.closePath();
    });
    yy -= hh; w -= 8;
  }
  shape(c, col, c => { c.moveTo(-9, yy); c.quadraticCurveTo(0, yy - 38, 9, yy); c.closePath(); });
  if (face) {
    // Serene Bayon stone face motif
    c.strokeStyle = 'rgba(40,30,25,0.55)'; c.lineWidth = 2.2;
    for (const ex of [-14, 14]) { c.beginPath(); c.arc(ex, -148, 7, 0.2, PI - 0.2); c.stroke(); }
    c.beginPath(); c.moveTo(0, -152); c.lineTo(0, -132); c.stroke();
    c.beginPath(); c.arc(0, -126, 10, 0.15, PI - 0.15); c.stroke();
  }
  if (moss) {
    c.fillStyle = '#4c8e48';
    for (const [mx, my, mr] of [[-26, -108, 16], [28, -56, 14], [0, -184, 11]]) {
      c.beginPath(); c.ellipse(mx, my, mr, mr * 0.45, 0, 0, 7); c.fill();
    }
  }
  c.restore();
}

function drawTorii(c, x, y, s, col = '#d83834') {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const px of [-46, 46]) shape(c, col, c => c.rect(px - 8, -162, 16, 162));
  shape(c, col, c => c.rect(-62, -126, 124, 15));
  shape(c, col, c => { c.moveTo(-78, -162); c.quadraticCurveTo(0, -148, 78, -162); c.lineTo(84, -178); c.quadraticCurveTo(0, -166, -84, -178); c.closePath(); });
  shape(c, '#201824', c => c.rect(-82, -182, 164, 8), 1.8);
  shape(c, '#201824', c => c.rect(-10, -154, 20, 28), 1.8);
  c.restore();
}

function drawPalm(c, x, y, s, col = '#4a8e46') {
  c.save(); c.translate(x, y); c.scale(s, s);
  limb(c, [[0, 0], [8, -80], [20, -160]], 11, '#7a5a3a');
  for (let i = 0; i < 7; i++) {
    const a = -PI * 0.95 + i * 0.5;
    c.save(); c.translate(20, -160); c.rotate(a);
    shape(c, col, c => { c.moveTo(0, 0); c.quadraticCurveTo(36, -18, 72, 10); c.quadraticCurveTo(36, 4, 0, 0); });
    c.restore();
  }
  c.restore();
}

function drawCrystal(c, x, y, s, col, light) {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, col, c => { c.moveTo(-16, 0); c.lineTo(-22, -62); c.lineTo(0, -98); c.lineTo(22, -62); c.lineTo(16, 0); c.closePath(); }, 2.4);
  shape(c, light, c => { c.moveTo(-6, 0); c.lineTo(-10, -56); c.lineTo(0, -90); c.lineTo(4, -56); c.closePath(); }, 0);
  c.restore();
}

function drawSkyline(c, S, p, base, neon = false) {
  const r = rng(p.seed + 19);
  for (let x = -10 * S.u, i = 0; x < S.W + 30 * S.u; i++) {
    const w = (48 + r() * 72) * S.u, h = (110 + r() * 210) * S.u;
    const col = far(S, neon ? '#181e36' : i % 2 ? safeShade(p.dark, -0.1) : '#607898');
    c.fillStyle = col; c.fillRect(x, base - h, w, h + 10);
    if (neon) {
      c.strokeStyle = i % 2 ? p.accent : p.light; c.lineWidth = 2.4 * S.u;
      c.strokeRect(x + 2, base - h + 2, w - 4, h);
    }
    const lit = neon || S.time === 'night' || S.time === 'dusk';
    if (lit) {
      c.fillStyle = neon ? (i % 2 ? p.light : p.accent) : 'rgba(255,232,145,0.72)';
      for (let wy = base - h + 16 * S.u; wy < base - 16 * S.u; wy += 20 * S.u)
        for (let wx = x + 8 * S.u; wx < x + w - 12 * S.u; wx += 14 * S.u)
          if (r() > 0.35) c.fillRect(wx, wy, 7 * S.u, 9 * S.u);
    }
    x += w + 8 * S.u;
  }
}

function drawPlaceBack(c, S, p) {
  const { W, H, h, g, u } = S;
  const r = rng(p.seed + 3);
  const m = p.motif;

  // ========== UNDERGROUND REALM ==========
  if (p.realm === 'underground') {
    drawSkyBackdrop(c, S, p);
    if (m === 'underwater') {
      drawGround(c, S, '#18546a', '#0c2c44');
      // Coral reefs & sea ruins
      for (let i = 0; i < 6; i++) {
        const cx = W * (0.08 + i * 0.17);
        drawCrystal(c, cx, h + 34 * u, u * (0.8 + (i % 2) * 0.4), i % 2 ? p.accent : p.main, p.light);
      }
      if (p.key.includes('naga') || p.key.includes('atlantis')) {
        for (const px of [0.22, 0.5, 0.78]) drawPrasat(c, W * px, h + 28 * u, u * (px === 0.5 ? 1.15 : 0.75), p.light, true, false);
      }
      return;
    }
    if (m === 'subway') {
      // Tiled subway tunnel & platform
      c.fillStyle = grad(c, 0, 0, 0, h + 60 * u, ['#1c2434', '#2c384e']); c.fillRect(0, 0, W, h + 60 * u);
      for (let i = 0; i < 5; i++) {
        const lx = W * (0.1 + i * 0.2);
        glow(c, lx, 70 * u, 95 * u, p.glow);
        shape(c, p.light, c => c.roundRect(lx - 44 * u, 50 * u, 88 * u, 14 * u, 5), 2 * u);
      }
      shape(c, '#202636', c => c.roundRect(W * 0.08, h - 140 * u, W * 0.84, 150 * u, 28 * u), 4 * u);
      // Glowing train
      shape(c, p.main, c => c.roundRect(W * 0.14, h - 98 * u, W * 0.72, 108 * u, 14 * u), 3 * u);
      for (let i = 0; i < 6; i++) shape(c, '#ffefa8', c => c.roundRect(W * (0.18 + i * 0.11), h - 78 * u, 54 * u, 42 * u, 6 * u), 2 * u);
      drawGround(c, S, '#4d5668', '#303646', 'rgba(255,255,255,0.08)');
      c.fillStyle = '#f3c94b'; c.fillRect(0, g - 28 * u, W, 10 * u);
      return;
    }
    if (m === 'bunker') {
      c.fillStyle = grad(c, 0, 0, 0, h, ['#222c3c', '#36445c']); c.fillRect(0, 0, W, h);
      for (let x = 0; x < W; x += 120 * u) { c.fillStyle = '#18202c'; c.fillRect(x, 0, 14 * u, h + 10); }
      for (const px of [0.22, 0.78]) {
        shape(c, '#121824', c => c.roundRect(W * px - 86 * u, h - 180 * u, 172 * u, 120 * u, 10 * u), 3 * u);
        glow(c, W * px, h - 120 * u, 95 * u, p.glow);
        shape(c, p.light, c => c.roundRect(W * px - 74 * u, h - 168 * u, 148 * u, 96 * u, 6 * u), 1.5 * u);
      }
      // Blast vault door
      blob(c, W * 0.5, h - 85 * u, 88 * u, 88 * u, '#4a5668', 4 * u);
      blob(c, W * 0.5, h - 85 * u, 54 * u, 54 * u, p.main, 3 * u);
      drawGround(c, S, '#485468', '#2a3240', 'rgba(130,220,255,0.12)');
      return;
    }
    // Natural / Fantasy Caverns (crystal, lava, mushroom, forge, tomb, mine, dungeon, ice, treasury, catacomb)
    for (let i = 0; i < 12; i++) {
      const sx = (i + r() * 0.5) / 12 * W, sw = (26 + r() * 48) * u, sl = (70 + r() * 140) * u;
      shape(c, safeShade(p.dark, -0.25), c => {
        c.moveTo(sx - sw, 0); c.lineTo(sx + sw, 0); c.lineTo(sx, sl); c.closePath();
      }, 2 * u);
    }
    drawGround(c, S, m === 'ice_cave' ? '#8ed4ee' : safeShade(p.dark, 0.1), safeShade(p.dark, -0.3));
    if (m === 'lava_cave' || m === 'forge_cave') {
      // Glowing lava river across back
      c.fillStyle = grad(c, 0, h - 8 * u, 0, h + 58 * u, ['#ffea70', '#ff6a22', '#9e1c0c']);
      c.fillRect(0, h - 8 * u, W, 62 * u);
      glow(c, W * 0.5, h + 20 * u, W * 0.45, 'rgba(255,110,30,0.42)');
    }
    if (m === 'crystal_cave' || m === 'ice_cave') {
      for (const [fx, fs] of [[0.14, 1.3], [0.3, 0.9], [0.7, 1.1], [0.88, 1.5]]) {
        glow(c, W * fx, h - 20 * u, 92 * u, p.glow);
        drawCrystal(c, W * fx, h + 28 * u, u * fs, p.main, p.light);
      }
    } else if (m === 'mushroom_cave') {
      for (const [fx, fs] of [[0.14, 1.2], [0.36, 0.85], [0.72, 1.4], [0.9, 0.95]]) {
        const mx = W * fx, my = h + 24 * u;
        glow(c, mx, my - 90 * u * fs, 95 * u, p.glow);
        limb(c, [[mx, my], [mx, my - 88 * u * fs]], 14 * u * fs, '#e8dcc8');
        shape(c, p.main, c => {
          c.moveTo(mx - 62 * u * fs, my - 72 * u * fs);
          c.quadraticCurveTo(mx, my - 168 * u * fs, mx + 62 * u * fs, my - 72 * u * fs);
          c.closePath();
        }, 2.4 * u);
      }
    } else if (m === 'treasury') {
      for (let i = 0; i < 6; i++) {
        const gx = W * (0.1 + i * 0.16);
        blob(c, gx, h + 22 * u, 68 * u, 40 * u, '#e6b234', 2.4 * u);
        glow(c, gx, h - 10 * u, 70 * u, 'rgba(255,220,85,0.4)');
      }
      drawPrasat(c, W * 0.5, h + 18 * u, u * 0.95, '#e8c058', false, false);
    } else {
      // Tomb / dungeon / mine / catacomb stone arches & torches
      for (let i = 0; i < 4; i++) {
        const ax = W * (0.14 + i * 0.24);
        shape(c, safeShade(p.dark, 0.16), c => c.rect(ax - 18 * u, 0, 36 * u, h + 30 * u), 2.4 * u);
        glow(c, ax, h - 85 * u, 68 * u, 'rgba(255,175,65,0.52)');
        blob(c, ax, h - 85 * u, 10 * u, 14 * u, '#ffb838', 1.6 * u);
      }
      if (m === 'tomb') drawPrasat(c, W * 0.5, h + 24 * u, u * 1.1, '#c8a878', false, true);
    }
    return;
  }

  // ========== SKY, HEAVEN & SPACE REALM ==========
  if (p.realm === 'sky') {
    drawSkyBackdrop(c, S, p, { darkBase: m === 's_star_temple' });
    if (m === 's_space_stn') {
      // High-tech panoramic spaceship/station deck
      c.fillStyle = '#18243a'; c.fillRect(0, h - 220 * u, W, 62 * u);
      c.fillStyle = '#24344e'; c.fillRect(0, h - 20 * u, W, 42 * u);
      for (let i = 0; i < 5; i++) {
        const sx = W * (0.12 + i * 0.19);
        limb(c, [[sx, 0], [sx, h + 20 * u]], 12 * u, '#2a3a54');
      }
      drawGround(c, S, '#42546e', '#243044', 'rgba(110,230,255,0.22)');
      return;
    }
    if (m === 's_rainbow') {
      const rCols = ['#ff5a5a', '#ffaa3a', '#ffe84a', '#52d669', '#3aa8ff', '#9c66ff'];
      rCols.forEach((col, i) => {
        c.strokeStyle = col; c.lineWidth = 18 * u;
        c.beginPath(); c.arc(W * 0.5, h + 140 * u, (380 - i * 18) * u, PI, 0); c.stroke();
      });
    }
    // Fluffy sunlit cloud sea below
    for (let i = 0; i < 9; i++) {
      const cx = (i / 8) * W;
      blob(c, cx, h + 18 * u, 96 * u, 42 * u, m === 's_mars' ? p.main : m === 's_moon' ? '#9aa4b4' : '#fffaf4', 0);
    }
    if (m === 's_heaven' || m === 's_gate' || m === 's_star_temple' || m === 's_meru') {
      drawPrasat(c, W * 0.5, h + 16 * u, u * 1.45, m === 's_star_temple' ? p.light : '#f2c448', false, false);
      drawPrasat(c, W * 0.22, h + 24 * u, u * 0.9, p.accent, false, false);
      drawPrasat(c, W * 0.78, h + 24 * u, u * 0.9, p.accent, false, false);
      glow(c, W * 0.5, h - 180 * u, 190 * u, p.glow);
    } else if (m === 's_cloud_city' || m === 's_floating_island') {
      for (const [fx, fy, fs] of [[0.22, 0.56, 0.9], [0.76, 0.48, 1.15]]) {
        const ix = W * fx, iy = h * fy;
        shape(c, '#6b8e5a', c => { c.moveTo(ix - 80 * u * fs, iy); c.lineTo(ix + 80 * u * fs, iy); c.lineTo(ix, iy + 86 * u * fs); c.closePath(); }, 2.4 * u);
        drawPrasat(c, ix, iy, u * 0.5 * fs, p.light, false, false);
      }
    } else if (m === 's_candy') {
      for (let i = 0; i < 6; i++) {
        const px = W * (0.1 + i * 0.16);
        limb(c, [[px, h + 20 * u], [px, h - 90 * u]], 8 * u, '#fff');
        blob(c, px, h - 110 * u, 36 * u, 36 * u, i % 2 ? '#ff7ab8' : '#7ae8ff', 2.4 * u);
      }
    }
    const gTop = m === 's_moon' ? '#b8bec8' : m === 's_mars' ? '#c8603a' : m === 's_candy' ? '#ffc2e0' : m === 's_alien' ? p.light : '#fff9ea';
    const gBot = m === 's_moon' ? '#7a8290' : m === 's_mars' ? '#7e2e1a' : m === 's_candy' ? '#f086ba' : m === 's_alien' ? p.main : '#e6d8b8';
    drawGround(c, S, gTop, gBot);
    return;
  }

  // ========== CAMBODIA & WORLD LAND REALMS ==========
  drawSkyBackdrop(c, S, p, { darkBase: m === 'w_aurora' || m === 'w_cyber' || m === 'night_street' });

  if (m === 'w_aurora') {
    c.save();
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['rgba(80,255,175,0.28)', 'rgba(90,190,255,0.24)', 'rgba(180,100,255,0.22)'][i];
      c.beginPath(); c.moveTo(0, h * (0.25 + i * 0.12));
      for (let x = 0; x <= W; x += 40) c.lineTo(x, h * (0.22 + i * 0.12) + sin(x * 0.008 + i * 2) * 42 * u);
      c.lineTo(W, h * (0.55 + i * 0.08)); c.lineTo(0, h * (0.55 + i * 0.08)); c.closePath(); c.fill();
    }
    c.restore();
  }

  drawHills(c, S, h + 6 * u, 95 * u, m === 'w_snow' || m === 'w_aurora' ? '#dbeeff' : m === 'w_egypt' || m === 'w_savanna' ? '#dca85e' : '#78ae86', p.seed);

  if (m === 'kh_angkor' || m === 'kh_bayon' || m === 'kh_taprohm' || m === 'kh_cliff_temple') {
    const face = m === 'kh_bayon', moss = m === 'kh_taprohm';
    const col = moss ? '#948d78' : '#b8ad96';
    drawPrasat(c, W * 0.5, h + 20 * u, u * 1.48, col, moss, face);
    drawPrasat(c, W * 0.25, h + 24 * u, u * 1.0, col, moss, face);
    drawPrasat(c, W * 0.75, h + 24 * u, u * 1.0, col, moss, face);
    drawPalm(c, W * 0.09, h + 28 * u, u * 0.9);
    drawPalm(c, W * 0.91, h + 28 * u, u * 0.9);
    drawGround(c, S, '#98b468', '#8a7e64');
  } else if (m === 'kh_palace') {
    // Golden tiered Cambodian Royal Palace roof spires + ornate courtyard wall
    const px = W * 0.5, by = h + 22 * u;
    shape(c, '#fff6e4', c => c.rect(px - 190 * u, by - 58 * u, 380 * u, 58 * u), 2.2 * u);
    shape(c, '#e8a82e', c => c.rect(px - 196 * u, by - 64 * u, 392 * u, 10 * u), 1.8 * u);
    for (const [ox, os] of [[-128, 0.85], [0, 1.45], [128, 0.85]]) {
      const gx = px + ox * u;
      shape(c, '#fffaf0', c => c.rect(gx - 38 * u * os, by - 108 * u * os, 76 * u * os, 50 * u * os), 2 * u);
      shape(c, '#d89b22', c => {
        c.moveTo(gx - 52 * u * os, by - 106 * u * os);
        c.quadraticCurveTo(gx, by - 166 * u * os, gx + 52 * u * os, by - 106 * u * os);
        c.closePath();
      }, 2.2 * u);
      shape(c, '#ffd65a', c => {
        c.moveTo(gx - 9 * u * os, by - 138 * u * os);
        c.lineTo(gx, by - 208 * u * os);
        c.lineTo(gx + 9 * u * os, by - 138 * u * os);
        c.closePath();
      }, 1.8 * u);
    }
    glow(c, px, by - 190 * u, 140 * u, 'rgba(255,220,100,0.34)');
    drawPalm(c, W * 0.08, h + 30 * u, u * 0.9);
    drawPalm(c, W * 0.92, h + 30 * u, u * 0.9);
    drawGround(c, S, '#90be66', '#d8b882', 'rgba(255,244,210,0.32)');
  } else if (m === 'w_taj') {
    // White marble Taj Mahal central onion dome + twin minarets + reflecting pool
    const tx = W * 0.5, by = h + 18 * u;
    for (const mx of [-168, -124, 124, 168]) {
      shape(c, '#f6f2eb', c => c.rect(tx + (mx - 9) * u, by - 168 * u, 18 * u, 168 * u), 1.8 * u);
      blob(c, tx + mx * u, by - 172 * u, 11 * u, 14 * u, '#ece5d8', 1.8 * u);
    }
    shape(c, '#faf6ef', c => c.rect(tx - 96 * u, by - 116 * u, 192 * u, 116 * u), 2.4 * u);
    shape(c, '#3a3430', c => {
      c.moveTo(tx - 28 * u, by); c.lineTo(tx - 28 * u, by - 66 * u);
      c.quadraticCurveTo(tx, by - 96 * u, tx + 28 * u, by - 66 * u);
      c.lineTo(tx + 28 * u, by); c.closePath();
    }, 1.8 * u);
    for (const ax of [-64, 64]) {
      shape(c, '#4c4640', c => c.roundRect(tx + (ax - 12) * u, by - 72 * u, 24 * u, 42 * u, 10 * u), 1.4 * u);
      blob(c, tx + ax * u, by - 126 * u, 20 * u, 18 * u, '#f4eee4', 1.8 * u);
    }
    blob(c, tx, by - 156 * u, 54 * u, 52 * u, '#fffaf2', 2.4 * u);
    limb(c, [[tx, by - 206 * u], [tx, by - 236 * u]], 4 * u, '#e2b850');
    drawGround(c, S, '#7ab068', '#c8b8a4');
    c.fillStyle = grad(c, 0, h + 16 * u, 0, S.H, ['#5ab6dc', '#287ea6']);
    c.fillRect(tx - 46 * u, h + 16 * u, 92 * u, S.H - h);
  } else if (m === 'kh_monument' || m === 'kh_pagoda') {
    drawPrasat(c, W * 0.5, h + 20 * u, u * 1.35, '#c8503a', false, false);
    drawPalm(c, W * 0.14, h + 30 * u, u * 0.95);
    drawPalm(c, W * 0.86, h + 30 * u, u * 0.95);
    drawGround(c, S, '#90be66', '#9a8466');
  } else if (m === 'beach' || m === 'floating_village') {
    c.fillStyle = grad(c, 0, h - 10 * u, 0, g - 20 * u, ['#36b0d8', '#1e7ba6']);
    c.fillRect(0, h - 10 * u, W, g - h + 10 * u);
    drawPalm(c, W * 0.1, h + 44 * u, u * 1.15);
    drawPalm(c, W * 0.9, h + 40 * u, u * 1.05);
    if (m === 'floating_village') {
      for (const fx of [0.3, 0.68]) shape(c, '#c4864a', c => c.rect(W * fx - 44 * u, h - 12 * u, 88 * u, 42 * u), 2 * u);
    }
    drawGround(c, S, '#f4dba0', '#d8b472');
  } else if (m === 'waterfall') {
    c.fillStyle = '#5eb8dc'; c.fillRect(W * 0.42, h - 140 * u, W * 0.16, 175 * u);
    glow(c, W * 0.5, h + 24 * u, 95 * u, 'rgba(180,240,255,0.52)');
    drawGround(c, S, '#5aa86e', '#367e8a');
  } else if (m === 'w_japan_shrine' || m === 'w_fuji') {
    if (m === 'w_fuji') {
      shape(c, '#58688c', c => { c.moveTo(W * 0.18, h + 10 * u); c.lineTo(W * 0.5, h - 220 * u); c.lineTo(W * 0.82, h + 10 * u); c.closePath(); }, 2.4 * u);
      shape(c, '#f8f8ff', c => { c.moveTo(W * 0.4, h - 148 * u); c.lineTo(W * 0.5, h - 220 * u); c.lineTo(W * 0.6, h - 148 * u); c.closePath(); }, 0);
    }
    drawTorii(c, W * 0.5, h + 26 * u, u * 1.15);
    for (const [fx, fc] of [[0.14, '#f8a8c8'], [0.86, '#f8a8c8']]) {
      limb(c, [[W * fx, h + 30 * u], [W * fx, h - 90 * u]], 12 * u, '#6b4a3a');
      blob(c, W * fx, h - 110 * u, 68 * u, 46 * u, fc, 2.2 * u);
    }
    drawGround(c, S, '#88ba6e', '#c8a888');
  } else if (m === 'w_paris') {
    // Eiffel Tower silhouette
    const ex = W * 0.5, eb = h + 20 * u;
    shape(c, '#7a6c5a', c => {
      c.moveTo(ex - 78 * u, eb); c.quadraticCurveTo(ex - 20 * u, eb - 120 * u, ex - 6 * u, eb - 265 * u);
      c.lineTo(ex + 6 * u, eb - 265 * u); c.quadraticCurveTo(ex + 20 * u, eb - 120 * u, ex + 78 * u, eb);
      c.lineTo(ex + 34 * u, eb); c.quadraticCurveTo(ex, eb - 82 * u, ex - 34 * u, eb); c.closePath();
    }, 2.4 * u);
    drawGround(c, S, '#8fc068', '#c8c0b4');
  } else if (m === 'w_egypt') {
    for (const [px, ps] of [[0.26, 0.8], [0.52, 1.35], [0.78, 0.95]]) {
      const bx = W * px, by = h + 24 * u;
      shape(c, '#e2b666', c => { c.moveTo(bx - 92 * u * ps, by); c.lineTo(bx, by - 148 * u * ps); c.lineTo(bx + 92 * u * ps, by); c.closePath(); }, 2.4 * u);
      shape(c, '#c49246', c => { c.moveTo(bx, by - 148 * u * ps); c.lineTo(bx + 92 * u * ps, by); c.lineTo(bx + 18 * u * ps, by); c.closePath(); }, 0);
    }
    drawGround(c, S, '#f0cc7a', '#cf9c4c');
  } else if (m === 'w_london') {
    const bx = W * 0.52, by = h + 20 * u;
    shape(c, '#c8a66e', c => c.rect(bx - 30 * u, by - 220 * u, 60 * u, 220 * u), 2.4 * u);
    shape(c, '#3a4a5c', c => { c.moveTo(bx - 34 * u, by - 220 * u); c.lineTo(bx, by - 278 * u); c.lineTo(bx + 34 * u, by - 220 * u); c.closePath(); }, 2 * u);
    blob(c, bx, by - 178 * u, 20 * u, 20 * u, '#fff6d8', 2 * u);
    drawGround(c, S, '#8a929e', '#525866');
  } else if (m === 'w_japan_city' || m === 'w_nyc' || m === 'w_cyber' || m === 'night_street') {
    drawSkyline(c, S, p, h + 30 * u, m === 'w_cyber' || m === 'w_japan_city' || m === 'night_street');
    drawGround(c, S, '#484c5e', '#2c303e', 'rgba(255,255,255,0.16)');
  } else if (m === 'w_snow') {
    for (const fx of [0.16, 0.84]) {
      shape(c, '#3a785e', c => { c.moveTo(W * fx - 46 * u, h + 26 * u); c.lineTo(W * fx, h - 128 * u); c.lineTo(W * fx + 46 * u, h + 26 * u); c.closePath(); }, 2.2 * u);
    }
    drawGround(c, S, '#f4faff', '#c4dcf0');
  } else if (m === 'w_greece') {
    for (const fx of [0.22, 0.5, 0.78]) {
      shape(c, '#f8fbff', c => c.rect(W * fx - 54 * u, h - 72 * u, 108 * u, 96 * u), 2.2 * u);
      blob(c, W * fx, h - 72 * u, 44 * u, 28 * u, '#2a72d2', 2.2 * u);
    }
    drawGround(c, S, '#eef4fb', '#bfd4e8');
  } else if (m === 'w_castle') {
    const cx = W * 0.5, by = h + 22 * u;
    shape(c, '#a8aab8', c => c.rect(cx - 130 * u, by - 132 * u, 260 * u, 132 * u), 2.6 * u);
    for (const tx of [-126, 0, 126]) {
      shape(c, '#9296a6', c => c.rect(cx + (tx - 26) * u, by - 196 * u, 52 * u, 196 * u), 2.2 * u);
      shape(c, p.main, c => { c.moveTo(cx + (tx - 32) * u, by - 196 * u); c.lineTo(cx + tx * u, by - 256 * u); c.lineTo(cx + (tx + 32) * u, by - 196 * u); c.closePath(); }, 2.2 * u);
    }
    drawGround(c, S, '#78b062', '#8c8878');
  } else if (m === 'w_china_wall') {
    shape(c, '#c4b89c', c => {
      c.moveTo(0, h + 18 * u);
      for (let x = 0; x <= W; x += 48 * u) c.lineTo(x, h - 42 * u + sin(x * 0.01) * 28 * u);
      c.lineTo(W, h + 44 * u); c.lineTo(0, h + 44 * u); c.closePath();
    }, 2.4 * u);
    drawGround(c, S, '#88b464', '#86785e');
  } else if (m === 'w_venice' || m === 'w_korea' || m === 'w_rome' || m === 'w_china_bamboo') {
    drawSkyline(c, S, p, h + 24 * u, false);
    if (m === 'w_venice') { c.fillStyle = '#3896b8'; c.fillRect(0, h + 10 * u, W, 64 * u); }
    drawGround(c, S, m === 'w_china_bamboo' ? '#70aa5a' : '#c8b89c', m === 'w_china_bamboo' ? '#4a7a3e' : '#9c8c72');
  } else {
    // Savanna / jungle / farm_hills / mist_mountain / kh_rail
    drawPalm(c, W * 0.14, h + 30 * u, u * 1.15, p.main);
    drawPalm(c, W * 0.86, h + 30 * u, u * 1.0, p.main);
    drawGround(c, S, m === 'w_savanna' ? '#d8b462' : '#7ab25e', m === 'w_savanna' ? '#b0863a' : '#647c44');
  }
}

function drawPlaceLive(c, S, p) {
  const { W, H, h, u, t } = S;
  const r = rng(p.seed + 99);
  const m = p.motif;
  c.save();
  if (m === 'w_japan_shrine' || m === 'w_fuji' || m === 's_candy') {
    // Drifting sakura petals / confetti
    c.fillStyle = m === 's_candy' ? p.accent : '#ffc2de';
    for (let i = 0; i < 16; i++) {
      const px = ((r() * W + t * 28 * u) % (W + 40)) - 20;
      const py = ((r() * H + t * (22 + (i % 4) * 8) * u) % H);
      c.beginPath(); c.ellipse(px, py, 5 * u, 3 * u, t + i, 0, 7); c.fill();
    }
  } else if (m === 'w_snow' || m === 'ice_cave') {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 24; i++) {
      const px = ((r() * W + sin(t + i) * 18 * u) % W + W) % W;
      const py = ((r() * H + t * (34 + (i % 5) * 9) * u) % H);
      c.beginPath(); c.arc(px, py, (2 + (i % 3)) * u, 0, 7); c.fill();
    }
  } else if (m === 'lava_cave' || m === 'forge_cave' || m === 's_mars') {
    // Rising embers
    for (let i = 0; i < 14; i++) {
      const px = r() * W + sin(t * 2 + i) * 12 * u;
      const py = H - ((r() * H + t * (36 + (i % 4) * 12) * u) % H);
      c.fillStyle = i % 2 ? '#ffe066' : '#ff6830';
      c.beginPath(); c.arc(px, py, (2 + (i % 3)) * u, 0, 7); c.fill();
    }
  } else if (m === 'underwater') {
    // Rising bubbles
    c.strokeStyle = 'rgba(210,250,255,0.72)'; c.lineWidth = 1.6 * u;
    for (let i = 0; i < 14; i++) {
      const px = r() * W + sin(t * 1.4 + i) * 10 * u;
      const py = H - ((r() * H + t * (26 + (i % 3) * 12) * u) % H);
      c.beginPath(); c.arc(px, py, (3 + (i % 4) * 1.5) * u, 0, 7); c.stroke();
    }
  } else if (p.realm === 'sky' || m === 'crystal_cave' || m === 'mushroom_cave') {
    // Floating sparkles / bioluminescent spores
    for (let i = 0; i < 16; i++) {
      const px = r() * W + sin(t * 0.8 + i) * 18 * u;
      const py = r() * H * 0.82 + cos(t * 1.1 + i) * 10 * u;
      c.globalAlpha = 0.25 + 0.65 * abs(sin(t * 2.2 + i * 1.7));
      c.fillStyle = i % 2 ? '#fff9d8' : p.light;
      c.beginPath(); c.arc(px, py, (2.2 + (i % 3)) * u, 0, 7); c.fill();
    }
  }
  c.restore();
}

export function registerWorldPlaces(SETS, INDOOR) {
  for (const p of WORLD_PLACES_LIST) {
    if (p.indoor) INDOOR.add(p.key);
    SETS[p.key] = {
      back(c, S) { drawPlaceBack(c, S, p); },
      live(c, S) { drawPlaceLive(c, S, p); },
    };
  }
}

export function drawWorldPlacePreview(canvas, spec, time = 'day', t = 0) {
  if (!canvas || !spec) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const S = { W, H, h: H * 0.66, g: H * 0.82, u: min(W / 640, H / 400), time: time || spec.timeHint || 'day', seed: spec.seed || 7, t };
  ctx.clearRect(0, 0, W, H);
  drawPlaceBack(ctx, S, spec);
  drawPlaceLive(ctx, S, spec);
}
