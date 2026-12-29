// Desktop & Creator Power Pack UI:
//   1. License Expiry Warning Banner (<=7d / <=3d / <=1d)
//   2. Auto-Save Draft (25s) & 1-Click Crash Recovery Banner
//   3. 3-Step First-Run Onboarding Guide (dismissible, reopenable)
//   4. Admin Announcements Strip (dismissible per id)
//   5. Neutral Starter Template Preset Gallery (zero Admin branding)
//   6. Tools Dialog (`🧰 ឧបករណ៍ជំនួយ`): Support Info Copy, Disk Space Check, Backup/Restore JSON,
//      Smart TTS Cache Cleanup, and Batch Story Queue Runner (saved straight to Draft Library).

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

const AUTOSAVE_KEY = 'kas-autosave-draft-v1';
const ONBOARD_KEY = 'kas-onboarding-done-v1';
const ANN_DISMISS_KEY = 'kas-ann-dismissed-v1';

const STARTER_TEMPLATES = [
  { id: 'tpl_comedy_9x16', icon: '😂', name: 'រឿងកំប្លែង 9:16', ratio: '9:16', voiceStyle: 'natural', accent: '#f6c84c', genreHint: 'comedy' },
  { id: 'tpl_edu_9x16', icon: '📚', name: 'រឿងអប់រំ 9:16', ratio: '9:16', voiceStyle: 'warm', accent: '#38bdf8', genreHint: 'moral' },
  { id: 'tpl_yt_16x9', icon: '📺', name: 'YouTube 16:9', ratio: '16:9', voiceStyle: 'cinematic', accent: '#f87171', genreHint: 'folktale' },
  { id: 'tpl_shop_9x16', icon: '🛍️', name: 'លក់អនឡាញ 9:16', ratio: '9:16', voiceStyle: 'natural', accent: '#4ade80', genreHint: 'promo' },
];

let installed = false;
let toolsDlg = null;

function injectStyles() {
  if ($('kasDeskEnhCss')) return;
  const st = document.createElement('style');
  st.id = 'kasDeskEnhCss';
  st.textContent = `
    .kas-floating-strip {
      position: fixed; bottom: 14px; right: 14px; z-index: 9990;
      display: flex; flex-direction: column; gap: 8px; max-width: 390px; pointer-events: none;
    }
    .kas-enh-card {
      pointer-events: auto; background: rgba(17, 24, 39, 0.96); color: #eef3fb;
      border: 1px solid #334155; border-radius: 12px; padding: 11px 13px;
      box-shadow: 0 12px 32px rgba(0,0,0,0.52); font-size: 12.5px; line-height: 1.5;
    }
    .kas-enh-card.is-warn { border-color: #f59e0b; background: rgba(34, 24, 10, 0.96); color: #fef3c7; }
    .kas-enh-card.is-danger { border-color: #ef4444; background: rgba(42, 14, 18, 0.96); color: #fecaca; }
    .kas-enh-card.is-info { border-color: #38bdf8; }
    .kas-enh-actions { display: flex; gap: 6px; margin-top: 8px; justify-content: flex-end; flex-wrap: wrap; }
    .kas-tools-grid { display: grid; gap: 12px; padding: 10px 14px 16px; }
    .kas-tools-sec {
      border: 1px solid rgba(148,163,184,.2); border-radius: 10px; padding: 10px 12px;
      background: rgba(15, 23, 42, 0.55); display: grid; gap: 7px;
    }
    .kas-tools-sec h4 { margin: 0; font-size: 13px; color: #ffe97a; }
    .kas-tpl-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
    .kas-expiry-pill {
      padding: 4px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 700;
      border: 1px solid #f59e0b; background: rgba(245,158,11,.18); color: #fde68a; white-space: nowrap;
    }
    .kas-expiry-pill.is-danger { border-color: #ef4444; background: rgba(239,68,68,.22); color: #fecaca; }
  `;
  document.head.append(st);
}

function getStrip() {
  let s = $('kasEnhStrip');
  if (!s) {
    s = el('div', { id: 'kasEnhStrip', className: 'kas-floating-strip' });
    document.body.append(s);
  }
  return s;
}

