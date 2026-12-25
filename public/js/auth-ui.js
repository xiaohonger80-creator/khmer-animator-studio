// Lightweight Login / API-Key Gate Modal (activates ONLY when the server enables Auth).
// Zero UI footprint in open local mode. Automatically intercepts 401 responses & retries after login.
let modal = null;
let authState = { authEnabled: false, authenticated: true, loginEnabled: false, apiKeyEnabled: false };
let installed = false;

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

function buildModal() {
  if (modal) return modal;
  const dlg = el('dialog', { id: 'kasAuthModal', className: 'kas-modal kas-auth-modal' });
  const form = el('form', { className: 'kas-auth-form' });
  const title = el('h3', { textContent: '🔐 ចូលប្រើប្រាស់ Khmer Animator Studio' });
  const desc = el('p', { className: 'hint', textContent: 'Server នេះបានបើកប្រព័ន្ធការពារ (Login / API Key)។ សូមបញ្ចូលព័ត៌មានដើម្បីបន្ត។' });
  const userIn = el('input', { type: 'text', placeholder: 'ឈ្មោះអ្នកប្រើ (Username)', autocomplete: 'username' });
  const passIn = el('input', { type: 'password', placeholder: 'ពាក្យសម្ងាត់ (Password)', autocomplete: 'current-password' });
  const keyIn = el('input', { type: 'password', placeholder: 'ឬ បញ្ចូល API Key', autocomplete: 'off' });
  const msg = el('p', { className: 'kas-auth-err' });
  const submit = el('button', { type: 'submit', className: 'kas-primary-btn', textContent: 'ចូលគណនី' });

  const credWrap = el('div', { className: 'kas-auth-group' }, userIn, passIn);
  const keyWrap = el('div', { className: 'kas-auth-group' }, keyIn);
  form.append(title, desc, credWrap, keyWrap, msg, submit);
  dlg.append(form);

  form.onsubmit = async e => {
    e.preventDefault();
    submit.disabled = true;
    msg.textContent = '';
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: userIn.value.trim(),
          password: passIn.value,
          apiKey: keyIn.value.trim(),
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'ចូលមិនបាន');
      authState.authenticated = true;
      dlg.close();
      mountLogoutButton();
      window.dispatchEvent(new CustomEvent('kas:auth-ok'));
    } catch (err) {
      msg.textContent = err.message || 'ចូលមិនបាន';
    } finally {
      submit.disabled = false;
    }
  };

  document.body.append(dlg);
  modal = { dlg, credWrap, keyWrap, msg };
  return modal;
}

export function openAuthModal() {
  const m = buildModal();
  m.credWrap.hidden = !authState.loginEnabled;
  m.keyWrap.hidden = !authState.apiKeyEnabled;
  m.msg.textContent = '';
  if (!m.dlg.open) m.dlg.showModal();
}

function mountLogoutButton() {
  if (!authState.authEnabled || !authState.authenticated) return;
  if (document.getElementById('kasLogoutBtn')) return;
  const top = document.querySelector('.top-actions');
  if (!top) return;
  const btn = el('button', {
    id: 'kasLogoutBtn',
    type: 'button',
    textContent: '🚪 ចាកចេញ',
    title: 'ចាកចេញពីគណនី',
    onclick: async () => {
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      authState.authenticated = false;
      btn.remove();
      openAuthModal();
    },
  });
  top.append(btn);
}

export function initAuthUi() {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  // Listen for 401 signals emitted by perf-tabs fetch wrapper
  window.addEventListener('kas:auth-required', () => openAuthModal());

  fetch('/api/auth/status')
    .then(r => (r.ok ? r.json() : null))
    .then(st => {
      if (!st) return;
      authState = st;
      if (st.authEnabled && !st.authenticated) openAuthModal();
      else if (st.authEnabled && st.authenticated) mountLogoutButton();
      if (st.publicMode) {
        const df = document.getElementById('doneFolder');
        const tf = document.getElementById('thumbFolder');
        if (df) df.hidden = true;
        if (tf) tf.hidden = true;
      }
    })
    .catch(() => {});
}
