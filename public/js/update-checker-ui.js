// Unified Update Checker UI (Web + Python Desktop App).
// For non-admin Desktop users, ALL GitHub/repo/developer URLs are strictly hidden —
// users see the version number, clean Khmer What's New release info, and a one-click update alert.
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
let autoApplyPending = false;
const AUTO_RECHECK_MS = 15 * 60 * 1000;

function showUpdateBanner(data, hideLinks) {
  if (!data?.updateAvailable || !data.latestVersion || dismissedVersion === data.latestVersion) return;
  if (!banner) {
    banner = el('div', {
      id: 'kasUpdateBanner',
      role: 'alert',
      style: 'position:fixed;top:54px;right:14px;z-index:9999;max-width:390px;padding:12px 14px;border-radius:12px;border:1.5px solid #f59e0b;background:rgba(28,20,12,0.97);color:#fef3c7;box-shadow:0 12px 34px rgba(0,0,0,0.55);display:flex;flex-direction:column;gap:9px;font-size:12.5px;line-height:1.5;',
    });
    document.body.append(banner);
  }
  const canAuto = Boolean(data.canAutoUpdate || data.hasInstaller);
  const previewBullets = String(data.whatsNew || '')
    .split('\n')
    .filter(l => l.trim().startsWith('•'))
    .slice(0, 3)
    .join('\n');
  const msg = el('div', {
    textContent: canAuto
      ? `✨ មានកំណែថ្មី v${data.latestVersion}! (បច្ចុប្បន្ន v${data.currentVersion})\nចុច «Update ឥឡូវនេះ» ដើម្បីទាញយក & ដំឡើងស្វ័យប្រវត្តិ។${previewBullets ? '\n\n' + previewBullets : ''}`
      : (hideLinks
          ? `✨ មានកំណែថ្មី v${data.latestVersion}! (បច្ចុប្បន្ន v${data.currentVersion}) — សូមទាក់ទង Admin ដើម្បី Update។${previewBullets ? '\n\n' + previewBullets : ''}`
          : `✨ មានកំណែថ្មី v${data.latestVersion}! (បច្ចុប្បន្ន v${data.currentVersion})${previewBullets ? '\n\n' + previewBullets : ''}`),
    style: 'white-space:pre-line;',
  });
  const row = el('div', { style: 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;' });
  if (canAuto) {
    row.append(el('button', {
      type: 'button',
      className: 'kas-primary-btn',
      textContent: '⚡ Update ឥឡូវនេះ',
      style: 'padding:5px 12px;font-size:12px;background:#f59e0b;border-color:#fbbf24;color:#111827;font-weight:700;',
      onclick: () => {
        if (banner) banner.hidden = true;
        ensureDialog();
        if (!dialog.open) dialog.showModal();
        autoApplyPending = true;
        startInAppDownload();
      },
    }));
  }
  const btnInfo = el('button', {
    type: 'button',
    className: 'kas-cg-btn-sm',
    textContent: 'មើលព័ត៌មាន',
    style: 'padding:5px 10px;font-size:12px;',
    onclick: () => runCheck(true, true),
  });
  const btnClose = el('button', {
    type: 'button',
    className: 'kas-cg-btn-sm',
    textContent: 'បិទ',
    style: 'padding:5px 10px;font-size:12px;',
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
  const api = window.pywebview?.api || window.parent?.pywebview?.api;
  if (api?.openExternal) return api.openExternal(url);
  window.open(url, '_blank', 'noopener,noreferrer');
}

function renderChangelogNodes(changelog, highlightVersion = '') {
  if (!Array.isArray(changelog) || !changelog.length) return null;
  const wrap = el('details', {
    open: Boolean(highlightVersion),
    style: 'margin-top:10px;border:1px solid rgba(251,191,36,0.32);border-radius:10px;padding:8px 10px;background:rgba(15,12,24,0.6);max-height:260px;overflow:auto;',
  });
  wrap.append(el('summary', {
    textContent: '📜 ព័ត៌មាន Update ថ្មីៗ (បន្ថែម & កែសម្រួល)',
    style: 'cursor:pointer;font-weight:700;color:#fde68a;font-size:12.5px;',
  }));
  for (const item of changelog) {
    const isNew = highlightVersion && item.version === String(highlightVersion).replace(/^v/i, '');
    const card = el('div', {
      style: `margin-top:9px;padding:8px 10px;border-radius:8px;border:1px solid ${isNew ? 'rgba(245,158,11,0.72)' : 'rgba(255,255,255,0.12)'};background:${isNew ? 'rgba(245,158,11,0.12)' : 'rgba(255,255,255,0.03)'};font-size:12px;line-height:1.55;`,
    });
    card.append(el('div', {
      textContent: `v${item.version}${item.date ? ` · ${item.date}` : ''}${item.title ? ` — ${item.title}` : ''}`,
      style: 'font-weight:700;color:#fef3c7;margin-bottom:4px;',
    }));
    if (Array.isArray(item.added) && item.added.length) {
      card.append(el('div', { textContent: '➕ បន្ថែមថ្មី៖', style: 'color:#86efac;font-weight:600;margin-top:2px;' }));
      for (const a of item.added) card.append(el('div', { textContent: `• ${a}`, style: 'padding-left:8px;color:#e5e7eb;' }));
    }
    if (Array.isArray(item.fixed) && item.fixed.length) {
      card.append(el('div', { textContent: '🛠 កែសម្រួល៖', style: 'color:#93c5fd;font-weight:600;margin-top:4px;' }));
      for (const f of item.fixed) card.append(el('div', { textContent: `• ${f}`, style: 'padding-left:8px;color:#e5e7eb;' }));
    }
    wrap.append(card);
  }
  return wrap;
}

function ensureDialog() {
  if (dialog) return dialog;
  dialog = el('dialog', { id: 'kasUpdateDialog', className: 'kas-modal' });
  const head = el('div', { className: 'kas-slm-head' },
    el('h3', { textContent: '🔄 ពិនិត្យកំណែថ្មី (Update)' }),
    el('button', { type: 'button', className: 'plain', textContent: 'បិទ', onclick: () => dialog.close() }),
  );
  const body = el('div', { id: 'kasUpdateBody', style: 'font-size:13px;line-height:1.6;white-space:pre-wrap;' });
  const logBox = el('div', { id: 'kasUpdateLogBox' });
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
  const btnDownload = el('button', {
    id: 'kasUpdateDlBtn',
    type: 'button',
    className: 'kas-primary-btn',
    textContent: '⚡ Update ឥឡូវនេះ',
    style: 'background:#f59e0b;border-color:#fbbf24;color:#111827;font-weight:700;',
    hidden: true,
    onclick: () => {
      autoApplyPending = true;
      startInAppDownload();
    },
  });
  const btnInstall = el('button', {
    id: 'kasUpdateInstallBtn',
    type: 'button',
    className: 'kas-primary-btn',
    textContent: '🚀 ដំឡើង & បើកឡើងវិញ',
    hidden: true,
    onclick: () => applyReadyUpdate(),
  });
  actions.append(btnRefresh, btnDownload, btnInstall, btnOpen);
  dialog.append(head, body, logBox, actions);
  document.body.append(dialog);
  return dialog;
}

async function applyReadyUpdate() {
  const instBtn = $('kasUpdateInstallBtn');
  if (instBtn) instBtn.disabled = true;
  const api = window.pywebview?.api || window.parent?.pywebview?.api;
  const hasNativeInstall = Boolean(api && typeof api.installUpdateAndQuit === 'function');
  const r = await fetch('/api/updates/install', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preferNativeBridge: hasNativeInstall }),
  });
  const j = await r.json().catch(() => ({}));
  const body = $('kasUpdateBody');
  if (!r.ok || !j.ok) {
    if (body) body.textContent = `⚠ ${j.error || 'មិនអាចដំឡើង Update បានទេ'}`;
    if (instBtn) instBtn.disabled = false;
    return;
  }
  if (j.mode === 'in-place' && j.relaunch) {
    if (body) body.textContent = `🚀 កំពុងបើកកម្មវិធីឡើងវិញទៅកំណែ v${j.version}...`;
    if (api?.restartApp) {
      setTimeout(() => { api.restartApp(); }, 450);
    } else if (body) {
      body.textContent = `✅ បានត្រៀម Update v${j.version} រួចរាល់! សូមបិទ ហើយបើកកម្មវិធីឡើងវិញដើម្បីប្រើកំណែថ្មី។`;
    }
    return;
  }
  if (j.useNativeBridge && hasNativeInstall && j.fileName) {
    if (body) body.textContent = '🚀 កំពុងបិទកម្មវិធីនេះ និងដំឡើងកំណែថ្មីដោយស្វ័យប្រវត្តិ...';
    const ok = await Promise.resolve(api.installUpdateAndQuit(j.fileName)).catch(() => false);
    if (!ok) {
      if (body) body.textContent = '⚠ មិនអាចបើកកម្មវិធីដំឡើង Update បានទេ។ សូមសាកម្តងទៀត។';
      if (instBtn) instBtn.disabled = false;
    }
    return;
  }
  if (body) {
    body.textContent = j.autoClosing
      ? '🚀 កំពុងបិទកម្មវិធីនេះ និងបើកកម្មវិធីដំឡើង Update ដោយស្វ័យប្រវត្តិ...'
      : '🚀 បានបើកកម្មវិធីដំឡើង Update ហើយ — សូមបិទកម្មវិធីនេះបន្តិចដើម្បីបញ្ចប់ការដំឡើង។';
  }
  if (j.autoClosing) {
    setTimeout(() => {
      if ($('kasUpdateBody')) {
        $('kasUpdateBody').textContent = '⏳ បើផ្ទាំងនេះមិនទាន់បិទដោយស្វ័យប្រវត្តិទេ សូមចុច X បិទកម្មវិធីម្តង ឬទាក់ទង Admin។';
      }
      if (instBtn) instBtn.disabled = false;
    }, 12000);
  }
}

let dlTimer = null;
async function pollDownloadStatus() {
  try {
    const r = await fetch('/api/updates/download/status', { cache: 'no-store' });
    const st = await r.json();
    const body = $('kasUpdateBody');
    const dlBtn = $('kasUpdateDlBtn');
    const instBtn = $('kasUpdateInstallBtn');
    if (st.status === 'downloading' || st.status === 'extracting') {
      const pct = Math.round((st.progress || 0) * 100);
      if (body) {
        body.textContent = st.status === 'extracting'
          ? `📦 កំពុងរៀបចំដំឡើងកំណែ v${st.version}... (${pct}%)\n(ទិន្នន័យ & License របស់អ្នកត្រូវបានរក្សាទុក)`
          : `⏳ កំពុងទាញយកកំណែថ្មី v${st.version}... (${pct}%)\nសូមរង់ចាំបន្តិច កម្មវិធីនឹង Update ដោយស្វ័យប្រវត្តិ។`;
      }
      if (dlBtn) dlBtn.disabled = true;
      return;
    }
    if (dlTimer) { clearInterval(dlTimer); dlTimer = null; }
    if (dlBtn) dlBtn.disabled = false;
    if (st.status === 'verified' && st.readyToInstall) {
      if (body) {
        body.textContent = st.mode === 'in-place'
          ? `✅ រៀបចំកំណែថ្មី v${st.version} រួចរាល់!\nចុច «🚀 ដំឡើង & បើកឡើងវិញ» ដើម្បីចូលកំណែថ្មី។`
          : `✅ ទាញយក & ផ្ទៀងផ្ទាត់ SHA-256 រួចរាល់ (v${st.version})!\nចុច «🚀 ដំឡើង & បើកឡើងវិញ» ដើម្បីដំឡើង។`;
      }
      if (dlBtn) dlBtn.hidden = true;
      if (instBtn) instBtn.hidden = false;
      if (autoApplyPending) {
        autoApplyPending = false;
        applyReadyUpdate();
      }
    } else if (st.status === 'error') {
      autoApplyPending = false;
      if (body) body.textContent = `⚠ Update បរាជ័យ៖ ${st.error || 'error'}`;
    }
  } catch { /* ignore */ }
}

async function startInAppDownload() {
  const dlBtn = $('kasUpdateDlBtn');
  if (dlBtn) dlBtn.disabled = true;
  if ($('kasUpdateBody')) $('kasUpdateBody').textContent = '⏳ កំពុងចាប់ផ្តើមទាញយកកំណែថ្មី...';
  const r = await fetch('/api/updates/download', { method: 'POST' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    autoApplyPending = false;
    if ($('kasUpdateBody')) $('kasUpdateBody').textContent = `⚠ ${j.error || 'មិនអាចទាញយកបានទេ'}`;
    if (dlBtn) dlBtn.disabled = false;
    return;
  }
  if (dlTimer) clearInterval(dlTimer);
  dlTimer = setInterval(pollDownloadStatus, 650);
  pollDownloadStatus();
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
    const logBox = $('kasUpdateLogBox');
    if (logBox) logBox.replaceChildren();
    const openBtn = $('kasUpdateOpenBtn');
    const dlBtn = $('kasUpdateDlBtn');
    const instBtn = $('kasUpdateInstallBtn');
    if (dlBtn) dlBtn.hidden = true;
    if (instBtn) instBtn.hidden = true;
    if (data.ok && data.updateAvailable) {
      const canAuto = Boolean(data.canAutoUpdate || data.hasInstaller);
      const wn = data.whatsNew ? `\n\n${data.whatsNew}` : '';
      if (hideLinks) {
        body.textContent = canAuto
          ? `✨ មានកំណែថ្មី v${data.latestVersion}!\nកំណែបច្ចុប្បន្ន៖ v${data.currentVersion}${wn}\n\nចុច «⚡ Update ឥឡូវនេះ» ដើម្បីទាញយក និងដំឡើងទៅកំណែថ្មីដោយស្វ័យប្រវត្តិ (License & ទិន្នន័យត្រូវបានរក្សាទុកទាំងស្រុង)។`
          : `✨ មានកំណែថ្មី v${data.latestVersion}!\nកំណែបច្ចុប្បន្ន៖ v${data.currentVersion}${wn}\n\nសូមទាក់ទង Admin ដើម្បីទទួលកំណែ Update ថ្មី។`;
        openBtn.hidden = true;
        if (dlBtn) dlBtn.hidden = !canAuto;
      } else {
        const lines = [
          `✨ មានកំណែថ្មី: v${data.latestVersion} (បច្ចុប្បន្ន: v${data.currentVersion})`,
          data.whatsNew || data.notes ? `\n${data.whatsNew || data.notes}` : '',
          '\n• Web: update-web.bat / update-web.sh',
          '• Python App: ចុច «Update ឥឡូវនេះ» ឬទាញយក Installer',
        ];
        body.textContent = lines.filter(Boolean).join('\n');
        openBtn.hidden = !data.releaseUrl;
        openBtn.onclick = () => openExternal(data.releaseUrl);
        if (dlBtn) dlBtn.hidden = !canAuto;
      }
      const logNode = renderChangelogNodes(data.changelog, data.latestVersion);
      if (logBox && logNode) logBox.append(logNode);
    } else if (data.ok) {
      body.textContent = `✅ អ្នកកំពុងប្រើកំណែថ្មីបំផុត (v${data.currentVersion})!`;
      const logNode = renderChangelogNodes(data.changelog, data.currentVersion);
      if (logBox && logNode) logBox.append(logNode);
      openBtn.hidden = hideLinks || !data.releaseUrl;
      if (!hideLinks) openBtn.onclick = () => openExternal(data.releaseUrl);
    } else {
      body.textContent = hideLinks
        ? '⚠ មិនអាចពិនិត្យកំណែថ្មីបានទេនៅពេលនេះ។ សូមព្យាយាមម្តងទៀតពេលក្រោយ។'
        : `⚠ មិនអាចភ្ជាប់ទៅ Update server (${data.error || 'offline'})។`;
      const logNode = renderChangelogNodes(data.changelog, data.currentVersion);
      if (logBox && logNode) logBox.append(logNode);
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

  const isSecondaryTab = () => {
    try {
      return window.parent && window.parent !== window && window.__KAS_IS_UPDATE_LEADER__ === false;
    } catch {
      return false;
    }
  };

  setTimeout(() => { if (!isSecondaryTab()) runCheck(false, false).catch(() => {}); }, 2500);
  setInterval(() => { if (!isSecondaryTab()) runCheck(true, false).catch(() => {}); }, AUTO_RECHECK_MS);
}
