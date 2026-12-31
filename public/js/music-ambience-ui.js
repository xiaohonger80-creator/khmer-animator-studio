// 1,000-Sound Music & Ambience Library Browser UI
// Search, filter by 10 categories (Horror, Happy, Battle, Sad, Mystery, Nature, Scary, Battle Amb, Village/City, Fantasy/Sci-Fi),
// live WebAudio audition, lock globally, override per scene, and toggle Auto-Match.
import {
  SOUND_LIBRARY,
  MUSIC_LIBRARY,
  AMBIENCE_LIBRARY,
  SOUND_CATEGORIES,
  searchSoundLibrary,
  getSoundLibraryPrefs,
  setSoundLibraryPrefs,
  setSceneSoundOverride,
  matchSoundPairForSegment,
  playLibraryPreview,
  stopLibraryPreview,
  getPreviewingSoundId,
} from './music-ambience-library.js';
import {
  KHMER_ANCIENT_SFX_LIST,
  KHMER_ANCIENT_PACK,
  KHMER_ANCIENT_MUSIC,
  KHMER_ANCIENT_AMBIENCE,
  KHMER_ANCIENT_CATEGORIES,
  searchKhmerAncientPack,
  getKhmerAncientPrefs,
  setKhmerAncientPrefs,
  setAncientSceneOverride,
  matchKhmerAncientForSegment,
  playKhmerAncientPreview,
  playKhmerAncientSfxPreview,
  stopKhmerAncientPreview,
  getPreviewingKhmerAncientId,
} from './khmer-ancient-audio.js';

let modalEl = null;
let curTab = 'library'; // 'library' (1,000) | 'ancient' (240 + 28 solo Khmer instruments)
let curCat = 'all';
let curKind = 'all';
let curQuery = '';
let pageLimit = 60;
let studioRef = null;

