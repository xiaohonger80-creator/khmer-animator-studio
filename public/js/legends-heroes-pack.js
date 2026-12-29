// Legends, Dragons, Kaiju Titans & Famous Inspired Superheroes Pack (24 Ultra-Detailed Characters):
//   - 4 Dragons (Asian Jade Dragon, 7-Headed Khmer Naga, European Fire Dragon, Frost Dragon)
//   - 4 Mythical Beasts (Golden Phoenix, Winged Unicorn, Griffin, Nine-Tailed Kitsune)
//   - 2 Kaiju Titans (King Kong, Godzilla with pulsing atomic cyan dorsal plates & breath!)
//   - 7 Marvel-Inspired Heroes (Armored Tech, Shield Soldier, Web Slinger, Thunder God, Green Titan, Panther King, Mystic Sorcerer)
//   - 5 DC-Inspired Heroes (Dark Knight, Man of Steel, Amazon Warrior, Speedster, Ocean King)
//   - 2 Bonus Iconic Heroes (Golden Ki Fighter, Silver Light Giant)
// Strict 60fps hygiene: ZERO shadowBlur, thick cel-shaded outlines, lip-sync & walk/action compatible!
import { blob, shape, limb, INK, shade } from './rig.js';
const { sin, cos, abs, max, min, PI } = Math;
const TAU = PI * 2;

const radGlow = (c, x, y, r, col) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};

// Helper for crisp expressive glowing superhero visor/mask eyes
function makeMaskFace(opts = {}) {
  const {
    eyeCol = '#ffffff',
    eyeKind = 'slit', // slit | lens | round | sharp | angry | visor
    browCol = INK,
    mouthCol = '#241016',
    webLines = false,
    bearded = false,
    mustache = false,
    maskTint = '',
    maskHalf = false, // lower face skin visible (Batman / Cap / Thor / Flash)
    chinGuard = '',
    cheekMark = '',
  } = opts;

  return function maskFace(c, L, s) {
    const { emo = 'neutral', mouth = 0, t = 0, seed = 0 } = s;
    const o = max(0, min(1, mouth || 0));
    const blink = eyeKind !== 'visor' && eyeKind !== 'lens' && ((t + seed * 1.9) % 4.4) < 0.11;

    // Optional upper cowl / helmet shell covering forehead & eyes
    if (maskTint) {
      if (maskHalf) {
        shape(c, maskTint, c => {
          c.moveTo(-32, 6); c.bezierCurveTo(-36, -34, 0, -40, 31, -20);
          c.lineTo(31, 4); c.lineTo(24, 4); c.lineTo(18, 9);
          c.lineTo(5, 4); c.lineTo(-14, 7); c.lineTo(-24, 14); c.closePath();
        }, 2.2);
      } else {
        shape(c, maskTint, c => { c.ellipse(0, -1, 31.5, 30.5, 0, 0, TAU); }, 2.4);
      }
    }
    if (chinGuard) {
      shape(c, chinGuard, c => {
        c.moveTo(-24, 10); c.lineTo(25, 10); c.quadraticCurveTo(20, 30, 6, 30); c.quadraticCurveTo(-18, 30, -24, 10); c.closePath();
      }, 2);
    }

    // Crisp Spider-style web grid across full mask
    if (webLines) {
      c.save();
      c.strokeStyle = 'rgba(20,16,24,0.52)'; c.lineWidth = 1.25;
      for (const a of [-2.4, -1.7, -1.1, -0.5, 0.2, 0.9, 1.6, 2.3]) {
        c.beginPath(); c.moveTo(6, 2); c.lineTo(6 + cos(a) * 32, 2 + sin(a) * 32); c.stroke();
      }
      for (const r of [11, 20, 28]) {
        c.beginPath(); c.arc(6, 2, r, 0, TAU); c.stroke();
      }
      c.restore();
    }

    // Eyes
    if (eyeKind === 'visor') {
      // Sleek Iron-style glowing eye slits
      for (const [ex, flip] of [[-5, 1], [17, -1]]) {
        radGlow(c, ex, -3, 14, 'rgba(120,240,255,0.45)');
        shape(c, eyeCol, c => {
          c.moveTo(ex - 7 * flip, -6); c.lineTo(ex + 6 * flip, -4);
          c.lineTo(ex + 5 * flip, 0); c.lineTo(ex - 6 * flip, -1.5); c.closePath();
        }, 1.4);
      }
    } else if (eyeKind === 'lens') {
      // Expressive angular Spider-style white-rimmed lenses
      for (const [ex, flip] of [[-4, 1], [17, -1]]) {
        shape(c, '#16141e', c => {
          c.moveTo(ex - 9 * flip, -12); c.quadraticCurveTo(ex + 8 * flip, -8, ex + 8 * flip, 3);
          c.quadraticCurveTo(ex - 4 * flip, 8, ex - 9 * flip, -12); c.closePath();
        }, 1.8);
        shape(c, eyeCol, c => {
          c.moveTo(ex - 6.5 * flip, -9); c.quadraticCurveTo(ex + 5.5 * flip, -6, ex + 5.5 * flip, 1);
          c.quadraticCurveTo(ex - 2.5 * flip, 5, ex - 6.5 * flip, -9); c.closePath();
        }, 0);
      }
    } else if (eyeKind === 'slit') {
      for (const [ex, flip] of [[-5, 1], [17, -1]]) {
        if (blink) { c.strokeStyle = eyeCol; c.lineWidth = 2.4; c.beginPath(); c.moveTo(ex - 5, -2); c.lineTo(ex + 5, -2); c.stroke(); continue; }
        shape(c, eyeCol, c => {
          c.moveTo(ex - 6 * flip, -6); c.lineTo(ex + 6 * flip, -2.5);
          c.lineTo(ex + 5 * flip, 2.5); c.lineTo(ex - 5 * flip, 0); c.closePath();
        }, 1.2);
      }
    } else {
      // Expressive heroic anime/comic eyes
      for (const [ex, flip] of [[-5, 1], [17, -1]]) {
        if (blink) {
          c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(ex - 5, -1); c.lineTo(ex + 5, -1); c.stroke();
        } else {
          blob(c, ex, -2, 5.8, 6.8, '#fff', 1.5);
          blob(c, ex + 0.8, -1.6, 3.6, 4.4, eyeCol === '#ffffff' ? '#2563eb' : eyeCol, 0);
          blob(c, ex + 0.8, -1.6, 2.0, 2.6, '#140e18', 0);
          blob(c, ex + 2.2, -3.5, 1.5, 1.5, '#fff', 0);
        }
        const tilt = emo === 'angry' || eyeKind === 'sharp' ? 4.2 : 1.5;
        c.strokeStyle = browCol; c.lineWidth = 3.2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - 6.5, -11.5 + (flip < 0 ? tilt : 0)); c.lineTo(ex + 6.5, -11.5 + (flip > 0 ? tilt : 0)); c.stroke();
      }
    }

    if (cheekMark) {
      c.strokeStyle = cheekMark; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(-12, 6); c.lineTo(-4, 8); c.moveTo(19, 6); c.lineTo(25, 8); c.stroke();
    }

    // Hero mouth / beard (if unmasked lower face)
    if (!maskTint || maskHalf) {
      if (bearded) {
        shape(c, '#5c3d28', c => {
          c.moveTo(-16, 12); c.quadraticCurveTo(6, 8, 26, 12);
          c.quadraticCurveTo(22, 34, 6, 38); c.quadraticCurveTo(-14, 34, -16, 12); c.closePath();
        }, 2);
      }
      if (mustache) {
        c.strokeStyle = '#4a3020'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(7, 6, 15, 10); c.stroke();
      }
      const my = 14;
      if (o > 0.08) {
        shape(c, '#541824', c => c.ellipse(7, my + 2, 6.5, 2.5 + o * 5, 0, 0, TAU), 1.6);
        c.fillStyle = '#fff'; c.fillRect(2, my - 1, 9, 2.5);
      } else {
        c.strokeStyle = mouthCol; c.lineWidth = 2.4; c.lineCap = 'round';
        c.beginPath();
        if (emo === 'happy') c.arc(7, my - 3, 7, 0.25, PI - 0.25);
        else if (emo === 'angry' || eyeKind === 'sharp') { c.moveTo(0, my + 2); c.lineTo(14, my); }
        else { c.moveTo(1, my + 1); c.quadraticCurveTo(7, my + 4, 13, my + 1); }
        c.stroke();
      }
    }
  };
}

