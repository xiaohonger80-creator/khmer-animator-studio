// 1-Click Brand Preset Switcher: ជីកំប៉ុសភ្នំមាស <-> Page Twenty4
// Switches Logo PNG, Watermark, Color, Ratio (9:16/16:9/1:1), Voice Style, Speed Mode,
// and isolated Save Folder Profile in one single click!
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

let installed = false;
let presets = [];
let activeId = '';

export function getActiveBrandId() {
  return activeId || (() => { try { return localStorage.getItem(LS_ACTIVE_BRAND) || ''; } catch { return ''; } })();
}

export function initBrandPresetsUi(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  const setupScroll = document.querySelector('#setup .scroll');
  if (!setupScroll || $('kasBrandBar')) return;
  installed = true;

  const bar = el('div', { id: 'kasBrandBar', className: 'kas-brand-bar' });
  const titleRow = el('div', { className: 'kas-brand-head' },
    el('span', { className: 'kas-brand-lbl', textContent: '⚡ Brand Preset (១ ចុច)' }),
    el('button', {
      type: 'button',
      id: 'kasBrandSave',
      className: 'kas-brand-save',
      title: 'រក្សាទុក Logo PNG, Watermark, ពណ៌, ទំហំ, សម្លេង និង Folder បច្ចុប្បន្នចូល Preset ដែលកំពុងជ្រើស',
      textContent: '💾 Save Preset',
    }),
  );
  const pills = el('div', { id: 'kasBrandPills', className: 'kas-brand-pills' });
  const msg = el('small', { id: 'kasBrandMsg', className: 'kas-brand-msg' });
  bar.append(titleRow, pills, msg);
  setupScroll.prepend(bar);

  async function api(url, opts = {}) {
    const r = await fetch(url, opts);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
  }

  function renderPills() {
    pills.replaceChildren(...presets.map(p => {
      const b = el('button', {
        type: 'button',
        className: 'kas-brand-pill' + (p.id === activeId ? ' is-on' : ''),
        style: p.id === activeId && p.accent ? `border-color:${p.accent};box-shadow:0 0 0 1px ${p.accent}55 inset` : '',
        title: `ប្តូរទៅ ${p.name} (${p.ratio || '9:16'} · ${p.folderProfile || p.id})`,
        onclick: () => applyPreset(p),
      }, el('span', { textContent: `${p.icon || '🏷️'} ${p.name}` }));
      return b;
    }));
  }

  function applyPreset(p) {
    if (!p) return;
    activeId = p.id;
    try { localStorage.setItem(LS_ACTIVE_BRAND, p.id); } catch { /* ignore */ }

    // 1. Switch isolated Export/Thumbnail Save Folder profile automatically
    if (p.folderProfile) {
      try { localStorage.setItem(EXPORT_PROFILE_KEY, p.folderProfile); } catch { /* ignore */ }
    }

    // 2. Switch Sponsor Logo & Watermark settings (preserving clean transparent PNG default)
    if (p.sponsor && typeof p.sponsor === 'object') {
      Object.assign(branding.sponsor, p.sponsor);
    }
    if (p.watermark && typeof p.watermark === 'object') {
      Object.assign(branding.watermark, p.watermark);
    }
    saveBranding();
    // Refresh header Sponsor & Watermark counter badge if present
    const spOn = branding.sponsor.enabled && (branding.sponsor.image || branding.sponsor.label);
    const wmOn = branding.watermark.enabled && (branding.watermark.text || branding.watermark.image);
    const cnt = (spOn ? 1 : 0) + (wmOn ? 1 : 0);
    const hdrBrd = $('brandingBtn');
    if (hdrBrd) {
      hdrBrd.textContent = cnt ? `🏷️ Sponsor & Watermark (${cnt})` : '🏷️ Sponsor & Watermark';
      hdrBrd.classList.toggle('brd-active', cnt > 0);
    }

    // 3. Switch Ratio (9:16 / 16:9 / 1:1)
    if (p.ratio) {
      const rb = [...document.querySelectorAll('#ratio button')].find(b => (b.textContent || '').includes(p.ratio));
      if (rb && rb.getAttribute('aria-checked') !== 'true') rb.click();
    }

    // 4. Switch Voice Style & Speed Mode
    setStoryVoicePrefs({
      humanStyle: p.voiceStyle || 'natural',
      speedMode: p.speedMode || 'fast',
    });

    // 5. Hint matching custom genre button when user is in Story mode
    if (p.genreHint && $('kasModeSwitch')) {
      const gBtn = document.querySelector(`#genres button[data-custom-genre="${p.genreHint}"]`);
      const expPanel = $('kasExplainerPanel');
      if (gBtn && expPanel?.hidden) gBtn.click();
    }

    renderPills();
    studioHooks?.paint?.();
    msg.textContent = `✓ បានប្តូរទៅ «${p.name}» (${p.ratio} · ${p.voiceStyle} · Folder: ${p.folderProfile})`;
    setTimeout(() => { if (msg.textContent.startsWith('✓')) msg.textContent = ''; }, 3800);
  }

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
      msg.textContent = `💾 បានរក្សាទុក Logo/Watermark/ទំហំ/សម្លេង ចូល «${cur.name}» រួចរាល់!`;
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
    } catch { /* silent */ }
  }
  load();
}