function stopAllPreviews() {
  stopLibraryPreview();
  stopKhmerAncientPreview();
}

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById('kasSoundLibStyles')) return;
  const s = document.createElement('style');
  s.id = 'kasSoundLibStyles';
  s.textContent = `
    #kasSoundLibBtn {
      border: 1px solid rgba(255,214,68,.42);
      border-radius: 9px;
      background: linear-gradient(135deg,#1d2238,#2b1e3d);
      color: #ffe993;
      font-size: 12px;
      font-weight: 700;
      padding: 6px 10px;
      cursor: pointer;
      font-family: inherit;
      white-space: nowrap;
    }
    #kasSoundLibBtn:hover { filter: brightness(1.12); }
    #kasSoundLibModal {
      position: fixed; inset: 0; z-index: 1260;
      background: rgba(6,8,16,.78);
      display: flex; align-items: center; justify-content: center; padding: 14px;
    }
    #kasSoundLibModal[hidden] { display: none; }
    .ksl-box {
      width: min(980px, 100%); max-height: 88vh;
      display: flex; flex-direction: column;
      background: #171a29; border: 1px solid rgba(255,214,68,.35);
      border-radius: 16px; color: #f4f1ea; overflow: hidden;
      box-shadow: 0 18px 60px rgba(0,0,0,.6);
    }
    .ksl-head {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 13px 16px; border-bottom: 1px solid rgba(255,255,255,.09);
      background: linear-gradient(90deg,#1d2238,#2b1c36);
    }
    .ksl-head h3 { margin: 0; font-size: 15px; color: #ffe47d; }
    .ksl-tabs {
      display: flex; gap: 6px; padding: 8px 16px; background: #121523;
      border-bottom: 1px solid rgba(255,255,255,.08);
    }
    .ksl-tab {
      padding: 6px 12px; border-radius: 9px; font-size: 12px; font-weight: 700; cursor: pointer;
      border: 1px solid rgba(255,255,255,.15); background: #1c2034; color: #cfd6eb; font-family: inherit;
    }
    .ksl-tab.on {
      background: linear-gradient(135deg,#d99a26,#a8551f); color: #fff8e6; border-color: #ffd666;
    }
    .ksl-ctrl {
      padding: 10px 16px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
      border-bottom: 1px solid rgba(255,255,255,.07); background: #141724;
    }
    .ksl-ctrl input[type="search"] {
      flex: 1 1 210px; padding: 7px 11px; border-radius: 9px;
      border: 1px solid rgba(255,255,255,.16); background: #0f1220; color: #fff; font-family: inherit;
    }
    .ksl-cats {
      display: flex; flex-wrap: wrap; gap: 5px; padding: 8px 16px;
      border-bottom: 1px solid rgba(255,255,255,.06); background: #151828;
    }
    .ksl-chip {
      padding: 4px 9px; border-radius: 999px; font-size: 11px; cursor: pointer;
      border: 1px solid rgba(255,255,255,.14); background: #1e2337; color: #dfe4f3; font-family: inherit;
    }
    .ksl-chip.on { background: #e8b83a; color: #191306; border-color: #f6d365; font-weight: 700; }
    .ksl-list {
      flex: 1; overflow-y: auto; padding: 10px 16px;
      display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 8px;
    }
    .ksl-card {
      background: #1d2133; border: 1px solid rgba(255,255,255,.09);
      border-radius: 11px; padding: 9px 10px; display: flex; flex-direction: column; gap: 6px;
    }
    .ksl-card.locked { border-color: #f3c94b; background: #26231a; }
    .ksl-title { font-size: 12.5px; font-weight: 700; color: #fff; line-height: 1.35; }
    .ksl-meta { font-size: 10.5px; color: #a9b2c8; display: flex; justify-content: space-between; gap: 6px; }
    .ksl-actions { display: flex; gap: 5px; flex-wrap: wrap; }
    .ksl-actions button, .ksl-btn {
      font-size: 11px; padding: 4px 8px; border-radius: 7px; cursor: pointer;
      border: 1px solid rgba(255,255,255,.16); background: #282e47; color: #eef2ff; font-family: inherit;
    }
    .ksl-actions button.play { background: #235347; border-color: #4cc99c; color: #dcfff0; }
    .ksl-actions button.stop { background: #6b242c; border-color: #ff6b7b; color: #ffebee; }
    .ksl-actions button.pin { background: #3f3318; border-color: #e8b83a; color: #ffe788; }
    .ksl-foot {
      padding: 8px 16px; border-top: 1px solid rgba(255,255,255,.08);
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      font-size: 11.5px; color: #b7c0d6; background: #141724;
    }
    .ksl-cur { font-size: 11px; color: #8ce5c3; padding: 6px 16px; background: #121d21; border-bottom: 1px solid rgba(255,255,255,.06); }
  `;
  document.head.appendChild(s);
}

function activeSceneIndex() {
  const s = studioRef || (typeof window !== 'undefined' ? window.studio : null);
  const idx = s?.getCurScene?.() ?? (typeof window !== 'undefined' ? window.__KAS_CUR_SCENE__ : -1);
  return typeof idx === 'number' && idx >= 0 ? idx : 0;
}

