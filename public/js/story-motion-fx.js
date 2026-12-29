// Story-Driven Motion FX Engine (`story-motion-fx.js`):
//   1. Animated Sunrise & Sunset Arc (`_afterSky`): rising/setting sun & moon, god-rays, twinkling stars, shooting star & flying birds
//   2. Animated Thought Bubble with LIVE Mini-Scene Video Inside + Crisp Vector Emotion Badge
//   3. Story Emotion Pop Particles (💢 anger vein, ❤️ hearts, 💧 tear/sweat, ♪ music notes, !/? bounce, ✨ sparkles)
//   4. Foreground Atmosphere Motion (night fireflies, festival/wedding petals)
//   5. Anime Speed Focus Lines on shock/angry/epic climax beats
// Strict 60fps hygiene: ZERO shadowBlur, zero circular imports, Eco-aware, works identically in Web & Desktop Export!
import { Stage } from './stage.js';
import { isEcoActive } from './perf-tabs.js';

const { sin, cos, abs, max, min, PI, floor } = Math;
const TAU = PI * 2;
const clamp = (v, a, b) => max(a, min(b, v));
const easeOutBack = k => { k = clamp(k, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };

const STORE_KEY = 'kas_story_motion_v1';
const DEFAULTS = {
  enabled: true,
  skyArc: true,       // sunrise / sunset / moon / shooting stars / birds
  thoughtVideo: true, // fluffy thought cloud with live mini-scene video playing inside
  emotionPops: true,  // floating vector emotion icons (❤️ 💢 💧 ♪ ! ? ✨)
  atmosphere: true,   // fireflies & drifting petals
  speedLines: true,   // manga radial focus lines on dramatic shock/angry climax
};

let memPrefs = null;
export function getStoryMotionPrefs() {
  if (memPrefs) return memPrefs;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORE_KEY) : null;
    if (raw) {
      const p = JSON.parse(raw);
      memPrefs = { ...DEFAULTS, ...Object.fromEntries(Object.keys(DEFAULTS).map(k => [k, p[k] !== undefined ? Boolean(p[k]) : DEFAULTS[k]])) };
      return memPrefs;
    }
  } catch { /* ignore */ }
  memPrefs = { ...DEFAULTS };
  return memPrefs;
}

export function setStoryMotionPrefs(patch = {}) {
  const cur = getStoryMotionPrefs();
  memPrefs = { ...cur };
  for (const k of Object.keys(DEFAULTS)) {
    if (patch[k] !== undefined) memPrefs[k] = Boolean(patch[k]);
  }
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORE_KEY, JSON.stringify(memPrefs));
  } catch { /* ignore */ }
  if (typeof globalThis !== 'undefined') {
    globalThis.__KAS_DYNAMIC_SKY__ = memPrefs.enabled && memPrefs.skyArc;
  }
  return memPrefs;
}

const radGlow = (c, x, y, r, col) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
};

// Detect thought-bubble emotion/kind from beat action & Khmer/English text
export function detectThoughtCue(beat, actAction = '') {
  if (!beat || beat.who === '-' || beat.who === 'n') return null;
  const txt = `${beat.km || ''} ${beat.en || ''}`;
  const isThinkAct = actAction === 'think' || actAction === 'meditate';
  const isThinkTxt = /គិត|នឹក|ស្រមៃ|សុបិន|ចងចាំ|រំលឹក|គំនិត|បារម្ភ|សង្ឃឹម|ចង់បាន|គួរតែ|\b(?:think|thinking|thought|remember|dream|memory|imagine|wonder|plan|hope|miss)\b/i.test(txt);
  if (!isThinkAct && !isThinkTxt) return null;

  let kind = 'idea';
  if (/ស្រឡាញ់|នឹក|ម្តាយ|ឪពុក|បេះដូង|\b(?:love|miss|heart|mom|dad|family)\b/i.test(txt)) kind = 'love';
  else if (/លុយ|ប្រាក់|មាស|ទិញ|កម្រៃ|\b(?:money|gold|buy|coin|rich)\b/i.test(txt)) kind = 'money';
  else if (/ខ្លាច|ខ្មោច|អាប|ម៉ាំមី|គ្រោះថ្នាក់|\b(?:scared|fear|ghost|danger|horror)\b/i.test(txt) || beat.emo === 'scared') kind = 'scared';
  else if (/ខឹង|សងសឹក|ប្រយុទ្ធ|\b(?:angry|fight|battle|revenge)\b/i.test(txt) || beat.emo === 'angry') kind = 'angry';
  else if (/យំ|សោក|បាត់|ឈឺ|\b(?:sad|cry|lost|miss|hurt)\b/i.test(txt) || beat.emo === 'sad') kind = 'sad';
  else if (/\?|តើ|យ៉ាងម៉េច|ហេតុអ្វី|\b(?:why|how|what|wonder)\b/i.test(txt)) kind = 'question';
  else if (/ចងចាំ|កាលពីមុន|រំលឹក|អតីត|\b(?:remember|memory|past|ago)\b/i.test(txt)) kind = 'memory';
  else if (/សុបិន|ស្រមៃ|សង្ឃឹម|ឈ្នះ|\b(?:dream|hope|win|wish)\b/i.test(txt)) kind = 'star';

  const preferNext = /ស្រមៃ|សុបិន|ផែនការ|សង្ឃឹម|ចង់|dream|imagine|plan|hope|future/i.test(txt);
  return { kind, preferNext };
}

