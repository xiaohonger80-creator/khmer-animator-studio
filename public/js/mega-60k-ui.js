// Pro Studio 60,000+ Asset Library & Khmer Proverbs / Hooks / Cliffhangers UI
// Wires mega-60k-catalog.js & khmer-proverbs-pack.js directly into the Web & Desktop App UI
// with live search, category filters, clipboard copy, and 1-click insertion into the active story.
import {
  MEGA_60K_CATEGORIES,
  MEGA_60K_TOTAL,
  getMega60kCategoryItems,
  searchMega60k,
  getMega60kStats,
} from './mega-60k-catalog.js';
import {
  KHMER_PROVERBS,
  COLD_OPEN_HOOKS,
  END_CLIFFHANGERS,
  getProverbForMood,
  getColdOpenHook,
  getEndCliffhanger,
} from './khmer-proverbs-pack.js';
import { SETS } from './places.js';

const $ = id => document.getElementById(id);
const PAGE_SIZE = 48;

let dlg = null;
let hooks = null;
let curTab = 'catalog'; // 'catalog' | 'proverbs'
let curCat = 'ALL';
let curQuery = '';
let pageOffset = 0;
let loadedCount = PAGE_SIZE;

function getStory() {
  return hooks?.getStory?.() || window.studio?.story || null;
}

function getSceneIndex() {
  const s = getStory();
  if (!s?.scenes?.length) return 0;
  const idx = Number(hooks?.getSceneIndex?.());
  if (Number.isFinite(idx) && idx >= 0 && idx < s.scenes.length) return idx;
  return 0;
}

function notify(msg) {
  if (hooks?.notice) hooks.notice(msg);
  else if (typeof window?.studio?.notice === 'function') window.studio.notice(msg);
  const st = $('km60Status');
  if (st) st.textContent = msg;
}

function refreshStoryUi() {
  try { hooks?.edited?.(); } catch { /* ignore */ }
  try { hooks?.renderScript?.(); } catch { /* ignore */ }
  try { hooks?.recompile?.(); } catch { /* ignore */ }
  try { hooks?.drawStrip?.(); } catch { /* ignore */ }
}

