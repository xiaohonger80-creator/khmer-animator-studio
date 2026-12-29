// 7 Iconic Epic World & Real Cambodia Places (`epic-places-pack.js`):
//   1. egypt_pyramid  — ពីរ៉ាមីតអេហ្ស៊ីប (Giza Pyramids + Sphinx + Desert Dunes)
//   2. volcano        — ភ្នំភ្លើងនាគ (Erupting Magma Volcano + Lava Rivers + Embers)
//   3. kaiju_city     — ទីក្រុងបាក់បែក (Ruined Kaiju City + Smoke + Searchlights)
//   4. koh_pich       — កោះពេជ្រយប់ (Phnom Penh Diamond Island + Ferris Wheel + Bridge)
//   5. bousra         — ជ្រោះប៊ូស្រា (Mondulkiri Double-Tier Waterfall + Mist)
//   6. sihanoukville  — ឆ្នេរសីហនុ (Turquoise Beach + Palms + Sunset Pier)
//   7. khmer_wedding  — រោងការខ្មែរ (Traditional Gold/Crimson Wedding Pavilion)
// Strict 60fps hygiene: ZERO shadowBlur, zero circular imports (local PRNG).
import { blob, shape, INK } from './rig.js';
const { sin, cos, abs, max, PI } = Math;
const TAU = PI * 2;

const rng = seed => {
  let s = (seed | 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) | 0; return (s >>> 0) / 4294967296; };
};
const gradV = (c, y0, y1, stops) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / max(1, stops.length - 1), s));
  return g;
};
const radGlow = (c, x, y, r, col) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
};

export const EPIC_PLACE_DICT = {
  egypt_pyramid: 'ពីរ៉ាមីតអេហ្ស៊ីប',
  volcano: 'ភ្នំភ្លើងនាគ',
  kaiju_city: 'ទីក្រុងបាក់បែក',
  koh_pich: 'កោះពេជ្រយប់',
  bousra: 'ជ្រោះប៊ូស្រា',
  sihanoukville: 'ឆ្នេរសីហនុ',
  khmer_wedding: 'រោងការខ្មែរ',
};

function drawPyramid(c, cx, by, w, h, lit, dark, stroke) {
  shape(c, lit, cc => { cc.moveTo(cx, by - h); cc.lineTo(cx - w * 0.56, by); cc.lineTo(cx + w * 0.08, by); cc.closePath(); }, stroke);
  shape(c, dark, cc => { cc.moveTo(cx, by - h); cc.lineTo(cx + w * 0.08, by); cc.lineTo(cx + w * 0.54, by); cc.closePath(); }, stroke);
  // Subtle masonry horizontal lines
  c.strokeStyle = 'rgba(72,44,18,0.18)'; c.lineWidth = 1.4;
  for (let i = 1; i <= 5; i++) {
    const f = i / 6, y = by - h * (1 - f);
    c.beginPath(); c.moveTo(cx - w * 0.52 * f, y); c.lineTo(cx + w * 0.5 * f, y); c.stroke();
  }
}