function showOnboarding() {
  if ($('kasOnboardCard')) return;
  const card = el('div', { id: 'kasOnboardCard', className: 'kas-enh-card is-info' },
    el('strong', { textContent: '👋 ស្វាគមន៍មកកាន់ Khmer Animator AI Studio' }),
    el('div', {
      style: 'margin-top:5px;white-space:pre-line;',
      textContent: '១. ជ្រើសប្រភេទរឿង ឬ Template ខាងឆ្វេង\n២. ចុច «Generate រឿង» ដើម្បីបង្កើតឈុត និងសម្លេង\n៣. ចុច «Export វីដេអូ MP4» ដើម្បីរក្សាទុកវីដេអូ',
    }),
    el('div', { className: 'kas-enh-actions' },
      el('button', {
        type: 'button',
        className: 'kas-primary-btn',
        style: 'padding:4px 10px;font-size:12px;',
        textContent: 'យល់ហើយ! ចាប់ផ្តើម',
        onclick: () => {
          try { localStorage.setItem(ONBOARD_KEY, '1'); } catch { /* ignore */ }
          card.remove();
        },
      }),
    ),
  );
  getStrip().append(card);
}

function checkLicenseExpiryWarning() {
  fetch('/api/desktop-auth/status', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(st => {
      if (!st?.desktopOnly || !st?.authenticated || st.user?.license?.isLifetime) return;
      const days = Number(st.user?.license?.daysLeft);
      if (!Number.isFinite(days) || days > 7) return;
      const top = document.querySelector('header .top-actions');
      const isUrgent = days <= 1;
      if (top && !$('kasExpiryPill')) {
        top.prepend(el('span', {
          id: 'kasExpiryPill',
          className: 'kas-expiry-pill' + (isUrgent ? ' is-danger' : ''),
          textContent: days <= 0 ? '⚠ License ផុតកំណត់ថ្ងៃនេះ' : `⚠ License នៅសល់ ${days} ថ្ងៃ`,
          title: 'សូមទាក់ទង Admin ដើម្បីបន្តសុពលភាព License',
        }));
      }
      if (days <= 3) {
        const card = el('div', { className: 'kas-enh-card ' + (isUrgent ? 'is-danger' : 'is-warn') },
          el('div', { textContent: `⚠ License របស់អ្នកនៅសល់ ${days <= 0 ? 'តិចជាង ១ ថ្ងៃ' : `${days} ថ្ងៃ`} ទៀតប៉ុណ្ណោះ។ សូមទាក់ទង Admin ដើម្បីបន្តសុពលភាព។` }),
          el('div', { className: 'kas-enh-actions' },
            el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: 'បិទ', onclick: () => card.remove() }),
          ),
        );
        getStrip().append(card);
      }
    })
    .catch(() => {});
}

