// Detailed Interior Locations & Non-Destructive Room Enhancers (matching the studio's 2D vector style).
// Adds: classroom, bedroom, apartment, library, palace_hall, lake
// And enriches existing: home, kitchen, office, cafe, mall, restaurant, hospital, lab, school
// Zero destructive changes to existing places.js code.
import { SETS, INDOOR, sky } from './places.js';
import { blob, shape, limb, INK, shade } from './rig.js';
import { PLACES } from './catalog.js';
const { sin, cos, abs, min, max, PI } = Math;

const SKY = {
  dawn: ['#6f9fcb', '#f3b48c', '#ffe7b8'], day: ['#3f9fdc', '#9bd6ef', '#e4f6ee'],
  dusk: ['#3d3873', '#c65f72', '#ffc07a'], night: ['#0b1534', '#1d3260', '#43618f'],
};
const grad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const far = (S, col) => ({ dawn: shade(col, .22), day: col, dusk: shade(col, -.22), night: shade(col, -.45) }[S.time]);
const at = (c, x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s, s); f(c); c.restore(); };
const box = (c, col, x, y, w, h, r = 3, lw = 2.2) => shape(c, col, c => c.roundRect(x, y, w, h, r), lw);

function roomBase(c, S, wallA, wallB, floorA, floorB, { tile = false, wainscot = null } = {}) {
  const f = S.h + (S.g - S.h) * .35;
  S.f = f;
  c.fillStyle = grad(c, 0, f, [wallA, wallB]); c.fillRect(0, 0, S.W, f);
  // Subtle crown molding
  c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, 0, S.W, 12 * S.u);
  c.strokeStyle = 'rgba(40,25,20,.14)'; c.lineWidth = 2 * S.u; c.beginPath(); c.moveTo(0, 12 * S.u); c.lineTo(S.W, 12 * S.u); c.stroke();
  if (wainscot) {
    const wh = 104 * S.u;
    c.fillStyle = wainscot; c.fillRect(0, f - wh, S.W, wh);
    c.strokeStyle = 'rgba(40,22,12,.2)'; c.lineWidth = 2 * S.u;
    c.beginPath(); c.moveTo(0, f - wh); c.lineTo(S.W, f - wh); c.stroke();
    for (let x = 0; x < S.W; x += 62 * S.u) { c.beginPath(); c.moveTo(x, f - wh); c.lineTo(x, f); c.stroke(); }
  } else {
    c.strokeStyle = 'rgba(50,25,15,.1)'; c.lineWidth = 2 * S.u;
    for (let x = 0; x < S.W; x += 58 * S.u) { c.beginPath(); c.moveTo(x, 12 * S.u); c.lineTo(x, f); c.stroke(); }
  }
  c.fillStyle = grad(c, f, S.H, [floorA, floorB]); c.fillRect(0, f, S.W, S.H - f);
  // Floor planks or tiles in perspective
  c.strokeStyle = tile ? 'rgba(50,55,70,.16)' : 'rgba(55,30,15,.16)';
  c.lineWidth = 1.8 * S.u;
  for (let i = 1; i <= 6; i++) {
    const y = f + (S.H - f) * (i / 6) ** 1.35;
    c.beginPath(); c.moveTo(0, y); c.lineTo(S.W, y); c.stroke();
  }
  if (tile) {
    const cols = 10;
    for (let i = 0; i <= cols; i++) {
      const tx = (i / cols) * S.W, bx = S.W / 2 + (tx - S.W / 2) * 1.48;
      c.beginPath(); c.moveTo(tx, f); c.lineTo(bx, S.H); c.stroke();
    }
  } else {
    for (let x = 0; x < S.W; x += 96 * S.u) {
      c.beginPath(); c.moveTo(x, f); c.lineTo(x + (x - S.W / 2) * .28, S.H); c.stroke();
    }
  }
  // Baseboard + corner AO wall depth + warm-to-cool floor crease shadow
  const sideL = c.createLinearGradient(0, 0, S.W * .16, 0);
  sideL.addColorStop(0, 'rgba(18,10,24,.22)'); sideL.addColorStop(1, 'rgba(18,10,24,0)');
  c.fillStyle = sideL; c.fillRect(0, 0, S.W * .16, f);
  const sideR = c.createLinearGradient(S.W, 0, S.W * .84, 0);
  sideR.addColorStop(0, 'rgba(18,10,24,.22)'); sideR.addColorStop(1, 'rgba(18,10,24,0)');
  c.fillStyle = sideR; c.fillRect(S.W * .84, 0, S.W * .16, f);
  // Top ceiling ambient wash + subtle wood-grain strip variation
  c.fillStyle = grad(c, 12 * S.u, 58 * S.u, ['rgba(24,14,22,.16)', 'rgba(24,14,22,0)']); c.fillRect(0, 12 * S.u, S.W, 46 * S.u);
  if (!tile) {
    c.fillStyle = 'rgba(255,235,200,.065)';
    for (let i = 0; i < 6; i += 2) {
      const y0 = f + (S.H - f) * (i / 6) ** 1.35;
      const y1 = f + (S.H - f) * ((i + 1) / 6) ** 1.35;
      c.fillRect(0, y0, S.W, y1 - y0);
    }
    c.strokeStyle = 'rgba(65,34,14,.09)'; c.lineWidth = 1.2 * S.u;
    for (let i = 0; i < 8; i++) {
      const gy = f + (S.H - f) * (0.1 + (i * 0.11));
      const gx = ((i * 197) % 100) / 100 * S.W * 0.8;
      c.beginPath(); c.ellipse(gx + 50 * S.u, gy, 24 * S.u, 3.2 * S.u, 0, 0, 7); c.stroke();
    }
  }
  c.fillStyle = shade(floorA, -.32); c.fillRect(0, f - 10 * S.u, S.W, 10 * S.u);
  c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(0, f - 10 * S.u, S.W, 2 * S.u);
  c.fillStyle = grad(c, f, f + 28 * S.u, ['rgba(18,10,16,.24)', 'rgba(18,10,16,0)']); c.fillRect(0, f, S.W, 28 * S.u);
  // Subtle warm ceiling light pool centered overhead
  glow(c, S.W * .5, 22 * S.u, min(S.W, S.H) * .42, S.time === 'night' ? 'rgba(255,220,145,.16)' : 'rgba(255,248,220,.14)');
}

