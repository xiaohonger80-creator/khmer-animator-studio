// Cinematic Hero, Dragon & Kaiju Special Attack FX (`hero-action-fx.js`)
// Non-destructive hooks on Stage.prototype._beforeActor & _afterActor.
// Zero shadowBlur, layered radial/linear gradients, Eco-aware, 60fps safe!
import { Stage } from './stage.js';
import { isEcoActive } from './perf-tabs.js';

const { sin, cos, abs, max, min, PI } = Math;
const TAU = PI * 2;

const SPECIAL_LOOKS = new Set([
  'godzilla', 'asian_dragon', 'khmer_naga', 'euro_dragon', 'ice_dragon', 'phoenix_myth',
  'hero_iron', 'hero_thor', 'hero_strange', 'hero_saiyan', 'hero_ultra',
]);

const radGlow = (c, x, y, r, col) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
};

// Decide whether a character's signature attack FX should fire right now
function fxLevel(pose, actCtx, look, t) {
  if (!SPECIAL_LOOKS.has(look)) return 0;
  const mood = actCtx?.scene?.mood || '';
  const isEpic = mood === 'epic' || mood === 'tense';
  const a = String(pose?.action || '');
  const attacking = /angry|point|cheer|sword|spear|bow|shield|float|push/.test(a);
  if (look === 'hero_saiyan' || look === 'hero_ultra' || look === 'hero_strange') return isEpic || attacking ? 1 : 0.65;
  if (attacking) return 1;
  if (isEpic) return (sin(t * 2.1) > -0.35 ? 1 : 0.25);
  return 0;
}

// ---------- Behind-Actor FX (_beforeActor) ----------
function drawStrangePortal(c, t, strength) {
  const r = 68 * (0.9 + strength * 0.12);
  c.save(); c.translate(-12, -88);
  radGlow(c, 0, 0, r * 1.45, `rgba(255,172,42,${0.32 * strength})`);
  // Two counter-rotating sacred mandala spark rings
  c.save(); c.rotate(t * 1.6);
  c.strokeStyle = `rgba(255,212,92,${0.92 * strength})`; c.lineWidth = 4.2;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  c.strokeStyle = `rgba(255,120,24,${0.8 * strength})`; c.lineWidth = 2.6;
  c.setLineDash([12, 8]);
  c.beginPath(); c.arc(0, 0, r * 0.78, 0, TAU); c.stroke();
  c.setLineDash([]);
  // Sacred square runes
  for (let i = 0; i < 2; i++) {
    c.save(); c.rotate(i * PI / 4);
    c.strokeStyle = `rgba(254,240,138,${0.65 * strength})`; c.lineWidth = 2;
    c.strokeRect(-r * 0.56, -r * 0.56, r * 1.12, r * 1.12);
    c.restore();
  }
  c.restore();
  // Orbiting orange spark streaks thrown tangentially off rim
  for (let i = 0; i < 10; i++) {
    const a = t * 2.6 + i * (TAU / 10);
    const px = cos(a) * r, py = sin(a) * r;
    c.strokeStyle = `rgba(255,190,68,${0.85 * strength})`; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - sin(a) * 14, py + cos(a) * 14); c.stroke();
  }
  c.restore();
}

