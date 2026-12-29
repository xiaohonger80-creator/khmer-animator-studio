// 1-Click Brand Preset Switcher & Save Preset Manager (User-created Presets)
// Switches Logo PNG, Sponsor, Watermark, Color, Ratio (9:16/16:9/1:1), Voice Style, Speed Mode,
// isolated Save Folder Profile, AND Batch Export Output selection in one single click!
import { branding, saveBranding } from './branding-overlay.js';
import { getStoryVoicePrefs, setStoryVoicePrefs } from './gemini-tts-studio.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

const LS_ACTIVE_BRAND = 'kas-active-brand-preset';
const EXPORT_PROFILE_KEY = 'kas-export-profile-id';
const LS_THUMB_BATCH_CFG = 'kas-thumb-batch-cfg';

export const DEFAULT_EXPORT_OUTPUTS = {
  mp4_9x16: true,
  mp4_16x9: true,
  thumb_jpg: true,
  srt: true,
  postkit: true,
};

export const DEFAULT_THUMB_BATCH_CONFIG = {
  ratio: 'auto',
  style: 'classic',
  flip: false,
  scopeKey: 'all',
  storyId: '',
  pickId: '',
  title: '',
  sub: '',
  ep: 0,
  part: 0,
};

export function normalizeExportOutputs(raw, fallback = DEFAULT_EXPORT_OUTPUTS) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const base = fallback && typeof fallback === 'object' ? fallback : DEFAULT_EXPORT_OUTPUTS;
  const out = {};
  for (const k of Object.keys(DEFAULT_EXPORT_OUTPUTS)) {
    out[k] = k in src ? Boolean(src[k]) : Boolean(base[k] ?? DEFAULT_EXPORT_OUTPUTS[k]);
  }
  return out;
}

export function normalizeThumbConfig(raw, fallback = DEFAULT_THUMB_BATCH_CONFIG) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const base = fallback && typeof fallback === 'object' ? fallback : DEFAULT_THUMB_BATCH_CONFIG;
  const ratio = ['auto', '16:9', '9:16', '1:1'].includes(src.ratio)
    ? src.ratio
    : (['auto', '16:9', '9:16', '1:1'].includes(base.ratio) ? base.ratio : 'auto');
  const style = ['classic', 'vs', 'closeup'].includes(src.style)
    ? src.style
    : (['classic', 'vs', 'closeup'].includes(base.style) ? base.style : 'classic');
  return {
    ratio,
    style,
    flip: Boolean(src.flip ?? base.flip ?? false),
    scopeKey: String(src.scopeKey ?? base.scopeKey ?? 'all').slice(0, 32) || 'all',
    storyId: String(src.storyId ?? base.storyId ?? '').slice(0, 96),
    pickId: String(src.pickId ?? base.pickId ?? '').slice(0, 96),
    title: String(src.title ?? base.title ?? '').slice(0, 90),
    sub: String(src.sub ?? base.sub ?? '').slice(0, 90),
    ep: Math.max(0, Math.min(999, Math.trunc(Number(src.ep ?? base.ep) || 0))),
    part: Math.max(0, Math.min(999, Math.trunc(Number(src.part ?? base.part) || 0))),
  };
}

const EXPORT_LABELS = [
  ['mp4_9x16', 'វីដេអូ 9:16 (MP4)'],
  ['mp4_16x9', 'វីដេអូ 16:9 (MP4)'],
  ['srt', 'Captions (.srt)'],
  ['postkit', 'Post Kit (.txt)'],
];

let installed = false;
let presets = [];
let activeId = '';
let localThumbCfg = (() => {
  try { return normalizeThumbConfig(JSON.parse(localStorage.getItem(LS_THUMB_BATCH_CFG) || '{}')); } catch { return { ...DEFAULT_THUMB_BATCH_CONFIG }; }
})();
const listeners = new Set();