function renderCats() {
  if (!modalEl) return;
  const catsEl = modalEl.querySelector('.ksl-cats');
  catsEl.replaceChildren();
  const isAnc = curTab === 'ancient';
  const allBtn = document.createElement('button');
  allBtn.className = 'ksl-chip' + (curCat === 'all' ? ' on' : '');
  allBtn.textContent = isAnc ? `🏛️ ទាំងអស់ (${KHMER_ANCIENT_PACK.length})` : '🌐 ទាំងអស់ (1000)';
  allBtn.dataset.cat = 'all';
  catsEl.appendChild(allBtn);
  const srcCats = isAnc ? KHMER_ANCIENT_CATEGORIES : SOUND_CATEGORIES;
  const perCount = isAnc ? 20 : 100;
  for (const c of srcCats) {
    const b = document.createElement('button');
    b.className = 'ksl-chip' + (curCat === c.key ? ' on' : '');
    b.dataset.cat = c.key;
    b.textContent = `${c.icon} ${c.km} (${perCount})`;
    catsEl.appendChild(b);
  }
  const kindSel = modalEl.querySelector('.ksl-kind');
  if (isAnc) {
    kindSel.innerHTML = `
      <option value="all">ទាំងអស់ (${KHMER_ANCIENT_PACK.length})</option>
      <option value="music">🎵 ភ្លេងក្រុមបុរាណ (${KHMER_ANCIENT_MUSIC.length})</option>
      <option value="ambience">🛕 បរិយាកាសវត្ត/ប្រាសាទ (${KHMER_ANCIENT_AMBIENCE.length})</option>
      <option value="sfx">🥁 ឧបករណ៍ទោល SFX (${KHMER_ANCIENT_SFX_LIST.length})</option>
    `;
  } else {
    kindSel.innerHTML = `
      <option value="all">ទាំងអស់ (១,០០០)</option>
      <option value="music">🎵 ភ្លេង BGM (៥០០)</option>
      <option value="ambience">🌿 បរិយាកាស (៥០០)</option>
    `;
  }
  kindSel.value = curKind;
}

