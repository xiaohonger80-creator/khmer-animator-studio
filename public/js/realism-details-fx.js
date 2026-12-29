// Real-Life Visual Details Engine (Characters · Props · Scenes — Feature #54!).
// Pure additive hooks (_beforeActor, _afterActor, _afterWorld) with ZERO edits to stage.js / rig.js.
// Strict performance rules: ZERO shadowBlur, deterministic math, Eco-aware, try/catch safe.
import { Stage } from './stage.js';
import { isEcoActive } from './perf-tabs.js';
import { cinemaConfig } from './cinema-config.js';
import { INDOOR, FRONT_PROPS } from './places.js';
import { infoOf, inUse } from './names.js';
import { LOOK, quadHeadPos } from './rig.js';

const { sin, cos, abs, min, max, floor, PI } = Math;
const TAU = PI * 2;
const clamp = (v, a, b) => max(a, min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const HZ = 30;
const sampleTrip = (a, x) => {
  if (!a || a.length < 2) return 0;
  const i = clamp(floor(x * HZ), 0, a.length - 2);
  return lerp(a[i], a[i + 1], clamp(x * HZ - i, 0, 1));
};
const PROP_DEPTH = { mango: 44, tent: 40, well: 30, drum: 18, table: 22, cart: 24, compost: 14, ship: 40, bus: 50, house: 60, tree: 44, plane: 60, bed: 30, tv: 34, computer: 26, car: 40, truck: 44, tuktuk: 38, tractor: 38, oxcart: 40, motorbike: 26, bicycle: 24, bridge: 46, brokenbridge: 22 };

function propDepthY(q, S) {
  const inf = infoOf(q.name);
  const off = PROP_DEPTH[q.name] ?? (inf?.back ? 44 : inf?.h > 100 ? 26 : 12);
  return S.g - off * S.u;
}

function actorHeadLocal(ax, ay, pose, look, dir, sc, lt) {
  const L = LOOK[look] || LOOK.boy;
  const asc = sc * (L.scale || 1);
  if (L.quadruped) {
    const qh = quadHeadPos(L, pose || {}, lt || 0);
    return { x: ax + qh.lx * asc * dir, y: ay + qh.ly * asc, asc, r: 31 * asc * (L.big || 1) };
  }
  const hipY = -78 + (pose?.bob || 0), lean = (pose?.lean || 0) + (L.stoop || 0);
  const shX = sin(lean) * 50, shY = hipY - cos(lean) * 50;
  let lx = shX + sin(lean + (pose?.head || 0)) * 33;
  let ly = shY - cos(lean + (pose?.head || 0)) * 33 - (L.big ? 6 : 0);
  if (pose?.rot) {
    const k = pose.rot / (-PI / 2), cr = cos(pose.rot), sr = sin(pose.rot);
    const rx = 86 * k + lx * cr - ly * sr, ry = -16 * k + lx * sr + ly * cr;
    lx = rx; ly = ry;
  }
  return { x: ax + lx * asc * dir, y: ay + ((pose?.y || 0) + ly) * asc, asc, r: 31 * asc * (L.big || 1) };
}

function resolveActorState(actor, lt, ctxInfo) {
  const sg = ctxInfo?.sg;
  const role = actor?.role || '';
  const off = role ? (role.charCodeAt(0) % 7) * 0.37 : 0;
  const localT = lt - off;
  const curT = (sg?.t0 || 0) + localT;
  const tr = role ? sg?.tracks?.[role] : null;
  let seg = null;
  if (Array.isArray(tr) && tr.length) {
    for (let i = tr.length - 1; i >= 0; i--) {
      if (tr[i].t <= curT) { seg = tr[i]; break; }
    }
    if (!seg) seg = tr[0];
  }
  const moving = !!(seg?.moving && curT < (seg.te ?? Infinity));
  const rawAct = seg?.action || '';
  const act = moving ? rawAct : (rawAct === 'walk' || rawAct === 'run' || rawAct === 'sneak' ? (seg?.x0 === seg?.x1 ? rawAct : 'idle') : rawAct);
  const beat = sg?.beats?.find(b => curT >= (b.t0 ?? 0) && curT < (b.t1 ?? Infinity));
  const emo = seg?.emo || (beat?.who === role ? beat?.emo : '') || '';
  return { act, emo, moving };
}

const EFFORT_RE = /run|dig|push|hammer|harvest|lift|chop|axe|climb|shovel|swim|jacks|pull|carry|bucket/;
const HOT_PROP_RE = /cook|pot|soup|bowl|cup|coffee|tea|rice|noodle|cake|fire|candle|lamp|pan|kettle|grill|stove/i;
const GLOW_PROP_RE = /fire|candle|lamp|lantern|streetlight|bulb/i;
const SHINY_PROP_RE = /gold|crystal|trophy|crown|gem|diamond|coin|money|gift|ring|medal|jewel/i;
const BOTANICAL_RE = /tree|mango|palm|bamboo|flower|lotus|garden|bush|plant|rice|field/i;
const TECH_PROP_RE = /computer|laptop|tv|screen|phone|tablet|monitor|radio/i;

// Matches places.js sky() sun/moon position: dusk sun is LEFT (0.24 -> shadow falls RIGHT +dx); others are RIGHT (0.76 -> shadow falls LEFT -dx).
function sunShadowOffset(time = 'day') {
  if (time === 'dusk' || time === 'evening') return { dx: 18, alpha: 0.19 };
  if (time === 'dawn' || time === 'morning') return { dx: -16, alpha: 0.17 };
  if (time === 'night') return { dx: -6, alpha: 0.22 };
  return { dx: -5, alpha: 0.15 };
}

function drawGroundedShadow(c, x, y, rx, ry, time = 'day', lift = 0) {
  const s = sunShadowOffset(time);
  const fade = clamp(1 - lift / 120, 0.35, 1);
  c.save();
  c.translate(x + s.dx * fade, y + 1);
  c.scale(1, clamp(ry / max(1, rx), 0.15, 0.5));
  c.fillStyle = time === 'night'
    ? `rgba(8, 12, 26, ${s.alpha * fade})`
    : `rgba(28, 18, 22, ${s.alpha * fade})`;
  c.beginPath();
  c.arc(0, 0, rx * (1 - lift / 260), 0, TAU);
  c.fill();
  c.restore();
}

function drawSparkle4(c, x, y, r, rot = 0, col = '#fff8c4', alpha = 0.9) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalAlpha = clamp(alpha, 0, 1);
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(0, 0, r, 0);
  c.quadraticCurveTo(0, 0, 0, r);
  c.quadraticCurveTo(0, 0, -r, 0);
  c.quadraticCurveTo(0, 0, 0, -r);
  c.fill();
  c.restore();
}

