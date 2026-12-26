// Desktop-Only User Login (Machine ID + Name + Ed25519 License), Anti-Inspect Guards, & Admin Dashboard UI.
// Activates ONLY when GET /api/desktop-auth/status returns { desktopOnly: true } (Python Desktop App).
// Zero DOM footprint and zero behavioral change in Web mode.
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const fmtTime = ts => (ts ? new Date(Number(ts)).toLocaleString() : '—');
const fmtDate = ts => (ts ? new Date(Number(ts)).toLocaleDateString() : 'Lifetime');

let installed = false;
let lockModal = null;
let adminModal = null;
let activeTab = 'licenses';
let guardsInstalled = false;

function injectStyles() {
  if ($('kasDeskAuthCss')) return;
  const style = document.createElement('style');
  style.id = 'kasDeskAuthCss';
  style.textContent = `
    dialog.kas-desk-lock {
      border: 1px solid #2e3b59; border-radius: 16px; background: #121826; color: #eef3fb;
      padding: 26px; width: min(470px, 94vw); box-shadow: 0 24px 64px rgba(0,0,0,.7);
    }
    dialog.kas-desk-lock::backdrop { background: rgba(7, 10, 18, 0.92); backdrop-filter: blur(10px); }
    dialog.kas-desk-lock h2 { margin: 0 0 6px; font-size: 20px; color: #ffe97a; }
    dialog.kas-desk-lock p.sub { margin: 0 0 14px; font-size: 13px; color: #94a3b8; line-height: 1.5; }
    dialog.kas-desk-lock label { display: block; font-size: 12px; color: #cbd5e1; margin-bottom: 10px; }
    dialog.kas-desk-lock input, dialog.kas-desk-lock textarea {
      width: 100%; margin-top: 4px; padding: 9px 12px; border-radius: 9px;
      border: 1px solid #2d3a55; background: #0c111d; color: #fff; font-size: 13.5px;
      box-sizing: border-box; font-family: inherit;
    }
    dialog.kas-desk-lock textarea { min-height: 76px; resize: vertical; word-break: break-all; font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
    .kdl-mid-box {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      background: #0b111e; border: 1px dashed #4f8cff; border-radius: 10px;
      padding: 10px 12px; margin-bottom: 14px;
    }
    .kdl-mid-code { font-family: ui-monospace, Consolas, monospace; font-size: 14px; font-weight: 700; color: #7ce8ff; letter-spacing: 0.5px; }
    .kdl-switch { margin-top: 12px; text-align: center; }
    .kdl-switch button { background: none; border: none; color: #64748b; font-size: 11.5px; cursor: pointer; text-decoration: underline; }
    .kdl-switch button:hover { color: #cbd5e1; }
    dialog.kas-desk-lock .err { color: #f87171; font-size: 12.5px; min-height: 18px; margin: 6px 0; }
    dialog.kas-desk-lock .ok { color: #86efac; font-size: 12px; margin: 4px 0; }
    dialog.kas-desk-admin {
      border: 1px solid #2e3b59; border-radius: 16px; background: #111725; color: #eef3fb;
      padding: 20px; width: min(1020px, 95vw); max-height: 88vh; overflow: auto;
      box-shadow: 0 24px 70px rgba(0,0,0,.75);
    }
    dialog.kas-desk-admin::backdrop { background: rgba(5, 8, 15, 0.78); backdrop-filter: blur(4px); }
    .kda-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; }
    .kda-head h2 { margin: 0; font-size: 18px; color: #ffe97a; }
    .kda-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; border-bottom: 1px solid #23304a; padding-bottom: 8px; }
    .kda-tabs button { padding: 7px 12px; border-radius: 8px; border: 1px solid #2b3854; background: #161f31; color: #cbd5e1; cursor: pointer; font-size: 12.5px; }
    .kda-tabs button.on { background: #2c4a86; color: #fff; border-color: #4f8cff; }
    .kda-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 14px; }
    .kda-kpi { background: #172133; border: 1px solid #24324c; border-radius: 11px; padding: 12px; }
    .kda-kpi .lbl { font-size: 11.5px; color: #94a3b8; }
    .kda-kpi .val { font-size: 22px; font-weight: 700; margin-top: 4px; color: #ffe97a; }
    .kda-card { background: #161f31; border: 1px solid #24324c; border-radius: 11px; padding: 12px; margin-bottom: 12px; }
    .kda-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .kda-row input, .kda-row select {
      padding: 7px 10px; border-radius: 8px; border: 1px solid #2c3a56; background: #0c111d; color: #fff; font-size: 12.5px;
    }
    .kda-out {
      margin-top: 10px; background: #0b101b; border: 1px solid #22c55e; border-radius: 9px;
      padding: 10px; font-family: ui-monospace, Consolas, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-all; color: #bbf7d0;
    }
    .kda-btn { padding: 6px 11px; border-radius: 8px; border: 1px solid #324364; background: #1c2840; color: #e2e8f0; cursor: pointer; font-size: 12px; }
    .kda-btn.primary { background: #3b82f6; border-color: #3b82f6; color: #fff; font-weight: 600; }
    .kda-btn.gold { background: #d97706; border-color: #f59e0b; color: #fff; font-weight: 600; }
    .kda-btn.danger { border-color: #ef4444; color: #fca5a5; }
    table.kda-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    table.kda-table th, table.kda-table td { text-align: left; padding: 7px 6px; border-bottom: 1px solid #22304a; vertical-align: middle; }
    table.kda-table th { color: #94a3b8; font-weight: 600; }
    .kda-badge { padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; border: 1px solid #334155; }
    .kda-badge.admin, .kda-badge.active { color: #86efac; border-color: #16a34a; }
    .kda-badge.user { color: #93c5fd; border-color: #2563eb; }
    .kda-badge.off, .kda-badge.revoked, .kda-badge.expired { color: #fca5a5; border-color: #b91c1c; }
    .kda-msg { font-size: 12px; color: #86efac; min-height: 16px; margin-top: 6px; }
    .kda-msg.err { color: #f87171; }
  `;
  document.head.append(style);
}

