// Complete Scary & Horror Pack:
//   - 18 iconic Cambodian & International horror characters with real creepy/ugly faces (_scaryFace / _customSprite)
//   - Automatic horror visual upgrade helper for 150+ existing World Pack ghosts/demons/mummies/zombies/vampires/dolls
//   - 7 detailed Scary / Haunted scenes (cemetery, banyan, bananatree, crypt, asylum, well_yard, attic)
// Strict 60fps hygiene: ZERO shadowBlur, cel-shaded thick outlines, sun/moon-aware, lip-sync & emotion compatible.
import { blob, shape, limb, INK, shade, getRenderLight } from './rig.js';
const { sin, cos, abs, max, min, PI } = Math;

// Local deterministic PRNG (keeps catalog.js -> scary-horror-pack.js 100% cycle-free!)
const rng = seed => {
  let s = (seed | 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) | 0; return (s >>> 0) / 4294967296; };
};

const TAU = PI * 2;
const safeHex = (col, fb = '#7a8a92') => (typeof col === 'string' && /^#[0-9a-f]{6}$/i.test(col) ? col : fb);
const gradV = (c, y0, y1, stops) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / max(1, stops.length - 1), s));
  return g;
};
const radGlow = (c, x, y, r, col) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};

// =========================================================================
// 1. CREEPY / UGLY / SUPERNATURAL FACE RENDERERS (lip-synced + blinking!)
// =========================================================================
function drawScaryMouth(c, kind, my, mouth, emo, t, extra = {}) {
  const o = max(0, min(1, mouth || 0));
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (kind === 'needle') {
    // Hungry ghost (Preta) tiny pinched needle mouth
    blob(c, 7, my + 2, 2.2 + o * 2, 1.8 + o * 3.2, '#2d1218', 1.4);
    c.restore(); return;
  }
  if (kind === 'stitch') {
    // Zombie / Frankenstein stitched grim grin
    c.strokeStyle = '#1b141a'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(-5, my + 1); c.quadraticCurveTo(7, my + (o > 0.1 ? 6 + o * 7 : 3), 19, my - 1); c.stroke();
    if (o > 0.12) {
      c.fillStyle = '#3a1018';
      c.beginPath(); c.ellipse(7, my + 3, 7.5, 2 + o * 5, 0, 0, TAU); c.fill();
      c.fillStyle = '#d4d898';
      c.fillRect(2, my + 1, 3.2, 2.6); c.fillRect(9, my + 1, 3.2, 2.6);
    }
    c.strokeStyle = '#2a2228'; c.lineWidth = 1.6;
    for (const sx of [-2, 3, 8, 13, 17]) { c.beginPath(); c.moveTo(sx, my - 3.5); c.lineTo(sx + 0.5, my + 4.5); c.stroke(); }
    c.restore(); return;
  }
  if (kind === 'clown_grin') {
    // Sinister stretched red clown grin
    c.strokeStyle = '#c81c28'; c.lineWidth = 5.4;
    c.beginPath(); c.moveTo(-12, my - 4); c.quadraticCurveTo(7, my + 13 + o * 4, 26, my - 4); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(-11, my - 4); c.quadraticCurveTo(7, my + 10 + o * 4, 25, my - 4); c.stroke();
    if (o > 0.08 || emo === 'happy' || emo === 'angry') {
      c.fillStyle = '#f8f2dc';
      for (let i = 0; i < 6; i++) {
        const tx = -4 + i * 4.4;
        c.beginPath(); c.moveTo(tx, my + 1); c.lineTo(tx + 2, my + 5.5); c.lineTo(tx + 4, my + 1); c.closePath(); c.fill();
      }
    }
    c.restore(); return;
  }
  if (kind === 'skull') {
    // Exposed bone teeth across skeletal jaw
    const h = 5 + o * 6;
    shape(c, '#211820', c => c.roundRect(-4, my - 1, 22, h, 3), 1.8);
    c.fillStyle = '#f2ead8';
    for (let i = 0; i < 5; i++) c.fillRect(-2 + i * 4, my, 3, min(4.2, h - 1));
    c.strokeStyle = '#382a2e'; c.lineWidth = 1.2;
    for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-2 + i * 4, my - 1); c.lineTo(-2 + i * 4, my + h - 1); c.stroke(); }
    c.restore(); return;
  }
  if (kind === 'snaggle') {
    // Ugly hag witch cackle with crooked yellow teeth
    const h = 4.5 + o * 6.5;
    c.save(); c.beginPath(); c.moveTo(-6, my + 1); c.quadraticCurveTo(7, my + 7 + h, 20, my); c.quadraticCurveTo(7, my - 2, -6, my + 1); c.closePath();
    c.fillStyle = '#3b1620'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#e8cf68';
    c.fillRect(-1, my + 1, 3.5, 4); c.fillRect(10, my + 1.5, 3.2, 4.5); c.fillRect(5, my + 4.5, 3, 3.5);
    c.restore();
    c.restore(); return;
  }
  if (kind === 'fangs') {
    // Vampire / ghost / Ap sharp fangs + optional crimson drop
    const h = 3.5 + o * 6.8;
    shape(c, '#42101a', c => c.ellipse(7, my + 2, 7.5 + o * 2, h, 0, 0, TAU), 1.8);
    for (const fx of [1.5, 12.5]) {
      shape(c, '#fffdf6', c => { c.moveTo(fx - 2.3, my); c.lineTo(fx + 2.3, my); c.lineTo(fx, my + 7.2); c.closePath(); }, 1.1);
    }
    if (extra.bloodDrop) {
      c.fillStyle = '#b91c1c';
      c.beginPath(); c.arc(13, my + 6.5, 1.8, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(13, my + 10.5, 1.4, 2.8, 0, 0, TAU); c.fill();
    }
    c.restore(); return;
  }
  if (kind === 'cracked') {
    // Porcelain doll / Taihong ominous flat mouth with vertical crack
    c.strokeStyle = '#241418'; c.lineWidth = 2.2;
    if (o > 0.08) {
      shape(c, '#2d0f18', c => c.ellipse(7, my + 2, 5.5, 2 + o * 5.2, 0, 0, TAU), 1.6);
    } else {
      c.beginPath(); c.moveTo(-1, my + 3); c.quadraticCurveTo(7, my + 0.5, 15, my + 3); c.stroke();
    }
    c.restore(); return;
  }
  // Default eerie wide frown / jagged grin
  if (o > 0.08) {
    shape(c, '#2c0e18', c => c.ellipse(7, my + 2, 6.5 + o * 2, 2.5 + o * 6, 0, 0, TAU), 1.8);
    c.fillStyle = '#e8dfc4';
    c.fillRect(2, my - 1, 2.4, 3); c.fillRect(9.5, my - 1, 2.4, 3);
  } else {
    c.strokeStyle = '#241016'; c.lineWidth = 2.5;
    c.beginPath();
    if (emo === 'happy') c.arc(7, my - 2, 8.5, 0.15, PI - 0.15);
    else c.arc(7, my + 9, 8, PI * 1.15, PI * 1.85);
    c.stroke();
  }
  c.restore();
}

