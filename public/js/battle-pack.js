// Epic Angkor Battlefield Scene (`battlefield` — សមរភូមិចម្បាំង)
// Features dramatic crimson-amber dusk sky, ancient stone fortress silhouette, fluttering Khmer war banners,
// spiked wooden barricades, rising embers, smoke plumes, dust clouds, and arcing flaming arrows!
// Strict 60fps hygiene: ZERO shadowBlur, zero circular imports (local PRNG).
import { blob, shape, limb, INK } from './rig.js';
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

function drawBattleFortress(c, x, y, s, col = '#2f1c26', rim = 'rgba(255,190,110,0.22)') {
  c.save(); c.translate(x, y); c.scale(s, s);
  // Wide stone rampart wall spanning ridge
  shape(c, col, cc => cc.rect(-185, -62, 370, 62), 0);
  // Battlement crenels along wall
  c.fillStyle = col;
  for (let bx = -180; bx <= 162; bx += 26) c.fillRect(bx, -76, 16, 15);
  // 3-tower Angkor Wat lotus prasat silhouette
  for (const [tx, th, tw] of [[-118, 128, 24], [0, 178, 34], [118, 128, 24]]) {
    shape(c, col, cc => {
      cc.moveTo(tx - tw, -62);
      cc.lineTo(tx - tw * 0.72, -62 - th * 0.42);
      cc.lineTo(tx - tw * 0.46, -62 - th * 0.74);
      cc.lineTo(tx, -62 - th);
      cc.lineTo(tx + tw * 0.46, -62 - th * 0.74);
      cc.lineTo(tx + tw * 0.72, -62 - th * 0.42);
      cc.lineTo(tx + tw, -62);
      cc.closePath();
    }, 0);
    // Warm sunlit sky-edge rim stroke on each tower spire
    c.strokeStyle = rim; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(tx, -62 - th); c.lineTo(tx + tw * 0.46, -62 - th * 0.74); c.lineTo(tx + tw * 0.72, -62 - th * 0.42); c.stroke();
  }
  c.restore();
}

function drawRidgeBanner(c, x, y, s, t, col = '#b91c1c', trim = '#f3c94b', phase = 0) {
  const fl = sin(t * 5 + phase) * 8 * s;
  c.strokeStyle = '#3b241c'; c.lineWidth = 4.5 * s;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 108 * s); c.stroke();
  blob(c, x, y - 110 * s, 4.5 * s, 4.5 * s, trim, 1.2 * s);
  shape(c, col, cc => {
    cc.moveTo(x, y - 104 * s);
    cc.quadraticCurveTo(x + 26 * s, y - 96 * s + fl * 0.5, x + 54 * s, y - 102 * s + fl);
    cc.lineTo(x + 42 * s, y - 84 * s + fl * 0.7);
    cc.lineTo(x + 54 * s, y - 68 * s + fl);
    cc.quadraticCurveTo(x + 24 * s, y - 74 * s + fl * 0.4, x, y - 68 * s);
    cc.closePath();
  }, 1.8 * s);
}

