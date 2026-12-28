// Interactive Searchable World Library UI (10,000+ New Assets + Core Assets).
// Supports Khmer/English search, Realm/Faction filters, live 2D canvas thumbnails,
// pagination (fast on 10,419+ items), Random picker, and 1-click Apply to current scene/character/prop.
import {
  WORLD_PLACES_LIST, WORLD_CHARS_LIST, WORLD_ANIMALS_LIST, WORLD_OBJECTS_LIST, WORLD_COUNTS,
} from './world-pack-data.js';
import { drawWorldPlacePreview } from './world-pack-places.js';
import { drawWorldPropPreview } from './world-pack-props.js';
import { drawActor, poseAt } from './rig.js';
import { PLACES, LOOKS, PROPS } from './catalog.js';
import { installWorldPack } from './world-pack-init.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);

const CATEGORIES = [
  ['all', '🌐 ទាំងអស់'],
  ['human', '🧑 មនុស្ស'],
  ['demon', '👹 បិសាច'],
  ['angel', '👼 ទេវតា'],
  ['robot', '🤖 មនុស្សយន្ត'],
  ['animal', '🐉 សត្វ'],
  ['object', '✨ វត្ថុ'],
  ['underground', '⛏️ ក្រោមដី'],
  ['land_kh', '🇰🇭 ខ្មែរ'],
  ['land_world', '🌍 បរទេស'],
  ['sky', '☁️ លើមេឃ'],
];

const ALL_ITEMS = [
  ...WORLD_PLACES_LIST.map(p => ({ ...p, _kind: 'place', _cat: p.realm })),
  ...WORLD_CHARS_LIST.map(c => ({ ...c, _kind: 'char', _cat: c.faction })),
  ...WORLD_ANIMALS_LIST.map(a => ({ ...a, _kind: 'animal', _cat: 'animal' })),
  ...WORLD_OBJECTS_LIST.map(o => ({ ...o, _kind: 'object', _cat: 'object' })),
];

const PAGE_SIZE = 24;
let installed = false;
let modal = null;
let activeCat = 'all';
let query = '';
let page = 0;
let selected = null;
let hooks = null;

function injectStyles() {
  if ($('kasWorldPackCss')) return;
  const st = document.createElement('style');
  st.id = 'kasWorldPackCss';
  st.textContent = `
    #kasWorldBox { width: min(1040px, 95vw); max-height: 90vh; padding: 0; border-radius: 16px; border: 1px solid #3c4660; background: #101628; color: #eef3fb; }
    .kwp-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; border-bottom: 1px solid #28324c; background: #161f38; }
    .kwp-head h3 { margin: 0; font-size: 16px; color: #ffe47a; }
    .kwp-body { padding: 12px 16px; display: grid; gap: 10px; max-height: calc(90vh - 64px); overflow: auto; }
    .kwp-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    .kwp-tab { padding: 5px 10px; border-radius: 999px; border: 1px solid #344060; background: #18223d; color: #d8e2f8; font-size: 12px; cursor: pointer; }
    .kwp-tab.is-on { background: #e8b63a; color: #1a1622; border-color: #ffe280; font-weight: 700; }
    .kwp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 9px; }
    .kwp-card { border: 1px solid #2b3552; border-radius: 11px; background: #161e34; padding: 6px; cursor: pointer; display: flex; flex-direction: column; gap: 4px; align-items: center; transition: border-color .15s, transform .12s; }
    .kwp-card:hover { border-color: #f4c852; transform: translateY(-1px); }
    .kwp-card.is-sel { border-color: #38bdf8; box-shadow: 0 0 0 2px rgba(56,189,248,.35); }
    .kwp-card canvas { width: 100%; height: 84px; border-radius: 7px; background: #0d1222; }
    .kwp-name { font-size: 11.5px; text-align: center; line-height: 1.3; color: #f0f4fc; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .kwp-sub { font-size: 10px; color: #94a3b8; }
    .kwp-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; border-top: 1px solid #28324c; padding-top: 10px; }
    .kwp-apply { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 8px 10px; border-radius: 10px; background: #18233e; border: 1px solid #30426a; }
    .kwp-apply canvas { width: 140px; height: 96px; border-radius: 8px; background: #0c1222; }
  `;
  document.head.append(st);
}

function drawThumbItem(cv, item, t = 0.6) {
  if (item._kind === 'place') {
    drawWorldPlacePreview(cv, item, item.timeHint || 'day', t);
    return;
  }
  if (item._kind === 'char') {
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    const g = ctx.createLinearGradient(0, 0, 0, cv.height);
    g.addColorStop(0, '#182442'); g.addColorStop(1, '#263458');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.save();
    ctx.translate(cv.width * 0.5, cv.height * 0.9);
    const sc = Math.min(0.46, 0.48 / Math.max(0.75, item.scale || 1));
    drawActor(ctx, { pose: poseAt('wave', t), look: item.key, dir: 1, scale: sc, emo: 'happy', mouth: 0.15, t, seed: 3 });
    ctx.restore();
    return;
  }
  drawWorldPropPreview(cv, item, t);
}

