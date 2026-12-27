// Desktop-Only User License Login UI (NO admin button, NO admin panel, NO developer links).
// Activates ONLY when GET /api/desktop-auth/status returns { desktopOnly: true } (Python Desktop App).
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

let installed = false;
let lockModal = null;
let guardsInstalled = false;

function injectStyles() {
  if ($('kasDeskAuthCss')) return;
  const style = document.createElement('style');
  style.id = 'kasDeskAuthCss';
  style.textContent = `
    dialog.kas-desk-lock {
      border: 1px solid #2e3b59; border-radius: 16px; background: #121826; color: #eef3fb;
      padding: 26px; width: min(470px, 94vw); box-shadow: 0 24px 64px rgba(0,0,0,.72);
    }
    dialog.kas-desk-lock::backdrop { background: rgba(7, 10, 18, 0.94); backdrop-filter: blur(10px); }
    dialog.kas-desk-lock h2 { margin: 0 0 6px; font-size: 20px; color: #ffe97a; }
    dialog.kas-desk-lock p.sub { margin: 0 0 14px; font-size: 13px; color: #94a3b8; line-height: 1.5; }
    dialog.kas-desk-lock label { display: block; font-size: 12px; color: #cbd5e1; margin-bottom: 10px; }
    dialog.kas-desk-lock input, dialog.kas-desk-lock textarea {
      width: 100%; margin-top: 4px; padding: 9px 12px; border-radius: 9px;
      border: 1px solid #2d3a55; background: #0c111d; color: #fff; font-size: 13.5px;
      box-sizing: border-box; font-family: inherit;
    }
    dialog.kas-desk-lock textarea { min-height: 78px; resize: vertical; word-break: break-all; font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
    .kdl-mid-box {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      background: #0b111e; border: 1px dashed #4f8cff; border-radius: 10px;
      padding: 10px 12px; margin-bottom: 14px;
    }
    .kdl-mid-code { font-family: ui-monospace, Consolas, monospace; font-size: 14px; font-weight: 700; color: #7ce8ff; letter-spacing: 0.5px; }
    .kdl-btn { padding: 8px 12px; border-radius: 8px; border: 1px solid #324364; background: #1c2840; color: #e2e8f0; cursor: pointer; font-size: 12.5px; font-weight: 600; }
    .kdl-btn.primary { background: #3b82f6; border-color: #3b82f6; color: #fff; }
    .kdl-btn.gold { background: #d97706; border-color: #f59e0b; color: #fff; width: 100%; padding: 10px; font-size: 14px; }
    dialog.kas-desk-lock .err { color: #f87171; font-size: 12.5px; min-height: 18px; margin: 6px 0; }
    dialog.kas-desk-lock .ok { color: #86efac; font-size: 12.5px; min-height: 18px; margin: 6px 0; }
  `;
  document.head.append(style);
}

// Deter casual inspection/modification for licensed Desktop users (inputs/textareas stay editable!)
function installUserProtectionGuards() {
  if (guardsInstalled) return;
  guardsInstalled = true;
  document.addEventListener('contextmenu', e => {
    const tag = e.target?.tagName || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    e.preventDefault();
  });
  document.addEventListener('keydown', e => {
    const key = String(e.key || '').toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (
      e.key === 'F12' ||
      (ctrl && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
      (ctrl && ['u', 's'].includes(key))
    ) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

async function copyText(text, msgEl) {
  try {
    await navigator.clipboard.writeText(text);
    msgEl.className = 'ok';
    msgEl.textContent = '✅ បានចម្លង Machine ID រួចរាល់ (Copied)!';
  } catch {
    msgEl.className = 'err';
    msgEl.textContent = '⚠ សូម Select Machine ID ហើយចុច Ctrl+C';
  }
}

function showLicenseModal(machineId) {
  injectStyles();
  if (lockModal) lockModal.remove();
  const dlg = el('dialog', { className: 'kas-desk-lock' });
  dlg.addEventListener('cancel', e => e.preventDefault());

  const msgEl = el('p', { className: 'err' });
  const midBox = el('div', { className: 'kdl-mid-box' },
    el('span', { className: 'kdl-mid-code', textContent: machineId || 'KAS-UNKNOWN' }),
    el('button', { type: 'button', className: 'kdl-btn primary', textContent: '📋 Copy Machine ID', onclick: () => copyText(machineId || '', msgEl) }),
  );
  const nameIn = el('input', { type: 'text', placeholder: 'ឈ្មោះដែល Admin បានផ្ដល់ឱ្យ', autocomplete: 'name', required: true });
  const keyIn = el('textarea', { placeholder: 'KAS1.xxxxx.xxxxx', required: true, spellcheck: false });
  const submit = el('button', { type: 'submit', className: 'kdl-btn gold', textContent: '🚀 ចូលប្រើ (Activate & Login)' });

  const form = el('form');
  form.append(
    el('h2', { textContent: '🔐 Khmer Animator AI Studio' }),
    el('p', { className: 'sub', textContent: 'ចម្លង Machine ID ខាងក្រោមផ្ញើទៅ Admin ដើម្បីទទួលឈ្មោះ និង License Key។' }),
    midBox,
    el('label', {}, 'ឈ្មោះអ្នកប្រើ (Licensed Name)', nameIn),
    el('label', {}, 'License Key', keyIn),
    msgEl,
    submit,
  );

  form.onsubmit = async e => {
    e.preventDefault();
    msgEl.className = 'err';
    msgEl.textContent = '';
    submit.disabled = true;
    try {
      const r = await fetch('/api/desktop-auth/license-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ name: nameIn.value.trim(), licenseKey: keyIn.value.trim() }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      dlg.close();
      location.reload();
    } catch (err) {
      msgEl.textContent = err.message || 'License invalid';
    } finally {
      submit.disabled = false;
    }
  };

  dlg.append(form);
  document.body.append(dlg);
  lockModal = dlg;
  dlg.showModal();
}

function mountHeaderControls(user) {
  const top = document.querySelector('header .top-actions');
  if (!top) return;
  ['kasDeskUserChip', 'kasDeskLogoutBtn'].forEach(id => $(id)?.remove());

  const expTxt = user.license?.isLifetime ? 'Lifetime' : `${user.license?.daysLeft ?? 0}d left`;
  const userChip = el('button', {
    id: 'kasDeskUserChip',
    type: 'button',
    textContent: `👤 ${user.displayName} · ${expTxt}`,
    title: `Plan: ${user.license?.planLabel || 'Active'}`,
  });
  const logoutBtn = el('button', {
    id: 'kasDeskLogoutBtn',
    type: 'button',
    textContent: '🚪 ចាកចេញ',
    title: 'ចាកចេញ',
    onclick: async () => {
      await fetch('/api/desktop-auth/logout', { method: 'POST' }).catch(() => {});
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'kas:desktop-logout' }, location.origin);
      } else {
        location.reload();
      }
    },
  });
  top.prepend(userChip);
  top.append(logoutBtn);
}

export function initDesktopAuthUi() {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  fetch('/api/desktop-auth/status', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(st => {
      if (!st || !st.desktopOnly) return;
      window.__KAS_HIDE_DEV_LINKS__ = true;
      installUserProtectionGuards();
      if (!st.authenticated) showLicenseModal(st.machineId);
      else if (st.user) mountHeaderControls(st.user);
    })
    .catch(() => {});
}