function renderList() {
  if (!modalEl) return;
  const isAnc = curTab === 'ancient';
  const prefs = isAnc ? getKhmerAncientPrefs() : getSoundLibraryPrefs();
  const listEl = modalEl.querySelector('.ksl-list');
  const countEl = modalEl.querySelector('.ksl-count');
  const curEl = modalEl.querySelector('.ksl-cur');
  const loadMoreBtn = modalEl.querySelector('.ksl-more');

  const s = studioRef || (typeof window !== 'undefined' ? window.studio : null);
  const tl = s?.tl;
  const scIdx = activeSceneIndex();
  const seg = tl?.segs?.find(x => x.scene && x.index === scIdx) || tl?.segs?.find(x => x.scene);
  if (seg) {
    const pair = isAnc ? matchKhmerAncientForSegment(seg, tl?.story?.seed || 1, { forceAuto: true }) : matchSoundPairForSegment(seg, tl?.story?.seed || 1);
    const label = isAnc ? 'បុរាណខ្មែរ' : 'ភ្លេង';
    curEl.textContent = `ឈុត #${(seg.index ?? 0) + 1} (${seg.scene?.title?.km || seg.scene?.place || ''}) → ${label}: ${pair.music?.titleKm || '—'} · បរិយាកាស: ${pair.ambience?.titleKm || '—'}`;
  } else if (isAnc) {
    curEl.textContent = `🏛️ បុរាណខ្មែរ: ${KHMER_ANCIENT_PACK.length} បទ/បរិយាកាស (${KHMER_ANCIENT_MUSIC.length} ភ្លេង + ${KHMER_ANCIENT_AMBIENCE.length} បរិយាកាស) + ${KHMER_ANCIENT_SFX_LIST.length} ឧបករណ៍ទោល!`;
  } else {
    curEl.textContent = `សរុបបណ្ណាល័យ: ${SOUND_LIBRARY.length.toLocaleString()} (ភ្លេង ${MUSIC_LIBRARY.length} + បរិយាកាស ${AMBIENCE_LIBRARY.length}) — Auto-Match តាមអារម្មណ៍ និងទីតាំងរឿង!`;
  }

  const frag = document.createDocumentFragment();
  if (isAnc && curKind === 'sfx') {
    const q = String(curQuery || '').trim().toLowerCase();
    const sfxMatches = KHMER_ANCIENT_SFX_LIST.filter(x => !q || x.km.toLowerCase().includes(q) || x.key.toLowerCase().includes(q));
    const playingId = getPreviewingKhmerAncientId();
    countEl.textContent = `បង្ហាញ ${sfxMatches.length} / ${KHMER_ANCIENT_SFX_LIST.length} ឧបករណ៍ទោលបុរាណខ្មែរ`;
    for (const x of sfxMatches) {
      const isPlaying = playingId === `sfx:${x.key}`;
      const card = document.createElement('div');
      card.className = 'ksl-card';
      const title = document.createElement('div');
      title.className = 'ksl-title';
      title.textContent = `${x.icon} ${x.km}`;
      const meta = document.createElement('div');
      meta.className = 'ksl-meta';
      meta.textContent = `Solo Instrument / SFX · ${x.key}`;
      const act = document.createElement('div');
      act.className = 'ksl-actions';
      const playBtn = document.createElement('button');
      playBtn.className = isPlaying ? 'stop' : 'play';
      playBtn.textContent = isPlaying ? '⏹ បញ្ឈប់' : '▶ ស្តាប់';
      playBtn.onclick = async () => {
        if (getPreviewingKhmerAncientId() === `sfx:${x.key}`) stopAllPreviews();
        else { stopAllPreviews(); await playKhmerAncientSfxPreview(x.key); }
        renderList();
      };
      act.append(playBtn);
      card.append(title, meta, act);
      frag.appendChild(card);
    }
    listEl.replaceChildren(frag);
    loadMoreBtn.hidden = true;
    return;
  }

  const matches = isAnc
    ? searchKhmerAncientPack({ query: curQuery, category: curCat, kind: curKind })
    : searchSoundLibrary({ query: curQuery, category: curCat, kind: curKind });
  const playingId = isAnc ? getPreviewingKhmerAncientId() : getPreviewingSoundId();
  const totalCount = isAnc ? KHMER_ANCIENT_PACK.length : SOUND_LIBRARY.length;
  countEl.textContent = `បង្ហាញ ${Math.min(pageLimit, matches.length)} / ${matches.length} (សរុប ${totalCount})`;

  for (const e of matches.slice(0, pageLimit)) {
    const isLocked = (e.kind === 'music' && prefs.lockedMusicId === e.id) || (e.kind === 'ambience' && prefs.lockedAmbienceId === e.id);
    const isPlaying = playingId === e.id;
    const card = document.createElement('div');
    card.className = 'ksl-card' + (isLocked ? ' locked' : '');
    const title = document.createElement('div');
    title.className = 'ksl-title';
    title.textContent = `${e.catIcon} ${e.titleKm}`;
    const meta = document.createElement('div');
    meta.className = 'ksl-meta';
    meta.textContent = `${e.titleEn} · ${e.id}`;
    const act = document.createElement('div');
    act.className = 'ksl-actions';

    const playBtn = document.createElement('button');
    playBtn.className = isPlaying ? 'stop' : 'play';
    playBtn.textContent = isPlaying ? '⏹ បញ្ឈប់' : '▶ ស្តាប់';
    playBtn.onclick = async () => {
      const curPlaying = isAnc ? getPreviewingKhmerAncientId() : getPreviewingSoundId();
      if (curPlaying === e.id) stopAllPreviews();
      else {
        stopAllPreviews();
        if (isAnc) await playKhmerAncientPreview(e, 6);
        else await playLibraryPreview(e, 6);
      }
      renderList();
    };

    const pinBtn = document.createElement('button');
    pinBtn.className = isLocked ? 'pin' : '';
    pinBtn.textContent = isLocked ? '🔓 ដោះសោ' : '📌 ចាក់សោទាំងរឿង';
    pinBtn.onclick = () => {
      const setter = isAnc ? setKhmerAncientPrefs : setSoundLibraryPrefs;
      if (e.kind === 'music') setter({ lockedMusicId: isLocked ? '' : e.id });
      else setter({ lockedAmbienceId: isLocked ? '' : e.id });
      renderList();
    };

    const sceneBtn = document.createElement('button');
    sceneBtn.textContent = '🎬 ដាក់ឈុតនេះ';
    sceneBtn.onclick = () => {
      const idx = seg?.index ?? scIdx;
      const ovSetter = isAnc ? setAncientSceneOverride : setSceneSoundOverride;
      ovSetter(idx, e.kind === 'music' ? { musicId: e.id } : { ambienceId: e.id });
      renderList();
    };

    act.append(playBtn, pinBtn, sceneBtn);
    card.append(title, meta, act);
    frag.appendChild(card);
  }
  listEl.replaceChildren(frag);
  loadMoreBtn.hidden = matches.length <= pageLimit;
}