function windowDetailed(c, S, x, y, w, h, { curtainCol = null, blinds = false, arched = false, skyline = false } = {}) {
  c.save();
  c.beginPath();
  if (arched) {
    c.moveTo(x, y + h); c.lineTo(x, y + w * .5); c.arc(x + w / 2, y + w * .5, w / 2, PI, 0); c.lineTo(x + w, y + h); c.closePath();
  } else c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = grad(c, y, y + h, SKY[S.time] || SKY.day); c.fillRect(x, y, w, h);
  if (S.time === 'night') {
    c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(x + w * .72, y + h * .28, 12 * S.u, 0, 7); c.fill();
    for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x + ((i * 37) % 100) / 100 * w, y + ((i * 19) % 50) / 100 * h, 2 * S.u, 2 * S.u); }
  } else {
    c.fillStyle = S.time === 'day' ? 'rgba(255,252,220,.85)' : 'rgba(255,222,150,.78)';
    c.beginPath(); c.arc(x + w * (S.time === 'dusk' ? .26 : .76), y + h * (S.time === 'day' ? .24 : .62), 18 * S.u, 0, 7); c.fill();
  }
  if (skyline) {
    for (let i = 0; i < 8; i++) {
      const bx = x + i * (w / 7.2), bw = w / 8, bh = h * (.28 + ((i * 41) % 45) / 100);
      c.fillStyle = far(S, '#6d84a0'); c.fillRect(bx, y + h - bh, bw, bh + 4);
      if (S.time === 'night' || S.time === 'dusk') {
        c.fillStyle = 'rgba(255,232,140,.75)';
        for (let wy = y + h - bh + 8 * S.u; wy < y + h - 8 * S.u; wy += 12 * S.u)
          for (let wx = bx + 4 * S.u; wx < bx + bw - 6 * S.u; wx += 9 * S.u) c.fillRect(wx, wy, 4 * S.u, 6 * S.u);
      }
    }
  } else {
    c.fillStyle = far(S, '#5c9c58');
    c.beginPath(); c.ellipse(x + w * .3, y + h * 1.02, w * .58, h * .34, 0, 0, 7); c.ellipse(x + w * .86, y + h * 1.08, w * .52, h * .38, 0, 0, 7); c.fill();
  }
  if (blinds) {
    c.fillStyle = 'rgba(255,255,255,.32)';
    for (let yy = y + 6 * S.u; yy < y + h * .28; yy += 9 * S.u) c.fillRect(x, yy, w, 4 * S.u);
  }
  // Glass diagonal sheen
  c.fillStyle = 'rgba(255,255,255,.16)';
  c.beginPath(); c.moveTo(x + w * .15, y + h); c.lineTo(x + w * .38, y); c.lineTo(x + w * .5, y); c.lineTo(x + w * .27, y + h); c.closePath(); c.fill();
  c.restore();

  // Outer frame + mullions
  c.strokeStyle = INK; c.lineWidth = 8 * S.u;
  c.beginPath();
  if (arched) {
    c.moveTo(x, y + h); c.lineTo(x, y + w * .5); c.arc(x + w / 2, y + w * .5, w / 2, PI, 0); c.lineTo(x + w, y + h); c.closePath();
  } else c.rect(x, y, w, h);
  c.stroke();
  c.strokeStyle = '#9c6e46'; c.lineWidth = 4.5 * S.u; c.stroke();
  c.beginPath(); c.moveTo(x + w / 2, y + (arched ? 4 * S.u : 0)); c.lineTo(x + w / 2, y + h);
  if (!arched) { c.moveTo(x, y + h * .52); c.lineTo(x + w, y + h * .52); }
  c.stroke();
  if (!arched) { box(c, '#a87d56', x - 8 * S.u, y + h - 2 * S.u, w + 16 * S.u, 9 * S.u, 2, 1.8 * S.u); }
  if (curtainCol) {
    for (const [cx, q] of [[x - 8 * S.u, 1], [x + w + 8 * S.u, -1]]) {
      shape(c, curtainCol, c => {
        c.moveTo(cx, y - 6 * S.u); c.lineTo(cx + q * 30 * S.u, y - 6 * S.u);
        c.quadraticCurveTo(cx + q * 18 * S.u, y + h * .55, cx + q * 28 * S.u, y + h + 18 * S.u);
        c.lineTo(cx - q * 2 * S.u, y + h + 18 * S.u); c.closePath();
      }, 2 * S.u);
    }
    limb(c, [[x - 16 * S.u, y - 7 * S.u], [x + w + 16 * S.u, y - 7 * S.u]], 4.5 * S.u, '#6e4c32');
  }
  (S.windows ||= []).push([x, y, w, h]);
}

