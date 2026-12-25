// Purely additive UI for Custom Genres:
//   1. 🌱 ជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ (organic compost brand storytelling + Paste Box)
//   2. 📱 Page Twenty4 (Facebook Page Series: Story / Education / Knowledge + Live Public Trends + Infinite Non-Repeating)
// Zero edits to app.js / index.html: uses MutationObserver on #genres, capture-intercept on #generate,
// and injects validated JSON cleanly through #pasteOpen / #more -> #aiJson -> #aiPaste.
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);

const STORAGE_ACTIVE = 'kas-custom-genre';
const CUSTOM_DEFS = [
  { id: 'compost', icon: '🌱', label: 'ជីកំប៉ុសភ្នំមាស', desc: 'រឿងជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ៖ បិទភ្ជាប់ព័ត៌មាន/គំនិតផលិតផល រួច AI សរសេររឿងកសិកម្មធម្មជាតិថ្មីៗមិនជាន់គ្នា។' },
  { id: 'twenty4', icon: '📱', label: 'Page Twenty4', desc: 'រឿង Series សម្រាប់ Page Twenty4 (រឿង / អប់រំ / ចំណេះដឹង) + សិក្សា Trend ថ្មីៗ FB/TikTok/YT/IG គ្មានជាន់គ្នា។' },
];
const PILLARS = [
  ['all', 'ទាំងអស់'],
  ['story', '📖 រឿង'],
  ['education', '💡 អប់រំ'],
  ['knowledge', '🧠 ចំណេះដឹង'],
];

let installed = false;
let activeGenre = null;
let pillar = 'all';
let selectedTrend = '';
let busy = false;
let serverState = {
  compostNotes: '',
  compostHistoryCount: 0,
  compostRecent: [],
  twenty4HistoryCount: 0,
  twenty4Recent: [],
  trends: [],
  trendsUpdatedAt: 0,
  hasFreeAi: false,
};

function esc(s) {
  return String(s || '');
}

function fmtAgo(ts) {
  if (!ts) return 'មិនទាន់ទាញ Trend';
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (mins < 1) return 'ទើបទាញអម្បាញ់មិញ';
  if (mins < 60) return `ទាញកាលពី ${kmNum(mins)} នាទីមុន`;
  return `ទាញកាលពី ${kmNum(Math.round(mins / 60))} ម៉ោងមុន`;
}

