// Unified Update Checker UI (Web + Python Desktop App).
// For non-admin Desktop users, ALL GitHub/repo/developer URLs and release notes are strictly hidden —
// users only see the version number and a clean update-available alert.
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

let installed = false;
let dialog = null;
let banner = null;
let dismissedVersion = '';
const AUTO_RECHECK_MS = 30 * 60 * 1000;

function showUpdateBanner(data, hideLinks) {
  if (!data?.updateAvailable || !data.latestVersion || dismissedVersion === data.latestVersion) return;
  if (!banner) {
    banner = el('div', {
      id: 'kasUpdateBanner',
      role: 'alert',
      style: 'position:fixed;top:54px;right:14px;z-index:9999;max-width:360px;padding:10px 12px;border-radius:10px;border:1px solid #f59e0b;background:rgba(28,20,12,0.96);color:#fef3c7;box-shadow:0 10px 28px rgba(0,0,0,0.45);display:flex;flex-direction:column;gap:8px;font-size:12.5px;line-height:1.45;',
    });
    document.body.append(banner);
  }
  const msg = el('div', {
    textContent: hideLinks
      ? `✨ មានកំណែថ្មី v${data.latestVersion}! (បច្ចុប្បន្ន v${data.currentVersion}) — សូមទាក់ទង Admin ដើម្បី Update។`
      : `✨ មានកំណែថ្មី v${data.latestVersion}! (បច្ចុប្បន្ន v${data.currentVersion})`,
  });
  const row = el('div', { style: 'display:flex;gap:8px;justify-content:flex-end;' });
  const btnInfo = el('button', {
    type: 'button',
    className: 'kas-primary-btn',
    textContent: 'មើលព័ត៌មាន',
    style: 'padding:4px 10px;font-size:12px;',
    onclick: () => runCheck(true, true),
  });
  const btnClose = el('button', {
    type: 'button',
    className: 'kas-cg-btn-sm',
    textContent: 'បិទ',
    style: 'padding:4px 10px;font-size:12px;',
    onclick: () => {
      dismissedVersion = data.latestVersion;
      if (banner) banner.hidden = true;
    },
  });
  row.append(btnInfo, btnClose);
  banner.replaceChildren(msg, row);
  banner.hidden = false;
}