// =========================================================================
// 1. 10 CUSTOM MYTHICAL BEASTS, DRAGONS & KAIJU TITANS (_customSprite)
// =========================================================================
function drawAsianDragon(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 0.92;
  c.save();
  c.fillStyle = 'rgba(16,28,22,0.22)'; c.beginPath(); c.ellipse(0, 2, 86 * sc, 11 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);
  const wv = sin(t * 3.1) * 14;

  // Ethereal jade aura + orbiting floating dragon pearl
  radGlow(c, 84, -148 + wv * 0.3, 38, 'rgba(255,228,120,0.45)');
  blob(c, 84, -148 + wv * 0.3, 12, 12, '#fef08a', 2);
  blob(c, 80, -152 + wv * 0.3, 4, 4, '#fff', 0);

  // Flowing undulating emerald-jade serpent body
  const pts = [[-110, -48 - wv * 0.7], [-72, -112 + wv * 0.5], [-26, -64 - wv * 0.4], [18, -142 + wv * 0.5], [56, -154 + wv * 0.3]];
  limb(c, pts, 30, '#10b981');
  // Golden belly under-plate stripe
  c.strokeStyle = '#fbbf24'; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1] + 9) : c.moveTo(p[0], p[1] + 9)); c.stroke();
  // Spiked golden dorsal mane ridge
  c.strokeStyle = '#f59e0b'; c.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const px = (pts[i][0] + pts[i + 1][0]) * 0.5, py = (pts[i][1] + pts[i + 1][1]) * 0.5 - 14;
    shape(c, '#fbbf24', cc => { cc.moveTo(px - 6, py + 4); cc.lineTo(px + 2, py - 14); cc.lineTo(px + 9, py + 4); cc.closePath(); }, 1.6);
  }
  // 4 clutching dragon legs & gold talons
  for (const [lx, ly] of [[-62, -96 + wv * 0.5], [14, -118 + wv * 0.5]]) {
    limb(c, [[lx, ly + 10], [lx + 10, ly + 36], [lx + 24, ly + 42]], 10, '#059669');
    c.strokeStyle = '#fef3c7'; c.lineWidth = 3;
    for (const dy of [-4, 2, 8]) { c.beginPath(); c.moveTo(lx + 24, ly + 42); c.lineTo(lx + 34, ly + 42 + dy); c.stroke(); }
  }
  // Tail flame tuft
  shape(c, '#fbbf24', cc => { cc.moveTo(-108, -46 - wv * 0.7); cc.quadraticCurveTo(-140, -68 - wv, -148, -32 - wv * 0.7); cc.quadraticCurveTo(-124, -30 - wv * 0.7, -108, -46 - wv * 0.7); cc.closePath(); }, 2);

  // Fierce horned dragon head + flowing whiskers
  const hx = 56, hy = -158 + wv * 0.3;
  // Branching golden deer-like antlers
  limb(c, [[hx - 6, hy - 14], [hx - 24, hy - 54], [hx - 16, hy - 68]], 4.5, '#f59e0b');
  limb(c, [[hx - 16, hy - 38], [hx - 32, hy - 48]], 3.5, '#f59e0b');
  blob(c, hx, hy, 28, 22, '#059669', 2.8);
  shape(c, '#10b981', cc => { cc.moveTo(hx + 8, hy - 12); cc.lineTo(hx + 40, hy - 6); cc.lineTo(hx + 38, hy + 10); cc.lineTo(hx + 8, hy + 14); cc.closePath(); }, 2.4);
  // Crimson tongue/jaw & whiskers
  shape(c, '#ef4444', cc => { cc.moveTo(hx + 22, hy + 8); cc.lineTo(hx + 48, hy + 14 + sin(t * 9) * 4); cc.lineTo(hx + 20, hy + 15); cc.closePath(); }, 1.4);
  c.strokeStyle = '#fde047'; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(hx + 32, hy + 2); c.quadraticCurveTo(hx + 52, hy + 24, hx + 28, hy + 42 + sin(t * 4) * 5); c.stroke();
  blob(c, hx + 12, hy - 6, 5.5, 5.5, '#fef08a', 1.6);
  blob(c, hx + 13.5, hy - 6, 2.2, 4, '#dc2626', 0);
  // Small drifting cloud wisps underneath
  for (const [cx, cy] of [[-58, -44], [22, -72]]) {
    blob(c, cx, cy + sin(t * 2 + cx) * 4, 24, 11, 'rgba(255,255,255,0.68)', 0);
  }
  c.restore();
}

function drawKhmerNaga(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 0.94;
  c.save();
  c.fillStyle = 'rgba(14,24,18,0.28)'; c.beginPath(); c.ellipse(0, 2, 74 * sc, 10 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);
  const sw = sin(t * 2.2) * 5;
  radGlow(c, 0, -148, 86, 'rgba(251,191,36,0.24)');

  // Coiled emerald-gold serpent base sitting proudly on ground
  for (const [cy, rx, col] of [[-14, 62, '#065f46'], [-34, 48, '#047857'], [-54, 34, '#059669']]) {
    blob(c, 0, cy, rx, 16, col, 2.6);
    c.strokeStyle = '#fbbf24'; c.lineWidth = 2.6;
    c.beginPath(); c.ellipse(0, cy + 2, rx * 0.82, 9, 0, 0.2, PI - 0.2); c.stroke();
  }
  // Ornate rising neck trunk
  limb(c, [[0, -56], [sw * 0.4, -108], [sw, -152]], 34, '#059669');
  // Angkor gilded neck shield bib
  shape(c, '#eab308', cc => {
    cc.moveTo(-22, -62); cc.lineTo(-28 + sw * 0.5, -138); cc.lineTo(28 + sw * 0.5, -138); cc.lineTo(22, -62); cc.closePath();
  }, 2.4);
  c.strokeStyle = '#92400e'; c.lineWidth = 2;
  for (const ry of [-82, -100, -118]) { c.beginPath(); c.moveTo(-18, ry); c.lineTo(18, ry); c.stroke(); }

  // ICONIC 7-HEADED ROYAL FLARING ANGKOR NAGA HOOD!
  const spread = [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05];
  spread.forEach((a, i) => {
    const center = i === 3;
    const len = center ? 64 : 56 - abs(i - 3) * 4;
    const hx = sw + sin(a) * len * 1.15;
    const hy = -152 - cos(a) * len;
    c.save(); c.translate(hx, hy); c.rotate(a * 0.65);
    // Golden flame halo collar behind each head
    shape(c, '#fbbf24', cc => { cc.moveTo(-13, 8); cc.lineTo(0, -34); cc.lineTo(13, 8); cc.closePath(); }, 1.8);
    // Individual Naga head
    blob(c, 0, 0, center ? 16 : 13, center ? 19 : 16, '#10b981', 2.2);
    // Pointed Khmer Mukot spire crown on every head!
    shape(c, '#facc15', cc => { cc.moveTo(-8, -12); cc.lineTo(0, center ? -38 : -30); cc.lineTo(8, -12); cc.closePath(); }, 1.6);
    blob(c, -4, -2, 2.8, 3, '#ef4444', 0);
    blob(c, 4, -2, 2.8, 3, '#ef4444', 0);
    c.restore();
  });
  c.restore();
}