function emitChange() {
  const p = getActiveBrandPreset();
  for (const fn of listeners) {
    try { fn(p); } catch { /* ignore */ }
  }
}

export function onBrandPresetChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getActiveBrandId() {
  return activeId || (() => { try { return localStorage.getItem(LS_ACTIVE_BRAND) || ''; } catch { return ''; } })();
}

export function getActiveBrandPreset() {
  const id = getActiveBrandId();
  const hit = presets.find(x => x.id === id) || null;
  if (hit) {
    return {
      ...hit,
      exportOutputs: normalizeExportOutputs(hit.exportOutputs),
      thumbConfig: normalizeThumbConfig(hit.thumbConfig, localThumbCfg),
    };
  }
  return null;
}

export function getActiveThumbConfig() {
  const preset = getActiveBrandPreset();
  return normalizeThumbConfig(preset?.thumbConfig, localThumbCfg);
}

export async function saveBrandThumbSettings({ enabled, thumbConfig } = {}) {
  const cur = presets.find(x => x.id === activeId) || presets[0] || null;
  const nextThumb = normalizeThumbConfig(thumbConfig, cur?.thumbConfig || localThumbCfg);
  localThumbCfg = nextThumb;
  try { localStorage.setItem(LS_THUMB_BATCH_CFG, JSON.stringify(nextThumb)); } catch { /* ignore */ }

  if (!cur) {
    emitChange();
    return { ok: true, localOnly: true, thumbConfig: nextThumb };
  }

  const nextOut = normalizeExportOutputs({
    ...normalizeExportOutputs(cur.exportOutputs),
    ...(typeof enabled === 'boolean' ? { thumb_jpg: enabled } : {}),
  });
  cur.exportOutputs = nextOut;
  cur.thumbConfig = nextThumb;
  emitChange();

  try {
    const r = await fetch('/api/brand-presets/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: cur.id,
        name: cur.name,
        icon: cur.icon,
        ratio: cur.ratio || window.studio?.set?.ratio || '9:16',
        voiceStyle: cur.voiceStyle || 'natural',
        speedMode: cur.speedMode || 'fast',
        folderProfile: cur.folderProfile || `brand_${cur.id}`,
        genreHint: cur.genreHint || '',
        accent: cur.accent || '#f3c94b',
        exportOutputs: nextOut,
        thumbConfig: nextThumb,
        sponsor: { ...(cur.sponsor || branding.sponsor) },
        watermark: { ...(cur.watermark || branding.watermark) },
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && Array.isArray(j.presets)) {
      presets = j.presets;
      emitChange();
    } else if (!r.ok) {
      throw new Error(j.error || `HTTP ${r.status}`);
    }
    return { ok: true, preset: j.preset || cur, thumbConfig: nextThumb, exportOutputs: nextOut };
  } catch (e) {
    return { ok: false, error: e?.message || String(e), localOnly: true, thumbConfig: nextThumb, exportOutputs: nextOut };
  }
}