export function makeScaryFace(opts = {}) {
  const {
    eyeCol = '#ff3838',
    socketCol = 'rgba(18,8,24,0.82)',
    socketSize = 7.4,
    mouthKind = 'fangs',
    cracks = false,
    stitches = false,
    warts = false,
    hookNose = false,
    bangsOver = false,
    bloodDrop = false,
    thirdEye = false,
    yantra = false,
    bulgeOdd = false,
    buttonEyes = false,
    skullNose = false,
    tears = '',
    noseCol = '',
  } = opts;

  return function scaryFace(c, L, s) {
    const { emo, mouth, t, closed, seed = 0 } = s;
    const blink = closed || ((t + seed * 1.9) % 4.6) < 0.12;
    const lx = getRenderLight().lx;
    const pulse = 0.78 + sin(t * 5.2 + seed) * 0.22;

    // Facial cracks / porcelain fractures / zombie dark veins
    if (cracks) {
      c.save(); c.strokeStyle = 'rgba(32,16,24,0.68)'; c.lineWidth = 1.6; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-18, -18); c.lineTo(-10, -8); c.lineTo(-14, 2); c.lineTo(-9, 9);
      c.moveTo(22, -16); c.lineTo(18, -4); c.lineTo(23, 6);
      c.moveTo(6, 14); c.lineTo(9, 22); c.lineTo(4, 28);
      c.stroke(); c.restore();
    }

    // Forensic stitch scars (Zombie / Frankenstein)
    if (stitches) {
      c.save(); c.strokeStyle = '#1f1620'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-18, -17); c.lineTo(8, -19); c.stroke();
      for (const sx of [-15, -9, -3, 3]) { c.beginPath(); c.moveTo(sx, -22); c.lineTo(sx + 1, -14); c.stroke(); }
      c.beginPath(); c.moveTo(18, 6); c.lineTo(26, 16); c.stroke();
      for (const [sx, sy] of [[20, 7], [23, 12]]) { c.beginPath(); c.moveTo(sx - 2, sy + 2); c.lineTo(sx + 3, sy - 2); c.stroke(); }
      c.restore();
    }

    // Forehead black-magic yantra mark (Khmer Sorcerer)
    if (yantra) {
      c.save(); c.strokeStyle = '#ef4444'; c.lineWidth = 1.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(6, -24); c.lineTo(1, -14); c.lineTo(11, -14); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(6, -27); c.quadraticCurveTo(10, -29, 8, -23); c.stroke();
      c.restore();
    }

    // Third eerie glowing eye on forehead
    if (thirdEye) {
      radGlow(c, 6, -18, 12, 'rgba(255,60,60,0.4)');
      blob(c, 6, -18, 5.2, 3.2, '#1b0812', 1.4);
      blob(c, 6, -18, 2.2, 2.2, eyeCol, 0);
    }

    // Eyes: hollow dark sockets + glowing eerie pupils (or mismatched zombie bulge / button doll eyes!)
    const eyes = [[-5, 0], [17, 1]];
    for (const [ex, idx] of eyes) {
      const hy = -2;
      const sr = bulgeOdd && idx === 1 ? socketSize * 1.18 : socketSize;
      // Dark hollowed orbital rings
      if (socketCol) {
        c.fillStyle = socketCol;
        c.beginPath(); c.ellipse(ex, hy, sr, sr * 1.18, 0, 0, TAU); c.fill();
      }
      if (blink) {
        c.strokeStyle = eyeCol; c.lineWidth = 2.4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - 5, hy + 1); c.lineTo(ex + 5, hy + 1); c.stroke();
      } else if (buttonEyes) {
        blob(c, ex, hy, 5.6, 5.6, '#1c1824', 1.5);
        c.strokeStyle = '#cbd5e1'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(ex - 2.6, hy - 2.6); c.lineTo(ex + 2.6, hy + 2.6); c.moveTo(ex + 2.6, hy - 2.6); c.lineTo(ex - 2.6, hy + 2.6); c.stroke();
      } else {
        // Sunken eye white/yellow/void + glowing iris
        if (bulgeOdd) {
          blob(c, ex, hy, sr * 0.78, sr * 0.88, '#eef0b4', 1.4);
          c.strokeStyle = 'rgba(200,40,40,0.65)'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(ex - sr * 0.6, hy); c.lineTo(ex - 1, hy - 1); c.stroke();
          blob(c, ex + (idx ? 1 : -1), hy + (idx ? -0.5 : 0.8), idx ? 2.4 : 3.2, idx ? 2.4 : 3.2, '#140c10', 0);
        } else {
          if (eyeCol !== 'none') {
            radGlow(c, ex, hy, sr * 2.0, eyeCol.startsWith('#')
              ? `rgba(${parseInt(eyeCol.slice(1, 3), 16)},${parseInt(eyeCol.slice(3, 5), 16)},${parseInt(eyeCol.slice(5, 7), 16)},${0.32 * pulse})`
              : 'rgba(255,60,60,0.32)');
            blob(c, ex + 0.5, hy, 3.6 + (emo === 'angry' ? 0.5 : 0), 3.6 + (emo === 'surprised' ? 0.9 : 0), eyeCol, 0);
            blob(c, ex + 0.5 + lx * 1.2, hy - 1.2, 1.3, 1.3, '#fff', 0);
          }
        }
      }
      // Sharp menacing brow
      if (!bangsOver) {
        const tilt = emo === 'sad' ? -3.4 : emo === 'scared' ? -3.2 : 4.2;
        const inner = ex < 5 ? 1 : -1;
        c.strokeStyle = '#181018'; c.lineWidth = bulgeOdd ? 3.8 : 2.8; c.lineCap = 'round';
        c.beginPath();
        c.moveTo(ex - 6.5, hy - 10.5 + (inner < 0 ? tilt : 0));
        c.lineTo(ex + 6.5, hy - 10.5 + (inner > 0 ? tilt : 0));
        c.stroke();
      }
    }

    // Spectral tears (Banana Tree Ghost / Banshee / Ghost Bride)
    if (tears) {
      const d = (t * 0.75 + seed) % 1;
      c.fillStyle = tears;
      for (const tx of [-5, 17]) {
        c.globalAlpha = 0.85 - d * 0.45;
        c.fillRect(tx - 1.2, 4, 2.4, 12 + d * 10);
        c.beginPath(); c.arc(tx, 16 + d * 10, 2.2, 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
    }

    // Nose (skull cavity, ugly hooked witch nose, red clown nose, or gaunt shadow)
    if (skullNose) {
      shape(c, '#1c1218', c => { c.moveTo(7, 3); c.lineTo(3, 10); c.lineTo(6.5, 9); c.lineTo(7.5, 9); c.lineTo(11, 10); c.closePath(); }, 0);
    } else if (hookNose) {
      shape(c, shade(safeHex(L.skin, '#6e8c54'), -0.1), c => {
        c.moveTo(5, 1); c.quadraticCurveTo(22, 1, 21, 12); c.quadraticCurveTo(15, 15, 6, 9); c.closePath();
      }, 2);
      if (warts) blob(c, 16, 7.5, 2.4, 2.4, '#4d6636', 1);
    } else if (noseCol) {
      blob(c, 8, 6, 5.2, 4.8, noseCol, 1.8);
      blob(c, 6.5, 4.4, 1.5, 1.5, '#fff', 0);
    } else {
      c.strokeStyle = 'rgba(30,18,26,0.52)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(7, 1); c.lineTo(9, 6.5); c.lineTo(5.5, 7); c.stroke();
    }

    if (warts) {
      blob(c, -12, 12, 2.6, 2.2, '#4d6636', 1);
      blob(c, 22, 2, 2, 2, '#4d6636', 0.9);
    }

    // Lip-synced creepy mouth
    drawScaryMouth(c, mouthKind, 14, mouth, emo, t, { bloodDrop });

    // Curtain of wet hair completely covering face with 1 peeking eye (Sadako / Well Ghost!)
    if (bangsOver) {
      shape(c, '#15141c', c => {
        c.moveTo(-31, -24); c.quadraticCurveTo(0, -34, 30, -24);
        c.lineTo(31, 28); c.lineTo(24, 16); c.lineTo(21, 24);
        c.lineTo(18, -8); c.lineTo(13, 24); // part over right eye!
        c.lineTo(6, 28); c.lineTo(1, 18); c.lineTo(-4, 29);
        c.lineTo(-10, 20); c.lineTo(-18, 28); c.lineTo(-27, 20); c.closePath();
      }, 2);
      // Re-draw one terrifying glowing peeking eye right between strands
      radGlow(c, 16.5, -1, 11, 'rgba(255,90,90,0.55)');
      blob(c, 16.5, -1, 3.2, 3.2, '#fff', 0);
      blob(c, 17, -1, 1.4, 1.4, '#ff2020', 0);
    }
  };
}

// =========================================================================
// 2. BODY HORROR OVERLAYS (Mummy Wraps, Skeleton Ribcage, Vampire Collar, etc.)
// =========================================================================
function drawMummyWraps(c, t, hip, lean, col = '#dfd3b4', accent = '#9c8a66') {
  const sw = sin(t * 2.8) * 6;
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
  // Crisp overlapping diagonal linen wrap strips with dark recessed seams
  c.strokeStyle = INK; c.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const yy = -48 + i * 9;
    const w = i === 0 ? 15 : 18;
    const skew = (i % 2 ? 4 : -4);
    shape(c, i % 2 ? shade(col, -0.08) : col, c => {
      c.moveTo(-w, yy); c.lineTo(w, yy + skew); c.lineTo(w, yy + skew + 6.5); c.lineTo(-w, yy + 6.5); c.closePath();
    }, 1.4);
  }
  // Loose dangling bandage strips blowing in the wind
  c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-18, -32); c.quadraticCurveTo(-34, -18, -40 + sw, 4); c.stroke();
  c.beginPath(); c.moveTo(16, -12); c.quadraticCurveTo(32, 0, 36 + sw * 0.8, 18); c.stroke();
  c.strokeStyle = accent; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-18, -32); c.quadraticCurveTo(-34, -18, -40 + sw, 4); c.stroke();
  c.restore();
}

function drawMummyHeadBandages(c, col = '#dfd3b4') {
  c.save();
  // Diagonal head linen wraps leaving narrow dark gap for glowing eyes!
  for (const [y0, y1, h, tilt] of [[-29, -24, 9, -2], [-20, -14, 7, 3], [6, 13, 8, -2], [16, 23, 8, 2]]) {
    shape(c, tilt > 0 ? shade(col, -0.08) : col, c => {
      c.moveTo(-29, y0); c.lineTo(29, y1); c.lineTo(29, y1 + h); c.lineTo(-29, y0 + h); c.closePath();
    }, 1.5);
  }
  // Small dark eye slit bandage shadow
  c.fillStyle = 'rgba(18,12,16,0.42)';
  c.fillRect(-26, -10, 52, 16);
  c.restore();
}

function drawSkeletonTorso(c, hip, lean) {
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
  // Black hollow rib cavity + crisp ivory spine & curved ribs
  shape(c, '#1c1622', c => { c.ellipse(0, -28, 15, 22, 0, 0, TAU); }, 2);
  limb(c, [[0, -52], [0, 4]], 6, '#efe8d6');
  for (let i = 0; i < 4; i++) {
    const ry = -44 + i * 9;
    const rw = 15 - abs(i - 1.5) * 2.2;
    c.strokeStyle = INK; c.lineWidth = 6.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-rw, ry); c.quadraticCurveTo(0, ry - 4, rw, ry); c.stroke();
    c.strokeStyle = '#efe8d6'; c.lineWidth = 3.2; c.stroke();
  }
  shape(c, '#efe8d6', c => c.roundRect(-14, -4, 28, 11, 5), 2);
  c.restore();
}

function drawVampireCollar(c, hip, lean) {
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
  // Tall dramatic crimson-lined Dracula collar framing neck
  shape(c, '#181422', c => { c.moveTo(-22, -52); c.lineTo(-32, -82); c.lineTo(0, -60); c.lineTo(32, -82); c.lineTo(22, -52); c.closePath(); }, 2.2);
  shape(c, '#9e1c2c', c => { c.moveTo(-18, -54); c.lineTo(-26, -76); c.lineTo(0, -58); c.lineTo(26, -76); c.lineTo(18, -54); c.closePath(); }, 1.2);
  // Medallion jewel
  blob(c, 2, -46, 4.5, 4.5, '#dc2626', 1.5);
  c.restore();
}

