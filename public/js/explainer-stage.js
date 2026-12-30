// Purely additive Stage Overlay Engine for the 2 installed Khmer Explainer Skills:
//   1. `midnight`    (khmer-midnight-explainer-video): cool-blue vs warm-amber tint, persistent Top Hook Title,
//      dynamic point/solution badge (ទី ១/២/៣), keyword accent pill, thin yellow bottom progress bar.
//   2. `cartoon_web` (khmer-cartoon-explainer-web): deep-blue Blueprint Grid overlay on explainer scenes,
//      thick-outline floating Khmer UI cards, angled Smartphone chat/sent mockup, tilting Balance Scale,
//      top topic pill, thin yellow bottom progress bar.
// Reuses 100% of existing 2D Animation characters, expressions, places, voices, and MP4 export!
import { Stage, subtitleCards } from './stage.js';
import { getSubtitleStylePrefs } from './subtitle-styles-ui.js';

const { sin, cos, max, min, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const easeOutBack = k => {
  k = clamp(k, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};

function roundRectPath(c, x, y, w, h, r) {
  const rad = min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

function detectMidnightAccent(text = '') {
  const s = String(text || '');
  if (/ទី\s*[១២៣123]/.test(s)) {
    const m = /ទី\s*[១២៣123]/.exec(s);
    return { badge: m[0], color: '#38bdf8', bg: 'rgba(14, 116, 144, .88)' };
  }
  if (/ដំណោះស្រាយ|វិធី|កែលម្អ|ស្រួល|ស្ងប់|ល្អ|អរគុណ|follow/i.test(s)) {
    return { badge: /follow/i.test(s) ? 'Follow ➕' : 'ដំណោះស្រាយ ✓', color: '#4ade80', bg: 'rgba(21, 128, 61, .88)' };
  }
  if (/បញ្ហា|ភ័យ|ខឹង|ហត់|ស្ត្រេស|cortisol|ពន្លឺខៀវ|ងងឹត|ឈឺ|យប់|កំហុស/i.test(s)) {
    return { badge: 'មូលហេតុ !', color: '#fb7185', bg: 'rgba(159, 18, 57, .88)' };
  }
  return { badge: 'Hook', color: '#facc15', bg: 'rgba(133, 77, 14, .86)' };
}

function drawTopHookBanner(stage, c, W, H, u, title, mode) {
  if (!title) return;
  const tall = H > W * 1.2;
  const px = (tall ? 26 : 22) * u;
  c.save();
  c.font = stage.font(px, 700);
  const maxW = W * (tall ? 0.88 : 0.72);
  let text = String(title).trim();
  const tw = min(maxW, c.measureText(text).width + 38 * u);
  const h = px * 1.95;
  const x = (W - tw) / 2;
  const y = tall ? H * 0.035 : H * 0.03;

  // Subtle shadow + bold thick-outlined pill
  c.fillStyle = mode === 'cartoon_web' ? 'rgba(13, 59, 102, .92)' : 'rgba(14, 18, 30, .86)';
  roundRectPath(c, x, y + 3 * u, tw, h, h / 2);
  c.fill();
  c.strokeStyle = mode === 'cartoon_web' ? '#facc15' : '#f3c94b';
  c.lineWidth = max(2, 3.2 * u);
  roundRectPath(c, x, y, tw, h, h / 2);
  c.fill();
  c.stroke();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  stage.fit(text, tw - 28 * u);
  stage.outline(text, W / 2, y + h * 0.54, px, '#fff8c5', '#17101c');
  c.restore();
}

function drawProgressBar(c, W, H, u, t, dur) {
  const k = clamp(t / max(0.1, dur), 0, 1);
  const bh = max(4, 6 * u);
  c.save();
  c.fillStyle = 'rgba(0,0,0,.45)';
  c.fillRect(0, H - bh, W, bh);
  c.fillStyle = '#facc15';
  c.fillRect(0, H - bh, W * k, bh);
  c.restore();
}

function drawMidnightOverlay(stage, c, sg, t, tl, opts) {
  const { W, H } = stage;
  const u = min(W, H) / 720;
  const exp = tl.story.explainer;
  const scene = sg.scene;
  const beat = sg.beats?.find(b => t < b.t1) || sg.beats?.at(-1);

  if (scene) {
    // Warm-vs-Cool atmospheric grading (problem/night = cool slate blue + cyan glow; solution = warm amber)
    const isProblem = scene.time === 'night' || scene.mood === 'tense' || scene.mood === 'sad';
    c.save();
    if (isProblem) {
      const vg = c.createRadialGradient(W * 0.5, H * 0.45, min(W, H) * 0.16, W * 0.5, H * 0.5, max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(34, 211, 238, .08)');
      vg.addColorStop(1, 'rgba(8, 22, 48, .50)');
      c.fillStyle = vg;
      c.fillRect(0, 0, W, H);
    } else {
      const wg = c.createRadialGradient(W * 0.5, H * 0.35, min(W, H) * 0.1, W * 0.5, H * 0.5, max(W, H) * 0.75);
      wg.addColorStop(0, 'rgba(255, 200, 92, .14)');
      wg.addColorStop(1, 'rgba(120, 62, 16, .16)');
      c.fillStyle = wg;
      c.fillRect(0, 0, W, H);
    }
    c.restore();

    // Dynamic Midnight act/point badge (ទី ១, ទី ២, ទី ៣, មូលហេតុ, ដំណោះស្រាយ)
    if (beat?.km && !opts.plain) {
      const acc = detectMidnightAccent(beat.km);
      const pop = easeOutBack((t - beat.t0) / 0.28);
      const px = (H > W * 1.2 ? 22 : 19) * u;
      c.save();
      c.font = stage.font(px, 700);
      const bw = c.measureText(acc.badge).width + 30 * u;
      const bh = px * 1.85;
      const bx = W * 0.05;
      const by = H > W * 1.2 ? H * 0.105 : H * 0.115;
      c.translate(bx + bw / 2, by + bh / 2);
      c.scale(pop, pop);
      c.fillStyle = acc.bg;
      c.strokeStyle = acc.color;
      c.lineWidth = max(2, 3 * u);
      roundRectPath(c, -bw / 2, -bh / 2, bw, bh, 12 * u);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(acc.badge, 0, 1 * u);
      c.restore();
    }
  }

  drawTopHookBanner(stage, c, W, H, u, exp.hookTitle || tl.story.title?.km, 'midnight');
  drawProgressBar(c, W, H, u, t, tl.dur);
}

function drawBlueprintGrid(c, W, H, u, t) {
  c.save();
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, 'rgba(13, 59, 102, .42)');
  bg.addColorStop(1, 'rgba(19, 42, 76, .62)');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  c.strokeStyle = 'rgba(125, 211, 252, .22)';
  c.lineWidth = max(1, 1.5 * u);
  const step = 48 * u;
  const shift = (t * 8 * u) % step;
  for (let x = shift; x < W; x += step) {
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
  }
  for (let y = 0; y < H; y += step) {
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
  }
  c.restore();
}

function drawFloatingCard(stage, c, card, x, y, w, h, u, age) {
  if (!card) return;
  const pop = easeOutBack(age / 0.34);
  const bob = sin(age * 2.6) * 4 * u;
  const pal = {
    green: { bg: '#dcfce7', border: '#15803d', text: '#14532d' },
    red: { bg: '#fee2e2', border: '#b91c1c', text: '#7f1d1d' },
    yellow: { bg: '#fef9c3', border: '#a16207', text: '#713f12' },
    cyan: { bg: '#e0f2fe', border: '#0369a1', text: '#0c4a6e' },
  }[card.color] || { bg: '#fef9c3', border: '#1b1b1e', text: '#1b1b1e' };

  c.save();
  c.translate(x + w / 2, y + h / 2 + bob);
  c.scale(pop, pop);
  // Drop shadow
  c.fillStyle = 'rgba(0,0,0,.35)';
  roundRectPath(c, -w / 2 + 5 * u, -h / 2 + 6 * u, w, h, 16 * u);
  c.fill();
  // Thick-outline card
  c.fillStyle = pal.bg;
  c.strokeStyle = '#1b1b1e';
  c.lineWidth = max(3, 5 * u);
  roundRectPath(c, -w / 2, -h / 2, w, h, 16 * u);
  c.fill();
  c.stroke();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = pal.border;
  c.font = stage.font(24 * u, 700);
  stage.fit(card.label, w - 20 * u);
  c.fillText(card.label, 0, -11 * u);

  if (card.sub) {
    c.fillStyle = pal.text;
    c.font = stage.font(15 * u, 600);
    stage.fit(card.sub, w - 20 * u);
    c.fillText(card.sub, 0, 16 * u);
  }
  c.restore();
}

function drawPhoneMockup(stage, c, phone, x, y, w, h, u, age) {
  if (!phone) return;
  const pop = easeOutBack(age / 0.38);
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.rotate(0.06);
  c.scale(pop, pop);

  // Outer bezel
  c.fillStyle = 'rgba(0,0,0,.35)';
  roundRectPath(c, -w / 2 + 6 * u, -h / 2 + 7 * u, w, h, 22 * u);
  c.fill();
  c.fillStyle = '#1e293b';
  c.strokeStyle = '#0f172a';
  c.lineWidth = max(3, 5 * u);
  roundRectPath(c, -w / 2, -h / 2, w, h, 22 * u);
  c.fill();
  c.stroke();

  // Inner screen
  const pad = 8 * u;
  c.fillStyle = '#f8fafc';
  roundRectPath(c, -w / 2 + pad, -h / 2 + pad * 2, w - pad * 2, h - pad * 3.5, 14 * u);
  c.fill();

  c.fillStyle = '#0f172a';
  c.font = stage.font(13 * u, 700);
  c.textAlign = 'center';
  stage.fit(phone.title || 'Chat', w - 28 * u);
  c.fillText(phone.title || 'Chat', 0, -h / 2 + pad * 4.4);

  let by = -h / 2 + pad * 7.2;
  for (const [i, line] of (phone.lines || []).slice(0, 2).entries()) {
    const bw = w - 28 * u;
    const bh = 36 * u;
    c.fillStyle = i % 2 ? '#dcfce7' : '#e2e8f0';
    roundRectPath(c, -bw / 2, by, bw, bh, 10 * u);
    c.fill();
    c.fillStyle = '#1e293b';
    c.font = stage.font(12 * u, 600);
    stage.fit(line, bw - 12 * u);
    c.fillText(line, 0, by + bh * 0.6);
    by += bh + 8 * u;
  }

  // Stamp badge (SENT ✓ or X)
  const isNo = phone.stamp === 'NO_X';
  c.fillStyle = isNo ? '#dc2626' : '#16a34a';
  roundRectPath(c, -w * 0.36, h * 0.14, w * 0.72, 30 * u, 10 * u);
  c.fill();
  c.fillStyle = '#fff';
  c.font = stage.font(13 * u, 700);
  c.fillText(isNo ? '✕ កុំចុច!' : '✓ SENT', 0, h * 0.14 + 20 * u);
  c.restore();
}

function drawBalanceScale(stage, c, scale, cx, cy, u, t) {
  if (!scale) return;
  const tilt = clamp((scale.rightWeight - scale.leftWeight) * 0.42, -0.35, 0.35) + sin(t * 2.1) * 0.03;
  const beamW = 190 * u;
  c.save();
  c.translate(cx, cy);
  // Stand
  c.fillStyle = '#facc15';
  c.strokeStyle = '#1b1b1e';
  c.lineWidth = max(2.5, 4 * u);
  roundRectPath(c, -8 * u, -10 * u, 16 * u, 74 * u, 6 * u);
  c.fill(); c.stroke();
  roundRectPath(c, -46 * u, 58 * u, 92 * u, 14 * u, 7 * u);
  c.fill(); c.stroke();

  // Tilting beam
  c.rotate(tilt);
  roundRectPath(c, -beamW / 2, -6 * u, beamW, 12 * u, 6 * u);
  c.fill(); c.stroke();

  for (const [side, label, color] of [[-1, scale.left, '#fca5a5'], [1, scale.right, '#86efac']]) {
    const px = side * (beamW * 0.44);
    c.save();
    c.translate(px, 6 * u);
    c.rotate(-tilt);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 26 * u); c.stroke();
    c.fillStyle = color;
    roundRectPath(c, -52 * u, 24 * u, 104 * u, 30 * u, 9 * u);
    c.fill(); c.stroke();
    c.fillStyle = '#1b1b1e';
    c.font = stage.font(13 * u, 700);
    c.textAlign = 'center';
    stage.fit(label, 92 * u);
    c.fillText(label, 0, 44 * u);
    c.restore();
  }
  c.restore();
}

function drawCartoonWebOverlay(stage, c, sg, t, tl, opts) {
  const { W, H } = stage;
  const u = min(W, H) / 720;
  const tall = H > W * 1.2;
  const exp = tl.story.explainer;
  const scene = sg.scene;

  if (scene && !opts.plain) {
    // Blueprint grid on middle / comparison scenes
    if (exp.showBlueprint && (sg.index === 1 || scene.mood === 'tense')) {
      drawBlueprintGrid(c, W, H, u, t);
    }

    const beat = sg.beats?.find(b => t < b.t1) || sg.beats?.at(-1);
    const bi = max(0, sg.beats ? sg.beats.indexOf(beat) : 0);
    const age = beat ? max(0, t - beat.t0) : 0;
    const cards = Array.isArray(exp.cards) ? exp.cards : [];
    const card = cards[(sg.index + bi) % max(1, cards.length)];

    if (card) {
      const cw = (tall ? 245 : 220) * u;
      const ch = 76 * u;
      drawFloatingCard(stage, c, card, tall ? 28 * u : 34 * u, tall ? H * 0.14 : H * 0.17, cw, ch, u, age);
    }

    if (sg.index === 0 && exp.phone) {
      const pw = (tall ? 185 : 165) * u;
      const ph = (tall ? 225 : 205) * u;
      drawPhoneMockup(stage, c, exp.phone, W - pw - 34 * u, tall ? H * 0.16 : H * 0.19, pw, ph, u, age);
    }

    if (sg.index === 1 && exp.scale) {
      drawBalanceScale(stage, c, exp.scale, tall ? W * 0.5 : W * 0.78, tall ? H * 0.25 : H * 0.29, u * (tall ? 0.95 : 0.85), t);
    }

    // Subtle exclamation burst on tense beats
    if (beat?.acts?.some(a => a.emo === 'surprised' || a.action === 'shock') && age < 1.8) {
      c.save();
      c.globalAlpha = 1 - age / 1.8;
      c.font = stage.font(44 * u, 700);
      c.textAlign = 'center';
      stage.outline('!!!', W * 0.5, H * (tall ? 0.34 : 0.28) - age * 14 * u, 44 * u, '#facc15', '#b91c1c');
      c.restore();
    }
  }

  drawTopHookBanner(stage, c, W, H, u, exp.hookTitle || tl.story.title?.km, 'cartoon_web');
  drawProgressBar(c, W, H, u, t, tl.dur);
}

const LS_EXP_MAP = 'kas-explainer-overlays-v1';
const overlayKeys = storyOrId => {
  if (!storyOrId) return [];
  if (typeof storyOrId === 'string') return [storyOrId];
  const out = [];
  if (storyOrId.id) out.push(String(storyOrId.id));
  const t = String(storyOrId.title?.km || storyOrId.title_km || '').trim();
  if (t) out.push(`title:${t}`);
  return out;
};
export function saveExplainerOverlay(storyOrId, meta) {
  const keys = overlayKeys(storyOrId);
  if (!keys.length || typeof localStorage === 'undefined') return;
  try {
    const map = JSON.parse(localStorage.getItem(LS_EXP_MAP) || '{}');
    for (const k of keys) {
      if (meta) map[k] = meta;
      else delete map[k];
    }
    const all = Object.keys(map);
    if (all.length > 80) for (const k of all.slice(0, all.length - 80)) delete map[k];
    localStorage.setItem(LS_EXP_MAP, JSON.stringify(map));
  } catch { /* ignore */ }
}
export function loadExplainerOverlay(storyOrId) {
  const keys = overlayKeys(storyOrId);
  if (!keys.length || typeof localStorage === 'undefined') return null;
  try {
    const map = JSON.parse(localStorage.getItem(LS_EXP_MAP) || '{}');
    for (const k of keys) if (map[k]) return map[k];
    return null;
  } catch {
    return null;
  }
}

const segKm = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('km', { granularity: 'word' }) : null;
const tokenizeKm = s => segKm ? [...segKm.segment(s)].map(x => x.segment) : String(s || '').split(/(\s+)/);

function keywordColorFor(tok, mode) {
  const s = String(tok || '').trim();
  if (!s) return null;
  // Numbered points (ទី ១ / ទី ២ / ទី ៣ / numbers) -> Cyan
  if (/^(?:ទី\s*[១២៣123]|[១២៣123])$/.test(s)) return '#38bdf8';
  // Pain / warning / stress / risk -> Red
  if (/^(?:បញ្ហា|ភ័យ|ខ្លាច|ខឹង|ហត់|ស្ត្រេស|តានតឹង|cortisol|ពន្លឺខៀវ|ងងឹត|ឈឺ|កំហុស|បន្ទាន់|ប្រយ័ត្ន|ខាត|ខ្ចី|ហានិភ័យ|យឺត|ដាច់)$/i.test(s)) return '#fb7185';
  // Solutions / positive habits / relief -> Green
  if (/^(?:ដំណោះស្រាយ|វិធី|ស្ងប់|ស្រួល|ល្អ|សន្សំ|ជោគជ័យ|រឹងមាំ|follow|melatonin|សុខភាព|ឆ្លាត|ចំណេញ|សម្រាក|ស្អាត|សប្បាយ)$/i.test(s)) return '#4ade80';
  // Hook / time / money highlights -> Yellow
  if (/^(?:ព្រឹក|យប់|ថ្ងៃ|ល្ងាច|ម៉ោង|នាទី|វិនាទី|ហេតុអ្វី|តើ|អាថ៌កំបាំង|គន្លឹះ|flash|wifi|wi-fi)$/i.test(s) || /[$%]|^\d/.test(s)) return '#facc15';
  return mode === 'cartoon_web' ? '#ffffff' : '#f8fafc';
}

function drawColoredSubtitleLine(stage, c, line, centerX, y, px, mode) {
  const tokens = tokenizeKm(line);
  // Also catch multi-word phrases like "ទី ១", "ទី ២", "ទី ៣"
  const merged = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === 'ទី' && /^\s*$/.test(tokens[i + 1] || '') && /^[១២៣123]$/.test(tokens[i + 2] || '')) {
      merged.push(tokens[i] + tokens[i + 1] + tokens[i + 2]);
      i += 2;
    } else if (tokens[i] === 'ទី' && /^[១២៣123]$/.test(tokens[i + 1] || '')) {
      merged.push(tokens[i] + tokens[i + 1]);
      i += 1;
    } else {
      merged.push(tokens[i]);
    }
  }
  const widths = merged.map(t => c.measureText(t).width);
  const totalW = widths.reduce((a, b) => a + b, 0);
  let x = centerX - totalW / 2;
  c.textAlign = 'left';
  for (let i = 0; i < merged.length; i++) {
    const tok = merged[i];
    const col = keywordColorFor(tok, mode) || '#ffffff';
    stage.outline(tok, x, y, px, col, '#17101c');
    x += widths[i];
  }
}

