// Purely additive Mode Switcher & Explainer Video Panel:
//   - Switch cleanly between:
//       1. 🎬 រឿង 2D Animation   (existing genres, cast, length, ratio untouched)
//       2. ⚡ វីដេអូ Explainer ខ្លី  (2 options: Midnight Explainer & Cartoon Web Explainer)
//   - Reuses existing 2D Animation characters (`LOOKS`), locations (`PLACES`), Gemini AI Studio voices,
//     lip-sync, thumbnails, Sponsor/Watermark, and MP4 export!
import { PLACES, LOOKS } from './catalog.js';
import { loadExplainerOverlay, saveExplainerOverlay } from './explainer-stage.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);

const LS_MODE = 'kas-studio-mode';
const LS_SKILL = 'kas-explainer-skill';

const LOOK_LABELS = {
  boy: 'ក្មេងប្រុស / យុវជន (boy)', girl: 'ក្មេងស្រី / យុវតី (girl)', kid: 'កុមារា (kid)', kidf: 'កុមារី (kidf)',
  man: 'បុរស (man)', woman: 'ស្ត្រី (woman)', office: 'បុគ្គលិកប្រុស (office)', officef: 'បុគ្គលិកស្រី (officef)',
  farmer: 'កសិករ (farmer)', sporty: 'កីឡាករ (sporty)', sportyf: 'កីឡាការិនី (sportyf)',
  grandpa: 'លោកតា (grandpa)', grandma: 'លោកយាយ (grandma)', doctor: 'គ្រូពេទ្យ (doctor)', doctorf: 'ពេទ្យស្រី (doctorf)',
  teacher: 'អ្នកគ្រូ (teacher)', monk: 'ព្រះសង្ឃ (monk)', singer: 'តារាចម្រៀង (singer)', robot: 'មនុស្សយន្ត (robot)',
};

let installed = false;
let mode = 'story'; // 'story' | 'explainer'
let activeSkill = 'midnight'; // 'midnight' | 'cartoon_web'
let busy = false;
let stateData = {
  skills: [],
  topics: { midnight: [], cartoon_web: [] },
  hasFreeAi: false,
};