// ---------- 1. Character Real-Life Grounding & Micro-Emotion Details ----------
function drawActorBeforeDetails(c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
  if (!cinemaConfig.enabled || !cinemaConfig.realDetails) return;
  if (ctxInfo?.inRide) return;
  const scene = ctxInfo?.scene;
  const time = scene?.time || 'day';
  const eco = (() => { try { return isEcoActive(); } catch { return false; } })();

  // Directional grounded contact shadow scaled by jump height, actor look scale & body size
  const asc = sc * (LOOK[look]?.scale || 1);
  const lift = max(0, -(pose?.y || 0));
  const rx = 34 * asc;
  const ry = 8.5 * asc;
  drawGroundedShadow(c, ax, ay, rx, ry, time, lift);

  // Wet ground / riverbank reflection sheen beneath standing actor
  if (!eco && scene && (scene.weather === 'rain' || scene.weather === 'storm' || scene.place === 'river' || scene.place === 'lake')) {
    c.save();
    c.globalAlpha = 0.13;
    c.fillStyle = time === 'night' ? '#93c5fd' : '#e2f2ff';
    c.beginPath();
    c.ellipse(ax, ay + 14 * asc, 24 * asc, 12 * asc, 0, 0, TAU);
    c.fill();
    c.restore();
  }
}