function loadDismissedAnnouncements() {
  try {
    const arr = JSON.parse(localStorage.getItem(ANN_DISMISS_KEY) || '[]');
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function checkAnnouncements() {
  fetch('/api/announcements', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      const items = Array.isArray(data?.items) ? data.items : [];
      if (!items.length) return;
      const dismissed = loadDismissedAnnouncements();
      for (const it of items) {
        if (!it?.id || dismissed.has(it.id)) continue;
        const card = el('div', { className: 'kas-enh-card ' + (it.level === 'warn' ? 'is-warn' : 'is-info') },
          it.title ? el('strong', { textContent: `📢 ${it.title}` }) : '',
          el('div', { style: 'margin-top:3px;', textContent: it.message }),
          el('div', { className: 'kas-enh-actions' },
            el('button', {
              type: 'button',
              className: 'kas-cg-btn-sm',
              textContent: 'បិទ',
              onclick: () => {
                dismissed.add(it.id);
                try { localStorage.setItem(ANN_DISMISS_KEY, JSON.stringify([...dismissed].slice(-30))); } catch { /* ignore */ }
                card.remove();
              },
            }),
          ),
        );
        getStrip().append(card);
      }
    })
    .catch(() => {});
}

function setupAutosaveAndRecovery(studioHooks) {
  let lastSavedHash = '';
  const saveNow = () => {
    try {
      const story = window.studio?.story;
      if (!story?.scenes?.length) return;
      const title = String(story.title?.km || '').trim();
      const stamp = `${title}|${story.scenes.length}|${story.scenes.map(s => (s.beats || []).length).join(',')}`;
      if (stamp === lastSavedHash) return;
      lastSavedHash = stamp;
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ savedAt: Date.now(), story }));
    } catch { /* quota full or private mode */ }
  };
  setInterval(saveNow, 25_000);
  window.addEventListener('beforeunload', saveNow);

  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved?.story?.scenes?.length) return;
    const ageHours = (Date.now() - Number(saved.savedAt || 0)) / 3_600_000;
    if (ageHours > 72) return;
    const title = saved.story.title?.km || 'គម្រោងចុងក្រោយ';
    const card = el('div', { id: 'kasRecoverCard', className: 'kas-enh-card is-info' },
      el('div', { textContent: `💾 រកឃើញគម្រោង Auto-Save៖ «${title}» (${saved.story.scenes.length} ឈុត)` }),
      el('div', { className: 'kas-enh-actions' },
        el('button', {
          type: 'button',
          className: 'kas-primary-btn',
          style: 'padding:4px 10px;font-size:12px;',
          textContent: 'ស្តារគម្រោង',
          onclick: () => {
            if (studioHooks?.useStory && studioHooks?.openProject) {
              studioHooks.useStory(studioHooks.openProject(saved.story));
            }
            card.remove();
          },
        }),
        el('button', {
          type: 'button',
          className: 'kas-cg-btn-sm',
          style: 'padding:4px 10px;font-size:12px;',
          textContent: 'មិនយក',
          onclick: () => {
            try { localStorage.removeItem(AUTOSAVE_KEY); } catch { /* ignore */ }
            card.remove();
          },
        }),
      ),
    );
    getStrip().append(card);
  } catch { /* ignore */ }
}