function drawEuroDragon(c, st, frost = false) {
  const t = st.t || 0, sc = (st.scale || 1) * 0.94;
  const body = frost ? '#38bdf8' : '#b91c1c';
  const dark = frost ? '#0284c7' : '#7f1d1d';
  const belly = frost ? '#e0f2fe' : '#fbbf24';
  const flap = sin(t * 4.4) * 0.24;
  c.save();
  c.fillStyle = 'rgba(18,12,24,0.3)'; c.beginPath(); c.ellipse(0, 2, 86 * sc, 11 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);

  // Far huge scalloped dragon wing
  c.save(); c.translate(-12, -106); c.rotate(-0.35 + flap);
  shape(c, dark, cc => {
    cc.moveTo(0, 0); cc.quadraticCurveTo(-36, -98, -112, -74);
    cc.quadraticCurveTo(-84, -36, -92, -6); cc.quadraticCurveTo(-60, -24, -46, 12);
    cc.quadraticCurveTo(-22, -10, 0, 6); cc.closePath();
  }, 2.6);
  c.strokeStyle = belly; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-42, -52); c.lineTo(-108, -72); c.moveTo(-42, -52); c.lineTo(-88, -6); c.stroke();
  c.restore();

  // Spiked tail sweeping backward
  limb(c, [[-34, -56], [-86, -42], [-126, -68 + sin(t * 3) * 10]], 16, body);
  shape(c, belly, cc => { cc.moveTo(-124, -68 + sin(t * 3) * 10); cc.lineTo(-148, -82 + sin(t * 3) * 10); cc.lineTo(-136, -50 + sin(t * 3) * 10); cc.closePath(); }, 1.8);

  // Powerful hind & front armored legs
  limb(c, [[-32, -56], [-48, -28], [-34, -4]], 18, dark);
  limb(c, [[24, -58], [32, -30], [42, -4]], 16, body);
  for (const fx of [-34, 42]) blob(c, fx + 8, -2, 12, 6, dark, 2);

  // Muscular barrel chest + plated golden/ice belly
  blob(c, 0, -76, 52, 34, body, 3);
  shape(c, belly, cc => { cc.ellipse(14, -68, 30, 22, -0.15, 0, PI); cc.closePath(); }, 1.8);
  // Near wing
  c.save(); c.translate(-8, -98); c.rotate(-0.18 - flap * 0.9);
  shape(c, body, cc => {
    cc.moveTo(0, 0); cc.quadraticCurveTo(-24, -92, -98, -78);
    cc.quadraticCurveTo(-72, -38, -76, 4); cc.quadraticCurveTo(-48, -14, -36, 18);
    cc.quadraticCurveTo(-18, -2, 0, 10); cc.closePath();
  }, 2.6);
  c.strokeStyle = belly; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-34, -46); c.lineTo(-94, -74); c.moveTo(-34, -46); c.lineTo(-74, 2); c.stroke();
  c.restore();

  // Arched dragon neck + fiercesome horned head
  limb(c, [[30, -88], [52, -124], [64, -150]], 24, body);
  const hx = 68, hy = -156;
  for (const [ox, oy] of [[-12, -22], [2, -26]]) {
    shape(c, frost ? '#e0f2fe' : '#f4ead2', cc => { cc.moveTo(hx + ox, hy - 8); cc.lineTo(hx + ox - 20, hy + oy - 16); cc.lineTo(hx + ox + 6, hy - 14); cc.closePath(); }, 1.8);
  }
  blob(c, hx, hy, 26, 20, body, 2.8);
  shape(c, body, cc => { cc.moveTo(hx + 6, hy - 12); cc.lineTo(hx + 44, hy - 4); cc.lineTo(hx + 38, hy + 12); cc.lineTo(hx + 4, hy + 16); cc.closePath(); }, 2.4);
  blob(c, hx + 10, hy - 5, 5, 5.5, frost ? '#e0f2fe' : '#fde047', 1.4);
  blob(c, hx + 11.5, hy - 5, 2, 4, INK, 0);

  // Pulsing Fire / Frost breath cone!
  const bLen = 58 + sin(t * 14) * 18;
  radGlow(c, hx + 46 + bLen * 0.4, hy + 6, 48, frost ? 'rgba(125,211,252,0.45)' : 'rgba(255,140,36,0.48)');
  shape(c, frost ? '#bae6fd' : '#f97316', cc => {
    cc.moveTo(hx + 42, hy + 2); cc.quadraticCurveTo(hx + 42 + bLen * 0.5, hy - 18, hx + 42 + bLen, hy + 6);
    cc.quadraticCurveTo(hx + 42 + bLen * 0.5, hy + 26, hx + 42, hy + 12); cc.closePath();
  }, 0);
  shape(c, frost ? '#ffffff' : '#fef08a', cc => {
    cc.moveTo(hx + 42, hy + 4); cc.lineTo(hx + 42 + bLen * 0.65, hy + 6); cc.lineTo(hx + 42, hy + 10); cc.closePath();
  }, 0);
  c.restore();
}

function drawPhoenixMyth(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 0.92;
  const hover = sin(t * 3.4) * 10, fl = sin(t * 6.5) * 0.25;
  c.save();
  c.scale(sc * (st.dir || 1), sc);
  c.translate(0, -108 + hover);
  radGlow(c, 0, -10, 96, 'rgba(255,168,38,0.34)');
  // 3 flowing golden flame tail ribbons
  for (let i = -1; i <= 1; i++) {
    const wy = i * 20;
    c.strokeStyle = INK; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-14, 10); c.bezierCurveTo(-52, 26 + wy, -74, 58 + wy + sin(t * 4 + i) * 12, -102, 74 + wy); c.stroke();
    c.strokeStyle = i === 0 ? '#facc15' : '#f97316'; c.lineWidth = 6; c.stroke();
  }
  // Sweeping flaming layered wings
  for (const q of [-1, 1]) {
    c.save(); c.translate(q * 12, -8); c.rotate(q * (-0.28 + fl));
    shape(c, '#dc2626', cc => {
      cc.moveTo(0, 0); cc.bezierCurveTo(q * 36, -68, q * 92, -52, q * 88, -6);
      cc.quadraticCurveTo(q * 58, 12, q * 16, 16); cc.closePath();
    }, 2.4);
    shape(c, '#fbbf24', cc => {
      cc.moveTo(0, 0); cc.bezierCurveTo(q * 28, -42, q * 68, -34, q * 64, -2);
      cc.quadraticCurveTo(q * 36, 10, 0, 10); cc.closePath();
    }, 1.8);
    c.restore();
  }
  blob(c, 0, 0, 26, 32, '#ef4444', 2.6);
  blob(c, 6, 4, 15, 22, '#facc15', 0);
  // Head & blazing crest
  blob(c, 16, -34, 18, 16, '#ef4444', 2.4);
  for (const a of [-0.5, 0, 0.5]) {
    shape(c, '#fbbf24', cc => { cc.moveTo(10, -44); cc.lineTo(10 + a * 26 - 6, -74); cc.lineTo(18 + a * 12, -46); cc.closePath(); }, 1.6);
  }
  shape(c, '#facc15', cc => { cc.moveTo(30, -36); cc.lineTo(48, -30); cc.lineTo(30, -24); cc.closePath(); }, 1.6);
  blob(c, 22, -36, 3.8, 4.2, '#fef08a', 1);
  blob(c, 23, -36, 1.8, 2.5, INK, 0);
  c.restore();
}