function getFiltered() {
  const q = query.trim().toLowerCase();
  return ALL_ITEMS.filter(item => {
    if (activeCat !== 'all' && item._cat !== activeCat) return false;
    if (!q) return true;
    return item.km.toLowerCase().includes(q) || item.en.toLowerCase().includes(q) || item.key.toLowerCase().includes(q);
  });
}

function applySelectedToStory(item) {
  if (!item || !hooks?.getStory) return;
  const story = hooks.getStory();
  if (!story) { hooks.notice?.('សូមបង្កើត ឬបើករឿងសិន!'); return; }
  const idx = Math.max(0, hooks.getSceneIndex?.() || 0);
  const scene = story.scenes?.[idx];
  if (item._kind === 'place') {
    if (!scene) return;
    scene.place = item.key;
    hooks.edited?.(); hooks.renderScript?.(); hooks.recompile?.(); hooks.paint?.(); hooks.drawStrip?.();
    hooks.notice?.(`✅ បានប្តូរទីតាំងឈុតទី ${kmNum(idx + 1)} ទៅ៖ ${item.km}`);
    return;
  }
  if (item._kind === 'char') {
    const roleSel = $('kwpRoleSel')?.value || 'h';
    if (story.cast?.[roleSel]) {
      story.cast[roleSel].look = item.key;
      story.cast[roleSel].gender = item.gender || story.cast[roleSel].gender;
    } else if (story.cast) {
      story.cast[roleSel] = { name: { km: item.km, en: item.en }, gender: item.gender || 'm', look: item.key };
    }
    hooks.edited?.(); hooks.renderScript?.(); hooks.recompile?.(); hooks.paint?.(); hooks.drawStrip?.();
    hooks.notice?.(`✅ បានដាក់តួអង្គ «${item.km}» ទៅតួនាទី ${roleSel.toUpperCase()}`);
    return;
  }
  if (scene) {
    scene.props = Array.isArray(scene.props) ? scene.props : [];
    const x = scene.props.length % 2 === 0 ? 0.65 : -0.65;
    scene.props.push({ name: item.key, x });
    hooks.edited?.(); hooks.renderScript?.(); hooks.recompile?.(); hooks.paint?.(); hooks.drawStrip?.();
    hooks.notice?.(`✅ បានបន្ថែម «${item.km}» ចូលឈុតទី ${kmNum(idx + 1)}`);
  }
}

function renderModal() {
  if (!modal) return;
  const list = getFiltered();
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  page = Math.min(Math.max(0, page), totalPages - 1);
  const slice = list.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  $('kwpStats').textContent = `សរុប ${kmNum(Object.keys(PLACES).length)} ទីតាំង · ${kmNum(LOOKS.length)} តួអង្គ · ${kmNum(PROPS.length)} សត្វ & វត្ថុ (+${kmNum(WORLD_COUNTS.totalNew)} ថ្មី)`;

  const tabs = $('kwpTabs');
  tabs.replaceChildren(...CATEGORIES.map(([id, label]) => el('button', {
    type: 'button',
    className: `kwp-tab ${activeCat === id ? 'is-on' : ''}`,
    textContent: label,
    onclick: () => { activeCat = id; page = 0; renderModal(); },
  })));

  const grid = $('kwpGrid');
  grid.replaceChildren(...slice.map(item => {
    const cv = document.createElement('canvas');
    cv.width = 220; cv.height = 132;
    drawThumbItem(cv, item);
    return el('button', {
      type: 'button',
      className: `kwp-card ${selected?.key === item.key ? 'is-sel' : ''}`,
      onclick: () => { selected = item; renderSelected(); renderModal(); },
    },
      cv,
      el('div', { className: 'kwp-name', textContent: item.km, title: `${item.km} (${item.en})` }),
      el('div', { className: 'kwp-sub', textContent: item.en }),
    );
  }));

  $('kwpPageInfo').textContent = `ទំព័រ ${kmNum(page + 1)} / ${kmNum(totalPages)} (${kmNum(list.length)} ធាតុ)`;
  $('kwpPrev').disabled = page <= 0;
  $('kwpNext').disabled = page >= totalPages - 1;
}

function renderSelected() {
  const box = $('kwpSelected');
  if (!selected) { box.hidden = true; return; }
  box.hidden = false;
  const cv = $('kwpSelCanvas');
  cv.width = 260; cv.height = 176;
  drawThumbItem(cv, selected, 0.9);
  $('kwpSelName').textContent = `${selected.km} (${selected.en})`;
  $('kwpSelKey').textContent = `ID: ${selected.key}`;
  const isChar = selected._kind === 'char';
  $('kwpRoleWrap').hidden = !isChar;
  const btn = $('kwpApplyBtn');
  btn.textContent = selected._kind === 'place' ? '🖼️ ដាក់ជាទីតាំងឈុតនេះ'
    : selected._kind === 'char' ? '🎭 ដាក់តួអង្គនេះចូលរឿង'
    : '✨ បន្ថែមចូលឈុតនេះ';
}

