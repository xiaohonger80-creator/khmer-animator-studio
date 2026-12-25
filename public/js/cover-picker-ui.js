// 🖼️ Cover / Thumbnail Frame Picker (9:16 Reels/TikTok + 16:9 YouTube + Khmer Episode Badge)
// Purely additive modal using a dedicated offscreen Stage (never mutates main preview!).
import { Stage, FULL } from './stage.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const fmt = s => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

const BADGE_COLORS = {
  gold: { bg: '#facc15', fg: '#17101c', stroke: '#fef08a' },
  red:  { bg: '#dc2626', fg: '#ffffff', stroke: '#fecaca' },
  blue: { bg: '#2563eb', fg: '#ffffff', stroke: '#bfdbfe' },
};

function getExportHeaders() {
  let profile = 'chr_session';
  try {
    const isTab = sessionStorage.getItem('kas-export-scope-mode') === 'tab';
    const store = isTab ? sessionStorage : localStorage;
    const key = isTab ? 'kas-export-tab-id' : 'kas-export-profile-id';
    profile = store.getItem(key) || profile;
  } catch { /* ignore */ }
  return { 'X-KAS-Profile': profile };
}

export function detectEpBadge(story) {
  const epN = story?.episode?.n || 0;
  if (epN > 0) return `ភាគ ${kmNum(epN)}`;
  const t = String(story?.title?.km || '');
  const m = /(?:ភាគ|វគ្គ)\s*(?:ទី)?\s*([០-៩\d]+)/.exec(t);
  return m ? `ភាគ ${kmNum(m[1])}` : '';
}

const ATTRACTIVE_EMOTIONS = new Set(['surprised', 'shock', 'scared', 'angry', 'happy', 'excited', 'laugh', 'sad', 'cry', 'proud']);
const ATTRACTIVE_ACTIONS = /shock|surpris|scared|angry|laugh|cheer|cry|point|idea|proud|run|fight|argue|celebrat|dance|jump|wave|boat|tractor|motorbike|tuktuk|car/i;
const ATTRACTIVE_TEXT_RE = /[!！]|ស្រាប់តែ|អស្ចារ្យ|ប្រយ័ត្ន|ភ្ញាក់ផ្អើល|ជោគជ័យ|អាថ៌កំបាំង|សប្បាយ|កុំភ្លេច|ការពិត|ហេតុអ្វី|ដឹងទេ|ឈ្នះ|បាត់|ខូច|គ្រោះថ្នាក់|លុយ|wow|shock|amazing|secret|danger|suddenly|wait/i;
const BRIGHT_PLACES = new Set(['festival', 'palace', 'palace_hall', 'market', 'nightmarket', 'village', 'city', 'street', 'town', 'lake', 'river', 'school', 'classroom', 'park', 'beach', 'temple', 'farm', 'field']);

