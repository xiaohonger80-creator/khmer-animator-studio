// UX Power Pack (#1–#10):
//   #1 Dark/Light/Warm Cinema Theme Switcher
//   #2 Guided Onboarding Tour (4 steps)
//   #3 Interactive Visual Timeline Bar (scene/mood colored segments + jump)
//   #4 One-Click Voice & Mood Preset Cards
//   #5 Real-Time Audio Waveform Visualizer
//   #6 Keyboard Shortcuts Cheat Sheet (?) & Global Hotkeys
//   #7 Command Palette (Ctrl+K)
//   #8 Drag-and-Drop Script / Project Import (.txt / .md / .kas.json)
//   #9 Toast Notification System (window.kasToast)
//   #10 TikTok / Reels / Shorts Safe-Zone Overlay Toggle
import { cinemaConfig, saveCinemaConfig } from './cinema-config.js';
import { funnySettings, saveFunnySettings } from './funny-emotion-audio.js';

const THEME_KEY = 'kas-ui-theme-v1';
const TOUR_KEY = 'kas-tour-done-v1';

const MOOD_COLORS = {
  happy: '#ca8a04', funny: '#ea580c', tense: '#b91c1c',
  sad: '#1d4ed8', epic: '#7e22ce', calm: '#0f766e',
};

export const MOOD_PRESETS = [
  { id: 'comedy', icon: '😂', title: 'រឿងកំប្លែង (Comedy)', desc: 'រស់រវើក · Pace លឿន · សម្លេងកំប្លែង', pace: 'fast', mood: 'funny', narrator: 'f', emotionVoice: true },
  { id: 'horror', icon: '👻', title: 'រឿងខ្មោច/រន្ធត់ (Horror)', desc: 'យឺតៗ · ភ័យព្រឺសម្បុរ · សម្លេងតឹងតែង', pace: 'normal', mood: 'tense', narrator: 'm', emotionVoice: true },
  { id: 'kids',   icon: '🧸', title: 'និទានកុមារ (Kids Fable)', desc: 'កក់ក្តៅ · ស្រទន់ · ងាយយល់', pace: 'normal', mood: 'happy', narrator: 'f', emotionVoice: true },
  { id: 'edu',    icon: '🎓', title: 'អប់រំ/ពន្យល់ (Explainer)', desc: 'ច្បាស់លាស់ · រលូន · ស្អាត', pace: 'fast', mood: 'calm', narrator: 'm', emotionVoice: false },
];

export function showToast(msg, type = 'info', ms = 3200) {
  let wrap = document.getElementById('kasToastWrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'kasToastWrap';
    document.body.appendChild(wrap);
  }
  const el = document.createElement('div');
  el.className = `kas-toast ${type}`;
  el.textContent = String(msg || '');
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(() => el.remove(), 260); }, ms);
}

export function applyTheme(theme) {
  const valid = ['dark', 'light', 'cinema'].includes(theme) ? theme : 'dark';
  document.documentElement.setAttribute('data-kas-theme', valid);
  try { localStorage.setItem(THEME_KEY, valid); } catch { /* ignore */ }
  return valid;
}

export function getTheme() {
  try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch { return 'dark'; }
}

function positionSafeZone(el) {
  const cv = document.querySelector('canvas');
  if (!cv) {
    el.style.left = 'calc(50% - 140px)';
    el.style.top = '10vh';
    el.style.width = '280px';
    el.style.height = '498px';
    return;
  }
  const r = cv.getBoundingClientRect();
  el.style.left = `${Math.round(r.left)}px`;
  el.style.top = `${Math.round(r.top)}px`;
  el.style.width = `${Math.round(r.width)}px`;
  el.style.height = `${Math.round(r.height)}px`;
}

export function toggleSafeZone(force) {
  let el = document.getElementById('kasSafeZone');
  if (!el) {
    el = document.createElement('div');
    el.id = 'kasSafeZone';
    el.innerHTML = `<div class="sz-top">Safe Top (10%)</div><div class="sz-right">TikTok Icons</div><div class="sz-bottom">Caption / Username Safe Zone (18%)</div>`;
    document.body.appendChild(el);
    window.addEventListener('resize', () => { if (el.classList.contains('show')) positionSafeZone(el); });
  }
  const show = typeof force === 'boolean' ? force : !el.classList.contains('show');
  if (show) positionSafeZone(el);
  el.classList.toggle('show', show);
  showToast(show ? 'បើក TikTok/Reels Safe-Zone Overlay' : 'បិទ Safe-Zone Overlay', 'ok');
  return show;
}

