// Purely additive UI for Free-Tier AI Khmer Story Writers (Gemini, OpenRouter :free, Groq, GitHub Models, Custom).
// Mounts inside the existing #ai dialog (#tabAi) and feeds validated studio JSON directly into #aiJson -> #aiPaste.
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

let cfgState = null;
let installed = false;
let busy = false;

const MODEL_FIELD = {
  gemini: 'geminiModel',
  openrouter: 'openrouterModel',
  groq: 'groqModel',
  github: 'githubModel',
  custom: 'customModel',
};
const KEY_FIELD = {
  gemini: 'geminiKey',
  openrouter: 'openrouterKey',
  groq: 'groqKey',
  github: 'githubKey',
  custom: 'customKey',
};

export function initFreeAiStoryUi(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  const tabAi = $('tabAi');
  if (!tabAi || $('freeAiCard')) return;
  installed = true;

  // Compact sidebar shortcut button right next to "បិទភ្ជាប់រឿងពី AI ផ្សេង"
  const pasteOpen = $('pasteOpen');
  if (pasteOpen && !$('freeAiSideBtn')) {
    const sideBtn = el('button', {
      id: 'freeAiSideBtn',
      type: 'button',
      className: 'kas-freeai-side-btn',
      textContent: '✨ សរសេររឿងខ្មែរ Free AI (Gemini/Groq)',
      onclick: () => {
        const aiDlg = $('ai');
        if (!aiDlg) return;
        const genreAi = [...(document.querySelectorAll('#genres button') || [])].at(-1);
        if (genreAi) genreAi.click();
        else if (!aiDlg.open) aiDlg.showModal();
        setTimeout(() => $('freeAiCard')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80);
      },
    });
    pasteOpen.after(sideBtn);
  }

  const card = el('div', { id: 'freeAiCard', className: 'kas-freeai-card' });
  const title = el('div', { className: 'kas-freeai-head' },
    el('strong', { textContent: '✨ Free AI API សរសេររឿងខ្មែរផ្ទាល់ (មិនគិតថ្លៃ)' }),
    el('span', { id: 'freeAiStatus', className: 'kas-freeai-pill', textContent: 'កំពុងពិនិត្យ...' }),
  );

  const provSel = el('select', { id: 'freeAiProv', className: 'kas-freeai-input' },
    el('option', { value: 'auto', textContent: '⚡ Auto (ជ្រើស Free AI ដែលមាន Key ស្វ័យប្រវត្តិ)' }),
    el('option', { value: 'gemini', textContent: '🌟 Google Gemini Free (ល្អបំផុតសម្រាប់ខ្មែរ)' }),
    el('option', { value: 'openrouter', textContent: '🌐 OpenRouter (:free / openrouter/free)' }),
    el('option', { value: 'groq', textContent: '🚀 Groq Free (ល្បឿនលឿនខ្លាំង)' }),
    el('option', { value: 'github', textContent: '🐙 GitHub Models (Free Token)' }),
    el('option', { value: 'custom', textContent: '🛠️ Custom OpenAI-Compatible (/v1)' }),
  );

  const modelInput = el('input', {
    id: 'freeAiModel',
    type: 'text',
    className: 'kas-freeai-input',
    placeholder: 'ម៉ូដែល (ឧ. gemini-2.5-flash ឬ openrouter/free)',
    autocomplete: 'off',
  });
  modelInput.setAttribute('list', 'freeAiModelList');
  const modelList = el('datalist', { id: 'freeAiModelList' });
  const refreshModelsBtn = el('button', {
    type: 'button',
    className: 'kas-mini-btn',
    textContent: '🔄',
    title: 'ទាញបញ្ជីម៉ូដែល Free ថ្មីៗផ្ទាល់ពី API',
  });
  const modelRow = el('div', { className: 'kas-freeai-row' }, modelInput, modelList, refreshModelsBtn);

  const goBtn = el('button', {
    id: 'freeAiGo',
    type: 'button',
    className: 'kas-freeai-go',
    textContent: '✨ ឱ្យ Free AI សរសេររឿងខ្មែរឥឡូវ',
  });
  const msg = el('p', { id: 'freeAiMsg', className: 'hint kas-freeai-msg' });

  // Collapsible API key settings
  const cfgDetails = el('details', { className: 'kas-freeai-cfg' });
  cfgDetails.append(el('summary', { textContent: '🔑 ដាក់ API Key ឥតគិតថ្លៃ (មិនត្រូវការកាតធនាគារ)' }));
  const keyHint = el('p', { className: 'hint kas-freeai-keyhint' });
  const keyInput = el('input', {
    id: 'freeAiKey',
    type: 'password',
    className: 'kas-freeai-input',
    placeholder: 'បិទភ្ជាប់ API Key នៅទីនេះ...',
    autocomplete: 'off',
  });
  const baseUrlInput = el('input', {
    id: 'freeAiBaseUrl',
    type: 'text',
    className: 'kas-freeai-input',
    placeholder: 'http://127.0.0.1:11434/v1',
    hidden: true,
  });
  const saveKeyBtn = el('button', { type: 'button', className: 'kas-mini-btn', textContent: '💾 រក្សាទុក Key' });
  const clearKeyBtn = el('button', { type: 'button', className: 'kas-mini-btn kas-danger-btn', textContent: '🗑️ លុប Key' });
  const keyRow = el('div', { className: 'kas-freeai-row' }, saveKeyBtn, clearKeyBtn);
  const signupLinks = el('div', { className: 'kas-freeai-links' },
    el('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener', textContent: 'យក Gemini Key (Free)' }),
    el('a', { href: 'https://openrouter.ai/keys', target: '_blank', rel: 'noopener', textContent: 'យក OpenRouter Key' }),
    el('a', { href: 'https://console.groq.com/keys', target: '_blank', rel: 'noopener', textContent: 'យក Groq Key' }),
    el('a', { href: 'https://github.com/settings/tokens', target: '_blank', rel: 'noopener', textContent: 'GitHub Token' }),
  );
  cfgDetails.append(keyHint, baseUrlInput, keyInput, keyRow, signupLinks);

  card.append(title, provSel, modelRow, goBtn, msg, cfgDetails);

  // Place prominently right below the local Ollama button (above Claude paid details)
  const localBtn = $('aiLocal');
  if (localBtn) localBtn.before(card);
  else tabAi.prepend(card);

  function activeKeyProvider() {
    return provSel.value === 'auto' ? 'gemini' : provSel.value;
  }

  function syncUi() {
    if (!cfgState) return;
    const p = provSel.value;
    const kp = activeKeyProvider();
    const hasAny = Object.values(cfgState.hasKey || {}).some(Boolean);
    const ready = p === 'auto' ? hasAny : Boolean(cfgState.hasKey?.[p]);

    const pill = $('freeAiStatus');
    if (pill) {
      pill.textContent = ready ? '✓ រួចរាល់' : 'ត្រូវការ Key';
      pill.classList.toggle('ready', ready);
    }
    const mf = MODEL_FIELD[kp];
    modelInput.value = cfgState[mf] || '';
    baseUrlInput.hidden = kp !== 'custom';
    baseUrlInput.value = cfgState.customBaseUrl || 'http://127.0.0.1:11434/v1';

    const info = (cfgState.providers || []).find(x => x.id === kp);
    const hasThis = Boolean(cfgState.hasKey?.[kp]);
    keyInput.placeholder = hasThis
      ? `•••••••• (${kp} Key បានរក្សាទុករួច — វាយថ្មីដើម្បីប្តូរ)`
      : `បិទភ្ជាប់ ${info?.name || kp} API Key...`;
    keyHint.textContent = info?.badge
      ? `${info.name} — ${info.badge}${p === 'gemini' ? ' (ប្រើ Key រួមជាមួយ AI Draw បាន!)' : ''}`
      : 'កំណត់ Endpoint OpenAI-compatible ផ្ទាល់ខ្លួន។';
    clearKeyBtn.disabled = !hasThis;
    if (!ready && !cfgDetails.open) cfgDetails.open = true;
  }

  async function loadCfg() {
    try {
      const r = await fetch('/api/free-ai/config');
      if (!r.ok) return;
      cfgState = await r.json();
      provSel.value = cfgState.provider || 'auto';
      syncUi();
    } catch {
      msg.textContent = 'ភ្ជាប់ /api/free-ai/config មិនបាន។';
    }
  }

  provSel.onchange = async () => {
    syncUi();
    await fetch('/api/free-ai/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: provSel.value }),
    }).then(r => r.ok ? r.json() : null).then(j => { if (j) cfgState = j; }).catch(() => {});
    syncUi();
  };

  refreshModelsBtn.onclick = async () => {
    const kp = activeKeyProvider();
    refreshModelsBtn.disabled = true;
    msg.textContent = `កំពុងទាញបញ្ជីម៉ូដែល ${kp}...`;
    try {
      const r = await fetch('/api/free-ai/models?provider=' + encodeURIComponent(kp));
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'ទាញម៉ូដែលមិនបាន');
      modelList.replaceChildren(...(j.models || []).map(id => el('option', { value: id })));
      if (j.models?.length && !modelInput.value) modelInput.value = j.models[0];
      msg.textContent = `រកឃើញ ${j.models?.length || 0} ម៉ូដែលសម្រាប់ ${kp}! ចុចប្រអប់ម៉ូដែលដើម្បីជ្រើស។`;
    } catch (e) {
      msg.textContent = 'ទាញបញ្ជីម៉ូដែលមិនបាន៖ ' + e.message;
    } finally {
      refreshModelsBtn.disabled = false;
    }
  };

  saveKeyBtn.onclick = async () => {
    const kp = activeKeyProvider();
    const patch = {
      provider: provSel.value,
      [MODEL_FIELD[kp]]: modelInput.value.trim(),
    };
    if (kp === 'custom') patch.customBaseUrl = baseUrlInput.value.trim();
    if (keyInput.value.trim()) patch[KEY_FIELD[kp]] = keyInput.value.trim();
    saveKeyBtn.disabled = true;
    try {
      const r = await fetch('/api/free-ai/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'រក្សាទុកមិនបាន');
      cfgState = j;
      keyInput.value = '';
      syncUi();
      msg.textContent = '✅ បានរក្សាទុក Free AI API Key រួចរាល់!';
    } catch (e) {
      msg.textContent = 'រក្សាទុកមិនបាន៖ ' + e.message;
    } finally {
      saveKeyBtn.disabled = false;
    }
  };

  clearKeyBtn.onclick = async () => {
    const kp = activeKeyProvider();
    try {
      const r = await fetch('/api/free-ai/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [KEY_FIELD[kp]]: '__CLEAR__' }),
      });
      const j = await r.json();
      if (r.ok) { cfgState = j; syncUi(); msg.textContent = 'បានលុប Key។'; }
    } catch { /* ignore */ }
  };

  goBtn.onclick = async () => {
    if (busy) return;
    busy = true;
    goBtn.disabled = true;
    const prevText = goBtn.textContent;
    goBtn.textContent = '⏳ កំពុងសរសេររឿងខ្មែរ...';
    msg.textContent = 'សូមរង់ចាំ ~១០–៤៥ វិនាទី (AI កំពុងរៀបចំឈុត សន្ទនា និងសកម្មភាព)...';
    try {
      const isContinue = !($('asEpRow')?.hidden);
      const r = await fetch('/api/free-ai/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: ($('idea')?.value || '').trim(),
          scenes: Number($('aiScenes')?.value || 8),
          previous: isContinue ? studioHooks?.getStory?.() : null,
          provider: provSel.value,
          model: modelInput.value.trim() || null,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      if (!j.story?.scenes?.length) throw new Error('AI មិនបានបង្កើតឈុតត្រឹមត្រូវទេ។');

      msg.textContent = `✅ បានសរសេរដោយ ${j.providerUsed} (${j.modelUsed}) · ${j.story.scenes.length} ឈុត! កំពុងបញ្ចូលក្នុង Studio...`;
      const pasteBox = $('aiJson');
      const pasteBtn = $('aiPaste');
      if (pasteBox && pasteBtn) {
        pasteBox.value = JSON.stringify(j.story, null, 2);
        pasteBox.dispatchEvent(new Event('input', { bubbles: true }));
        if (!pasteBtn.disabled) {
          pasteBtn.click();
        } else {
          msg.textContent = 'បានសរសេរ JSON រួចរាល់! សូមពិនិត្យក្នុងផ្ទាំង «បិទភ្ជាប់រឿង»។';
        }
      }
    } catch (e) {
      msg.textContent = '❌ ' + (e.message || 'បរាជ័យ');
    } finally {
      busy = false;
      goBtn.disabled = false;
      goBtn.textContent = prevText;
    }
  };

  loadCfg();
}