function drawPlagueMask(c) {
  // Iconic stitched leather raven beak mask + round glowing green goggles
  shape(c, '#2d282e', c => { c.ellipse(-2, -1, 29, 28, 0, 0, TAU); }, 2.4);
  shape(c, '#3a343b', c => {
    c.moveTo(4, -4); c.quadraticCurveTo(32, -2, 46, 20); c.quadraticCurveTo(22, 18, 2, 12); c.closePath();
  }, 2.2);
  c.strokeStyle = '#6a606c'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(10, 4); c.lineTo(38, 16); c.stroke();
  for (const gx of [-4, 15]) {
    blob(c, gx, -3, 8.5, 8.5, '#8c7a52', 2);
    radGlow(c, gx, -3, 12, 'rgba(130,255,165,0.4)');
    blob(c, gx, -3, 5.5, 5.5, '#72f09a', 1);
    blob(c, gx - 1.8, -4.8, 1.8, 1.8, '#fff', 0);
  }
}

// Custom full floating sprite for iconic Khmer អាប / កាសូ (Krasue / Ap) — spooky folklore, PG-13 cartoon style!
function drawApSprite(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 1.05;
  const hover = sin(t * 2.4) * 11;
  const sway = sin(t * 3.1) * 8;
  c.save();
  // Eerie ground shadow far below floating head
  c.fillStyle = 'rgba(12,26,20,0.22)';
  c.beginPath(); c.ellipse(0, 2, 26 * sc, 6.5 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);
  c.translate(0, -148 + hover);

  // Wild streaming black hair behind floating head (tapered above heart so tendrils & glowing heart shine clearly!)
  shape(c, '#16121c', c => {
    c.moveTo(-26, -18);
    c.bezierCurveTo(-56, 4, -56 + sway, 32, -46 + sway * 1.2, 54);
    c.lineTo(-30 + sway * 0.8, 34);
    c.lineTo(-20 + sway * 0.5, 42);
    c.lineTo(18, 22);
    c.lineTo(28, -10); c.closePath();
  }, 2.4);

  // Iconic green-lime ghostly aura glow (ZERO shadowBlur!)
  radGlow(c, 0, 18, 92, `rgba(92,255,156,${0.28 + sin(t * 4.5) * 0.06})`);
  radGlow(c, 2, 52, 46, `rgba(255,70,96,${0.32 + sin(t * 6.5) * 0.08})`);

  // Swirling spectral entrail-ribbons (drawn clearly BELOW hair so Khmer Ap silhouette reads instantly!)
  const tendCols = ['#6ee7a8', '#fb7185', '#34d399', '#f43f5e', '#a7f3d0'];
  for (let i = 0; i < 5; i++) {
    const ox = -12 + i * 6;
    const len = 56 + (i % 2) * 24 + sin(t * 3.6 + i) * 10;
    const tx = ox + sin(t * 3.2 + i * 1.1) * 14 + sway * 0.5;
    c.strokeStyle = INK; c.lineWidth = 8.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ox, 26); c.bezierCurveTo(ox - 6, 44, tx + 8, 28 + len * 0.6, tx, 26 + len); c.stroke();
    c.strokeStyle = tendCols[i]; c.lineWidth = 4.6; c.stroke();
  }
  // Pulsing stylized glowing heart core under chin (clear in front!)
  const beat = 1 + abs(sin(t * 5.6)) * 0.16;
  c.save(); c.translate(2, 46); c.scale(beat, beat);
  blob(c, 0, 0, 11.5, 13.5, '#f43f5e', 2.2);
  blob(c, -3, -4, 3.8, 3.8, '#fecdd3', 0);
  c.restore();

  // Ghostly pale floating head
  blob(c, 0, 0, 31, 30, '#cfe0d4', 2.4);
  makeScaryFace({ eyeCol: '#4dff98', socketCol: 'rgba(10,36,24,0.88)', mouthKind: 'fangs', bloodDrop: true, cracks: true })(c, { skin: '#cfe0d4' }, { emo: st.emo || 'angry', mouth: st.mouth || 0, t, seed: st.seed || 0 });
  // Messy crown hair framing face
  shape(c, '#1a1520', c => {
    c.moveTo(-31, 8); c.bezierCurveTo(-40, -34, 4, -46, 26, -24); c.bezierCurveTo(34, -12, 32, 0, 28, 6);
    c.lineTo(22, -16); c.lineTo(12, -10); c.lineTo(2, -20); c.lineTo(-10, -8); c.lineTo(-20, -16); c.closePath();
  }, 2.2);

  // Floating eerie green fireflies orbiting Ap
  for (let i = 0; i < 4; i++) {
    const a = t * 2.1 + i * (TAU / 4);
    blob(c, cos(a) * 48, 12 + sin(a) * 28, 3, 3, i % 2 ? '#86efac' : '#fda4af', 0);
  }
  c.restore();
}

// Custom tall gaunt sprite for iconic Cambodian ខ្មោចប្រេត (Preta / Hungry Ghost)!
function drawPretaSprite(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 1.15;
  const sw = sin(t * 1.6) * 4;
  c.save();
  c.fillStyle = 'rgba(16,12,24,0.28)';
  c.beginPath(); c.ellipse(0, 2, 26 * sc, 7 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);
  // Spindly tall legs
  for (const [hx, fx] of [[-7, -14], [8, 12]]) {
    limb(c, [[hx, -96], [hx + sin(t * 2 + hx) * 3, -46], [fx, -2]], 6.8, '#8a827c');
    blob(c, fx + 4, -1, 10, 5, '#6a625c', 2);
  }
  // Ragged dark loincloth + huge swollen Preta belly + hollow thin rib chest
  shape(c, '#2d2632', c => { c.moveTo(-17, -108); c.lineTo(18, -108); c.lineTo(22, -76); c.lineTo(-18, -80); c.closePath(); }, 2.2);
  blob(c, 3, -112, 27, 25, '#9d948c', 2.4);
  limb(c, [[0, -132], [0, -182]], 13, '#8f8780');
  // Exposed thin ribs
  c.strokeStyle = 'rgba(30,22,26,0.52)'; c.lineWidth = 2;
  for (const ry of [-168, -158, -148]) { c.beginPath(); c.moveTo(-7, ry); c.quadraticCurveTo(0, ry - 3, 7, ry); c.stroke(); }
  // Long thin hanging arms reaching forward hungrily
  limb(c, [[-6, -172], [-18, -124], [18, -108 + sw]], 5.5, '#877f78');
  limb(c, [[6, -172], [28, -128], [46, -114 - sw]], 5.5, '#989088');
  for (const [cx, cy] of [[18, -108 + sw], [46, -114 - sw]]) blob(c, cx, cy, 4.5, 4.5, '#989088', 1.8);
  // Gaunt skinny neck + iconic tall head with needle mouth & hollow glowing eyes
  limb(c, [[0, -182], [0, -210]], 6.5, '#938b84');
  c.save(); c.translate(2, -222 + sw * 0.3);
  blob(c, 0, 0, 22, 26, '#a49b92', 2.4);
  makeScaryFace({ eyeCol: '#fde047', socketCol: 'rgba(18,12,18,0.88)', socketSize: 6.5, mouthKind: 'needle', cracks: true })(c, { skin: '#a49b92' }, { emo: st.emo || 'sad', mouth: st.mouth || 0, t, seed: st.seed || 0 });
  // Sparse wispy hair tufts
  c.strokeStyle = '#282024'; c.lineWidth = 2.4;
  for (const a of [-12, -2, 8]) { c.beginPath(); c.moveTo(a, -22); c.quadraticCurveTo(a - 6, -36, a - 12 + sin(t * 3 + a) * 3, -38); c.stroke(); }
  c.restore();
  c.restore();
}

// =========================================================================
// 3. 18 NEW ICONIC SCARY CHARACTERS (8 Khmer + 10 Foreign / Classic)
// =========================================================================
export const SCARY_LOOKS_META = {
  // Khmer folklore (8)
  ap:          { km: 'អាប / កាសូ',         en: 'Krasue (Ap)',        origin: 'kh' },
  preta:       { km: 'ខ្មោចប្រេត',          en: 'Preta (Hungry Ghost)', origin: 'kh' },
  prey:        { km: 'ខ្មោចព្រាយ',          en: 'Prey Forest Spirit', origin: 'kh' },
  bananaghost: { km: 'នាងចេក (ខ្មោចដើមចេក)', en: 'Banana Tree Ghost',  origin: 'kh' },
  kanto_kh:    { km: 'ខ្មោចកន្ទោងខៀវ',      en: 'Kantoang Khiev Ghost', origin: 'kh' },
  sorcerer:    { km: 'គ្រូមន្តអាគមខ្មៅ',     en: 'Black Magic Sorcerer', origin: 'kh' },
  taihong:     { km: 'ខ្មោចតៃហោង',         en: 'Tai Hong Vengeful Spirit', origin: 'kh' },
  banyanghost: { km: 'វិញ្ញាណដើមជ្រៃ',      en: 'Banyan Tree Spirit', origin: 'kh' },
  // Foreign / classic horror (10)
  mummy:       { km: 'សាកសពម៉ាំមី',         en: 'Ancient Mummy',      origin: 'world' },
  mummy_queen: { km: 'ព្រះនាងម៉ាំមី',       en: 'Mummy Queen',        origin: 'world' },
  zombie:      { km: 'ខ្មោចហ្សុំប៊ី',       en: 'Zombie',             origin: 'world' },
  vampire:     { km: 'បិសាចជញ្ជក់ឈាម',     en: 'Dracula Vampire',    origin: 'world' },
  skeleton:    { km: 'គ្រោងឆ្អឹងខ្មោច',     en: 'Skeleton',           origin: 'world' },
  franken:     { km: 'ហ្វ្រែងខិនស្តាញ',     en: 'Frankenstein',       origin: 'world' },
  wellghost:   { km: 'ខ្មោចអណ្តូង (សាដាកូ)', en: 'Well Ghost',         origin: 'world' },
  clown_scary: { km: 'ត្លុកខ្មោច',          en: 'Creepy Clown',       origin: 'world' },
  ugly_witch:  { km: 'មេធ្មប់មុខអាក្រក់',   en: 'Ugly Hag Witch',     origin: 'world' },
  plague_doc:  { km: 'ពេទ្យមុខក្អែក',       en: 'Plague Doctor',      origin: 'world' },
};