function drawUnicornMyth(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 0.94, fl = sin(t * 5) * 0.16;
  c.save();
  c.fillStyle = 'rgba(24,20,40,0.22)'; c.beginPath(); c.ellipse(0, 2, 66 * sc, 9 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);
  radGlow(c, 0, -96, 84, 'rgba(255,215,245,0.28)');
  // Shimmering rainbow tail
  for (const [col, dy] of [['#f472b6', -4], ['#a78bfa', 2], ['#38bdf8', 8]]) {
    limb(c, [[-48, -94], [-74, -68 + dy + sin(t * 3.5) * 6], [-80, -36 + dy]], 8, col);
  }
  // Angelic white feathered wings
  c.save(); c.translate(-4, -104); c.rotate(-0.26 + fl);
  shape(c, '#ffffff', cc => {
    cc.moveTo(0, 0); cc.bezierCurveTo(-22, -74, -84, -66, -78, -14);
    cc.quadraticCurveTo(-48, 8, 0, 8); cc.closePath();
  }, 2.4);
  c.strokeStyle = '#e2e8f0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(-42, -32, -72, -16); c.stroke();
  c.restore();
  // Legs + hooves
  for (const [lx, col] of [[-32, '#e2e8f0'], [28, '#e2e8f0'], [-22, '#ffffff'], [38, '#ffffff']]) {
    limb(c, [[lx, -78], [lx + sin(t * 3 + lx) * 4, -4]], 10.5, col);
    blob(c, lx + 2, -2, 6.5, 4.5, '#facc15', 1.5);
  }
  limb(c, [[30, -96], [56, -146]], 20, '#ffffff');
  blob(c, 0, -90, 48, 24, '#ffffff', 2.6);
  // Pastel rainbow mane
  for (const [i, col] of ['#f472b6', '#fbbf24', '#38bdf8'].entries()) {
    blob(c, 34 - i * 4, -138 + i * 16, 10, 8, col, 1.5);
  }
  blob(c, 60, -150, 20, 15, '#ffffff', 2.5);
  // Spiraling golden unicorn horn!
  shape(c, '#facc15', cc => { cc.moveTo(64, -162); cc.lineTo(88, -206); cc.lineTo(74, -158); cc.closePath(); }, 1.8);
  blob(c, 66, -152, 3.6, 4.2, '#1e1b4b', 0); blob(c, 67.2, -153.4, 1.3, 1.3, '#fff', 0);
  c.restore();
}

function drawGriffinMyth(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 0.94, fl = sin(t * 4.8) * 0.16;
  c.save();
  c.fillStyle = 'rgba(20,14,24,0.26)'; c.beginPath(); c.ellipse(0, 2, 68 * sc, 9 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);
  limb(c, [[-48, -86], [-78, -56 + sin(t * 3) * 8]], 6, '#c28b40');
  blob(c, -80, -54 + sin(t * 3) * 8, 7, 7, '#7c4c24', 1.8);
  c.save(); c.translate(-8, -102); c.rotate(-0.2 + fl);
  shape(c, '#8c562c', cc => { cc.moveTo(0, 0); cc.bezierCurveTo(-24, -76, -86, -68, -82, -12); cc.quadraticCurveTo(-50, 10, 0, 10); cc.closePath(); }, 2.4);
  c.restore();
  for (const [lx, col] of [[-32, '#a37130'], [-22, '#c28b40'], [26, '#e2d9c8'], [36, '#f8fafc']]) {
    limb(c, [[lx, -76], [lx + 4, -4]], 11, col);
    blob(c, lx + 8, -2, 8, 5, lx > 0 ? '#facc15' : '#8a5a2c', 1.6);
  }
  blob(c, 0, -88, 48, 25, '#c28b40', 2.8);
  blob(c, 28, -94, 24, 24, '#f8fafc', 2.4);
  limb(c, [[34, -102], [54, -142]], 21, '#f8fafc');
  blob(c, 58, -146, 20, 18, '#f8fafc', 2.6);
  shape(c, '#facc15', cc => { cc.moveTo(72, -150); cc.lineTo(94, -142); cc.lineTo(74, -132); cc.closePath(); }, 2);
  blob(c, 64, -149, 3.8, 4.2, '#d97706', 1); blob(c, 65, -149, 1.8, 2.6, INK, 0);
  c.restore();
}

function drawKitsuneMyth(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 0.94;
  c.save();
  c.fillStyle = 'rgba(20,16,32,0.22)'; c.beginPath(); c.ellipse(0, 2, 62 * sc, 9 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);
  // 9 billowing white-and-crimson fox tails fanning dramatically!
  for (let i = -3; i <= 3; i++) {
    const a = -0.75 + i * 0.25 + sin(t * 2.8 + i) * 0.06;
    c.save(); c.translate(-26, -78); c.rotate(a);
    shape(c, '#fef9ef', cc => { cc.moveTo(0, 0); cc.quadraticCurveTo(-24, -64, -62, -56); cc.quadraticCurveTo(-48, 4, 0, 6); cc.closePath(); }, 2);
    blob(c, -52, -40, 10, 10, '#ef4444', 0);
    c.restore();
  }
  for (const [lx, col] of [[-24, '#e5dccb'], [20, '#e5dccb'], [-14, '#fef9ef'], [30, '#fef9ef']]) {
    limb(c, [[lx, -64], [lx, -3]], 10, col);
    blob(c, lx + 3, -2, 6.5, 4.5, '#ef4444', 1.4);
  }
  blob(c, 4, -74, 38, 22, '#fef9ef', 2.6);
  blob(c, 34, -84, 20, 18, '#fef9ef', 2.4);
  // Crisp tall crimson-tipped fox ears
  for (const q of [-1, 1]) shape(c, '#fef9ef', cc => { cc.moveTo(30 + q * 8, -96); cc.lineTo(30 + q * 16, -126); cc.lineTo(36 + q * 14, -96); cc.closePath(); }, 2);
  blob(c, 42, -88, 3.6, 3.6, '#dc2626', 0);
  // Orbiting glowing cyan spirit fox-fire orbs!
  for (let i = 0; i < 3; i++) {
    const a = t * 2.4 + i * (TAU / 3);
    radGlow(c, cos(a) * 62, -108 + sin(a) * 28, 18, 'rgba(56,189,248,0.45)');
    blob(c, cos(a) * 62, -108 + sin(a) * 28, 4.5, 6, '#e0f2fe', 0);
  }
  c.restore();
}

