// Creator Suite Pack (#11–#20) + Unified ✨ UX Suite Modal (#1–#20):
//   #11 Split-Screen Before/After Preview
//   #12 Script Teleprompter / Focus Reading Mode
//   #13 Khmer Spell & Readability Helper
//   #14 Favorite Characters & Reusable Templates Gallery
//   #15 Multi-Episode Series Dashboard
//   #16 One-Click Viral Hook Generator (A/B Intro)
//   #17 Smart Auto-Zoom & Reaction Focus Toggle
//   #18 Floating Mini Player (Picture-in-Picture)
//   #19 Export History & Quick Folder Opener
//   #20 Estimated Export Time & Storage Estimator
import { cinemaConfig, saveCinemaConfig } from './cinema-config.js';
import {
  MOOD_PRESETS, applyMoodPreset, applyTheme, drawWaveformPreview,
  getTheme, renderTimelineStripHtml, showToast, toggleSafeZone,
} from './ux-power-pack.js';

const FAV_KEY = 'kas-fav-chars-v1';
const SERIES_KEY = 'kas-series-dash-v1';
const ZOOM_KEY = 'kas-auto-zoom-v1';

const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function loadJson(k, fallback) {
  try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fallback; } catch { return fallback; }
}
function saveJson(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ }
}

// #13 Khmer Spell & Readability Analyzer
export function analyzeKhmerReadability(story) {
  const issues = [];
  for (const sc of story?.scenes || []) {
    for (const b of sc.beats || []) {
      if (b.who === '-') continue;
      const t = String(b.km || '').trim();
      if (!t) continue;
      if (t.length > 90) issues.push({ level: 'warn', text: `ប្រយោគវែង (${t.length} តួ)`, sample: t.slice(0, 60) });
      if (/។។|!\!{2,}|\?\?+/.test(t)) issues.push({ level: 'warn', text: 'សញ្ញាវណ្ណយុត្តិជាន់គ្នា', sample: t.slice(0, 60) });
      if (/[a-zA-Z]{4,}/.test(t)) issues.push({ level: 'info', text: 'មានពាក្យអង់គ្លេស (គួរពិនិត្យ Dictionary)', sample: t.slice(0, 60) });
      if (t.length > 18 && !/[។!?…\.]\s*$/.test(t)) issues.push({ level: 'info', text: 'ខ្វះសញ្ញាបញ្ចប់ប្រយោគ (។ / ! / ?)', sample: t.slice(0, 60) });
    }
  }
  return issues;
}

// #16 Viral Hook Generator (A/B Intro)
export function generateViralHooks(title = 'រឿងនេះ', mood = 'funny') {
  const clean = String(title || 'រឿងនេះ').trim();
  const bank = {
    funny: [
      `តើអ្នកជឿទេថា "${clean}" នឹងបញ្ចប់បែបនេះ?!`,
      `កុំសើចមុនពេលមើលដល់វិនាទីចុងក្រោយ!`,
      `រឿង "${clean}" នេះ ធ្វើឱ្យគ្រប់គ្នាហួសចិត្តទាំងអស់!`,
      `អ្នកណាក៏ធ្លាប់ជួបរឿងបែបនេះដែរ… តែលើកនេះខ្លាំងជាងមុន!`,
      `បើអ្នកមានមិត្តភក្តិបែបនេះ tag គាត់មកមើល!`,
    ],
    tense: [
      `កុំមើល "${clean}" ម្នាក់ឯងនៅពេលយប់!`,
      `សំឡេងនោះលាន់ឡើងម៉ោង ២ យប់… តើជាអ្វី?`,
      `គ្មានអ្នកណាដឹងថាអ្វីកំពុងលាក់ខ្លួននៅខាងក្រោយទេ!`,
      `មនុស្ស ៩៩% ភ្ញាក់ផ្អើលនៅឈុតទី ៣ នៃ "${clean}"!`,
      `ប្រសិនបើជាអ្នក តើអ្នកហ៊ានបើកទ្វារនោះទេ?!`,
    ],
    default: [
      `មេរៀនសំខាន់ពី "${clean}" ដែលមនុស្សតិចណាស់ដឹង!`,
      `កុំរំលង ៣ វិនាទីដំបូង បើចង់ដឹងចម្លើយពិត!`,
      `រឿងខ្លី "${clean}" តែមានអត្ថន័យជ្រៅណាស់!`,
      `តើអ្នកដឹងទេថាហេតុអ្វីបានជារឿងនេះកើតឡើង?!`,
      `មើលឱ្យចប់ អ្នកនឹងប្តូរគំនិតភ្លាម!`,
    ],
  };
  return bank[mood] || bank.default;
}