function drawKiAura(c, t, strength, silver = false) {
  const pulse = 1 + sin(t * 16) * 0.06;
  const colCore = silver ? 'rgba(224,242,254,0.88)' : 'rgba(254,240,138,0.92)';
  const colMid = silver ? 'rgba(125,211,252,0.5)' : 'rgba(250,204,21,0.5)';
  const colOut = silver ? 'rgba(56,189,248,0.28)' : 'rgba(249,115,22,0.28)';
  c.save(); c.translate(0, -86);
  radGlow(c, 0, -10, 128 * pulse, colOut);
  // Dynamic organic flame spikes fanning around shoulders & soaring above hair (no flat bottom box!)
  for (const [layerScale, fillCol, strokeCol] of [[1.0, colMid, colCore], [0.76, 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0.6)']]) {
    c.beginPath();
    c.moveTo(-42 * layerScale, 82);
    c.quadraticCurveTo(-70 * layerScale, 36, -54 * layerScale, 4);
    c.lineTo(-76 * layerScale, -18 - abs(sin(t * 14)) * 14);
    c.lineTo(-48 * layerScale, -36);
    c.lineTo(-64 * layerScale, -82 - abs(cos(t * 17)) * 18);
    c.lineTo(-32 * layerScale, -72);
    c.lineTo(-30 * layerScale, -124 - abs(sin(t * 19 + 1)) * 22);
    c.lineTo(-8 * layerScale, -98);
    c.lineTo(0, -142 - abs(cos(t * 15)) * 24);
    c.lineTo(10 * layerScale, -96);
    c.lineTo(30 * layerScale, -124 - abs(sin(t * 18 + 2)) * 20);
    c.lineTo(34 * layerScale, -72);
    c.lineTo(66 * layerScale, -80 - abs(cos(t * 16 + 1)) * 16);
    c.lineTo(48 * layerScale, -36);
    c.lineTo(76 * layerScale, -16 - abs(sin(t * 15 + 2)) * 12);
    c.lineTo(54 * layerScale, 4);
    c.quadraticCurveTo(70 * layerScale, 38, 42 * layerScale, 82);
    c.quadraticCurveTo(0, 92, -42 * layerScale, 82);
    c.closePath();
    c.fillStyle = fillCol; c.fill();
    c.strokeStyle = strokeCol; c.lineWidth = 2.6; c.stroke();
  }
  // Rising Ki spark motes
  for (let i = 0; i < 6; i++) {
    const k = (t * 1.9 + i * 0.17) % 1;
    const sx = sin(i * 2.4 + t * 5) * 44, sy = 70 - k * 210;
    c.fillStyle = silver ? `rgba(186,230,253,${1 - k})` : `rgba(254,249,195,${1 - k})`;
    c.beginPath(); c.arc(sx, sy, 3.2 * (1 - k * 0.5), 0, TAU); c.fill();
  }
  c.restore();
}

// ---------- In-Front / Beam FX (_afterActor) ----------
function drawAtomicBreath(c, t, strength) {
  // Locked precisely to Godzilla's real snout (`drawGodzilla` scales by 1.18, snout at (58, -176) -> (68, -208)!)
  const len = 340 * (0.88 + 0.12 * sin(t * 20));
  const w = 16 + sin(t * 26) * 3;
  c.save(); c.translate(68, -208);
  radGlow(c, 0, 0, 52, `rgba(56,189,248,${0.8 * strength})`);
  // Outer roaring cyan beam cone
  const og = c.createLinearGradient(0, 0, len, 0);
  og.addColorStop(0, `rgba(14,165,233,${0.92 * strength})`);
  og.addColorStop(0.7, `rgba(56,189,248,${0.7 * strength})`);
  og.addColorStop(1, 'rgba(56,189,248,0)');
  c.fillStyle = og;
  c.beginPath(); c.moveTo(0, -w * 0.65); c.lineTo(len, -w * 2.0); c.lineTo(len, w * 2.0); c.lineTo(0, w * 0.65); c.closePath(); c.fill();
  // Pure white-blue high-energy core
  const cg = c.createLinearGradient(0, 0, len * 0.9, 0);
  cg.addColorStop(0, `rgba(255,255,255,${0.96 * strength})`);
  cg.addColorStop(0.65, `rgba(186,230,253,${0.88 * strength})`);
  cg.addColorStop(1, 'rgba(186,230,253,0)');
  c.fillStyle = cg;
  c.beginPath(); c.moveTo(0, -w * 0.35); c.lineTo(len * 0.92, -w * 0.68); c.lineTo(len * 0.92, w * 0.68); c.lineTo(0, w * 0.35); c.closePath(); c.fill();
  // Crackling expanding plasma rings traveling down beam
  for (let i = 0; i < 4; i++) {
    const k = (t * 2.8 + i * 0.25) % 1;
    const rx = 28 + k * len * 0.82;
    c.strokeStyle = `rgba(224,242,254,${(1 - k) * 0.9 * strength})`; c.lineWidth = 3;
    c.beginPath(); c.ellipse(rx, 0, 7, w * (0.7 + k * 1.1), 0, 0, TAU); c.stroke();
  }
  c.restore();
}

function drawElementalBreath(c, ox, oy, t, strength, ice = false) {
  const len = 290 * (0.85 + 0.15 * sin(t * 16));
  c.save(); c.translate(ox, oy);
  radGlow(c, 0, 0, 42, ice ? 'rgba(125,211,252,0.72)' : 'rgba(251,146,60,0.76)');
  const bg = c.createLinearGradient(0, 0, len, 0);
  if (ice) {
    bg.addColorStop(0, `rgba(224,242,254,${0.95 * strength})`);
    bg.addColorStop(0.5, `rgba(56,189,248,${0.7 * strength})`);
    bg.addColorStop(1, 'rgba(14,165,233,0)');
  } else {
    bg.addColorStop(0, `rgba(254,240,138,${0.95 * strength})`);
    bg.addColorStop(0.45, `rgba(249,115,22,${0.82 * strength})`);
    bg.addColorStop(1, 'rgba(220,38,38,0)');
  }
  c.fillStyle = bg;
  c.beginPath();
  c.moveTo(0, -10); c.quadraticCurveTo(len * 0.5, -52 + sin(t * 14) * 12, len, -66);
  c.lineTo(len, 66); c.quadraticCurveTo(len * 0.5, 52 - sin(t * 14) * 12, 0, 10);
  c.closePath(); c.fill();
  // Flying glowing embers or frost crystal shards
  for (let i = 0; i < 8; i++) {
    const k = (t * 2.2 + i * 0.13) % 1;
    const px = 14 + k * len * 0.94;
    const py = sin(i * 2.1 + t * 9) * (12 + k * 42);
    c.fillStyle = ice ? `rgba(240,249,255,${1 - k})` : `rgba(254,249,195,${1 - k})`;
    if (ice) {
      c.save(); c.translate(px, py); c.rotate(t * 4 + i);
      c.beginPath(); c.moveTo(-6, 0); c.lineTo(0, -4); c.lineTo(6, 0); c.lineTo(0, 4); c.closePath(); c.fill();
      c.restore();
    } else {
      c.beginPath(); c.arc(px, py, 3.8 * (1 - k * 0.4), 0, TAU); c.fill();
    }
  }
  c.restore();
}

function drawRepulsorBeam(c, t, strength) {
  const len = 170;
  // Chest arc reactor pulse
  radGlow(c, 4, -84, 24, `rgba(125,211,252,${0.65 * strength})`);
  // Palm repulsor laser beam shooting cleanly forward from raised hand
  c.save(); c.translate(36, -106);
  radGlow(c, 0, 0, 28, `rgba(254,240,138,${0.88 * strength})`);
  const g = c.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, `rgba(255,255,255,${0.98 * strength})`);
  g.addColorStop(0.55, `rgba(56,189,248,${0.84 * strength})`);
  g.addColorStop(1, 'rgba(56,189,248,0)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, -5); c.lineTo(len, -10); c.lineTo(len, 10); c.lineTo(0, 5); c.closePath(); c.fill();
  c.fillStyle = `rgba(255,255,255,${0.92 * strength})`;
  c.fillRect(0, -2.5, len * 0.72, 5);
  c.restore();
}

function drawThorLightning(c, t, strength) {
  if (sin(t * 14) < -0.55) return; // brisk crackling flicker
  c.save();
  radGlow(c, 48, -110, 78, `rgba(125,211,252,${0.36 * strength})`);
  for (let b = 0; b < 2; b++) {
    const startX = b === 0 ? 40 : 78;
    const pts = [[startX, -380]];
    for (let i = 1; i <= 7; i++) {
      pts.push([startX + sin(t * 32 + i * 2.7 + b * 4) * 20, -380 + i * 54]);
    }
    c.strokeStyle = `rgba(56,189,248,${0.75 * strength})`; c.lineWidth = 8.5; c.lineJoin = 'round';
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${0.95 * strength})`; c.lineWidth = 3;
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
  }
  c.restore();
}

function drawEnergyBlast(c, t, strength, silver = false) {
  if (sin(t * 9) < 0.05) return;
  const len = 280;
  c.save(); c.translate(36, -86);
  radGlow(c, 0, 0, 38, silver ? 'rgba(186,230,253,0.75)' : 'rgba(96,165,250,0.75)');
  const g = c.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, `rgba(255,255,255,${0.95 * strength})`);
  g.addColorStop(0.55, silver ? `rgba(125,211,252,${0.8 * strength})` : `rgba(59,130,246,${0.8 * strength})`);
  g.addColorStop(1, 'rgba(59,130,246,0)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, -10); c.lineTo(len, -24); c.lineTo(len, 24); c.lineTo(0, 10); c.closePath(); c.fill();
  c.restore();
}

function drawFlyingFx(c, look, t, isCustom) {
  c.save();
  // 1. Iron Man blazing boot & palm jet thrusters (matched to aerodynamic trailing boots!)
  if (look === 'hero_iron') {
    for (const [jx, jy, len] of [[-42, -30, 72], [-30, -20, 66], [-28, -90, 44]]) {
      const f = 0.85 + sin(t * 28 + jx) * 0.15;
      radGlow(c, jx - 10, jy + 12, 26, 'rgba(56,189,248,0.62)');
      const jg = c.createLinearGradient(jx, jy, jx - len * f, jy + len * 0.45 * f);
      jg.addColorStop(0, 'rgba(255,255,255,0.96)');
      jg.addColorStop(0.35, 'rgba(254,240,138,0.88)');
      jg.addColorStop(0.7, 'rgba(56,189,248,0.58)');
      jg.addColorStop(1, 'rgba(56,189,248,0)');
      c.fillStyle = jg;
      c.beginPath();
      c.moveTo(jx - 3, jy - 6);
      c.lineTo(jx - len * f, jy + len * 0.45 * f);
      c.lineTo(jx + 6, jy + 7);
      c.closePath(); c.fill();
    }
  }
  // 2. Supersonic shockwave halo around flying superheroes
  if (/^hero_(super|thor|wonder|saiyan|ultra|flash)$/.test(look)) {
    const r = 52 + sin(t * 14) * 5;
    c.strokeStyle = 'rgba(224,242,254,0.68)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(-6, -86, 16, r, 0.25, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.42)'; c.lineWidth = 1.8;
    c.beginPath(); c.ellipse(-28, -80, 12, r * 0.82, 0.25, 0, TAU); c.stroke();
  }
  // 3. Soft drifting cloud wisps underneath dragons, birds, angels, and Ap
  if (/dragon|phoenix|naga|angel|ap|griffin|unicorn/.test(look)) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.45 + i * 0.34) % 1;
      const cx = -30 - k * 110, cy = (isCustom ? -16 : -2) + sin(t * 3 + i * 2) * 8;
      c.fillStyle = `rgba(255,255,255,${(1 - k) * 0.56})`;
      c.beginPath(); c.ellipse(cx, cy, 24 + k * 14, 9, 0, 0, TAU); c.fill();
    }
  }
  // 4. Crisp horizontal speed wind streaks rushing past behind every flyer
  for (let i = 0; i < 4; i++) {
    const k = (t * 1.4 + i * 0.27) % 1;
    const wy = -152 + i * 44;
    const wx = -24 - k * 90;
    const wlen = 36 + (i % 2) * 26;
    c.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.72})`; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx - wlen, wy + 5); c.stroke();
  }
  c.restore();
}