export function drawWaveformPreview(canvas, audioBuf) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, w, h);
  if (!audioBuf?.length) {
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText('មិនទាន់មាន Audio — ចុចចាក់រឿងសិន', 14, h / 2 + 4);
    return;
  }
  const data = audioBuf.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / w));
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x < w; x++) {
    let minV = 1, maxV = -1;
    const base = x * step;
    for (let j = 0; j < step; j++) {
      const v = data[base + j] || 0;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    ctx.moveTo(x, ((1 + minV) / 2) * h);
    ctx.lineTo(x, ((1 + maxV) / 2) * h);
  }
  ctx.stroke();
}

export function renderTimelineStripHtml(tl) {
  if (!tl?.segs?.length || !tl.dur) return '<div style="color:#94a3b8;font-size:12px;">មិនទាន់មាន Timeline</div>';
  const segs = tl.segs.filter(s => s.kind === 'scene' || s.kind === 'title' || s.kind === 'end');
  const total = tl.dur || 1;
  return `<div id="kasTimelineStrip">${segs.map((s, i) => {
    const pct = Math.max(3, ((s.t1 - s.t0) / total) * 100);
    const col = MOOD_COLORS[s.mood] || '#334155';
    const lbl = s.kind === 'title' ? 'Title' : s.kind === 'end' ? 'End' : `S${i}`;
    return `<div class="kas-tl-seg" data-seek="${s.t0.toFixed(2)}" title="${lbl} (${s.mood || ''}) ${s.t0.toFixed(1)}s" style="width:${pct.toFixed(1)}%;background:${col};">${lbl}</div>`;
  }).join('')}</div>`;
}

export function applyMoodPreset(preset) {
  if (!preset) return;
  cinemaConfig.enabled = true;
  cinemaConfig.pace = preset.pace;
  saveCinemaConfig();
  funnySettings.emotionVoice = preset.emotionVoice;
  saveFunnySettings();
  if (window.studio?.story) {
    window.studio.story.narrator = preset.narrator;
    for (const sc of window.studio.story.scenes || []) sc.mood = preset.mood;
  }
  showToast(`✓ បានអនុវត្ត Preset៖ ${preset.title}`, 'ok');
}

function showOnboardingTour() {
  const steps = [
    { t: 'ជំហាន ១៖ សរសេរ / ទម្លាក់រឿង', d: 'វាយសាច់រឿង ឬ Drag & Drop file .txt / .md / .kas.json ចូលអេក្រង់ផ្ទាល់!' },
    { t: 'ជំហាន ២៖ កំណត់អារម្មណ៍ & Preset', d: 'ចុច ✨ UX Suite → ជ្រើស Preset (កំប្លែង / ខ្មោច / កុមារ) ឬកែ Tune ប្រយោគនីមួយៗក្នុង ⚡ Pro Tools!' },
    { t: 'ជំហាន ៣៖ ពិនិត្យ Safe-Zone & QC', d: 'បើក TikTok Safe-Zone (#10) និងពិនិត្យ Audio QC / Spell Check មុន Export!' },
    { t: 'ជំហាន ៤៖ ប្រើ Ctrl+K គ្រប់ពេល', d: 'ចុច Ctrl+K បើក Command Palette រហ័ស និងចុច ? មើល Keyboard Shortcuts!' },
  ];
  let idx = 0;
  const modal = document.createElement('div');
  modal.className = 'kas-ux-modal open';
  const paint = () => {
    const s = steps[idx];
    modal.innerHTML = `<div class="kas-ux-card" style="max-width:460px;">
      <div class="kas-ux-head"><h3>🎯 មគ្គុទ្ទេសក៍រហ័ស (${idx + 1}/${steps.length})</h3><button class="kas-ux-btn ghost" id="ktSkip">បិទ</button></div>
      <div class="kas-ux-body">
        <h4 style="margin:0 0 8px;color:#ffe97a;">${s.t}</h4>
        <p style="line-height:1.7;margin:0 0 14px;">${s.d}</p>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          ${idx > 0 ? '<button class="kas-ux-btn ghost" id="ktPrev">← ថយ</button>' : ''}
          <button class="kas-ux-btn ok" id="ktNext">${idx === steps.length - 1 ? '✓ ចាប់ផ្តើមប្រើ!' : 'បន្ទាប់ →'}</button>
        </div>
      </div>
    </div>`;
    modal.querySelector('#ktSkip').onclick = () => { localStorage.setItem(TOUR_KEY, '1'); modal.remove(); };
    if (modal.querySelector('#ktPrev')) modal.querySelector('#ktPrev').onclick = () => { idx--; paint(); };
    modal.querySelector('#ktNext').onclick = () => {
      if (idx < steps.length - 1) { idx++; paint(); }
      else { localStorage.setItem(TOUR_KEY, '1'); modal.remove(); showToast('សូមរីករាយជាមួយ Khmer Animator AI Studio! 🎉', 'ok'); }
    };
  };
  paint();
  document.body.appendChild(modal);
}