// =========================================================================
// 1. ANIMATED SKY: SUNRISE, SUNSET, GOD-RAYS, TWINKLING STARS, SHOOTING STAR, BIRDS
// =========================================================================
function drawSkyMotion(c, S, sg, lt) {
  if (S.weather === 'rain' || S.weather === 'storm') return;
  const { W, H, h, u, time } = S;
  const segDur = max(4, (sg?.t1 ?? 8) - (sg?.t0 ?? 0));
  const txt = `${sg?.scene?.title?.km || ''} ${sg?.scene?.title?.en || ''} ${(sg?.beats || []).map(b => `${b.km || ''} ${b.en || ''}`).join(' ')}`;
  const forceSunrise = /ព្រះអាទិត្យរះ|ថ្ងៃរះ|\bsunrise\b/i.test(txt);
  const forceSunset = /ព្រះអាទិត្យលិច|ថ្ងៃលិច|\bsunset\b/i.test(txt);
  const mode = forceSunrise ? 'dawn' : forceSunset ? 'dusk' : time;
  const p = clamp(lt / segDur, 0, 1);

  c.save();
  if (mode === 'dawn' || mode === 'dusk') {
    // True Sunrise (climbs smoothly UP from horizon!) & Sunset (sinks smoothly DOWN into horizon!)
    const prog = mode === 'dawn' ? p : 1 - p; // 0 = at horizon, 1 = high in sky
    const sx = mode === 'dawn' ? W * (0.78 - p * 0.14) : W * (0.34 - p * 0.11);
    const sy = h * (0.94 - Math.sin(prog * PI * 0.5) * 0.58);
    const sr = (44 + (1 - prog) * 10) * u;

    // Horizon warm color wash pulsing smoothly as sun crosses horizon
    const glowAmt = 0.25 + (1 - prog) * 0.34;
    const wg = c.createLinearGradient(0, h * 0.25, 0, h + 18 * u);
    wg.addColorStop(0, 'rgba(255,160,90,0)');
    wg.addColorStop(1, mode === 'dawn' ? `rgba(255,204,112,${glowAmt})` : `rgba(244,98,94,${glowAmt})`);
    c.fillStyle = wg; c.fillRect(0, h * 0.25, W, h * 0.8 + 18 * u);

    // Twinkling stars gently fading OUT at dawn / fading IN at dusk!
    const starAlpha = clamp((1 - prog - 0.35) * 1.4, 0, 0.85);
    if (starAlpha > 0.05) {
      for (let i = 0; i < 28; i++) {
        const stx = ((i * 197 + 41) % 97) / 97 * W;
        const sty = ((i * 131 + 19) % 59) / 100 * h;
        c.fillStyle = `rgba(255,252,230,${starAlpha * (0.5 + 0.5 * sin(lt * 3.2 + i * 1.7))})`;
        c.beginPath(); c.arc(stx, sty, (1.1 + (i % 3) * 0.6) * u, 0, TAU); c.fill();
      }
    }

    // Soft rotating volumetric god-rays radiating from moving sun!
    c.save(); c.translate(sx, sy); c.rotate(lt * 0.06);
    c.fillStyle = mode === 'dawn' ? 'rgba(255,232,162,0.12)' : 'rgba(255,180,108,0.12)';
    for (let i = 0; i < 8; i++) {
      c.rotate(TAU / 8);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-16 * u, -240 * u); c.lineTo(16 * u, -240 * u); c.closePath(); c.fill();
    }
    c.restore();

    // Glowing sun halo + crisp sun disc
    radGlow(c, sx, sy, sr * 5.2, mode === 'dawn' ? 'rgba(255,214,120,0.48)' : 'rgba(255,134,88,0.52)');
    radGlow(c, sx, sy, sr * 2.2, 'rgba(255,244,195,0.68)');
    c.fillStyle = mode === 'dawn' ? '#fff3be' : '#ffcf7d';
    c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
  } else if (mode === 'day') {
    const sx = W * (0.76 - p * 0.14), sy = h * (0.28 - sin(p * PI) * 0.09);
    const sr = 42 * u;
    c.save(); c.translate(sx, sy); c.rotate(lt * 0.05);
    c.fillStyle = 'rgba(255,252,220,0.10)';
    for (let i = 0; i < 8; i++) {
      c.rotate(TAU / 8);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-14 * u, -210 * u); c.lineTo(14 * u, -210 * u); c.closePath(); c.fill();
    }
    c.restore();
    radGlow(c, sx, sy, sr * 4.2, 'rgba(255,252,215,0.52)');
    c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
  } else if (mode === 'night') {
    // Gliding full moon + twinkling stars + periodic shooting star!
    const mx = W * (0.78 - p * 0.1), my = h * (0.25 - sin(p * PI) * 0.05), mr = 40 * u;
    for (let i = 0; i < 36; i++) {
      const stx = ((i * 211 + 29) % 97) / 97 * W;
      const sty = ((i * 149 + 13) % 72) / 100 * h;
      c.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * abs(sin(lt * 2.5 + i * 1.3))})`;
      c.beginPath(); c.arc(stx, sty, (0.9 + (i % 3) * 0.6) * u, 0, TAU); c.fill();
    }
    radGlow(c, mx, my, mr * 4.2, 'rgba(224,238,255,0.34)');
    c.fillStyle = '#fff8dc'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
    c.fillStyle = 'rgba(195,182,148,0.45)';
    for (const [dx, dy, dr] of [[-12, -8, 7], [14, 7, 10], [-5, 16, 5]]) {
      c.beginPath(); c.arc(mx + dx * u, my + dy * u, dr * u, 0, TAU); c.fill();
    }
    // Shooting star streaking clearly across night sky every 4.5s
    const cycle = lt % 4.5;
    if (cycle < 0.95) {
      const k = cycle / 0.95;
      const shx = W * (0.20 + k * 0.50), shy = h * (0.14 + k * 0.24);
      const sg1 = c.createLinearGradient(shx - 86 * u, shy - 40 * u, shx, shy);
      sg1.addColorStop(0, 'rgba(255,255,255,0)');
      sg1.addColorStop(1, `rgba(255,252,220,${sin(k * PI) * 0.98})`);
      c.strokeStyle = sg1; c.lineWidth = 3.4 * u; c.lineCap = 'round';
      c.beginPath(); c.moveTo(shx - 86 * u, shy - 40 * u); c.lineTo(shx, shy); c.stroke();
      radGlow(c, shx, shy, 12 * u, `rgba(255,250,210,${sin(k * PI) * 0.8})`);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(shx, shy, 3.2 * u, 0, TAU); c.fill();
    }
  }

  // Flocking silhouetted V-birds gliding peacefully in dawn/day/dusk skies
  if (mode !== 'night') {
    c.strokeStyle = mode === 'dusk' ? 'rgba(62,24,42,0.58)' : 'rgba(38,52,74,0.48)';
    c.lineWidth = 2.2 * u; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const k = ((lt * (0.055 + i * 0.008) + i * 0.24) % 1.2) - 0.1;
      const bx = k * W, by = h * (0.20 + (i % 2) * 0.11 + sin(lt * 1.4 + i) * 0.02);
      const flap = sin(lt * 8.5 + i * 1.6) * 5.5 * u;
      c.beginPath();
      c.moveTo(bx - 9 * u, by - flap);
      c.quadraticCurveTo(bx - 3 * u, by - 3 * u, bx, by);
      c.quadraticCurveTo(bx + 3 * u, by - 3 * u, bx + 9 * u, by - flap);
      c.stroke();
    }
  }
  c.restore();
}

// =========================================================================
// 2. THOUGHT BUBBLE WITH LIVE MINI-SCENE "VIDEO" + CRISP VECTOR EMOTION ICON
// =========================================================================
let _miniCv = null, _miniStage = null, _renderingMini = false;
function getMiniStage() {
  if (_miniCv && _miniStage) return { cv: _miniCv, st: _miniStage };
  try {
    _miniCv = document.createElement('canvas');
    _miniCv.width = 240; _miniCv.height = 140;
    _miniStage = new Stage(_miniCv);
    _miniStage.setSize('16:9', 240);
    return { cv: _miniCv, st: _miniStage };
  } catch { return null; }
}

function drawProceduralThoughtMovie(c, w, h, kind, t) {
  // Always-moving miniature animated film matching the thought topic when no other scene exists
  const bg = {
    love: ['#4c0519', '#be123c', '#fda4af'],
    money: ['#1e1b4b', '#713f12', '#fde047'],
    scared: ['#0f172a', '#1e293b', '#334155'],
    angry: ['#450a0a', '#991b1b', '#f97316'],
    sad: ['#1e293b', '#334155', '#64748b'],
    memory: ['#451a03', '#78350f', '#d97706'],
    star: ['#1e1b4b', '#312e81', '#818cf8'],
  }[kind] || ['#0c4a6e', '#0284c7', '#fde68a'];
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, bg[0]); g.addColorStop(0.65, bg[1]); g.addColorStop(1, bg[2]);
  c.fillStyle = g; c.fillRect(0, 0, w, h);

  if (kind === 'love') {
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.42 + i * 0.17) % 1;
      drawHeart(c, w * (0.14 + i * 0.14) + sin(t * 2 + i) * 6, h * (1.05 - k * 1.1), 8 + (i % 2) * 5, '#fb7185');
    }
  } else if (kind === 'money') {
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.55 + i * 0.16) % 1;
      const cx = w * (0.14 + i * 0.14), cy = h * (0.9 - sin(k * PI) * 0.65);
      c.fillStyle = '#facc15'; c.strokeStyle = '#92400e'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(cx, cy, 8 + sin(t * 6 + i) * 4, 11, 0, 0, TAU); c.fill(); c.stroke();
    }
  } else if (kind === 'sad') {
    c.strokeStyle = 'rgba(186,230,253,0.72)'; c.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const k = (t * 1.3 + i * 0.11) % 1;
      const rx = (i * 21 + 8) % w, ry = k * h;
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 4, ry + 12); c.stroke();
    }
  } else if (kind === 'scared') {
    if (sin(t * 11) > 0.3) {
      c.strokeStyle = '#fde047'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(w * 0.55, 0); c.lineTo(w * 0.44, h * 0.45); c.lineTo(w * 0.56, h * 0.45); c.lineTo(w * 0.4, h); c.stroke();
    }
    const gx = w * (0.5 + sin(t * 1.8) * 0.18), gy = h * 0.54 + sin(t * 3.6) * 5;
    c.fillStyle = 'rgba(226,232,240,0.85)'; c.beginPath(); c.arc(gx, gy, 16, PI, 0); c.lineTo(gx + 16, gy + 20); c.lineTo(gx - 16, gy + 20); c.closePath(); c.fill();
  } else {
    // Rising golden sun + moving mountain hills video loop!
    const sy = h * (0.72 - abs(sin(t * 0.55)) * 0.42);
    radGlow(c, w * 0.5, sy, 48, 'rgba(255,240,160,0.68)');
    c.fillStyle = '#fef08a'; c.beginPath(); c.arc(w * 0.5, sy, 18, 0, TAU); c.fill();
    c.fillStyle = kind === 'angry' ? '#450a0a' : '#1e3a5f';
    c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) c.lineTo(x, h * 0.72 + sin(x * 0.04 + t * 0.7) * 10);
    c.lineTo(w, h); c.fill();
  }
}

function drawHeart(c, x, y, r, col = '#f43f5e') {
  c.save(); c.translate(x, y);
  c.fillStyle = col; c.strokeStyle = '#17101c'; c.lineWidth = Math.max(1.2, r * 0.16);
  c.beginPath();
  c.moveTo(0, r * 0.7);
  c.bezierCurveTo(-r * 1.15, r * 0.05, -r * 0.9, -r * 0.9, 0, -r * 0.3);
  c.bezierCurveTo(r * 0.9, -r * 0.9, r * 1.15, r * 0.05, 0, r * 0.7);
  c.closePath(); c.fill(); c.stroke();
  c.restore();
}

function drawEmotionBadge(c, x, y, r, kind, t) {
  c.save(); c.translate(x, y);
  const pulse = 1 + sin(t * 6) * 0.08;
  c.scale(pulse, pulse);
  c.fillStyle = '#fffdf4'; c.strokeStyle = '#17101c'; c.lineWidth = 2.6;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();

  if (kind === 'love') {
    drawHeart(c, 0, 1, r * 0.56, '#f43f5e');
  } else if (kind === 'angry') {
    c.strokeStyle = '#dc2626'; c.lineWidth = 3.2; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(i * PI / 2 + 0.35);
      c.beginPath(); c.moveTo(3, 3); c.quadraticCurveTo(3, r * 0.52, r * 0.54, r * 0.54); c.stroke();
      c.restore();
    }
  } else if (kind === 'sad') {
    c.fillStyle = '#38bdf8'; c.strokeStyle = '#17101c'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(0, -r * 0.56); c.quadraticCurveTo(r * 0.48, r * 0.15, 0, r * 0.56); c.quadraticCurveTo(-r * 0.48, r * 0.15, 0, -r * 0.56); c.closePath(); c.fill(); c.stroke();
  } else if (kind === 'money') {
    c.fillStyle = '#facc15'; c.strokeStyle = '#92400e'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, r * 0.58, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#92400e'; c.font = `900 ${Math.round(r * 0.72)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('$', 0, 1);
  } else if (kind === 'question') {
    c.fillStyle = '#4f46e5'; c.font = `900 ${Math.round(r * 1.15)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('?', 0, 1);
  } else if (kind === 'scared') {
    c.fillStyle = '#0284c7'; c.strokeStyle = '#17101c'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(2, -r * 0.62); c.lineTo(-r * 0.34, 2); c.lineTo(1, 2); c.lineTo(-2, r * 0.62); c.lineTo(r * 0.36, -2); c.lineTo(-1, -2); c.closePath(); c.fill(); c.stroke();
  } else if (kind === 'idea') {
    c.fillStyle = '#fde047'; c.strokeStyle = '#92400e'; c.lineWidth = 1.8;
    c.beginPath(); c.arc(0, -r * 0.12, r * 0.42, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#64748b'; c.fillRect(-r * 0.18, r * 0.28, r * 0.36, r * 0.22);
    c.strokeStyle = '#f59e0b'; c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = -PI * 0.9 + i * (PI * 0.2);
      c.beginPath(); c.moveTo(cos(a) * r * 0.52, -r * 0.12 + sin(a) * r * 0.52); c.lineTo(cos(a) * r * 0.78, -r * 0.12 + sin(a) * r * 0.78); c.stroke();
    }
  } else {
    // Sparkling 4-point star (happy / memory / star)
    c.fillStyle = kind === 'memory' ? '#a855f7' : '#f59e0b';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 ? r * 0.22 : r * 0.62, a = i * PI / 4 + t * 1.4;
      if (i === 0) c.moveTo(cos(a) * rad, sin(a) * rad); else c.lineTo(cos(a) * rad, sin(a) * rad);
    }
    c.closePath(); c.fill();
  }
  c.restore();
}

function fillFluffyCloud(c, cx, cy, rx, ry, fill, stroke, strokeW) {
  // Seamless fluffy cartoon cloud: draw ALL thick outlines first, THEN fill solid interior so zero inner arcs show!
  const drawCircles = () => {
    c.beginPath(); c.ellipse(cx, cy, rx * 0.95, ry * 0.86, 0, 0, TAU); c.fill();
    const bumps = 8;
    for (let i = 0; i < bumps; i++) {
      const a = (i / bumps) * TAU;
      c.beginPath();
      c.arc(cx + cos(a) * rx * 0.8, cy + sin(a) * ry * 0.76, min(rx, ry) * 0.36, 0, TAU);
      c.fill();
    }
  };
  if (stroke && strokeW > 0) {
    c.fillStyle = stroke;
    c.beginPath(); c.ellipse(cx, cy, rx * 0.95 + strokeW, ry * 0.86 + strokeW, 0, 0, TAU); c.fill();
    const bumps = 8;
    for (let i = 0; i < bumps; i++) {
      const a = (i / bumps) * TAU;
      c.beginPath();
      c.arc(cx + cos(a) * rx * 0.8, cy + sin(a) * ry * 0.76, min(rx, ry) * 0.36 + strokeW, 0, TAU);
      c.fill();
    }
  }
  c.fillStyle = fill;
  drawCircles();
}

function drawThoughtBubbleVideo(c, frame, role, cue) {
  if (_renderingMini) return;
  const { W, H, sg, tl, t, zoom, cx, cy, heads } = frame;
  const head = heads?.[role];
  if (!head) return;
  const u = min(W, H) / 720;
  const bt = max(0, t - (frame.beat?.t0 ?? sg.t0));
  const pop = easeOutBack(bt / 0.42);

  // Convert actor head from world coordinates to screen coordinates
  const hsx = (head.x - cx) * zoom + W / 2;
  const hsy = (head.y - cy) * zoom + H / 2;
  const rx = (W > H ? 114 : 104) * u;
  const ry = (W > H ? 72 : 66) * u;
  const side = hsx > W * 0.54 ? -1 : 1;
  const bx = clamp(hsx + side * (rx + 28 * u), rx + 26 * u, W - rx - 26 * u);
  const by = clamp(hsy - ry - 48 * u, ry + 26 * u, H * 0.52);

  c.save();
  // 3 rising cloud trail dots connecting character head -> thought bubble
  for (let i = 0; i < 3; i++) {
    const f = (i + 1) / 4;
    const dx = hsx + (bx - hsx) * f + sin(t * 3 + i) * 3 * u;
    const dy = hsy - 26 * u + (by + ry * 0.5 - (hsy - 26 * u)) * f;
    const dr = (5 + i * 3.8) * u * clamp((bt - i * 0.06) * 4, 0, 1);
    if (dr <= 0.5) continue;
    c.fillStyle = '#fffdf8'; c.strokeStyle = '#17101c'; c.lineWidth = 2.4 * u;
    c.beginPath(); c.arc(dx, dy, dr, 0, TAU); c.fill(); c.stroke();
  }

  c.translate(bx, by + sin(t * 2.1) * 4 * u);
  c.scale(pop, pop);

  // Seamless soft shadow + thick cel-outlined fluffy cloud backing (ZERO inner arc notches!)
  c.save(); c.translate(4 * u, 6 * u); fillFluffyCloud(c, 0, 0, rx + 2 * u, ry + 2 * u, 'rgba(18,12,28,0.22)', '', 0); c.restore();
  fillFluffyCloud(c, 0, 0, rx, ry, '#fffdf8', '#17101c', 3.4 * u);

  // Pick a real related scene inside `tl.segs` to play LIVE as a mini-video inside the thought cloud!
  const allSegs = (tl?.segs || []).filter(s => s?.scene);
  const curIdx = allSegs.indexOf(sg);
  const altSeg = cue.preferNext
    ? (allSegs[curIdx + 1] || allSegs[curIdx - 1])
    : (allSegs[curIdx - 1] || allSegs[curIdx + 1]);

  const innerW = rx * 1.72, innerH = ry * 1.54;
  c.save();
  c.beginPath();
  c.ellipse(0, 0, innerW * 0.5, innerH * 0.5, 0, 0, TAU);
  c.clip();

  const mini = altSeg ? getMiniStage() : null;
  if (mini && altSeg) {
    _renderingMini = true;
    try {
      const mDur = max(1, altSeg.t1 - altSeg.t0);
      const mt = altSeg.t0 + ((t * 1.15) % min(4.5, mDur));
      mini.st.draw(tl, mt, { plain: true, wide: true });
      // Gentle Ken Burns live motion zoom + pan inside the thought cloud!
      const kb = 1.08 + sin(t * 0.9) * 0.06;
      const panX = sin(t * 0.65) * 12 * u;
      c.drawImage(mini.cv, -innerW * 0.5 * kb + panX, -innerH * 0.5 * kb, innerW * kb, innerH * kb);
    } catch {
      drawProceduralThoughtMovie(c, innerW, innerH, cue.kind, t);
    } finally {
      _renderingMini = false;
    }
    // Dreamy warm sepia/sparkle glaze over memory/dream video
    c.fillStyle = cue.kind === 'memory' ? 'rgba(255,214,132,0.16)' : 'rgba(210,235,255,0.12)';
    c.fillRect(-innerW * 0.5, -innerH * 0.5, innerW, innerH);
  } else {
    c.save(); c.translate(-innerW * 0.5, -innerH * 0.5);
    drawProceduralThoughtMovie(c, innerW, innerH, cue.kind, t);
    c.restore();
  }

  // Animated diagonal glass sheen sweep so it gleams like a live playing screen!
  const swX = -innerW + ((t * 0.35) % 1) * innerW * 2.4;
  const sg1 = c.createLinearGradient(swX - 24 * u, 0, swX + 24 * u, 0);
  sg1.addColorStop(0, 'rgba(255,255,255,0)'); sg1.addColorStop(0.5, 'rgba(255,255,255,0.28)'); sg1.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = sg1; c.fillRect(-innerW * 0.5, -innerH * 0.5, innerW, innerH);

  // Subtle mini live video progress bar along bottom edge of thought bubble
  const barW = innerW * 0.52;
  c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(-barW / 2, innerH * 0.35, barW, 4 * u);
  c.fillStyle = '#fde047'; c.fillRect(-barW / 2, innerH * 0.35, barW * ((t * 0.32) % 1), 4 * u);
  c.restore();

  // Crisp inner oval frame rim
  c.strokeStyle = 'rgba(23,16,28,0.28)'; c.lineWidth = 2 * u;
  c.beginPath(); c.ellipse(0, 0, innerW * 0.5, innerH * 0.5, 0, 0, TAU); c.stroke();

  // Expressive animated Emotion Symbol Badge anchored at top-right rim!
  drawEmotionBadge(c, rx * 0.72, -ry * 0.68, 22 * u, cue.kind, t);
  c.restore();
}

// =========================================================================
// 3. FLOATING EMOTION POPS, MUSIC NOTES, FIREFLIES, PETALS & SPEED LINES
// =========================================================================
function drawActorEmotionPops(c, frame, skipRole = null) {
  const { heads, sg, t, zoom, cx, cy, W, H, beat } = frame;
  const u = min(W, H) / 720;
  for (const a of sg?.scene?.actors || []) {
    if (a.role === skipRole) continue;
    const head = heads?.[a.role];
    const tr = sg.tracks?.[a.role];
    if (!head || !tr?.length) continue;
    let i = tr.length - 1; while (i > 0 && tr[i].t > t) i--;
    const cur = tr[i];
    const emo = cur.emo || (beat?.who === a.role ? beat.emo : '') || 'neutral';
    const act = cur.action || '';
    const sx = (head.x - cx) * zoom + W / 2;
    const sy = (head.y - cy) * zoom + H / 2;
    if (sx < 0 || sx > W || sy < 0 || sy > H) continue;

    if (act === 'dance' || act === 'flute' || act === 'drum') {
      // Drifting crisp musical notes ♪ ♫
      c.save(); c.fillStyle = '#fde047'; c.strokeStyle = '#17101c'; c.lineWidth = 2.4 * u;
      c.font = `900 ${Math.round(24 * u)}px sans-serif`;
      for (let k = 0; k < 2; k++) {
        const p = (t * 0.65 + k * 0.5) % 1;
        const nx = sx + (k ? -32 : 28) * u + sin(t * 4 + k) * 8 * u;
        const ny = sy - (36 + p * 46) * u;
        c.globalAlpha = 1 - p;
        c.strokeText(k ? '♫' : '♪', nx, ny); c.fillText(k ? '♫' : '♪', nx, ny);
      }
      c.restore();
    } else if (emo === 'angry' || act === 'angry') {
      // Throbbing anime anger vein 💢 near forehead
      c.save(); c.translate(sx + 26 * u, sy - 38 * u);
      const s = (0.9 + abs(sin(t * 9)) * 0.24) * u;
      c.scale(s, s);
      c.strokeStyle = '#dc2626'; c.lineWidth = 3.5; c.lineCap = 'round';
      for (let j = 0; j < 4; j++) {
        c.save(); c.rotate(j * PI / 2 + 0.35);
        c.beginPath(); c.moveTo(3, 3); c.quadraticCurveTo(3, 12, 12, 12); c.stroke();
        c.restore();
      }
      c.restore();
    } else if (emo === 'happy' && (act === 'laugh' || act === 'cheer' || act === 'sampeah')) {
      for (let k = 0; k < 2; k++) {
        const p = (t * 0.55 + k * 0.5) % 1;
        c.save(); c.globalAlpha = 1 - p;
        drawHeart(c, sx + (k ? -30 : 30) * u + sin(t * 3 + k) * 5 * u, sy - (32 + p * 40) * u, 9 * u, k ? '#f472b6' : '#fbbf24');
        c.restore();
      }
    } else if (act === 'shock' || emo === 'surprised') {
      const p = easeOutBack(clamp((t - cur.t) / 0.25, 0, 1));
      c.save(); c.translate(sx + 24 * u, sy - 46 * u + sin(t * 14) * 2 * u); c.scale(p, p);
      c.font = `900 ${Math.round(32 * u)}px sans-serif`; c.lineJoin = 'round'; c.lineWidth = 5 * u;
      c.strokeStyle = '#17101c'; c.strokeText('!', 0, 0); c.fillStyle = '#fde047'; c.fillText('!', 0, 0);
      c.restore();
    } else if (emo === 'sad' || act === 'cry') {
      const p = (t * 1.1) % 1;
      c.save(); c.globalAlpha = 1 - p * 0.6;
      c.fillStyle = '#38bdf8'; c.strokeStyle = '#17101c'; c.lineWidth = 1.6 * u;
      c.beginPath(); c.moveTo(sx + 22 * u, sy - 20 * u + p * 22 * u);
      c.quadraticCurveTo(sx + 28 * u, sy - 8 * u + p * 22 * u, sx + 22 * u, sy - 2 * u + p * 22 * u);
      c.quadraticCurveTo(sx + 16 * u, sy - 8 * u + p * 22 * u, sx + 22 * u, sy - 20 * u + p * 22 * u);
      c.fill(); c.stroke(); c.restore();
    }
  }
}

function drawAtmosphereMotion(c, frame) {
  const { sg, W, H, t } = frame;
  const u = min(W, H) / 720;
  const place = sg?.scene?.place || '', time = sg?.scene?.time || 'day', mood = sg?.mood || '';
  if (time === 'night' && /village|forest|river|banyan|bananatree|bousra|garden|field|park/.test(place)) {
    // Dancing golden night fireflies
    for (let i = 0; i < 9; i++) {
      const fx = W * ((0.08 + i * 0.11 + sin(t * 0.55 + i * 2.1) * 0.05) % 0.96);
      const fy = H * (0.45 + sin(t * 0.9 + i * 1.7) * 0.24);
      const glow = 0.35 + 0.65 * abs(sin(t * 3.1 + i * 2.4));
      radGlow(c, fx, fy, 16 * u, `rgba(254,240,138,${0.48 * glow})`);
      c.fillStyle = `rgba(255,253,220,${glow})`;
      c.beginPath(); c.arc(fx, fy, 2.2 * u, 0, TAU); c.fill();
    }
  } else if (mood === 'happy' || /khmer_wedding|festival|garden|park/.test(place)) {
    // Gently drifting pink/gold blossom petals
    for (let i = 0; i < 8; i++) {
      const k = (t * 0.14 + i * 0.13) % 1;
      const px = W * ((0.06 + i * 0.12 + k * 0.22 + sin(t * 2 + i) * 0.04) % 0.98);
      const py = k * H;
      c.save(); c.translate(px, py); c.rotate(t * 2 + i);
      c.fillStyle = i % 2 ? 'rgba(249,168,212,0.78)' : 'rgba(253,224,71,0.72)';
      c.beginPath(); c.ellipse(0, 0, 5.5 * u, 3 * u, 0, 0, TAU); c.fill();
      c.restore();
    }
  }
}

function drawSpeedLines(c, frame) {
  const { W, H, t, beat, sg } = frame;
  const dramatic = beat?.emo === 'angry' || beat?.emo === 'surprised' || (sg?.mood === 'epic' && beat?.acts?.some(a => /sword|angry|fly|warhorse|warelephant/.test(a.action)));
  if (!dramatic) return;
  const cx = W / 2, cy = H / 2, maxR = Math.hypot(W, H) * 0.56;
  c.save();
  c.strokeStyle = beat?.emo === 'angry' ? 'rgba(255,120,80,0.22)' : 'rgba(255,255,255,0.22)';
  c.lineWidth = max(1.5, min(W, H) * 0.004);
  for (let i = 0; i < 20; i++) {
    const a = i * (TAU / 20) + sin(floor(t * 14) + i * 2.1) * 0.05;
    const r0 = maxR * (0.64 + ((i * 7 + floor(t * 12)) % 5) * 0.03);
    c.beginPath();
    c.moveTo(cx + cos(a) * r0, cy + sin(a) * r0);
    c.lineTo(cx + cos(a) * maxR, cy + sin(a) * maxR);
    c.stroke();
  }
  c.restore();
}

// =========================================================================
// 4. INSTALL NON-DESTRUCTIVE HOOKS ON STAGE
// =========================================================================
let installed = false;
export function installStoryMotionFx() {
  if (installed) return;
  installed = true;
  const prefs = getStoryMotionPrefs();
  globalThis.__KAS_DYNAMIC_SKY__ = prefs.enabled && prefs.skyArc;

  const prevSky = Stage.prototype._afterSky;
  Stage.prototype._afterSky = function storySkyHook(c, S, sg, lt, tl) {
    if (prevSky) prevSky.call(this, c, S, sg, lt, tl);
    try {
      const p = getStoryMotionPrefs();
      if (!p.enabled || !p.skyArc) return;
      drawSkyMotion(c, S, sg, lt);
    } catch { /* never break render */ }
  };

  const prevAfter = Stage.prototype._afterWorld;
  Stage.prototype._afterWorld = function storyMotionAfterWorld(c, frame) {
    if (prevAfter) prevAfter.call(this, c, frame);
    try {
      if (_renderingMini) return;
      const p = getStoryMotionPrefs();
      if (!p.enabled) return;
      const eco = isEcoActive();
      if (p.speedLines && !eco) drawSpeedLines(c, frame);
      if (p.atmosphere && !eco) drawAtmosphereMotion(c, frame);
      let thoughtRole = null, cue = null;
      if (p.thoughtVideo) {
        const beat = frame.beat;
        if (beat?.who && beat.who !== '-' && beat.who !== 'n') {
          const tr = frame.sg?.tracks?.[beat.who];
          let i = tr?.length ? tr.length - 1 : -1;
          while (i > 0 && tr[i].t > frame.t) i--;
          const act = i >= 0 ? tr[i].action : '';
          cue = detectThoughtCue(beat, act);
          if (cue) thoughtRole = beat.who;
        }
        if (!thoughtRole) {
          for (const a of frame.sg?.scene?.actors || []) {
            const tr = frame.sg?.tracks?.[a.role];
            if (!tr?.length) continue;
            let i = tr.length - 1; while (i > 0 && tr[i].t > frame.t) i--;
            if (tr[i].action === 'think' || tr[i].action === 'meditate') {
              thoughtRole = a.role;
              cue = detectThoughtCue({ who: a.role, km: beat?.km || '', en: beat?.en || '', emo: tr[i].emo }, tr[i].action) || { kind: 'idea', preferNext: false };
              break;
            }
          }
        }
      }
      if (p.emotionPops) drawActorEmotionPops(c, frame, thoughtRole);
      if (p.thoughtVideo && thoughtRole && cue) drawThoughtBubbleVideo(c, frame, thoughtRole, cue);
    } catch { /* never break render */ }
  };
}