function lightShafts(c, S) {
  if (!S.windows?.length || S.weather === 'rain' || S.weather === 'storm') return;
  const col = S.time === 'night' ? 'rgba(170,210,255,.11)' : S.time === 'dawn' ? 'rgba(255,212,150,.18)' : S.time === 'dusk' ? 'rgba(255,176,120,.18)' : 'rgba(255,250,210,.15)';
  c.save();
  for (const [x, y, w, h] of S.windows) {
    c.fillStyle = grad(c, y + h * .5, S.H, [col, 'rgba(255,255,255,0)']);
    c.beginPath();
    c.moveTo(x + 4 * S.u, y + h);
    c.lineTo(x + w - 4 * S.u, y + h);
    c.lineTo(x + w + 128 * S.u, S.H);
    c.lineTo(x - 42 * S.u, S.H);
    c.closePath();
    c.fill();
    // Subtle suspended golden dust motes floating inside sunbeam
    if (S.time !== 'night') {
      c.fillStyle = 'rgba(255,248,210,.45)';
      for (let i = 0; i < 6; i++) {
        const mx = x + w * (0.15 + (i * 0.14)) + sin((S.t || 0) * 0.9 + i * 2) * 14 * S.u;
        const my = y + h + ((i * 53 + (S.t || 0) * 10) % max(40, S.H - (y + h)));
        c.beginPath(); c.arc(mx, my, (1.4 + (i % 2) * 0.8) * S.u, 0, 7); c.fill();
      }
    }
  }
  c.restore();
}

function wallClock(c, x, y, r, t = 0) {
  at(c, x, y, 1, c => {
    blob(c, 0, 0, r, r, '#4c382a', 2.4);
    blob(c, 0, 0, r * .82, r * .82, '#fffaf0', 1.4);
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6;
      c.fillStyle = INK; c.beginPath(); c.arc(cos(a) * r * .66, sin(a) * r * .66, i % 3 === 0 ? 1.8 : 1.1, 0, 7); c.fill();
    }
    const ma = (t * .08) - PI / 2, ha = 1.1;
    limb(c, [[0, 0], [cos(ha) * r * .42, sin(ha) * r * .42]], 2.4, INK);
    limb(c, [[0, 0], [cos(ma) * r * .6, sin(ma) * r * .6]], 1.8, '#c8343a');
    blob(c, 0, 0, 2.2, 2.2, INK, 0);
  });
}

function ceilingFan(c, x, y, u, t) {
  at(c, x, y, u, c => {
    limb(c, [[0, 0], [0, 34]], 5, '#59616b');
    const spin = cos(t * 9);
    for (const q of [-1, 1]) {
      shape(c, '#d8e0e6', c => c.ellipse(q * (30 + abs(spin) * 16), 36, 22 + abs(spin) * 14, 5, 0, 0, 7), 1.8);
    }
    blob(c, 0, 37, 14, 7, '#7c8894', 2);
  });
}

function pottedPlant(c, x, y, s = 1) {
  at(c, x, y, s, c => {
    shape(c, '#b96444', c => { c.moveTo(-18, -32); c.lineTo(18, -32); c.lineTo(13, 0); c.lineTo(-13, 0); c.closePath(); });
    box(c, '#a05036', -21, -38, 42, 8, 2);
    for (const [a, h] of [[-.5, 42], [-.18, 52], [.18, 48], [.5, 38]]) {
      c.save(); c.translate(0, -36); c.rotate(a);
      shape(c, a > 0 ? '#4d9848' : '#5cae54', c => { c.moveTo(0, 0); c.quadraticCurveTo(-13, -h * .5, 0, -h); c.quadraticCurveTo(13, -h * .5, 0, 0); c.closePath(); }, 1.8);
      c.restore();
    }
  });
}

