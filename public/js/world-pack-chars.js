// Rich procedural 2D character layer builder for all 1,400 new LOOKS:
//   420 Humans · 360 Demons/Monsters/Ghosts · 320 Angels/Devas/Spirits · 300 Robots/Mechs
// Uses rig.js's built-in `_backLayer`, `_frontLayer`, and `_headLayer` hooks cleanly.
import { blob, shape, limb, INK, shade } from './rig.js';
import { WORLD_CHARS_LIST, WORLD_CHARS_MAP } from './world-pack-data.js';
import { getScarySpecUpgrade } from './scary-horror-pack.js';
const { sin, cos, PI } = Math;

const safeHex = (col, fallback = '#708090') => (typeof col === 'string' && /^#[0-9a-f]{6}$/i.test(col) ? col : fallback);

function drawWings(c, kind, col, accent, t, sh, lean) {
  if (!kind || kind === 'none') return;
  const flap = sin(t * 4.5) * 0.14;
  c.save();
  c.translate(sh[0], sh[1] + 8);
  c.rotate(lean);
  if (kind === 'jetpack') {
    shape(c, '#3a4658', c => c.roundRect(-26, -6, 18, 42, 6), 2.2);
    shape(c, col, c => c.roundRect(-22, 0, 10, 22, 3), 1.6);
    const fl = 14 + sin(t * 18) * 5;
    shape(c, '#ffba38', c => { c.moveTo(-24, 36); c.lineTo(-17, 36 + fl); c.lineTo(-10, 36); c.closePath(); }, 0);
    c.restore(); return;
  }
  const sets = kind === 'seraph_wings' ? [[-1, -10, -0.58, 1.05], [1, 10, 0.58, 1.05], [-1, -8, -0.1, 0.85], [1, 8, 0.1, 0.85]]
    : [[-1, -10, -0.35, 1.0], [1, 10, 0.35, 1.0]];
  for (const [q, sx, a0, sc] of sets) {
    c.save(); c.translate(sx, 0); c.rotate(a0 + q * flap); c.scale(sc, sc);
    if (kind === 'bat_demon' || kind === 'shadow_wings' || kind === 'bone_wings') {
      const fill = kind === 'bone_wings' ? '#e8e2d6' : kind === 'shadow_wings' ? '#241a32' : safeHex(col, '#4b1c36');
      shape(c, fill, c => {
        c.moveTo(0, 0);
        c.quadraticCurveTo(q * 32, -46, q * 68, -28);
        c.quadraticCurveTo(q * 50, -6, q * 54, 18);
        c.quadraticCurveTo(q * 32, 6, q * 24, 22);
        c.quadraticCurveTo(q * 12, 8, 0, 14);
        c.closePath();
      }, 2.2);
      c.strokeStyle = accent; c.lineWidth = 1.8; c.lineCap = 'round';
      // Anatomical bat-wing ribs fanning outward from shoulder -> elbow joint (q*26, -24) -> scalloped tips
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(q * 26, -24); c.lineTo(q * 66, -26);
      c.moveTo(q * 26, -24); c.lineTo(q * 53, 17);
      c.moveTo(q * 26, -24); c.lineTo(q * 24, 21);
      c.moveTo(q * 26, -24); c.lineTo(q * 11, 12);
      c.stroke();
    } else if (kind === 'fairy_wings' || kind === 'crystal_wings' || kind === 'aurora_wings') {
      c.globalAlpha = 0.82;
      shape(c, kind === 'aurora_wings' ? accent : col, c => {
        c.moveTo(0, 0);
        c.bezierCurveTo(q * 28, -42, q * 64, -28, q * 52, 4);
        c.bezierCurveTo(q * 36, 16, q * 12, 10, 0, 4);
        c.closePath();
      }, 2);
      shape(c, safeHex(accent, '#9cf4ff'), c => {
        c.moveTo(0, 6);
        c.bezierCurveTo(q * 22, 6, q * 44, 24, q * 28, 36);
        c.bezierCurveTo(q * 12, 34, q * 4, 18, 0, 10);
        c.closePath();
      }, 1.8);
      c.globalAlpha = 1;
    } else if (kind === 'blade_wings') {
      shape(c, col, c => { c.moveTo(0, -4); c.lineTo(q * 66, -34); c.lineTo(q * 54, -4); c.lineTo(q * 64, 16); c.lineTo(0, 12); c.closePath(); }, 2.2);
      c.strokeStyle = accent; c.lineWidth = 2.4; c.beginPath(); c.moveTo(q * 6, -2); c.lineTo(q * 56, -24); c.stroke();
    } else {
      // Feathered angel / gold_angel / flame_wings
      const fill = kind === 'gold_angel' ? '#ffe072' : kind === 'flame_wings' ? '#ff6a28' : '#fffaf0';
      shape(c, fill, c => {
        c.moveTo(0, 0);
        c.bezierCurveTo(q * 28, -40, q * 70, -34, q * 64, 8);
        c.bezierCurveTo(q * 50, 22, q * 30, 28, q * 18, 22);
        c.bezierCurveTo(q * 10, 26, q * 4, 18, 0, 12);
        c.closePath();
      }, 2.2);
      c.strokeStyle = kind === 'flame_wings' ? '#ffe066' : '#e6b83a'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(q * 10, 4); c.quadraticCurveTo(q * 34, -10, q * 54, 0);
      c.moveTo(q * 12, 9); c.quadraticCurveTo(q * 30, 4, q * 44, 12); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(q * 14, -4); c.quadraticCurveTo(q * 34, -22, q * 58, -8); c.stroke();
    }
    c.restore();
  }
  c.restore();
}

function drawCape(c, kind, col, accent, t, hip, lean) {
  if (!kind || kind === 'none') return;
  const sw = sin(t * 3.2) * 8;
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
  if (kind === 'tattered') {
    shape(c, safeHex(col, '#241a32'), c => {
      c.moveTo(-16, -50); c.lineTo(14, -50); c.lineTo(26 + sw, 42); c.lineTo(10 + sw * 0.6, 26); c.lineTo(-2 + sw, 46); c.lineTo(-18 + sw * 0.7, 30); c.lineTo(-32 + sw, 44); c.closePath();
    }, 2.2);
  } else {
    shape(c, kind === 'wizard_cloak' ? safeHex(col, '#422878') : safeHex(col, '#b82c3a'), c => {
      c.moveTo(-16, -52); c.lineTo(14, -52);
      c.quadraticCurveTo(28 + sw * 0.5, 4, 30 + sw, 42);
      c.lineTo(-26 + sw, 42);
      c.quadraticCurveTo(-24 + sw * 0.5, 4, -16, -52);
      c.closePath();
    }, 2.2);
    if (kind === 'royal_cape' || kind === 'hero_cape') {
      c.strokeStyle = accent; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-24 + sw, 38); c.lineTo(28 + sw, 38); c.stroke();
    }
    // Curved drapery cloth fold shadows
    c.strokeStyle = 'rgba(18,12,24,.18)'; c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-8, -44); c.quadraticCurveTo(-12 + sw * 0.4, 0, -14 + sw * 0.8, 36);
    c.moveTo(8, -44); c.quadraticCurveTo(14 + sw * 0.4, 0, 12 + sw * 0.8, 36);
    c.stroke();
  }
  c.restore();
}