function initDragAndDrop() {
  const ov = document.createElement('div');
  ov.id = 'kasDropOverlay';
  ov.innerHTML = '<div>📂 ទម្លាក់ file <code>.kas.json</code> ឬ <code>.txt</code> / <code>.md</code> នៅទីនេះ!</div>';
  document.body.appendChild(ov);
  let dragDepth = 0;
  window.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; ov.classList.add('show'); });
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) ov.classList.remove('show'); });
  window.addEventListener('drop', async e => {
    e.preventDefault(); dragDepth = 0; ov.classList.remove('show');
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      if (file.name.endsWith('.json')) {
        const data = JSON.parse(txt);
        if (data.story && window.studio) {
          if (typeof window.studio.loadStory === 'function') window.studio.loadStory(data.story);
          else window.studio.story = data.story;
        }
        if (data.funnyOverrides) { Object.assign(funnySettings.overrides, data.funnyOverrides); saveFunnySettings(); }
        showToast(`✓ បាននាំចូល Project៖ ${file.name}`, 'ok');
      } else {
        const ta = document.querySelector('textarea');
        if (ta) { ta.value = txt; ta.dispatchEvent(new Event('input', { bubbles: true })); }
        showToast(`✓ បានផ្ទុក Script៖ ${file.name}`, 'ok');
      }
    } catch (err) {
      showToast(`⚠ មិនអាចអាន file៖ ${err.message}`, 'err');
    }
  });
}

function createShortcutsModal() {
  const m = document.createElement('div');
  m.className = 'kas-ux-modal open';
  m.innerHTML = `<div class="kas-ux-card" style="max-width:480px;">
    <div class="kas-ux-head"><h3>⌨️ Keyboard Shortcuts</h3><button class="kas-ux-btn ghost" id="ksClose">✕ បិទ</button></div>
    <div class="kas-ux-body" style="line-height:2;">
      <div><code>Ctrl + K</code> — បើក Command Palette ស្វែងរករហ័ស</div>
      <div><code>?</code> — បង្ហាញ/បិទ Keyboard Shortcuts</div>
      <div><code>Space</code> — Play / Pause (ក្រៅ textarea)</div>
      <div><code>Ctrl + S</code> — រក្សាទុក / Export .kas.json tip</div>
      <div><code>Alt + T</code> — ប្តូរ Theme (Dark / Light / Cinema)</div>
      <div><code>Alt + Z</code> — បើក/បិទ TikTok Safe-Zone</div>
      <div><code>Esc</code> — បិទផ្ទាំង Modal</div>
    </div>
  </div>`;
  m.querySelector('#ksClose').onclick = () => m.remove();
  m.onclick = e => { if (e.target === m) m.remove(); };
  document.body.appendChild(m);
}