export const SCARY_LOOK_KEYS = Object.keys(SCARY_LOOKS_META);
export const SCARY_PLACE_DICT = {
  cemetery:   'វាលផ្នូរខ្មោច',
  banyan:     'ដើមជ្រៃខ្មោច',
  bananatree: 'ចម្ការចេកយប់',
  crypt:      'ផ្នូរម៉ាំមីអេហ្ស៊ីប',
  asylum:     'មន្ទីរពេទ្យចាស់បោះបង់',
  well_yard:  'អណ្តូងបុរាណ',
  attic:      'ឡៅតឿងងឹត',
};
export const SCARY_INDOOR_PLACES = ['crypt', 'asylum', 'attic'];

function drawFloatingWisps(c, col, t, n = 3) {
  for (let i = 0; i < n; i++) {
    const a = t * 1.8 + i * (TAU / n);
    const wx = cos(a) * 44, wy = -102 + sin(a * 1.4) * 28;
    radGlow(c, wx, wy, 14, col);
    blob(c, wx, wy, 3.2, 3.2, '#fff', 0);
  }
}

export function registerScaryChars(LOOK, LOOK_KM) {
  Object.assign(LOOK, {
    ap: {
      skin: '#cfe0d4', hair: '#16121c', style: 'long', shirt: '#3a5248', pants: '#1f2e28', scale: 1.0, glow: 1, glowCol: 'rgba(92,255,156,.38)',
      _customSprite: drawApSprite,
    },
    preta: {
      skin: '#a49b92', hair: '#282024', style: 'bald', shirt: '#8f8780', pants: '#2d2632', scale: 1.15,
      _customSprite: drawPretaSprite,
    },
    prey: {
      skin: '#7e9482', hair: '#1a1f1c', style: 'long', shirt: '#2b3630', sleeve: 1, bottom: 'fade', pants: '#233029', scale: 1.04, glow: 1, glowCol: 'rgba(72,255,140,.34)',
      _scaryFace: makeScaryFace({ eyeCol: '#ff3434', socketCol: 'rgba(12,24,18,0.88)', mouthKind: 'fangs', cracks: true }),
      _backLayer(c, st) { drawFloatingWisps(c, 'rgba(72,255,140,0.42)', st.t, 4); },
    },
    bananaghost: {
      skin: '#d8e6dd', hair: '#18141c', style: 'long', shirt: '#eef2ea', sleeve: 1, bottom: 'fade', pants: '#34663c', scale: 0.96, glow: 1, glowCol: 'rgba(130,245,205,.38)',
      _scaryFace: makeScaryFace({ eyeCol: '#5eead4', socketCol: 'rgba(14,28,28,0.84)', mouthKind: 'cracked', tears: 'rgba(100,220,235,0.8)' }),
      _headLayer(c) { blob(c, -22, -20, 8, 8, '#e11d48', 1.6); blob(c, -22, -20, 3, 3, '#fde047', 0); },
    },
    kanto_kh: {
      skin: '#c4dcee', hair: '#1f2836', style: 'long', shirt: '#5b8aa8', sleeve: 1, bottom: 'fade', pants: '#355c78', scale: 0.95, glow: 1, glowCol: 'rgba(110,205,255,.42)',
      _scaryFace: makeScaryFace({ eyeCol: '#38bdf8', socketCol: 'rgba(10,24,42,0.88)', mouthKind: 'default', tears: 'rgba(120,210,255,0.8)' }),
      _backLayer(c, st) {
        // Floating glowing banana-leaf offering tray (កន្ទោង) beside spirit
        const ky = -84 + sin(st.t * 2.5) * 6;
        c.save(); c.translate(-46, ky);
        radGlow(c, 0, -6, 26, 'rgba(255,214,110,0.38)');
        shape(c, '#4c8e42', c => { c.moveTo(-14, 0); c.lineTo(14, 0); c.lineTo(18, -10); c.lineTo(-18, -10); c.closePath(); }, 1.6);
        limb(c, [[0, -10], [0, -22]], 3, '#fef3c7');
        blob(c, 0, -25, 3, 4.5, '#fbbf24', 0);
        c.restore();
      },
    },
    sorcerer: {
      skin: '#a97b62', hair: '#1d161c', style: 'short', shirt: '#2f1a38', sleeve: 1, bottom: 'sarong', pants: '#1f1224', krama: '#9e1c2c', scale: 1.02,
      _scaryFace: makeScaryFace({ eyeCol: '#fbbf24', socketCol: 'rgba(30,10,20,0.72)', mouthKind: 'fangs', yantra: true }),
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        for (let i = -2; i <= 2; i++) blob(c, i * 6.5, -45 + abs(i) * -2, 3.8, 3.8, '#efe8d6', 1.2);
        c.restore();
      },
      _backLayer(c, st) { drawFloatingWisps(c, 'rgba(248,113,113,0.42)', st.t, 3); },
    },
    taihong: {
      skin: '#948d92', hair: '#1a1218', style: 'spiky', shirt: '#d8d2cb', sleeve: 1, bottom: 'fade', pants: '#4f3a40', scale: 1.04, glow: 1, glowCol: 'rgba(255,80,80,.3)',
      _scaryFace: makeScaryFace({ eyeCol: '#ff2424', socketCol: 'rgba(20,6,12,0.9)', mouthKind: 'fangs', cracks: true, bloodDrop: true }),
      _backLayer(c, st) { drawFloatingWisps(c, 'rgba(239,68,68,0.36)', st.t, 3); },
    },
    banyanghost: {
      skin: '#6a5848', hair: '#2e3e28', style: 'long', shirt: '#4c3e32', sleeve: 1, bottom: 'fade', pants: '#2d4628', scale: 1.06, wide: 1.15,
      _scaryFace: makeScaryFace({ eyeCol: '#fbbf24', socketCol: 'rgba(20,12,6,0.9)', mouthKind: 'cracked', cracks: true }),
      _headLayer(c) {
        // Hanging banyan root horns + tied red spirit cloth
        for (const q of [-1, 1]) {
          limb(c, [[q * 16, -24], [q * 28, -50], [q * 36, -62]], 4.6, '#4c3a2c');
          limb(c, [[q * 24, -38], [q * 18, -54]], 3, '#3c2e22');
        }
        shape(c, '#c8343a', c => c.rect(-24, -18, 48, 6), 1.4);
      },
    },
    mummy: {
      skin: '#d9cca8', hair: '#b8a682', style: 'bald', shirt: '#d9cca8', sleeve: 1, pants: '#c4b48e', scale: 1.0,
      _scaryFace: makeScaryFace({ eyeCol: '#86efac', socketCol: 'rgba(18,12,14,0.88)', mouthKind: 'stitch' }),
      _frontLayer(c, st, hip, lean) { drawMummyWraps(c, st.t, hip, lean, '#e2d6b6', '#8f7d5b'); },
      _headLayer(c) { drawMummyHeadBandages(c, '#e2d6b6'); },
    },
    mummy_queen: {
      skin: '#dfd2b2', hair: '#2a2224', style: 'long', shirt: '#e6d8b8', sleeve: 1, bottom: 'sarong', pants: '#2b5e86', scale: 0.98,
      _scaryFace: makeScaryFace({ eyeCol: '#2dd4bf', socketCol: 'rgba(16,12,24,0.88)', mouthKind: 'cracked' }),
      _frontLayer(c, st, hip, lean) {
        drawMummyWraps(c, st.t, hip, lean, '#eadfc2', '#b8943e');
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#eab308', c => c.ellipse(0, -49, 17, 7, 0, 0, PI), 1.8);
        blob(c, 0, -47, 4, 4, '#0d9488', 1.2);
        c.restore();
      },
      _headLayer(c) {
        drawMummyHeadBandages(c, '#eadfc2');
        shape(c, '#eab308', c => { c.moveTo(-37, 10); c.lineTo(-32, -35); c.lineTo(32, -35); c.lineTo(37, 10); c.lineTo(24, 5); c.lineTo(22, -22); c.lineTo(-22, -22); c.lineTo(-24, 5); c.closePath(); }, 2);
        c.strokeStyle = '#1d4ed8'; c.lineWidth = 3.2;
        for (const gy of [-16, -4]) { c.beginPath(); c.moveTo(-32, gy); c.lineTo(-23, gy); c.moveTo(23, gy); c.lineTo(32, gy); c.stroke(); }
        blob(c, 1, -28, 4.5, 4.5, '#0d9488', 1.2);
      },
    },
    zombie: {
      skin: '#84a976', hair: '#2e3428', style: 'spiky', shirt: '#6a7882', sleeve: 1, pants: '#3c424c', scale: 1.0, stoop: 0.14,
      _scaryFace: makeScaryFace({ eyeCol: '#fef08a', socketCol: 'rgba(30,38,24,0.72)', mouthKind: 'stitch', stitches: true, bulgeOdd: true }),
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#424a52', c => { c.moveTo(-12, -2); c.lineTo(-4, -14); c.lineTo(6, -6); c.lineTo(14, -16); c.lineTo(16, 4); c.closePath(); }, 1.2);
        c.restore();
      },
    },
    vampire: {
      skin: '#e8e4ee', hair: '#16121e', style: 'short', shirt: '#2b2236', sleeve: 1, pants: '#1a1524', scale: 1.04,
      _scaryFace: makeScaryFace({ eyeCol: '#ff2438', socketCol: 'rgba(24,10,28,0.6)', mouthKind: 'fangs', bloodDrop: true }),
      _backLayer(c, st, hip, lean) {
        const sw = sin(st.t * 3) * 8;
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#161220', c => { c.moveTo(-16, -52); c.lineTo(14, -52); c.lineTo(36 + sw, 42); c.lineTo(12 + sw * 0.6, 30); c.lineTo(-4 + sw, 44); c.lineTo(-30 + sw, 38); c.closePath(); }, 2.2);
        // Dramatic flared Dracula collar behind pale head
        shape(c, '#181422', c => { c.moveTo(-24, -48); c.lineTo(-38, -90); c.lineTo(0, -64); c.lineTo(38, -90); c.lineTo(24, -48); c.closePath(); }, 2.2);
        shape(c, '#a81c2c', c => { c.moveTo(-20, -52); c.lineTo(-32, -83); c.lineTo(0, -61); c.lineTo(32, -83); c.lineTo(20, -52); c.closePath(); }, 1.2);
        c.restore();
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        blob(c, 2, -46, 4.8, 4.8, '#dc2626', 1.5);
        blob(c, 1, -47.5, 1.5, 1.5, '#fca5a5', 0);
        c.restore();
      },
    },
    skeleton: {
      skin: '#f0e8d4', hair: '#f0e8d4', style: 'bald', shirt: '#1c1622', sleeve: 1, pants: '#1c1622', scale: 1.0,
      _scaryFace: makeScaryFace({ eyeCol: '#fde047', socketCol: '#1b1420', socketSize: 8.2, mouthKind: 'skull', skullNose: true }),
      _frontLayer(c, st, hip, lean) { drawSkeletonTorso(c, hip, lean); },
    },
    franken: {
      skin: '#7fa870', hair: '#16141a', style: 'short', shirt: '#3a424c', sleeve: 1, pants: '#232830', scale: 1.18, wide: 1.24,
      _scaryFace: makeScaryFace({ eyeCol: '#d9f99d', socketCol: 'rgba(24,36,20,0.72)', mouthKind: 'stitch', stitches: true }),
      _headLayer(c) {
        // Flat top block + iconic iron neck bolts!
        shape(c, '#18141c', c => c.roundRect(-30, -34, 60, 16, 4), 2);
        for (const q of [-1, 1]) {
          shape(c, '#94a3b8', c => c.rect(q * 24 - 4, 18, 12, 7), 1.8);
          shape(c, '#cbd5e1', c => c.rect(q * 31 - 2, 16, 4, 11), 1.4);
        }
      },
    },
    wellghost: {
      skin: '#dde4ea', hair: '#14131c', style: 'long', shirt: '#f0f4f8', sleeve: 1, bottom: 'fade', pants: '#e2e8f0', scale: 0.96, glow: 1, glowCol: 'rgba(165,205,235,.34)',
      _scaryFace: makeScaryFace({ eyeCol: '#ef4444', socketCol: '#121018', mouthKind: 'cracked', bangsOver: true }),
      _backLayer(c, st) { drawFloatingWisps(c, 'rgba(180,220,255,0.38)', st.t, 3); },
    },
    clown_scary: {
      skin: '#f4f0ec', hair: '#e85d22', style: 'spiky', shirt: '#e6e2dc', sleeve: 1, pants: '#7c2d2d', scale: 1.04, wide: 1.08,
      _scaryFace: makeScaryFace({ eyeCol: '#facc15', socketCol: '#1a1420', socketSize: 8, mouthKind: 'clown_grin', noseCol: '#dc2626', cracks: true }),
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        for (const rx of [-14, -5, 5, 14]) blob(c, rx, -49, 6.5, 5, '#fef2f2', 1.5);
        for (const py of [-32, -18]) blob(c, 2, py, 4.5, 4.5, '#dc2626', 1.4);
        c.restore();
      },
    },
    ugly_witch: {
      skin: '#7c9a5e', hair: '#4a5548', style: 'long', shirt: '#2b1c36', sleeve: 1, bottom: 'sarong', pants: '#1c1424', scale: 0.96, stoop: 0.16,
      _scaryFace: makeScaryFace({ eyeCol: '#facc15', socketCol: 'rgba(26,20,18,0.72)', mouthKind: 'snaggle', hookNose: true, warts: true }),
      _headLayer(c) {
        shape(c, '#1c1226', c => { c.moveTo(-42, -17); c.lineTo(44, -17); c.lineTo(0, -28); c.closePath(); }, 2.2);
        shape(c, '#2c1c3c', c => { c.moveTo(-24, -19); c.quadraticCurveTo(-8, -74, 16, -86); c.quadraticCurveTo(10, -42, 24, -19); c.closePath(); }, 2.2);
        shape(c, '#facc15', c => c.rect(-4, -27, 10, 7), 1.4);
      },
    },
    plague_doc: {
      skin: '#2d282e', hair: '#1c1820', style: 'short', shirt: '#201c24', sleeve: 1, bottom: 'sarong', pants: '#14121a', scale: 1.04,
      _scaryFace: () => {},
      _headLayer(c) {
        drawPlagueMask(c);
        shape(c, '#18141c', c => { c.moveTo(-40, -18); c.lineTo(42, -18); c.lineTo(0, -27); c.closePath(); }, 2.2);
        shape(c, '#221c28', c => c.roundRect(-20, -48, 40, 28, 6), 2.2);
      },
    },
  });

  if (LOOK_KM) {
    for (const [k, m] of Object.entries(SCARY_LOOKS_META)) LOOK_KM[k] = m.km;
  }
}