import { drawFlag, getActiveFlagCode } from './flags-world.js';

function flagMini(c, x, y, s) {
  at(c, x, y, s, c => {
    drawFlag(c, getActiveFlagCode(), -36, -24, 72, 48, { wave: 0, borderWidth: 2 });
  });
}

function hangingLamp(c, x, y, u, col = '#d98a3b', lit = false) {
  at(c, x, y, u, c => {
    limb(c, [[0, 0], [0, 62]], 3, '#3b332d');
    if (lit) glow(c, 0, 74, 88, 'rgba(255,222,140,.46)');
    shape(c, col, c => { c.moveTo(-24, 74); c.quadraticCurveTo(0, 48, 24, 74); c.closePath(); });
    blob(c, 0, 75, 7, 5, lit ? '#fff5b8' : '#e8e2cc', 1.4);
  });
}

// ---------- 6 Brand-New Detailed Locations ----------
const NEW_PLACES = {
  classroom: 'ក្នុងថ្នាក់រៀន',
  bedroom: 'បន្ទប់គេង',
  apartment: 'ក្នុងអគារ/ខុនដូ',
  library: 'បណ្ណាល័យ',
  palace_hall: 'ក្នុងរាជវាំង',
  lake: 'បឹង',
};

const NEW_INDOOR = ['classroom', 'bedroom', 'apartment', 'library', 'palace_hall'];