let installed = false;
export function installExplainerStage() {
  if (installed) return;
  installed = true;
  const origDraw = Stage.prototype.draw;
  const origSubs = Stage.prototype.subtitles;
  let activeExplainerMode = null;

  // Color-highlight key Khmer terms directly INSIDE subtitles when an Explainer style is active!
  Stage.prototype.subtitles = function subsWithExplainerColors(b, t, mode, S) {
    if (!activeExplainerMode || mode === 'off') return origSubs.call(this, b, t, mode, S);
    const c = this.c, { W, H } = this, u = S.u, tall = H > W * 1.2;
    const main = mode === 'en' ? 'en' : 'km';
    const px = (tall ? 38 : 34) * u;
    const width = W * (tall ? 0.88 : 0.8);
    const key = `${b.id}|${mode}|${(b.v0 || 0).toFixed(2)}|${(b.v1 || 0).toFixed(2)}|${b.clip ? 1 : 0}`;
    let cards = this.subs.get(key);
    if (!cards) {
      cards = {
        a: subtitleCards(c, b, main, width, this.font(px)),
        b: mode === 'both' ? subtitleCards(c, b, 'en', width, this.font(px * 0.62, 600)) : [],
      };
      this.subs.set(key, cards);
    }
    const pick = l => l.find(k => t < k.t1) || l.at(-1);
    const A = pick(cards.a), B = cards.b.length ? pick(cards.b) : null;
    if (!A) return;
    const lh = main === 'km' ? px * 1.62 : px * 1.3, lh2 = px * 0.84;
    const subPrefs = getSubtitleStylePrefs();
    const marginShift = ((Number(subPrefs?.safeMarginPct) || 0) / 100) * H;
    let y = H * (tall ? 0.80 : 0.86) - marginShift - (B ? B.lines.length * lh2 + 4 * u : 0) - (A.lines.length - 1) * lh;
    c.save();
    c.textBaseline = 'alphabetic';
    c.globalAlpha = ease((t - A.t0) / 0.10);
    c.font = this.font(px);
    // Honor TikTok Box / Comic Bubble subtitle presets while preserving Khmer keyword colors!
    if (subPrefs?.preset === 'tiktok' || subPrefs?.preset === 'comic') {
      const padX = 18 * u, padY = 8 * u;
      const maxW = max(40, ...A.lines.map(l => c.measureText(l).width)) + padX * 2;
      const topY = y - px * 0.95 - padY;
      const boxH = A.lines.length * lh + (B ? B.lines.length * lh2 + 6 * u : 0) + padY * 1.6 - (lh - px * 1.15);
      roundRectPath(c, (W - maxW) / 2, topY, maxW, max(px * 1.5, boxH), subPrefs.preset === 'comic' ? 18 * u : 12 * u);
      c.fillStyle = subPrefs.preset === 'comic' ? 'rgba(23,16,28,0.88)' : 'rgba(15,12,24,0.80)';
      c.fill();
      c.lineWidth = (subPrefs.preset === 'comic' ? 3.5 : 2.2) * u;
      c.strokeStyle = subPrefs.preset === 'comic' ? '#facc15' : 'rgba(255,255,255,0.28)';
      c.stroke();
    }
    for (const l of A.lines) {
      drawColoredSubtitleLine(this, c, l, W / 2, y, px, activeExplainerMode);
      y += lh;
    }
    if (B) {
      c.textAlign = 'center';
      c.font = this.font(px * 0.62, 600);
      y += 4 * u - lh + lh2 + px * 0.2;
      for (const l of B.lines) { this.outline(l, W / 2, y, px * 0.62); y += lh2; }
    }
    c.restore();
  };

  Stage.prototype.draw = function drawWithExplainer(tl, t, opts = {}) {
    const exp = tl?.story?.explainer || loadExplainerOverlay(tl?.story);
    const prevMode = activeExplainerMode;
    activeExplainerMode = (!opts.plain && exp?.mode) ? exp.mode : null;
    let sg;
    try {
      sg = origDraw.call(this, tl, t, opts);
    } finally {
      activeExplainerMode = prevMode;
    }
    if (!exp || opts.plain) return sg;
    drawExplainerOverlayOnly(this, tl, t, sg, opts);
    return sg;
  };
}

export function drawExplainerOverlayOnly(stage, tl, t, sg, opts = {}) {
  const exp = tl?.story?.explainer || loadExplainerOverlay(tl?.story);
  if (!exp || opts.plain || !sg) return false;
  try {
    const c = stage.c;
    c.setTransform(stage.px, 0, 0, stage.px, 0, 0);
    const fakeTl = tl.story?.explainer ? tl : { ...tl, story: { ...tl.story, explainer: exp } };
    if (exp.mode === 'midnight') { drawMidnightOverlay(stage, c, sg, t, fakeTl, opts); return true; }
    if (exp.mode === 'cartoon_web') { drawCartoonWebOverlay(stage, c, sg, t, fakeTl, opts); return true; }
  } catch (e) {
    console.warn('[explainer-stage]', e.message || e);
  }
  return false;
}