// Smart Auto-Picker: finds the most visually expressive & hooky frame in the whole timeline!
export function pickBestCoverMoment(tl) {
  const scenes = (tl?.segs || []).filter(s => s?.scene && s.t1 > s.t0);
  if (!scenes.length) return { t: Math.max(0.5, (tl?.dur || 10) * 0.25), score: 0, sg: null, beat: null };

  const dur = Math.max(1, tl.dur || scenes.at(-1).t1 || 1);
  let best = null;

  for (let si = 0; si < scenes.length; si++) {
    const sg = scenes[si];
    const sc = sg.scene;
    const minT = sg.t0 + Math.min(0.85, (sg.t1 - sg.t0) * 0.2);
    const maxT = sg.t1 - Math.min(0.55, (sg.t1 - sg.t0) * 0.15);
    const actorCount = Array.isArray(sc.actors) ? sc.actors.length : 0;
    const propCount = Array.isArray(sc.props) ? sc.props.length : 0;

    let base = 0;
    // Characters & visual density
    if (actorCount >= 2) base += 5.0;
    else if (actorCount === 1) base += 3.2;
    base += Math.min(2.5, propCount * 0.6);

    // Bright, colorful, recognizable settings
    if (sc.time === 'day' || sc.time === 'morning') base += 2.2;
    else if (sc.time === 'dawn' || sc.time === 'dusk') base += 2.8;
    else if (sc.time === 'night' && sc.place !== 'festival' && sc.place !== 'nightmarket' && sc.place !== 'city') base -= 0.8;
    if (BRIGHT_PLACES.has(sc.place)) base += 1.8;

    // Dramatic / energetic mood
    if (sg.mood === 'epic' || sg.mood === 'funny') base += 2.4;
    else if (sg.mood === 'tense') base += 2.1;
    else if (sg.mood === 'happy' || sg.mood === 'warm') base += 1.5;

    // Sweet-spot narrative window (skip very start setup & ending fade)
    const relPos = ((sg.t0 + sg.t1) * 0.5) / dur;
    if (relPos >= 0.15 && relPos <= 0.82) base += 1.5;
    if (si === scenes.length - 1 && scenes.length > 2) base -= 0.8;

    const beats = (sg.beats || []).filter(b => b && b.who !== '-');
    if (!beats.length) {
      const midT = (minT + maxT) * 0.5;
      if (!best || base > best.score) best = { t: midT, score: base, sg, beat: null };
      continue;
    }

    for (const b of beats) {
      let score = base;
      const txt = `${b.km || ''} ${b.en || ''}`.trim();
      if (ATTRACTIVE_TEXT_RE.test(txt)) score += 3.4;
      if (/\?/.test(txt)) score += 1.6;
      if (txt.length >= 16 && txt.length <= 90) score += 1.1;

      const acts = Array.isArray(b.acts) ? b.acts : [];
      let hasHotAct = false;
      for (const a of acts) {
        if (ATTRACTIVE_EMOTIONS.has(a?.emo) || ATTRACTIVE_ACTIONS.test(a?.action || '')) {
          hasHotAct = true;
          break;
        }
      }
      if (hasHotAct) score += 4.0;
      if (acts.length >= 2) score += 1.0;

      // Active speaking pose looks lively on a thumbnail (avoid blinking/transition cuts)
      const v0 = b.v0 ?? b.t0 ?? sg.t0;
      const v1 = b.v1 ?? b.t1 ?? sg.t1;
      const rawT = v0 + Math.max(0.25, Math.min(1.6, (v1 - v0) * 0.42));
      const t = Math.max(minT, Math.min(maxT, rawT));

      if (!best || score > best.score) best = { t, score, sg, beat: b };
    }
  }

  return best || { t: Math.max(0.5, dur * 0.25), score: 0, sg: scenes[0], beat: null };
}