function drawActorAfterDetails(c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
  if (!cinemaConfig.enabled || !cinemaConfig.realDetails) return;
  if (ctxInfo?.inRide) return;
  const eco = (() => { try { return isEcoActive(); } catch { return false; } })();
  const scene = ctxInfo?.scene;
  const time = scene?.time || 'day';
  const weather = scene?.weather || 'clear';
  const { act, emo } = resolveActorState(actor, lt, ctxInfo);
  const head = actorHeadLocal(ax, ay, pose, look, dir, sc, lt);
  const headX = head.x;
  const headY = head.y;
  const asc = head.asc;

  c.save();

  // Effort / nervous animated sweat drops near forehead
  if (EFFORT_RE.test(act) || emo === 'scared' || emo === 'nervous') {
    const drops = eco ? 1 : 2;
    for (let i = 0; i < drops; i++) {
      const p = (lt * 2.1 + i * 0.5) % 1;
      const sx = headX - dir * (22 + p * 12) * asc + i * 8 * asc;
      const sy = headY - 12 * asc + p * 20 * asc;
      c.globalAlpha = (1 - p) * 0.85;
      c.fillStyle = '#bae6fd';
      c.strokeStyle = '#0369a1';
      c.lineWidth = max(0.8, 1.1 * asc);
      c.beginPath();
      c.moveTo(sx, sy - 5 * asc);
      c.quadraticCurveTo(sx + 4.5 * asc, sy + 2 * asc, sx, sy + 5 * asc);
      c.quadraticCurveTo(sx - 4.5 * asc, sy + 2 * asc, sx, sy - 5 * asc);
      c.fill();
      c.stroke();
    }
  }

  // Angry / stressed cartoon steam puffs rising above temples
  if (emo === 'angry' && !eco) {
    for (let i = 0; i < 2; i++) {
      const p = (lt * 1.9 + i * 0.5) % 1;
      const px = headX + (i ? 20 : -20) * asc;
      const py = headY - 26 * asc - p * 18 * asc;
      c.globalAlpha = (1 - p) * 0.55;
      c.fillStyle = '#fecaca';
      c.beginPath();
      c.arc(px, py, (4 + p * 6) * asc, 0, TAU);
      c.fill();
    }
  }

  // Sad teardrop glints
  if (emo === 'sad' || act === 'cry') {
    const p = (lt * 2.4) % 1;
    c.globalAlpha = (1 - p) * 0.88;
    c.fillStyle = '#7dd3fc';
    c.beginPath();
    c.ellipse(headX + dir * 10 * asc, headY + 4 * asc + p * 18 * asc, 2.2 * asc, 4 * asc, 0, 0, TAU);
    c.fill();
  }

  // Happy / cheer / laugh sparkles
  if ((emo === 'happy' || emo === 'excited' || act === 'cheer' || act === 'laugh') && !eco) {
    const p = (lt * 1.6) % 1;
    drawSparkle4(c, headX + dir * 26 * asc, headY - 18 * asc - sin(p * PI) * 8 * asc, 5.5 * asc * sin(p * PI + 0.2), lt * 2, '#fef08a', 0.85 * sin(p * PI));
    drawSparkle4(c, headX - dir * 24 * asc, headY - 6 * asc - cos(p * PI) * 5 * asc, 4 * asc, -lt * 1.5, '#fde68a', 0.7);
  }

  // Cool-weather breath puff (dawn, rain, storm, night outdoors)
  if (!eco && scene && !INDOOR.has(scene.place) && (weather === 'rain' || weather === 'storm' || time === 'dawn' || time === 'night')) {
    const bp = (lt * 0.65) % 1;
    if (bp < 0.6) {
      const k = bp / 0.6;
      c.globalAlpha = (1 - k) * 0.24;
      c.fillStyle = '#f1f5f9';
      c.beginPath();
      c.arc(headX + dir * (16 + k * 24) * asc, headY + 12 * asc - k * 10 * asc, (3 + k * 8) * asc, 0, TAU);
      c.fill();
    }
  }

  // Footstep heel-strike impact ring when actively walking or running
  if (act === 'walk' || act === 'run') {
    const freq = act === 'run' ? 5.5 : 3.3;
    const fp = (lt * freq) % 1;
    if (fp < 0.35) {
      const k = fp / 0.35;
      c.globalAlpha = (1 - k) * 0.34;
      c.strokeStyle = weather === 'rain' || weather === 'storm' ? '#dbeafe' : '#ede0c8';
      c.lineWidth = max(1, 1.5 * asc);
      c.beginPath();
      c.ellipse(ax - dir * 10 * asc, ay + 1 * asc, (8 + k * 16) * asc, (2.2 + k * 4.5) * asc, 0, 0, TAU);
      c.stroke();
    }
  }

  c.restore();
}