function insertBeatAt(sceneIdx, where, { who = 'n', km, en = '', acts = [] }) {
  const story = getStory();
  if (!story?.scenes?.length) {
    notify('⚠ សូមបង្កើតរឿងសិន មុននឹងបញ្ចូលឈុត!');
    return false;
  }
  const safeIdx = Math.max(0, Math.min(story.scenes.length - 1, sceneIdx));
  const sc = story.scenes[safeIdx];
  if (!Array.isArray(sc.beats)) sc.beats = [];
  const nextId = `b_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;
  const beat = {
    id: nextId,
    who,
    km: String(km || '').trim(),
    en: String(en || km || '').trim(),
    acts: Array.isArray(acts) ? acts : [],
  };
  if (where === 'start') sc.beats.unshift(beat);
  else sc.beats.push(beat);
  refreshStoryUi();
  notify(`✅ បានដាក់ចូលឈុតទី ${safeIdx + 1}៖ ${beat.km.slice(0, 48)}`);
  return true;
}

function applyMegaItemToStory(item) {
  const story = getStory();
  if (!story?.scenes?.length) {
    copyText(`${item.id} | ${item.km} (${item.en}) | ref:${item.studioRef}`);
    return;
  }
  const scIdx = getSceneIndex();
  const sc = story.scenes[scIdx];

  if (item.category === 'LOC' && SETS && SETS[item.studioRef]) {
    sc.place = item.studioRef;
    refreshStoryUi();
    notify(`🏛️ បានប្តូរទីតាំងឈុតទី ${scIdx + 1} ទៅ៖ ${item.km} (${item.studioRef})`);
    return;
  }

  const labelKm = {
    CHR: `តួអង្គ ${item.km} បង្ហាញខ្លួនក្នុងឈុត។`,
    OBJ: `វត្ថុពិសេស ${item.km} លេចឡើងនៅទីនេះ។`,
    WPN: `អាវុធ ${item.km} បញ្ចេញពន្លឺយ៉ាងអស្ចារ្យ!`,
    ANM: `សត្វ ${item.km} ចូលមកក្នុងឈុត។`,
    LOC: `បរិយាកាសប្រែទៅជា ${item.km}។`,
    ACT: `សកម្មភាព៖ ${item.km}។`,
    CAM: `មុំកាមេរ៉ា៖ ${item.km}។`,
    VFX: `បែបផែនពន្លឺ៖ ${item.km}។`,
    SFX: `ស្នូរសំឡេង៖ ${item.km}។`,
    STY: `${item.km}។`,
  }[item.category] || item.km;

  insertBeatAt(scIdx, 'end', { who: 'n', km: labelKm, en: `${item.en} (${item.id})` });
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    notify(`📋 បានចម្លង៖ ${text.slice(0, 48)}`);
  } catch {
    notify(`ℹ️ ${text.slice(0, 64)}`);
  }
}

function catIcon(code) {
  return MEGA_60K_CATEGORIES.find(c => c.code === code)?.icon || '✨';
}

function renderCatalogGrid() {
  const grid = $('km60Grid');
  const foot = $('km60Count');
  const moreBtn = $('km60More');
  if (!grid) return;

  let items = [];
  let hasMore = false;

  if (curQuery.trim()) {
    const cap = Math.min(500, loadedCount);
    const hits = searchMega60k({ category: curCat, query: curQuery, limit: cap + 1 });
    hasMore = hits.length > cap && cap < 500;
    items = hits.slice(0, cap);
    if (foot) foot.textContent = `រកឃើញ ${items.length.toLocaleString()}${hasMore ? '+' : ''} លទ្ធផល (ស្វែងរកក្នុង 60,000 មុខ)`;
  } else if (curCat === 'ALL') {
    const per = Math.max(4, Math.ceil(loadedCount / MEGA_60K_CATEGORIES.length));
    for (const c of MEGA_60K_CATEGORIES) {
      items.push(...getMega60kCategoryItems(c.code, pageOffset, per));
    }
    items = items.slice(0, loadedCount);
    hasMore = loadedCount < 500;
    const stats = getMega60kStats();
    if (foot) foot.textContent = `បង្ហាញ ${items.length.toLocaleString()} / ${stats.total.toLocaleString()} មុខ (10 ប្រភេទ × 6,000)`;
  } else {
    items = getMega60kCategoryItems(curCat, 0, loadedCount);
    hasMore = loadedCount < 6000;
    if (foot) foot.textContent = `បង្ហាញ ${items.length.toLocaleString()} / 6,000 មុខ (${curCat})`;
  }

  if (moreBtn) moreBtn.hidden = !hasMore;

  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'hint';
    empty.style.gridColumn = '1 / -1';
    empty.style.padding = '24px';
    empty.style.textAlign = 'center';
    empty.textContent = 'រកមិនឃើញលទ្ធផលត្រូវនឹងពាក្យស្វែងរកទេ។ សាកល្បងពាក្យខ្មែរ ឬអង់គ្លេសផ្សេង!';
    grid.replaceChildren(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const it of items) {
    const card = document.createElement('div');
    card.className = 'km60-card';

    const top = document.createElement('div');
    top.className = 'km60-card-top';
    const idBadge = document.createElement('span');
    idBadge.className = 'km60-id';
    idBadge.textContent = `${catIcon(it.category)} ${it.id}`;
    const refBadge = document.createElement('span');
    refBadge.className = 'km60-ref';
    refBadge.title = `studioRef: ${it.studioRef}`;
    refBadge.textContent = it.studioRef;
    top.append(idBadge, refBadge);

    const kmEl = document.createElement('div');
    kmEl.className = 'km60-km';
    kmEl.textContent = it.km;
    const enEl = document.createElement('div');
    enEl.className = 'km60-en';
    enEl.textContent = it.en;

    const acts = document.createElement('div');
    acts.className = 'km60-acts';
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'gold';
    addBtn.textContent = it.category === 'LOC' ? '🏛️ ដាក់ទីតាំង' : '＋ ដាក់ចូលរឿង';
    addBtn.onclick = () => applyMegaItemToStory(it);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = '📋 ចម្លង';
    copyBtn.onclick = () => copyText(`${it.id} | ${it.km} | ${it.en} | ref:${it.studioRef}`);

    acts.append(addBtn, copyBtn);
    card.append(top, kmEl, enEl, acts);
    frag.append(card);
  }
  grid.replaceChildren(frag);
}

function renderProverbsGrid() {
  const grid = $('km60Grid');
  const foot = $('km60Count');
  const moreBtn = $('km60More');
  if (!grid) return;
  if (moreBtn) moreBtn.hidden = true;

  const q = curQuery.trim().toLowerCase();
  const frag = document.createDocumentFragment();
  let count = 0;

  const addSection = (title, rows, kind) => {
    const filtered = q
      ? rows.filter(r => r.km.toLowerCase().includes(q) || r.en.toLowerCase().includes(q) || (r.mood || r.genre || '').toLowerCase().includes(q))
      : rows;
    if (!filtered.length) return;
    const hdr = document.createElement('div');
    hdr.style.cssText = 'grid-column:1/-1;font-weight:700;color:#ffe07d;padding:6px 2px 2px;border-bottom:1px solid rgba(255,255,255,.08);font-size:13px;';
    hdr.textContent = `${title} (${filtered.length})`;
    frag.append(hdr);

    for (const row of filtered) {
      count++;
      const card = document.createElement('div');
      card.className = 'km60-card';

      const top = document.createElement('div');
      top.className = 'km60-card-top';
      const tag = document.createElement('span');
      tag.className = 'km60-id';
      tag.textContent = kind === 'hook' ? `🔥 ${row.genre}` : kind === 'cliff' ? `🎬 ${row.mood}` : `💎 ${row.mood}`;
      top.append(tag);

      const kmEl = document.createElement('div');
      kmEl.className = 'km60-km';
      kmEl.textContent = row.km;
      const enEl = document.createElement('div');
      enEl.className = 'km60-en';
      enEl.textContent = row.en;

      const acts = document.createElement('div');
      acts.className = 'km60-acts';
      if (kind === 'hook') {
        const bStart = document.createElement('button');
        bStart.type = 'button';
        bStart.className = 'gold';
        bStart.textContent = '⬆ ដាក់ដើមរឿង';
        bStart.onclick = () => insertBeatAt(0, 'start', { who: 'n', km: row.km, en: row.en });
        acts.append(bStart);
      } else {
        const bEnd = document.createElement('button');
        bEnd.type = 'button';
        bEnd.className = 'gold';
        bEnd.textContent = '⬇ ដាក់ចុងរឿង';
        bEnd.onclick = () => {
          const st = getStory();
          const last = Math.max(0, (st?.scenes?.length || 1) - 1);
          insertBeatAt(last, 'end', { who: 'n', km: row.km, en: row.en });
        };
        acts.append(bEnd);
      }

      const bCopy = document.createElement('button');
      bCopy.type = 'button';
      bCopy.textContent = '📋 ចម្លង';
      bCopy.onclick = () => copyText(`${row.km}\n${row.en}`);
      acts.append(bCopy);

      card.append(top, kmEl, enEl, acts);
      frag.append(card);
    }
  };

  addSection('🔥 Cold-Open Hooks (ទាក់ទាញ ៣ វិនាទីដំបូង)', COLD_OPEN_HOOKS, 'hook');
  addSection('💎 សុភាសិតខ្មែរពិត (Khmer Proverbs)', KHMER_PROVERBS, 'proverb');
  addSection('🎬 End Cliffhangers (ទាក់អ្នកមើលតាមដានភាគ ២)', END_CLIFFHANGERS, 'cliff');

  grid.replaceChildren(frag);
  if (foot) foot.textContent = `សរុប ${count} ឃ្លា (Hooks 6 · សុភាសិត 15 · Cliffhangers 4)`;
}

function renderActiveTab() {
  const catsBar = $('km60Cats');
  const quickBar = $('km60Quick');
  if (catsBar) catsBar.hidden = curTab !== 'catalog';
  if (quickBar) quickBar.hidden = curTab !== 'proverbs';
  for (const btn of dlg.querySelectorAll('.km60-tab')) {
    btn.classList.toggle('on', btn.dataset.tab === curTab);
  }
  if (curTab === 'catalog') renderCatalogGrid();
  else renderProverbsGrid();
}

function ensureDialog() {
  if (dlg) return dlg;
  dlg = document.createElement('dialog');
  dlg.id = 'kasMega60kDlg';
  dlg.innerHTML = `
    <div class="km60-head">
      <h2>📚 Studio Library 60,000+ & សុភាសិតខ្មែរ</h2>
      <button type="button" id="km60Close" class="plain">បិទ</button>
    </div>
    <div class="km60-tabs">
      <button type="button" class="km60-tab on" data-tab="catalog">📚 បណ្ណាល័យ 60,000+ (10 ប្រភេទ)</button>
      <button type="button" class="km60-tab" data-tab="proverbs">📜 Hooks · សុភាសិតខ្មែរ · Cliffhangers</button>
    </div>
    <div class="km60-toolbar">
      <input type="search" id="km60Search" placeholder="ស្វែងរកខ្មែរ / English / ID (ឧ. អង្គរ, នាគ, M60_WPN_0001)...">
      <div id="km60Quick" style="display:flex;gap:6px;flex-wrap:wrap;" hidden>
        <button type="button" id="km60AutoHook" class="red">⚡ Hook ដើមរឿង</button>
        <button type="button" id="km60AutoProv" class="gold">💎 សុភាសិតចុងរឿង</button>
        <button type="button" id="km60AutoCliff">🎬 Cliffhanger</button>
      </div>
    </div>
    <div id="km60Cats" class="km60-cats"></div>
    <div id="km60Grid" class="km60-grid"></div>
    <div class="km60-foot">
      <span id="km60Count">${MEGA_60K_TOTAL.toLocaleString()} មុខ</span>
      <span id="km60Status" style="color:#ffe07d;"></span>
      <button type="button" id="km60More">ផ្ទុកបន្ថែម +${PAGE_SIZE}</button>
    </div>
  `;
  document.body.append(dlg);

  const catsBar = $('km60Cats');
  const allChip = document.createElement('button');
  allChip.type = 'button';
  allChip.className = 'km60-chip on';
  allChip.dataset.cat = 'ALL';
  allChip.textContent = '🌐 ទាំងអស់ 60K';
  catsBar.append(allChip);
  for (const c of MEGA_60K_CATEGORIES) {
    const ch = document.createElement('button');
    ch.type = 'button';
    ch.className = 'km60-chip';
    ch.dataset.cat = c.code;
    ch.textContent = `${c.icon} ${c.km}`;
    catsBar.append(ch);
  }

  catsBar.onclick = e => {
    const btn = e.target.closest('.km60-chip');
    if (!btn) return;
    curCat = btn.dataset.cat;
    loadedCount = PAGE_SIZE;
    for (const c of catsBar.querySelectorAll('.km60-chip')) c.classList.toggle('on', c === btn);
    renderCatalogGrid();
  };

  for (const btn of dlg.querySelectorAll('.km60-tab')) {
    btn.onclick = () => {
      curTab = btn.dataset.tab;
      renderActiveTab();
    };
  }

  $('km60Search').oninput = e => {
    curQuery = e.target.value || '';
    loadedCount = PAGE_SIZE;
    renderActiveTab();
  };

  $('km60More').onclick = () => {
    loadedCount += PAGE_SIZE;
    renderCatalogGrid();
  };

  $('km60AutoHook').onclick = () => {
    const st = getStory();
    const h = getColdOpenHook(st?.genre || 'comedy', Math.floor(Math.random() * 6));
    insertBeatAt(0, 'start', { who: 'n', km: h.km, en: h.en });
  };
  $('km60AutoProv').onclick = () => {
    const st = getStory();
    const last = Math.max(0, (st?.scenes?.length || 1) - 1);
    const mood = st?.scenes?.[last]?.mood || 'calm';
    const p = getProverbForMood(mood, Math.floor(Math.random() * 5));
    insertBeatAt(last, 'end', { who: 'n', km: p.km, en: p.en });
  };
  $('km60AutoCliff').onclick = () => {
    const st = getStory();
    const last = Math.max(0, (st?.scenes?.length || 1) - 1);
    const mood = st?.scenes?.[last]?.mood || 'tense';
    const c = getEndCliffhanger(mood, Math.floor(Math.random() * 4));
    insertBeatAt(last, 'end', { who: 'n', km: c.km, en: c.en });
  };

  $('km60Close').onclick = () => dlg.close();
  return dlg;
}

export function openMega60kLibrary(tab = 'catalog') {
  curTab = tab === 'proverbs' ? 'proverbs' : 'catalog';
  const d = ensureDialog();
  renderActiveTab();
  if (!d.open) d.showModal();
}

export function initMega60kUi(studioHooks) {
  hooks = studioHooks || null;
  if (typeof document === 'undefined') return;

  const actions = document.querySelector('header .top-actions');
  if (actions && !$('kasMega60kBtn')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'kasMega60kBtn';
    btn.textContent = '📚 60K+';
    btn.title = 'បើកបណ្ណាល័យ 60,000+ មុខ និងសុភាសិតខ្មែរ';
    btn.onclick = () => openMega60kLibrary('catalog');
    const thumbBtn = $('thumb');
    if (thumbBtn && thumbBtn.parentNode === actions) actions.insertBefore(btn, thumbBtn);
    else actions.append(btn);
  }

  if (typeof window !== 'undefined' && window.studio) {
    window.studio.openMega60kLibrary = openMega60kLibrary;
    window.studio.proverbs = {
      KHMER_PROVERBS,
      COLD_OPEN_HOOKS,
      END_CLIFFHANGERS,
      getProverbForMood,
      getColdOpenHook,
      getEndCliffhanger,
    };
  }
}