function buildModal() {
  if (modalEl) return modalEl;
  ensureStyles();
  const m = document.createElement('div');
  m.id = 'kasSoundLibModal';
  m.hidden = true;
  m.innerHTML = `
    <div class="ksl-box" role="dialog" aria-label="Sound Library 1000 + Khmer Ancient">
      <div class="ksl-head">
        <h3>🎵 បណ្ណាល័យភ្លេង & សម្លេងបរិយាកាស (${SOUND_LIBRARY.length.toLocaleString()} + 🏛️ បុរាណខ្មែរ ${KHMER_ANCIENT_PACK.length})</h3>
        <button class="ksl-btn ksl-close" type="button">បិទ</button>
      </div>
      <div class="ksl-tabs">
        <button class="ksl-tab on" data-tab="library" type="button">🌐 បណ្ណាល័យ ១,០០០</button>
        <button class="ksl-tab" data-tab="ancient" type="button">🏛️ បុរាណខ្មែរ (${KHMER_ANCIENT_PACK.length} + ${KHMER_ANCIENT_SFX_LIST.length} ឧបករណ៍)</button>
      </div>
      <div class="ksl-ctrl">
        <input type="search" class="ksl-search" placeholder="ស្វែងរក... (ឧ. រនាត, ចាប៉ី, ពិណពាទ្យ, ភ្លេងការ, រន្ធត់, វរយុទ្ធ)">
        <select class="ksl-kind ksl-btn">
          <option value="all">ទាំងអស់ (១,០០០)</option>
          <option value="music">🎵 ភ្លេង BGM (៥០០)</option>
          <option value="ambience">🌿 បរិយាកាស (៥០០)</option>
        </select>
        <label style="display:flex;align-items:center;gap:4px;font-size:11.5px">
          <input type="checkbox" class="ksl-auto"> Auto តាមសាច់រឿង
        </label>
        <label style="display:flex;align-items:center;gap:4px;font-size:11px">ភ្លេង
          <input type="range" class="ksl-mgain" min="0" max="0.6" step="0.02" style="width:62px">
        </label>
        <label style="display:flex;align-items:center;gap:4px;font-size:11px">បរិយាកាស
          <input type="range" class="ksl-again" min="0" max="0.6" step="0.02" style="width:62px">
        </label>
        <button class="ksl-btn ksl-reset" type="button">↺ ស្វ័យប្រវត្តិ</button>
      </div>
      <div class="ksl-cats"></div>
      <div class="ksl-cur"></div>
      <div class="ksl-list"></div>
      <div class="ksl-foot">
        <span class="ksl-count"></span>
        <div style="display:flex;gap:8px;align-items:center">
          <button class="ksl-btn ksl-more" type="button">បង្ហាញបន្ថែម (+60)</button>
          <button class="ksl-btn ksl-stop-all" type="button">⏹ បញ្ឈប់ស្តាប់</button>
        </div>
      </div>
    </div>
  `;
  const catsEl = m.querySelector('.ksl-cats');
  const tabsEl = m.querySelector('.ksl-tabs');
  tabsEl.onclick = ev => {
    const tab = ev.target.closest('.ksl-tab');
    if (!tab) return;
    stopAllPreviews();
    curTab = tab.dataset.tab || 'library';
    curCat = 'all';
    curKind = 'all';
    pageLimit = 60;
    for (const x of tabsEl.children) x.classList.toggle('on', x === tab);
    syncControls();
    renderCats();
    renderList();
  };
  catsEl.onclick = ev => {
    const btn = ev.target.closest('.ksl-chip');
    if (!btn) return;
    curCat = btn.dataset.cat || 'all';
    pageLimit = 60;
    for (const x of catsEl.children) x.classList.toggle('on', x === btn);
    renderList();
  };

  m.querySelector('.ksl-close').onclick = () => { stopAllPreviews(); m.hidden = true; };
  m.onclick = ev => { if (ev.target === m) { stopAllPreviews(); m.hidden = true; } };
  m.querySelector('.ksl-search').oninput = ev => { curQuery = ev.target.value; pageLimit = 60; renderList(); };
  m.querySelector('.ksl-kind').onchange = ev => { curKind = ev.target.value; pageLimit = 60; renderList(); };
  m.querySelector('.ksl-more').onclick = () => { pageLimit += 60; renderList(); };
  m.querySelector('.ksl-stop-all').onclick = () => { stopAllPreviews(); renderList(); };
  m.querySelector('.ksl-reset').onclick = () => {
    if (curTab === 'ancient') setKhmerAncientPrefs({ autoMatch: true, lockedMusicId: '', lockedAmbienceId: '', sceneOverrides: {} });
    else setSoundLibraryPrefs({ autoMatch: true, lockedMusicId: '', lockedAmbienceId: '', sceneOverrides: {} });
    syncControls();
    renderList();
  };
  m.querySelector('.ksl-auto').onchange = ev => (curTab === 'ancient' ? setKhmerAncientPrefs : setSoundLibraryPrefs)({ autoMatch: ev.target.checked });
  m.querySelector('.ksl-mgain').oninput = ev => (curTab === 'ancient' ? setKhmerAncientPrefs : setSoundLibraryPrefs)({ musicGain: Number(ev.target.value) });
  m.querySelector('.ksl-again').oninput = ev => (curTab === 'ancient' ? setKhmerAncientPrefs : setSoundLibraryPrefs)({ ambienceGain: Number(ev.target.value) });

  function syncControls() {
    const p = curTab === 'ancient' ? getKhmerAncientPrefs() : getSoundLibraryPrefs();
    m.querySelector('.ksl-auto').checked = p.autoMatch !== false;
    m.querySelector('.ksl-mgain').value = String(p.musicGain ?? 0.28);
    m.querySelector('.ksl-again').value = String(p.ambienceGain ?? (curTab === 'ancient' ? 0.20 : 0.22));
  }
  m._syncControls = syncControls;
  m._renderCats = renderCats;
  document.body.appendChild(m);
  modalEl = m;
  renderCats();
  return m;
}