// ---------- 2. Living Prop Details (Steam · Sparks · Glints · Petals · Ground Shadows) ----------
function drawPropLivingDetails(c, frame, eco) {
  const { sg, W, H, S, t, lt, zoom = 1, cx = W / 2, cy = H / 2, shake = 0 } = frame;
  const scene = sg?.scene;
  if (!scene?.props?.length) return;
  const u = S?.u || min(W, H) / 720;
  const time = scene.time || 'day';
  const span = W * 0.42;
  const trav = sampleTrip(sg?.trip?.d, lt) * (1.5 * u);
  const used = new Set((scene.actors || []).flatMap(a => (sg?.tracks?.[a.role] || []).map(s => inUse(s.action)).filter(Boolean)));

  c.save();
  // Match Stage.drawScene camera transform so prop FX lock onto zoomed/panned/travelling props
  c.translate(W / 2 + shake, H / 2);
  c.scale(zoom, zoom);
  c.translate(-cx, -cy);

  for (let pi = 0; pi < scene.props.length; pi++) {
    const q = scene.props[pi];
    const name = String(q.name || '');
    if (used.has(name)) continue;
    const px = W / 2 + q.x * span - trav;
    if (abs(px - W / 2) > W) continue;
    const isFront = FRONT_PROPS.has(name);
    const py = isFront ? (S?.g ?? H * 0.8) + 12 * u : propDepthY(q, S || { g: H * 0.8, u });

    // Grounded contact shadow matched to sun direction
    if (!isFront && !/cloud|sun|moon|star|planet/.test(name)) {
      drawGroundedShadow(c, px, py - 2 * u, 36 * u, 8 * u, time, 0);
    }

    // Rising translucent steam wisps from food, drinks, pots
    if (HOT_PROP_RE.test(name) && !GLOW_PROP_RE.test(name)) {
      const count = eco ? 1 : 3;
      for (let i = 0; i < count; i++) {
        const k = (lt * 0.72 + i / count + pi * 0.21) % 1;
        const wx = px + sin(lt * 2.3 + i * 2 + pi) * 10 * u;
        const wy = py - 58 * u - k * 54 * u;
        c.globalAlpha = (1 - k) * 0.28;
        c.fillStyle = '#f8fafc';
        c.beginPath();
        c.arc(wx, wy, (5 + k * 10) * u, 0, TAU);
        c.fill();
      }
    }

    // Flickering glow & rising embers for fire/candle/lamp/streetlight
    if (GLOW_PROP_RE.test(name)) {
      const flick = 0.88 + sin(lt * 13 + pi * 3) * 0.12;
      const rad = (name === 'streetlight' ? 92 : 68) * u * flick;
      const ly = py - (name === 'streetlight' ? 190 : name === 'lamp' ? 110 : 62) * u;
      const g = c.createRadialGradient(px, ly, 4 * u, px, ly, rad);
      g.addColorStop(0, `rgba(255, 224, 128, ${time === 'night' ? 0.34 : 0.18})`);
      g.addColorStop(1, 'rgba(255, 190, 90, 0)');
      c.globalAlpha = 1;
      c.fillStyle = g;
      c.fillRect(px - rad, ly - rad, rad * 2, rad * 2);

      if (!eco && (name === 'fire' || name === 'candle')) {
        for (let i = 0; i < 4; i++) {
          const k = (lt * 1.15 + i * 0.25 + pi) % 1;
          c.globalAlpha = (1 - k) * 0.85;
          c.fillStyle = i % 2 ? '#fde047' : '#fb923c';
          c.beginPath();
          c.arc(px + sin(k * 7 + i) * 14 * u, ly - k * 68 * u, (2.2 - k * 1.4) * u, 0, TAU);
          c.fill();
        }
      }
    }

    // Crisp rotating diamond sparkle glints for gold/gems/trophies/gifts
    if (SHINY_PROP_RE.test(name)) {
      const p1 = (lt * 1.4 + pi * 0.3) % 1;
      const p2 = (lt * 1.4 + pi * 0.3 + 0.5) % 1;
      drawSparkle4(c, px - 14 * u, py - 52 * u, (6 * sin(p1 * PI) + 1) * u, lt * 1.6, '#fffbeb', 0.9 * sin(p1 * PI));
      if (!eco) {
        drawSparkle4(c, px + 18 * u, py - 34 * u, (5 * sin(p2 * PI) + 1) * u, -lt * 1.3, '#fde047', 0.85 * sin(p2 * PI));
      }
    }

    // Gentle fluttering petals / leaves around trees, flowers & crops
    if (BOTANICAL_RE.test(name) && !eco) {
      for (let i = 0; i < 2; i++) {
        const k = (lt * 0.42 + i * 0.5 + pi * 0.17) % 1;
        const lx = px + (i ? 28 : -22) * u + sin(k * 6 + pi) * 26 * u;
        const ly = py - 145 * u + k * 120 * u;
        c.save();
        c.translate(lx, ly);
        c.rotate(sin(lt * 2.5 + i) * 0.8);
        c.globalAlpha = sin(k * PI) * 0.72;
        c.fillStyle = /flower|lotus/.test(name) ? '#f9a8d4' : '#86efac';
        c.beginPath();
        c.ellipse(0, 0, 5.2 * u, 2.4 * u, 0, 0, TAU);
        c.fill();
        c.restore();
      }
    }

    // Subtle animated cyan screen glow pulse on tech props
    if (TECH_PROP_RE.test(name)) {
      const pulse = 0.08 + abs(sin(t * 2.8 + pi)) * 0.07;
      const g = c.createRadialGradient(px, py - 70 * u, 4 * u, px, py - 70 * u, 56 * u);
      g.addColorStop(0, `rgba(125, 211, 252, ${pulse})`);
      g.addColorStop(1, 'rgba(125, 211, 252, 0)');
      c.globalAlpha = 1;
      c.fillStyle = g;
      c.fillRect(px - 56 * u, py - 126 * u, 112 * u, 112 * u);
    }
  }
  c.restore();
}