// =========================================================================
// 4. AUTOMATIC HORROR UPGRADES FOR 150+ EXISTING WORLD PACK CHARACTERS!
// =========================================================================
export function getScarySpecUpgrade(spec) {
  const k = String(spec?.key || '').toLowerCase();
  const arch = String(spec?.arch || '').toLowerCase();
  const tag = arch || k;

  if (/mummy|dpharaoh|g_sand/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#5eead4', socketCol: 'rgba(18,12,18,0.88)', mouthKind: 'stitch' }),
      frontLayer: (c, st, hip, lean) => drawMummyWraps(c, st.t, hip, lean, '#e2d6b6', '#8f7d5b'),
      headLayer: c => drawMummyHeadBandages(c, '#e2d6b6'),
    };
  }
  if (/zombie|zom_|ghoul/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#fef08a', socketCol: 'rgba(26,34,22,0.72)', mouthKind: 'stitch', stitches: true, bulgeOdd: true }),
    };
  }
  if (/vampire|batcnt/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#ff2438', socketCol: 'rgba(24,10,26,0.6)', mouthKind: 'fangs', bloodDrop: true }),
      frontLayer: (c, st, hip, lean) => drawVampireCollar(c, hip, lean),
    };
  }
  if (/g_doll/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#fff', socketCol: '#1e1420', mouthKind: 'cracked', cracks: true, buttonEyes: true }),
    };
  }
  if (/ghost_kh|ghost_banana|ghost_bride|banshee|g_bansh|mirrorg|riversp/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#7dd3fc', socketCol: 'rgba(12,20,32,0.86)', mouthKind: 'cracked', tears: 'rgba(125,211,252,0.75)' }),
    };
  }
  if (/skull_knight|ashrev|g_sk_k|g_sk_f|reaper/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#ff4838', socketCol: '#18101c', socketSize: 8, mouthKind: 'skull', skullNose: true }),
    };
  }
  if (/dark_witch|venom/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#a3e635', socketCol: 'rgba(22,12,30,0.72)', mouthKind: 'snaggle', hookNose: true, warts: true }),
    };
  }
  if (/jiangshi|g_jiang/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#f87171', socketCol: 'rgba(20,16,32,0.86)', mouthKind: 'fangs' }),
    };
  }
  if (/werewolf|g_wolf/.test(tag)) {
    return {
      scaryFace: makeScaryFace({ eyeCol: '#facc15', socketCol: 'rgba(20,12,12,0.7)', mouthKind: 'fangs', cracks: true }),
    };
  }
  return null;
}

// =========================================================================
// 5. 7 NEW DETAILED SCARY / HAUNTED SCENES (Zero shadowBlur!)
// =========================================================================
function drawCobweb(c, x, y, r, sx = 1, sy = 1) {
  c.save(); c.translate(x, y); c.scale(sx, sy);
  c.strokeStyle = 'rgba(230,235,245,0.28)'; c.lineWidth = 1.4;
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (PI / 2);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * r, sin(a) * r); c.stroke();
  }
  for (const k of [0.3, 0.55, 0.8]) {
    c.beginPath(); c.arc(0, 0, r * k, 0, PI / 2); c.stroke();
  }
  c.restore();
}