// #18 Floating Mini Player (Picture-in-Picture)
let miniRaf = 0;
export function toggleMiniPlayer(force) {
  let box = document.getElementById('kasMiniPlayer');
  if (!box) {
    box = document.createElement('div');
    box.id = 'kasMiniPlayer';
    box.innerHTML = `<div id="kasMiniHead"><span>📺 Mini Player (PiP)</span><button type="button" id="kasMiniClose" style="background:none;border:0;color:#cbd5e1;cursor:pointer;">✕</button></div><canvas id="kasMiniCanvas" width="240" height="135"></canvas>`;
    document.body.appendChild(box);
    box.querySelector('#kasMiniClose').onclick = () => toggleMiniPlayer(false);

    // Drag support
    const head = box.querySelector('#kasMiniHead');
    let dx = 0, dy = 0, dragging = false;
    head.onmousedown = e => { dragging = true; const r = box.getBoundingClientRect(); dx = e.clientX - r.left; dy = e.clientY - r.top; };
    window.addEventListener('mousemove', e => {
      if (!dragging) return;
      box.style.left = `${Math.max(0, e.clientX - dx)}px`;
      box.style.top = `${Math.max(0, e.clientY - dy)}px`;
      box.style.bottom = 'auto';
    });
    window.addEventListener('mouseup', () => { dragging = false; });
  }
  const show = typeof force === 'boolean' ? force : !box.classList.contains('open');
  box.classList.toggle('open', show);
  if (show) {
    const miniCv = box.querySelector('#kasMiniCanvas');
    const ctx = miniCv.getContext('2d');
    const tick = () => {
      if (!box.classList.contains('open')) return;
      const src = document.querySelector('canvas');
      if (src && src.width && src.height && src !== miniCv) {
        const aspect = src.height / src.width;
        miniCv.height = Math.min(340, Math.max(100, Math.round(240 * aspect)));
        try { ctx.drawImage(src, 0, 0, miniCv.width, miniCv.height); } catch { /* ignore */ }
      }
      miniRaf = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(miniRaf);
    tick();
  } else {
    cancelAnimationFrame(miniRaf);
  }
}

export function initCreatorSuitePack() {
  if (typeof document === 'undefined') return null;
  window.kasToggleMiniPlayer = toggleMiniPlayer;

  const modal = document.createElement('div');
  modal.id = 'kasSuiteModal';
  modal.className = 'kas-ux-modal';
  modal.innerHTML = `
    <div class="kas-ux-card">
      <div class="kas-ux-head">
        <h3>✨ UX & Creator Suite (#1–#20)</h3>
        <button type="button" class="kas-ux-btn ghost" id="kasSuiteClose">✕ បិទ</button>
      </div>
      <div class="kas-ux-tabs">
        <button class="kas-ux-tab active" data-t="presets">🎨 Theme & Presets</button>
        <button class="kas-ux-tab" data-t="timeline">〰 Timeline & Wave</button>
        <button class="kas-ux-tab" data-t="prompter">📜 Teleprompter</button>
        <button class="kas-ux-tab" data-t="spell">🔎 Spell & Hooks</button>
        <button class="kas-ux-tab" data-t="series">📚 Series & Cast</button>
        <button class="kas-ux-tab" data-t="compare">⚖ Before/After</button>
        <button class="kas-ux-tab" data-t="exports">📦 Export & Est.</button>
      </div>
      <div class="kas-ux-body" id="kasSuiteBody"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const body = modal.querySelector('#kasSuiteBody');
  let activeTab = 'presets';
  let prompterTimer = null;

  const stopPrompter = () => { if (prompterTimer) { clearInterval(prompterTimer); prompterTimer = null; } };

  const renderPresets = () => {
    const curTheme = getTheme();
    const autoZoom = loadJson(ZOOM_KEY, true);
    body.innerHTML = `
      <h4 style="margin:0 0 8px;color:#ffe97a;">#1 Theme Switcher</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        <button class="kas-ux-btn ${curTheme === 'dark' ? 'ok' : 'ghost'}" data-th="dark">🌙 Dark Studio</button>
        <button class="kas-ux-btn ${curTheme === 'light' ? 'ok' : 'ghost'}" data-th="light">☀️ Light Clean</button>
        <button class="kas-ux-btn ${curTheme === 'cinema' ? 'ok' : 'ghost'}" data-th="cinema">🎬 Warm Cinema</button>
        <button class="kas-ux-btn ghost" id="ksSafeBtn">📱 Safe-Zone (Alt+Z)</button>
        <button class="kas-ux-btn ghost" id="ksMiniBtn">📺 Mini Player (PiP)</button>
        <button class="kas-ux-btn ghost" id="ksTourBtn">🎯 Tour</button>
      </div>
      <h4 style="margin:0 0 8px;color:#ffe97a;">#4 One-Click Voice & Mood Presets</h4>
      <div class="kas-ux-grid">${MOOD_PRESETS.map(p => `
        <div class="kas-ux-tile" data-pr="${p.id}">
          <div style="font-size:20px;">${p.icon}</div>
          <div style="font-weight:700;margin:4px 0;">${p.title}</div>
          <div style="font-size:12px;opacity:.75;">${p.desc}</div>
        </div>
      `).join('')}</div>
      <h4 style="margin:14px 0 8px;color:#ffe97a;">#17 Smart Auto-Zoom & Reaction Focus</h4>
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
        <input type="checkbox" id="ksAutoZoom" ${autoZoom ? 'checked' : ''}>
        Zoom ចូលមុខតួអង្គស្វ័យប្រវត្តិពេលមាន <code>!</code>, <code>?!</code> ឬអារម្មណ៍ខ្លាំង (shock / angry / cry)
      </label>
    `;
    body.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { applyTheme(b.dataset.th); showToast(`Theme: ${b.dataset.th}`, 'ok'); renderPresets(); });
    body.querySelector('#ksSafeBtn').onclick = () => toggleSafeZone();
    body.querySelector('#ksMiniBtn').onclick = () => toggleMiniPlayer();
    body.querySelector('#ksTourBtn').onclick = () => { modal.classList.remove('open'); window.kasShowTour?.(); };
    body.querySelectorAll('[data-pr]').forEach(t => t.onclick = () => applyMoodPreset(MOOD_PRESETS.find(x => x.id === t.dataset.pr)));
    body.querySelector('#ksAutoZoom').onchange = e => {
      saveJson(ZOOM_KEY, e.target.checked);
      cinemaConfig.cameraChoreo = e.target.checked;
      saveCinemaConfig();
      showToast(e.target.checked ? 'បើក Smart Auto-Zoom' : 'បិទ Smart Auto-Zoom', 'ok');
    };
  };

  const renderTimeline = () => {
    const tl = window.studio?.tl;
    body.innerHTML = `
      <h4 style="margin:0 0 8px;color:#ffe97a;">#3 Interactive Visual Timeline</h4>
      ${renderTimelineStripHtml(tl)}
      <div style="font-size:12px;opacity:.75;margin:6px 0 14px;">ចុចលើឈុតណាមួយដើម្បីលោតទៅពេលវេលានោះ!</div>
      <h4 style="margin:0 0 8px;color:#ffe97a;">#5 Real-Time Audio Waveform Visualizer</h4>
      <canvas id="kasWaveCv" width="760" height="120" style="width:100%;height:auto;border-radius:10px;border:1px solid #334155;"></canvas>
    `;
    drawWaveformPreview(body.querySelector('#kasWaveCv'), window.studio?.audio);
    body.querySelectorAll('[data-seek]').forEach(el => {
      el.onclick = () => {
        const sec = Number(el.dataset.seek) || 0;
        if (typeof window.studio?.seek === 'function') window.studio.seek(sec);
        showToast(`⏩ Seek → ${sec.toFixed(1)}s`, 'info');
      };
    });
  };

  const renderPrompter = () => {
    const st = window.studio?.story;
    const lines = [];
    for (const sc of st?.scenes || []) {
      if (sc.title?.km) lines.push(`<div style="color:#38bdf8;font-weight:700;margin-top:14px;">— ${esc(sc.title.km)} —</div>`);
      for (const b of sc.beats || []) {
        if (b.who === '-') continue;
        lines.push(`<div style="margin:8px 0;"><strong style="color:#fbbf24;">[${esc(b.who)}]</strong> ${esc(b.km || b.en || '')}</div>`);
      }
    }
    body.innerHTML = `
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
        <button class="kas-ux-btn ok" id="kpStart">▶ Auto-Scroll</button>
        <button class="kas-ux-btn ghost" id="kpStop">⏸ Stop</button>
        <label>ទំហំអក្សរ: <input id="kpSize" type="range" min="16" max="36" value="22"></label>
        <label>ល្បឿន: <input id="kpSpd" type="range" min="1" max="5" value="2"></label>
      </div>
      <div id="kasPrompterBox" style="font-size:22px;">${lines.join('') || 'មិនទាន់មានសាច់រឿងទេ។'}</div>
    `;
    const box = body.querySelector('#kasPrompterBox');
    body.querySelector('#kpSize').oninput = e => { box.style.fontSize = `${e.target.value}px`; };
    body.querySelector('#kpStart').onclick = () => {
      stopPrompter();
      const spd = Number(body.querySelector('#kpSpd').value) || 2;
      prompterTimer = setInterval(() => { box.scrollTop += spd; }, 45);
    };
    body.querySelector('#kpStop').onclick = stopPrompter;
  };

  const renderSpellAndHooks = () => {
    const st = window.studio?.story;
    const issues = analyzeKhmerReadability(st);
    const title = st?.title?.km || st?.title?.en || 'រឿងនេះ';
    const mood = st?.scenes?.[0]?.mood || 'funny';
    const hooks = generateViralHooks(title, mood);
    body.innerHTML = `
      <h4 style="margin:0 0 8px;color:#ffe97a;">#13 Khmer Spell & Readability Helper (${issues.length} ចំណុច)</h4>
      <div style="max-height:170px;overflow-y:auto;background:#0b1020;border:1px solid #334155;border-radius:10px;padding:10px;margin-bottom:14px;">
        ${issues.length ? issues.map(it => `<div style="padding:4px 0;color:${it.level === 'warn' ? '#fbbf24' : '#93c5fd'};">${it.level === 'warn' ? '⚠' : 'ℹ'} <strong>${esc(it.text)}:</strong> ${esc(it.sample)}</div>`).join('') : '<div style="color:#34d399;">✅ ល្អឥតខ្ចោះ! មិនមានប្រយោគវែង ឬសញ្ញាជាន់គ្នាទេ។</div>'}
      </div>
      <h4 style="margin:0 0 8px;color:#ffe97a;">#16 Viral Hook Generator (A/B Intro)</h4>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${hooks.map((h, i) => `<div class="kas-ux-tile" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span><strong>#${i + 1}</strong> ${esc(h)}</span>
          <button class="kas-ux-btn ghost" data-copy="${esc(h)}">Copy</button>
        </div>`).join('')}
      </div>
    `;
    body.querySelectorAll('[data-copy]').forEach(btn => {
      btn.onclick = async () => {
        try { await navigator.clipboard.writeText(btn.dataset.copy); showToast('✓ Copied hook!', 'ok'); } catch { showToast('Copy failed', 'err'); }
      };
    });
  };

  const renderSeriesAndCast = () => {
    const favs = loadJson(FAV_KEY, []);
    const series = loadJson(SERIES_KEY, []);
    body.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <button class="kas-ux-btn ok" id="ksSaveSeries">+ រក្សាទុករឿងនេះក្នុង Series</button>
        <button class="kas-ux-btn" id="ksSaveCast">+ រក្សាទុក Cast ជា Favorite</button>
      </div>
      <h4 style="margin:0 0 8px;color:#ffe97a;">#15 Multi-Episode Series Dashboard (${series.length})</h4>
      <div class="kas-ux-grid" style="margin-bottom:14px;">
        ${series.map((ep, i) => `<div class="kas-ux-tile">
          <div style="font-weight:700;">${esc(ep.title)}</div>
          <div style="font-size:11px;opacity:.7;margin:4px 0;">${ep.scenesCount} ឈុត · ${ep.date}</div>
          <div style="display:flex;gap:6px;">
            <button class="kas-ux-btn ok" data-open-ep="${i}" style="padding:4px 8px;font-size:11px;">បើក</button>
            <button class="kas-ux-btn danger" data-del-ep="${i}" style="padding:4px 8px;font-size:11px;">លុប</button>
          </div>
        </div>`).join('') || '<div style="opacity:.7;">មិនទាន់មានរឿងរក្សាទុកទេ។</div>'}
      </div>
      <h4 style="margin:0 0 8px;color:#ffe97a;">#14 Favorite Characters Templates (${favs.length})</h4>
      <div class="kas-ux-grid">
        ${favs.map((f, i) => `<div class="kas-ux-tile">
          <div style="font-weight:700;">${esc(f.name)}</div>
          <div style="font-size:11px;opacity:.7;margin:4px 0;">${f.count} តួអង្គ</div>
          <button class="kas-ux-btn danger" data-del-fav="${i}" style="padding:4px 8px;font-size:11px;">លុប</button>
        </div>`).join('') || '<div style="opacity:.7;">មិនទាន់មាន Favorite Cast ទេ។</div>'}
      </div>
    `;
    body.querySelector('#ksSaveSeries').onclick = () => {
      const st = window.studio?.story;
      if (!st) return showToast('មិនទាន់មានរឿងទេ!', 'warn');
      series.unshift({
        title: st.title?.km || st.title?.en || 'Untitled',
        scenesCount: (st.scenes || []).length,
        date: new Date().toLocaleDateString(),
        story: JSON.parse(JSON.stringify(st)),
      });
      saveJson(SERIES_KEY, series.slice(0, 20));
      showToast('✓ បានរក្សាទុកក្នុង Series Dashboard!', 'ok');
      renderSeriesAndCast();
    };
    body.querySelector('#ksSaveCast').onclick = () => {
      const cast = window.studio?.story?.cast;
      if (!cast) return showToast('មិនទាន់មាន Cast ទេ!', 'warn');
      favs.unshift({ name: window.studio?.story?.title?.km || 'Cast Preset', count: Object.keys(cast).length, cast });
      saveJson(FAV_KEY, favs.slice(0, 20));
      showToast('✓ បានរក្សាទុក Favorite Cast!', 'ok');
      renderSeriesAndCast();
    };
    body.querySelectorAll('[data-open-ep]').forEach(b => b.onclick = () => {
      const ep = series[Number(b.dataset.openEp)];
      if (ep?.story && window.studio) {
        if (typeof window.studio.loadStory === 'function') window.studio.loadStory(ep.story);
        else window.studio.story = ep.story;
        showToast(`✓ បានបើក៖ ${ep.title}`, 'ok');
      }
    });
    body.querySelectorAll('[data-del-ep]').forEach(b => b.onclick = () => { series.splice(Number(b.dataset.delEp), 1); saveJson(SERIES_KEY, series); renderSeriesAndCast(); });
    body.querySelectorAll('[data-del-fav]').forEach(b => b.onclick = () => { favs.splice(Number(b.dataset.delFav), 1); saveJson(FAV_KEY, favs); renderSeriesAndCast(); });
  };

  const renderCompare = () => {
    body.innerHTML = `
      <h4 style="margin:0 0 8px;color:#ffe97a;">#11 Split-Screen Before / After Preview</h4>
      <div style="position:relative;max-width:460px;margin:0 auto;border-radius:12px;overflow:hidden;border:1px solid #334155;">
        <canvas id="kasBaBase" width="460" height="260" style="display:block;width:100%;"></canvas>
        <div id="kasBaTop" style="position:absolute;inset:0;width:50%;overflow:hidden;border-right:2px solid #ffe97a;">
          <canvas id="kasBaRaw" width="460" height="260" style="display:block;width:460px;max-width:none;filter:grayscale(1) contrast(.85);"></canvas>
        </div>
        <input id="kasBaSlider" type="range" min="0" max="100" value="50" style="position:absolute;left:0;right:0;bottom:8px;width:96%;margin:0 auto;">
      </div>
      <div style="text-align:center;font-size:12px;opacity:.75;margin-top:8px;">ខាងឆ្វេង: Raw Preview · ខាងស្តាំ: Full Studio Style & FX</div>
    `;
    const src = document.querySelector('canvas');
    const c1 = body.querySelector('#kasBaBase').getContext('2d');
    const c2 = body.querySelector('#kasBaRaw').getContext('2d');
    if (src) {
      try { c1.drawImage(src, 0, 0, 460, 260); c2.drawImage(src, 0, 0, 460, 260); } catch { /* ignore */ }
    }
    body.querySelector('#kasBaSlider').oninput = e => {
      body.querySelector('#kasBaTop').style.width = `${e.target.value}%`;
    };
  };

  const renderExportsAndEst = async () => {
    const dur = Number(window.studio?.tl?.dur || 0);
    const estRenderSec = Math.max(8, Math.round(dur * 0.65));
    const estMb = Math.max(2, Number((dur * 0.55).toFixed(1)));
    let quotaInfo = 'N/A';
    try {
      const est = await navigator.storage?.estimate?.();
      if (est?.quota) quotaInfo = `${((est.quota - (est.usage || 0)) / 1e9).toFixed(1)} GB free`;
    } catch { /* ignore */ }

    let historyHtml = '<div style="opacity:.75;">កំពុងពិនិត្យ...</div>';
    body.innerHTML = `
      <h4 style="margin:0 0 8px;color:#ffe97a;">#20 Estimated Export Time & Storage</h4>
      <div class="kas-ux-tile" style="margin-bottom:12px;">
        <div>⏱ <strong>ប្រវែងវីដេអូ:</strong> ${dur.toFixed(1)}s</div>
        <div>🚀 <strong>ពេល Render ប៉ាន់ស្មាន:</strong> ~${estRenderSec} វិនាទី</div>
        <div>💾 <strong>ទំហំ MP4 ប៉ាន់ស្មាន (1080p):</strong> ~${estMb} MB</div>
        <div>🗄 <strong>Browser Storage:</strong> ${esc(quotaInfo)}</div>
      </div>
      <h4 style="margin:0 0 8px;color:#ffe97a;">#19 Export History</h4>
      <div id="kasExpHist" style="background:#0b1020;border:1px solid #334155;border-radius:10px;padding:10px;">${historyHtml}</div>
    `;
    try {
      const r = await fetch('/api/exports');
      const j = r.ok ? await r.json() : null;
      const list = Array.isArray(j?.exports) ? j.exports : (Array.isArray(j) ? j : []);
      body.querySelector('#kasExpHist').innerHTML = list.length
        ? list.slice(0, 12).map(x => `<div style="padding:4px 0;border-bottom:1px dashed #24304a;">🎬 ${esc(x.name || x.filename || JSON.stringify(x).slice(0, 60))}</div>`).join('')
        : '<div style="opacity:.7;">មិនទាន់មានប្រវត្តិ Export ទេ។</div>';
    } catch {
      body.querySelector('#kasExpHist').innerHTML = '<div style="opacity:.7;">មិនអាចទាញប្រវត្តិ Export បានទេ។</div>';
    }
  };

  const renderTab = () => {
    stopPrompter();
    modal.querySelectorAll('.kas-ux-tab').forEach(b => b.classList.toggle('active', b.dataset.t === activeTab));
    if (activeTab === 'presets') renderPresets();
    else if (activeTab === 'timeline') renderTimeline();
    else if (activeTab === 'prompter') renderPrompter();
    else if (activeTab === 'spell') renderSpellAndHooks();
    else if (activeTab === 'series') renderSeriesAndCast();
    else if (activeTab === 'compare') renderCompare();
    else if (activeTab === 'exports') renderExportsAndEst();
  };

  modal.querySelectorAll('.kas-ux-tab').forEach(b => {
    b.onclick = () => { activeTab = b.dataset.t; renderTab(); };
  });
  modal.querySelector('#kasSuiteClose').onclick = () => { stopPrompter(); modal.classList.remove('open'); };
  modal.onclick = e => { if (e.target === modal) { stopPrompter(); modal.classList.remove('open'); } };

  return tab => {
    activeTab = tab || 'presets';
    modal.classList.add('open');
    renderTab();
  };
}