export function initUxPowerPack(openCreatorSuiteFn) {
  if (typeof document === 'undefined') return;
  if (document.getElementById('kasUxDock')) return;

  applyTheme(getTheme());
  window.kasToast = showToast;
  window.kasToggleSafeZone = toggleSafeZone;
  window.kasShowTour = showOnboardingTour;

  initDragAndDrop();

  const commands = [
    { label: '⚡ បើក Pro Tools (Audition, Dict, Cache, QC, Health)', k: 'P', run: () => document.getElementById('kasProFab')?.click() },
    { label: '✨ បើក Creator Suite (Teleprompter, Hooks, Series...)', k: 'U', run: () => openCreatorSuiteFn?.('presets') },
    { label: '🌓 ប្តូរ Theme → Dark Studio', k: 'Alt+T', run: () => { applyTheme('dark'); showToast('Theme: Dark Studio', 'ok'); } },
    { label: '☀️ ប្តូរ Theme → Light Clean', k: '', run: () => { applyTheme('light'); showToast('Theme: Light Clean', 'ok'); } },
    { label: '🎬 ប្តូរ Theme → Warm Cinema', k: '', run: () => { applyTheme('cinema'); showToast('Theme: Warm Cinema', 'ok'); } },
    { label: '📱 បើក/បិទ TikTok/Reels Safe-Zone Overlay', k: 'Alt+Z', run: () => toggleSafeZone() },
    { label: '🎯 មើលមគ្គុទ្ទេសក៍ Onboarding Tour', k: '', run: () => showOnboardingTour() },
    { label: '⌨️ មើល Keyboard Shortcuts', k: '?', run: () => createShortcutsModal() },
    { label: '📺 បើក/បិទ Floating Mini Player (PiP)', k: '', run: () => window.kasToggleMiniPlayer?.() },
    { label: '🔄 ពិនិត្យកំណែថ្មី (Check Updates)', k: '', run: () => document.getElementById('kasVersionBtn')?.click() || showToast('បើក ⚡ Pro Tools → Health & Update', 'info') },
  ];

  // Command Palette modal (#7)
  const cmdModal = document.createElement('div');
  cmdModal.className = 'kas-ux-modal';
  cmdModal.id = 'kasCmdModal';
  cmdModal.innerHTML = `<div class="kas-cmd-card"><input id="kasCmdInput" placeholder="វាយស្វែងរកមុខងារ (Ctrl+K)..."><div id="kasCmdList"></div></div>`;
  document.body.appendChild(cmdModal);
  const cmdIn = cmdModal.querySelector('#kasCmdInput');
  const cmdList = cmdModal.querySelector('#kasCmdList');
  const paintCmds = () => {
    const q = cmdIn.value.trim().toLowerCase();
    const hits = commands.filter(c => !q || c.label.toLowerCase().includes(q));
    cmdList.innerHTML = hits.map((c, i) => `<div class="kas-cmd-item" data-i="${i}"><span>${c.label}</span><code style="opacity:.65;">${c.k}</code></div>`).join('') || '<div class="kas-cmd-item">រកមិនឃើញ</div>';
    cmdList.querySelectorAll('[data-i]').forEach(row => {
      row.onclick = () => { cmdModal.classList.remove('open'); hits[Number(row.dataset.i)]?.run(); };
    });
  };
  cmdIn.oninput = paintCmds;
  cmdModal.onclick = e => { if (e.target === cmdModal) cmdModal.classList.remove('open'); };
  const openCmd = () => { cmdModal.classList.add('open'); cmdIn.value = ''; paintCmds(); setTimeout(() => cmdIn.focus(), 20); };
  window.kasOpenCommandPalette = openCmd;

  // Global Hotkeys (#6)
  window.addEventListener('keydown', e => {
    const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); return; }
    if (e.key === 'Escape') {
      document.querySelectorAll('.kas-ux-modal.open, #kasProModal.open').forEach(m => m.classList.remove('open'));
      return;
    }
    if (e.altKey && e.key.toLowerCase() === 't') {
      const order = ['dark', 'light', 'cinema'];
      const next = order[(order.indexOf(getTheme()) + 1) % order.length];
      applyTheme(next);
      showToast(`Theme: ${next}`, 'ok');
      return;
    }
    if (e.altKey && e.key.toLowerCase() === 'z') { toggleSafeZone(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !inField) {
      e.preventDefault();
      showToast('ចុច ⚡ Pro Tools → Project Backup ដើម្បីទាញយក .kas.json!', 'info');
      return;
    }
    if (!inField && e.key === '?') { createShortcutsModal(); }
  });

  // Floating dock above ⚡ Pro Tools
  const dock = document.createElement('div');
  dock.id = 'kasUxDock';
  dock.innerHTML = `
    <button type="button" class="kas-ux-fab" id="kasCmdFab" title="Command Palette (Ctrl+K)">⌘ Ctrl+K</button>
    <button type="button" class="kas-ux-fab gold" id="kasSuiteFab" title="UX & Creator Suite (#1–#20)">✨ UX Suite</button>
  `;
  document.body.appendChild(dock);
  dock.querySelector('#kasCmdFab').onclick = openCmd;
  dock.querySelector('#kasSuiteFab').onclick = () => openCreatorSuiteFn?.('presets');

  // Show gentle onboarding hint once on very first visit
  if (!localStorage.getItem(TOUR_KEY)) {
    setTimeout(() => showToast('ចុច Ctrl+K ឬ ✨ UX Suite ដើម្បីបើកមុខងារថ្មីៗទាំង ២០!', 'info', 4800), 1800);
  }
}
