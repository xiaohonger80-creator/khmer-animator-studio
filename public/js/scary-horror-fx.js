// Live Scary & Horror Atmosphere FX Engine (Zero shadowBlur, Eco-aware, 60fps safe!).
// Automatically activates on haunted/scary scenes or whenever ghost/Ap/mummy/zombie/vampire/demon characters appear.
import { Stage } from './stage.js';
import { isEcoActive } from './perf-tabs.js';
import { SCARY_LOOK_KEYS, SCARY_PLACE_DICT } from './scary-horror-pack.js';

const { sin, cos, max, min, PI } = Math;
const TAU = PI * 2;
const SCARY_PLACES = new Set(['haunted', 'cave', ...Object.keys(SCARY_PLACE_DICT)]);
const SCARY_LOOK_RE = new RegExp(
  `^(?:ghost|ap|preta|prey|bananaghost|kanto_kh|sorcerer|taihong|banyanghost|mummy|zombie|vampire|skeleton|franken|wellghost|clown_scary|ugly_witch|plague_doc|wc_d_)|^(?:${SCARY_LOOK_KEYS.join('|')})$`,
  'i'
);

function detectScaryIntensity(stage, sg, t) {
  const sc = sg?.scene;
  if (!sc) return { level: 0, isScareBeat: false, place: '' };
  const place = String(sc.place || '');
  const cast = stage?.story?.cast || {};
  const hasScaryActor = Object.values(cast).some(a => SCARY_LOOK_RE.test(String(a?.look || '')));
  const isScaryPlace = SCARY_PLACES.has(place);
  const tense = sc.mood === 'tense' || sc.time === 'night';
  if (!isScaryPlace && !hasScaryActor && !(sc.mood === 'tense' && (sc.time === 'night' || sc.weather === 'fog' || sc.weather === 'storm'))) {
    return { level: 0, isScareBeat: false, place };
  }
  const beat = sg?.beats?.find(b => t >= (b.t0 ?? 0) && t < (b.t1 ?? Infinity));
  const txt = `${beat?.km || ''} ${beat?.en || ''}`;
  const isScareBeat = /ភ្ញាក់|ស្រែក|អាប|ខ្មោច|រន្ធត់|ម៉ាំមី|ហ្សុំប៊ី|បិសាច|scared|shock|scream|ghost|mummy|zombie|vampire/i.test(txt)
    || beat?.emo === 'scared' || beat?.emo === 'surprised';
  let level = 0;
  if (isScaryPlace) level += 0.55;
  if (hasScaryActor) level += 0.35;
  if (tense) level += 0.2;
  return { level: min(1, level), isScareBeat, place };
}

function drawGroundMist(c, W, H, t, alpha) {
  for (let i = 0; i < 4; i++) {
    const ox = sin(t * (0.28 + i * 0.08) + i * 1.9) * W * 0.08;
    const cx = W * (0.14 + i * 0.25) + ox;
    const cy = H * (0.87 + (i % 2) * 0.05);
    const rx = W * 0.34, ry = H * 0.12;
    const g = c.createRadialGradient(cx, cy, ry * 0.2, cx, cy, rx);
    g.addColorStop(0, `rgba(165,205,220,${alpha})`);
    g.addColorStop(1, 'rgba(165,205,220,0)');
    c.fillStyle = g;
    c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  }
}

function drawPeekingEyes(c, W, H, t) {
  // Subtle eerie eyes blinking far out in the left/right edges so stage actors remain 100% clear
  const spots = [[W * 0.06, H * 0.62, 0], [W * 0.94, H * 0.56, 2.7]];
  for (const [x, y, phase] of spots) {
    const cycle = (t * 0.55 + phase) % 4.2;
    if (cycle > 2.4) continue;
    const blink = cycle > 1.1 && cycle < 1.28;
    if (blink) continue;
    const a = min(1, cycle * 2, (2.4 - cycle) * 2) * 0.72;
    c.save(); c.globalAlpha = a; c.fillStyle = '#fde047';
    for (const dx of [-6, 6]) { c.beginPath(); c.ellipse(x + dx, y, 2.8, 2.1, 0, 0, TAU); c.fill(); }
    c.restore();
  }
}

function drawHorrorWisps(c, W, H, t, count, col) {
  for (let i = 0; i < count; i++) {
    const x = W * ((0.12 + i * 0.19 + sin(t * 0.4 + i * 2) * 0.05) % 0.96);
    const y = H * (0.76 - ((t * 0.08 + i * 0.23) % 0.58));
    const r = 10 + (i % 3) * 5;
    const g = c.createRadialGradient(x, y, 0, x, y, r * 2);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath(); c.arc(x, y, 1.9, 0, TAU); c.fill();
  }
}

let installed = false;
export function installScaryHorrorFx() {
  if (installed) return;
  installed = true;
  const prevAfter = Stage.prototype._afterWorld;
  Stage.prototype._afterWorld = function scaryAfterWorldHook(c, info) {
    if (prevAfter) prevAfter.call(this, c, info);
    try {
      const sg = info?.sg, t = info?.t ?? 0;
      const { level, isScareBeat, place } = detectScaryIntensity(this, sg, t);
      if (level <= 0) return;

      const W = this.W || c.canvas.width, H = this.H || c.canvas.height;
      const eco = isEcoActive();

      c.save();
      // 1. Subtle creeping fog at bottom
      drawGroundMist(c, W, H, t, 0.11 + level * 0.09);

      // 2. Drifting ghostly wisps / crypt ash / emerald embers
      const wispCol = place === 'crypt'
        ? 'rgba(255,196,105,0.42)'
        : place === 'bananatree' || place === 'banyan'
          ? 'rgba(110,255,165,0.44)'
          : 'rgba(140,210,255,0.38)';
      drawHorrorWisps(c, W, H, t, eco ? 3 : 6, wispCol);

      // 3. Distant blinking shadow eyes (skipped in Eco to keep render ultra-light)
      if (!eco && level >= 0.5) drawPeekingEyes(c, W, H, t);

      // 4. Flickering eerie dark vignette framing the shot
      const pulse = 0.24 + level * 0.18 + sin(t * 7.2) * 0.03;
      const vig = c.createRadialGradient(W * 0.5, H * 0.48, min(W, H) * 0.28, W * 0.5, H * 0.5, max(W, H) * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, isScareBeat ? `rgba(10,16,38,${min(0.62, pulse + 0.12)})` : `rgba(8,6,18,${pulse})`);
      c.fillStyle = vig;
      c.fillRect(0, 0, W, H);

      // 5. Brief cold lightning flash pulse on dramatic shock/scare beats
      if (!eco && isScareBeat && (t % 3.8) < 0.14) {
        c.fillStyle = 'rgba(205,230,255,0.16)';
        c.fillRect(0, 0, W, H);
      }
      c.restore();
    } catch { /* never interrupt stage render */ }
  };
}