function ensureToolsDialog(studioHooks) {
  if (toolsDlg) return toolsDlg;
  toolsDlg = el('dialog', { id: 'kasToolsDialog', className: 'kas-modal' });
  toolsDlg.style.maxWidth = '640px';
  toolsDlg.innerHTML = `
    <div class="kas-slm-head">
      <h3>🧰 ឧបករណ៍ជំនួយ (Desktop Tools)</h3>
      <button type="button" id="ktClose" class="plain">បិទ</button>
    </div>
    <div class="kas-tools-grid">
      <div class="kas-tools-sec">
        <h4>🎨 Template / Preset ដំបូង (Neutral)</h4>
        <div id="ktTemplates" class="kas-tpl-grid"></div>
        <small id="ktTplMsg" class="hint"></small>
      </div>
      <div class="kas-tools-sec">
        <h4>🩺 ស្ថានភាពម៉ាស៊ីន, ទំហំ Disk &amp; Cache</h4>
        <div id="ktHealthInfo" style="font-size:12px;color:#cbd5e1;white-space:pre-line;">កំពុងពិនិត្យ...</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="ktCopyDiag" class="kas-cg-btn-sm">📋 ចម្លង Support Info</button>
          <button type="button" id="ktClearCache" class="kas-cg-btn-sm">🧹 សម្អាត TTS Cache</button>
          <button type="button" id="ktDbBackup" class="kas-cg-btn-sm">🗄️ DB Snapshot</button>
          <button type="button" id="ktRollback" class="kas-cg-btn-sm" hidden>↩ Rollback ទៅកំណែមុន</button>
          <button type="button" id="ktShowGuide" class="kas-cg-btn-sm">👋 បើកការណែនាំ ៣ ជំហាន</button>
        </div>
      </div>
      <div class="kas-tools-sec">
        <h4>💾 Backup &amp; Restore (Drafts + Presets + វចនានុក្រម)</h4>
        <p class="hint" style="margin:0;">មិនរួមបញ្ចូល API Key, HF Token ឬ License Key ទេ — មានសុវត្ថិភាពពេលចែករំលែក ឬប្តូរម៉ាស៊ីន។</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <a href="/api/backup/export" class="kas-primary-btn" style="text-decoration:none;padding:6px 12px;font-size:12px;">⬇️ Download Backup (.json)</a>
          <label class="kas-cg-btn-sm" style="cursor:pointer;">
            ⬆️ Restore Backup (.json)
            <input type="file" id="ktRestoreFile" accept=".json,application/json" hidden>
          </label>
          <span id="ktBackupMsg" style="font-size:12px;color:#86efac;"></span>
        </div>
      </div>
      <div class="kas-tools-sec">
        <h4>🚀 Batch Story Queue Runner (បង្កើតរឿងច្រើនទុកក្នុង Draft)</h4>
        <p class="hint" style="margin:0;">ដាក់គំនិតរឿង ១ បន្ទាត់ = ១ រឿង (ត្រូវការ Free AI API Key) — រឿងនីមួយៗនឹងរក្សាទុកក្នុង «📚 បណ្ណាល័យ → Draft»។</p>
        <textarea id="ktBatchIdeas" rows="4" class="kas-cg-input" placeholder="ឧ. ក្មេងប្រុសឆ្លាតសន្សំលុយទិញកង់&#10;រឿងកំប្លែងអ្នកជិតខាងខ្ចីអំបិល&#10;គន្លឹះគេងលក់ស្រួលពេលយប់"></textarea>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <select id="ktBatchRatio" class="kas-cg-input" style="width:auto;">
            <option value="9:16">9:16</option>
            <option value="16:9">16:9</option>
          </select>
          <button type="button" id="ktBatchRun" class="kas-primary-btn">▶ ចាប់ផ្តើមបង្កើត</button>
          <button type="button" id="ktBatchStop" class="kas-cg-btn-sm" disabled>⏹ បញ្ឈប់</button>
          <span id="ktBatchMsg" style="font-size:12px;color:#cbd5e1;"></span>
        </div>
      </div>
    </div>
  `;
  document.body.append(toolsDlg);

  $('ktClose').onclick = () => toolsDlg.close();
  $('ktShowGuide').onclick = () => {
    try { localStorage.removeItem(ONBOARD_KEY); } catch { /* ignore */ }
    toolsDlg.close();
    showOnboarding();
  };

  $('ktTemplates').replaceChildren(...STARTER_TEMPLATES.map(tpl => el('button', {
    type: 'button',
    className: 'kas-cg-btn-sm',
    style: 'justify-content:flex-start;gap:6px;',
    textContent: `${tpl.icon} ${tpl.name}`,
    onclick: async () => {
      try {
        const r = await fetch('/api/brand-presets/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: tpl.id,
            name: tpl.name,
            icon: tpl.icon,
            ratio: tpl.ratio,
            voiceStyle: tpl.voiceStyle,
            accent: tpl.accent,
            genreHint: tpl.genreHint,
          }),
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const rb = [...document.querySelectorAll('#ratio button')].find(b => (b.textContent || '').includes(tpl.ratio));
        if (rb && rb.getAttribute('aria-checked') !== 'true') rb.click();
        $('ktTplMsg').textContent = `✅ បានបន្ថែម Template «${tpl.name}» & ប្តូរទំហំ ${tpl.ratio}`;
      } catch (e) {
        $('ktTplMsg').textContent = `⚠ ${e.message}`;
      }
    },
  })));

  $('ktCopyDiag').onclick = async () => {
    try {
      const d = await (await fetch('/api/system/diagnostics', { cache: 'no-store' })).json();
      const text = [
        `Khmer Animator AI Studio v${d.version} (${d.mode})`,
        `OS: ${d.os} (${d.arch}) | RAM: ${d.ramGB} GB | CPUs: ${d.cpus} | Profile: ${d.hwProfile}`,
        `Node: ${d.node} | FFmpeg: ${d.ffmpeg} | edge-tts: ${d.edgeTts || 'unknown'}`,
        `Free Disk: ${d.freeDiskGB ?? '?'} GB | Cache: ${d.cacheMB} MB | TTS: ${d.ttsProvider || 'hybrid'} (Narrator: VoxCPM2, Cast: Edge TTS)`,
      ].join('\n');
      await navigator.clipboard.writeText(text);
      $('ktHealthInfo').textContent = `${text}\n\n✅ បានចម្លង Support Info រួចរាល់!`;
    } catch (e) {
      $('ktHealthInfo').textContent = `⚠ មិនអាចចម្លងបានទេ៖ ${e.message}`;
    }
  };

  $('ktClearCache').onclick = async () => {
    $('ktHealthInfo').textContent = '⏳ កំពុងសម្អាត TTS Cache...';
    try {
      const j = await (await fetch('/api/voxcpm/cache-clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      })).json();
      $('ktHealthInfo').textContent = `✅ សម្អាតរួចរាល់៖ លុប ${j.removed || 0} ឯកសារ (សន្សំបាន ${j.freedMB || 0} MB)`;
    } catch (e) {
      $('ktHealthInfo').textContent = `⚠ ${e.message}`;
    }
  };

  $('ktDbBackup').onclick = async () => {
    $('ktHealthInfo').textContent = '⏳ កំពុងថត Snapshot Database...';
    try {
      const r = await fetch('/api/db/backup', { method: 'POST' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      $('ktHealthInfo').textContent = `✅ បានរក្សាទុក Snapshot៖ ${j.fileName} (រក្សា ${j.kept} ឯកសារចុងក្រោយ)`;
    } catch (e) {
      $('ktHealthInfo').textContent = `⚠ ${e.message}`;
    }
  };

  $('ktRollback').onclick = async () => {
    const pv = $('ktRollback').dataset.prevVersion || '';
    if (!confirm(`តើអ្នកពិតជាចង់ Rollback ត្រឡប់ទៅកំណែ ${pv ? `v${pv}` : 'មុន'} មែនទេ?`)) return;
    try {
      const r = await fetch('/api/system/rollback', { method: 'POST' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      $('ktHealthInfo').textContent = `↩ កំពុងបើកកម្មវិធីឡើងវិញទៅកំណែ v${j.prevVersion || ''}...`;
      const api = window?.pywebview?.api || window?.parent?.pywebview?.api;
      if (api?.restartApp) setTimeout(() => api.restartApp(), 400);
    } catch (e) {
      $('ktHealthInfo').textContent = `⚠ ${e.message}`;
    }
  };

  $('ktRestoreFile').onchange = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const msg = $('ktBackupMsg');
    msg.style.color = '#cbd5e1';
    msg.textContent = '⏳ កំពុង Restore...';
    try {
      const parsed = JSON.parse(await file.text());
      const r = await fetch('/api/backup/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      msg.style.color = '#86efac';
      msg.textContent = `✅ Presets: ${j.presetsAdded}, Drafts: ${j.draftsAdded}, Dict: ${j.dictAdded}`;
    } catch (err) {
      msg.style.color = '#fca5a5';
      msg.textContent = `⚠ ${err.message}`;
    } finally {
      e.target.value = '';
    }
  };

  let stopBatch = false;
  $('ktBatchStop').onclick = () => { stopBatch = true; };
  $('ktBatchRun').onclick = async () => {
    const ideas = ($('ktBatchIdeas').value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 20);
    const msg = $('ktBatchMsg');
    if (!ideas.length) {
      msg.textContent = '⚠ សូមបញ្ចូលគំនិតរឿងយ៉ាងតិច ១ បន្ទាត់។';
      return;
    }
    // Fast pre-check so we don't fail 20 times in a row if no Free AI API key is saved
    try {
      const cfgResp = await fetch('/api/free-ai/config', { cache: 'no-store' });
      if (cfgResp.ok) {
        const cfg = await cfgResp.json();
        const hasAnyKey = Boolean(cfg?.hasKey || cfg?.configured || cfg?.providers && Object.values(cfg.providers).some(p => p?.hasKey));
        if (cfg && !hasAnyKey && (cfg.hasKey === false || cfg.configured === false)) {
          msg.textContent = '⚠ សូមកំណត់ Free AI API Key (Gemini / Groq / OpenRouter) ជាមុនសិន!';
          return;
        }
      }
    } catch { /* proceed if endpoint shape differs */ }
    const ratio = $('ktBatchRatio').value || '9:16';
    stopBatch = false;
    $('ktBatchRun').disabled = true;
    $('ktBatchStop').disabled = false;
    window.__KAS_BUSY_EXPORT__ = true;
    let okCount = 0;
    let errCount = 0;
    try {
      for (let i = 0; i < ideas.length; i++) {
        if (stopBatch) break;
        msg.textContent = `⏳ កំពុងបង្កើតរឿង ${i + 1}/${ideas.length}...`;
        try {
          const r = await fetch('/api/free-ai/story', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idea: ideas[i], scenes: 6 }),
          });
          const j = await r.json();
          if (!r.ok || !j?.story?.scenes?.length) throw new Error(j?.error || `HTTP ${r.status}`);
          const dr = await fetch('/api/drafts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ story: j.story, ratio }),
          });
          if (!dr.ok) throw new Error('Draft save failed');
          okCount++;
        } catch {
          errCount++;
        }
      }
      msg.textContent = `✅ រួចរាល់! ជោគជ័យ ${okCount} · រំលង ${errCount}${stopBatch ? ' (បានបញ្ឈប់)' : ''}`;
      try {
        const api = window?.pywebview?.api || window?.parent?.pywebview?.api;
        api?.notifyUser?.('Batch Story Queue រួចរាល់!', `ជោគជ័យ ${okCount} រឿង (រក្សាទុកក្នុង Draft Library)`);
      } catch { /* ignore */ }
    } finally {
      window.__KAS_BUSY_EXPORT__ = false;
      $('ktBatchRun').disabled = false;
      $('ktBatchStop').disabled = true;
    }
  };

  void studioHooks;
  return toolsDlg;
}

async function openToolsDialog(studioHooks) {
  const dlg = ensureToolsDialog(studioHooks);
  if (!dlg.open) dlg.showModal();
  const box = $('ktHealthInfo');
  box.textContent = '⏳ កំពុងពិនិត្យម៉ាស៊ីន...';
  try {
    const [diag, disk, rb] = await Promise.all([
      fetch('/api/system/diagnostics', { cache: 'no-store' }).then(r => r.json()),
      fetch('/api/system/disk-free', { cache: 'no-store' }).then(r => r.json()),
      fetch('/api/system/rollback-status', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ available: false })),
    ]);
    const rbBtn = $('ktRollback');
    if (rbBtn) {
      rbBtn.hidden = !rb?.available;
      if (rb?.available) {
        rbBtn.dataset.prevVersion = rb.prevVersion || '';
        rbBtn.textContent = rb.prevVersion ? `↩ Rollback ទៅ v${rb.prevVersion}` : '↩ Rollback ទៅកំណែមុន';
      }
    }
    box.textContent = [
      `• Version: v${diag.version} · ${diag.hwProfile} · RAM ${diag.ramGB} GB`,
      `• FFmpeg: ${diag.ffmpeg === 'missing' ? '⚠ មិនឃើញ' : '✅ រួចរាល់'} · Python/edge-tts: ${diag.edgeTts === 'missing' ? '⚠ មិនឃើញ' : (diag.edgeTts === 'embedded' ? '✅ ភ្ជាប់ស្រាប់' : '✅ រួចរាល់')}`,
      `• Free Disk: ${disk.freeGB ?? '?'} GB ${disk.lowSpace ? '⚠ ទំហំទំនេរតិច!' : '✅'} · TTS Cache: ${diag.cacheMB} MB`,
    ].join('\n');
  } catch {
    box.textContent = '⚠ មិនអាចទាញព័ត៌មានម៉ាស៊ីនបានទេ';
  }
}

export function initDesktopEnhancements(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  injectStyles();

  const topActions = document.querySelector('header .top-actions');
  if (topActions && !$('kasToolsBtn')) {
    const btn = el('button', {
      id: 'kasToolsBtn',
      type: 'button',
      textContent: '🧰 ឧបករណ៍',
      title: 'Support Info, Disk Check, Backup/Restore, Cache & Batch Queue',
      onclick: () => openToolsDialog(studioHooks),
    });
    const verBtn = $('kasVersionBtn');
    if (verBtn) verBtn.after(btn);
    else topActions.prepend(btn);
  }

  checkLicenseExpiryWarning();
  checkAnnouncements();
  setTimeout(() => setupAutosaveAndRecovery(studioHooks), 1800);

  let done = false;
  try { done = localStorage.getItem(ONBOARD_KEY) === '1'; } catch { /* ignore */ }
  if (!done) setTimeout(showOnboarding, 2200);
}