function drawScaryMoonSky(c, S, top = '#0a0c1e', mid = '#1c2448', bot = '#3a4a68', moonCol = '#e2ecff') {
  c.fillStyle = gradV(c, 0, S.h + 24 * S.u, [top, mid, bot]);
  c.fillRect(0, 0, S.W, S.H);
  const r = rng(S.seed + 77);
  c.fillStyle = '#fff';
  for (let i = 0; i < 65; i++) {
    c.globalAlpha = 0.25 + r() * 0.7;
    c.beginPath(); c.arc(r() * S.W, r() * S.h * 0.82, (0.8 + r() * 1.4) * S.u, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  const mx = S.W * 0.74, my = S.h * 0.28, mr = 46 * S.u;
  radGlow(c, mx, my, mr * 3.4, 'rgba(205,225,255,0.28)');
  blob(c, mx, my, mr, mr, moonCol, 0);
  blob(c, mx - mr * 0.22, my + mr * 0.14, mr * 0.16, mr * 0.14, 'rgba(130,150,185,0.24)', 0);
  // Creepy silhouette clouds drifting past moon
  c.fillStyle = 'rgba(20,24,42,0.52)';
  for (const [cx, cy, rw] of [[0.2, 0.36, 95], [0.68, 0.32, 110]]) {
    const ox = sin(S.t * 0.12 + cx * 9) * 18 * S.u;
    c.beginPath(); c.ellipse(S.W * cx + ox, S.h * cy, rw * S.u, 16 * S.u, 0, 0, TAU); c.fill();
  }
}

function drawBatFlock(c, S, n = 4) {
  c.fillStyle = '#0e0c18';
  for (let i = 0; i < n; i++) {
    const k = (S.t * (0.09 + i * 0.02) + i * 0.27) % 1.2 - 0.1;
    const x = k * S.W, y = S.h * (0.2 + (i % 3) * 0.14) + sin(S.t * 3 + i * 2) * 14 * S.u;
    const f = sin(S.t * 14 + i * 1.7) * 7 * S.u;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x - 10 * S.u, y - 9 * S.u + f, x - 20 * S.u, y + f);
    c.quadraticCurveTo(x - 8 * S.u, y + 4 * S.u, x, y + 3 * S.u);
    c.quadraticCurveTo(x + 8 * S.u, y + 4 * S.u, x + 20 * S.u, y + f);
    c.quadraticCurveTo(x + 10 * S.u, y - 9 * S.u + f, x, y);
    c.fill();
  }
}

function drawFogBank(c, S, y0, col = 'rgba(180,210,225,0.20)') {
  const zero = col.replace(/[\d.]+\)$/, '0)');
  for (let i = 0; i < 3; i++) {
    const ox = sin(S.t * (0.22 + i * 0.08) + i * 2.3) * 55 * S.u;
    const cx = S.W * (0.18 + i * 0.32) + ox, cy = y0 + i * 12 * S.u;
    const rx = 290 * S.u, ry = (42 + i * 8) * S.u;
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, col); g.addColorStop(1, zero);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill();
    c.restore();
  }
}

function drawStupa(c, x, y, s, col = '#6f6c78') {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, shade(col, -0.15), c => c.rect(-36, -18, 72, 18), 2);
  shape(c, col, c => c.rect(-26, -78, 52, 60), 2);
  shape(c, '#1c1824', c => { c.moveTo(-9, -22); c.lineTo(-9, -52); c.quadraticCurveTo(0, -64, 9, -52); c.lineTo(9, -22); c.closePath(); }, 1.6);
  shape(c, shade(col, 0.06), c => { c.moveTo(-30, -78); c.lineTo(-8, -138); c.lineTo(0, -172); c.lineTo(8, -138); c.lineTo(30, -78); c.closePath(); }, 2);
  c.restore();
}

function drawTombstone(c, x, y, s, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  shape(c, '#6a6875', c => { c.moveTo(-20, 0); c.lineTo(-20, -42); c.quadraticCurveTo(0, -66, 20, -42); c.lineTo(20, 0); c.closePath(); }, 2.2);
  c.strokeStyle = 'rgba(30,26,36,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, -42); c.lineTo(0, -24); c.moveTo(-8, -35); c.lineTo(8, -35); c.stroke();
  c.restore();
}