function drawKingKong(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 1.18;
  const beat = sin(t * 7.5) * 8;
  c.save();
  c.fillStyle = 'rgba(18,12,18,0.34)'; c.beginPath(); c.ellipse(0, 2, 74 * sc, 12 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);
  // Massive muscular ape legs
  for (const lx of [-24, 24]) {
    limb(c, [[lx, -64], [lx * 1.15, -6]], 24, '#3a2c26');
    blob(c, lx * 1.15 + 8, -4, 18, 9, '#2b201c', 2.4);
  }
  // Towering silverback gorilla torso + broad shoulders
  shape(c, '#3f302a', cc => {
    cc.moveTo(-48, -62); cc.bezierCurveTo(-68, -112, -56, -158, 0, -162);
    cc.bezierCurveTo(56, -158, 68, -112, 48, -62); cc.closePath();
  }, 3.2);
  // Silverback shoulder sheen & sculpted dark pectorals
  shape(c, '#786862', cc => { cc.ellipse(-6, -142, 40, 16, -0.05, 0, TAU); }, 0);
  // Broad muscular ape chest armor plates (trapezoid pecs instead of round circles!)
  shape(c, '#52403a', cc => {
    cc.moveTo(-34, -134); cc.lineTo(-4, -130); cc.lineTo(-6, -104); cc.lineTo(-32, -108); cc.closePath();
    cc.moveTo(34, -134); cc.lineTo(4, -130); cc.lineTo(6, -104); cc.lineTo(32, -108); cc.closePath();
  }, 1.8);
  // Giant knuckle-pounding arms
  limb(c, [[-48, -142], [-68, -94], [-54, -44 + beat]], 26, '#3a2c26');
  limb(c, [[48, -142], [68, -94], [52, -48 - beat]], 26, '#3a2c26');
  blob(c, -54, -40 + beat, 18, 16, '#281d18', 2.4);
  blob(c, 52, -44 - beat, 18, 16, '#281d18', 2.4);
  // Ferocious roaring gorilla head + heavy brow ridge + fangs
  blob(c, 4, -178, 30, 28, '#342620', 3);
  blob(c, 10, -170, 22, 18, '#5c463c', 1.8);
  shape(c, '#281d18', cc => { cc.moveTo(-14, -190); cc.lineTo(8, -184); cc.lineTo(28, -190); cc.lineTo(24, -182); cc.lineTo(8, -178); cc.lineTo(-10, -182); cc.closePath(); }, 1.4);
  for (const ex of [-4, 18]) {
    blob(c, ex, -180, 5, 4, '#fef08a', 1.2);
    blob(c, ex + 1, -180, 2.2, 2.4, '#140c10', 0);
  }
  shape(c, '#2d0c14', cc => cc.ellipse(10, -162, 14, 9 + abs(sin(t * 5)) * 4, 0, 0, TAU), 2);
  for (const fx of [1, 19]) shape(c, '#fff', cc => { cc.moveTo(fx - 3, -168); cc.lineTo(fx + 3, -168); cc.lineTo(fx, -157); cc.closePath(); }, 1);
  c.restore();
}

function drawGodzilla(c, st) {
  const t = st.t || 0, sc = (st.scale || 1) * 1.18;
  const pulse = 0.72 + sin(t * 6.2) * 0.28;
  c.save();
  c.fillStyle = 'rgba(10,18,28,0.34)'; c.beginPath(); c.ellipse(0, 2, 82 * sc, 12 * sc, 0, 0, TAU); c.fill();
  c.scale(sc * (st.dir || 1), sc);

  // Heavy sweeping lizard tail + glowing cyan dorsal spine plates!
  limb(c, [[-28, -56], [-86, -34], [-138, -22 + sin(t * 2.2) * 8]], 32, '#2d3748');
  for (const [sx, sy, h] of [[-110, -34, 16], [-82, -46, 22], [-56, -68, 28], [-44, -104, 34], [-38, -138, 30], [-28, -168, 22]]) {
    radGlow(c, sx, sy - h * 0.5, 22, `rgba(56,189,248,${0.48 * pulse})`);
    shape(c, '#7dd3fc', cc => { cc.moveTo(sx - 6, sy + 4); cc.lineTo(sx - 18, sy - h); cc.lineTo(sx + 8, sy - 6); cc.closePath(); }, 1.8);
  }
  // Towering armored reptile body + thick legs + claws
  for (const lx of [-24, 22]) {
    limb(c, [[lx, -68], [lx + 4, -8]], 28, '#334155');
    for (const cx of [-6, 4, 14]) blob(c, lx + cx + 8, -3, 6, 4.5, '#cbd5e1', 1.2);
  }
  shape(c, '#334155', cc => {
    cc.moveTo(-42, -58); cc.bezierCurveTo(-56, -112, -38, -168, 6, -172);
    cc.bezierCurveTo(42, -168, 48, -112, 38, -58); cc.closePath();
  }, 3.2);
  // Armored belly scale ridges
  for (let i = 0; i < 6; i++) {
    shape(c, '#475569', cc => cc.roundRect(-8, -150 + i * 16, 36, 11, 4), 1.4);
  }
  // Short fierce clawed forelimbs
  limb(c, [[24, -132], [48, -118], [58, -104]], 13, '#334155');
  // Iconic sculpted reptile head + menacing toothy lower jaw + glowing atomic cyan breath!
  const hx = 18, hy = -182;
  shape(c, '#334155', cc => {
    cc.moveTo(hx - 24, hy + 14); cc.lineTo(hx - 24, hy - 20); cc.quadraticCurveTo(hx - 4, hy - 28, hx + 22, hy - 18);
    cc.lineTo(hx + 46, hy - 6); cc.lineTo(hx + 40, hy + 4); cc.lineTo(hx + 18, hy + 4);
    cc.lineTo(hx + 42, hy + 12); cc.lineTo(hx + 34, hy + 20); cc.lineTo(hx - 14, hy + 18); cc.closePath();
  }, 2.8);
  // White jagged teeth lining roaring jaws
  c.fillStyle = '#f8fafc';
  for (const tx of [20, 27, 34]) { c.fillRect(hx + tx, hy + 2, 3.2, 4); c.fillRect(hx + tx - 1, hy + 9, 3.2, 4); }
  blob(c, hx + 12, hy - 12, 4.5, 4.5, '#38bdf8', 1.2);
  // Atomic cyan breath core glow!
  radGlow(c, hx + 58, hy + 4, 46, `rgba(56,189,248,${0.58 * pulse})`);
  shape(c, '#38bdf8', cc => { cc.moveTo(hx + 40, hy + 2); cc.lineTo(hx + 108, hy - 10); cc.lineTo(hx + 108, hy + 18); cc.lineTo(hx + 40, hy + 10); cc.closePath(); }, 0);
  shape(c, '#e0f2fe', cc => { cc.moveTo(hx + 40, hy + 4); cc.lineTo(hx + 106, hy + 4); cc.lineTo(hx + 40, hy + 8); cc.closePath(); }, 0);
  c.restore();
}

