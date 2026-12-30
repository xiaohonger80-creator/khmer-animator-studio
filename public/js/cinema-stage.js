// Cinema & Viral Polish Visual Engine (Features #1-#4, #6-#12, #15-#20).
// Strictly additive & fail-safe: wraps Stage prototypes without editing stage.js / rig.js / stories.js.
// Every overlay is guarded by try/catch, respects opts.plain, and throttles automatically in Eco Mode.
import { Stage, subtitleCards, karaokeProgressForCard } from './stage.js';
import { isEcoActive } from './perf-tabs.js';
import { cinemaConfig, getActorOffset, setActorOffset, sceneOffsetKey } from './cinema-config.js';
import {
  drawKaraokeCard, drawKaraokeLine, computeCameraChoreo, drawObjectWipe, drawMicroActing,
  drawComicOnomatopoeia, drawColorLut, drawBrollCutaway, drawStoryProgressBar, drawMascotPet,
} from './cinema-plus-fx.js';
import {
  resolveEmotionSubStyle, drawBokehCloseUp, drawRainbowShift, drawBrandLogoSting,
  drawPhoneCallFrame, drawNumberCounter, drawQuizCountdown, drawNextEpisodeMontage, drawSafeZoneGuide,
} from './cinema-ultra-fx.js';
import { PLACES, TIMES } from './catalog.js';
import { INDOOR } from './places.js';
import {
  drawSpeakerSpotlight, drawReactionBurst, drawSceneNumberPill, drawEngagementCta,
} from './engagement-plus.js';
import { drawColdOpenTeaser } from './scene-wardrobe.js';
import { getSubtitleStylePrefs } from './subtitle-styles-ui.js';
import {
  drawAnamorphicScope, drawViralKeywordPop, drawWatchMomentum, drawHookFlashFrame,
} from './viral-boost-fx.js';
import { resetOverlaySlots, claimOverlaySlot } from './overlay-slots.js';

const _textWidthCache = new Map();
function measureCached(c, font, text) {
  const key = `${font}|${text}`;
  const hit = _textWidthCache.get(key);
  if (hit !== undefined) return hit;
  c.font = font;
  const w = c.measureText(text).width;
  if (_textWidthCache.size >= 256) _textWidthCache.clear();
  _textWidthCache.set(key, w);
  return w;
}
const _hookGradCache = new Map();
function getHookGradient(c, W, H) {
  const key = `${W}x${H}`;
  let g = _hookGradCache.get(key);
  if (!g) {
    g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(18, 12, 24, 0.14)');
    g.addColorStop(0.5, 'rgba(18, 12, 24, 0.25)');
    g.addColorStop(1, 'rgba(18, 12, 24, 0.56)');
    if (_hookGradCache.size >= 16) _hookGradCache.clear();
    _hookGradCache.set(key, g);
  }
  return g;
}

const { sin, cos, abs, min, max, floor, PI } = Math;
const TAU = PI * 2;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const easeOutBack = k => {
  k = clamp(k, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const seeded = s => { let x = (Math.abs(Math.floor(s)) || 1) % 2147483647; return () => { x = (x * 16807 + 11) % 2147483647; return x / 2147483647; }; };

function rrect(c, x, y, w, h, r) {
  const rr = min(r, max(0, w / 2), max(0, h / 2));
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, rr);
  else {
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y); c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr); c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h); c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr); c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }
}

const SPEAKER_COLORS = ['#f3c94b', '#5eead4', '#fb7185', '#93c5fd', '#c084fc', '#fb923c', '#86efac', '#fda4af'];
function speakerColor(role) {
  if (!role || role === 'n') return '#e2e8f0';
  let h = 0;
  for (let i = 0; i < role.length; i++) h = (h * 31 + role.charCodeAt(i)) >>> 0;
  return SPEAKER_COLORS[h % SPEAKER_COLORS.length];
}

function cleanDisplayName(raw) {
  return String(raw || '')
    .replace(/^\s*[a-z]{1,2}\s*[·:|\-–]\s*/i, '')
    .replace(/\s*\([a-z0-9_]{1,12}\)\s*$/i, '')
    .replace(/\s*\[[a-z0-9_]{1,12}\]\s*$/i, '')
    .trim();
}

function safeName(castMember, role, lang) {
  if (role === 'n') return lang === 'en' ? 'Narrator' : 'អ្នកនិទាន';
  if (!castMember) return lang === 'en' ? 'Character' : 'តួអង្គ';
  const raw = typeof castMember.name === 'string'
    ? castMember.name
    : lang === 'en'
      ? (castMember.name?.en || castMember.name?.km || castMember.en || castMember.km || '')
      : (castMember.name?.km || castMember.km || castMember.name?.en || '');
  const cleaned = cleanDisplayName(raw);
  return cleaned || (lang === 'en' ? 'Character' : 'តួអង្គ');
}

export const CROWD_PLACES = new Set(['market', 'nightmarket', 'city', 'street', 'town']);
const FLASHBACK_RE = /កាលពីមុន|អតីតកាល|នឹកឃើញ|ចងចាំ|កាលនៅក្មេង|សុបិន|យល់សប្តិ|flashback|remember|dream|years ago/i;
const TWIST_RE = /ហា៎\?!|អុញ|ប៉ុន្តែ|ស្រាប់តែ|មិនគួរឱ្យជឿ|ការពិតគឺ|ភ្ញាក់ផ្អើល|wait what|suddenly|plot twist|shock/i;
const MORAL_RE = /មេរៀន|ចងចាំថា|គួរតែ|កុំភ្លេច|សំខាន់គឺ|ការព្យាយាម|សាមគ្គី|lesson|moral|remember/i;
const MICRO_ICONS = [
  [/គំនិត|រកឃើញ|នឹកឃើញ|idea|eureka/i, '💡'],
  [/ស្រឡាញ់|អរគុណ|កក់ក្តៅ|love|thank/i, '❤️'],
  [/ឆ្ងល់|ម៉េច|តើ|អ្វី\?|huh|\?/i, '❓'],
  [/ខឹង|ឈ្លោះ|មួម៉ៅ|angry|mad/i, '💢'],
  [/ភ័យ|ហត់|ញើស|scared|tired|sweat/i, '💧'],
  [/អស្ចារ្យ|ជោគជ័យ|ល្អណាស់|ស្អាត|great|wow|win/i, '✨'],
  [/ច្រៀង|រាំ|ភ្លេង|សប្បាយ|music|sing|dance/i, '🎵'],
];

const _activeDiag = { stage: null, tl: null, t: 0, sg: null };

// Export pure eco-aware particle budget helper so tests can assert Eco throttling directly
export function effectiveParticleCount(base, eco = false) {
  return eco ? Math.max(2, Math.floor(base * 0.4)) : base;
}