export function registerScaryPlaces(SETS, INDOOR) {
  Object.assign(SETS, {
    // 1. Moonlit Cemetery (Khmer stupas + crooked tombstones + iron fence + glowing candles)
    cemetery: {
      back(c, S) {
        drawScaryMoonSky(c, S, '#08091a', '#1b2042', '#3a3f62');
        // Rolling foggy hills
        c.fillStyle = '#1b1d30';
        c.beginPath(); c.moveTo(0, S.H);
        for (let x = 0; x <= S.W; x += 24) c.lineTo(x, S.h - (sin(x / S.W * 5.2) * 34 + 48) * S.u);
        c.lineTo(S.W, S.H); c.fill();
        // Ground
        c.fillStyle = gradV(c, S.h, S.H, ['#2b342c', '#181e1c']);
        c.fillRect(0, S.h, S.W, S.H - S.h);
        // Crooked wrought-iron spiked fence
        c.strokeStyle = '#1c1a26'; c.lineWidth = 3 * S.u;
        c.beginPath(); c.moveTo(0, S.h + 12 * S.u); c.lineTo(S.W, S.h + 12 * S.u); c.stroke();
        for (let x = 20 * S.u; x < S.W; x += 32 * S.u) {
          c.beginPath(); c.moveTo(x, S.h + 26 * S.u); c.lineTo(x, S.h - 24 * S.u); c.stroke();
        }
        // Cambodian stupas & western tombstones
        drawStupa(c, S.W * 0.22, S.h + 44 * S.u, S.u * 0.95);
        drawStupa(c, S.W * 0.78, S.h + 42 * S.u, S.u * 1.15, '#5f5c6c');
        drawTombstone(c, S.W * 0.4, S.h + 52 * S.u, S.u * 0.95, -0.09);
        drawTombstone(c, S.W * 0.56, S.h + 48 * S.u, S.u * 0.85, 0.08);
        drawTombstone(c, S.W * 0.89, S.h + 62 * S.u, S.u * 0.8, -0.14);
        // Dead gnarled tree framing left
        c.save(); c.translate(S.W * 0.06, S.h + 58 * S.u); c.scale(S.u * 1.25, S.u * 1.25);
        limb(c, [[0, 0], [8, -110], [-12, -190]], 16, '#261e26');
        limb(c, [[4, -95], [52, -148], [88, -156]], 8, '#261e26');
        limb(c, [[-6, -135], [-46, -175]], 7, '#261e26');
        c.restore();
      },
      live(c, S) {
        drawBatFlock(c, S, 4);
        drawFogBank(c, S, S.g - 18 * S.u, 'rgba(165,195,220,0.2)');
        for (const px of [0.22, 0.78]) {
          radGlow(c, S.W * px, S.h + 20 * S.u, 32 * S.u, `rgba(255,195,90,${0.32 + sin(S.t * 6 + px * 9) * 0.08})`);
        }
      },
    },

    // 2. Haunted Banyan Tree (ដើមជ្រៃខ្មោច + spirit shrine + hanging aerial roots & red/white cloth!)
    banyan: {
      back(c, S) {
        drawScaryMoonSky(c, S, '#080e1a', '#162c32', '#284a40', '#ecffd8');
        c.fillStyle = gradV(c, S.h, S.H, ['#263a28', '#152016']);
        c.fillRect(0, S.h, S.W, S.H - S.h);
        // Giant ancient banyan canopy & gnarled trunk
        const tx = S.W * 0.5, ty = S.h + 44 * S.u;
        shape(c, '#3a2b26', c => {
          c.moveTo(tx - 120 * S.u, ty); c.quadraticCurveTo(tx - 62 * S.u, ty - 110 * S.u, tx - 56 * S.u, ty - 250 * S.u);
          c.lineTo(tx + 56 * S.u, ty - 250 * S.u);
          c.quadraticCurveTo(tx + 68 * S.u, ty - 108 * S.u, tx + 130 * S.u, ty); c.closePath();
        }, 3 * S.u);
        // Sweeping crown foliage
        for (const [ox, oy, rx, ry, col] of [[-170, -260, 120, 62, '#1d3826'], [160, -250, 130, 66, '#1a3222'], [0, -295, 195, 84, '#24462f']]) {
          blob(c, tx + ox * S.u, ty + oy * S.u, rx * S.u, ry * S.u, col, 2.5 * S.u);
        }
        // Hanging aerial banyan roots
        c.strokeStyle = '#332622'; c.lineWidth = 5 * S.u; c.lineCap = 'round';
        for (let i = -5; i <= 5; i++) {
          const rx = tx + i * 44 * S.u;
          c.beginPath(); c.moveTo(rx, ty - 235 * S.u); c.quadraticCurveTo(rx + sin(i * 2) * 14 * S.u, ty - 120 * S.u, rx + (i % 2 ? -8 : 8) * S.u, ty - 12 * S.u); c.stroke();
        }
        // Tied Khmer sacred/spirit cloth ribbons (ក្រណាត់ក្រហម-ស) wrapped snug to banyan trunk with hanging bow tails!
        shape(c, '#b91c1c', c => {
          c.moveTo(tx - 84 * S.u, ty - 110 * S.u); c.quadraticCurveTo(tx, ty - 98 * S.u, tx + 84 * S.u, ty - 110 * S.u);
          c.lineTo(tx + 88 * S.u, ty - 95 * S.u); c.quadraticCurveTo(tx, ty - 84 * S.u, tx - 88 * S.u, ty - 95 * S.u); c.closePath();
        }, 2 * S.u);
        shape(c, '#e5e7eb', c => {
          c.moveTo(tx - 86 * S.u, ty - 95 * S.u); c.quadraticCurveTo(tx, ty - 84 * S.u, tx + 86 * S.u, ty - 95 * S.u);
          c.lineTo(tx + 89 * S.u, ty - 86 * S.u); c.quadraticCurveTo(tx, ty - 76 * S.u, tx - 89 * S.u, ty - 86 * S.u); c.closePath();
        }, 1.6 * S.u);
        // Hanging tied knot tails fluttering gently down the trunk
        shape(c, '#dc2626', c => { c.moveTo(tx - 8 * S.u, ty - 90 * S.u); c.lineTo(tx - 16 * S.u, ty - 48 * S.u); c.lineTo(tx - 4 * S.u, ty - 54 * S.u); c.lineTo(tx + 2 * S.u, ty - 88 * S.u); c.closePath(); }, 1.6 * S.u);
        shape(c, '#e5e7eb', c => { c.moveTo(tx + 4 * S.u, ty - 88 * S.u); c.lineTo(tx + 18 * S.u, ty - 44 * S.u); c.lineTo(tx + 6 * S.u, ty - 52 * S.u); c.lineTo(tx, ty - 86 * S.u); c.closePath(); }, 1.4 * S.u);
        blob(c, tx, ty - 92 * S.u, 8 * S.u, 7 * S.u, '#b91c1c', 1.6 * S.u);
        // Spirit Shrine (រានទេវតា / ខ្ទមអ្នកតា)
        const sx = S.W * 0.8, sy = S.h + 52 * S.u;
        limb(c, [[sx, sy], [sx, sy - 70 * S.u]], 8 * S.u, '#6e4c36');
        shape(c, '#8c5634', c => c.rect(sx - 34 * S.u, sy - 110 * S.u, 68 * S.u, 42 * S.u), 2.2 * S.u);
        shape(c, '#c9973e', c => { c.moveTo(sx - 44 * S.u, sy - 110 * S.u); c.lineTo(sx, sy - 150 * S.u); c.lineTo(sx + 44 * S.u, sy - 110 * S.u); c.closePath(); }, 2.2 * S.u);
      },
      live(c, S) {
        radGlow(c, S.W * 0.8, S.h - 46 * S.u, 58 * S.u, `rgba(255,180,80,${0.4 + sin(S.t * 7) * 0.08})`);
        drawFogBank(c, S, S.g - 16 * S.u, 'rgba(130,220,170,0.16)');
        // Eerie floating green wisps around banyan roots
        for (let i = 0; i < 6; i++) {
          const x = S.W * (0.2 + i * 0.12) + sin(S.t * 0.9 + i * 2) * 24 * S.u;
          const y = S.h + (10 - (i % 3) * 48) * S.u + cos(S.t * 1.4 + i) * 14 * S.u;
          radGlow(c, x, y, 16 * S.u, 'rgba(120,255,165,0.45)');
        }
      },
    },

    // 3. Midnight Banana Grove (ចម្ការចេកយប់ — iconic Khmer Ap / Banana Ghost setting!)
    bananatree: {
      back(c, S) {
        drawScaryMoonSky(c, S, '#061218', '#143038', '#2a504e', '#f0ffd8');
        c.fillStyle = gradV(c, S.h, S.H, ['#243e28', '#14241a']);
        c.fillRect(0, S.h, S.W, S.H - S.h);
        // Silhouetted banana grove stalks & ragged giant fronds
        const xs = [0.06, 0.18, 0.34, 0.68, 0.82, 0.94];
        xs.forEach((px, i) => {
          const x = S.W * px, y = S.h + (36 + (i % 2) * 22) * S.u, sc = (0.9 + (i % 3) * 0.18) * S.u;
          c.save(); c.translate(x, y); c.scale(sc, sc);
          limb(c, [[0, 0], [sin(i * 3) * 6, -180]], 16, '#2e4a2e');
          for (let f = 0; f < 5; f++) {
            const a = -PI * 0.9 + f * 0.45;
            c.save(); c.translate(0, -172); c.rotate(a);
            shape(c, f % 2 ? '#234224' : '#325a2e', c => {
              c.moveTo(0, 0); c.quadraticCurveTo(54, -28, 118, 12); c.lineTo(100, 14); c.lineTo(86, 2); c.lineTo(72, 16); c.quadraticCurveTo(32, 6, 0, 0);
            }, 2);
            c.restore();
          }
          c.restore();
        });
        // Banana-leaf offering tray (កន្ទោង) with flickering candle
        const kx = S.W * 0.5, ky = S.h + 52 * S.u;
        shape(c, '#3e783a', c => { c.moveTo(kx - 28 * S.u, ky); c.lineTo(kx + 28 * S.u, ky); c.lineTo(kx + 34 * S.u, ky - 14 * S.u); c.lineTo(kx - 34 * S.u, ky - 14 * S.u); c.closePath(); }, 2 * S.u);
      },
      live(c, S) {
        drawFogBank(c, S, S.g - 14 * S.u, 'rgba(135,215,180,0.2)');
        radGlow(c, S.W * 0.5, S.h + 32 * S.u, 52 * S.u, `rgba(255,205,105,${0.36 + sin(S.t * 8) * 0.08})`);
        drawBatFlock(c, S, 3);
      },
    },

    // 4. Egyptian Mummy Crypt (ផ្នូរម៉ាំមីអេហ្ស៊ីប — indoor)
    crypt: {
      back(c, S) {
        S.f = S.g - 44 * S.u;
        c.fillStyle = gradV(c, 0, S.f, ['#2a1f18', '#523e2c', '#3c2c20']);
        c.fillRect(0, 0, S.W, S.f);
        c.fillStyle = gradV(c, S.f, S.H, ['#6e5238', '#3c2b1e']);
        c.fillRect(0, S.f, S.W, S.H - S.f);
        // Stone block seams
        c.strokeStyle = 'rgba(20,12,8,0.34)'; c.lineWidth = 2 * S.u;
        for (let y = 0; y < S.f; y += 54 * S.u) { c.beginPath(); c.moveTo(0, y); c.lineTo(S.W, y); c.stroke(); }
        // Carved Egyptian columns
        for (const px of [0.14, 0.86]) {
          const x = S.W * px;
          shape(c, '#8c6d48', c => c.rect(x - 36 * S.u, 0, 72 * S.u, S.f), 2.6 * S.u);
          c.fillStyle = '#d4aa48';
          for (let hy = 60 * S.u; hy < S.f - 40 * S.u; hy += 48 * S.u) c.fillRect(x - 16 * S.u, hy, 32 * S.u, 10 * S.u);
        }
        // Golden Sarcophagus standing slightly ajar in back center
        const sx = S.W * 0.5, sy = S.f + 4 * S.u;
        shape(c, '#1c1824', c => c.roundRect(sx - 44 * S.u, sy - 196 * S.u, 88 * S.u, 196 * S.u, 26 * S.u), 3 * S.u);
        shape(c, '#d9a438', c => {
          c.moveTo(sx - 40 * S.u, sy); c.lineTo(sx - 44 * S.u, sy - 150 * S.u);
          c.quadraticCurveTo(sx, sy - 208 * S.u, sx + 44 * S.u, sy - 150 * S.u); c.lineTo(sx + 40 * S.u, sy); c.closePath();
        }, 2.6 * S.u);
        c.strokeStyle = '#1d4ed8'; c.lineWidth = 6 * S.u;
        for (const ry of [-128, -94, -60]) { c.beginPath(); c.moveTo(sx - 34 * S.u, sy + ry * S.u); c.lineTo(sx + 34 * S.u, sy + ry * S.u); c.stroke(); }
        // Carved Pharaoh face mask & emerald eye glint atop golden sarcophagus
        blob(c, sx, sy - 162 * S.u, 19 * S.u, 18 * S.u, '#facc15', 2 * S.u);
        c.fillStyle = '#0f172a';
        for (const ex of [-7, 7]) { c.beginPath(); c.ellipse(sx + ex * S.u, sy - 164 * S.u, 4.2 * S.u, 2.2 * S.u, 0, 0, TAU); c.fill(); }
        c.fillStyle = '#0d9488'; c.fillRect(sx - 3.5 * S.u, sy - 148 * S.u, 7 * S.u, 14 * S.u);
        drawCobweb(c, 0, 0, 110 * S.u, 1, 1);
        drawCobweb(c, S.W, 0, 110 * S.u, -1, 1);
      },
      live(c, S) {
        S.f = S.f ?? (S.g - 44 * S.u);
        for (const px of [0.30, 0.70]) {
          radGlow(c, S.W * px, S.f - 140 * S.u, 96 * S.u, `rgba(255,175,65,${0.44 + sin(S.t * 9 + px * 11) * 0.08})`);
          blob(c, S.W * px, S.f - 142 * S.u, 9 * S.u, 16 * S.u, '#fb923c', 0);
        }
        radGlow(c, S.W * 0.5, S.f - 120 * S.u, 80 * S.u, `rgba(94,234,212,${0.22 + sin(S.t * 2.5) * 0.05})`);
      },
    },

    // 5. Abandoned Asylum Hallway (មន្ទីរពេទ្យចាស់បោះបង់ — indoor)
    asylum: {
      back(c, S) {
        S.f = S.g - 44 * S.u;
        c.fillStyle = gradV(c, 0, S.f, ['#2e4648', '#446060', '#2a3a3c']);
        c.fillRect(0, 0, S.W, S.f);
        // Grimy wainscot lower wall
        c.fillStyle = '#243436'; c.fillRect(0, S.f - 108 * S.u, S.W, 108 * S.u);
        // Cracked checkered floor tiles
        c.fillStyle = '#364444'; c.fillRect(0, S.f, S.W, S.H - S.f);
        c.fillStyle = '#1f2b2b';
        for (let i = 0; i < 10; i++) if (i % 2 === 0) c.fillRect(i * (S.W / 10), S.f, S.W / 10, S.H - S.f);
        // Barred window with cool moonlight shaft angling across hospital floor
        const wx = S.W * 0.5 - 88 * S.u, wy = S.f - 256 * S.u, ww = 176 * S.u, wh = 128 * S.u;
        shape(c, '#1c2b3e', c => c.rect(wx, wy, ww, wh), 4 * S.u);
        blob(c, wx + ww * 0.65, wy + wh * 0.35, 22 * S.u, 22 * S.u, '#dceaff', 0);
        c.strokeStyle = '#161e20'; c.lineWidth = 4 * S.u;
        for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(wx + ww * (i / 5), wy); c.lineTo(wx + ww * (i / 5), wy + wh); c.stroke(); }
        const beam = c.createLinearGradient(0, wy + wh, 0, S.H);
        beam.addColorStop(0, 'rgba(185,225,255,0.16)'); beam.addColorStop(1, 'rgba(185,225,255,0)');
        c.fillStyle = beam;
        c.beginPath(); c.moveTo(wx, wy + wh); c.lineTo(wx + ww, wy + wh); c.lineTo(wx + ww + 95 * S.u, S.H); c.lineTo(wx - 45 * S.u, S.H); c.closePath(); c.fill();
        // Wall crack line + baseboard seam
        c.strokeStyle = 'rgba(18,28,28,0.45)'; c.lineWidth = 2 * S.u;
        c.beginPath(); c.moveTo(wx - 46 * S.u, wy + 18 * S.u); c.lineTo(wx - 28 * S.u, wy + 68 * S.u); c.lineTo(wx - 42 * S.u, wy + 108 * S.u); c.stroke();
        c.fillStyle = '#1a2626'; c.fillRect(0, S.f - 10 * S.u, S.W, 10 * S.u);
        drawCobweb(c, 0, 0, 96 * S.u, 1, 1);
      },
      live(c, S) {
        const flick = sin(S.t * 17) * sin(S.t * 4.3) > 0.25 ? 0.55 : 0.14;
        shape(c, `rgba(200,255,245,${flick + 0.25})`, c => c.rect(S.W * 0.36, 16 * S.u, S.W * 0.28, 12 * S.u), 0);
        radGlow(c, S.W * 0.5, 42 * S.u, 210 * S.u, `rgba(175,245,235,${flick * 0.45})`);
      },
    },

    // 6. Haunted Stone Well Yard (អណ្តូងបុរាណកណ្តាលយប់ — Sadako / wellghost!)
    well_yard: {
      back(c, S) {
        drawScaryMoonSky(c, S, '#081020', '#182848', '#2d465c');
        c.fillStyle = gradV(c, S.h, S.H, ['#2d4034', '#16221c']);
        c.fillRect(0, S.h, S.W, S.H - S.h);
        // Crooked bamboo fence
        c.strokeStyle = '#382f28'; c.lineWidth = 5 * S.u;
        for (let x = 28 * S.u; x < S.W; x += 48 * S.u) {
          c.beginPath(); c.moveTo(x, S.h + 18 * S.u); c.lineTo(x + (x % 3 - 1) * 4 * S.u, S.h - 46 * S.u); c.stroke();
        }
        // Central mossy circular stone well + overhanging roof crossbeam
        const wx = S.W * 0.5, wy = S.h + 44 * S.u;
        limb(c, [[wx - 68 * S.u, wy], [wx - 68 * S.u, wy - 160 * S.u]], 9 * S.u, '#3a2b24');
        limb(c, [[wx + 68 * S.u, wy], [wx + 68 * S.u, wy - 160 * S.u]], 9 * S.u, '#3a2b24');
        limb(c, [[wx - 82 * S.u, wy - 158 * S.u], [wx + 82 * S.u, wy - 158 * S.u]], 10 * S.u, '#3a2b24');
        limb(c, [[wx, wy - 158 * S.u], [wx, wy - 56 * S.u]], 3 * S.u, '#9c8664');
        shape(c, '#585c68', c => c.rect(wx - 74 * S.u, wy - 64 * S.u, 148 * S.u, 64 * S.u), 2.8 * S.u);
        blob(c, wx, wy - 64 * S.u, 76 * S.u, 14 * S.u, '#0d1422', 2.4 * S.u);
      },
      live(c, S) {
        drawFogBank(c, S, S.h - 24 * S.u, 'rgba(180,220,245,0.22)');
        drawFogBank(c, S, S.g - 10 * S.u, 'rgba(165,205,235,0.18)');
        drawBatFlock(c, S, 3);
      },
    },

    // 7. Dark Haunted Attic (ឡៅតឿងងឹត — indoor)
    attic: {
      back(c, S) {
        S.f = S.g - 44 * S.u;
        c.fillStyle = gradV(c, 0, S.f, ['#1c141c', '#342428', '#22181c']);
        c.fillRect(0, 0, S.W, S.f);
        // Sloped wooden ceiling rafters
        c.strokeStyle = '#181012'; c.lineWidth = 14 * S.u;
        c.beginPath(); c.moveTo(0, 120 * S.u); c.lineTo(S.W * 0.5, -10); c.lineTo(S.W, 120 * S.u); c.stroke();
        // Dusty floor planks + seam lines
        c.fillStyle = gradV(c, S.f, S.H, ['#4a3428', '#261a14']);
        c.fillRect(0, S.f, S.W, S.H - S.f);
        c.strokeStyle = 'rgba(18,10,8,0.42)'; c.lineWidth = 1.8 * S.u;
        for (let py = S.f + 22 * S.u; py < S.H; py += 26 * S.u) { c.beginPath(); c.moveTo(0, py); c.lineTo(S.W, py); c.stroke(); }
        // Cracked antique standing mirror
        const mx = S.W * 0.72, my = S.f;
        shape(c, '#5c3c28', c => c.roundRect(mx - 40 * S.u, my - 178 * S.u, 80 * S.u, 178 * S.u, 36 * S.u), 2.6 * S.u);
        shape(c, '#46586e', c => c.roundRect(mx - 30 * S.u, my - 166 * S.u, 60 * S.u, 152 * S.u, 28 * S.u), 1.8 * S.u);
        c.strokeStyle = 'rgba(220,235,255,0.5)'; c.lineWidth = 1.6 * S.u;
        c.beginPath(); c.moveTo(mx - 22 * S.u, my - 120 * S.u); c.lineTo(mx + 6 * S.u, my - 92 * S.u); c.lineTo(mx + 22 * S.u, my - 64 * S.u); c.stroke();
        drawCobweb(c, 0, 0, 125 * S.u, 1, 1);
        drawCobweb(c, S.W, 0, 125 * S.u, -1, 1);
      },
      live(c, S) {
        const sw = sin(S.t * 1.4) * 18 * S.u;
        const bx = S.W * 0.5 + sw, by = 112 * S.u;
        // Soft warm lightbulb cone illuminating floorboards
        const cone = c.createLinearGradient(0, by, 0, S.H);
        cone.addColorStop(0, `rgba(255,214,120,${0.18 + sin(S.t * 12) * 0.03})`); cone.addColorStop(1, 'rgba(255,214,120,0)');
        c.fillStyle = cone;
        c.beginPath(); c.moveTo(bx - 18 * S.u, by + 10 * S.u); c.lineTo(bx + 18 * S.u, by + 10 * S.u); c.lineTo(bx + 220 * S.u, S.H); c.lineTo(bx - 220 * S.u, S.H); c.closePath(); c.fill();
        c.strokeStyle = '#18141c'; c.lineWidth = 2.6 * S.u;
        c.beginPath(); c.moveTo(S.W * 0.5, 0); c.lineTo(bx, by); c.stroke();
        radGlow(c, bx, by + 6 * S.u, 175 * S.u, `rgba(255,214,120,${0.32 + sin(S.t * 12) * 0.04})`);
        blob(c, bx, by + 6 * S.u, 8 * S.u, 10 * S.u, '#fff6c4', 1.5 * S.u);
      },
    },
  });

  for (const k of SCARY_INDOOR_PLACES) INDOOR.add(k);
}