// =========================================================================
// 2. 14 FAMOUS INSPIRED SUPERHEROES (Marvel + DC + Bonus Iconic!)
// =========================================================================
export const LEGENDS_META = {
  // Dragons & Mythical & Kaiju (10)
  asian_dragon: { km: 'នាគអាស៊ី (នាគបៃតង)', en: 'Asian Jade Dragon' },
  khmer_naga:   { km: 'នាគរាជខ្មែរ (៧ ក្បាល)', en: 'Khmer 7-Headed Naga' },
  euro_dragon:  { km: 'នាគអឺរ៉ុប (នាគភ្លើង)', en: 'European Fire Dragon' },
  ice_dragon:   { km: 'នាគទឹកកក',           en: 'Frost Dragon' },
  phoenix_myth: { km: 'ហង្សភ្លើងទេវកថា',     en: 'Golden Phoenix' },
  unicorn_myth: { km: 'សេះស្នែងទិព្វ',       en: 'Celestial Unicorn' },
  griffin_myth: { km: 'សិង្ហឥន្ទ្រី',         en: 'Griffin' },
  kitsune_myth: { km: 'កញ្ជ្រោងកន្ទុយប្រាំបួន', en: 'Nine-Tailed Kitsune' },
  kingkong:     { km: 'គីងកុង (ស្វាយក្ស)',   en: 'King Kong Titan' },
  godzilla:     { km: 'ហ្កតស៊ីឡា (នាគអាតូមិក)', en: 'Godzilla Kaiju' },
  // Marvel-Inspired (7)
  hero_iron:    { km: 'វីរបុរសដែកក្រហម',     en: 'Armored Tech Hero' },
  hero_cap:     { km: 'វីរបុរសខែលផ្កាយ',     en: 'Shield Soldier' },
  hero_spider:  { km: 'វីរបុរសពីងពាង',       en: 'Web Slinger' },
  hero_thor:    { km: 'វីរបុរសផ្គរលាន់',     en: 'Thunder God' },
  hero_hulk:    { km: 'យក្សបៃតង',           en: 'Green Gamma Titan' },
  hero_panther: { km: 'វីរបុរសខ្លាខ្មៅ',     en: 'Panther King' },
  hero_strange: { km: 'គ្រូសិល្ប៍វេទមន្ត',    en: 'Mystic Sorcerer' },
  // DC-Inspired (5)
  hero_bat:     { km: 'វីរបុរសប្រចៀវ',       en: 'Dark Knight' },
  hero_super:   { km: 'វីរបុរសអាកាស',       en: 'Man of Steel' },
  hero_wonder:  { km: 'វីរនារីអាម៉ាហ្សូន',   en: 'Amazon Warrior' },
  hero_flash:   { km: 'វីរបុរសរន្ទះលឿន',     en: 'Speedster Hero' },
  hero_aqua:    { km: 'ស្តេចសមុទ្រ',         en: 'Ocean King' },
  // Iconic Bonus (2)
  hero_saiyan:  { km: 'អ្នកប្រយុទ្ធផ្កាយ (Ki)', en: 'Golden Ki Fighter' },
  hero_ultra:   { km: 'វីរបុរសយក្សពន្លឺ',    en: 'Silver Light Giant' },
};

export const LEGENDS_LOOK_KEYS = Object.keys(LEGENDS_META);

function drawCape(c, hip, lean, t, col, trim = '', scalloped = false) {
  const sw = sin(t * 3.8) * 10;
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
  shape(c, col, cc => {
    cc.moveTo(-16, -54); cc.lineTo(14, -54);
    cc.quadraticCurveTo(32 + sw * 0.5, 0, 38 + sw, 46);
    if (scalloped) {
      cc.quadraticCurveTo(18 + sw * 0.8, 30, 4 + sw, 48);
      cc.quadraticCurveTo(-12 + sw * 0.7, 30, -34 + sw, 46);
    } else {
      cc.lineTo(-32 + sw, 46);
    }
    cc.quadraticCurveTo(-28 + sw * 0.5, 0, -16, -54);
    cc.closePath();
  }, 2.4);
  if (trim) {
    c.strokeStyle = trim; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-28 + sw, 40); c.lineTo(34 + sw, 40); c.stroke();
  }
  c.restore();
}