function openExternal(url) {
  if (!url || !/^https?:\/\//i.test(url)) return;
  if (window.pywebview?.api?.openExternal) return window.pywebview.api.openExternal(url);
  window.open(url, '_blank', 'noopener,noreferrer');
}

function ensureDialog() {
  if (dialog) return dialog;
  dialog = el('dialog', { id: 'kasUpdateDialog', className: 'kas-modal' });
  const head = el('div', { className: 'kas-slm-head' },
    el('h3', { textContent: '🔄 ពិនិត្យកំណែថ្មី (Update)' }),
    el('button', { type: 'button', className: 'plain', textContent: 'បិទ', onclick: () => dialog.close() }),
  );
  const body = el('div', { id: 'kasUpdateBody', style: 'font-size:13px;line-height:1.6;white-space:pre-wrap;' });
  const actions = el('div', { className: 'kas-pk-actions', style: 'margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;' });
  const btnRefresh = el('button', {
    type: 'button',
    className: 'kas-cg-btn-sm',
    textContent: '↻ ពិនិត្យម្តងទៀត',
    onclick: () => runCheck(true, true),
  });
  const btnOpen = el('button', {
    id: 'kasUpdateOpenBtn',
    type: 'button',
    className: 'kas-primary-btn',
    textContent: '🌐 បើកទំព័រទាញយក',
    hidden: true,
  });
  actions.append(btnRefresh, btnOpen);
  dialog.append(head, body, actions);
  document.body.append(dialog);
  return dialog;
}

async function runCheck(force = false, showModal = false) {
  const pill = $('kasVersionBtn');
  if (showModal) {
    ensureDialog();
    $('kasUpdateBody').textContent = '⏳ កំពុងពិនិត្យកំណែថ្មី...';
    if (!dialog.open) dialog.showModal();
  }
  try {
    const r = await fetch(`/api/updates/check${force ? '?force=1' : ''}`, { cache: 'no-store' });
    const data = await r.json();
    const hideLinks = Boolean(data.hideDeveloperLinks || window.__KAS_HIDE_DEV_LINKS__);
    if (pill) {
      if (data.updateAvailable) {
        pill.textContent = `⬆ v${data.latestVersion}`;
        pill.classList.add('gold');
        pill.title = `មានកំណែថ្មី v${data.latestVersion} (បច្ចុប្បន្ន v${data.currentVersion})`;
        if (!showModal) showUpdateBanner(data, hideLinks);
      } else {
        pill.textContent = `v${data.currentVersion || '1.0.0'}`;
        pill.classList.remove('gold');
        pill.title = 'កំណែបច្ចុប្បន្ន';
        if (banner) banner.hidden = true;
      }
    }
    if (!showModal) return data;
    const body = $('kasUpdateBody');
    const openBtn = $('kasUpdateOpenBtn');
    if (data.ok && data.updateAvailable) {
      if (hideLinks) {
        body.textContent = `✨ មានកំណែថ្មី v${data.latestVersion}!\nកំណែបច្ចុប្បន្ន៖ v${data.currentVersion}\n\nសូមទាក់ទង Admin ដើម្បីទទួលកំណែ Update ថ្មី។`;
        openBtn.hidden = true;
      } else {
        const lines = [
          `✨ មានកំណែថ្មី: v${data.latestVersion} (បច្ចុប្បន្ន: v${data.currentVersion})`,
          data.notes ? `\n${data.notes}` : '',
          '\n• Web: update-web.bat / update-web.sh',
          '• Python App: download installer from Releases',
        ];
        body.textContent = lines.filter(Boolean).join('\n');
        openBtn.hidden = !data.releaseUrl;
        openBtn.onclick = () => openExternal(data.releaseUrl);
      }
    } else if (data.ok) {
      body.textContent = `✅ អ្នកកំពុងប្រើកំណែថ្មីបំផុត (v${data.currentVersion})!`;
      openBtn.hidden = hideLinks || !data.releaseUrl;
      if (!hideLinks) openBtn.onclick = () => openExternal(data.releaseUrl);
    } else {
      body.textContent = hideLinks
        ? '⚠ មិនអាចពិនិត្យកំណែថ្មីបានទេនៅពេលនេះ។ សូមព្យាយាមម្តងទៀតពេលក្រោយ។'
        : `⚠ មិនអាចភ្ជាប់ទៅ Update server (${data.error || 'offline'})។`;
      openBtn.hidden = hideLinks || !data.releaseUrl;
      if (!hideLinks) openBtn.onclick = () => openExternal(data.releaseUrl);
    }
    return data;
  } catch (err) {
    if (showModal && $('kasUpdateBody')) {
      $('kasUpdateBody').textContent = '⚠ មិនអាចពិនិត្យកំណែថ្មីបានទេ។';
    }
    return null;
  }
}

export function initUpdateCheckerUi() {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  const topActions = document.querySelector('header .top-actions');
  if (topActions && !$('kasVersionBtn')) {
    const btn = el('button', {
      id: 'kasVersionBtn',
      type: 'button',
      textContent: 'v...',
      title: 'ពិនិត្យកំណែថ្មី',
      onclick: () => runCheck(true, true),
    });
    topActions.prepend(btn);
  }

  fetch('/api/version', { cache: 'no-store' })
    .then(r => r.json())
    .then(info => {
      if (info?.hideDeveloperLinks) window.__KAS_HIDE_DEV_LINKS__ = true;
      const btn = $('kasVersionBtn');
      if (btn && info?.version) {
        btn.textContent = `v${info.version}`;
        btn.title = `${info.mode || 'web'} · v${info.version}`;
      }
    })
    .catch(() => {});

  setTimeout(() => { runCheck(false, false).catch(() => {}); }, 5000);
  setInterval(() => { runCheck(true, false).catch(() => {}); }, AUTO_RECHECK_MS);
}