function drawArmyCrowdSilhouettes(c, S) {
  const u = S.u, colL = S.time === 'night' ? '#140c18' : '#2a1622', colR = S.time === 'night' ? '#101428' : '#1b1d34';
  const r = rng((S.seed || 9) + 107);
  // Two opposing distant ranks of soldiers + raised spears + shields flanking the valley
  for (let side = 0; side < 2; side++) {
    const col = side === 0 ? colL : colR;
    const xStart = side === 0 ? 0.02 : 0.62, xEnd = side === 0 ? 0.38 : 0.98;
    c.fillStyle = col;
    // Distant war elephant silhouettes behind each army
    const ex = S.W * (side === 0 ? 0.16 : 0.84), ey = S.h + 4 * u;
    c.save(); c.translate(ex, ey); c.scale(side === 0 ? u * 0.58 : -u * 0.58, u * 0.58);
    c.beginPath(); c.ellipse(0, -34, 42, 26, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(38, -42, 20, 18, 0, 0, TAU); c.fill();
    c.fillRect(-30, -22, 12, 24); c.fillRect(14, -22, 12, 24);
    c.fillRect(-20, -74, 34, 20); // howdah silhouette
    c.beginPath(); c.moveTo(52, -38); c.quadraticCurveTo(68, -22, 62, -6); c.lineWidth = 8; c.strokeStyle = col; c.stroke();
    c.restore();

    // Dense rank of 18 spearmen per side with shields and gleaming spear tips
    for (let i = 0; i < 18; i++) {
      const fx = xStart + (xEnd - xStart) * (i / 17) + (r() - 0.5) * 0.015;
      const sx = S.W * fx, sy = S.h + (10 + (i % 2) * 5) * u;
      const sway = sin(S.t * 2.2 + i * 0.9 + side * 2) * 2.2 * u;
      const h = (26 + r() * 8) * u;
      c.fillStyle = col;
      // Torso + helmeted head
      c.fillRect(sx - 4 * u, sy - h * 0.65, 8 * u, h * 0.65);
      c.beginPath(); c.arc(sx, sy - h * 0.78, 4.6 * u, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(sx - 4 * u, sy - h * 0.85); c.lineTo(sx, sy - h * 1.15); c.lineTo(sx + 4 * u, sy - h * 0.85); c.fill();
      // Round shield
      if (i % 2 === 0) {
        c.beginPath(); c.arc(sx + (side === 0 ? 5 : -5) * u, sy - h * 0.38, 6 * u, 0, TAU); c.fill();
      }
      // Tall angled spear shaft + bright tip glint
      const tipX = sx + (side === 0 ? 7 : -7) * u + sway;
      const tipY = sy - h * 1.95 - (i % 3) * 8 * u;
      c.strokeStyle = col; c.lineWidth = 1.9 * u;
      c.beginPath(); c.moveTo(sx + (side === 0 ? 3 : -3) * u, sy - h * 0.25); c.lineTo(tipX, tipY); c.stroke();
      c.fillStyle = S.time === 'dawn' ? '#fde68a' : '#fed7aa';
      c.beginPath(); c.arc(tipX, tipY, 1.5 * u, 0, TAU); c.fill();
      // Tiny fluttering pennant on every 5th spear
      if (i % 5 === 2) {
        c.fillStyle = side === 0 ? '#dc2626' : '#2563eb';
        c.beginPath(); c.moveTo(tipX, tipY + 2 * u);
        c.lineTo(tipX + (side === 0 ? 15 : -15) * u, tipY + 6 * u + sway * 0.5);
        c.lineTo(tipX, tipY + 11 * u); c.fill();
      }
    }
  }
}

export const BATTLE_PLACE_DICT = { battlefield: 'សមរភូមិចម្បាំង' };

export function installBattlePack({ SETS, PLACE }) {
  if (!SETS.battlefield) {
    SETS.battlefield = {
      back(c, S) {
        const isNight = S.time === 'night';
        const skyStops = isNight
          ? ['#140a1e', '#3a1628', '#7c2d20']
          : S.time === 'dawn'
            ? ['#3b2c5c', '#c2594a', '#fbbf24']
            : ['#2d142c', '#8a2832', '#ea8b42'];
        c.fillStyle = gradV(c, 0, S.h + 24 * S.u, skyStops);
        c.fillRect(0, 0, S.W, S.H);

        // Giant burning battle sun / moon
        const sx = S.W * 0.52, sy = S.h * 0.42, sr = 62 * S.u;
        radGlow(c, sx, sy, sr * 3.4, 'rgba(255,168,72,0.34)');
        blob(c, sx, sy, sr, sr, isNight ? '#fde68a' : '#fed7aa', 0);

        // Rolling smoky mountain ridges + distant 3-tower Angkor stone fortress
        c.fillStyle = S.time === 'dawn' ? '#58313d' : '#5e2d34';
        c.beginPath(); c.moveTo(0, S.H);
        for (let x = 0; x <= S.W; x += 22) c.lineTo(x, S.h - (sin(x / S.W * 6.2) * 28 + 52) * S.u);
        c.lineTo(S.W, S.H); c.fill();
        drawBattleFortress(c, S.W * 0.50, S.h - 20 * S.u, S.u * 0.96, S.time === 'night' ? '#1c1220' : '#2f1c26', S.time === 'dawn' ? 'rgba(254,240,138,0.34)' : 'rgba(255,168,72,0.28)');

        // Trampled muddy crimson-brown battlefield ground
        c.fillStyle = gradV(c, S.h, S.H, ['#7a5234', '#4e3322', '#352218']);
        c.fillRect(0, S.h, S.W, S.H - S.h);

        // Spiked wooden barricade stakes along horizon
        const r = rng((S.seed || 7) + 41);
        for (let x = 32 * S.u; x < S.W - 20 * S.u; x += 68 * S.u) {
          if (abs(x - S.W * 0.5) < 95 * S.u) continue;
          const tilt = (r() - 0.5) * 0.35;
          c.save(); c.translate(x, S.h + 26 * S.u); c.rotate(tilt);
          shape(c, '#5c3b24', cc => { cc.moveTo(-6 * S.u, 0); cc.lineTo(-4 * S.u, -38 * S.u); cc.lineTo(0, -52 * S.u); cc.lineTo(4 * S.u, -38 * S.u); cc.lineTo(6 * S.u, 0); cc.closePath(); }, 1.8 * S.u);
          c.restore();
        }
        // Fallen arrows / spear shafts embedded in earth
        c.strokeStyle = '#3b241c'; c.lineWidth = 2.6 * S.u;
        for (const [ax, ay, rot] of [[0.18, 0.88, -0.4], [0.76, 0.86, 0.35], [0.64, 0.92, -0.25], [0.34, 0.91, 0.5]]) {
          c.save(); c.translate(S.W * ax, S.H * ay); c.rotate(rot);
          c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -34 * S.u); c.stroke();
          shape(c, '#dc2626', cc => { cc.moveTo(-3 * S.u, -34 * S.u); cc.lineTo(3 * S.u, -34 * S.u); cc.lineTo(0, -24 * S.u); cc.closePath(); }, 0);
          c.restore();
        }
      },
      live(c, S) {
        // 0. Distant armies (spearmen, shields, war elephant silhouettes & pennants)
        drawArmyCrowdSilhouettes(c, S);
        // 1. Fluttering Khmer army banners on back ridge (both red royal & gold/blue rival!)
        for (const [px, col, ph] of [[0.12, '#b91c1c', 0], [0.24, '#b91c1c', 1.4], [0.76, '#1e3a8a', 2.1], [0.88, '#1e3a8a', 3.4]]) {
          drawRidgeBanner(c, S.W * px, S.h + 18 * S.u, S.u * 0.92, S.t, col, '#facc15', ph);
        }
        // 2. Drifting smoky plumes & golden cavalry dust rolling across ground (soft radial gradients!)
        for (let i = 0; i < 4; i++) {
          const cx = S.W * (0.14 + i * 0.25) + sin(S.t * 0.3 + i * 1.8) * 48 * S.u;
          const cy = i % 2 ? S.g - 18 * S.u : S.h + 10 * S.u;
          const rx = 240 * S.u, ry = 42 * S.u;
          c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
          const dg = c.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
          dg.addColorStop(0, i % 2 ? 'rgba(214,162,108,0.16)' : 'rgba(42,24,28,0.22)');
          dg.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = dg; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill();
          c.restore();
        }
        // 3. Arcing flaming fire arrows soaring high across battlefield sky (peaceful dawn / happy victory stays arrow-free!)
        if (S.mood !== 'happy' && S.time !== 'dawn') {
          for (let i = 0; i < 4; i++) {
            const k = (S.t * 0.42 + i * 0.27) % 1;
            const dir = i % 2 ? -1 : 1;
            const ax = (0.06 + (dir > 0 ? k : 1 - k) * 0.88) * S.W;
            const ay = S.h * (0.72 - sin(k * PI) * (0.40 + (i % 2) * 0.12));
            const slope = (dir > 0 ? -1 : 1) * cos(k * PI) * 0.58;
            c.save(); c.translate(ax, ay); c.rotate(slope);
            // Glowing fiery smoke streak trail behind each arrow
            const tg = c.createLinearGradient(-56 * dir * S.u, 0, 14 * dir * S.u, 0);
            tg.addColorStop(0, 'rgba(255,110,20,0)');
            tg.addColorStop(0.65, 'rgba(255,150,40,0.45)');
            tg.addColorStop(1, 'rgba(254,240,138,0.85)');
            c.strokeStyle = tg; c.lineWidth = 4.2 * S.u; c.lineCap = 'round';
            c.beginPath(); c.moveTo(-56 * dir * S.u, 0); c.lineTo(12 * dir * S.u, 0); c.stroke();
            radGlow(c, 12 * dir * S.u, 0, 26 * S.u, 'rgba(255,130,28,0.62)');
            c.strokeStyle = '#3b241c'; c.lineWidth = 2.8 * S.u;
            c.beginPath(); c.moveTo(-22 * dir * S.u, 0); c.lineTo(13 * dir * S.u, 0); c.stroke();
            blob(c, 14 * dir * S.u, 0, 6.2 * S.u, 4.0 * S.u, '#fef08a', 0);
            blob(c, 10 * dir * S.u, 0, 4.2 * S.u, 2.8 * S.u, '#f97316', 0);
            c.restore();
          }
        }
        // 4. Rising glowing fire embers
        for (let i = 0; i < 8; i++) {
          const k = (S.t * 0.25 + i * 0.14) % 1;
          const ex = S.W * ((0.1 + i * 0.12 + sin(S.t + i) * 0.04) % 0.96);
          const ey = S.H - k * S.H * 0.85;
          c.fillStyle = `rgba(255,190,85,${(1 - k) * 0.8})`;
          c.beginPath(); c.arc(ex, ey, 2.2 * S.u, 0, TAU); c.fill();
        }
      },
    };
  }
  if (PLACE && !PLACE.some(([, k]) => k === 'battlefield')) {
    PLACE.unshift([/សមរភូមិ|ទីលានចម្បាំង|សង្គ្រាម|\bbattlefield\b|\bwar zone\b/i, 'battlefield']);
  }
}
