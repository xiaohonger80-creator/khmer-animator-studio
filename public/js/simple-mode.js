// Optional non-destructive 4-step Simple Mode toggle (`public/js/simple-mode.js`).
// Zero build step, zero innerHTML, zero deleted Pro DOM or listeners.

export const SIMPLE_MODE_KEY = 'kas-simple-mode';

export const SIMPLE_STEPS = Object.freeze([
  { step: 1, num: '1', label: 'ជ្រើសរឿង', en: 'Story' },
  { step: 2, num: '2', label: 'តួអង្គ', en: 'Cast' },
  { step: 3, num: '3', label: 'សម្លេង', en: 'Voice' },
  { step: 4, num: '4', label: 'Export', en: 'Export' },
]);

function readPref() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(SIMPLE_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

function writePref(on) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(SIMPLE_MODE_KEY, on ? '1' : '0');
  } catch { /* ignore */ }
}

function classifyHeading(text) {
  const t = String(text || '');
  if (/តួអង្គ/.test(t)) return 2;
  if (/សម្លេង|អក្សររត់/.test(t)) return 3;
  if (/ទំហំវីដេអូ/.test(t)) return 4;
  return 1;
}

function makeEl(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const k of kids) {
    if (k !== null && k !== undefined && k !== false) node.append(k);
  }
  return node;
}

export function tagSetupStepSections(scrollEl) {
  if (!scrollEl) return 0;
  let current = 'pro';
  let count = 0;
  for (const child of scrollEl.children) {
    if (child.id === 'kasSimpleExportCard') {
      child.dataset.kasStep = '4';
      count++;
      continue;
    }
    if (child.tagName === 'H2') current = String(classifyHeading(child.textContent));
    child.dataset.kasStep = String(current);
    count++;
  }
  return count;
}

export function initSimpleMode() {
  if (typeof document === 'undefined') return null;
  if (document.getElementById('kasSimpleToggle')) return null;
  const header = document.querySelector('header');
  const setup = document.getElementById('setup');
  const scrollEl = setup?.querySelector('.scroll');
  const goBox = setup?.querySelector('.go');
  if (!header || !setup || !scrollEl || !goBox) return null;

  let active = readPref();
  let currentStep = 1;

  const toggleBtn = makeEl('button', {
    type: 'button',
    id: 'kasSimpleToggle',
    title: 'ប្តូររវាង របៀបសាមញ្ញ (4 ជំហាន) និង របៀប Pro',
  });
  toggleBtn.setAttribute('aria-pressed', String(active));

  const stepper = makeEl('nav', { id: 'kasSimpleSteps', hidden: !active });
  stepper.setAttribute('aria-label', 'ជំហានបង្កើតវីដេអូ');

  const stepButtons = SIMPLE_STEPS.map(info => {
    const btn = makeEl(
      'button',
      { type: 'button', className: 'kas-step-btn', title: info.en },
      makeEl('b', { textContent: info.num }),
      makeEl('span', { textContent: info.label }),
    );
    btn.dataset.step = String(info.step);
    btn.addEventListener('click', () => setStep(info.step));
    stepper.append(btn);
    return btn;
  });

  const headerExportBtn = document.getElementById('export');
  const exportGoBtn = makeEl('button', {
    type: 'button',
    className: 'gold',
    textContent: '🎬 Export វីដេអូ MP4',
    disabled: Boolean(headerExportBtn?.disabled),
    onclick: () => { if (!headerExportBtn?.disabled) headerExportBtn?.click(); },
  });
  const exportCard = makeEl(
    'div',
    { id: 'kasSimpleExportCard', hidden: true },
    makeEl('p', { textContent: 'រួចរាល់ហើយ! ចុច Export ដើម្បីបង្កើតវីដេអូ MP4 ឬរក្សាទុកឯកសារជំនួយ៖' }),
    exportGoBtn,
    makeEl(
      'div',
      { className: 'kas-simple-export-row' },
      makeEl('button', { type: 'button', textContent: '🖼️ Thumbnail', onclick: () => document.getElementById('thumb')?.click() }),
      makeEl('button', { type: 'button', textContent: 'អក្សររត់ .srt', onclick: () => document.getElementById('srt')?.click() }),
      makeEl('button', { type: 'button', textContent: 'រក្សាទុកគម្រោង', onclick: () => document.getElementById('save')?.click() }),
      makeEl('button', { type: 'button', textContent: 'បើកគម្រោង', onclick: () => document.getElementById('open')?.click() }),
    ),
  );
  scrollEl.append(exportCard);

  const prevBtn = makeEl('button', { type: 'button', textContent: '← មុន', onclick: () => setStep(currentStep - 1) });
  const nextBtn = makeEl('button', { type: 'button', textContent: 'បន្ទាប់ →', onclick: () => setStep(currentStep + 1) });
  const navRow = makeEl('div', { id: 'kasSimpleNav', hidden: !active }, prevBtn, nextBtn);

  const topActions = header.querySelector('.top-actions');
  if (topActions) header.insertBefore(toggleBtn, topActions);
  else header.append(toggleBtn);
  setup.insertBefore(stepper, scrollEl);
  goBox.prepend(navRow);

  function syncDom() {
    tagSetupStepSections(scrollEl);
    document.body.classList.toggle('kas-simple-mode', active);
    toggleBtn.textContent = active ? '⚡ របៀប Pro' : '🧭 របៀបសាមញ្ញ';
    toggleBtn.setAttribute('aria-pressed', String(active));
    stepper.hidden = !active;
    navRow.hidden = !active;
    exportCard.hidden = !active || currentStep !== 4;

    for (const child of scrollEl.children) {
      const on = !active || child.dataset.kasStep === String(currentStep);
      child.dataset.kasStepActive = on ? '1' : '0';
    }
    for (const btn of stepButtons) {
      if (Number(btn.dataset.step) === currentStep) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    }
    prevBtn.disabled = currentStep <= 1;
    nextBtn.disabled = currentStep >= SIMPLE_STEPS.length;
    exportGoBtn.disabled = Boolean(headerExportBtn?.disabled);
  }

  function setStep(step) {
    currentStep = Math.max(1, Math.min(SIMPLE_STEPS.length, Number(step) || 1));
    syncDom();
    scrollEl.scrollTop = 0;
  }

  function setActive(on) {
    active = Boolean(on);
    writePref(active);
    syncDom();
  }

  toggleBtn.addEventListener('click', () => setActive(!active));

  // Keep newly injected children inside #setup .scroll tagged in Simple Mode
  const mo = typeof MutationObserver !== 'undefined'
    ? new MutationObserver(() => { if (active) syncDom(); })
    : null;
  mo?.observe(scrollEl, { childList: true });
  const exportMo = typeof MutationObserver !== 'undefined' && headerExportBtn
    ? new MutationObserver(() => { exportGoBtn.disabled = Boolean(headerExportBtn.disabled); })
    : null;
  if (headerExportBtn) exportMo?.observe(headerExportBtn, { attributes: true, attributeFilter: ['disabled'] });

  syncDom();
  return { setActive, setStep, isActive: () => active, getStep: () => currentStep };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initSimpleMode(), { once: true });
  else initSimpleMode();
}