// ---------- 3. Scene 2.5D Atmospheric Depth & Wildlife Details ----------
function drawSceneAtmosphereDetails(c, frame, eco) {
  const { sg, W, H, S, t } = frame;
  const scene = sg?.scene;
  if (!scene) return;
  const u = S?.u || min(W, H) / 720;
  const time = scene.time || 'day';
  const indoor = INDOOR.has(scene.place);

  c.save();

  // Warm dusk/dawn horizon light wash for richer filmic atmosphere
  if (!indoor && (time === 'dawn' || time === 'dusk')) {
    const hg = c.createLinearGradient(0, H * 0.42, 0, H * 0.72);
    hg.addColorStop(0, 'rgba(255, 180, 110, 0)');
    hg.addColorStop(0.55, time === 'dawn' ? 'rgba(255, 214, 153, 0.10)' : 'rgba(251, 146, 60, 0.12)');
    hg.addColorStop(1, 'rgba(255, 140, 80, 0)');
    c.fillStyle = hg;
    c.fillRect(0, H * 0.42, W, H * 0.30);
  }

  // Daytime soaring distant V-wing birds across open sky (zero indoor/night/storm)
  if (!indoor && !eco && (time === 'day' || time === 'morning' || time === 'dawn') && scene.weather !== 'storm' && scene.weather !== 'rain') {
    c.strokeStyle = time === 'dawn' ? 'rgba(92, 52, 46, 0.55)' : 'rgba(42, 56, 78, 0.46)';
    c.lineWidth = max(1.2, 1.8 * u);
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const speed = 18 + i * 7;
      const bx = ((t * speed + i * 260) % (W + 120)) - 60;
      const by = H * (0.14 + (i % 3) * 0.055) + sin(t * 2.1 + i * 1.9) * 8 * u;
      const wing = (5 + sin(t * 8.5 + i * 2.4) * 3.5) * u;
      const span = 10 * u;
      c.beginPath();
      c.moveTo(bx - span, by - wing);
      c.quadraticCurveTo(bx - span * 0.4, by - wing * 1.1, bx, by);
      c.quadraticCurveTo(bx + span * 0.4, by - wing * 1.1, bx + span, by - wing);
      c.stroke();
    }
  }

  // Water caustic glints on river/lake surfaces (anchored inside camera transform)
  if (scene.place === 'river' || scene.place === 'lake') {
    const { zoom = 1, cx = W / 2, cy = H / 2, shake = 0 } = frame;
    const glints = eco ? 4 : 9;
    c.save();
    c.translate(W / 2 + shake, H / 2);
    c.scale(zoom, zoom);
    c.translate(-cx, -cy);
    c.fillStyle = time === 'night' ? 'rgba(219, 234, 254, 0.45)' : 'rgba(255, 252, 224, 0.55)';
    for (let i = 0; i < glints; i++) {
      const gx = ((i * 173 + t * (12 + (i % 3) * 6)) % W);
      const gy = (S?.g ?? H * 0.72) + (6 + ((i * 37) % 58)) * u;
      const tw = abs(sin(t * 3.2 + i * 1.7));
      c.globalAlpha = tw * 0.52;
      c.beginPath();
      c.ellipse(gx, gy, (10 + tw * 14) * u, 2 * u, 0, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  // Subtle 2.5D swaying foreground corner leaf silhouettes for outdoor scenes (strictly outer <=9% corners!)
  if (!indoor && !eco && scene.place !== 'planet' && scene.place !== 'sky') {
    const sway = sin(t * 1.35) * 0.05;
    const leafCol = time === 'night' ? 'rgba(12, 18, 30, 0.42)' : 'rgba(22, 42, 26, 0.28)';
    c.globalAlpha = 1;
    c.fillStyle = leafCol;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side < 0 ? -6 * u : W + 6 * u, H * 0.99);
      c.scale(side < 0 ? 1 : -1, 1);
      c.rotate(sway * side);
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo((28 + k * 14) * u, -(54 + k * 24) * u, (68 + k * 16) * u, -(24 + k * 34) * u);
        c.quadraticCurveTo((32 + k * 10) * u, -(12 + k * 10) * u, 0, 0);
        c.fill();
      }
      c.restore();
    }
  }

  c.restore();
}