const NEW_SETS = {
  classroom: {
    back(c, S) {
      roomBase(c, S, '#f4ebd6', '#e4d5b4', '#d8cfbe', '#bfb49f', { tile: true, wainscot: '#b5946e' });
      // Windows on left & right walls showing real sky/time-of-day
      windowDetailed(c, S, S.W * .04, S.f - 295 * S.u, 150 * S.u, 148 * S.u, { blinds: true });
      windowDetailed(c, S, S.W * .84, S.f - 295 * S.u, 150 * S.u, 148 * S.u, { blinds: true });
      // Center green Khmer blackboard
      at(c, S.W * .5, S.f - 180 * S.u, S.u, c => {
        box(c, '#7c4f35', -226, -110, 452, 168, 6, 3);
        box(c, '#2d5c46', -212, -96, 424, 140, 3, 2);
        c.fillStyle = '#f8f6ea'; c.font = '700 28px "Kantumruy Pro", sans-serif'; c.textAlign = 'center';
        c.fillText('ក  ខ  គ  ឃ  ង', 0, -40);
        c.font = '700 22px "Kantumruy Pro", sans-serif';
        c.fillText('១ + ២ = ៣    ·    ២ × ៣ = ៦', 0, 8);
        // Chalk tray
        box(c, '#9a6842', -218, 46, 436, 12, 3, 2);
        box(c, '#e8e4da', -130, 36, 28, 10, 2, 1.4);
        box(c, '#fff', -88, 40, 18, 6, 1, 1);
      });
      // Flag, wall clock, educational poster
      flagMini(c, S.W * .25, S.f - 256 * S.u, S.u * 1.1);
      wallClock(c, S.W * .75, S.f - 252 * S.u, 22 * S.u, 0);
      // Teacher desk / corner bookshelf in background
      at(c, S.W * .19, S.f + 4 * S.u, S.u * .95, c => {
        box(c, '#8c5a38', -48, -118, 96, 118, 4);
        for (let r = 0; r < 2; r++) {
          const yy = -18 - r * 44;
          box(c, '#6b4228', -40, yy - 32, 80, 32, 2, 1.6);
          for (let i = 0; i < 6; i++) box(c, ['#c83e38', '#3878b8', '#e2a434', '#4fa05a'][(i + r) % 4], -36 + i * 12, yy - 28, 10, 26, 1, 1.2);
        }
      });
      pottedPlant(c, S.W * .82, S.f + 4 * S.u, S.u * 1.05);
      // Subtle background row of student desks for rich depth
      for (const rx of [.31, .5, .69]) {
        at(c, S.W * rx, S.f + 34 * S.u, S.u * .72, c => {
          for (const lx of [-34, 34]) limb(c, [[lx, 0], [lx, -42]], 4.5, '#5b4634');
          box(c, '#c48f56', -42, -48, 84, 10, 2, 1.8);
          box(c, '#8c5a38', -38, -38, 76, 16, 2, 1.4);
        });
      }
      lightShafts(c, S);
    },
    live(c, S) {
      ceilingFan(c, S.W * .32, 0, S.u, S.t);
      ceilingFan(c, S.W * .68, 0, S.u, S.t + 1.2);
    },
  },
  bedroom: {
    back(c, S) {
      roomBase(c, S, '#efe4f2', '#ddd0e8', '#a8784e', '#845a36');
      windowDetailed(c, S, S.W * .68, S.f - 280 * S.u, 175 * S.u, 148 * S.u, { curtainCol: '#d988a8' });
      // Cozy wall art & clock
      at(c, S.W * .36, S.f - 205 * S.u, S.u, c => {
        box(c, '#7c5a3c', -52, -38, 104, 76, 4);
        box(c, '#bfe0ee', -44, -30, 88, 60, 2, 1.4);
        blob(c, 0, 12, 34, 16, '#6cb064', 0);
        blob(c, 22, -12, 9, 9, '#ffd65c', 0);
      });
      wallClock(c, S.W * .54, S.f - 220 * S.u, 19 * S.u, 0);
      // Wardrobe on left
      at(c, S.W * .14, S.f + 4 * S.u, S.u * 1.02, c => {
        box(c, '#8a5a38', -50, -172, 100, 172, 5);
        box(c, '#a8724a', -42, -158, 39, 134, 3, 1.8);
        box(c, '#a8724a', 3, -158, 39, 134, 3, 1.8);
        blob(c, -9, -90, 3, 3, '#f3c94b', 1.2);
        blob(c, 9, -90, 3, 3, '#f3c94b', 1.2);
      });
      // Bedside nightstand & cozy lamp
      at(c, S.W * .49, S.f + 4 * S.u, S.u, c => {
        box(c, '#9a6842', -26, -54, 52, 54, 4);
        box(c, '#b9865a', -20, -44, 40, 18, 2, 1.5);
        limb(c, [[0, -54], [0, -76]], 4, '#594a3c');
        if (S.time === 'night' || S.time === 'dusk') glow(c, 0, -86, 86, 'rgba(255,220,130,.52)');
        shape(c, '#f8e6b8', c => { c.moveTo(-18, -74); c.lineTo(-11, -96); c.lineTo(11, -96); c.lineTo(18, -74); c.closePath(); }, 1.8);
      });
      // Woven oval bedroom rug
      c.fillStyle = '#e89ab4'; c.beginPath(); c.ellipse(S.W * .5, S.g + 12 * S.u, min(S.W * .36, 360 * S.u), 40 * S.u, 0, 0, 7); c.fill();
      c.strokeStyle = '#fff5f8'; c.lineWidth = 3 * S.u; c.beginPath(); c.ellipse(S.W * .5, S.g + 12 * S.u, min(S.W * .33, 330 * S.u), 32 * S.u, 0, 0, 7); c.stroke();
      pottedPlant(c, S.W * .88, S.f + 4 * S.u, S.u * 1.05);
      lightShafts(c, S);
    },
    live(c, S) {
      ceilingFan(c, S.W * .5, 0, S.u * .95, S.t);
    },
  },
  apartment: {
    back(c, S) {
      roomBase(c, S, '#e4e9ef', '#cfd7e2', '#9e7a56', '#7a5c3e');
      // Panoramic high-rise city skyline window
      windowDetailed(c, S, S.W * .24, S.f - 315 * S.u, S.W * .52, 232 * S.u, { curtainCol: '#546880', skyline: true });
      // Modern TV console on left, floating shelf on right
      at(c, S.W * .12, S.f + 4 * S.u, S.u * .92, c => {
        box(c, '#3a4250', -54, -46, 108, 46, 4);
        box(c, '#202630', -44, -124, 88, 56, 4);
        box(c, '#78b8d8', -38, -118, 76, 44, 2, 1.4);
      });
      at(c, S.W * .88, S.f - 140 * S.u, S.u, c => {
        box(c, '#6e523a', -58, -6, 116, 12, 3);
        box(c, '#c8483a', -40, -34, 16, 28, 2, 1.4);
        box(c, '#3878b8', -20, -30, 14, 24, 2, 1.4);
        pottedPlant(c, 28, -6, .62);
      });
      pottedPlant(c, S.W * .88, S.f + 6 * S.u, S.u * 1.15);
      // Recessed warm ceiling spots
      for (const lx of [.2, .5, .8]) {
        c.fillStyle = '#fff9e0'; c.beginPath(); c.ellipse(S.W * lx, 18 * S.u, 18 * S.u, 5 * S.u, 0, 0, 7); c.fill();
      }
      lightShafts(c, S);
    },
    live(c, S) {
      if (S.time === 'night' || S.time === 'dusk') {
        for (const lx of [.2, .5, .8]) glow(c, S.W * lx, 34 * S.u, 110 * S.u, 'rgba(255,232,165,.28)');
      }
    },
  },
  library: {
    back(c, S) {
      roomBase(c, S, '#ebd9be', '#d6bc98', '#8f603c', '#6e472a');
      windowDetailed(c, S, S.W * .43, S.f - 296 * S.u, 170 * S.u, 168 * S.u, { arched: true, curtainCol: '#3f7858' });
      // Tall bookshelves left and right packed with books
      const bookCols = ['#c8483a', '#2f6da3', '#3f9a5a', '#e2a032', '#7d4f9c', '#d87a38'];
      for (const bx of [.14, .29, .71, .86]) {
        at(c, S.W * bx, S.f + 4 * S.u, S.u * .94, c => {
          box(c, '#6b4228', -62, -262, 124, 262, 5, 2.6);
          for (let r = 0; r < 5; r++) {
            const yy = -14 - r * 49;
            box(c, '#4c2c18', -54, yy - 38, 108, 38, 2, 1.4);
            for (let i = 0; i < 8; i++) {
              const bh = 22 + ((i * 7 + r * 5) % 12);
              box(c, bookCols[(i + r * 2) % bookCols.length], -50 + i * 12.5, yy - bh, 11, bh, 1, 1.2);
            }
          }
        });
      }
      pottedPlant(c, S.W * .5, S.f + 4 * S.u, S.u * .85);
      lightShafts(c, S);
    },
    live(c, S) {
      const lit = S.time === 'night' || S.time === 'dusk';
      hangingLamp(c, S.W * .26, 0, S.u * .95, '#2f7a4e', lit);
      hangingLamp(c, S.W * .74, 0, S.u * .95, '#2f7a4e', lit);
    },
  },
  palace_hall: {
    back(c, S) {
      roomBase(c, S, '#8c222a', '#641820', '#efe4c8', '#d4c29a', { tile: true });
      // Arched golden windows
      windowDetailed(c, S, S.W * .16, S.f - 300 * S.u, 118 * S.u, 175 * S.u, { arched: true });
      windowDetailed(c, S, S.W * .74, S.f - 300 * S.u, 118 * S.u, 175 * S.u, { arched: true });
      // Grand crimson & gold fluted pillars
      for (const px of [.08, .3, .7, .92]) {
        at(c, S.W * px, S.f + 4 * S.u, S.u, c => {
          box(c, '#d49a28', -24, -34, 48, 34, 3);
          box(c, '#b82a34', -18, -320, 36, 286, 2);
          box(c, '#f3c94b', -12, -320, 24, 286, 1, 1.4);
          shape(c, '#f3c94b', c => { c.moveTo(-28, -318); c.quadraticCurveTo(0, -352, 28, -318); c.closePath(); });
        });
      }
      // Golden throne dais at center
      at(c, S.W * .5, S.f + 22 * S.u, S.u, c => {
        box(c, '#c9942a', -118, -18, 236, 18, 3);
        box(c, '#8c222a', -100, -34, 200, 18, 3);
        box(c, '#f3c342', -44, -154, 88, 120, 14, 2.8);
        shape(c, '#b82834', c => c.roundRect(-34, -138, 68, 86, 8), 2);
        shape(c, '#f3c342', c => { c.moveTo(-24, -154); c.lineTo(0, -194); c.lineTo(24, -154); c.closePath(); });
      });
      // Red velvet royal carpet runner
      c.fillStyle = '#a8222e';
      c.beginPath(); c.moveTo(S.W * .42, S.f + 22 * S.u); c.lineTo(S.W * .58, S.f + 22 * S.u); c.lineTo(S.W * .66, S.H); c.lineTo(S.W * .34, S.H); c.closePath(); c.fill();
      c.strokeStyle = '#f3c94b'; c.lineWidth = 4 * S.u;
      c.beginPath(); c.moveTo(S.W * .43, S.f + 22 * S.u); c.lineTo(S.W * .358, S.H); c.moveTo(S.W * .57, S.f + 22 * S.u); c.lineTo(S.W * .642, S.H); c.stroke();
      lightShafts(c, S);
    },
    live(c, S) {
      for (const lx of [.36, .64]) {
        const x = S.W * lx, y = 78 * S.u;
        glow(c, x, y + 18 * S.u, 96 * S.u, `rgba(255,225,130,${.38 + .08 * sin(S.t * 3 + lx * 5)})`);
        limb(c, [[x, 0], [x, y]], 3.5 * S.u, '#d49a28');
        blob(c, x, y + 10 * S.u, 22 * S.u, 8 * S.u, '#f3c94b', 1.8 * S.u);
        for (const q of [-14, 0, 14]) blob(c, x + q * S.u, y + 4 * S.u, 4 * S.u, 6 * S.u, '#fff2b0', 0);
      }
    },
  },
  lake: {
    loop: 1,
    far(c, S) {
      c.fillStyle = far(S, '#72a88c');
      c.beginPath(); c.moveTo(0, S.H);
      for (let x = 0; x <= S.W; x += 12) { const k = x / S.W * 5 + 1.8; c.lineTo(x, S.h - (sin(k) * .5 + sin(k * 2.1) * .25 + .6) * 105 * S.u); }
      c.lineTo(S.W, S.H); c.fill();
    },
    back(c, S) {
      sky(c, S);
      // Tree line on the far shore
      c.fillStyle = far(S, '#4f8f5a'); c.fillRect(0, S.h - 14 * S.u, S.W, 20 * S.u);
      // Wide reflective lake water filling lower frame (so boats truly drive across open water!)
      c.fillStyle = grad(c, S.h, S.H, [far(S, '#5ec2d8'), far(S, '#247496')]);
      c.fillRect(0, S.h, S.W, S.H - S.h);
      // Wooden boat pier on the far left edge
      at(c, 0, S.h + 100 * S.u, S.u, c => {
        for (const px of [24, 96, 168]) limb(c, [[px, 0], [px, 76]], 10, '#6b4630');
        box(c, '#a8764a', -8, -14, 196, 18, 3);
      });
    },
    live(c, S) {
      // Shimmering water wave lines & drifting lotus pads
      c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 2.4 * S.u; c.lineCap = 'round';
      for (let i = 0; i < 28; i++) {
        const y = S.h + 18 * S.u + ((i * 53) % 100) / 100 * (S.H - S.h - 24 * S.u);
        const x = ((i * 197 * S.u + S.t * (16 + (i % 4) * 8) * S.u) % (S.W + 100)) - 50;
        const w = (22 + (i % 3) * 18) * S.u;
        c.globalAlpha = .25 + .45 * abs(sin(S.t * 1.5 + i));
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 4 * S.u, x + w, y); c.stroke();
      }
      c.globalAlpha = 1;
      for (const [lx, ly] of [[.22, .62], [.76, .66], [.54, .56]]) {
        at(c, S.W * lx, S.h + (S.H - S.h) * ly + sin(S.t * 1.3 + lx * 10) * 2.5, S.u * .85, c => {
          blob(c, 0, 0, 26, 7.5, '#4c9c58', 1.8);
          blob(c, -4, -9, 6, 11, '#f49ebc', 1.5, -.4);
          blob(c, 4, -9, 6, 11, '#f49ebc', 1.5, .4);
          blob(c, 0, -11, 6, 12, '#fbd0df', 1.5);
        });
      }
    },
  },
};