export function initCustomGenresUi(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  const genresBox = $('genres');
  const logline = $('logline');
  if (!genresBox || !logline) return;
  installed = true;

  // Build panel once, mount right after #logline
  const panel = el('div', { id: 'customGenrePanel', className: 'kas-cg-panel', hidden: true });
  logline.after(panel);

  const headTitle = el('strong', { id: 'cgHeadTitle' });
  const enginePill = el('span', { id: 'cgEnginePill', className: 'kas-cg-pill' });
  const head = el('div', { className: 'kas-cg-head' }, headTitle, enginePill);

  // --- Compost Paste Notes ---
  const compostBox = el('div', { id: 'cgCompostBox', className: 'kas-cg-sub', hidden: true });
  const compostNotes = el('textarea', {
    id: 'cgCompostNotes',
    rows: 4,
    className: 'kas-cg-input',
    placeholder: 'បិទភ្ជាប់ព័ត៌មានជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ លក្ខណៈពិសេស បទពិសោធន៍កសិករ ឬគំនិតរឿងនៅទីនេះ...',
  });
  const saveNotesBtn = el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '💾 រក្សាទុកព័ត៌មាន/គំនិត' });
  compostBox.append(
    el('label', { className: 'kas-cg-label', textContent: '📋 បិទភ្ជាប់គំនិត / ព័ត៌មានជីកំប៉ុស (Paste Box)' }),
    compostNotes,
    el('div', { className: 'kas-cg-row' }, saveNotesBtn),
  );

  // --- Page Twenty4 Pillars + Live Trends ---
  const t24Box = el('div', { id: 'cgT24Box', className: 'kas-cg-sub', hidden: true });
  const pillarBar = el('div', { className: 'kas-cg-pillars', role: 'group' });
  const trendRefreshBtn = el('button', { type: 'button', className: 'kas-cg-btn-sm kas-cg-fire', textContent: '🔥 ស្វែងរក Trend ថ្មីៗ' });
  const trendMeta = el('small', { id: 'cgTrendMeta', className: 'kas-cg-meta' });
  const trendChips = el('div', { id: 'cgTrendChips', className: 'kas-cg-trends' });
  const activeTrendRow = el('div', { id: 'cgActiveTrend', className: 'kas-cg-active-trend', hidden: true });
  const trendPlatform = el('select', { id: 'cgTrendPlat', className: 'kas-cg-select' },
    el('option', { value: 'FB', textContent: 'FB' }),
    el('option', { value: 'TikTok', textContent: 'TikTok' }),
    el('option', { value: 'YouTube', textContent: 'YouTube' }),
    el('option', { value: 'IG', textContent: 'IG' }),
    el('option', { value: 'FB/TikTok', textContent: 'FB/TikTok' }),
  );
  const trendInput = el('input', {
    id: 'cgTrendInput',
    type: 'text',
    className: 'kas-cg-input',
    placeholder: 'បិទភ្ជាប់ Trend ពី FB/TikTok/YT/IG...',
  });
  const trendAddBtn = el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '➕ បន្ថែម' });
  const continueChk = el('input', { id: 'cgContinue', type: 'checkbox' });
  const continueLabel = el('label', { className: 'kas-cg-chk' },
    continueChk,
    el('span', { textContent: 'បន្ត Series ពីរឿងកំពុងបើក (រក្សាតួអង្គដដែល)' }),
  );

  t24Box.append(
    el('label', { className: 'kas-cg-label', textContent: '🎯 ប្រភេទមាតិកា Page Twenty4' }),
    pillarBar,
    el('div', { className: 'kas-cg-row kas-cg-between' }, trendRefreshBtn, trendMeta),
    el('p', { className: 'kas-cg-note', textContent: 'ទាញ Trend ផ្ទាល់ពី Google Trends KH & Social News RSS (FB/TikTok/IG គ្មាន Free API ផ្លូវការទេ ដូច្នេះអាចបិទភ្ជាប់ Trend ខាងក្រោមបន្ថែមបាន)។' }),
    activeTrendRow,
    trendChips,
    el('div', { className: 'kas-cg-row' }, trendPlatform, trendInput, trendAddBtn),
    continueLabel,
  );

  // --- Shared Generation Controls ---
  const ideaInput = el('input', {
    id: 'cgIdea',
    type: 'text',
    className: 'kas-cg-input',
    placeholder: 'គំនិតបន្ថែម (ទុកទទេក៏បាន — AI បង្កើតថ្មីមិនជាន់គ្នា)',
  });
  const scenesSel = el('select', { id: 'cgScenes', className: 'kas-cg-select' },
    ...['4', '6', '8', '10', '12'].map(n => el('option', { value: n, textContent: `${kmNum(n)} ឈុត`, selected: n === '6' })),
  );
  const useAiChk = el('input', { id: 'cgUseAi', type: 'checkbox', checked: true });
  const useAiLabel = el('label', { className: 'kas-cg-chk' },
    useAiChk,
    el('span', { textContent: 'ប្រើ Free AI API (បើគ្មាន Key នឹងប្រើ Offline Unique Engine)' }),
  );
  const goBtn = el('button', { id: 'cgGo', type: 'button', className: 'kas-cg-go' });
  const statusMsg = el('p', { id: 'cgMsg', className: 'kas-cg-msg' });

  const histRow = el('div', { className: 'kas-cg-row kas-cg-between' });
  const histBadge = el('small', { id: 'cgHistBadge', className: 'kas-cg-meta' });
  const clearHistBtn = el('button', { type: 'button', className: 'kas-cg-link', textContent: 'សម្អាតប្រវត្តិ' });
  histRow.append(histBadge, clearHistBtn);

  const recentBox = el('details', { className: 'kas-cg-recent' });
  const recentSummary = el('summary', { textContent: 'ប្រវត្តិរឿងថ្មីៗ (ការពារជាន់គ្នា)' });
  const recentList = el('ul', { id: 'cgRecentList' });
  recentBox.append(recentSummary, recentList);

  panel.append(
    head,
    compostBox,
    t24Box,
    el('label', { className: 'kas-cg-label', textContent: '✨ គំនិតរឿងបន្ថែម (Optional)' }),
    ideaInput,
    el('div', { className: 'kas-cg-row kas-cg-between' }, el('span', { className: 'kas-cg-label-inline', textContent: 'ចំនួនឈុត' }), scenesSel),
    useAiLabel,
    goBtn,
    statusMsg,
    histRow,
    recentBox,
  );

  // --- Helpers ---
  async function api(url, opts = {}) {
    const r = await fetch(url, opts);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
  }

  function renderPillars() {
    pillarBar.replaceChildren(...PILLARS.map(([val, label]) => {
      const b = el('button', {
        type: 'button',
        className: 'kas-cg-pillar' + (pillar === val ? ' is-on' : ''),
        textContent: label,
        onclick: () => { pillar = val; renderPillars(); },
      });
      return b;
    }));
  }

  function renderTrends() {
    trendMeta.textContent = fmtAgo(serverState.trendsUpdatedAt);
    if (selectedTrend) {
      activeTrendRow.hidden = false;
      activeTrendRow.replaceChildren(
        el('span', { textContent: `🎯 Trend កំពុងជ្រើស៖ ${selectedTrend}` }),
        el('button', { type: 'button', className: 'kas-cg-x', textContent: '×', title: 'ដោះជ្រើស', onclick: () => { selectedTrend = ''; renderTrends(); } }),
      );
    } else {
      activeTrendRow.hidden = true;
    }

    const list = Array.isArray(serverState.trends) ? serverState.trends : [];
    if (!list.length) {
      trendChips.replaceChildren(el('p', { className: 'kas-cg-empty', textContent: 'មិនទាន់មាន Trend ទេ — ចុច «ស្វែងរក Trend ថ្មីៗ» ឬបិទភ្ជាប់ Trend ខាងក្រោម។' }));
      return;
    }
    trendChips.replaceChildren(...list.slice(0, 18).map(tr => {
      const isSel = selectedTrend === tr.title;
      const chip = el('div', { className: 'kas-cg-chip' + (isSel ? ' is-on' : '') });
      const pick = el('button', {
        type: 'button',
        className: 'kas-cg-chip-main',
        title: `${tr.platform || 'Trend'} · ${tr.source || ''}${tr.traffic ? ` (${tr.traffic})` : ''}`,
        onclick: () => { selectedTrend = isSel ? '' : tr.title; renderTrends(); },
      },
        el('b', { textContent: tr.manual ? '📌' : (tr.platform || 'Trend') }),
        el('span', { textContent: esc(tr.title) }),
      );
      const del = el('button', {
        type: 'button',
        className: 'kas-cg-chip-del',
        textContent: '×',
        title: 'លុប Trend នេះ',
        onclick: async e => {
          e.stopPropagation();
          try {
            const j = await api(`/api/genres/twenty4/trends/${encodeURIComponent(tr.id)}`, { method: 'DELETE' });
            serverState.trends = j.trends || [];
            if (selectedTrend === tr.title) selectedTrend = '';
            renderTrends();
          } catch (err) {
            statusMsg.textContent = '❌ ' + err.message;
          }
        },
      });
      chip.append(pick, del);
      return chip;
    }));
  }

  function renderPanel() {
    if (!activeGenre) {
      panel.hidden = true;
      return;
    }
    const def = CUSTOM_DEFS.find(d => d.id === activeGenre);
    if (!def) return;

    panel.hidden = false;
    logline.textContent = def.desc;
    headTitle.textContent = `${def.icon} ${def.label}`;

    const aiReady = Boolean(serverState.hasFreeAi);
    enginePill.textContent = aiReady ? '✨ Free AI រួចរាល់' : '⚡ Offline Unique';
    enginePill.classList.toggle('is-ai', aiReady);

    const isCompost = activeGenre === 'compost';
    compostBox.hidden = !isCompost;
    t24Box.hidden = isCompost;
    if (isCompost) {
      if (document.activeElement !== compostNotes) compostNotes.value = serverState.compostNotes || '';
      goBtn.textContent = '🌱 Generate រឿងជីកំប៉ុសថ្មី';
      goBtn.className = 'kas-cg-go is-compost';
      histBadge.textContent = `បានបង្កើត ${kmNum(serverState.compostHistoryCount || 0)} រឿង (មិនជាន់គ្នា)`;
      const rec = serverState.compostRecent || [];
      recentList.replaceChildren(...(rec.length ? rec.map(x => el('li', { textContent: x.title_km })) : [el('li', { textContent: 'មិនទាន់មានប្រវត្តិទេ' })]));
    } else {
      renderPillars();
      renderTrends();
      goBtn.textContent = '📱 Generate រឿង Page Twenty4 ថ្មី';
      goBtn.className = 'kas-cg-go is-twenty4';
      histBadge.textContent = `បានបង្កើត ${kmNum(serverState.twenty4HistoryCount || 0)} រឿង (មិនជាន់គ្នា)`;
      const rec = serverState.twenty4Recent || [];
      recentList.replaceChildren(...(rec.length ? rec.map(x => el('li', { textContent: x.title_km })) : [el('li', { textContent: 'មិនទាន់មានប្រវត្តិទេ' })]));
    }
  }

  function syncGenreButtons() {
    for (const b of genresBox.querySelectorAll('button')) {
      const cid = b.dataset.customGenre;
      if (cid) {
        b.setAttribute('aria-checked', String(cid === activeGenre));
      } else if (activeGenre) {
        b.setAttribute('aria-checked', 'false');
      }
    }
  }

  let mutating = false;
  function ensureButtons() {
    if (mutating) return;
    mutating = true;
    try {
      for (const def of CUSTOM_DEFS) {
        if (genresBox.querySelector(`[data-custom-genre="${def.id}"]`)) continue;
        const b = el('button', {
          type: 'button',
          className: `kas-cg-genre kas-cg-${def.id}`,
          onclick: () => selectCustomGenre(def.id),
        }, el('i', { textContent: def.icon }), def.label);
        b.setAttribute('role', 'radio');
        b.dataset.customGenre = def.id;
        b.setAttribute('aria-checked', String(activeGenre === def.id));
        genresBox.append(b);
      }
      syncGenreButtons();
    } finally {
      mutating = false;
    }
  }

  function selectCustomGenre(id) {
    activeGenre = id;
    statusMsg.textContent = '';
    try { localStorage.setItem(STORAGE_ACTIVE, id); } catch { /* ignore */ }
    syncGenreButtons();
    renderPanel();
    loadState();
  }

  // Clear custom active state if user clicks a built-in genre button
  genresBox.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn || btn.dataset.customGenre) return;
    if (activeGenre) {
      activeGenre = null;
      try { localStorage.removeItem(STORAGE_ACTIVE); } catch { /* ignore */ }
      renderPanel();
    }
  }, true);

  // Re-append custom buttons whenever app.js renderSetup() replaces #genres children
  const mo = new MutationObserver(() => {
    ensureButtons();
    if (activeGenre) {
      const def = CUSTOM_DEFS.find(d => d.id === activeGenre);
      if (def) logline.textContent = def.desc;
    }
  });
  mo.observe(genresBox, { childList: true });

  async function loadState() {
    try {
      serverState = { ...serverState, ...(await api('/api/genres/state')) };
      renderPanel();
    } catch { /* silent on initial boot */ }
  }

  // --- Actions ---
  saveNotesBtn.onclick = async () => {
    saveNotesBtn.disabled = true;
    try {
      const j = await api('/api/genres/compost/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: compostNotes.value }),
      });
      serverState.compostNotes = j.compostNotes || '';
      statusMsg.textContent = '✅ បានរក្សាទុកព័ត៌មាន/គំនិតជីកំប៉ុស!';
    } catch (e) {
      statusMsg.textContent = '❌ ' + e.message;
    } finally {
      saveNotesBtn.disabled = false;
    }
  };

  trendRefreshBtn.onclick = async () => {
    trendRefreshBtn.disabled = true;
    const prev = trendRefreshBtn.textContent;
    trendRefreshBtn.textContent = '⏳ កំពុងទាញ...';
    statusMsg.textContent = '';
    try {
      const j = await api('/api/genres/twenty4/trends/refresh', { method: 'POST' });
      serverState.trends = j.trends || [];
      serverState.trendsUpdatedAt = j.updatedAt || Date.now();
      renderTrends();
      statusMsg.textContent = j.offline
        ? '⚠️ មិនអាចភ្ជាប់អ៊ីនធឺណិត RSS បានទេ — អាចបិទភ្ជាប់ Trend ដោយដៃខាងក្រោម។'
        : `✅ ទាញបាន ${kmNum(serverState.trends.length)} Trend ពី ${kmNum(j.succeededFeeds || 0)} ប្រភព! ចុចលើ Trend ណាមួយដើម្បីជ្រើស។`;
    } catch (e) {
      statusMsg.textContent = '❌ ' + e.message;
    } finally {
      trendRefreshBtn.disabled = false;
      trendRefreshBtn.textContent = prev;
    }
  };

  trendAddBtn.onclick = async () => {
    const text = trendInput.value.trim();
    if (!text) return;
    trendAddBtn.disabled = true;
    try {
      const j = await api('/api/genres/twenty4/trends/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, platform: trendPlatform.value }),
      });
      serverState.trends = j.trends || [];
      trendInput.value = '';
      selectedTrend = text.split(/\r?\n/)[0].trim().slice(0, 140);
      renderTrends();
      statusMsg.textContent = `✅ បានបន្ថែម Trend ថ្មី (${trendPlatform.value}) ហើយជ្រើសរួចរាល់!`;
    } catch (e) {
      statusMsg.textContent = '❌ ' + e.message;
    } finally {
      trendAddBtn.disabled = false;
    }
  };
  trendInput.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); trendAddBtn.click(); } };

  clearHistBtn.onclick = async () => {
    if (!activeGenre) return;
    try {
      await api(`/api/genres/history/${activeGenre}`, { method: 'DELETE' });
      if (activeGenre === 'compost') { serverState.compostHistoryCount = 0; serverState.compostRecent = []; }
      else { serverState.twenty4HistoryCount = 0; serverState.twenty4Recent = []; }
      renderPanel();
      statusMsg.textContent = '🧹 បានសម្អាតប្រវត្តិរឿងរួចរាល់។';
    } catch (e) {
      statusMsg.textContent = '❌ ' + e.message;
    }
  };

  async function runGenerate() {
    if (!activeGenre || busy) return;
    busy = true;
    goBtn.disabled = true;
    const mainGen = $('generate');
    if (mainGen) mainGen.disabled = true;
    const prevText = goBtn.textContent;
    goBtn.textContent = '⏳ កំពុងបង្កើតរឿងថ្មី...';
    statusMsg.textContent = activeGenre === 'compost'
      ? 'កំពុងសរសេររឿងជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យថ្មី...'
      : 'កំពុងបង្កើតរឿង Series Page Twenty4 ថ្មីមិនជាន់គ្នា...';

    try {
      const wantContinue = activeGenre === 'twenty4' && continueChk.checked && Boolean(studioHooks?.getStory?.());
      const payload = {
        genre: activeGenre,
        idea: ideaInput.value.trim(),
        pastedNotes: activeGenre === 'compost' ? compostNotes.value.trim() : '',
        trendTitle: activeGenre === 'twenty4' ? selectedTrend : '',
        pillar: activeGenre === 'twenty4' ? pillar : 'all',
        scenes: Number(scenesSel.value || 6),
        previous: wantContinue ? studioHooks.getStory() : null,
        useAi: useAiChk.checked,
      };
      const j = await api('/api/genres/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!j.story?.scenes?.length) throw new Error('មិនបានបង្កើតឈុតរឿងទេ');

      const engLabel = j.engine === 'free-ai' ? `Free AI (${j.providerUsed || 'AI'})` : 'Offline Unique Engine';
      statusMsg.textContent = `✅ បានបង្កើត «${j.story.title_km}» ដោយ ${engLabel} · សរុប ${kmNum(j.historyCount || 1)} រឿងមិនជាន់គ្នា!`;
      await loadState();

      // Feed JSON cleanly through native app.js pipeline (#pasteOpen / #more -> #aiJson -> #aiPaste)
      const opener = wantContinue && $('more') && !$('more').disabled ? $('more') : $('pasteOpen');
      if (opener) opener.click();
      await new Promise(r => setTimeout(r, 30));
      const pasteTabBtn = [...document.querySelectorAll('#aiTabs button')].find(b => b.textContent.includes('បិទភ្ជាប់'));
      if (pasteTabBtn) pasteTabBtn.click();
      const pasteBox = $('aiJson');
      const pasteBtn = $('aiPaste');
      if (pasteBox && pasteBtn) {
        pasteBox.value = JSON.stringify(j.story, null, 2);
        pasteBox.dispatchEvent(new Event('input', { bubbles: true }));
        if (!pasteBtn.disabled) {
          pasteBtn.click();
        } else {
          statusMsg.textContent = 'បានសរសេរ JSON រួចរាល់ — សូមពិនិត្យក្នុងផ្ទាំង «បិទភ្ជាប់រឿង»។';
        }
      }
    } catch (e) {
      statusMsg.textContent = '❌ ' + (e.message || 'បង្កើតរឿងមិនបាន');
    } finally {
      busy = false;
      goBtn.disabled = false;
      if (mainGen) mainGen.disabled = false;
      goBtn.textContent = prevText;
    }
  }

  goBtn.onclick = runGenerate;

  // Intercept main red "Generate រឿង" button when a custom genre is active
  const mainGen = $('generate');
  if (mainGen) {
    mainGen.addEventListener('click', e => {
      if (!activeGenre) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      runGenerate();
    }, true);
  }

  // Initial mount + restore last selected custom genre if any
  ensureButtons();
  try {
    const saved = localStorage.getItem(STORAGE_ACTIVE);
    if (saved === 'compost' || saved === 'twenty4') {
      activeGenre = saved;
      syncGenreButtons();
      renderPanel();
    }
  } catch { /* ignore */ }
  loadState();
}