// ---------- Non-Destructive Installer ----------
let installed = false;
export function installRealismDetails() {
  if (installed) return;
  installed = true;

  const prevBefore = Stage.prototype._beforeActor;
  const prevAfter = Stage.prototype._afterActor;
  const prevAfterWorld = Stage.prototype._afterWorld;

  Stage.prototype._beforeActor = function (c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
    if (prevBefore) prevBefore.call(this, c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
    try {
      drawActorBeforeDetails(c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
    } catch (e) { console.warn('[realism:beforeActor]', e?.message || e); }
  };

  Stage.prototype._afterActor = function (c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
    if (prevAfter) prevAfter.call(this, c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
    try {
      drawActorAfterDetails(c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
    } catch (e) { console.warn('[realism:afterActor]', e?.message || e); }
  };

  Stage.prototype._afterWorld = function (c, frame) {
    if (prevAfterWorld) prevAfterWorld.call(this, c, frame);
    if (!cinemaConfig.enabled || !cinemaConfig.realDetails || !frame?.sg?.scene) return;
    const eco = (() => { try { return isEcoActive(); } catch { return false; } })();
    try {
      drawPropLivingDetails(c, frame, eco);
      drawSceneAtmosphereDetails(c, frame, eco);
    } catch (e) { console.warn('[realism:afterWorld]', e?.message || e); }
  };
}
