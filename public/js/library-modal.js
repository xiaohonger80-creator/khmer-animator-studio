// Project Drafts & Export History Library Modal.
// Tab 1: Exported MP4 Videos & JPG Thumbnails (from existing GET /api/exports).
// Tab 2: Multi-Draft Project Library (saved in SQLite WAL via /api/drafts, incl. Explainer overlays!).
import { loadExplainerOverlay, saveExplainerOverlay } from './explainer-stage.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const fmtMB = b => `${((Number(b) || 0) / 1e6).toFixed(1)} MB`;
const fmtDate = ts => {
  try { return new Date(ts).toLocaleString('km-KH', { dateStyle: 'short', timeStyle: 'short' }); }
  catch { return new Date(ts).toISOString().slice(0, 16).replace('T', ' '); }
};

let installed = false;
let modal = null;
let activeTab = 'exports';

export function initLibraryModal(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  const topActions = document.querySelector('header .top-actions');
  if (topActions && !$('kasLibBtn')) {
    const btn = el('button', {
      id: 'kasLibBtn',
      type: 'button',
      textContent: '📚 បណ្ណាល័យ',
      title: 'បណ្ណាល័យគម្រោង Draft & ប្រវត្តិវីដេអូ/Thumbnail ដែលបាន Export',
      onclick: () => openLibrary(),
    });
    const openBtn = $('open');
    if (openBtn) openBtn.before(btn);
    else topActions.prepend(btn);
  }

  function ensureModal() {
    if (modal) return modal;
    modal = el('dialog', { id: 'kasLibBox', className: 'kas-modal' });
    modal.innerHTML = `
      <div class="kas-slm-head">
        <h3>📚 បណ្ណាល័យគម្រោង &amp; ប្រវត្តិ Export</h3>
        <button type="button" id="libClose" class="plain">បិទ</button>
      </div>
      <div class="kas-slm-toolbar">
        <button type="button" id="libTabExp" class="kas-cg-pillar is-on">🎞️ វីដេអូ &amp; Thumbnail</button>
        <button type="button" id="libTabDrafts" class="kas-cg-pillar">💾 គម្រោង Draft</button>
        <button type="button" id="libSaveDraft" class="kas-primary-btn" style="margin-left:auto">💾 រក្សាទុករឿងនេះជា Draft</button>
      </div>
      <div style="display:flex;gap:8px;padding:6px 0 4px;flex-wrap:wrap;align-items:center;">
        <input type="search" id="libSearch" class="kas-cg-input" placeholder="🔍 ស្វែងរកតាមចំណងជើង ឬឈ្មោះ Page..." style="flex:1;min-width:180px;">
        <input type="text" id="libDraftTag" class="kas-cg-input" placeholder="🏷️ Tag / Page (ស្រេចចិត្ត)" style="width:180px;">
      </div>
      <div id="libPreview" class="kas-lib-preview" hidden></div>
      <p id="libMsg" class="kas-slm-msg"></p>
      <div id="libList" class="kas-slm-list"></div>
    `;
    document.body.append(modal);

    $('libClose').onclick = () => {
      const v = modal.querySelector('video');
      if (v) { v.pause(); v.removeAttribute('src'); }
      $('libPreview').hidden = true;
      modal.close();
    };
    $('libTabExp').onclick = () => switchTab('exports');
    $('libTabDrafts').onclick = () => switchTab('drafts');
    $('libSaveDraft').onclick = saveCurrentDraft;
    $('libSearch').oninput = () => {
      clearTimeout(modal.__searchTimer);
      modal.__searchTimer = setTimeout(() => {
        if (activeTab === 'exports') loadExports();
        else loadDrafts();
      }, 180);
    };
    return modal;
  }

  function currentQuery() {
    return String($('libSearch')?.value || '').trim();
  }

  function switchTab(t) {
    activeTab = t;
    $('libTabExp').classList.toggle('is-on', t === 'exports');
    $('libTabDrafts').classList.toggle('is-on', t === 'drafts');
    $('libPreview').hidden = true;
    $('libPreview').replaceChildren();
    if (t === 'exports') loadExports();
    else loadDrafts();
  }

  async function loadExports() {
    const list = $('libList');
    list.replaceChildren(el('p', { className: 'kas-slm-empty', textContent: 'កំពុងទាញប្រវត្តិ...' }));
    try {
      const q = currentQuery();
      const r = await fetch(`/api/exports?limit=60${q ? `&q=${encodeURIComponent(q)}` : ''}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      const items = j.exports || [];
      if (!items.length) {
        list.replaceChildren(el('p', { className: 'kas-slm-empty', textContent: 'មិនទាន់មានវីដេអូ ឬ Thumbnail Export ទេ។' }));
        return;
      }
      list.replaceChildren(...items.map(it => {
        const isImg = /jpeg|jpg|png|webp/i.test(it.mime || '') || /\.(jpe?g|png|webp)$/i.test(it.name || '');
        const url = `/exports/${it.id}`;
        const row = el('div', { className: 'kas-lib-row' },
          el('div', { className: 'kas-lib-info' },
            el('strong', { textContent: `${isImg ? '🖼️' : '🎬'} ${it.name}` }),
            el('small', { textContent: `${fmtMB(it.size)} · ${fmtDate(it.createdAt)}` }),
          ),
          el('div', { className: 'kas-slm-acts' },
            el('button', {
              type: 'button',
              className: 'kas-mini-btn',
              textContent: '👁️ មើល',
              onclick: () => {
                const pv = $('libPreview');
                pv.hidden = false;
                if (isImg) pv.replaceChildren(el('img', { src: url, alt: it.name, className: 'kas-lib-media' }));
                else pv.replaceChildren(el('video', { src: url, controls: true, autoplay: true, className: 'kas-lib-media' }));
              },
            }),
            el('a', { href: `${url}?dl=1`, download: it.name, className: 'kas-mini-btn', textContent: '⬇️ Download' }),
            el('button', {
              type: 'button',
              className: 'kas-mini-btn kas-danger-btn',
              textContent: '🗑️',
              title: 'លុប Export នេះ',
              onclick: async () => {
                if (!confirm(`លុប «${it.name}» ចេញពីបណ្ណាល័យ?`)) return;
                const dr = await fetch(`/api/exports/${encodeURIComponent(it.id)}`, { method: 'DELETE' });
                if (dr.ok) loadExports();
                else $('libMsg').textContent = '❌ លុបមិនបានទេ';
              },
            }),
          ),
        );
        return row;
      }));
    } catch (e) {
      list.replaceChildren(el('p', { className: 'kas-slm-empty', textContent: '❌ ' + e.message }));
    }
  }

  async function saveCurrentDraft() {
    const s = studioHooks?.getStory?.();
    if (!s?.scenes?.length) {
      $('libMsg').textContent = '⚠ គ្មានរឿងកំពុងបើកទេ។';
      return;
    }
    const btn = $('libSaveDraft');
    btn.disabled = true;
    try {
      const exp = s.explainer || loadExplainerOverlay(s);
      const r = await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          story: s,
          explainer: exp || null,
          ratio: window.studio?.set?.ratio || '16:9',
          tag: String($('libDraftTag')?.value || '').trim(),
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      $('libMsg').textContent = `✅ បានរក្សាទុក Draft «${s.title?.km || ''}» (សរុប ${kmNum(j.count)} Draft)!`;
      if (activeTab === 'drafts') loadDrafts();
    } catch (e) {
      $('libMsg').textContent = '❌ ' + e.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function loadDrafts() {
    const list = $('libList');
    list.replaceChildren(el('p', { className: 'kas-slm-empty', textContent: 'កំពុងទាញ Draft...' }));
    try {
      const q = currentQuery();
      const r = await fetch(`/api/drafts${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      const items = j.drafts || [];
      if (!items.length) {
        list.replaceChildren(el('p', { className: 'kas-slm-empty', textContent: 'មិនទាន់មាន Draft រក្សាទុកទេ — ចុច «រក្សាទុករឿងនេះជា Draft» ខាងលើ។' }));
        return;
      }
      list.replaceChildren(...items.map(d => el('div', { className: 'kas-lib-row' },
        el('div', { className: 'kas-lib-info' },
          el('strong', { textContent: `${d.hasExplainer ? '⚡' : '📖'} ${d.title_km}${d.tag ? `  [${d.tag}]` : ''}` }),
          el('small', { textContent: `${kmNum(d.sceneCount || 0)} ឈុត · ${d.ratio || '16:9'}${d.explainerMode ? ` · ${d.explainerMode}` : ''} · ${fmtDate(d.updatedAt)}` }),
        ),
        el('div', { className: 'kas-slm-acts' },
          el('button', {
            type: 'button',
            className: 'kas-mini-btn',
            textContent: '📂 បើក',
            onclick: async () => {
              try {
                const dr = await fetch(`/api/drafts/${encodeURIComponent(d.id)}`);
                const dj = await dr.json();
                if (!dr.ok) throw new Error(dj.error || `HTTP ${dr.status}`);
                const draft = dj.draft;
                if (draft.explainer) saveExplainerOverlay(draft.story, draft.explainer);
                // Reopen through existing app.js openProject -> useStory path
                if (studioHooks?.useStory && studioHooks?.openProject) {
                  studioHooks.useStory(studioHooks.openProject(draft.story));
                }
                if (draft.ratio) {
                  const rb = [...document.querySelectorAll('#ratio button')].find(b => (b.textContent || '').includes(draft.ratio));
                  if (rb && rb.getAttribute('aria-checked') !== 'true') rb.click();
                }
                $('libMsg').textContent = `✅ បានបើក Draft «${d.title_km}»!`;
                modal.close();
              } catch (err) {
                $('libMsg').textContent = '❌ ' + err.message;
              }
            },
          }),
          el('button', {
            type: 'button',
            className: 'kas-mini-btn kas-danger-btn',
            textContent: '🗑️',
            title: 'លុប Draft',
            onclick: async () => {
              await fetch(`/api/drafts/${encodeURIComponent(d.id)}`, { method: 'DELETE' });
              loadDrafts();
            },
          }),
        ),
      )));
    } catch (e) {
      list.replaceChildren(el('p', { className: 'kas-slm-empty', textContent: '❌ ' + e.message }));
    }
  }

  function openLibrary(tab = 'exports') {
    const m = ensureModal();
    $('libMsg').textContent = '';
    if (!m.open) m.showModal();
    switchTab(tab);
  }

  if (typeof window !== 'undefined' && window.studio) {
    window.studio.openLibrary = openLibrary;
  }
}