// ---------- #2 Living Ambient Particles & Depth Parallax ----------
function drawLivingParticles(c, W, H, u, sg, t, eco) {
  const scene = sg?.scene;
  if (!scene) return;
  const lt = max(0, t - sg.t0);
  const place = scene.place || '';
  const time = scene.time || 'day';
  const r = seeded((sg.index + 1) * 997 + (scene.beats?.length || 1) * 13);
  const isNight = time === 'night';
  const count = effectiveParticleCount(isNight ? 18 : 14, eco);

  c.save();
  // Soft sunlit golden dust motes (day/dawn/dusk/indoor) or fireflies (night)
  for (let i = 0; i < count; i++) {
    const px = r(), py = r(), sp = 0.015 + r() * 0.025, sz = (2 + r() * 3.5) * u;
    const x = ((px * W + lt * sp * W * (i % 2 ? 1 : -0.6) + sin(lt * 1.4 + i) * 16 * u) % W + W) % W;
    const y = ((py * H * 0.82 + sin(lt * 0.9 + i * 2.1) * 20 * u) % (H * 0.82) + H * 0.82) % (H * 0.82);
    const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * sin(lt * (isNight ? 3.2 : 1.5) + i * 1.9));
    c.globalAlpha = twinkle * (isNight ? 0.65 : 0.38);
    c.fillStyle = isNight ? '#d9f99d' : '#fff3b0';
    c.beginPath(); c.arc(x, y, sz, 0, TAU); c.fill();
  }

  // Gentle drifting leaves / petals outdoors in daytime
  if (!INDOOR.has(place) && !isNight && scene.weather !== 'storm') {
    const leaves = effectiveParticleCount(5, eco);
    for (let i = 0; i < leaves; i++) {
      const bx = r() * W, sp = 28 + r() * 26;
      const x = ((bx + lt * sp + sin(lt * 2 + i) * 18) % (W + 40)) - 20;
      const y = ((r() * H + lt * (16 + r() * 14)) % (H * 0.92));
      c.save();
      c.translate(x, y); c.rotate(lt * 1.8 + i);
      c.globalAlpha = 0.52;
      c.fillStyle = i % 3 === 0 ? '#fbcfe8' : '#86efac';
      c.beginPath(); c.ellipse(0, 0, 5.5 * u, 2.5 * u, 0, 0, TAU); c.fill();
      c.restore();
    }
    // Distant tiny sky birds gliding across
    const birds = eco ? 1 : 3;
    c.strokeStyle = 'rgba(28, 22, 34, 0.38)';
    c.lineWidth = max(1.2, 1.8 * u);
    for (let i = 0; i < birds; i++) {
      const x = ((i * W * 0.35 + lt * (26 + i * 7)) % (W + 80)) - 40;
      const y = H * (0.12 + i * 0.045) + sin(lt * 1.7 + i) * 8 * u;
      const flap = sin(lt * 7.5 + i * 2) * 5 * u;
      c.globalAlpha = 0.55;
      c.beginPath();
      c.moveTo(x - 10 * u, y - flap);
      c.quadraticCurveTo(x - 4 * u, y - 4 * u, x, y);
      c.quadraticCurveTo(x + 4 * u, y - 4 * u, x + 10 * u, y - flap);
      c.stroke();
    }
  }
  c.restore();
}