let scaryInstalled = false;
export function installScaryHorrorPack({ SETS, INDOOR, LOOK, LOOK_KM, ROOM, DOOR, INSIDE, PLACE }) {
  if (scaryInstalled) return;
  scaryInstalled = true;
  registerScaryChars(LOOK, LOOK_KM);
  registerScaryPlaces(SETS, INDOOR);
  if (ROOM && DOOR && INSIDE) {
    for (const k of SCARY_INDOOR_PLACES) {
      ROOM.add(k);
      INSIDE.add(k);
      DOOR[k] = k === 'crypt' ? 'ruins' : 'cemetery';
    }
  }
  if (PLACE) {
    // Insert specific horror places at the front so e.g. ចម្ការចេក beats generic ចម្ការ (garden)
    // and មន្ទីរពេទ្យចាស់ beats generic មន្ទីរពេទ្យ (hospital).
    PLACE.unshift(
      [/វាលផ្នូរ|ទីបញ្ចុះសព|កន្លែងកប់សព|ចេតិយ|\bcemetery\b|\bgraveyard\b/i, 'cemetery'],
      [/ដើមជ្រៃ|រានទេវតា|ខ្ទមអ្នកតា|\bbanyan\b/i, 'banyan'],
      [/ចម្ការចេក|ដើមចេក|banana grove/i, 'bananatree'],
      [/ផ្នូរម៉ាំមី|ផ្នូរអេហ្ស៊ីប|\bcrypt\b|\bmummy tomb\b|\btomb\b/i, 'crypt'],
      [/មន្ទីរពេទ្យចាស់|\basylum\b|abandoned hospital/i, 'asylum'],
      [/អណ្តូងបុរាណ|អណ្ដូងខ្មោច|haunted well/i, 'well_yard'],
      [/ឡៅតឿ|\battic\b/i, 'attic'],
    );
  }
}