// Deter casual inspection/modification for regular licensed Desktop users (inputs/textareas remain normal!)
function installUserProtectionGuards() {
  if (guardsInstalled) return;
  guardsInstalled = true;
  document.addEventListener('contextmenu', e => {
    const tag = e.target?.tagName || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return; // allow copy/paste in script & license boxes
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

async function copyText(text, msgEl = null) {
  try {
    await navigator.clipboard.writeText(text);
    if (msgEl) { msgEl.className = 'ok'; msgEl.textContent = '✅ បានចម្លងរួចរាល់ (Copied)!'; }
    return true;
  } catch {
    if (msgEl) { msgEl.className = 'err'; msgEl.textContent = '⚠ មិនអាច Copy ស្វ័យប្រវត្តិបាន — សូម Select ហើយចុច Ctrl+C'; }
    return false;
  }
}

async function apiJson(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function showLockModal(status, viewMode = 'license') {
  injectStyles();
  if (lockModal) lockModal.remove();
  const dlg = el('dialog', { className: 'kas-desk-lock' });
  dlg.addEventListener('cancel', e => e.preventDefault());

  const errEl = el('p', { className: 'err' });

  if (viewMode === 'license') {
    const midCode = el('span', { className: 'kdl-mid-code', textContent: status.machineId || 'KAS-UNKNOWN' });
    const copyBtn = el('button', {
      type: 'button',
      className: 'kda-btn primary',
      textContent: '📋 Copy Machine ID',
      onclick: () => copyText(status.machineId || '', errEl),
    });
    const midBox = el('div', { className: 'kdl-mid-box' }, midCode, copyBtn);

    const nameIn = el('input', { type: 'text', placeholder: 'ឈ្មោះដែល Admin បានផ្ដល់ឱ្យ', autocomplete: 'name', required: true });
    const keyIn = el('textarea', { placeholder: 'KAS1.xxxxx.xxxxx', required: true, spellcheck: false });
    const submit = el('button', {
      type: 'submit',
      className: 'kda-btn gold',
      style: 'width:100%;padding:10px;font-size:14px;',
      textContent: '🚀 ចូលប្រើ (Activate & Login)',
    });

    const form = el('form');
    form.append(
      el('h2', { textContent: '🔐 Khmer Animator AI Studio' }),
      el('p', { className: 'sub', textContent: 'ចម្លង Machine ID ខាងក្រោមផ្ញើទៅ Admin ដើម្បីទទួលឈ្មោះ និង License Key។' }),
      midBox,
      el('label', {}, 'ឈ្មោះអ្នកប្រើ (Licensed Name)', nameIn),
      el('label', {}, 'License Key', keyIn),
      errEl,
      submit,
    );
    form.onsubmit = async e => {
      e.preventDefault();
      errEl.className = 'err';
      errEl.textContent = '';
      submit.disabled = true;
      try {
        await apiJson('/api/desktop-auth/license-login', {
          method: 'POST',
          body: JSON.stringify({ name: nameIn.value.trim(), licenseKey: keyIn.value.trim() }),
        });
        dlg.close();
        location.reload();
      } catch (err) {
        errEl.textContent = err.message || 'License invalid';
      } finally {
        submit.disabled = false;
      }
    };
    const switchRow = el('div', { className: 'kdl-switch' },
      el('button', {
        type: 'button',
        textContent: status.canAdminSetup ? 'Admin First-Time Setup' : 'Admin Sign In',
        onclick: () => showLockModal(status, status.canAdminSetup ? 'admin-setup' : 'admin-login'),
      }),
    );
    dlg.append(form, switchRow);
  } else {
    const isSetup = viewMode === 'admin-setup';
    const userIn = el('input', { type: 'text', placeholder: 'admin', autocomplete: 'username', required: true });
    const nameIn = el('input', { type: 'text', placeholder: 'Display Name' });
    const passIn = el('input', { type: 'password', placeholder: '••••••••', autocomplete: isSetup ? 'new-password' : 'current-password', required: true });
    const submit = el('button', {
      type: 'submit',
      className: 'kda-btn primary',
      style: 'width:100%;padding:10px;font-size:14px;',
      textContent: isSetup ? 'Create Admin Account' : 'Admin Sign In',
    });
    const form = el('form');
    form.append(
      el('h2', { textContent: isSetup ? '🛡 Create Admin Account' : '🛡 Admin Sign In' }),
      el('p', { className: 'sub', textContent: isSetup ? 'One-time setup on the administrator machine.' : 'Sign in to manage licenses, users, and sessions.' }),
      el('label', {}, 'Username', userIn),
      ...(isSetup ? [el('label', {}, 'Display Name', nameIn)] : []),
      el('label', {}, 'Password', passIn),
      errEl,
      submit,
    );
    form.onsubmit = async e => {
      e.preventDefault();
      errEl.className = 'err';
      errEl.textContent = '';
      submit.disabled = true;
      try {
        const endpoint = isSetup ? '/api/desktop-auth/setup' : '/api/desktop-auth/login';
        const payload = isSetup
          ? { username: userIn.value.trim(), displayName: nameIn.value.trim() || userIn.value.trim(), password: passIn.value }
          : { username: userIn.value.trim(), password: passIn.value };
        await apiJson(endpoint, { method: 'POST', body: JSON.stringify(payload) });
        dlg.close();
        location.reload();
      } catch (err) {
        errEl.textContent = err.message || 'Sign in failed';
      } finally {
        submit.disabled = false;
      }
    };
    const backRow = el('div', { className: 'kdl-switch' },
      el('button', { type: 'button', textContent: '← Back to License Login', onclick: () => showLockModal(status, 'license') }),
    );
    dlg.append(form, backRow);
  }

  document.body.append(dlg);
  lockModal = dlg;
  dlg.showModal();
}

function mountHeaderControls(user) {
  const top = document.querySelector('header .top-actions');
  if (!top) return;
  ['kasDeskUserChip', 'kasDeskAdminBtn', 'kasDeskLogoutBtn'].forEach(id => $(id)?.remove());

  let label = `👤 ${user.displayName || user.username}`;
  let title = `Role: ${user.role}`;
  if (user.license) {
    const expTxt = user.license.isLifetime ? 'Lifetime' : `${user.license.daysLeft}d left`;
    label = `👤 ${user.displayName} · ${expTxt}`;
    title = `License Plan: ${user.license.planLabel}`;
  }

  const userChip = el('button', {
    id: 'kasDeskUserChip',
    type: 'button',
    textContent: label,
    title,
    onclick: () => {
      if (user.authType === 'password') openPasswordModal();
    },
  });
  top.prepend(userChip);

  if (user.role === 'admin') {
    const adminBtn = el('button', {
      id: 'kasDeskAdminBtn',
      type: 'button',
      className: 'gold',
      textContent: '🛡 Admin',
      title: 'Open Admin Dashboard & License Generator',
      onclick: () => openAdminDashboard(),
    });
    top.prepend(adminBtn);
  }

  const logoutBtn = el('button', {
    id: 'kasDeskLogoutBtn',
    type: 'button',
    textContent: '🚪 ចាកចេញ',
    title: 'ចាកចេញ',
    onclick: async () => {
      await fetch('/api/desktop-auth/logout', { method: 'POST' }).catch(() => {});
      location.reload();
    },
  });
  top.append(logoutBtn);
}

function openPasswordModal() {
  injectStyles();
  const dlg = el('dialog', { className: 'kas-desk-lock' });
  const curIn = el('input', { type: 'password', placeholder: 'Current password', required: true });
  const newIn = el('input', { type: 'password', placeholder: 'New password (min 6 chars)', required: true });
  const msg = el('p', { className: 'err' });
  const form = el('form');
  form.append(
    el('h2', { textContent: '🔑 Change Password' }),
    el('label', {}, 'Current Password', curIn),
    el('label', {}, 'New Password', newIn),
    msg,
    el('div', { className: 'kda-row' },
      el('button', { type: 'submit', className: 'kda-btn primary', textContent: 'Save' }),
      el('button', { type: 'button', className: 'kda-btn', textContent: 'Close', onclick: () => dlg.close() }),
    ),
  );
  form.onsubmit = async e => {
    e.preventDefault();
    try {
      await apiJson('/api/desktop-auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: curIn.value, newPassword: newIn.value }),
      });
      dlg.close();
    } catch (err) { msg.textContent = err.message; }
  };
  dlg.addEventListener('close', () => dlg.remove());
  dlg.append(form);
  document.body.append(dlg);
  dlg.showModal();
}

function openAdminDashboard() {
  injectStyles();
  if (!adminModal) {
    const dlg = el('dialog', { className: 'kas-desk-admin' });
    dlg.append(
      el('div', { className: 'kda-head' },
        el('h2', { textContent: '🛡 Khmer Animator — Desktop Admin Dashboard' }),
        el('button', { type: 'button', className: 'kda-btn', textContent: 'Close', onclick: () => dlg.close() }),
      ),
      el('div', { className: 'kda-tabs', id: 'kdaTabs' }),
      el('div', { id: 'kdaContent' }),
      el('div', { className: 'kda-msg', id: 'kdaMsg' }),
    );
    document.body.append(dlg);
    adminModal = dlg;
  }
  renderAdminTab(activeTab);
  if (!adminModal.open) adminModal.showModal();
}

function setMsg(text, isErr = false) {
  const m = $('kdaMsg');
  if (!m) return;
  m.textContent = text;
  m.className = isErr ? 'kda-msg err' : 'kda-msg';
}

function kpiCard(label, value) {
  return el('div', { className: 'kda-kpi' }, el('div', { className: 'lbl', textContent: label }), el('div', { className: 'val', textContent: value }));
}

async function renderAdminTab(tab) {
  activeTab = tab;
  const tabDefs = [
    ['licenses', '🎟 Licenses'],
    ['overview', '📊 Overview'],
    ['users', '👥 Admin Accounts'],
    ['sessions', '🔑 Sessions'],
    ['exports', '🎬 Exports & Jobs'],
    ['audit', '📜 Audit Log'],
  ];
  $('kdaTabs').replaceChildren(...tabDefs.map(([k, label]) => el('button', {
    type: 'button',
    className: k === tab ? 'on' : '',
    textContent: label,
    onclick: () => renderAdminTab(k),
  })));
  const box = $('kdaContent');
  box.textContent = 'Loading...';
  setMsg('');

  try {
    if (tab === 'licenses') {
      const data = await apiJson('/api/desktop-admin/licenses');
      const items = [];
      if (!data.hasSigningKey) {
        items.push(el('div', { className: 'kda-card' },
          el('div', { style: 'margin-bottom:8px;color:#fcd34d;', textContent: '⚠ No Ed25519 signing private key found on this PC yet.' }),
          el('button', {
            type: 'button',
            className: 'kda-btn gold',
            textContent: '🔑 Initialize Signing Keypair (Admin PC Only)',
            onclick: async () => {
              try {
                await apiJson('/api/desktop-admin/licenses/init-keys', { method: 'POST' });
                setMsg('Keypair initialized! Back up ed25519-private.pem safely (never commit to GitHub).');
                renderAdminTab('licenses');
              } catch (e) { setMsg(e.message, true); }
            },
          }),
        ));
      }

      const midIn = el('input', { type: 'text', placeholder: 'KAS-XXXX-XXXX-XXXX-XXXX', style: 'min-width:230px;font-family:monospace;' });
      const nameIn = el('input', { type: 'text', placeholder: 'User Name (e.g. Dara Sok)', style: 'min-width:200px;' });
      const planSel = el('select', {},
        el('option', { value: '1w', textContent: '1 Week (7 days)' }),
        el('option', { value: '1m', textContent: '1 Month (30 days)', selected: true }),
        el('option', { value: '3m', textContent: '3 Months (90 days)' }),
        el('option', { value: '6m', textContent: '6 Months (180 days)' }),
        el('option', { value: 'lifetime', textContent: 'Lifetime' }),
      );
      const outBox = el('div', { className: 'kda-out', hidden: true });
      const copyOutBtn = el('button', { type: 'button', className: 'kda-btn primary', hidden: true, textContent: '📋 Copy Name + License' });
      const fillMyMid = el('button', {
        type: 'button', className: 'kda-btn', textContent: 'Use This PC ID',
        onclick: () => { midIn.value = data.adminMachineId || ''; },
      });
      const genBtn = el('button', {
        type: 'button',
        className: 'kda-btn gold',
        textContent: '⚡ Generate License',
        disabled: !data.hasSigningKey,
        onclick: async () => {
          try {
            const res = await apiJson('/api/desktop-admin/licenses/generate', {
              method: 'POST',
              body: JSON.stringify({ machineId: midIn.value.trim(), name: nameIn.value.trim(), plan: planSel.value }),
            });
            const l = res.license;
            const shareText = `Name: ${l.name}\nPlan: ${l.planLabel}\nExpires: ${fmtDate(l.expiresAt)}\nMachine ID: ${l.machineId}\nLicense: ${l.token}`;
            outBox.textContent = shareText;
            outBox.hidden = false;
            copyOutBtn.hidden = false;
            copyOutBtn.onclick = () => copyText(shareText).then(() => setMsg('Copied Name + License to clipboard!'));
            setMsg(`License generated for ${l.name} (${l.planLabel}).`);
            renderAdminTab('licenses');
          } catch (e) { setMsg(e.message, true); }
        },
      });
      items.push(el('div', { className: 'kda-card' },
        el('h4', { style: 'margin:0 0 10px;color:#ffe97a;', textContent: 'Generate User License (Paste Machine ID + Name)' }),
        el('div', { className: 'kda-row' }, midIn, nameIn, planSel, genBtn, fillMyMid),
        outBox,
        el('div', { style: 'margin-top:8px' }, copyOutBtn),
      ));

      const tbl = el('table', { className: 'kda-table' });
      tbl.append(el('thead', {}, el('tr', {}, ...['User', 'Machine ID', 'Plan', 'Expires', 'Status', 'Actions'].map(h => el('th', { textContent: h })))));
      const tb = el('tbody');
      for (const l of data.licenses) {
        const shareText = `Name: ${l.userName}\nPlan: ${l.planLabel}\nExpires: ${fmtDate(l.expiresAt)}\nMachine ID: ${l.machineId}\nLicense: ${l.token}`;
        tb.append(el('tr', {},
          el('td', { textContent: l.userName }),
          el('td', { style: 'font-family:monospace;font-size:11.5px;', textContent: l.machineId }),
          el('td', { textContent: l.planLabel }),
          el('td', { textContent: l.expiresAt === null ? 'Lifetime' : `${fmtDate(l.expiresAt)} (${l.daysLeft}d)` }),
          el('td', {}, el('span', { className: `kda-badge ${l.status}`, textContent: l.status })),
          el('td', {}, el('div', { className: 'kda-row' },
            el('button', { type: 'button', className: 'kda-btn', textContent: 'Copy', onclick: () => copyText(shareText).then(() => setMsg(`Copied license for ${l.userName}`)) }),
            l.revoked ? '' : el('button', {
              type: 'button', className: 'kda-btn danger', textContent: 'Revoke',
              onclick: async () => {
                if (!confirm(`Revoke license for "${l.userName}"?`)) return;
                await apiJson('/api/desktop-admin/licenses/revoke', { method: 'POST', body: JSON.stringify({ lid: l.lid }) });
                renderAdminTab('licenses');
              },
            }),
            el('button', {
              type: 'button', className: 'kda-btn danger', textContent: 'Delete',
              onclick: async () => {
                if (!confirm(`Delete license record for "${l.userName}"?`)) return;
                await apiJson(`/api/desktop-admin/licenses/${encodeURIComponent(l.lid)}`, { method: 'DELETE' });
                renderAdminTab('licenses');
              },
            }),
          )),
        ));
      }
      tbl.append(tb);
      items.push(el('div', { className: 'kda-card', style: 'overflow-x:auto' }, tbl));
      box.replaceChildren(...items);
    } else if (tab === 'overview') {
      const ov = await apiJson('/api/desktop-admin/overview');
      const kpis = el('div', { className: 'kda-kpis' },
        kpiCard('Active Licenses', `${ov.licenses.active} / ${ov.licenses.total}`),
        kpiCard('Active Sessions', String(ov.activeSessions)),
        kpiCard('Exports', `${ov.exports.count} (${ov.exports.totalMb} MB)`),
        kpiCard('TTS Cache', `${ov.ttsCache.count} (${ov.ttsCache.totalMb} MB)`),
      );
      const info = el('div', { className: 'kda-card' },
        el('div', { textContent: `Version: v${ov.version} · Hardware: ${ov.hardwareProfile} · RAM: ${ov.ramTotalGb} GB · CPUs: ${ov.cpuCores}` }),
        el('div', { style: 'margin-top:6px;color:#94a3b8;font-size:12px;', textContent: `OS: ${ov.platform} · Node: ${ov.nodeVersion} · Uptime: ${ov.uptimeSeconds}s` }),
        el('div', { style: 'margin-top:6px;color:#94a3b8;font-size:12px;', textContent: `Jobs: ${JSON.stringify(ov.jobs)}` }),
      );
      box.replaceChildren(kpis, info);
    } else if (tab === 'users') {
      const { users } = await apiJson('/api/desktop-admin/users');
      const uIn = el('input', { type: 'text', placeholder: 'username' });
      const dIn = el('input', { type: 'text', placeholder: 'Display Name' });
      const pIn = el('input', { type: 'password', placeholder: 'Password (min 6)' });
      const rSel = el('select', {}, el('option', { value: 'admin', textContent: 'admin' }), el('option', { value: 'user', textContent: 'user' }));
      const addBtn = el('button', {
        type: 'button', className: 'kda-btn primary', textContent: '+ Add',
        onclick: async () => {
          try {
            await apiJson('/api/desktop-admin/users', { method: 'POST', body: JSON.stringify({ username: uIn.value.trim(), displayName: dIn.value.trim(), role: rSel.value, password: pIn.value }) });
            renderAdminTab('users');
          } catch (e) { setMsg(e.message, true); }
        },
      });
      const tbl = el('table', { className: 'kda-table' });
      tbl.append(el('thead', {}, el('tr', {}, ...['User', 'Name', 'Role', 'Status', 'Last Login', 'Actions'].map(h => el('th', { textContent: h })))));
      const tb = el('tbody');
      for (const u of users) {
        tb.append(el('tr', {},
          el('td', { textContent: u.username }),
          el('td', { textContent: u.displayName }),
          el('td', {}, el('span', { className: `kda-badge ${u.role}`, textContent: u.role })),
          el('td', {}, el('span', { className: `kda-badge ${u.active ? 'active' : 'off'}`, textContent: u.active ? 'active' : 'disabled' })),
          el('td', { textContent: fmtTime(u.lastLoginAt) }),
          el('td', {}, el('button', {
            type: 'button', className: 'kda-btn danger', textContent: 'Delete',
            onclick: async () => {
              if (!confirm(`Delete "${u.username}"?`)) return;
              try { await apiJson(`/api/desktop-admin/users/${encodeURIComponent(u.id)}`, { method: 'DELETE' }); renderAdminTab('users'); } catch (e) { setMsg(e.message, true); }
            },
          })),
        ));
      }
      tbl.append(tb);
      box.replaceChildren(el('div', { className: 'kda-card' }, el('div', { className: 'kda-row' }, uIn, dIn, pIn, rSel, addBtn)), el('div', { className: 'kda-card', style: 'overflow-x:auto' }, tbl));
    } else if (tab === 'sessions') {
      const { sessions } = await apiJson('/api/desktop-admin/sessions');
      const revokeAll = el('button', {
        type: 'button', className: 'kda-btn danger', textContent: 'Revoke All Other Sessions',
        onclick: async () => {
          const r = await apiJson('/api/desktop-admin/sessions/revoke', { method: 'POST', body: JSON.stringify({ allOthers: true }) });
          setMsg(`Revoked ${r.revoked} session(s).`);
          renderAdminTab('sessions');
        },
      });
      const tbl = el('table', { className: 'kda-table' });
      tbl.append(el('thead', {}, el('tr', {}, ...['Session', 'User', 'Type / Plan', 'Expires', ''].map(h => el('th', { textContent: h })))));
      const tb = el('tbody');
      for (const s of sessions) {
        tb.append(el('tr', {},
          el('td', { textContent: s.id + (s.isCurrent ? ' (current)' : '') }),
          el('td', { textContent: s.username }),
          el('td', { textContent: s.licensePlan ? `license:${s.licensePlan}` : s.role }),
          el('td', { textContent: fmtTime(s.expiresAt) }),
          el('td', {}, s.isCurrent ? '' : el('button', {
            type: 'button', className: 'kda-btn danger', textContent: 'Revoke',
            onclick: async () => { await apiJson('/api/desktop-admin/sessions/revoke', { method: 'POST', body: JSON.stringify({ id: s.id }) }); renderAdminTab('sessions'); },
          })),
        ));
      }
      tbl.append(tb);
      box.replaceChildren(el('div', { style: 'margin-bottom:10px' }, revokeAll), el('div', { className: 'kda-card', style: 'overflow-x:auto' }, tbl));
    } else if (tab === 'exports') {
      const [exp, jobs] = await Promise.all([apiJson('/api/desktop-admin/exports'), apiJson('/api/desktop-admin/jobs')]);
      const eTbl = el('table', { className: 'kda-table' });
      eTbl.append(el('thead', {}, el('tr', {}, ...['Name', 'Size', 'Created'].map(h => el('th', { textContent: h })))));
      const eTb = el('tbody');
      for (const r of exp.exports) eTb.append(el('tr', {}, el('td', { textContent: r.name }), el('td', { textContent: `${(r.size / 1024 ** 2).toFixed(2)} MB` }), el('td', { textContent: fmtTime(r.created_at) })));
      eTbl.append(eTb);
      const jTbl = el('table', { className: 'kda-table' });
      jTbl.append(el('thead', {}, el('tr', {}, ...['Type', 'Status', 'Message', 'Updated'].map(h => el('th', { textContent: h })))));
      const jTb = el('tbody');
      for (const j of jobs.jobs) jTb.append(el('tr', {}, el('td', { textContent: j.type }), el('td', { textContent: j.status }), el('td', { textContent: j.error || j.message || '' }), el('td', { textContent: fmtTime(j.updated_at) })));
      jTbl.append(jTb);
      box.replaceChildren(
        el('div', { className: 'kda-card', style: 'overflow-x:auto' }, el('h4', { style: 'margin:0 0 8px', textContent: 'Recent Exports' }), eTbl),
        el('div', { className: 'kda-card', style: 'overflow-x:auto' }, el('h4', { style: 'margin:0 0 8px', textContent: 'Recent Jobs' }), jTbl),
      );
    } else if (tab === 'audit') {
      const { events } = await apiJson('/api/desktop-admin/audit');
      const tbl = el('table', { className: 'kda-table' });
      tbl.append(el('thead', {}, el('tr', {}, ...['Time', 'Actor', 'Action', 'Target', 'Detail'].map(h => el('th', { textContent: h })))));
      const tb = el('tbody');
      for (const ev of events) tb.append(el('tr', {}, el('td', { textContent: fmtTime(ev.created_at) }), el('td', { textContent: ev.actor_username }), el('td', { textContent: ev.action }), el('td', { textContent: ev.target }), el('td', { textContent: ev.detail })));
      tbl.append(tb);
      box.replaceChildren(el('div', { className: 'kda-card', style: 'overflow-x:auto' }, tbl));
    }
  } catch (err) {
    box.textContent = `Error: ${err.message}`;
  }
}

export function initDesktopAuthUi() {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  fetch('/api/desktop-auth/status', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(st => {
      if (!st || !st.desktopOnly) return; // Zero footprint on Web mode
      window.__KAS_HIDE_DEV_LINKS__ = Boolean(st.hideDeveloperLinks);
      if (st.hideDeveloperLinks) installUserProtectionGuards();
      if (!st.authenticated) {
        showLockModal(st, 'license');
      } else if (st.user) {
        mountHeaderControls(st.user);
      }
    })
    .catch(() => {});
}