// ---------- Non-Destructive Detail Decorators for Existing Sets ----------
let installed = false;
function wrapSet(name, extraBack, extraLive) {
  const s = SETS[name];
  if (!s || s._plusDecorated) return;
  const origBack = s.back, origLive = s.live;
  s.back = (c, S) => { origBack?.(c, S); extraBack?.(c, S); };
  if (extraLive || origLive) s.live = (c, S) => { origLive?.(c, S); extraLive?.(c, S); };
  s._plusDecorated = true;
}

export function installInteriorsPlus() {
  if (installed) return;
  installed = true;

  for (const [k, km] of Object.entries(NEW_PLACES)) {
    if (!PLACES[k]) PLACES[k] = km;
    if (!SETS[k]) SETS[k] = NEW_SETS[k];
  }
  for (const k of NEW_INDOOR) INDOOR.add(k);

  // Enrich existing indoor/building scenes non-destructively
  wrapSet('home', (c, S) => {
    wallClock(c, S.W * .86, S.f - 230 * S.u, 19 * S.u, 0);
    pottedPlant(c, S.W * .91, S.f + 4 * S.u, S.u);
    lightShafts(c, S);
  }, (c, S) => {
    hangingLamp(c, S.W * .5, 0, S.u, '#e2a448', S.time === 'night' || S.time === 'dusk');
  });

  wrapSet('kitchen', (c, S) => {
    wallClock(c, S.W * .42, S.f - 245 * S.u, 18 * S.u, 0);
    pottedPlant(c, S.W * .08, S.f + 4 * S.u, S.u * .85);
    lightShafts(c, S);
  }, (c, S) => {
    hangingLamp(c, S.W * .66, 0, S.u * .95, '#d87a4a', S.time === 'night' || S.time === 'dusk');
  });

  wrapSet('office', (c, S) => {
    wallClock(c, S.W * .82, S.f - 248 * S.u, 19 * S.u, 0);
    // Crisp filing cabinet
    at(c, S.W * .08, S.f + 4 * S.u, S.u * .9, c => {
      box(c, '#6c7a89', -32, -118, 64, 118, 4);
      for (const yy of [-108, -72, -36]) { box(c, '#8391a0', -26, yy, 52, 30, 2, 1.5); box(c, '#dfe6ec', -8, yy + 10, 16, 4, 1, 1); }
    });
    lightShafts(c, S);
  }, (c, S) => {
    // Sleek overhead office LED strip lighting
    for (const lx of [.25, .75]) {
      const lit = S.time === 'night' || S.time === 'dusk';
      if (lit) glow(c, S.W * lx, 34 * S.u, 115 * S.u, 'rgba(225,244,255,.26)');
      box(c, '#f4f8fc', S.W * lx - 60 * S.u, 10 * S.u, 120 * S.u, 8 * S.u, 3, 1.4 * S.u);
    }
  });

  wrapSet('hospital', (c, S) => {
    wallClock(c, S.W * .26, S.f - 252 * S.u, 19 * S.u, 0);
    // Privacy curtain rail
    limb(c, [[S.W * .06, S.f - 220 * S.u], [S.W * .38, S.f - 220 * S.u]], 3 * S.u, '#7f8c98');
    // Heart monitor stand
    at(c, S.W * .37, S.f + 6 * S.u, S.u, c => {
      limb(c, [[0, 0], [0, -84]], 5, '#7f8c98');
      box(c, '#2d3540', -28, -124, 56, 42, 5);
      box(c, '#102420', -22, -118, 44, 30, 2, 1.4);
    });
    lightShafts(c, S);
  }, (c, S) => {
    // Live animated ECG pulse line on hospital monitor
    const mx = S.W * .37, my = S.f + 6 * S.u - 103 * S.u;
    c.save(); c.strokeStyle = '#3eff9e'; c.lineWidth = 2 * S.u; c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const k = i / 20, px = mx - 19 * S.u + k * 38 * S.u;
      const ph = ((k * 2.2 - S.t * 1.1) % 1 + 1) % 1;
      const dy = ph > .42 && ph < .48 ? -10 : ph >= .48 && ph < .53 ? 7 : ph >= .53 && ph < .57 ? -3 : 0;
      i ? c.lineTo(px, my + dy * S.u) : c.moveTo(px, my + dy * S.u);
    }
    c.stroke(); c.restore();
  });

  wrapSet('cafe', (c, S) => {
    pottedPlant(c, S.W * .91, S.f + 6 * S.u, S.u * 1.05);
    lightShafts(c, S);
  }, (c, S) => {
    // Warm cozy string bulbs
    c.strokeStyle = 'rgba(60,40,25,.5)'; c.lineWidth = 1.6 * S.u;
    c.beginPath(); c.moveTo(0, 26 * S.u); c.quadraticCurveTo(S.W * .5, 62 * S.u, S.W, 26 * S.u); c.stroke();
    for (let i = 1; i < 10; i++) {
      const q = i / 10, x = q * S.W, y = 26 * S.u + 36 * S.u * 4 * q * (1 - q);
      glow(c, x, y + 6 * S.u, 28 * S.u, `rgba(255,218,125,${.35 + .08 * sin(S.t * 2 + i)})`);
      blob(c, x, y + 5 * S.u, 4 * S.u, 5.5 * S.u, '#fff0b2', 1 * S.u);
    }
  });

  wrapSet('mall', (c, S) => {
    for (const px of [.06, .94]) pottedPlant(c, S.W * px, S.f + 6 * S.u, S.u * 1.15);
  });

  wrapSet('restaurant', (c, S) => {
    pottedPlant(c, S.W * .07, S.f + 6 * S.u, S.u * 1.0);
    lightShafts(c, S);
  });

  wrapSet('school', null, (c, S) => {
    // Official-proportion waving schoolyard flag (exact 3-tower Angkor Wat for KH, or selected world flag!)
    const fx = S.W * .16, fy = S.h + 62 * S.u;
    at(c, fx, fy, S.u, c => {
      limb(c, [[0, 0], [0, -176]], 4.5, '#cbd5de');
      blob(c, 0, -179, 4.2, 4.2, '#f3c94b', 1.4);
      drawFlag(c, getActiveFlagCode(), 2, -174, 72, 48, { t: S.t, wave: 2.0, borderWidth: 1.8 });
    });
  });
}