export function installLegendsHeroesPack({ LOOK, LOOK_KM }) {
  Object.assign(LOOK, {
    // --- 10 Dragons, Mythical Beasts & Kaiju Titans ---
    asian_dragon: { skin: '#10b981', shirt: '#10b981', pants: '#fbbf24', scale: 1.0, _customSprite: drawAsianDragon },
    khmer_naga:   { skin: '#059669', shirt: '#059669', pants: '#facc15', scale: 1.0, _customSprite: drawKhmerNaga },
    euro_dragon:  { skin: '#b91c1c', shirt: '#b91c1c', pants: '#fbbf24', scale: 1.0, _customSprite: (c, st) => drawEuroDragon(c, st, false) },
    ice_dragon:   { skin: '#38bdf8', shirt: '#38bdf8', pants: '#e0f2fe', scale: 1.0, _customSprite: (c, st) => drawEuroDragon(c, st, true) },
    phoenix_myth: { skin: '#ef4444', shirt: '#ef4444', pants: '#facc15', scale: 1.0, _customSprite: drawPhoenixMyth },
    unicorn_myth: { skin: '#ffffff', shirt: '#ffffff', pants: '#f472b6', scale: 1.0, _customSprite: drawUnicornMyth },
    griffin_myth: { skin: '#c28b40', shirt: '#f8fafc', pants: '#c28b40', scale: 1.0, _customSprite: drawGriffinMyth },
    kitsune_myth: { skin: '#fef9ef', shirt: '#fef9ef', pants: '#ef4444', scale: 1.0, _customSprite: drawKitsuneMyth },
    kingkong:     { skin: '#3f302a', shirt: '#3f302a', pants: '#281d18', scale: 1.18, _customSprite: drawKingKong },
    godzilla:     { skin: '#334155', shirt: '#334155', pants: '#38bdf8', scale: 1.18, _customSprite: drawGodzilla },

    // --- 7 Marvel-Inspired Heroes ---
    hero_iron: {
      skin: '#b91c1c', hair: '#b91c1c', style: 'bald', shirt: '#b91c1c', sleeve: 1, pants: '#991b1b', scale: 1.04, wide: 1.1,
      _scaryFace: makeMaskFace({ eyeKind: 'visor', eyeCol: '#a5f3fc', maskTint: '#b91c1c', chinGuard: '#facc15' }),
      _headLayer(c) {
        shape(c, '#facc15', cc => { cc.moveTo(-18, -22); cc.lineTo(22, -22); cc.lineTo(26, 8); cc.lineTo(14, 16); cc.lineTo(-10, 16); cc.lineTo(-20, 4); cc.closePath(); }, 1.6);
        shape(c, '#b91c1c', cc => cc.roundRect(-24, -30, 50, 12, 5), 1.4);
        for (const [ex, flip] of [[-5, 1], [17, -1]]) {
          radGlow(c, ex, -5, 12, 'rgba(120,245,255,0.52)');
          shape(c, '#e0f2fe', cc => { cc.moveTo(ex - 6 * flip, -8); cc.lineTo(ex + 6 * flip, -6); cc.lineTo(ex + 5 * flip, -2); cc.lineTo(ex - 5 * flip, -3.5); cc.closePath(); }, 1.2);
        }
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#facc15', cc => { cc.moveTo(-16, -50); cc.lineTo(16, -50); cc.lineTo(12, -24); cc.lineTo(-12, -24); cc.closePath(); }, 1.8);
        radGlow(c, 2, -36, 18, 'rgba(103,232,249,0.55)');
        blob(c, 2, -36, 7.5, 7.5, '#e0f2fe', 1.8);
        c.restore();
      },
    },
    hero_cap: {
      skin: '#e0ad82', hair: '#3b2820', style: 'short', shirt: '#1e3a8a', sleeve: 1, pants: '#1e3a8a', scale: 1.04, wide: 1.08,
      _scaryFace: makeMaskFace({ eyeKind: 'round', eyeCol: '#2563eb', maskTint: '#1d4ed8', maskHalf: true }),
      _headLayer(c) {
        c.fillStyle = '#fff'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('A', 6, -13);
        for (const q of [-1, 1]) shape(c, '#fff', cc => { cc.moveTo(q * 26, -14); cc.lineTo(q * 36, -24); cc.lineTo(q * 30, -8); cc.closePath(); }, 1.2);
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        // Chest white star & red-white stripes
        blob(c, 2, -38, 6.5, 6.5, '#f8fafc', 1.2);
        for (let i = -2; i <= 2; i += 2) { c.fillStyle = '#dc2626'; c.fillRect(-10 + (i + 2) * 5, -22, 4.5, 22); }
        // Iconic circular concentric shield mounted on side arm!
        c.translate(-22, -18);
        for (const [r, col] of [[22, '#dc2626'], [16, '#f8fafc'], [11, '#dc2626'], [6.5, '#1d4ed8']]) blob(c, 0, 0, r, r, col, 1.4);
        blob(c, 0, 0, 2.8, 2.8, '#f8fafc', 0);
        c.restore();
      },
    },
    hero_spider: {
      skin: '#dc2626', hair: '#dc2626', style: 'bald', shirt: '#dc2626', sleeve: 1, pants: '#1d4ed8', scale: 0.98,
      _scaryFace: makeMaskFace({ eyeKind: 'lens', eyeCol: '#ffffff', maskTint: '#dc2626', webLines: true }),
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        // Blue side waist panels + crisp black spider chest emblem
        shape(c, '#1d4ed8', cc => cc.rect(-18, -14, 11, 18), 1.2);
        shape(c, '#1d4ed8', cc => cc.rect(10, -14, 10, 18), 1.2);
        blob(c, 2, -34, 4.5, 5.5, '#141218', 0);
        c.strokeStyle = '#141218'; c.lineWidth = 1.6;
        for (const q of [-1, 1]) for (const dy of [-5, -1, 4]) { c.beginPath(); c.moveTo(2, -34); c.lineTo(2 + q * 11, -34 + dy); c.stroke(); }
        c.restore();
      },
    },
    hero_thor: {
      skin: '#e8b992', hair: '#d9a441', style: 'long', shirt: '#2b3446', sleeve: 1, pants: '#1f2432', scale: 1.08, wide: 1.14,
      _scaryFace: makeMaskFace({ eyeKind: 'sharp', eyeCol: '#38bdf8', bearded: false }),
      _backLayer(c, st, hip, lean) { drawCape(c, hip, lean, st.t, '#b91c1c', '#facc15', false); },
      _headLayer(c) {
        for (const q of [-1, 1]) shape(c, '#e2e8f0', cc => { cc.moveTo(q * 24, -14); cc.lineTo(q * 40, -40); cc.lineTo(q * 28, -2); cc.closePath(); }, 1.8);
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        for (const [cx, cy] of [[-8, -42], [12, -42], [-8, -24], [12, -24]]) blob(c, cx, cy, 6, 6, '#cbd5e1', 1.6);
        // Crackling lightning hammer at hip/side!
        limb(c, [[26, -12], [44, -30]], 4, '#6b4228');
        shape(c, '#cbd5e1', cc => cc.roundRect(36, -48, 22, 16, 3), 2);
        radGlow(c, 47, -40, 20, 'rgba(125,211,252,0.5)');
        c.restore();
      },
    },
    hero_hulk: {
      skin: '#4d9a3e', hair: '#18141c', style: 'spiky', shirt: '#4d9a3e', sleeve: 1, pants: '#6b21a8', shorts: 1, scale: 1.48, wide: 1.48,
      _scaryFace: makeMaskFace({ eyeKind: 'sharp', eyeCol: '#a3e635', browCol: '#18141c', mouthCol: '#142414' }),
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        for (const px of [-9, 11]) blob(c, px, -36, 10, 7.5, '#65b450', 1.5);
        for (const ay of [-22, -14]) { c.strokeStyle = 'rgba(20,50,18,0.48)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6, ay); c.lineTo(10, ay); c.stroke(); }
        c.restore();
      },
    },
    hero_panther: {
      skin: '#2e2740', hair: '#2e2740', style: 'bald', shirt: '#2e2740', sleeve: 1, pants: '#1f1a2d', scale: 1.04,
      _scaryFace: makeMaskFace({ eyeKind: 'slit', eyeCol: '#f3e8ff', maskTint: '#2e2740' }),
      _headLayer(c) {
        for (const q of [-1, 1]) shape(c, '#2e2740', cc => { cc.moveTo(q * 16 - 5, -24); cc.lineTo(q * 22, -46); cc.lineTo(q * 16 + 9, -24); cc.closePath(); }, 2);
        c.strokeStyle = '#c084fc'; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -12); c.lineTo(24, -12); c.stroke();
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        // Silver tooth necklace + bright glowing violet kinetic armor seams!
        c.strokeStyle = '#c084fc'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-12, -42); c.lineTo(2, -18); c.lineTo(16, -42); c.stroke();
        c.beginPath(); c.moveTo(-15, -18); c.lineTo(18, -18); c.stroke();
        for (let i = -2; i <= 2; i++) shape(c, '#f1f5f9', cc => { cc.moveTo(i * 6, -48); cc.lineTo(i * 6 + 3, -39); cc.lineTo(i * 6 - 3, -39); cc.closePath(); }, 1.1);
        c.restore();
      },
    },
    hero_strange: {
      skin: '#e0b08a', hair: '#1c161c', style: 'short', shirt: '#1e3a8a', sleeve: 1, pants: '#172554', scale: 1.02,
      _scaryFace: makeMaskFace({ eyeKind: 'round', eyeCol: '#0f766e', bearded: true }),
      _backLayer(c, st, hip, lean) {
        drawCape(c, hip, lean, st.t, '#b91c1c', '#f59e0b', false);
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#dc2626', cc => { cc.moveTo(-20, -48); cc.lineTo(-32, -82); cc.lineTo(0, -60); cc.lineTo(32, -82); cc.lineTo(20, -48); cc.closePath(); }, 2);
        c.restore();
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        blob(c, 2, -40, 6.5, 6.5, '#facc15', 1.6); blob(c, 2, -40, 2.5, 2.5, '#10b981', 0);
        // Spinning glowing orange magic mandala shield!
        c.translate(32, -26); c.rotate(st.t * 2.2);
        radGlow(c, 0, 0, 28, 'rgba(251,146,60,0.45)');
        c.strokeStyle = '#fb923c'; c.lineWidth = 2.4;
        c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.stroke();
        c.strokeRect(-14, -14, 28, 28);
        c.restore();
      },
    },

    // --- 5 DC-Inspired Heroes ---
    hero_bat: {
      skin: '#e0b492', hair: '#18141c', style: 'bald', shirt: '#334155', sleeve: 1, pants: '#1e293b', scale: 1.06, wide: 1.12,
      _scaryFace: makeMaskFace({ eyeKind: 'slit', eyeCol: '#ffffff', maskTint: '#1e293b', maskHalf: true }),
      _backLayer(c, st, hip, lean) { drawCape(c, hip, lean, st.t, '#1e293b', '', true); },
      _headLayer(c) {
        for (const q of [-1, 1]) shape(c, '#1e293b', cc => { cc.moveTo(q * 18 - 4, -22); cc.lineTo(q * 22, -52); cc.lineTo(q * 18 + 8, -24); cc.closePath(); }, 2);
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#facc15', cc => c.roundRect(-17, -7, 34, 8, 2), 1.6);
        // Bat emblem across chest
        blob(c, 2, -38, 12, 6, '#facc15', 1.4);
        blob(c, 2, -38, 9, 3.8, '#141218', 0);
        c.restore();
      },
    },
    hero_super: {
      skin: '#e6b892', hair: '#18141c', style: 'short', shirt: '#2563eb', sleeve: 1, pants: '#1d4ed8', scale: 1.08, wide: 1.14,
      _scaryFace: makeMaskFace({ eyeKind: 'round', eyeCol: '#2563eb' }),
      _backLayer(c, st, hip, lean) { drawCape(c, hip, lean, st.t, '#dc2626', '', false); },
      _headLayer(c) {
        // Iconic curled forehead hair lock
        c.strokeStyle = '#18141c'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(4, -24); c.quadraticCurveTo(10, -12, 4, -10); c.stroke();
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#facc15', cc => { cc.moveTo(-10, -45); cc.lineTo(14, -45); cc.lineTo(16, -34); cc.lineTo(2, -22); cc.lineTo(-12, -34); cc.closePath(); }, 1.8);
        c.fillStyle = '#dc2626'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('S', 2, -30);
        shape(c, '#dc2626', cc => c.rect(-17, -7, 34, 8), 1.6);
        c.restore();
      },
    },
    hero_wonder: {
      skin: '#e4b28a', hair: '#1c141c', style: 'long', shirt: '#b91c1c', sleeve: 1, bottom: 'skirt', pants: '#1e3a8a', scale: 0.99,
      _scaryFace: makeMaskFace({ eyeKind: 'round', eyeCol: '#1d4ed8' }),
      _headLayer(c) {
        shape(c, '#facc15', cc => { cc.moveTo(-24, -14); cc.lineTo(0, -28); cc.lineTo(24, -14); cc.lineTo(24, -20); cc.lineTo(0, -34); cc.lineTo(-24, -20); cc.closePath(); }, 1.8);
        blob(c, 1, -24, 3.8, 3.8, '#dc2626', 1.2);
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#facc15', cc => { cc.moveTo(-16, -46); cc.lineTo(2, -36); cc.lineTo(18, -46); cc.lineTo(16, -40); cc.lineTo(2, -28); cc.lineTo(-14, -40); cc.closePath(); }, 1.6);
        c.strokeStyle = '#facc15'; c.lineWidth = 3; c.beginPath(); c.arc(16, -8, 8, 0, TAU); c.stroke(); // Golden lasso!
        c.restore();
      },
    },
    hero_flash: {
      skin: '#e4b48c', hair: '#dc2626', style: 'bald', shirt: '#dc2626', sleeve: 1, pants: '#b91c1c', scale: 1.0,
      _scaryFace: makeMaskFace({ eyeKind: 'round', eyeCol: '#2563eb', maskTint: '#dc2626', maskHalf: true }),
      _headLayer(c) {
        for (const q of [-1, 1]) shape(c, '#facc15', cc => { cc.moveTo(q * 24, -8); cc.lineTo(q * 36, -24); cc.lineTo(q * 28, -14); cc.lineTo(q * 38, -28); cc.lineTo(q * 26, 0); cc.closePath(); }, 1.2);
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        blob(c, 2, -36, 9, 9, '#fff', 1.6);
        shape(c, '#facc15', cc => { cc.moveTo(5, -44); cc.lineTo(-2, -36); cc.lineTo(3, -36); cc.lineTo(-2, -27); cc.lineTo(7, -37); cc.lineTo(2, -37); cc.closePath(); }, 1.2);
        // Trailing golden speed lightning sparks
        c.strokeStyle = '#fde047'; c.lineWidth = 2.4;
        const j = sin(st.t * 28) * 6;
        c.beginPath(); c.moveTo(-22, -44 + j); c.lineTo(-34, -30); c.lineTo(-26, -20 + j); c.stroke();
        c.restore();
      },
    },
    hero_aqua: {
      skin: '#d9a476', hair: '#6b4226', style: 'long', shirt: '#d97706', sleeve: 1, pants: '#0f766e', scale: 1.06, wide: 1.12,
      _scaryFace: makeMaskFace({ eyeKind: 'sharp', eyeCol: '#0d9488', bearded: true }),
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#facc15', cc => cc.rect(-17, -7, 34, 8), 1.6);
        // Tall golden ocean trident!
        limb(c, [[28, 36], [28, -92]], 4.5, '#facc15');
        for (const ox of [-10, 0, 10]) shape(c, '#fde047', cc => { cc.moveTo(28 + ox - 3, -90); cc.lineTo(28 + ox, ox === 0 ? -116 : -106); cc.lineTo(28 + ox + 3, -90); cc.closePath(); }, 1.4);
        c.restore();
      },
    },

    // --- 2 Iconic Bonus Heroes ---
    hero_saiyan: {
      skin: '#e8b68e', hair: '#facc15', style: 'spiky', shirt: '#ea580c', sleeve: 1, pants: '#ea580c', scale: 1.02,
      _scaryFace: makeMaskFace({ eyeKind: 'sharp', eyeCol: '#06b6d4', browCol: '#eab308' }),
      _backLayer(c, st, hip, lean) {
        const p = 0.28 + sin(st.t * 14) * 0.08;
        radGlow(c, hip[0], hip[1] - 42, 88, `rgba(250,204,21,${p})`);
        c.save(); c.translate(hip[0], hip[1] + 6);
        // Curved organic blazing golden Ki flame aura!
        for (const [ox, w, h] of [[-24, 18, 92], [0, 26, 128], [24, 18, 98]]) {
          const fl = sin(st.t * 16 + ox) * 8;
          shape(c, 'rgba(253,224,71,0.36)', cc => {
            cc.moveTo(ox - w, 0); cc.quadraticCurveTo(ox - w * 1.1, -h * 0.5, ox + fl, -h);
            cc.quadraticCurveTo(ox + w * 1.1, -h * 0.5, ox + w, 0); cc.closePath();
          }, 0);
        }
        c.restore();
      },
      _headLayer(c) {
        shape(c, '#facc15', cc => {
          cc.moveTo(-28, -12); cc.lineTo(-42, -32); cc.lineTo(-22, -32); cc.lineTo(-24, -60);
          cc.lineTo(-6, -42); cc.lineTo(8, -70); cc.lineTo(20, -40); cc.lineTo(40, -52);
          cc.lineTo(28, -26); cc.lineTo(42, -16); cc.lineTo(22, -14); cc.quadraticCurveTo(0, -24, -28, -12); cc.closePath();
        }, 2);
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#1d4ed8', cc => c.rect(-17, -9, 34, 9), 1.6);
        c.restore();
      },
    },
    hero_ultra: {
      skin: '#cbd5e1', hair: '#cbd5e1', style: 'bald', shirt: '#e2e8f0', sleeve: 1, pants: '#dc2626', scale: 1.18, wide: 1.1,
      _scaryFace: () => {},
      _headLayer(c) {
        // Sleek full silver helmet + crimson crest + glowing bright yellow oval eyes (single crisp layer!)
        shape(c, '#e2e8f0', cc => { cc.ellipse(0, -1, 31.5, 30.5, 0, 0, TAU); }, 2.4);
        shape(c, '#f1f5f9', cc => { cc.moveTo(-6, -24); cc.lineTo(0, -52); cc.lineTo(10, -24); cc.closePath(); }, 2);
        shape(c, '#dc2626', cc => { cc.moveTo(-18, -22); cc.lineTo(18, -22); cc.lineTo(8, -12); cc.lineTo(-8, -12); cc.closePath(); }, 1.2);
        for (const ex of [-4, 16]) {
          radGlow(c, ex, -1, 13, 'rgba(254,240,138,0.55)');
          blob(c, ex, -1, 6.4, 7.8, '#fef08a', 1.6);
          blob(c, ex - 1.4, -3, 2, 2.2, '#ffffff', 0);
        }
      },
      _frontLayer(c, st, hip, lean) {
        c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
        shape(c, '#dc2626', cc => { cc.moveTo(-16, -48); cc.lineTo(16, -48); cc.lineTo(6, -20); cc.lineTo(-4, -20); cc.closePath(); }, 1.6);
        radGlow(c, 2, -34, 16, 'rgba(56,189,248,0.65)');
        blob(c, 2, -34, 5.5, 5.5, '#38bdf8', 1.5); // Glowing Color Timer!
        c.restore();
      },
    },
  });

  if (LOOK_KM) {
    for (const [k, m] of Object.entries(LEGENDS_META)) LOOK_KM[k] = m.km;
  }
}