// ---------- #11 God Rays / Lens Bloom / Footstep Dust ----------
function drawGodRaysAndDust(c, frame, eco) {
  const { sg, W, H, S, t, heads, beat } = frame;
  const scene = sg?.scene;
  if (!scene) return;
  const lt = max(0, t - sg.t0);
  const time = scene.time || 'day';
  const u = S?.u || min(W, H) / 720;

  if (time === 'dawn' || time === 'dusk' || time === 'morning' || time === 'day') {
    c.save();
    const rayCol = time === 'dusk' ? 'rgba(255, 196, 118, 0.10)' : 'rgba(255, 244, 190, 0.09)';
    const rays = eco ? 2 : 4;
    for (let i = 0; i < rays; i++) {
      const x0 = W * (0.08 + i * 0.24) + sin(lt * 0.4 + i) * 20 * u;
      const bw = W * (0.09 + (i % 2) * 0.04);
      const g = c.createLinearGradient(x0, 0, x0 + W * 0.16, H * 0.85);
      g.addColorStop(0, rayCol);
      g.addColorStop(1, 'rgba(255, 244, 190, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x0, 0);
      c.lineTo(x0 + bw, 0);
      c.lineTo(x0 + bw + W * 0.18, H * 0.88);
      c.lineTo(x0 + W * 0.12, H * 0.88);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  // Footstep / vehicle dust puffs when someone is walking, running, or driving
  if (beat?.acts && heads) {
    c.save();
    for (const act of beat.acts) {
      if (!/walk|run|bike|bicycle|motorbike|tractor|oxcart|tuktuk|car|truck/.test(act.action || '')) continue;
      const h = heads[act.role];
      if (!h) continue;
      const sx = W / 2 + (h.x - frame.cx) * frame.zoom;
      const fy = min(H * 0.9, W ? (S?.g ?? H * 0.82) : H * 0.82);
      const puffs = eco ? 2 : 3;
      for (let i = 0; i < puffs; i++) {
        const k = (lt * 2.2 + i / puffs) % 1;
        c.globalAlpha = (1 - k) * 0.34;
        c.fillStyle = '#e7dcc8';
        c.beginPath();
        c.arc(sx - (h.dir || 1) * (18 + k * 42) * u, fy - k * 14 * u, (6 + k * 14) * u, 0, TAU);
        c.fill();
      }
    }
    c.restore();
  }
}

// ---------- #7 Dynamic WeatherFX (rain ripples, wet sheen, lightning) ----------
function drawWeatherPlus(c, frame, eco) {
  const { sg, W, H, S, t } = frame;
  const w = sg?.scene?.weather;
  if (!w || w === 'clear' || w === 'sunny') return;
  const lt = max(0, t - sg.t0);
  const u = S?.u || min(W, H) / 720;

  c.save();
  if (w === 'rain' || w === 'storm') {
    // Cool wet atmospheric sheen
    c.fillStyle = w === 'storm' ? 'rgba(30, 58, 95, 0.14)' : 'rgba(56, 102, 138, 0.08)';
    c.fillRect(0, 0, W, H);
    // Ground splash ripples
    const rings = effectiveParticleCount(10, eco);
    c.strokeStyle = 'rgba(220, 244, 255, 0.45)';
    c.lineWidth = max(1, 1.5 * u);
    const r = seeded(floor(lt * 4) * 31 + sg.index * 7);
    for (let i = 0; i < rings; i++) {
      const rx = r() * W;
      const ry = H * (0.76 + r() * 0.18);
      const p = (lt * 3.1 + r()) % 1;
      c.globalAlpha = (1 - p) * 0.55;
      c.beginPath();
      c.ellipse(rx, ry, (4 + p * 18) * u, (1.5 + p * 5) * u, 0, 0, TAU);
      c.stroke();
    }
    // Brief lightning flash synchronized with stage storm thunder cycle (5.3s)
    if (w === 'storm' && (lt % 5.3) < 0.16) {
      c.globalAlpha = 0.28 * (1 - (lt % 5.3) / 0.16);
      c.fillStyle = '#e0f2fe';
      c.fillRect(0, 0, W, H);
    }
  }
  c.restore();
}

// ---------- #16 Cambodian Season / Holiday Themes ----------
function drawSeasonTheme(c, W, H, u, season, t, eco) {
  if (!season || season === 'none') return;
  c.save();
  if (season === 'kny') {
    // Khmer New Year: festive gold/red hanging bunting flags + golden blossoms
    const y0 = 16 * u;
    const step = max(36 * u, W / (eco ? 8 : 14));
    c.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    c.lineWidth = max(1.5, 2 * u);
    c.beginPath();
    c.moveTo(0, y0);
    c.quadraticCurveTo(W / 2, y0 + 28 * u, W, y0);
    c.stroke();
    const cols = ['#ef4444', '#facc15', '#3b82f6', '#ffffff'];
    for (let i = 0, x = step * 0.5; x < W - step * 0.3; x += step, i++) {
      const k = x / W;
      const y = y0 + 4 * 28 * u * k * (1 - k);
      const sway = sin(t * 2.4 + i) * 3 * u;
      c.fillStyle = cols[i % cols.length];
      c.beginPath();
      c.moveTo(x - step * 0.28, y);
      c.lineTo(x + step * 0.28, y);
      c.lineTo(x + sway, y + 20 * u);
      c.closePath();
      c.fill();
    }
  } else if (season === 'pchum') {
    // Pchum Ben: warm golden temple glow & drifting prayer lanterns
    c.fillStyle = 'rgba(251, 146, 60, 0.08)';
    c.fillRect(0, 0, W, H);
    const lanterns = eco ? 3 : 6;
    for (let i = 0; i < lanterns; i++) {
      const x = ((i + 0.5) / lanterns) * W + sin(t * 0.9 + i) * 10 * u;
      const y = H * (0.14 + (i % 2) * 0.08) + sin(t * 1.4 + i) * 4 * u;
      const g = c.createRadialGradient(x, y, 2, x, y, 28 * u);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
      g.addColorStop(1, 'rgba(251, 146, 60, 0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(x, y, 28 * u, 0, TAU); c.fill();
      c.fillStyle = '#fef08a';
      c.beginPath(); c.arc(x, y, 7 * u, 0, TAU); c.fill();
    }
  } else if (season === 'water') {
    // Water Festival: floating sky fireworks + water lantern glow near bottom
    c.fillStyle = 'rgba(15, 23, 42, 0.10)';
    c.fillRect(0, 0, W, H);
    const bursts = eco ? 2 : 3;
    for (let i = 0; i < bursts; i++) {
      const cycle = (t * 0.48 + i * 0.37) % 1;
      const fx = W * (0.2 + i * 0.3), fy = H * (0.18 + (i % 2) * 0.1);
      const col = ['#fde047', '#38bdf8', '#fb7185'][i % 3];
      c.strokeStyle = col;
      c.lineWidth = max(1.5, 2.2 * u);
      c.globalAlpha = (1 - cycle) * 0.8;
      for (let j = 0; j < 10; j++) {
        const a = (j / 10) * TAU;
        c.beginPath();
        c.moveTo(fx + cos(a) * cycle * 12 * u, fy + sin(a) * cycle * 12 * u);
        c.lineTo(fx + cos(a) * cycle * 42 * u, fy + sin(a) * cycle * 42 * u);
        c.stroke();
      }
    }
    c.globalAlpha = 0.72;
    for (let i = 0; i < (eco ? 3 : 5); i++) {
      const lx = ((i * W * 0.24 + t * 14) % (W + 40)) - 20;
      const ly = H * 0.82 + sin(t * 2 + i) * 3 * u;
      c.fillStyle = '#fde047';
      c.beginPath(); c.ellipse(lx, ly, 10 * u, 4 * u, 0, 0, TAU); c.fill();
    }
  } else if (season === 'rainy') {
    c.fillStyle = 'rgba(16, 185, 129, 0.08)';
    c.fillRect(0, 0, W, H);
  } else if (season === 'dry') {
    c.fillStyle = 'rgba(245, 158, 11, 0.10)';
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}

// ---------- #18 Background Crowd & Ambient City/Market Life (Market & City wide shots ONLY) ----------
const CROWD_PALETTES = {
  market: [
    { top: '#b87d63', bot: '#5a4d5c', skin: '#c79a72', hair: '#332828', hat: '#d6bc7f', bag: '#9c7853' },
    { top: '#6d8f7a', bot: '#46525c', skin: '#bf916a', hair: '#2e2524', hat: null,      bag: '#c29268' },
    { top: '#c49b5a', bot: '#514b59', skin: '#c99f79', hair: '#382c2c', hat: '#dec384', bag: null },
    { top: '#7e7ea6', bot: '#40404f', skin: '#bd8f68', hair: '#2c2222', hat: null,      bag: '#b5845c' },
  ],
  city: [
    { top: '#5d7c99', bot: '#39414f', skin: '#c69a74', hair: '#2b2429', hat: null, bag: '#4a5568' },
    { top: '#8c6d78', bot: '#3d3947', skin: '#c9a17c', hair: '#312627', hat: null, bag: '#6b4f4f' },
    { top: '#6a877e', bot: '#3b4542', skin: '#bf926b', hair: '#2b2322', hat: null, bag: '#52525b' },
    { top: '#a88a68', bot: '#444048', skin: '#c49670', hair: '#302523', hat: null, bag: '#475569' },
  ],
};

export function drawBackgroundCrowd(c, frame, eco) {
  const { sg, W, H, S, t, heads } = frame;
  const place = sg?.scene?.place || '';
  if (!CROWD_PLACES.has(place)) return 0;

  // Never float tiny silhouettes on close-up / zoomed reaction shots!
  const zoom = frame.zoom || 1;
  if (zoom > 1.32) return 0;

  const u = S?.u || min(W, H) / 720;
  const lt = max(0, t - (sg.t0 || 0));
  const isMarket = place === 'market' || place === 'nightmarket';
  const pal = isMarket ? CROWD_PALETTES.market : CROWD_PALETTES.city;
  const count = eco ? 2 : 3;

  // Project the real scene ground line through the camera transform so feet stand ON the ground/street!
  const worldG = (S?.g ?? H * 0.78) - 10 * u;
  const groundBaseY = H / 2 + (worldG - (frame.cy ?? H / 2)) * zoom;
  if (groundBaseY < H * 0.42 || groundBaseY > H * 0.94) return 0;

  // Collect main-actor screen X zones so background pedestrians never walk right over foreground faces/bodies!
  const actorZones = [];
  if (heads) {
    for (const h of Object.values(heads)) {
      if (!h) continue;
      const sx = W / 2 + (h.x - (frame.cx ?? W / 2)) * zoom;
      actorZones.push({ x: sx, pad: max(68 * u, (h.r || 36) * zoom * 2.55) });
    }
  }

  let drawn = 0;
  c.save();
  for (let i = 0; i < count; i++) {
    const dir = i % 2 ? 1 : -1;
    const depth = i % 2 === 0 ? 0.56 : 0.46; // gentle far-lane perspective scale
    const speed = (isMarket ? 22 : 32) * (depth + 0.45) * u;
    const span = W + 140 * u;
    const x = ((((i * 340 + 110) * u) + dir * lt * speed) % span + span) % span - 70 * u;

    // Fade softly out if passing near a main actor (keeps focus clean and prevents overlap!)
    let fade = 1;
    for (const z of actorZones) {
      const dist = abs(x - z.x);
      if (dist < z.pad) fade = min(fade, max(0, (dist - z.pad * 0.55) / (z.pad * 0.45)));
    }
    if (fade <= 0.08) continue;

    const p = pal[i % pal.length];
    const sc = depth * u * zoom * 1.15;
    const footY = groundBaseY - (1 - depth) * 28 * u * zoom;
    const phase = lt * (isMarket ? 4.4 : 5.6) + i * 2.1;
    const stride = sin(phase) * 10;
    const bob = abs(sin(phase)) * 2.6;

    c.save();
    c.globalAlpha = fade * (isMarket ? 0.44 : 0.38);
    c.translate(x, footY);
    c.scale(sc * dir, sc);

    // Soft ground contact shadow
    c.fillStyle = 'rgba(20, 14, 24, 0.32)';
    c.beginPath(); c.ellipse(0, 0, 20, 5.5, 0, 0, TAU); c.fill();

    // Legs (behind torso)
    c.strokeStyle = p.bot;
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-5, -36 - bob); c.lineTo(-5 - stride, -4);
    c.moveTo(5, -36 - bob);  c.lineTo(5 + stride, -4);
    c.stroke();

    // Rounded shoes
    c.fillStyle = '#3b3036';
    c.beginPath(); c.ellipse(-5 - stride + 3, -3, 7, 3.5, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(5 + stride + 3, -3, 7, 3.5, 0, 0, TAU); c.fill();

    // Rounded bean torso matching Studio 2D style
    c.fillStyle = p.top;
    rrect(c, -15, -72 - bob, 30, 42, 12);
    c.fill();

    // Subtle arm swing
    c.strokeStyle = p.top;
    c.lineWidth = 8.5;
    c.beginPath();
    c.moveTo(2, -62 - bob); c.lineTo(2 - stride * 0.75, -40 - bob);
    c.stroke();

    // Contextual accessory: market basket or city bag
    if (p.bag) {
      c.fillStyle = p.bag;
      if (isMarket) {
        rrect(c, -stride * 0.75 - 5, -42 - bob, 16, 13, 4); c.fill();
      } else {
        rrect(c, -18, -60 - bob, 11, 22, 4); c.fill();
      }
    }

    // Head + hair cap matching 2D proportions
    c.fillStyle = p.skin;
    c.beginPath(); c.arc(0, -90 - bob, 19, 0, TAU); c.fill();
    c.fillStyle = p.hair;
    c.beginPath(); c.arc(-2, -94 - bob, 19, PI * 0.95, PI * 2.08); c.fill();

    // Traditional woven conical palm hat (market accent)
    if (p.hat) {
      c.fillStyle = p.hat;
      c.beginPath();
      c.moveTo(-26, -100 - bob);
      c.lineTo(0, -118 - bob);
      c.lineTo(26, -100 - bob);
      c.closePath();
      c.fill();
    }

    c.restore();
    drawn++;
  }
  c.restore();
  return drawn;
}

// ---------- #17 Soft Foreground Foliage / Depth Vignette & Speaker Focus ----------
function drawDepthFraming(c, frame) {
  const { W, H, S, heads, beat } = frame;
  const u = S?.u || min(W, H) / 720;
  c.save();
  // Subtle cinematic edge vignette for stronger subject separation
  const vg = c.createRadialGradient(W / 2, H * 0.45, min(W, H) * 0.36, W / 2, H * 0.5, max(W, H) * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(15, 10, 22, 0.24)');
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);

  // Active speaker soft halo ring
  const spRole = beat?.who;
  if (spRole && spRole !== 'n' && spRole !== '-' && heads?.[spRole]) {
    const h = heads[spRole];
    const sx = W / 2 + (h.x - frame.cx) * frame.zoom;
    const sy = H / 2 + (h.y - frame.cy) * frame.zoom;
    const sr = max(24 * u, h.r * frame.zoom * 1.45);
    const rg = c.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr);
    rg.addColorStop(0, 'rgba(255, 244, 196, 0.13)');
    rg.addColorStop(1, 'rgba(255, 244, 196, 0)');
    c.fillStyle = rg;
    c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
  }
  c.restore();
}

// ---------- #3 Listener Micro-Icons + #15 Secondary Breeze Motion Accent ----------
function drawMicroIconsAndBreeze(c, frame) {
  const { sg, beat, heads, t, W, H, S } = frame;
  if (!beat || !heads) return;
  const u = S?.u || min(W, H) / 720;
  const txt = `${beat.km || ''} ${beat.en || ''}`;
  const bt = max(0, t - beat.v0);

  // #3 Micro-icon bubble on speaker or reacting listener
  let icon = '';
  for (const [re, ic] of MICRO_ICONS) {
    if (re.test(txt)) { icon = ic; break; }
  }
  if (icon && bt >= 0 && bt < 2.4) {
    const targetRole = (beat.who && heads[beat.who]) ? beat.who : Object.keys(heads)[0];
    const h = heads[targetRole];
    if (h) {
      const sx = clamp(W / 2 + (h.x - frame.cx) * frame.zoom + (h.dir || 1) * max(32, h.r * frame.zoom) * 0.9, 36 * u, W - 36 * u);
      const sy = clamp(H / 2 + (h.y - frame.cy) * frame.zoom - max(36, h.r * frame.zoom) * 1.15, 42 * u, H * 0.72);
      const pop = easeOutBack(bt / 0.28) * ease((2.4 - bt) / 0.28);
      c.save();
      c.translate(sx, sy - sin(bt * 4) * 3 * u);
      c.scale(pop, pop);
      c.fillStyle = 'rgba(255,255,255,0.95)';
      c.strokeStyle = '#17101c';
      c.lineWidth = max(2, 3 * u);
      c.beginPath(); c.arc(0, 0, 19 * u, 0, TAU); c.fill(); c.stroke();
      c.font = `${20 * u}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(icon, 0, 1 * u);
      c.restore();
    }
  }

  // Listener subtle reaction pill when a second character is listening
  if (cinemaConfig.listenerReactions && beat.who && beat.who !== 'n') {
    for (const [role, h] of Object.entries(heads)) {
      if (role === beat.who) continue;
      const act = (beat.acts || []).find(a => a.role === role);
      if (!act?.emo || act.emo === 'neutral') continue;
      const badge = { happy: '😊', scared: '😰', angry: '😠', surprised: '😮', sad: '😢' }[act.emo];
      if (!badge) continue;
      const sx = clamp(W / 2 + (h.x - frame.cx) * frame.zoom, 30 * u, W - 30 * u);
      const sy = clamp(H / 2 + (h.y - frame.cy) * frame.zoom - max(28, h.r * frame.zoom) * 1.25, 40 * u, H * 0.72);
      c.save();
      c.globalAlpha = 0.88;
      c.font = `${18 * u}px "Segoe UI Emoji", sans-serif`;
      c.textAlign = 'center';
      c.fillText(badge, sx, sy + sin(bt * 5) * 2 * u);
      c.restore();
      break;
    }
  }

  // #15 Flowing wind/breeze accent streaks outdoors
  if (cinemaConfig.secondaryMotion && !INDOOR.has(sg?.scene?.place || '')) {
    const lt = max(0, t - sg.t0);
    c.save();
    c.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    c.lineWidth = max(1.2, 2 * u);
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const y = H * (0.28 + i * 0.16);
      const x = ((lt * (65 + i * 18) + i * 240) % (W + 140)) - 70;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 28 * u, y - 6 * u, x + 56 * u, y);
      c.stroke();
    }
    c.restore();
  }
}

// ---------- #9 Punchline / Plot Twist Freeze-Pop ----------
function drawPunchlinePop(stage, c, frame) {
  const { beat, t, W, H, S } = frame;
  if (!beat) return;
  const txt = `${beat.km || ''} ${beat.en || ''}`;
  const isTwist = TWIST_RE.test(txt) || (beat.acts || []).some(a => a.action === 'shock' || a.emo === 'surprised');
  if (!isTwist) return;
  const bt = t - beat.v0;
  if (bt < 0 || bt > 0.72) return;
  const u = S?.u || min(W, H) / 720;
  const pop = easeOutBack(bt / 0.18) * ease((0.72 - bt) / 0.22);
  const label = /ប៉ុន្តែ|but\b/i.test(txt) ? 'ប៉ុន្តែ...' : /អុញ/.test(txt) ? 'អុញ!' : 'ហា៎?!';

  c.save();
  // Brief radial impact flash
  c.globalAlpha = (1 - bt / 0.72) * 0.22;
  c.fillStyle = '#fef08a';
  c.fillRect(0, 0, W, H);
  // Comic pop label at top-center
  c.globalAlpha = clamp(pop, 0, 1);
  c.translate(W / 2, H * 0.22);
  c.rotate(-0.08 + sin(bt * 24) * 0.03);
  c.scale(pop * 1.1, pop * 1.1);
  c.font = stage.font(52 * u, 700);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  stage.outline(label, 0, 0, 52 * u, '#ffef5c', '#dc2626');
  c.restore();
}

// ---------- #10 Split-Screen (Before/After) + Thought Bubble + Flashback Tint ----------
function drawSplitThoughtFlashback(stage, c, frame) {
  const { beat, W, H, S, t, heads } = frame;
  const u = S?.u || min(W, H) / 720;
  const txt = `${beat?.km || ''} ${beat?.en || ''}`;

  if (cinemaConfig.thoughtFlashback) {
    if (FLASHBACK_RE.test(txt)) {
      c.save();
      c.fillStyle = 'rgba(180, 130, 68, 0.22)';
      c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(255, 232, 186, 0.55)';
      c.lineWidth = 10 * u;
      c.strokeRect(5 * u, 5 * u, W - 10 * u, H - 10 * u);
      c.restore();
    }
    const isThink = (beat?.acts || []).some(a => a.action === 'think') || /គិតថា|ប្រហែល|think|wonder/i.test(txt);
    if (isThink && beat?.km && heads) {
      const h = heads[beat.who] || Object.values(heads)[0];
      if (h) {
        const bx = clamp(W / 2 + (h.x - frame.cx) * frame.zoom + 62 * u, 95 * u, W - 95 * u);
        const by = clamp(H / 2 + (h.y - frame.cy) * frame.zoom - 76 * u, 60 * u, H * 0.55);
        c.save();
        c.globalAlpha = 0.92;
        c.fillStyle = '#fffef7';
        c.strokeStyle = '#17101c';
        c.lineWidth = 2.6 * u;
        rrect(c, bx - 78 * u, by - 28 * u, 156 * u, 52 * u, 26 * u);
        c.fill(); c.stroke();
        c.beginPath(); c.arc(bx - 36 * u, by + 30 * u, 6 * u, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#1e293b';
        c.font = stage.font(14 * u, 700);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const snippet = beat.km.length > 18 ? beat.km.slice(0, 18) + '…' : beat.km;
        stage.fit(snippet, 136 * u);
        c.fillText(snippet, bx, by - 2 * u);
        c.restore();
      }
    }
  }

  if (cinemaConfig.splitMode) {
    c.save();
    // Slanted comparison divider ("Before vs After")
    c.strokeStyle = '#f3c94b';
    c.lineWidth = 4 * u;
    c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke();
    c.fillStyle = 'rgba(15, 23, 42, 0.72)';
    rrect(c, 16 * u, 58 * u, 152 * u, 34 * u, 999); c.fill();
    rrect(c, W - 168 * u, 58 * u, 152 * u, 34 * u, 999); c.fill();
    c.font = stage.font(16 * u, 700);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fca5a5'; c.fillText(cinemaConfig.splitLeftLabel || 'មុន', 92 * u, 75 * u);
    c.fillStyle = '#86efac'; c.fillText(cinemaConfig.splitRightLabel || 'ក្រោយ', W - 92 * u, 75 * u);
    c.restore();
  }
}

// ---------- #8 Character Intro Card, #12 Recap & Mid-Question, #20 Date Lower-Third & Checklist ----------
function drawStoryOverlays(stage, c, frame) {
  const { tl, sg, t, lt, W, H, S } = frame;
  const u = S?.u || min(W, H) / 720;
  const lang = tl?.lang || 'km';

  // #8 First-appearance Character Intro Card
  if (cinemaConfig.introCards && sg?.beats && frame.beat) {
    const role = frame.beat.who;
    if (role && role !== 'n' && role !== '-') {
      let isFirst = true;
      for (const prev of tl.segs || []) {
        if (prev === sg) break;
        if (prev.beats?.some(b => b.who === role)) { isFirst = false; break; }
      }
      if (isFirst) {
        const firstBeatInSeg = sg.beats.find(b => b.who === role);
        const age = firstBeatInSeg ? t - firstBeatInSeg.v0 : -1;
        if (age >= 0 && age < 2.6) {
          const slide = ease(age / 0.35) * ease((2.6 - age) / 0.35);
          const cm = tl.story?.cast?.[role];
          const label = safeName(cm, role, lang);
          const col = speakerColor(role);
          const bx = 24 * u - (1 - slide) * 60 * u;
          const by = H * (H > W ? 0.64 : 0.72);
          c.save();
          c.globalAlpha = slide;
          c.font = stage.font(19 * u, 700);
          const cardW = max(160 * u, min(W * 0.62, c.measureText(label).width + 44 * u));
          c.fillStyle = 'rgba(20, 14, 28, 0.88)';
          c.strokeStyle = col;
          c.lineWidth = 2.5 * u;
          rrect(c, bx, by, cardW, 46 * u, 12 * u);
          c.fill(); c.stroke();
          c.fillStyle = col;
          c.fillRect(bx + 10 * u, by + 9 * u, 5 * u, 28 * u);
          c.textAlign = 'left'; c.textBaseline = 'middle';
          c.fillStyle = '#fff';
          c.fillText(label, bx + 24 * u, by + 23 * u);
          c.restore();
        }
      }
    }
  }

  // #12 Series Continuity Recap Banner (ep > 1, first 3.5s of scene 1)
  const epNum = Number(tl?.story?.episode?.n || 0);
  if (cinemaConfig.recapBanner && epNum > 1 && sg.index === 0 && lt < 3.6) {
    const a = ease(lt / 0.35) * ease((3.6 - lt) / 0.45);
    c.save();
    c.globalAlpha = a;
    const w = min(W * 0.82, 460 * u);
    const x = (W - w) / 2, y = 26 * u;
    c.fillStyle = 'rgba(23, 16, 28, 0.86)';
    c.strokeStyle = '#f3c94b'; c.lineWidth = 2.2 * u;
    rrect(c, x, y, w, 40 * u, 999); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = stage.font(16 * u, 700);
    c.fillStyle = '#ffe27a';
    c.fillText(`⏪ កន្លងមកក្នុងវគ្គទី ${kmNum(epNum - 1)}...`, W / 2, y + 20 * u);
    c.restore();
  }

  // #12 Mid-Video Interactive Question Callout (~45–55% through video, 5s window)
  const mid = (tl?.dur || 0) * 0.48;
  if (cinemaConfig.midQuestion && tl?.dur > 24 && t >= mid && t < mid + 5.0 && (cinemaConfig.midQuestionText || '').trim() && claimOverlaySlot('upper-center', 'midQuestion', 95)) {
    const age = t - mid;
    const a = ease(age / 0.4) * ease((5.0 - age) / 0.45);
    const txt = cinemaConfig.midQuestionText.trim();
    const bw = min(W * 0.86, 520 * u), bh = 46 * u;
    const bx = (W - bw) / 2, by = H * (H > W ? 0.16 : 0.12);
    c.save();
    c.globalAlpha = a;
    c.fillStyle = 'rgba(20, 32, 62, 0.9)';
    c.strokeStyle = '#38bdf8'; c.lineWidth = 2.4 * u;
    rrect(c, bx, by, bw, bh, 12 * u); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = stage.font(16.5 * u, 700);
    stage.fit(`💬 ${txt}`, bw - 24 * u);
    c.fillStyle = '#e0f2fe';
    c.fillText(`💬 ${txt}`, W / 2, by + bh / 2);
    c.restore();
  }

  // #20 Lower-Third Date/Time/Location Card (when time/place changes)
  if (cinemaConfig.dateCard && sg.scene && lt >= 0.2 && lt < 2.9) {
    const prev = sg.prev?.scene;
    const changed = !prev || prev.place !== sg.scene.place || prev.time !== sg.scene.time;
    if (changed) {
      const a = ease((lt - 0.2) / 0.35) * ease((2.9 - lt) / 0.35);
      const placeTxt = lang === 'en' ? sg.scene.place : (PLACES[sg.scene.place] || sg.scene.place);
      const timeTxt = lang === 'en' ? sg.scene.time : (TIMES[sg.scene.time] || sg.scene.time);
      const txt = `📍 ${timeTxt} · ${placeTxt}`;
      const bx = 24 * u - (1 - a) * 32 * u, by = 24 * u;
      c.save();
      c.globalAlpha = a;
      const fnt = stage.font(16 * u, 700);
      c.font = fnt;
      const tw = min(W * 0.72, measureCached(c, fnt, txt) + 32 * u);
      c.fillStyle = 'rgba(15, 23, 42, 0.78)';
      c.strokeStyle = 'rgba(243, 201, 75, 0.8)'; c.lineWidth = 2 * u;
      rrect(c, bx, by, tw, 34 * u, 9 * u); c.fill(); c.stroke();
      c.fillStyle = '#fef3c7';
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(txt, bx + 14 * u, by + 17 * u);
      c.restore();
    }
  }

  // #20 Floating Checklist / Counter Overlay (if user entered lines in Cinema FX panel)
  const rawList = (cinemaConfig.checklistText || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 4);
  if (rawList.length && claimOverlaySlot('top-right', 'checklist', 60)) {
    const bw = min(W * 0.44, 290 * u), rowH = 28 * u, bh = rawList.length * rowH + 18 * u;
    const bx = W - bw - 18 * u, by = H * 0.14;
    c.save();
    c.fillStyle = 'rgba(15, 23, 42, 0.8)';
    c.strokeStyle = '#4ade80'; c.lineWidth = 2 * u;
    rrect(c, bx, by, bw, bh, 12 * u); c.fill(); c.stroke();
    c.font = stage.font(14.5 * u, 700);
    c.textAlign = 'left'; c.textBaseline = 'middle';
    rawList.forEach((line, i) => {
      c.fillStyle = '#dcfce7';
      const label = /^[✅✔☑]/.test(line) ? line : `✅ ${line}`;
      c.fillText(label.slice(0, 32), bx + 12 * u, by + 20 * u + i * rowH);
    });
    c.restore();
  }
}

// ---------- #1 Fast Hook Title & #6 Warm Ending Moral Lesson Card ----------
function extractMoral(tl) {
  if ((cinemaConfig.moralText || '').trim()) return cinemaConfig.moralText.trim();
  const beats = tl?.beats || [];
  for (let i = beats.length - 1; i >= max(0, beats.length - 6); i--) {
    if (MORAL_RE.test(beats[i]?.km || '')) return beats[i].km;
  }
  return '';
}

function drawFastHookTitle(stage, c, tl, sg, t) {
  const { W, H } = stage;
  const u = min(W, H) / 720;
  const lt = max(0, t - sg.t0);
  const ref = tl.segs?.[1];
  if (ref?.scene) {
    stage.drawScene(ref, ref.t0 + 1.2 + lt * 0.45, tl, { plain: true, wide: true });
  }
  // Subtle gradient only at center/bottom — bright live motion hooks viewers instantly!
  c.fillStyle = getHookGradient(c, W, H); c.fillRect(0, 0, W, H);

  const pop = easeOutBack(lt / 0.32) * ease((sg.t1 - t) / 0.28);
  const en = tl.lang === 'en';
  const title = en ? (tl.story.title.en?.trim() || tl.story.title.km) : tl.story.title.km;
  c.save();
  c.translate(W / 2, H * 0.48);
  c.scale(0.82 + 0.18 * pop, 0.82 + 0.18 * pop);
  c.globalAlpha = clamp(ease(lt / 0.18) * ease((sg.t1 - t) / 0.26), 0, 1);
  // Hook pill tag
  c.fillStyle = '#dc2626';
  c.strokeStyle = '#fff'; c.lineWidth = 3 * u;
  rrect(c, -96 * u, -96 * u, 192 * u, 36 * u, 999);
  c.fill(); c.stroke();
  c.font = stage.font(17 * u, 700);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fff';
  c.fillText(en ? '⚡ WATCH NOW' : '⚡ មើលឥឡូវនេះ!', 0, -78 * u);
  // Bold golden title
  c.font = en ? stage.font(68 * u, 700) : stage.font(58 * u, 400, 'Moul');
  stage.fit(title, W * 0.88);
  stage.outline(title, 0, 0, en ? 68 * u : 58 * u, '#f3c94b', '#17101c');
  c.restore();
}

function drawMoralAndFollowCard(stage, c, tl, sg, t) {
  const { W, H } = stage;
  const u = min(W, H) / 720;
  const lt = max(0, t - sg.t0);
  const moral = extractMoral(tl);
  const cta = (cinemaConfig.followCta || '').trim();
  const a = ease(lt / 0.45) * ease((sg.t1 - t) / 0.45);

  c.save();
  c.globalAlpha = a;
  if (moral) {
    const bw = min(W * 0.86, 600 * u), bh = 88 * u;
    const bx = (W - bw) / 2, by = H * 0.62;
    c.fillStyle = 'rgba(20, 16, 30, 0.88)';
    c.strokeStyle = '#f3c94b'; c.lineWidth = 2.6 * u;
    rrect(c, bx, by, bw, bh, 16 * u); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'top';
    c.font = stage.font(16 * u, 700);
    c.fillStyle = '#ffe27a';
    c.fillText('💡 មេរៀនថ្ងៃនេះ', W / 2, by + 12 * u);
    c.font = stage.font(19 * u, 600);
    stage.fit(moral.slice(0, 72), bw - 32 * u);
    c.fillStyle = '#fff';
    c.fillText(moral.slice(0, 72), W / 2, by + 40 * u);
  }
  if (cta) {
    const bounce = 1 + sin(lt * 7) * 0.05;
    c.save();
    c.translate(W / 2, H * 0.83);
    c.scale(bounce, bounce);
    c.fillStyle = '#e11d48';
    c.strokeStyle = '#fff'; c.lineWidth = 3 * u;
    rrect(c, -155 * u, -24 * u, 310 * u, 48 * u, 999);
    c.fill(); c.stroke();
    c.font = stage.font(19 * u, 700);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    c.fillText(`➕ Follow ${cta}`, 0, 1 * u);
    c.restore();
  }
  c.restore();
}

// ---------- #19 Interactive Click-and-Drag Actor Positioning on #stage ----------
let dragInstalled = false;
export function initStageActorDrag(studioHooks) {
  if (dragInstalled || typeof document === 'undefined') return;
  const canvas = document.getElementById('stage');
  if (!canvas) return;
  dragInstalled = true;

  let dragging = null;
  const toStageCoords = e => {
    const rect = canvas.getBoundingClientRect();
    const frame = _activeDiag.stage?._frame;
    if (!rect.width || !rect.height || !frame) return null;
    const vx = ((e.clientX - rect.left) / rect.width) * frame.W;
    const vy = ((e.clientY - rect.top) / rect.height) * frame.H;
    const wx = (vx - frame.W / 2) / frame.zoom + frame.cx;
    const wy = (vy - frame.H / 2) / frame.zoom + frame.cy;
    return { wx, wy, frame };
  };

  canvas.addEventListener('pointerdown', e => {
    if (!cinemaConfig.enabled || !cinemaConfig.dragActors) return;
    const hit = toStageCoords(e);
    if (!hit?.frame?.heads) return;
    let best = null, bestDist = 130 * (hit.frame.S?.u || 1);
    for (const [role, h] of Object.entries(hit.frame.heads)) {
      const d = Math.hypot(hit.wx - h.x, hit.wy - h.y);
      if (d < bestDist) { bestDist = d; best = role; }
    }
    if (!best) return;
    e.stopPropagation();
    dragging = {
      role: best,
      sg: hit.frame.sg,
      startX: e.clientX,
      baseDx: getActorOffset(hit.frame.sg, best),
      rectW: canvas.getBoundingClientRect().width,
      zoom: hit.frame.zoom || 1,
    };
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const spanPx = dragging.rectW * 0.42 * dragging.zoom;
    const delta = spanPx > 1 ? (e.clientX - dragging.startX) / spanPx : 0;
    setActorOffset(dragging.sg, dragging.role, dragging.baseDx + delta);
    studioHooks?.paint?.();
  });

  const end = () => {
    if (!dragging) return;
    dragging = null;
    canvas.style.cursor = '';
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

// ---------- Non-Destructive Prototype Wrappers ----------
let installed = false;
export function installCinemaStage() {
  if (installed) return;
  installed = true;

  const origDrawScene = Stage.prototype.drawScene;
  const origDraw = Stage.prototype.draw;
  const origCard = Stage.prototype.card;
  const origSubs = Stage.prototype.subtitles;

  // Apply #19 actorOffsets non-destructively during drawScene without mutating tl permanently
  Stage.prototype.drawScene = function drawSceneWithCinema(sg, t, tl, opts = {}) {
    let savedTracks = null;
    if (cinemaConfig.enabled && sg?.tracks && sg?.scene) {
      const sKey = sceneOffsetKey(sg);
      const hasAny = Object.keys(cinemaConfig.actorOffsets || {}).some(k => k.startsWith(`${sKey}|`));
      if (hasAny) {
        savedTracks = sg.tracks;
        const cloned = {};
        for (const [role, arr] of Object.entries(sg.tracks)) {
          const dx = getActorOffset(sg, role);
          cloned[role] = dx ? arr.map(tr => ({ ...tr, x0: tr.x0 + dx, x1: tr.x1 + dx })) : arr;
        }
        sg.tracks = cloned;
      }
    }
    try {
      const c = this.c;
      const choreoOn = cinemaConfig.enabled && cinemaConfig.cameraChoreo && !opts.plain && sg?.scene;
      if (choreoOn && c) {
        const beat = sg.beats?.find(b => t < b.t1) || sg.beats?.at(-1);
        const ch = computeCameraChoreo(sg, beat, t);
        if (ch.rot || ch.zoom !== 1 || ch.dx || ch.dy) {
          c.save();
          c.translate(this.W / 2 + ch.dx, this.H / 2 + ch.dy);
          if (ch.rot) c.rotate(ch.rot);
          c.scale(ch.zoom, ch.zoom);
          c.translate(-this.W / 2, -this.H / 2);
          try {
            return origDrawScene.call(this, sg, t, tl, opts);
          } finally {
            c.restore();
          }
        }
      }
      return origDrawScene.call(this, sg, t, tl, opts);
    } finally {
      if (savedTracks) sg.tracks = savedTracks;
    }
  };

  // #1 Fast Hook Title & #6 Warm Ending Moral Lesson + Follow CTA
  Stage.prototype.card = function cardWithCinema(tl, sg, t) {
    if (!cinemaConfig.enabled) return origCard.call(this, tl, sg, t);
    try {
      if (sg.kind === 'title' && cinemaConfig.coldOpenTeaser && drawColdOpenTeaser(this, this.c, tl, sg, t)) return;
      if (sg.kind === 'title' && cinemaConfig.fastHook) {
        drawFastHookTitle(this, this.c, tl, sg, t);
        if (cinemaConfig.brandSting) drawBrandLogoSting(this, this.c, tl, sg, t);
        return;
      }
    } catch (e) { console.warn('[cinema:hook]', e?.message || e); }
    origCard.call(this, tl, sg, t);
    try {
      if (sg.kind === 'title' && cinemaConfig.brandSting) {
        drawBrandLogoSting(this, this.c, tl, sg, t);
      }
      if (sg.kind === 'end') {
        if (cinemaConfig.nextEpPreview) drawNextEpisodeMontage(this, this.c, tl, sg, t);
        if (cinemaConfig.moralCard) drawMoralAndFollowCard(this, this.c, tl, sg, t);
      }
    } catch (e) { console.warn('[cinema:end]', e?.message || e); }
  };

  // #4 Speaker Name Pill & Big Clear Subtitle Mode (skips cleanly if Explainer colorizer owns subtitles)
  Stage.prototype.subtitles = function subsWithCinema(b, t, mode, S) {
    if (!cinemaConfig.enabled || mode === 'off') return origSubs.call(this, b, t, mode, S);
    const tl = _activeDiag.tl;
    const isExplainer = Boolean(tl?.story?.explainer?.mode);
    const subPrefs = getSubtitleStylePrefs();
    let badgeAnchorTop = null;
    if (!isExplainer && cinemaConfig.bigSubs) {
      try {
        const c = this.c, { W, H } = this, u = S.u, tall = H > W * 1.2;
        const marginShift = ((Number(subPrefs?.safeMarginPct) || 0) / 100) * H;
        const main = mode === 'en' ? 'en' : 'km';
        const px = (tall ? 46 : 42) * u;
        const width = W * (tall ? 0.90 : 0.84);
        const key = `${b.id}${mode}_big_${(b.v0 || 0).toFixed(2)}_${(b.v1 || 0).toFixed(2)}_${b.clip ? 1 : 0}`;
        let cards = this.subs.get(key);
        if (!cards) {
          cards = {
            a: subtitleCards(c, b, main, width, this.font(px)),
            b: mode === 'both' ? subtitleCards(c, b, 'en', width, this.font(px * 0.58, 600)) : [],
          };
          if (this.subs.size >= 120) this.subs.clear();
          this.subs.set(key, cards);
        }
        const pick = l => l.find(k => t < k.t1) || l.at(-1);
        const A = pick(cards.a), B = cards.b.length ? pick(cards.b) : null;
        if (A) {
          const lh = main === 'km' ? px * 1.54 : px * 1.26, lh2 = px * 0.8;
          let y = H * (tall ? 0.79 : 0.855) - marginShift - (B ? B.lines.length * lh2 + 4 * u : 0) - (A.lines.length - 1) * lh;
          const topY = y - px * 1.05;
          badgeAnchorTop = topY;
          c.save();
          c.textAlign = 'center'; c.textBaseline = 'alphabetic';
          c.globalAlpha = ease((t - A.t0) / 0.10);
          c.font = this.font(px, 700);
          const kp = karaokeProgressForCard(b, A, t);
          const eStyle = cinemaConfig.emotionSubs ? resolveEmotionSubStyle(b, t) : { fill: '#ffffff', activeFill: '#ffe94d', dx: 0, dy: 0 };
          if (cinemaConfig.karaokeSubs) {
            drawKaraokeCard(this, c, A.lines, W / 2 + eStyle.dx, y + eStyle.dy, lh, px, kp, '#ffffff', '#ffe94d');
            y += A.lines.length * lh;
          } else {
            for (const l of A.lines) { this.outline(l, W / 2 + eStyle.dx, y + eStyle.dy, px, '#ffffff'); y += lh; }
          }
          if (B) {
            c.font = this.font(px * 0.58, 600);
            y += 4 * u - lh + lh2 + px * 0.18;
            for (const l of B.lines) { this.outline(l, W / 2, y, px * 0.58); y += lh2; }
          }
          c.restore();
        }
      } catch (e) {
        console.warn('[cinema:bigSubs]', e?.message || e);
        origSubs.call(this, b, t, mode, S);
      }
    } else if (!isExplainer && cinemaConfig.karaokeSubs) {
      try {
        const c = this.c, { W, H } = this, u = S.u, tall = H > W * 1.2;
        const marginShift = ((Number(subPrefs?.safeMarginPct) || 0) / 100) * H;
        const main = mode === 'en' ? 'en' : 'km';
        const px = (tall ? 38 : 34) * u;
        const width = W * (tall ? 0.88 : 0.8);
        const key = `${b.id}${mode}_${(b.v0 || 0).toFixed(2)}_${(b.v1 || 0).toFixed(2)}_${b.clip ? 1 : 0}`;
        let cards = this.subs.get(key);
        if (!cards) {
          cards = {
            a: subtitleCards(c, b, main, width, this.font(px)),
            b: mode === 'both' ? subtitleCards(c, b, 'en', width, this.font(px * 0.62, 600)) : [],
          };
          if (this.subs.size >= 120) this.subs.clear();
          this.subs.set(key, cards);
        }
        const pick = l => l.find(k => t < k.t1) || l.at(-1);
        const A = pick(cards.a), B = cards.b.length ? pick(cards.b) : null;
        if (A) {
          const lh = main === 'km' ? px * 1.62 : px * 1.3, lh2 = px * 0.84;
          let y = H * (tall ? 0.80 : 0.86) - marginShift - (B ? B.lines.length * lh2 + 4 * u : 0) - (A.lines.length - 1) * lh;
          badgeAnchorTop = y - px * 1.02;
          const kp = karaokeProgressForCard(b, A, t);
          c.save();
          c.textBaseline = 'alphabetic';
          c.globalAlpha = ease((t - A.t0) / 0.10);
          c.font = this.font(px);
          const eStyle = cinemaConfig.emotionSubs ? resolveEmotionSubStyle(b, t) : { fill: '#ffffff', activeFill: '#ffe94d', dx: 0, dy: 0 };
          drawKaraokeCard(this, c, A.lines, W / 2 + eStyle.dx, y + eStyle.dy, lh, px, kp, eStyle.fill, eStyle.activeFill);
          y += A.lines.length * lh;
          if (B) {
            c.textAlign = 'center'; c.font = this.font(px * 0.62, 600);
            y += 4 * u - lh + lh2 + px * 0.2;
            for (const l of B.lines) { this.outline(l, W / 2, y, px * 0.62); y += lh2; }
          }
          c.restore();
        }
      } catch (e) {
        console.warn('[cinema:karaoke]', e?.message || e);
        origSubs.call(this, b, t, mode, S);
      }
    } else {
      origSubs.call(this, b, t, mode, S);
    }

    // Speaker Name Pill floating cleanly above subtitle block
    if (cinemaConfig.speakerBadges && b.who && b.who !== '-') {
      try {
        const c = this.c, { W, H } = this, u = S.u, tall = H > W * 1.2;
        const marginShift = ((Number(subPrefs?.safeMarginPct) || 0) / 100) * H;
        const lang = tl?.lang || (mode === 'en' ? 'en' : 'km');
        const label = safeName(tl?.story?.cast?.[b.who], b.who, lang);
        const col = speakerColor(b.who);
        const px = (cinemaConfig.bigSubs && !isExplainer ? 19 : 16) * u;
        c.save();
        const badgeFont = this.font(px, 700);
        c.font = badgeFont;
        const tw = min(W * 0.52, measureCached(c, badgeFont, label) + 30 * u);
        const bh = px * 1.65;
        const bx = (W - tw) / 2;
        const by = badgeAnchorTop !== null
          ? max(H * 0.08, badgeAnchorTop - bh - 12 * u)
          : H * (tall ? 0.66 : 0.72) - marginShift - (cinemaConfig.bigSubs && !isExplainer ? 26 * u : 0);
        c.globalAlpha = ease((t - (b.t0 ?? b.v0 - 0.12)) / 0.10);
        c.fillStyle = 'rgba(18, 12, 26, 0.88)';
        c.strokeStyle = col; c.lineWidth = 2.2 * u;
        rrect(c, bx, by, tw, bh, 999);
        c.fill(); c.stroke();
        c.fillStyle = col;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(label, W / 2, by + bh / 2 + 1 * u);
        c.restore();
      } catch (e) { console.warn('[cinema:badge]', e?.message || e); }
    }
  };

  // Master visual overlay compositor (runs right after origDraw using this._frame)
  Stage.prototype.draw = function drawWithCinema(tl, t, opts = {}) {
    _activeDiag.stage = this;
    _activeDiag.tl = tl;
    _activeDiag.t = t;
    const sg = origDraw.call(this, tl, t, opts);
    _activeDiag.sg = sg;
    if (!cinemaConfig.enabled || opts.plain || !sg?.scene) return sg;

    const frame = this._frame;
    if (!frame || !this.c) return sg;
    const eco = (() => { try { return isEcoActive(); } catch { return false; } })();
    const c = this.c;
    const { W, H, S } = frame;
    const u = S?.u || min(W, H) / 720;

    c.setTransform(this.px || 1, 0, 0, this.px || 1, 0, 0);
    resetOverlaySlots();
    const run = (label, fn) => { try { fn(); } catch (e) { console.warn(`[cinema:${label}]`, e?.message || e); } };

    if (cinemaConfig.crowdLife) run('crowd', () => drawBackgroundCrowd(c, frame, eco));
    if (cinemaConfig.godRays) run('godrays', () => drawGodRaysAndDust(c, frame, eco));
    if (cinemaConfig.livingParticles) run('particles', () => drawLivingParticles(c, W, H, u, sg, t, eco));
    if (cinemaConfig.weatherFx) run('weather', () => drawWeatherPlus(c, frame, eco));
    if (cinemaConfig.season !== 'none') run('season', () => drawSeasonTheme(c, W, H, u, cinemaConfig.season, t, eco));
    if (cinemaConfig.colorLut && cinemaConfig.colorLut !== 'none') run('lut', () => drawColorLut(c, W, H, cinemaConfig.colorLut, t, eco));
    if (cinemaConfig.rainbowShift) run('rainbow', () => drawRainbowShift(c, frame));
    if (cinemaConfig.bokehCloseUp) run('bokeh', () => drawBokehCloseUp(c, frame, eco));
    if (cinemaConfig.depthFraming) run('depth', () => drawDepthFraming(c, frame));
    if (cinemaConfig.speakerSpotlight) run('spotlight', () => drawSpeakerSpotlight(c, frame));
    if (cinemaConfig.microActing) run('microAct', () => drawMicroActing(c, frame));
    if (cinemaConfig.listenerReactions || cinemaConfig.secondaryMotion) run('micro', () => drawMicroIconsAndBreeze(c, frame));
    if (cinemaConfig.reactionBurst) run('reactBurst', () => drawReactionBurst(c, frame, eco));
    if (cinemaConfig.sceneNumberPill) run('scenePill', () => drawSceneNumberPill(this, c, frame));
    if (cinemaConfig.punchlineFx) run('punchline', () => drawPunchlinePop(this, c, frame));
    if (cinemaConfig.comicSfxText) run('comicWord', () => drawComicOnomatopoeia(this, c, frame));
    if (cinemaConfig.splitMode || cinemaConfig.thoughtFlashback) run('splitThought', () => drawSplitThoughtFlashback(this, c, frame));
    // Priority-ordered upper-zone overlays via Overlay Slot Manager (Fix B1):
    // 95 midQuestion / 90 ctaPill / 85 broll & phoneCall / 75 quiz / 70 counter / 60 checklist / 55 keywordPop
    if (cinemaConfig.engagementCta) run('ctaPill', () => drawEngagementCta(this, c, frame));
    if (cinemaConfig.brollCutaway) run('broll', () => drawBrollCutaway(this, c, frame));
    if (cinemaConfig.phoneCallFrame) run('phoneCall', () => drawPhoneCallFrame(this, c, frame));
    if (cinemaConfig.quizCountdown) run('quiz', () => drawQuizCountdown(this, c, frame));
    if (cinemaConfig.numberCounter) run('counter', () => drawNumberCounter(this, c, frame));
    if (cinemaConfig.introCards || cinemaConfig.recapBanner || cinemaConfig.midQuestion || cinemaConfig.dateCard || (cinemaConfig.checklistText || '').trim()) {
      run('storyUi', () => drawStoryOverlays(this, c, frame));
    }
    if (cinemaConfig.mascotPet && cinemaConfig.mascotPet !== 'none') run('mascot', () => drawMascotPet(c, frame, cinemaConfig.mascotPet));
    if (cinemaConfig.objectWipe && cinemaConfig.objectWipe !== 'off') run('wipe', () => drawObjectWipe(c, W, H, u, sg, max(0, t - sg.t0)));
    if (cinemaConfig.anamorphicScope) run('anamorphic', () => drawAnamorphicScope(c, frame, eco));
    if (cinemaConfig.keywordPop) run('keywordPop', () => drawViralKeywordPop(this, c, frame));
    if (cinemaConfig.hookFlashFrame) run('hookFlash', () => drawHookFlashFrame(c, frame));
    if (cinemaConfig.storyProgressBar) run('progBar', () => drawStoryProgressBar(c, W, H, u, tl, t));
    if (cinemaConfig.watchMomentum) run('momentum', () => drawWatchMomentum(this, c, frame, eco));
    if (cinemaConfig.safeZoneGuide) run('safeZone', () => drawSafeZoneGuide(c, W, H, u, this.canvas));
    return sg;
  };
}