// ---------- Enhanced Shot / Time / Indoor-Outdoor Place Detection ----------
export const PLUS_PLACE_RULES = [
  [/ក្នុងថ្នាក់រៀន|ថ្នាក់រៀន|ក្នុងសាលា|បន្ទប់រៀន|\bclassroom\b|inside (?:the )?school/i, 'classroom'],
  [/បន្ទប់គេង|ក្នុងបន្ទប់គេង|\bbedroom\b/i, 'bedroom'],
  [/ខុនដូ|អាផាតមិន|ក្នុងអគារ|ជាន់លើ|បន្ទប់ទទួលភ្ញៀវ|\bapartment\b|\bcondo\b|inside (?:the )?building/i, 'apartment'],
  [/បណ្ណាល័យ|បន្ទប់អាន|\blibrary\b/i, 'library'],
  [/ក្នុងរាជវាំង|សាលបល្ល័ង្ក|បល្ល័ង្ក|ព្រះបរមរាជវាំង.*ក្នុង|throne room|inside (?:the )?palace/i, 'palace_hall'],
  [/បឹង|លើទឹក|ផ្ទៃទឹក|កណ្ដាលបឹង|កណ្តាលបឹង|\blake\b|\blagoon\b/i, 'lake'],
];

export function refinePlaceDetection(text, fallback = null) {
  if (!text) return fallback;
  for (const [re, place] of PLUS_PLACE_RULES) {
    if (re.test(text)) return place;
  }
  return fallback;
}