function drawTail(c, kind, col, accent, t, hip) {
  if (!kind || kind === 'none') return;
  const sw = sin(t * 4) * 10;
  c.save(); c.translate(hip[0], hip[1]);
  if (kind === 'devil_tail') {
    limb(c, [[-8, 0], [-36, 12], [-52, -10 + sw * 0.6], [-48, -32 + sw]], 5, safeHex(col, '#a8222c'));
    shape(c, accent, c => { c.moveTo(-48, -44 + sw); c.lineTo(-40, -28 + sw); c.lineTo(-56, -28 + sw); c.closePath(); }, 1.6);
  } else if (kind === 'dragon_tail') {
    limb(c, [[-8, 0], [-42, 16], [-64, -4 + sw * 0.7]], 11, safeHex(col, '#4c8e58'));
    shape(c, accent, c => { c.moveTo(-64, -4 + sw * 0.7); c.lineTo(-82, -12 + sw * 0.7); c.lineTo(-76, 6 + sw * 0.7); c.closePath(); }, 1.8);
  } else if (kind === 'kitsune_tail') {
    for (const a of [-0.55, 0, 0.55]) {
      c.save(); c.translate(-10, -4); c.rotate(a + sw * 0.015);
      shape(c, col, c => { c.moveTo(0, 0); c.quadraticCurveTo(-24, -42, -52, -32); c.quadraticCurveTo(-40, 12, 0, 4); c.closePath(); }, 2);
      blob(c, -44, -22, 8, 8, '#fff', 0);
      c.restore();
    }
  } else if (kind === 'mermaid_tail') {
    shape(c, col, c => { c.moveTo(-16, -2); c.quadraticCurveTo(-42, 34, -26, 64); c.lineTo(-48, 82); c.lineTo(-14, 72); c.lineTo(14, 82); c.lineTo(2, 62); c.quadraticCurveTo(22, 34, 16, -2); c.closePath(); }, 2.2);
  }
  c.restore();
}