let installed = false;
export function installHeroActionFx() {
  if (installed) return;
  installed = true;

  const prevBefore = Stage.prototype._beforeActor;
  Stage.prototype._beforeActor = function heroBeforeHook(c, a, pose, ax, ay, dir, sc, look, t, actCtx) {
    if (prevBefore) prevBefore.call(this, c, a, pose, ax, ay, dir, sc, look, t, actCtx);
    try {
      if (isEcoActive()) return;
      const isFly = !!(actCtx?.flyAct || (pose?.y ?? 0) < -60);
      const yOff = actCtx?.isCustomFly ? 0 : (pose?.y || 0);
      const str = fxLevel(pose, actCtx, look, t);
      if (str <= 0 && !isFly) return;
      c.save(); c.translate(ax, ay); c.scale(sc * dir, sc); c.translate(0, yOff);
      if (isFly) drawFlyingFx(c, look, t, !!actCtx?.isCustomFly);
      if (str > 0) {
        if (look === 'hero_strange') drawStrangePortal(c, t, str);
        else if (look === 'hero_saiyan') drawKiAura(c, t, str, false);
        else if (look === 'hero_ultra') drawKiAura(c, t, str, true);
      }
      c.restore();
    } catch { /* never break render */ }
  };

  const prevAfter = Stage.prototype._afterActor;
  Stage.prototype._afterActor = function heroAfterHook(c, a, pose, ax, ay, dir, sc, look, t, actCtx) {
    if (prevAfter) prevAfter.call(this, c, a, pose, ax, ay, dir, sc, look, t, actCtx);
    try {
      if (isEcoActive()) return;
      const str = fxLevel(pose, actCtx, look, t);
      if (str <= 0) return;
      const yOff = actCtx?.isCustomFly ? 0 : (pose?.y || 0);
      c.save(); c.translate(ax, ay); c.scale(sc * dir, sc); c.translate(0, yOff);
      if (look === 'godzilla') drawAtomicBreath(c, t, str);
      else if (look === 'asian_dragon') drawElementalBreath(c, 84, -142, t, str, false);
      else if (look === 'euro_dragon') drawElementalBreath(c, 86, -152, t, str, false);
      else if (look === 'ice_dragon') drawElementalBreath(c, 86, -152, t, str, true);
      else if (look === 'khmer_naga') drawElementalBreath(c, 22, -206, t, str * 0.85, false);
      else if (look === 'phoenix_myth') drawElementalBreath(c, 42, -118, t, str * 0.72, false);
      else if (look === 'hero_iron') drawRepulsorBeam(c, t, str);
      else if (look === 'hero_thor') drawThorLightning(c, t, str);
      else if (look === 'hero_saiyan') drawEnergyBlast(c, t, str, false);
      else if (look === 'hero_ultra') drawEnergyBlast(c, t, str, true);
      c.restore();
    } catch { /* never break render */ }
  };
}