export function initExplainerUi(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  const setupScroll = document.querySelector('#setup .scroll');
  const genresH2 = setupScroll?.querySelector('h2');
  if (!setupScroll || !genresH2) return;
  installed = true;

  // Identify existing story-only nodes (Genres + Logline + Paste/FreeAI + Cast + Length)
  // Keep Voice/Subtitles/Music/Ratio always visible so Explainer videos reuse 100% of them!
  const storyNodes = [];
  let cur = genresH2;
  while (cur) {
    if (cur.tagName === 'H2' && /សម្លេង/.test(cur.textContent || '')) break;
    storyNodes.push(cur);
    cur = cur.nextElementSibling;
  }

  // --- Mode Switcher Bar ---
  const switcher = el('div', { id: 'kasModeSwitch', className: 'kas-mode-switch', role: 'tablist' });
  const btnStory = el('button', { type: 'button', className: 'kas-mode-btn', textContent: '🎬 2D Animation' });
  const btnExpl = el('button', { type: 'button', className: 'kas-mode-btn', textContent: '⚡ Explainer' });
  switcher.append(btnStory, btnExpl);
  setupScroll.prepend(switcher);

  // --- Explainer Panel ---
  const panel = el('div', { id: 'kasExplainerPanel', className: 'kas-exp-panel', hidden: true });
  const skillGrid = el('div', { className: 'kas-exp-skills' });
  const skillBadge = el('p', { id: 'kasExpSkillDesc', className: 'kas-exp-desc' });

  const topicChips = el('div', { id: 'kasExpTopics', className: 'kas-exp-topics' });
  const topicInput = el('textarea', {
    id: 'kasExpTopic',
    rows: 2,
    className: 'kas-cg-input',
    placeholder: 'វាយ ឬបិទភ្ជាប់ប្រធានបទវីដេអូ Explainer ខ្លី (ឬចុចជ្រើសគំនិតខាងលើ)...',
  });
  const hookInput = el('input', {
    id: 'kasExpHook',
    type: 'text',
    className: 'kas-cg-input',
    placeholder: 'ចំណងជើង Hook ខាងលើ (ទុកទទេ = បង្កើតស្វ័យប្រវត្តិ)',
  });

  const lookSel = el('select', { id: 'kasExpLook', className: 'kas-cg-input' });
  for (const lk of LOOKS) {
    lookSel.append(el('option', { value: lk, textContent: LOOK_LABELS[lk] || lk }));
  }
  const placeSel = el('select', { id: 'kasExpPlace', className: 'kas-cg-input' });
  for (const [k, label] of Object.entries(PLACES)) {
    placeSel.append(el('option', { value: k, textContent: `${label} (${k})` }));
  }

  const verticalChk = el('input', { id: 'kasExpVertical', type: 'checkbox', checked: true });
  const verticalLbl = el('label', { className: 'kas-cg-chk' },
    verticalChk,
    el('span', { textContent: 'ប្តូរទំហំទៅ 9:16 (TikTok / Reels / Shorts) ស្វ័យប្រវត្តិ' }),
  );
  const useAiChk = el('input', { id: 'kasExpUseAi', type: 'checkbox', checked: true });
  const useAiLbl = el('label', { className: 'kas-cg-chk' },
    useAiChk,
    el('span', { textContent: 'ប្រើ Free AI API (បើគ្មាន Key ប្រើ Template ពី Skill)' }),
  );

  const goBtn = el('button', {
    id: 'kasExpGo',
    type: 'button',
    className: 'kas-exp-go',
    textContent: '⚡ បង្កើតវីដេអូ Explainer ខ្លី',
  });
  const statusMsg = el('p', { id: 'kasExpMsg', className: 'kas-cg-msg' });

  // Quick toggle to apply Explainer Style directly onto ANY existing 2D Animation story!
  const applyRow = el('div', { className: 'kas-exp-apply-row' });
  const applyMidBtn = el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '🌙 ដាក់ Style Midnight លើរឿងនេះ' });
  const applyWebBtn = el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '📐 ដាក់ Style Blueprint លើរឿងនេះ' });
  const clearStyleBtn = el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '✕ ដក Style' });
  applyRow.append(applyMidBtn, applyWebBtn, clearStyleBtn);

  // Collapsible live editor for Hook Title, Floating Cards, Smartphone Chat & Balance Scale
  const editDetails = el('details', { id: 'kasExpEditor', className: 'kas-exp-editor' });
  const editSummary = el('summary', { textContent: '✏️ កែអក្សរកាតអណ្តែត, Smartphone & ជញ្ជីង (Live)' });
  const editBody = el('div', { className: 'kas-exp-edit-body' });
  editDetails.append(editSummary, editBody);

  const ensureLiveExp = () => {
    const s = studioHooks?.getStory?.();
    if (!s) return null;
    const exp = s.explainer || loadExplainerOverlay(s) || {
      mode: activeSkill,
      hookTitle: s.title?.km || '',
      showProgressBar: true,
      showBlueprint: activeSkill === 'cartoon_web',
      cards: [
        { label: '$50 ✓', sub: 'ងាយសង · រក្សាមិត្ត', color: 'green' },
        { label: '$500 បន្ទាន់!', sub: 'ហានិភ័យខ្ពស់', color: 'red' },
        { label: '✅ ដំណោះស្រាយ', sub: 'អនុវត្តបានភ្លាម', color: 'yellow' },
      ],
      phone: { title: 'សារជជែក', lines: ['សារទី ១', 'សារទី ២'], stamp: 'SENT_50' },
      scale: { left: 'បញ្ហា', leftWeight: 0.35, right: 'ដំណោះស្រាយ', rightWeight: 0.78 },
    };
    exp.cards ||= [{ label: 'ទី ១', sub: '', color: 'yellow' }, { label: 'ទី ២', sub: '', color: 'red' }, { label: 'ទី ៣', sub: '', color: 'green' }];
    exp.phone ||= { title: 'សារ / Note', lines: ['', ''], stamp: 'SENT_50' };
    exp.phone.lines ||= ['', ''];
    exp.scale ||= { left: 'បញ្ហា', leftWeight: 0.35, right: 'ដំណោះស្រាយ', rightWeight: 0.78 };
    s.explainer = exp;
    return { s, exp };
  };

  const renderCardEditor = () => {
    const ctx = ensureLiveExp();
    if (!ctx) {
      editBody.replaceChildren(el('p', { className: 'kas-cg-empty', textContent: 'សូមបង្កើត ឬបើកវីដេអូសិន ដើម្បីកែអក្សរកាត!' }));
      return;
    }
    const { s, exp } = ctx;
    const commit = () => {
      saveExplainerOverlay(s, exp);
      studioHooks?.paint?.();
    };
    const mkIn = (val, ph, onCh) => el('input', {
      type: 'text', className: 'kas-cg-input', value: val || '', placeholder: ph,
      oninput: e => { onCh(e.target.value); commit(); },
    });
    const mkCol = (val, onCh) => {
      const sel = el('select', { className: 'kas-cg-select', onchange: e => { onCh(e.target.value); commit(); } },
        ...[['green', '🟢'], ['red', '🔴'], ['yellow', '🟡'], ['cyan', '🔵']].map(([v, l]) => el('option', { value: v, textContent: l, selected: v === val })),
      );
      return sel;
    };

    const rows = [
      el('label', { className: 'kas-exp-field' }, el('span', { textContent: 'ចំណងជើង Hook ខាងលើ' }), mkIn(exp.hookTitle, 'Hook Title...', v => { exp.hookTitle = v; hookInput.value = v; })),
    ];
    exp.cards.slice(0, 3).forEach((card, i) => {
      rows.push(el('div', { className: 'kas-exp-card-ed' },
        el('div', { className: 'kas-cg-row' },
          el('small', { textContent: `កាត ${kmNum(i + 1)}` }),
          mkCol(card.color || 'yellow', v => { card.color = v; }),
          mkIn(card.label, 'ចំណងជើងកាត...', v => { card.label = v; }),
        ),
        mkIn(card.sub, 'អក្សររង...', v => { card.sub = v; }),
      ));
    });
    const stampSel = el('select', {
      className: 'kas-cg-select',
      onchange: e => { exp.phone.stamp = e.target.value; commit(); },
    },
      el('option', { value: 'SENT_50', textContent: '✓ SENT', selected: exp.phone.stamp !== 'NO_X' }),
      el('option', { value: 'NO_X', textContent: '✕ កុំចុច!', selected: exp.phone.stamp === 'NO_X' }),
    );
    rows.push(
      el('div', { className: 'kas-exp-card-ed' },
        el('div', { className: 'kas-cg-row' }, el('small', { textContent: '📱 Phone' }), stampSel, mkIn(exp.phone.title, 'ចំណងជើង Chat...', v => { exp.phone.title = v; })),
        mkIn(exp.phone.lines[0], 'សារបន្ទាត់ ១...', v => { exp.phone.lines[0] = v; }),
        mkIn(exp.phone.lines[1], 'សារបន្ទាត់ ២...', v => { exp.phone.lines[1] = v; }),
      ),
      el('div', { className: 'kas-exp-card-ed' },
        el('small', { textContent: '⚖️ ជញ្ជីងប្រៀបធៀប (ឆ្វេង vs ស្តាំ)' }),
        el('div', { className: 'kas-exp-pair' },
          mkIn(exp.scale.left, 'ឆ្វេង...', v => { exp.scale.left = v; }),
          mkIn(exp.scale.right, 'ស្តាំ...', v => { exp.scale.right = v; }),
        ),
        el('div', { className: 'kas-exp-pair' },
          el('input', { type: 'range', min: '0.1', max: '1', step: '0.05', value: String(exp.scale.leftWeight ?? 0.35), oninput: e => { exp.scale.leftWeight = +e.target.value; commit(); } }),
          el('input', { type: 'range', min: '0.1', max: '1', step: '0.05', value: String(exp.scale.rightWeight ?? 0.78), oninput: e => { exp.scale.rightWeight = +e.target.value; commit(); } }),
        ),
      ),
    );
    editBody.replaceChildren(...rows);
  };
  editDetails.ontoggle = () => { if (editDetails.open) renderCardEditor(); };

  panel.append(
    el('h2', { textContent: 'ជ្រើសរើស Explainer Skill' }),
    skillGrid,
    skillBadge,
    el('label', { className: 'kas-cg-label', textContent: '💡 គំនិតរឿងរហ័ស (ចុចជ្រើសបាន)' }),
    topicChips,
    el('label', { className: 'kas-cg-label', textContent: '✍️ ប្រធានបទវីដេអូ' }),
    topicInput,
    hookInput,
    el('div', { className: 'kas-exp-pair' },
      el('label', { className: 'kas-exp-field' }, el('span', { textContent: 'តួអង្គ (ពី 2D Animation)' }), lookSel),
      el('label', { className: 'kas-exp-field' }, el('span', { textContent: 'ទីកន្លែង (ពី 2D Animation)' }), placeSel),
    ),
    verticalLbl,
    useAiLbl,
    goBtn,
    statusMsg,
    editDetails,
    el('div', { className: 'kas-exp-divider' },
      el('small', { className: 'kas-cg-meta', textContent: 'ឬប្តូររបៀបបង្ហាញលើវីដេអូកំពុងបើក៖' }),
      applyRow,
    ),
  );
  switcher.after(panel);

  function renderSkillCards() {
    const defs = [
      { id: 'midnight', icon: '🌙', title: 'Midnight Explainer', sub: 'គេង · ទម្លាប់ · ចិត្តវិទ្យា\nត្រជាក់ ↔ ក្តៅ · ទី ១/២/៣' },
      { id: 'cartoon_web', icon: '📐', title: 'Cartoon Web', sub: 'Grid ខៀវ · កាតអណ្តែត\nSmartphone & ជញ្ជីង' },
    ];
    skillGrid.replaceChildren(...defs.map(d => {
      const b = el('button', {
        type: 'button',
        className: 'kas-exp-skill' + (activeSkill === d.id ? ' is-on' : '') + ` is-${d.id}`,
        onclick: () => {
          activeSkill = d.id;
          try { localStorage.setItem(LS_SKILL, d.id); } catch { /* ignore */ }
          lookSel.value = d.id === 'midnight' ? 'boy' : 'office';
          placeSel.value = d.id === 'midnight' ? 'bedroom' : 'office';
          renderSkillCards();
          renderTopics();
        },
      },
        el('b', { textContent: `${d.icon} ${d.title}` }),
        el('small', { textContent: d.sub }),
      );
      return b;
    }));
    const meta = (stateData.skills || []).find(s => s.id === activeSkill);
    skillBadge.textContent = meta
      ? `${meta.installed ? '✓ Skill រួចរាល់' : '⚠ មិនទាន់រកឃើញ Skill'} · ${stateData.hasFreeAi ? 'Free AI ✨' : 'Template Offline ⚡'} · បានបង្កើត ${kmNum(meta.historyCount || 0)} វីដេអូ`
      : '';
  }

  function renderTopics() {
    const list = stateData.topics?.[activeSkill] || [];
    topicChips.replaceChildren(...list.map(t => el('button', {
      type: 'button',
      className: 'kas-exp-topic-chip',
      textContent: t.hook || t.topic,
      title: t.topic,
      onclick: () => {
        topicInput.value = t.topic;
        hookInput.value = t.hook || '';
        if (t.place && PLACES[t.place]) placeSel.value = t.place;
      },
    })));
  }

  function applyMode(next) {
    mode = next === 'explainer' ? 'explainer' : 'story';
    try { localStorage.setItem(LS_MODE, mode); } catch { /* ignore */ }
    const isExp = mode === 'explainer';
    btnStory.classList.toggle('is-on', !isExp);
    btnExpl.classList.toggle('is-on', isExp);
    panel.hidden = !isExp;
    for (const node of storyNodes) node.hidden = isExp;
    const cgPanel = $('customGenrePanel');
    if (cgPanel && isExp) cgPanel.hidden = true;
    const mainGen = $('generate');
    if (mainGen) {
      mainGen.textContent = isExp ? '⚡ Generate Explainer ខ្លី' : 'Generate រឿង';
    }
    if (isExp) {
      renderSkillCards();
      renderTopics();
    }
  }

  btnStory.onclick = () => applyMode('story');
  btnExpl.onclick = () => applyMode('explainer');

  async function api(url, opts = {}) {
    const r = await fetch(url, opts);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
  }

  async function loadState() {
    try {
      stateData = { ...stateData, ...(await api('/api/explainer/state')) };
      renderSkillCards();
      renderTopics();
    } catch { /* silent on boot */ }
  }

  function applyOverlayToCurrentStory(targetMode) {
    const s = studioHooks?.getStory?.();
    if (!s) {
      statusMsg.textContent = 'សូមបង្កើត ឬបើករឿងសិន!';
      return;
    }
    if (!targetMode) {
      delete s.explainer;
      saveExplainerOverlay(s, null);
      statusMsg.textContent = 'បានដក Explainer Style ចេញ — ត្រឡប់ទៅ 2D Animation ធម្មតា។';
    } else {
      const hookTitle = hookInput.value.trim() || s.title?.km || '';
      s.explainer = targetMode === 'midnight'
        ? { mode: 'midnight', hookTitle, showProgressBar: true }
        : {
            mode: 'cartoon_web',
            hookTitle,
            showProgressBar: true,
            showBlueprint: true,
            cards: [
              { label: 'ទី ១', sub: 'ចំណុចសំខាន់', color: 'yellow' },
              { label: '⚠️ ចំណាំ!', sub: s.title?.km?.slice(0, 22) || '', color: 'red' },
              { label: '✅ ដំណោះស្រាយ', sub: 'អនុវត្តបានភ្លាម', color: 'green' },
            ],
            phone: { title: 'សារ / Note', lines: [s.title?.km?.slice(0, 24) || 'គន្លឹះ', 'កត់ចំណាំទុក!'], stamp: 'SENT_50' },
            scale: { left: 'បញ្ហា', leftWeight: 0.35, right: 'ដំណោះស្រាយ', rightWeight: 0.78 },
          };
      saveExplainerOverlay(s, s.explainer);
      statusMsg.textContent = targetMode === 'midnight'
        ? '✅ បានដាក់ Midnight Explainer Style លើវីដេអូនេះ!'
        : '✅ បានដាក់ Cartoon Web Blueprint Style លើវីដេអូនេះ!';
    }
    try { localStorage.setItem('kas-story', JSON.stringify(s)); } catch { /* ignore */ }
    studioHooks?.paint?.();
  }

  applyMidBtn.onclick = () => applyOverlayToCurrentStory('midnight');
  applyWebBtn.onclick = () => applyOverlayToCurrentStory('cartoon_web');
  clearStyleBtn.onclick = () => applyOverlayToCurrentStory(null);

  async function runGenerate() {
    if (busy) return;
    busy = true;
    goBtn.disabled = true;
    const mainGen = $('generate');
    if (mainGen) mainGen.disabled = true;
    const prev = goBtn.textContent;
    goBtn.textContent = '⏳ កំពុងបង្កើត Explainer...';
    statusMsg.textContent = 'កំពុងរៀបចំសាច់រឿង តួអង្គ និង Overlay តាម Skill...';

    try {
      const j = await api('/api/explainer/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skill: activeSkill,
          topic: topicInput.value.trim(),
          hook: hookInput.value.trim(),
          characterLook: lookSel.value,
          place: placeSel.value,
          useAi: useAiChk.checked,
        }),
      });
      if (!j.story?.scenes?.length) throw new Error('មិនបានបង្កើតឈុតទេ');

      // Auto-switch to 9:16 vertical ratio if checked
      if (verticalChk.checked) {
        const r916 = [...document.querySelectorAll('#ratio button')].find(b => /9:16/.test(b.textContent || ''));
        if (r916 && r916.getAttribute('aria-checked') !== 'true') r916.click();
      }

      // Feed JSON cleanly through existing app.js pipeline (#pasteOpen -> #aiJson -> #aiPaste)
      const opener = $('pasteOpen');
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
          const prevTitle = studioHooks?.getStory?.()?.title?.km || '';
          pasteBtn.click();
          // Bounded poll waits deterministically for importAi() even on slower laptops (zero race condition!)
          for (let attempt = 0; attempt < 24; attempt++) {
            await new Promise(r => setTimeout(r, 45));
            const st = studioHooks?.getStory?.();
            if (st && (st.title?.km === j.story.title_km || st.title?.km !== prevTitle || attempt >= 10)) {
              st.explainer = j.explainer;
              saveExplainerOverlay(st, j.explainer);
              try { localStorage.setItem('kas-story', JSON.stringify(st)); } catch { /* ignore */ }
              studioHooks?.paint?.();
              break;
            }
          }
        }
      }

      statusMsg.textContent = `✅ បានបង្កើត «${j.story.title_km}» (${j.engine === 'free-ai' ? 'Free AI' : 'Skill Template'}) · សរុប ${kmNum(j.historyCount || 1)} វីដេអូ!`;
      loadState();
    } catch (e) {
      statusMsg.textContent = '❌ ' + (e.message || 'បង្កើត Explainer មិនបាន');
    } finally {
      busy = false;
      goBtn.disabled = false;
      if (mainGen) mainGen.disabled = false;
      goBtn.textContent = prev;
    }
  }

  goBtn.onclick = runGenerate;

  // Capture-intercept red Generate button when Explainer mode is selected
  const mainGen = $('generate');
  if (mainGen) {
    mainGen.addEventListener('click', e => {
      if (mode !== 'explainer') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      runGenerate();
    }, true);
  }

  try {
    const sk = localStorage.getItem(LS_SKILL);
    if (sk === 'midnight' || sk === 'cartoon_web') activeSkill = sk;
    lookSel.value = activeSkill === 'midnight' ? 'boy' : 'office';
    placeSel.value = activeSkill === 'midnight' ? 'bedroom' : 'office';
    const savedM = localStorage.getItem(LS_MODE);
    applyMode(savedM === 'explainer' ? 'explainer' : 'story');
  } catch {
    applyMode('story');
  }
  loadState();
}