export function initBrandPresetsUi(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  const setupScroll = document.querySelector('#setup .scroll');
  if (!setupScroll || $('kasBrandBar')) return;
  installed = true;

  const bar = el('div', { id: 'kasBrandBar', className: 'kas-brand-bar' });
  const titleRow = el('div', { className: 'kas-brand-head' },
    el('span', { className: 'kas-brand-lbl', textContent: '⚡ Brand Preset (Logo · Watermark · Export)' }),
    el('div', { style: 'display:flex;gap:5px;align-items:center;' },
      el('button', {
        type: 'button',
        id: 'kasBrandNew',
        className: 'kas-brand-save',
        title: 'បង្កើត Preset ថ្មី (Multi-Brand)',
        textContent: '+ ថ្មី',
      }),
      el('button', {
        type: 'button',
        id: 'kasBrandCfgBtn',
        className: 'kas-brand-save',
        title: 'កំណត់ Logo, Sponsor, Watermark និង Batch Export Outputs សម្រាប់ Preset នេះ',
        textContent: '⚙️ កំណត់',
      }),
      el('button', {
        type: 'button',
        id: 'kasBrandSave',
        className: 'kas-brand-save',
        title: 'រក្សាទុក Logo PNG, Watermark, ពណ៌, ទំហំ, សម្លេង, Folder និង Export Outputs ចូល Preset',
        textContent: '💾 Save',
      }),
    ),
  );
  const pills = el('div', { id: 'kasBrandPills', className: 'kas-brand-pills' });
  const cfgBox = el('div', {
    id: 'kasBrandCfgBox',
    hidden: true,
    style: 'margin-top:8px;padding:8px 10px;border:1px solid #334155;border-radius:10px;background:rgba(11,16,32,.65);font-size:12px;',
  });
  const msg = el('small', { id: 'kasBrandMsg', className: 'kas-brand-msg' });
  bar.append(titleRow, pills, cfgBox, msg);
  setupScroll.prepend(bar);

  async function api(url, opts = {}) {
    const r = await fetch(url, opts);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
  }

  function renderCfgBox() {
    const cur = presets.find(x => x.id === activeId) || presets[0];
    if (!cur) { cfgBox.textContent = 'មិនទាន់មាន Preset ទេ — ចុច + ថ្មី ដើម្បីបង្កើត Preset'; return; }
    const out = normalizeExportOutputs(cur.exportOutputs);
    cur.exportOutputs = out;

    cfgBox.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <div id="kbcTitle" style="font-weight:700;color:#ffe97a;"></div>
        ${cur.id !== 'default' ? '<button type="button" id="kbcDelBtn" style="padding:3px 8px;border-radius:6px;border:1px solid #ef4444;background:rgba(127,29,29,0.45);color:#fecaca;cursor:pointer;font-size:11px;font-weight:600;">🗑️ លុប Preset</button>' : ''}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:8px;">
        <label style="display:flex;align-items:center;gap:4px;cursor:pointer;">
          <input type="checkbox" id="kbcSpOn" ${branding.sponsor.enabled ? 'checked' : ''}> Logo / Sponsor
        </label>
        <label style="display:flex;align-items:center;gap:4px;cursor:pointer;">
          <input type="checkbox" id="kbcWmOn" ${branding.watermark.enabled ? 'checked' : ''}> Watermark
        </label>
        <input id="kbcWmTxt" placeholder="អក្សរ Watermark" style="flex:1;min-width:110px;padding:3px 6px;border-radius:6px;border:1px solid #475569;background:#0d121d;color:#f8fafc;font-size:11.5px;">
      </div>
      <div style="font-weight:600;color:#cbd5e1;margin-bottom:4px;">📦 Batch Export Outputs (ជ្រើសអ្វីដែលត្រូវ Export):</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:4px 8px;">
        ${EXPORT_LABELS.map(([k, lbl]) => `
          <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
            <input type="checkbox" data-exp-k="${k}" ${out[k] ? 'checked' : ''}> ${lbl}
          </label>
        `).join('')}
      </div>
      <div style="margin-top:6px;font-size:10.5px;color:#93c5fd;">🖼️ Thumbnail JPG កំណត់ពីខាងក្រៅ (ក្នុងប៊ូតុង Thumbnail ឬផ្ទាំង Export វីដេអូ MP4)</div>
    `;
    cfgBox.querySelector('#kbcTitle').textContent = `⚙️ កំណត់ Preset៖ ${cur.icon || '🏷️'} ${cur.name}`;
    cfgBox.querySelector('#kbcWmTxt').value = branding.watermark.text || '';

    const delBtn = cfgBox.querySelector('#kbcDelBtn');
    if (delBtn) {
      delBtn.onclick = async () => {
        if (!confirm(`តើអ្នកប្រាកដថាចង់លុប Preset «${cur.name}» ឬ?`)) return;
        delBtn.disabled = true;
        try {
          const j = await api(`/api/brand-presets/${encodeURIComponent(cur.id)}`, { method: 'DELETE' });
          presets = Array.isArray(j.presets) ? j.presets : presets.filter(x => x.id !== cur.id);
          activeId = presets[0]?.id || '';
          try {
            if (activeId) localStorage.setItem(LS_ACTIVE_BRAND, activeId);
            else localStorage.removeItem(LS_ACTIVE_BRAND);
          } catch { /* ignore */ }
          renderPills();
          renderCfgBox();
          emitChange();
          msg.textContent = `🗑️ បានលុប Preset «${cur.name}» រួចរាល់`;
        } catch (e) {
          msg.textContent = '❌ ' + e.message;
          delBtn.disabled = false;
        }
      };
    }

    cfgBox.querySelector('#kbcSpOn').onchange = e => {
      branding.sponsor.enabled = e.target.checked;
      saveBranding();
      studioHooks?.paint?.();
    };
    cfgBox.querySelector('#kbcWmOn').onchange = e => {
      branding.watermark.enabled = e.target.checked;
      saveBranding();
      studioHooks?.paint?.();
    };
    cfgBox.querySelector('#kbcWmTxt').oninput = e => {
      branding.watermark.text = e.target.value;
      saveBranding();
      studioHooks?.paint?.();
    };
    cfgBox.querySelectorAll('[data-exp-k]').forEach(chk => {
      chk.onchange = () => {
        cur.exportOutputs = normalizeExportOutputs({ ...normalizeExportOutputs(cur.exportOutputs), [chk.dataset.expK]: chk.checked });
        emitChange();
      };
    });
  }

  function renderPills() {
    pills.replaceChildren(...presets.map(p => el('button', {
      type: 'button',
      className: 'kas-brand-pill' + (p.id === activeId ? ' is-on' : ''),
      style: p.id === activeId && p.accent ? `border-color:${p.accent};box-shadow:0 0 0 1px ${p.accent}55 inset` : '',
      title: `ប្តូរទៅ ${p.name} (${p.ratio || '9:16'} · ${p.folderProfile || p.id})`,
      onclick: () => applyPreset(p),
    }, el('span', { textContent: `${p.icon || '🏷️'} ${p.name}` }))));
  }

  function applyPreset(p) {
    if (!p) return;
    activeId = p.id;
    try { localStorage.setItem(LS_ACTIVE_BRAND, p.id); } catch { /* ignore */ }

    if (p.folderProfile) {
      try { localStorage.setItem(EXPORT_PROFILE_KEY, p.folderProfile); } catch { /* ignore */ }
    }
    if (p.sponsor && typeof p.sponsor === 'object') Object.assign(branding.sponsor, p.sponsor);
    if (p.watermark && typeof p.watermark === 'object') Object.assign(branding.watermark, p.watermark);
    saveBranding();

    const spOn = branding.sponsor.enabled && (branding.sponsor.image || branding.sponsor.label);
    const wmOn = branding.watermark.enabled && (branding.watermark.text || branding.watermark.image);
    const cnt = (spOn ? 1 : 0) + (wmOn ? 1 : 0);
    const hdrBrd = $('brandingBtn');
    if (hdrBrd) {
      hdrBrd.textContent = cnt ? `🏷️ Sponsor & Watermark (${cnt})` : '🏷️ Sponsor & Watermark';
      hdrBrd.classList.toggle('brd-active', cnt > 0);
    }

    if (p.ratio) {
      const rb = [...document.querySelectorAll('#ratio button')].find(b => (b.textContent || '').includes(p.ratio));
      if (rb && rb.getAttribute('aria-checked') !== 'true') rb.click();
    }

    setStoryVoicePrefs({
      humanStyle: p.voiceStyle || 'natural',
      speedMode: p.speedMode || 'fast',
    });

    if (p.genreHint && $('kasModeSwitch')) {
      const gBtn = document.querySelector(`#genres button[data-custom-genre="${p.genreHint}"]`);
      const expPanel = $('kasExplainerPanel');
      if (gBtn && expPanel?.hidden) gBtn.click();
    }

    renderPills();
    if (!cfgBox.hidden) renderCfgBox();
    emitChange();
    studioHooks?.paint?.();
    msg.textContent = `✓ បានប្តូរទៅ «${p.name}» (${p.ratio} · Folder: ${p.folderProfile})`;
    setTimeout(() => { if (msg.textContent.startsWith('✓')) msg.textContent = ''; }, 3800);
  }

  $('kasBrandCfgBtn').onclick = () => {
    cfgBox.hidden = !cfgBox.hidden;
    if (!cfgBox.hidden) renderCfgBox();
  };

  $('kasBrandNew').onclick = async () => {
    const name = prompt('ឈ្មោះ Brand Preset ថ្មី (ឧ. My TikTok Page):');
    if (!name || !name.trim()) return;
    const safeId = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || `brand_${Date.now().toString(36)}`;
    try {
      const vp = getStoryVoicePrefs();
      const j = await api('/api/brand-presets/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: safeId,
          name: name.trim().slice(0, 48),
          icon: '✨',
          ratio: window.studio?.set?.ratio || '9:16',
          voiceStyle: vp.humanStyle,
          speedMode: vp.speedMode,
          folderProfile: `brand_${safeId}`,
          exportOutputs: { ...DEFAULT_EXPORT_OUTPUTS },
          thumbConfig: getActiveThumbConfig(),
          sponsor: { ...branding.sponsor },
          watermark: { ...branding.watermark },
        }),
      });
      presets = j.presets || presets;
      activeId = j.preset?.id || safeId;
      try { localStorage.setItem(LS_ACTIVE_BRAND, activeId); } catch { /* ignore */ }
      renderPills();
      cfgBox.hidden = false;
      renderCfgBox();
      emitChange();
      msg.textContent = `✓ បានបង្កើត Preset ថ្មី «${name.trim()}»!`;
    } catch (e) {
      msg.textContent = '❌ ' + e.message;
    }
  };

  $('kasBrandSave').onclick = async () => {
    const cur = presets.find(x => x.id === activeId) || presets[0];
    if (!cur) return;
    const btn = $('kasBrandSave');
    btn.disabled = true;
    try {
      const vp = getStoryVoicePrefs();
      const ratio = window.studio?.set?.ratio || cur.ratio || '9:16';
      const payload = {
        id: cur.id,
        name: cur.name,
        icon: cur.icon,
        ratio,
        voiceStyle: vp.humanStyle,
        speedMode: vp.speedMode,
        folderProfile: cur.folderProfile || `brand_${cur.id}`,
        genreHint: cur.genreHint || '',
        accent: cur.accent || '#f3c94b',
        exportOutputs: normalizeExportOutputs(cur.exportOutputs),
        thumbConfig: normalizeThumbConfig(cur.thumbConfig, localThumbCfg),
        sponsor: { ...branding.sponsor },
        watermark: { ...branding.watermark },
      };
      const j = await api('/api/brand-presets/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      presets = j.presets || presets;
      renderPills();
      emitChange();
      msg.textContent = `💾 បានរក្សាទុក Logo/Watermark/Export Outputs ចូល «${cur.name}» រួចរាល់!`;
    } catch (e) {
      msg.textContent = '❌ ' + e.message;
    } finally {
      btn.disabled = false;
    }
  };

  async function load() {
    try {
      const j = await api('/api/brand-presets');
      presets = Array.isArray(j.presets) ? j.presets : [];
      try { activeId = localStorage.getItem(LS_ACTIVE_BRAND) || ''; } catch { activeId = ''; }
      if (activeId && !presets.some(p => p.id === activeId)) activeId = '';
      renderPills();
      emitChange();
    } catch { /* silent */ }
  }
  load();
}