export function installEpicPlacesPack({ SETS, PLACE }) {
  // 1. Egypt Pyramids
  if (!SETS.egypt_pyramid) {
    SETS.egypt_pyramid = {
      back(c, S) {
        const nt = S.time === 'night', dk = S.time === 'dusk';
        c.fillStyle = gradV(c, 0, S.h + 18 * S.u, nt ? ['#0f172a', '#1e293b', '#334155'] : dk ? ['#4a2040', '#c2603d', '#f5b963'] : ['#2d8cf0', '#7ec4f8', '#fdefb2']);
        c.fillRect(0, 0, S.W, S.H);
        const sx = S.W * 0.78, sy = S.h * 0.34, sr = 46 * S.u;
        radGlow(c, sx, sy, sr * 3.2, nt ? 'rgba(226,232,240,0.28)' : 'rgba(255,212,110,0.42)');
        blob(c, sx, sy, sr, sr, nt ? '#f8fafc' : '#fef08a', 0);
        // 3 Giza Pyramids
        drawPyramid(c, S.W * 0.24, S.h + 14 * S.u, 220 * S.u, 155 * S.u, nt ? '#78674c' : '#e0b366', nt ? '#4a3d2a' : '#a87d3c', 1.8 * S.u);
        drawPyramid(c, S.W * 0.52, S.h + 18 * S.u, 330 * S.u, 228 * S.u, nt ? '#8c7656' : '#ecc172', nt ? '#50422e' : '#b8863c', 2.0 * S.u);
        drawPyramid(c, S.W * 0.78, S.h + 10 * S.u, 155 * S.u, 108 * S.u, nt ? '#726146' : '#dab062', nt ? '#443724' : '#9c7336', 1.6 * S.u);
        // Rolling golden sand dunes
        c.fillStyle = nt ? '#5b4c36' : '#d6a456';
        c.beginPath(); c.moveTo(0, S.H);
        for (let x = 0; x <= S.W; x += 24) c.lineTo(x, S.h + sin(x / S.W * 5.2 + 0.5) * 18 * S.u + 14 * S.u);
        c.lineTo(S.W, S.H); c.fill();
        c.fillStyle = gradV(c, S.h + 18 * S.u, S.H, nt ? ['#4a3c28', '#2d2418'] : ['#f0c97e', '#cc984a']);
        c.fillRect(0, S.h + 22 * S.u, S.W, S.H);
        // Sphinx silhouette on far left ridge
        c.save(); c.translate(S.W * 0.14, S.h + 24 * S.u); c.scale(S.u * 0.72, S.u * 0.72);
        const sc = nt ? '#3a3022' : '#9e7438';
        shape(c, sc, cc => { cc.rect(-55, -26, 98, 26); cc.rect(24, -48, 36, 48); cc.ellipse(38, -62, 22, 20, 0, 0, TAU); }, 1.6);
        shape(c, sc, cc => { cc.moveTo(16, -66); cc.lineTo(60, -66); cc.lineTo(66, -34); cc.lineTo(10, -34); cc.closePath(); }, 1.4);
        c.restore();
      },
      live(c, S) {
        // Drifting warm golden desert wind haze
        for (let i = 0; i < 3; i++) {
          const k = (S.t * 0.08 + i * 0.34) % 1;
          const x = k * S.W * 1.4 - S.W * 0.2, y = S.h + (28 + i * 28) * S.u;
          const rx = 220 * S.u, ry = 22 * S.u;
          c.save(); c.translate(x, y); c.scale(1, ry / rx);
          const g = c.createRadialGradient(0, 0, 10, 0, 0, rx);
          g.addColorStop(0, S.time === 'night' ? 'rgba(200,190,150,0.08)' : 'rgba(255,228,158,0.22)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill();
          c.restore();
        }
      },
    };
  }

  // 2. Dragon Volcano
  if (!SETS.volcano) {
    SETS.volcano = {
      back(c, S) {
        c.fillStyle = gradV(c, 0, S.h + 20 * S.u, ['#1a0b12', '#4c141c', '#b4341e']);
        c.fillRect(0, 0, S.W, S.H);
        radGlow(c, S.W * 0.5, S.h - 140 * S.u, 220 * S.u, 'rgba(255,112,24,0.44)');
        // Glowing magma crater rim nestled inside jagged obsidian peak + branching lava rivers
        shape(c, '#291a1d', cc => {
          cc.moveTo(S.W * 0.06, S.h + 24 * S.u); cc.lineTo(S.W * 0.40, S.h - 148 * S.u);
          cc.lineTo(S.W * 0.44, S.h - 134 * S.u); cc.lineTo(S.W * 0.56, S.h - 134 * S.u);
          cc.lineTo(S.W * 0.60, S.h - 148 * S.u); cc.lineTo(S.W * 0.94, S.h + 24 * S.u); cc.closePath();
        }, 2.4 * S.u);
        shape(c, '#ff6b1a', cc => {
          cc.ellipse(S.W * 0.5, S.h - 138 * S.u, S.W * 0.068, 7.5 * S.u, 0, 0, TAU);
        }, 0);
        shape(c, '#fef08a', cc => {
          cc.ellipse(S.W * 0.5, S.h - 138 * S.u, S.W * 0.036, 4 * S.u, 0, 0, TAU);
        }, 0);
        c.strokeStyle = '#fb923c'; c.lineWidth = 7 * S.u; c.lineCap = 'round';
        for (const [dx1, dx2] of [[-0.025, -0.14], [0.025, 0.16], [0, -0.04]]) {
          c.beginPath(); c.moveTo(S.W * (0.5 + dx1), S.h - 133 * S.u);
          c.quadraticCurveTo(S.W * (0.5 + (dx1 + dx2) * 0.6), S.h - 62 * S.u, S.W * (0.5 + dx2), S.h + 20 * S.u);
          c.stroke();
        }
        // Cracked dark basalt ground + glowing magma cracks
        c.fillStyle = gradV(c, S.h, S.H, ['#361f22', '#201316', '#140b0e']);
        c.fillRect(0, S.h, S.W, S.H);
        c.strokeStyle = '#f97316'; c.lineWidth = 3 * S.u;
        for (const [x0, y0, x1, y1] of [[0.08, 0.88, 0.34, 0.94], [0.68, 0.91, 0.95, 0.84], [0.42, 0.96, 0.58, 0.90]]) {
          c.beginPath(); c.moveTo(S.W * x0, S.H * y0); c.lineTo(S.W * ((x0 + x1) * 0.5), S.H * ((y0 + y1) * 0.5 - 0.02)); c.lineTo(S.W * x1, S.H * y1); c.stroke();
        }
      },
      live(c, S) {
        // Pulsing crater fire flare + rising smoke plume
        const p = 0.8 + sin(S.t * 4.5) * 0.2;
        radGlow(c, S.W * 0.5, S.h - 165 * S.u, 110 * S.u * p, 'rgba(255,148,28,0.52)');
        for (let i = 0; i < 4; i++) {
          const k = (S.t * 0.14 + i * 0.25) % 1;
          radGlow(c, S.W * (0.5 + sin(S.t * 0.7 + i) * 0.06), S.h - (180 + k * 140) * S.u, (55 + k * 65) * S.u, `rgba(42,24,26,${(1 - k) * 0.42})`);
        }
        // Rising fiery ash embers
        for (let i = 0; i < 10; i++) {
          const k = (S.t * 0.26 + i * 0.1) % 1;
          const ex = S.W * (0.08 + i * 0.09) + sin(S.t * 1.4 + i) * 26 * S.u;
          const ey = S.H - k * S.H * 0.92;
          c.fillStyle = `rgba(254,215,102,${(1 - k) * 0.88})`;
          c.beginPath(); c.arc(ex, ey, 2.6 * S.u, 0, TAU); c.fill();
        }
      },
    };
  }

  // 3. Kaiju Ruined City
  if (!SETS.kaiju_city) {
    SETS.kaiju_city = {
      back(c, S) {
        c.fillStyle = gradV(c, 0, S.h + 15 * S.u, ['#121826', '#2c273b', '#7c3f34']);
        c.fillRect(0, 0, S.W, S.H);
        const r = rng((S.seed || 5) + 33);
        // Jagged crumbling skyscrapers
        for (let i = 0; i < 10; i++) {
          const bw = (70 + r() * 48) * S.u, bh = (120 + r() * 190) * S.u;
          const bx = i * S.W / 9.4 - 20 * S.u;
          shape(c, i % 2 ? '#232838' : '#1b1f2c', cc => {
            cc.moveTo(bx, S.h + 18 * S.u); cc.lineTo(bx, S.h - bh);
            cc.lineTo(bx + bw * 0.35, S.h - bh + 22 * S.u); cc.lineTo(bx + bw * 0.62, S.h - bh - 8 * S.u);
            cc.lineTo(bx + bw, S.h - bh + 34 * S.u); cc.lineTo(bx + bw, S.h + 18 * S.u); cc.closePath();
          }, 1.8 * S.u);
          // Scattered lit/broken windows
          c.fillStyle = 'rgba(254,215,102,0.52)';
          for (let wy = S.h - bh + 44 * S.u; wy < S.h - 20 * S.u; wy += 24 * S.u) {
            for (let wx = bx + 12 * S.u; wx < bx + bw - 14 * S.u; wx += 18 * S.u) {
              if (r() > 0.66) c.fillRect(wx, wy, 7 * S.u, 11 * S.u);
            }
          }
        }
        // Cracked asphalt road + rubble debris
        c.fillStyle = gradV(c, S.h, S.H, ['#373c48', '#20242d']);
        c.fillRect(0, S.h, S.W, S.H);
        c.fillStyle = '#474c59';
        for (const [rx, rw, rh] of [[0.14, 46, 22], [0.46, 38, 16], [0.82, 54, 24]]) {
          blob(c, S.W * rx, S.h + 26 * S.u, rw * S.u, rh * S.u, '#4b5563', 2 * S.u);
        }
      },
      live(c, S) {
        // Distant fire glows + sweeping helicopter searchlights
        radGlow(c, S.W * 0.28, S.h - 4 * S.u, 96 * S.u, `rgba(249,115,22,${0.32 + sin(S.t * 6) * 0.08})`);
        radGlow(c, S.W * 0.78, S.h - 6 * S.u, 82 * S.u, `rgba(239,68,68,${0.28 + sin(S.t * 5 + 1) * 0.07})`);
        for (const [px, ph] of [[0.18, 0], [0.84, 1.8]]) {
          c.save(); c.translate(S.W * px, S.h * 0.14); c.rotate(sin(S.t * 0.8 + ph) * 0.42);
          const lg = c.createLinearGradient(0, 0, 0, S.h * 0.85);
          lg.addColorStop(0, 'rgba(224,242,254,0.28)'); lg.addColorStop(1, 'rgba(224,242,254,0)');
          c.fillStyle = lg;
          c.beginPath(); c.moveTo(-8 * S.u, 0); c.lineTo(8 * S.u, 0); c.lineTo(68 * S.u, S.h * 0.85); c.lineTo(-68 * S.u, S.h * 0.85); c.closePath(); c.fill();
          c.restore();
        }
      },
    };
  }

  // 4. Koh Pich Night (Phnom Penh Diamond Island)
  if (!SETS.koh_pich) {
    SETS.koh_pich = {
      back(c, S) {
        c.fillStyle = gradV(c, 0, S.h, ['#090d24', '#16214c', '#312e81']);
        c.fillRect(0, 0, S.W, S.H);
        // Sparkling Mekong river water + golden skyline reflection
        c.fillStyle = gradV(c, S.h - 24 * S.u, S.h + 24 * S.u, ['#0f172a', '#1e3a8a']);
        c.fillRect(0, S.h - 24 * S.u, S.W, 48 * S.u);
        // Glowing Koh Pich suspension bridge cables
        const by = S.h - 22 * S.u;
        c.strokeStyle = '#fde047'; c.lineWidth = 4 * S.u;
        for (const px of [S.W * 0.22, S.W * 0.48]) {
          c.beginPath(); c.moveTo(px, by); c.lineTo(px, by - 96 * S.u); c.stroke();
          c.strokeStyle = 'rgba(253,224,71,0.55)'; c.lineWidth = 1.6 * S.u;
          for (let d = 1; d <= 5; d++) { c.beginPath(); c.moveTo(px, by - 92 * S.u); c.lineTo(px + d * 24 * S.u, by); c.moveTo(px, by - 92 * S.u); c.lineTo(px - d * 24 * S.u, by); c.stroke(); }
          c.strokeStyle = '#fde047'; c.lineWidth = 4 * S.u;
        }
        // Riverfront illuminated promenade stone deck
        c.fillStyle = gradV(c, S.h + 18 * S.u, S.H, ['#334155', '#1e293b']);
        c.fillRect(0, S.h + 18 * S.u, S.W, S.H);
        // Ornate gold fence railing
        c.strokeStyle = '#fbbf24'; c.lineWidth = 3 * S.u;
        c.beginPath(); c.moveTo(0, S.h + 14 * S.u); c.lineTo(S.W, S.h + 14 * S.u); c.stroke();
        for (let x = 24 * S.u; x < S.W; x += 64 * S.u) { c.fillStyle = '#fbbf24'; c.fillRect(x, S.h + 14 * S.u, 4 * S.u, 22 * S.u); }
        // Modern skyline towers on left
        for (const [tx, th] of [[0.06, 130], [0.13, 180], [0.64, 110], [0.71, 148]]) {
          c.fillStyle = '#1e293b'; c.fillRect(S.W * tx, S.h - th * S.u, 42 * S.u, th * S.u - 18 * S.u);
          c.fillStyle = '#fef08a';
          for (let y = S.h - th * S.u + 14 * S.u; y < S.h - 32 * S.u; y += 16 * S.u) c.fillRect(S.W * tx + 8 * S.u, y, 26 * S.u, 4 * S.u);
        }
      },
      live(c, S) {
        // Rotating colorful neon Ferris wheel on right side!
        const fx = S.W * 0.84, fy = S.h - 92 * S.u, fr = 72 * S.u;
        radGlow(c, fx, fy, fr * 1.4, 'rgba(236,72,153,0.28)');
        c.strokeStyle = '#94a3b8'; c.lineWidth = 4 * S.u;
        c.beginPath(); c.moveTo(fx - 38 * S.u, S.h - 14 * S.u); c.lineTo(fx, fy); c.lineTo(fx + 38 * S.u, S.h - 14 * S.u); c.stroke();
        c.save(); c.translate(fx, fy); c.rotate(S.t * 0.28);
        c.strokeStyle = '#f472b6'; c.lineWidth = 3.5 * S.u;
        c.beginPath(); c.arc(0, 0, fr, 0, TAU); c.stroke();
        for (let i = 0; i < 12; i++) {
          const a = i * TAU / 12;
          c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.4 * S.u;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * fr, sin(a) * fr); c.stroke();
          blob(c, cos(a) * fr, sin(a) * fr, 5 * S.u, 5 * S.u, i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#fde047' : '#f472b6', 0);
        }
        c.restore();
        // Shimmering river light ripples
        for (let i = 0; i < 7; i++) {
          const rx = S.W * (0.1 + i * 0.13), ry = S.h - 4 * S.u + (i % 2) * 10 * S.u;
          c.fillStyle = `rgba(254,240,138,${0.32 + sin(S.t * 4 + i * 1.4) * 0.2})`;
          c.fillRect(rx, ry, (30 + sin(S.t * 2 + i) * 12) * S.u, 3 * S.u);
        }
      },
    };
  }

  // 5. Bousra Waterfall (Mondulkiri)
  if (!SETS.bousra) {
    SETS.bousra = {
      back(c, S) {
        c.fillStyle = gradV(c, 0, S.h, ['#14532d', '#166534', '#22c55e']);
        c.fillRect(0, 0, S.W, S.H);
        // Dark mossy volcanic cliff terraces (double-tier Bousra style!)
        shape(c, '#3f3f46', cc => { cc.rect(0, S.h * 0.24, S.W, S.h * 0.42); }, 0);
        shape(c, '#27272a', cc => { cc.rect(0, S.h * 0.56, S.W, S.h * 0.44); }, 0);
        // Lush jungle crown foliage along cliff top & mossy flanks
        for (let x = 0; x <= S.W; x += 68 * S.u) blob(c, x, S.h * 0.28, 56 * S.u, 34 * S.u, x % 136 < 68 ? '#15803d' : '#166534', 0);
        for (const [fx, fy, fr] of [[0.08, 0.48, 72], [0.16, 0.62, 54], [0.92, 0.48, 74], [0.84, 0.64, 58]]) {
          blob(c, S.W * fx, S.h * fy, fr * S.u, fr * 0.72 * S.u, fx < 0.5 ? '#15803d' : '#166534', 0);
        }
        // Base emerald pool
        c.fillStyle = gradV(c, S.h - 8 * S.u, S.H, ['#0ea5e9', '#0369a1', '#0c4a6e']);
        c.fillRect(0, S.h - 8 * S.u, S.W, 42 * S.u);
        // Mossy foreground riverbank stones & grass
        c.fillStyle = gradV(c, S.h + 26 * S.u, S.H, ['#365314', '#1a2e05']);
        c.fillRect(0, S.h + 26 * S.u, S.W, S.H);
        for (const [rx, rw] of [[0.14, 54], [0.86, 62]]) blob(c, S.W * rx, S.h + 30 * S.u, rw * S.u, 22 * S.u, '#52525b', 2 * S.u);
      },
      live(c, S) {
        // Animated double-tier cascading waterfall streams!
        for (const [wx, ww, y0, y1] of [[0.42, 0.22, 0.22, 0.58], [0.34, 0.36, 0.56, 0.99]]) {
          const x = S.W * wx, w = S.W * ww, top = S.h * y0, bot = S.h * y1;
          c.fillStyle = 'rgba(186,230,253,0.72)'; c.fillRect(x, top, w, bot - top);
          c.fillStyle = 'rgba(255,255,255,0.68)';
          for (let i = 0; i < 6; i++) {
            const k = (S.t * 1.4 + i * 0.17) % 1;
            c.fillRect(x + (i + 0.3) * (w / 6), top + k * (bot - top - 28 * S.u), 8 * S.u, 28 * S.u);
          }
        }
        // Rising cool white waterfall spray mist at plunge pool
        for (let i = 0; i < 3; i++) {
          radGlow(c, S.W * (0.36 + i * 0.14) + sin(S.t * 1.2 + i) * 18 * S.u, S.h + 2 * S.u, 88 * S.u, 'rgba(240,249,255,0.44)');
        }
      },
    };
  }

  // 6. Sihanoukville Beach
  if (!SETS.sihanoukville) {
    SETS.sihanoukville = {
      back(c, S) {
        const dk = S.time === 'dusk', nt = S.time === 'night';
        c.fillStyle = gradV(c, 0, S.h, nt ? ['#0f172a', '#1e3a5f'] : dk ? ['#4338ca', '#f472b6', '#fde047'] : ['#0ea5e9', '#7dd3fc', '#e0f2fe']);
        c.fillRect(0, 0, S.W, S.H);
        const sx = S.W * 0.72, sy = S.h * 0.42;
        radGlow(c, sx, sy, 130 * S.u, nt ? 'rgba(226,232,240,0.28)' : 'rgba(254,240,138,0.48)');
        blob(c, sx, sy, 38 * S.u, 38 * S.u, nt ? '#f8fafc' : '#fef08a', 0);
        // Turquoise ocean sea
        c.fillStyle = gradV(c, S.h * 0.62, S.h + 18 * S.u, nt ? ['#0f3458', '#164e63'] : ['#0284c7', '#06b6d4', '#67e8f9']);
        c.fillRect(0, S.h * 0.62, S.W, S.h * 0.44);
        // Wooden sunset pier stretching into sea on right
        c.fillStyle = '#78350f';
        c.fillRect(S.W * 0.64, S.h * 0.68, S.W * 0.36, 10 * S.u);
        for (let px = S.W * 0.66; px < S.W; px += 46 * S.u) c.fillRect(px, S.h * 0.7, 7 * S.u, 32 * S.u);
        // Soft creamy golden beach sand
        c.fillStyle = gradV(c, S.h + 10 * S.u, S.H, nt ? ['#9a8262', '#6e5c44'] : ['#fef3c7', '#f5d08a']);
        c.fillRect(0, S.h + 10 * S.u, S.W, S.H);
      },
      live(c, S) {
        // Gentle lapping white ocean wave foam
        for (let i = 0; i < 3; i++) {
          const k = (S.t * 0.38 + i * 0.33) % 1;
          const wy = S.h + (6 - k * 24) * S.u + sin(S.t * 1.6 + i) * 4 * S.u;
          c.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.78})`; c.lineWidth = 4 * S.u;
          c.beginPath(); c.moveTo(0, wy);
          for (let x = 0; x <= S.W; x += 48) c.quadraticCurveTo(x + 24, wy - 7 * S.u, x + 48, wy);
          c.stroke();
        }
        // Swaying leaning coconut palm on left edge (fronds cleanly visible in frame!)
        const sw = sin(S.t * 1.8) * 9 * S.u;
        c.strokeStyle = '#78350f'; c.lineWidth = 14 * S.u; c.lineCap = 'round';
        c.beginPath(); c.moveTo(S.W * 0.04, S.H * 0.92); c.quadraticCurveTo(S.W * 0.09, S.h * 0.62, S.W * 0.14 + sw, S.h * 0.38); c.stroke();
        const px = S.W * 0.14 + sw, py = S.h * 0.38;
        c.strokeStyle = '#16a34a'; c.lineWidth = 9 * S.u;
        for (const a of [-2.5, -1.75, -0.95, -0.15, 0.65, 1.35]) {
          c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + cos(a) * 48 * S.u, py + sin(a) * 32 * S.u, px + cos(a) * 92 * S.u, py + sin(a) * 48 * S.u + 26 * S.u); c.stroke();
        }
      },
    };
  }

  // 7. Khmer Wedding Pavilion (រោងការខ្មែរ)
  if (!SETS.khmer_wedding) {
    SETS.khmer_wedding = {
      back(c, S) {
        c.fillStyle = gradV(c, 0, S.H, ['#4c0519', '#881337', '#be123c']);
        c.fillRect(0, 0, S.W, S.H);
        // Festive white & gold scalloped tent ceiling drapes
        c.fillStyle = '#fef3c7';
        for (let x = 0; x <= S.W; x += 96 * S.u) {
          c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 48 * S.u, 88 * S.u, x + 96 * S.u, 0); c.fill();
        }
        // Ornate golden backdrop arch with Angkor-style spires
        const cx = S.W * 0.5;
        shape(c, '#facc15', cc => {
          cc.arc(cx, S.h - 86 * S.u, 152 * S.u, PI, 0); cc.lineTo(cx + 152 * S.u, S.h + 18 * S.u); cc.lineTo(cx - 152 * S.u, S.h + 18 * S.u); cc.closePath();
        }, 3 * S.u);
        shape(c, '#9f1239', cc => {
          cc.arc(cx, S.h - 86 * S.u, 134 * S.u, PI, 0); cc.lineTo(cx + 134 * S.u, S.h + 18 * S.u); cc.lineTo(cx - 134 * S.u, S.h + 18 * S.u); cc.closePath();
        }, 2 * S.u);
        // Lotus & jasmine garland dots crowning the golden arch
        for (let i = 0; i <= 14; i++) {
          const a = PI + i * (PI / 14);
          const gx = cx + cos(a) * 144 * S.u, gy = S.h - 86 * S.u + sin(a) * 144 * S.u;
          blob(c, gx, gy, 10 * S.u, 10 * S.u, i % 2 ? '#f472b6' : '#fef9c3', 1.2 * S.u);
        }
        // Gold-edged royal crimson carpet floor
        c.fillStyle = gradV(c, S.h + 12 * S.u, S.H, ['#881337', '#4c0519']);
        c.fillRect(0, S.h + 12 * S.u, S.W, S.H);
        shape(c, '#be123c', cc => {
          cc.moveTo(cx - 140 * S.u, S.h + 14 * S.u); cc.lineTo(cx + 140 * S.u, S.h + 14 * S.u);
          cc.lineTo(cx + 280 * S.u, S.H); cc.lineTo(cx - 280 * S.u, S.H); cc.closePath();
        }, 2 * S.u);
        c.strokeStyle = '#facc15'; c.lineWidth = 4 * S.u;
        c.beginPath(); c.moveTo(cx - 140 * S.u, S.h + 14 * S.u); c.lineTo(cx - 280 * S.u, S.H); c.moveTo(cx + 140 * S.u, S.h + 14 * S.u); c.lineTo(cx + 280 * S.u, S.H); c.stroke();
      },
      live(c, S) {
        // Warm glowing wedding fairy-lights & gently floating golden flower petals
        for (let i = 0; i < 10; i++) {
          const lx = S.W * (0.06 + i * 0.096), ly = 36 * S.u + abs(sin(i * 0.7)) * 22 * S.u;
          radGlow(c, lx, ly, 20 * S.u, `rgba(254,240,138,${0.4 + sin(S.t * 3 + i) * 0.2})`);
          blob(c, lx, ly, 3.6 * S.u, 3.6 * S.u, '#fef9c3', 0);
        }
        for (let i = 0; i < 7; i++) {
          const k = (S.t * 0.16 + i * 0.15) % 1;
          blob(c, S.W * (0.1 + i * 0.14) + sin(S.t * 1.8 + i) * 20 * S.u, k * S.H, 4.5 * S.u, 2.8 * S.u, i % 2 ? '#fbcfe8' : '#fde047', 0);
        }
      },
    };
  }

  // Register Khmer & English place detection rules (prepended so specific places win!)
  const RULES = [
    [/ពីរ៉ាមីត|វាលខ្សាច់អេហ្ស៊ីប|\bpyramid\b|\bgiza\b|\bsphinx\b/i, 'egypt_pyramid'],
    [/ភ្នំភ្លើង|ឡាវ៉ា|\bvolcano\b|\blava\b/i, 'volcano'],
    [/ទីក្រុងបាក់បែក|ទីក្រុងរលំ|\bkaiju city\b|\bruined city\b/i, 'kaiju_city'],
    [/កោះពេជ្រ|\bkoh pich\b|\bdiamond island\b/i, 'koh_pich'],
    [/ជ្រោះប៊ូស្រា|ទឹកធ្លាក់ប៊ូស្រា|\bbousra\b|\bbou sra\b/i, 'bousra'],
    [/ឆ្នេរសីហនុ|កំពង់សោម|សមុទ្រសីហនុ|\bsihanoukville\b|\botres\b/i, 'sihanoukville'],
    [/រោងការ|មង្គលការ|ពិធីរៀបការ|\bkhmer wedding\b|\bwedding pavilion\b/i, 'khmer_wedding'],
  ];
  if (PLACE) {
    for (const [re, key] of RULES.reverse()) {
      if (!PLACE.some(([, k]) => k === key)) PLACE.unshift([re, key]);
    }
  }
}
