// Fast Pre-Baked Cinema Film Grain, Interactive Poll End Card & Progress Theme Overlay (#41, #43, #64, #68, #70).
// Pure additive hooks with ZERO shadowBlur and ZERO per-frame pixel noise allocations!
import { Stage } from './stage.js';
import { isEcoActive } from './perf-tabs.js';
import { PROGRESS_BAR_THEMES } from './roadmap-power-tools.js';

const { min, max, floor, sin, PI } = Math;
const LS_KEY = 'kas-roadmap-fx-v1';

export const roadmapFxConfig = {
  filmGrain: false,
  pollEndCard: false,
  pollA: 'A. គាំទ្រ',
  pollB: 'B. មិនយល់ស្រប',
  captionPreset: 'classic-gold',
  progressTheme: 'gold-fire',
  safeMarginPct: 14,
};

export function loadRoadmapFxConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (saved && typeof saved === 'object') Object.assign(roadmapFxConfig, saved);
  } catch { /* ignore */ }
  return roadmapFxConfig;
}

export function saveRoadmapFxConfig() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(roadmapFxConfig)); } catch { /* ignore */ }
}

// Pre-bake one 128x128 film grain tile ONCE (zero runtime noise loop!)
let _grainPattern = null;
let _grainCanvas = null;
function getGrainTile(c) {
  if (typeof document === 'undefined') return null;
  if (!_grainCanvas) {
    _grainCanvas = document.createElement('canvas');
    _grainCanvas.width = 128;
    _grainCanvas.height = 128;
    const gx = _grainCanvas.getContext('2d');
    const img = gx.createImageData(128, 128);
    let seed = 1337;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rnd() > 0.5 ? 255 : 0;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = floor(rnd() * 14);
    }
    gx.putImageData(img, 0, 0);
  }
  if (!_grainPattern && typeof c.createPattern === 'function') {
    _grainPattern = c.createPattern(_grainCanvas, 'repeat');
  }
  return _grainPattern;
}

function drawFilmGrain(c, W, H, t) {
  const pat = getGrainTile(c);
  if (!pat) return;
  const ox = floor((sin(t * 24) * 32) % 128);
  const oy = floor((sin(t * 17 + 1.3) * 32) % 128);
  c.save();
  c.translate(ox, oy);
  c.fillStyle = pat;
  c.fillRect(-ox, -oy, W + 128, H + 128);
  c.restore();
}

function drawPollEndCard(stage, c, tl, t) {
  if (!tl?.dur || t < max(0, tl.dur - 4.2)) return;
  const { W, H } = stage;
  const u = min(W, H) / 720;
  const age = t - max(0, tl.dur - 4.2);
  const alpha = min(1, age / 0.35);
  const w = min(W * 0.78, 420 * u);
  const h = 88 * u;
  const x = (W - w) / 2;
  const y = H * 0.62;

  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = 'rgba(15, 23, 42, 0.88)';
  c.strokeStyle = '#facc15';
  c.lineWidth = 2.6 * u;
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, 16 * u);
  else c.rect(x, y, w, h);
  c.fill();
  c.stroke();

  c.font = stage.font(16 * u, 700);
  c.fillStyle = '#fde047';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('🗳️ បោះឆ្នោត Comment ខាងក្រោម!', W / 2, y + 24 * u);

  const bw = (w - 36 * u) / 2;
  const drawOpt = (ox, label, col) => {
    c.fillStyle = col;
    c.beginPath();
    if (typeof c.roundRect === 'function') c.roundRect(ox, y + 44 * u, bw, 32 * u, 10 * u);
    else c.rect(ox, y + 44 * u, bw, 32 * u);
    c.fill();
    c.fillStyle = '#fff';
    c.font = stage.font(14 * u, 700);
    c.fillText(label.slice(0, 18), ox + bw / 2, y + 60 * u);
  };
  drawOpt(x + 12 * u, roadmapFxConfig.pollA || 'A. គាំទ្រ', '#16a34a');
  drawOpt(x + 24 * u + bw, roadmapFxConfig.pollB || 'B. មិនយល់ស្រប', '#2563eb');
  c.restore();
}

function drawThemedProgressOverlay(c, W, H, tl, t) {
  const th = PROGRESS_BAR_THEMES[roadmapFxConfig.progressTheme];
  if (!th || roadmapFxConfig.progressTheme === 'gold-fire' || !tl?.dur) return;
  const frac = max(0, min(1, t / tl.dur));
  const h = max(3, min(W, H) / 720 * 5);
  const g = c.createLinearGradient(0, 0, W, 0);
  th.stops.forEach((col, i) => g.addColorStop(i / max(1, th.stops.length - 1), col));
  c.save();
  c.fillStyle = g;
  c.fillRect(0, 0, W * frac, h);
  c.restore();
}

let installed = false;
export function installRoadmapFxOverlay() {
  if (installed) return;
  installed = true;
  loadRoadmapFxConfig();

  const prevDraw = Stage.prototype.draw;
  Stage.prototype.draw = function drawWithRoadmapFx(tl, t, opts = {}) {
    const sg = prevDraw.call(this, tl, t, opts);
    if (opts.plain || !this.c || !tl) return sg;
    const eco = (() => { try { return isEcoActive(); } catch { return false; } })();
    const { W, H } = this;
    this.c.setTransform(this.px || 1, 0, 0, this.px || 1, 0, 0);
    try {
      if (roadmapFxConfig.filmGrain && !eco) drawFilmGrain(this.c, W, H, t);
      if (roadmapFxConfig.progressTheme !== 'gold-fire') drawThemedProgressOverlay(this.c, W, H, tl, t);
      if (roadmapFxConfig.pollEndCard && sg) drawPollEndCard(this, this.c, tl, t);
    } catch (e) { console.warn('[roadmap-fx]', e?.message || e); }
    return sg;
  };
}