function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function rrect(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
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

export function renderCoverCanvas(canvas, tl, { t = 0, ratio = '9:16', title = '', badge = '', badgeColor = 'gold', fullRes = false } = {}) {
  const [fw, fh] = FULL[ratio] || FULL['9:16'];
  const targetW = fullRes ? fw : Math.round(fw / 2.2);
  const stg = new Stage(canvas);
  stg.setSize(ratio, targetW);
  const w = canvas.width || targetW;
  const h = canvas.height || (fullRes ? fh : Math.round(fh / 2.2));
  stg.draw(tl, Math.max(0.01, Math.min(tl.dur - 0.05, t)), { plain: true, wide: ratio === '16:9' });

  const c = canvas.getContext('2d');
  const u = Math.min(w, h) / 720;
  const tall = h > w * 1.2;
  c.setTransform(1, 0, 0, 1, 0, 0);

  // Subtle dark lower gradient for crisp Khmer headline readability
  const g = c.createLinearGradient(0, h * (tall ? 0.56 : 0.48), 0, h);
  g.addColorStop(0, 'rgba(15,10,25,0)');
  g.addColorStop(1, 'rgba(15,10,25,0.82)');
  c.fillStyle = g;
  c.fillRect(0, h * (tall ? 0.56 : 0.48), w, h);

  // Episode Badge pill (top-left)
  if (badge && badge.trim()) {
    const pal = BADGE_COLORS[badgeColor] || BADGE_COLORS.gold;
    const bpx = (tall ? 34 : 30) * u;
    c.save();
    c.font = `700 ${bpx}px "Kantumruy Pro", "Noto Sans Khmer", sans-serif`;
    const bw = c.measureText(badge.trim()).width + 44 * u;
    const bh = bpx * 1.75;
    const bx = 36 * u, by = 36 * u;
    c.fillStyle = pal.bg;
    c.strokeStyle = '#17101c';
    c.lineWidth = 4 * u;
    rrect(c, bx, by, bw, bh, 18 * u);
    c.fill(); c.stroke();
    c.fillStyle = pal.fg;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(badge.trim(), bx + bw / 2, by + bh / 2 + 2 * u);
    c.restore();
  }

  // Bold Khmer cover title (bottom-center)
  const text = String(title || '').trim();
  if (text) {
    const px = (tall ? 68 : 66) * u;
    c.save();
    c.font = `400 ${px}px "Moul", "Kantumruy Pro", sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const maxW = w * 0.88;
    const lines = [];
    const words = text.split(/\s+/);
    let cur = '';
    for (const wd of words) {
      const next = cur ? `${cur} ${wd}` : wd;
      if (cur && c.measureText(next).width > maxW) { lines.push(cur); cur = wd; } else cur = next;
    }
    if (cur) lines.push(cur);
    const show = lines.slice(0, 2);
    const lh = px * 1.38;
    let y = h * (tall ? 0.88 : 0.88) - (show.length - 1) * lh;
    for (const ln of show) {
      const mw = c.measureText(ln).width;
      if (mw > maxW) c.font = `400 ${(px * maxW / mw).toFixed(1)}px "Moul", "Kantumruy Pro", sans-serif`;
      c.lineJoin = 'round';
      c.lineWidth = Math.max(8, px * 0.22);
      c.strokeStyle = '#17101c';
      c.strokeText(ln, w / 2, y);
      c.fillStyle = '#ffe94d';
      c.fillText(ln, w / 2, y);
      c.font = `400 ${px}px "Moul", "Kantumruy Pro", sans-serif`;
      y += lh;
    }
    c.restore();
  }
}

async function saveCoverPng(tl, opts, baseName) {
  const cv = document.createElement('canvas');
  renderCoverCanvas(cv, tl, { ...opts, fullRes: true });
  const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
  if (!blob) throw new Error('បង្កើតរូប PNG មិនបាន');
  const tag = opts.ratio.replace(':', 'x');
  const fname = `${baseName} Cover ${tag}`.replace(/[\\/:*?"<>|]+/g, ' ').trim();
  try {
    const r = await fetch(`/api/export/${encodeURIComponent(fname)}?ext=png`, {
      method: 'PUT', headers: getExportHeaders(), body: blob,
    });
    if (!r.ok) throw new Error('server');
    const j = await r.json().catch(() => ({}));
    return j.name || `${fname}.png`;
  } catch {
    downloadBlob(blob, `${fname}.png`);
    return `${fname}.png (Downloads)`;
  }
}

export function initCoverPickerUi(studioHooks) {
  if (typeof document === 'undefined' || $('coverPickerBtn')) return;
  const topActions = document.querySelector('.top-actions');
  if (!topActions) return;

  let dlg = null;
  let activeRatio = '9:16';

  const ensureDlg = () => {
    if (dlg) return dlg;
    dlg = el('dialog', { id: 'coverPickerModal', className: 'kas-modal' });
    dlg.style.maxWidth = '720px';
    dlg.innerHTML = `
      <div class="kas-slm-head">
        <h3>🖼️ Cover & Thumbnail Picker (9:16 + 16:9)</h3>
        <button type="button" id="cvpClose" class="kas-mini-btn">✕ បិទ</button>
      </div>
      <div style="display:grid;gap:10px;padding:12px 16px 16px;">
        <div style="display:flex;justify-content:center;background:#110c19;border-radius:10px;padding:10px;">
          <canvas id="cvpCanvas" style="max-height:360px;max-width:100%;border-radius:8px;border:1px solid rgba(255,255,255,.15);"></canvas>
        </div>
        <label class="kas-exp-field">
          <span style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span>🎚️ ជ្រើសនាទី Frame: <strong id="cvpTimeLbl">0:00</strong></span>
            <button type="button" id="cvpAuto" class="kas-cg-btn-sm" style="padding:3px 8px;font-size:11px;">✨ Auto រើសកន្លែងទាក់ទាញ</button>
          </span>
          <input type="range" id="cvpSlider" min="0" max="60" step="0.1" value="5" style="width:100%;">
        </label>
        <div class="kas-cfx-inputs">
          <label class="kas-exp-field"><span>ចំណងជើងលើ Cover</span><input type="text" id="cvpTitle" class="kas-cg-input" placeholder="ចំណងជើងវីដេអូ..."></label>
          <label class="kas-exp-field"><span>ស្លាកភាគ (Badge)</span><input type="text" id="cvpBadge" class="kas-cg-input" placeholder="ឧ. ភាគ ១២"></label>
        </div>
        <div class="kas-cfx-inputs">
          <label class="kas-exp-field"><span>ទំហំ Preview</span>
            <select id="cvpRatio" class="kas-cg-input">
              <option value="9:16">9:16 (TikTok / Reels / Shorts)</option>
              <option value="16:9">16:9 (YouTube / Facebook)</option>
            </select>
          </label>
          <label class="kas-exp-field"><span>ពណ៌ស្លាកភាគ</span>
            <select id="cvpColor" class="kas-cg-input">
              <option value="gold">🟡 មាស (Gold)</option>
              <option value="red">🔴 ក្រហម (Red)</option>
              <option value="blue">🔵 ខៀវ (Blue)</option>
            </select>
          </label>
        </div>
        <div class="kas-pk-actions" style="flex-wrap:wrap;">
          <button type="button" id="cvpDl9" class="kas-cg-btn-sm">⬇ 9:16 PNG</button>
          <button type="button" id="cvpDl16" class="kas-cg-btn-sm">⬇ 16:9 PNG</button>
          <button type="button" id="cvpDlBoth" class="kas-primary-btn">⬇ ទាញយកទាំង ២ (9:16 + 16:9)</button>
        </div>
        <p id="cvpMsg" class="kas-slm-msg"></p>
      </div>
    `;
    document.body.append(dlg);

    const draw = () => {
      const tl = window.studio?.tl;
      if (!tl) return;
      const t = Number($('cvpSlider').value) || 0;
      $('cvpTimeLbl').textContent = `${fmt(t)} / ${fmt(tl.dur)}`;
      renderCoverCanvas($('cvpCanvas'), tl, {
        t,
        ratio: activeRatio,
        title: $('cvpTitle').value,
        badge: $('cvpBadge').value,
        badgeColor: $('cvpColor').value,
        fullRes: false,
      });
    };

    const doSave = async (ratios) => {
      const tl = window.studio?.tl, story = studioHooks?.getStory?.();
      if (!tl) return;
      $('cvpMsg').textContent = '⏳ កំពុងបង្កើត Cover...';
      try {
        const names = [];
        for (const ratio of ratios) {
          names.push(await saveCoverPng(tl, {
            t: Number($('cvpSlider').value) || 0,
            ratio,
            title: $('cvpTitle').value,
            badge: $('cvpBadge').value,
            badgeColor: $('cvpColor').value,
          }, story?.title?.km || 'khmer-cover'));
        }
        $('cvpMsg').textContent = `✅ រក្សាទុករួច៖ ${names.join(' · ')}`;
      } catch (e) {
        $('cvpMsg').textContent = `⚠ ${e.message}`;
      }
    };

    $('cvpClose').onclick = () => dlg.close();
    $('cvpAuto').onclick = () => {
      const tl = window.studio?.tl;
      if (!tl) return;
      const picked = pickBestCoverMoment(tl);
      $('cvpSlider').value = Math.max(0, Math.min(tl.dur - 0.1, picked.t)).toFixed(1);
      draw();
      $('cvpMsg').textContent = `✨ បានជ្រើសឈុតទាក់ទាញនៅនាទី ${fmt(picked.t)}!`;
    };
    $('cvpSlider').oninput = draw;
    $('cvpTitle').oninput = draw;
    $('cvpBadge').oninput = draw;
    $('cvpColor').onchange = draw;
    $('cvpRatio').onchange = e => { activeRatio = e.target.value; draw(); };
    $('cvpDl9').onclick = () => doSave(['9:16']);
    $('cvpDl16').onclick = () => doSave(['16:9']);
    $('cvpDlBoth').onclick = () => doSave(['9:16', '16:9']);
    dlg._refresh = draw;
    return dlg;
  };

  const open = () => {
    const tl = window.studio?.tl, story = studioHooks?.getStory?.();
    if (!tl || !story) return studioHooks?.notice?.('សូមបង្កើតរឿងសិន មុនពេលបើក Cover Picker។');
    const d = ensureDlg();
    activeRatio = window.studio?.set?.ratio === '16:9' ? '16:9' : '9:16';
    $('cvpRatio').value = activeRatio;
    $('cvpSlider').max = Math.max(1, tl.dur - 0.1).toFixed(1);
    const best = pickBestCoverMoment(tl);
    $('cvpSlider').value = Math.max(0, Math.min(tl.dur - 0.1, best.t)).toFixed(1);
    $('cvpTitle').value = story.title?.km || story.title?.en || '';
    $('cvpBadge').value = detectEpBadge(story);
    $('cvpMsg').textContent = '';
    if (!d.open) d.showModal();
    d._refresh();
  };

  const btn = el('button', {
    id: 'coverPickerBtn', type: 'button', textContent: '🖼️ Cover',
    title: 'Cover / Thumbnail Picker (9:16 + 16:9 + Badge ភាគ)',
    onclick: open,
  });
  const thumbBtn = $('thumb');
  if (thumbBtn) thumbBtn.after(btn);
  else topActions.append(btn);
  if (window.studio) window.studio.coverPicker = { open };
}