export function openWorldLibrary() {
  installWorldPack();
  injectStyles();
  if (!modal) {
    modal = el('dialog', { id: 'kasWorldBox' });
    modal.innerHTML = `
      <div class="kwp-head">
        <div>
          <h3>🌍 បណ្ណាល័យពិភពលោក ១០,០០០+ (តួ · ទីតាំង · សត្វ · វត្ថុ)</h3>
          <div id="kwpStats" style="font-size:11px;color:#94a3b8;margin-top:2px;"></div>
        </div>
        <button type="button" id="kwpClose" class="plain">បិទ</button>
      </div>
      <div class="kwp-body">
        <div style="display:flex;gap:8px;align-items:center;">
          <input type="search" id="kwpSearch" placeholder="🔍 ស្វែងរក (ខ្មែរ/English) ឧ. បិសាច, ទេវតា, មនុស្សយន្ត, អង្គរ, តូក្យូ, dragon, heaven..." style="flex:1;padding:8px 11px;border-radius:8px;border:1px solid #344060;background:#0d1326;color:#fff;">
          <button type="button" id="kwpRandBtn" title="ជ្រើសធាតុចៃដន្យពីបញ្ជីបច្ចុប្បន្ន" style="padding:8px 12px;border-radius:8px;border:1px solid #f4c852;background:#262040;color:#ffe47a;cursor:pointer;white-space:nowrap;">🎲 ចៃដន្យ</button>
        </div>
        <div id="kwpTabs" class="kwp-tabs"></div>
        <div id="kwpSelected" class="kwp-apply" hidden>
          <canvas id="kwpSelCanvas"></canvas>
          <div style="flex:1;min-width:180px;display:grid;gap:4px;">
            <strong id="kwpSelName" style="font-size:13.5px;color:#ffe47a;"></strong>
            <span id="kwpSelKey" style="font-size:11px;color:#94a3b8;"></span>
            <label id="kwpRoleWrap" style="font-size:12px;" hidden>តួនាទី៖
              <select id="kwpRoleSel" style="margin-left:6px;padding:3px 6px;border-radius:6px;background:#0d1326;color:#fff;border:1px solid #344060;">
                <option value="h">H (តួឯក)</option>
                <option value="f">F (មិត្ត)</option>
                <option value="e">E (ចាស់ទុំ)</option>
                <option value="x">X (ភ្ញៀវ)</option>
                <option value="a">A (តួបន្ថែម)</option>
                <option value="b">B (តួបន្ថែម)</option>
              </select>
            </label>
          </div>
          <button type="button" id="kwpApplyBtn" class="gold"></button>
        </div>
        <div id="kwpGrid" class="kwp-grid"></div>
        <div class="kwp-foot">
          <button type="button" id="kwpPrev">⬅ មុន</button>
          <span id="kwpPageInfo" style="font-size:12px;color:#cbd5e1;"></span>
          <button type="button" id="kwpNext">បន្ទាប់ ➡</button>
        </div>
      </div>
    `;
    document.body.append(modal);
    $('kwpClose').onclick = () => modal.close();
    $('kwpPrev').onclick = () => { page--; renderModal(); };
    $('kwpNext').onclick = () => { page++; renderModal(); };
    $('kwpApplyBtn').onclick = () => applySelectedToStory(selected);
    $('kwpRandBtn').onclick = () => {
      const list = getFiltered();
      if (!list.length) return;
      const idx = Math.floor(Math.random() * list.length);
      selected = list[idx];
      page = Math.floor(idx / PAGE_SIZE);
      renderSelected();
      renderModal();
    };
    let timer = null;
    $('kwpSearch').oninput = e => {
      clearTimeout(timer);
      timer = setTimeout(() => { query = e.target.value; page = 0; renderModal(); }, 160);
    };
  }
  renderModal();
  renderSelected();
  if (!modal.open) modal.showModal();
}

export function initWorldPackUi(studioHooks) {
  hooks = studioHooks;
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const topActions = document.querySelector('header .top-actions');
  if (topActions && !$('kasWorldBtn')) {
    const btn = el('button', {
      id: 'kasWorldBtn',
      type: 'button',
      textContent: '🌍 ១០,០០០+',
      title: 'បណ្ណាល័យទីតាំង ១,២០០+ · តួអង្គ ៤,២០០+ · សត្វ ១,៨០០+ · វត្ថុ ២,៨០០+ (បិសាច/ទេវតា/មនុស្សយន្ត/ក្រោមដី/លើមេឃ/ខ្មែរ/បរទេស)',
      onclick: () => openWorldLibrary(),
    });
    const libBtn = $('kasLibBtn') || $('open');
    if (libBtn) libBtn.before(btn);
    else topActions.prepend(btn);
  }
}