function drawHeadExtras(c, spec, t) {
  const { horns, halo, hat, accent, trim, shirt } = spec;
  // Halos (fast two-pass vector glow — avoids expensive Skia per-frame Gaussian shadowBlur)
  if (halo && halo !== 'none') {
    const col = halo === 'rainbow_halo' ? '#ff8ad8' : halo === 'lotus_halo' ? '#ffcf6a' : halo === 'crystal_halo' ? '#8ef0ff' : halo === 'dark_halo' ? '#a050ff' : '#ffe570';
    const lw = halo === 'star_halo' ? 3.2 : 4.2;
    c.save();
    c.strokeStyle = col;
    c.globalAlpha = 0.28; c.lineWidth = lw * 2.4;
    c.beginPath(); c.ellipse(1, -58, 24, 6.5, -0.04, 0, 7); c.stroke();
    c.globalAlpha = 1; c.lineWidth = lw;
    c.beginPath(); c.ellipse(1, -58, 24, 6.5, -0.04, 0, 7); c.stroke();
    if (halo === 'rainbow_halo') {
      c.strokeStyle = '#50f0ff'; c.lineWidth = 2.2;
      c.beginPath(); c.ellipse(1, -58, 29, 8.5, -0.04, 0, 7); c.stroke();
    }
    c.restore();
  }
  // Horns & animal ears
  if (horns && horns !== 'none') {
    if (horns === 'wolf_ears') {
      for (const q of [-1, 1]) shape(c, spec.skin, c => { c.moveTo(q * 16 - 8, -22); c.lineTo(q * 20, -48); c.lineTo(q * 16 + 10, -24); c.closePath(); }, 2);
    } else if (horns === 'antler_dark') {
      for (const q of [-1, 1]) {
        limb(c, [[q * 16, -22], [q * 28, -50], [q * 36, -64]], 4.2, '#3a2a28');
        limb(c, [[q * 24, -40], [q * 14, -56]], 3, '#3a2a28');
      }
    } else {
      const hCol = horns === 'crystal_horns' ? '#88eeff' : horns === 'flame_horns' ? '#ff7828' : horns === 'oni_spike' ? '#f4ede0' : '#f2d06b';
      for (const q of [-1, 1]) {
        shape(c, hCol, c => {
          c.moveTo(q * 14 - 5, -20);
          c.quadraticCurveTo(q * 34, -38, q * (horns === 'small_horns' ? 20 : 28), horns === 'small_horns' ? -40 : -58);
          c.quadraticCurveTo(q * 18, -32, q * 14 + 5, -20);
          c.closePath();
        }, 2);
      }
    }
  }
  // Extra hats / helmets / masks
  if (hat === 'wizard' || hat === 'witch') {
    shape(c, hat === 'witch' ? '#2c1e3e' : shirt, c => { c.moveTo(-40, -18); c.lineTo(42, -18); c.lineTo(0, -28); c.closePath(); }, 2.2);
    shape(c, hat === 'witch' ? '#3c2854' : shirt, c => { c.moveTo(-24, -20); c.quadraticCurveTo(-4, -74, 14, -84); c.quadraticCurveTo(14, -42, 24, -20); c.closePath(); }, 2.2);
    blob(c, 4, -36, 4.5, 4.5, accent, 1.4);
  } else if (hat === 'kabuto') {
    shape(c, shirt, c => { c.moveTo(-34, -14); c.bezierCurveTo(-38, -50, 38, -50, 34, -14); c.closePath(); }, 2.4);
    shape(c, accent, c => { c.moveTo(0, -26); c.lineTo(-22, -52); c.lineTo(-10, -48); c.lineTo(0, -34); c.lineTo(10, -48); c.lineTo(22, -52); c.closePath(); }, 1.8);
  } else if (hat === 'ninja' || hat === 'mask_hero') {
    shape(c, hat === 'ninja' ? '#1c202a' : shirt, c => c.roundRect(-24, hat === 'ninja' ? 4 : -14, 48, hat === 'ninja' ? 22 : 16, 6), 2);
  } else if (hat === 'pharaoh') {
    shape(c, '#e8b63a', c => { c.moveTo(-34, 14); c.lineTo(-30, -36); c.lineTo(30, -36); c.lineTo(34, 14); c.lineTo(22, 10); c.lineTo(20, -22); c.lineTo(-20, -22); c.lineTo(-22, 10); c.closePath(); }, 2.2);
    blob(c, 2, -28, 4.5, 4.5, '#2b70c8', 1.4);
  } else if (hat === 'viking') {
    shape(c, '#8c94a0', c => { c.moveTo(-28, -16); c.bezierCurveTo(-32, -48, 32, -48, 28, -16); c.closePath(); }, 2.2);
    for (const q of [-1, 1]) shape(c, '#fff6e0', c => { c.moveTo(q * 24, -22); c.quadraticCurveTo(q * 48, -32, q * 42, -56); c.quadraticCurveTo(q * 34, -36, q * 22, -32); c.closePath(); }, 2);
  } else if (hat === 'pirate') {
    shape(c, '#201c28', c => { c.moveTo(-40, -16); c.quadraticCurveTo(0, -58, 40, -16); c.quadraticCurveTo(0, -26, -40, -16); c.closePath(); }, 2.2);
    blob(c, 2, -28, 6, 6, '#f4f0e8', 1.4);
  } else if (hat === 'cowboy') {
    shape(c, '#7c4c28', c => c.ellipse(2, -18, 42, 8, -0.04, 0, 7), 2.2);
    shape(c, '#9a6034', c => c.roundRect(-22, -42, 44, 24, 8), 2.2);
  } else if (hat === 'astro') {
    c.strokeStyle = '#d4e6f8'; c.lineWidth = 4;
    c.fillStyle = 'rgba(180,235,255,0.22)';
    c.beginPath(); c.arc(1, -2, 36, 0, 7); c.fill(); c.stroke();
  } else if (hat === 'knight' || hat === 'fire_helm' || hat === 'miner') {
    const hc = hat === 'fire_helm' ? '#d83834' : hat === 'miner' ? '#e8b634' : '#aeb8c6';
    shape(c, hc, c => { c.moveTo(-29, -16); c.bezierCurveTo(-32, -52, 32, -52, 29, -16); c.closePath(); }, 2.4);
    if (hat === 'miner') blob(c, 16, -26, 6, 6, '#fff6a0', 1.6);
    if (hat === 'knight') shape(c, accent, c => { c.moveTo(0, -44); c.lineTo(-10, -64); c.lineTo(14, -56); c.closePath(); }, 1.6);
  } else if (hat === 'tophat') {
    shape(c, '#22202a', c => c.ellipse(0, -18, 36, 6, 0, 0, 7), 2);
    shape(c, '#2c2836', c => c.rect(-20, -60, 40, 42), 2.2);
  } else if (hat === 'flower_pin') {
    blob(c, -22, -22, 8, 8, accent, 1.8);
    blob(c, -22, -22, 3.2, 3.2, '#fff', 0);
  } else if (hat === 'krama_head') {
    shape(c, '#c8343a', c => c.roundRect(-30, -24, 60, 10, 4), 2);
    shape(c, '#f4f0e8', c => { c.moveTo(-24, -22); c.lineTo(-34, -44); c.lineTo(-16, -24); c.closePath(); }, 1.6);
  } else if (hat === 'pilot' || hat === 'fedora' || hat === 'safari' || hat === 'hermit_hat') {
    const hc = hat === 'hermit_hat' ? '#d8aa5a' : hat === 'pilot' ? '#24344e' : '#7c5c3e';
    shape(c, hc, c => c.ellipse(1, -18, 38, 7, 0, 0, 7), 2);
    shape(c, hc, c => { c.moveTo(-22, -18); c.lineTo(0, hat === 'hermit_hat' ? -56 : -42); c.lineTo(22, -18); c.closePath(); }, 2);
  } else if (hat === 'oni_mask') {
    shape(c, trim || '#e04040', c => c.roundRect(-18, -14, 42, 30, 8), 2);
    for (const fx of [0, 14]) blob(c, fx, -2, 4, 4, '#fff', 1);
  } else if (hat === 'skull_helm') {
    shape(c, '#f0ece4', c => c.roundRect(-24, -24, 52, 46, 16), 2.2);
    for (const ex of [-5, 17]) blob(c, ex, -2, 6, 7, '#18141c', 0);
  } else if (hat === 'jiangshi') {
    shape(c, '#20263a', c => c.roundRect(-28, -36, 56, 20, 4), 2);
    shape(c, '#f6d85a', c => c.rect(-6, -18, 16, 36), 1.8);
  }
  // Floating aura sparkles for supernatural characters
  if (spec.glow && spec.faction !== 'human') {
    const r = 40;
    for (let i = 0; i < 3; i++) {
      const a = t * 2.2 + i * 2.1;
      c.fillStyle = spec.accent || '#ffe678';
      c.beginPath(); c.arc(cos(a) * r, -12 + sin(a) * 18, 2.8, 0, 7); c.fill();
    }
  }
}