export function openSoundLibraryModal(initialTab = '') {
  const m = buildModal();
  if (initialTab === 'ancient' || initialTab === 'library') {
    curTab = initialTab;
    curCat = 'all';
    curKind = 'all';
    for (const x of m.querySelector('.ksl-tabs').children) x.classList.toggle('on', x.dataset.tab === curTab);
  }
  m._syncControls();
  m._renderCats();
  renderList();
  m.hidden = false;
}

export function initMusicAmbienceUi(studioHooks = null) {
  if (typeof document === 'undefined') return;
  studioRef = studioHooks;
  ensureStyles();
  if (!document.getElementById('kasSoundLibBtn')) {
    const btn = document.createElement('button');
    btn.id = 'kasSoundLibBtn';
    btn.type = 'button';
    btn.textContent = '🎵 សម្លេង ១,២៤០+';
    btn.title = 'បណ្ណាល័យភ្លេង ១,០០០ + សម្លេងបុរាណខ្មែរ ២៤០ & ឧបករណ៍ទោល ២៨ (Auto-Match តាមសាច់រឿង)';
    btn.onclick = () => openSoundLibraryModal();
    const anchor = document.querySelector('header .top-actions, header .head-actions, header nav, header') || document.body;
    anchor.appendChild(btn);
  }
  if (typeof window !== 'undefined') {
    window.studio = window.studio || {};
    window.studio.openSoundLibrary = openSoundLibraryModal;
  }
}