export function registerWorldChars(LOOK, LOOK_KM) {
  for (const s of WORLD_CHARS_LIST) {
    const baseHead = s.faction === 'robot'
      ? (s.head === 'robot_box' ? 'robot' : s.head)
      : (s.head === 'skull' || s.head === 'yak' ? 'yak' : s.head === 'ghost' ? 'ghost' : undefined);
    const baseHat = ['cap', 'cap_teal', 'crown', 'mukot', 'yak_crown', 'apsara', 'tiara', 'chef', 'hardhat', 'palm'].includes(s.hat) ? s.hat : undefined;
    const isFemale = s.gender === 'f';

    const scaryUp = getScarySpecUpgrade(s);
    LOOK[s.key] = {
      ...(baseHead ? { head: baseHead } : {}),
      skin: s.skin,
      hair: s.hair,
      style: s.style,
      shirt: s.shirt,
      pants: s.pants,
      sleeve: 1,
      bottom: s.bottom === 'mermaid' ? 'sarong' : s.bottom,
      shorts: s.bottom === 'shorts' ? 1 : undefined,
      hat: baseHat,
      collar: s.faction === 'angel' || s.hat === 'mukot' || s.hat === 'yak_crown' ? '#f5cf64' : undefined,
      armor: s.faction === 'demon' && s.scale > 1.3 ? s.trim : undefined,
      tusks: s.tusks ? 1 : undefined,
      yakBrow: s.faction === 'demon' && !s.head?.includes('ghost') ? 1 : undefined,
      glasses: s.hat === 'glasses' ? 1 : undefined,
      headset: s.hat === 'headset' ? 1 : undefined,
      band: s.hat === 'band' ? s.accent : undefined,
      botLed: s.botLed,
      botBadge: s.botBadge,
      glow: s.glow ? 1 : undefined,
      glowCol: s.glowCol,
      scale: s.scale,
      wide: s.wide,
      big: s.big !== 1 ? s.big : undefined,
      _worldSpec: s,
      ...(scaryUp?.scaryFace ? { _scaryFace: scaryUp.scaryFace } : {}),
      _backLayer(c, st, hip, lean) {
        const sh = [hip[0] + sin(lean) * 50, hip[1] - cos(lean) * 50];
        drawTail(c, s.tail, s.shirt, s.accent, st.t, hip);
        drawCape(c, s.cape, s.shirt, s.accent, st.t, hip, lean);
        drawWings(c, s.wings, s.trim || s.shirt, s.accent, st.t, sh, lean);
      },
      ...(scaryUp?.frontLayer ? { _frontLayer: scaryUp.frontLayer } : {}),
      _headLayer(c, st) {
        if (scaryUp?.headLayer) scaryUp.headLayer(c, st);
        drawHeadExtras(c, s, st.t);
      },
    };
    if (LOOK_KM) LOOK_KM[s.key] = s.km;
  }
}

export function getWorldCharVoiceInfo(lookKey) {
  const s = WORLD_CHARS_MAP[String(lookKey || '')];
  if (!s) return null;
  // Always use clear natural Cambodian studio voices (skip muffled/distorted demon/robot/ethereal prompts)
  const isFem = s.gender === 'f';
  if (s.age === 'child') return { id: isFem ? 'child_f' : 'child_m', prompt: isFem ? 'clear bright natural young Cambodian girl voice, studio microphone' : 'clear bright natural young Cambodian boy voice, studio microphone' };
  if (s.age === 'elder') return { id: isFem ? 'elder_f' : 'elder_m', prompt: isFem ? 'clear gentle warm elderly Cambodian grandmother voice, studio microphone' : 'clear wise calm elderly Cambodian grandfather voice, studio microphone' };
  if (s.age === 'young') return { id: isFem ? 'young_f' : 'young_m', prompt: isFem ? 'clear bright warm natural young Cambodian woman voice, studio microphone' : 'clear friendly natural young Cambodian man voice, studio microphone' };
  return { id: isFem ? 'adult_f' : 'adult_m', prompt: isFem ? 'clear warm natural adult Cambodian female voice, studio microphone' : 'clear confident warm natural adult Cambodian male voice, studio microphone' };
}
