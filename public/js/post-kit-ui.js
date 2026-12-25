// Auto Caption, Hashtag & Pinned Comment Post Kit (FB / TikTok / YouTube / IG).
// Accessible from the header ("📝 Post Kit") AND automatically placed inside the Export Done dialog (#done)!
import { getActiveBrandId } from './brand-presets-ui.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

let installed = false;
let modal = null;
let curPlat = 'FB';
let curKit = null;

export function initPostKitUi(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  // Compact header action button
  const topActions = document.querySelector('header .top-actions');
  if (topActions && !$('postKitBtn')) {
    const btn = el('button', {
      id: 'postKitBtn',
      type: 'button',
      textContent: '📝 Post Kit',
      title: 'បង្កើត Title, Caption, Hashtags និង Pinned Comment សម្រាប់ FB / TikTok / YouTube / IG',
      onclick: () => openPostKit(),
    });
    const thumbBtn = $('thumb');
    if (thumbBtn) thumbBtn.before(btn);
    else topActions.append(btn);
  }

  // Also inject a 1-click button inside #done (Export Done modal)
  const doneDlg = $('done');
  if (doneDlg && !$('donePostKitBtn')) {
    const doneBtn = el('button', {
      id: 'donePostKitBtn',
      type: 'button',
      className: 'gold',
      textContent: '📝 បង្កើត Caption & Hashtag',
      onclick: () => openPostKit(),
    });
    const targetRow = doneDlg.querySelector('.top-actions') || doneDlg.querySelector('form') || doneDlg;
    targetRow.prepend(doneBtn);
  }

  function ensureModal() {
    if (modal) return modal;
    modal = el('dialog', { id: 'kasPostKitBox', className: 'kas-modal' });
    modal.innerHTML = `
      <div class="kas-slm-head">
        <h3>📝 Caption, Hashtags &amp; Pinned Comment (Post Kit)</h3>
        <button type="button" id="pkClose" class="plain">បិទ</button>
      </div>
      <div class="kas-pk-plats" id="pkPlats"></div>
      <div class="kas-pk-grid">
        <label class="kas-exp-field"><span>ចំណងជើង (Title / Hook)</span><input type="text" id="pkTitle" class="kas-cg-input"></label>
        <label class="kas-exp-field"><span>Caption / Description</span><textarea id="pkDesc" rows="5" class="kas-cg-input"></textarea></label>
        <label class="kas-exp-field"><span>Hashtags</span><input type="text" id="pkTags" class="kas-cg-input"></label>
        <label class="kas-exp-field"><span>Comment ខ្ទាស់ (Pinned Comment / CTA)</span><textarea id="pkComment" rows="2" class="kas-cg-input"></textarea></label>
      </div>
      <div class="kas-pk-actions">
        <button type="button" id="pkCopyTitle" class="kas-cg-btn-sm">📋 Copy Title</button>
        <button type="button" id="pkCopyDesc" class="kas-cg-btn-sm">📋 Copy Caption</button>
        <button type="button" id="pkCopyComment" class="kas-cg-btn-sm">📋 Copy Comment</button>
        <button type="button" id="pkCopyAll" class="kas-primary-btn">✨ Copy ទាំងអស់</button>
      </div>
      <p id="pkMsg" class="kas-slm-msg"></p>
    `;
    document.body.append(modal);

    $('pkClose').onclick = () => modal.close();
    const copy = async (text, label) => {
      try {
        await navigator.clipboard.writeText(text);
        $('pkMsg').textContent = `✅ បាន Copy ${label}!`;
      } catch {
        $('pkMsg').textContent = '⚠ មិនអាច Copy ស្វ័យប្រវត្តិបាន — សូមជ្រើសអត្ថបទហើយចុច Ctrl+C';
      }
    };
    $('pkCopyTitle').onclick = () => copy($('pkTitle').value, 'Title');
    $('pkCopyDesc').onclick = () => copy($('pkDesc').value, 'Caption');
    $('pkCopyComment').onclick = () => copy($('pkComment').value, 'Comment');
    $('pkCopyAll').onclick = () => copy(`${$('pkTitle').value}\n\n${$('pkDesc').value}\n\n--- Pinned Comment ---\n${$('pkComment').value}`, 'ទាំងអស់');
    renderPlats();
    return modal;
  }

  function renderPlats() {
    const box = $('pkPlats');
    if (!box) return;
    box.replaceChildren(...['FB', 'TikTok', 'YouTube', 'IG'].map(p => el('button', {
      type: 'button',
      className: 'kas-cg-pillar' + (curPlat === p ? ' is-on' : ''),
      textContent: p,
      onclick: () => { curPlat = p; renderPlats(); generateKit(); },
    })));
  }

  async function generateKit() {
    const s = studioHooks?.getStory?.();
    $('pkMsg').textContent = '⏳ កំពុងបង្កើត Caption & Hashtag...';
    try {
      const r = await fetch('/api/post-kit/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          story: s || null,
          titleKm: s?.title?.km || 'វីដេអូខ្មែរថ្មី',
          titleEn: s?.title?.en || '',
          brandId: getActiveBrandId(),
          platform: curPlat,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      curKit = j.kit;
      $('pkTitle').value = curKit.title || '';
      $('pkDesc').value = curKit.description || '';
      $('pkTags').value = curKit.hashtags || '';
      $('pkComment').value = curKit.pinnedComment || '';
      $('pkMsg').textContent = `✅ រួចរាល់សម្រាប់ ${curPlat}! ចុច Copy យកទៅផុសបានភ្លាមៗ។`;
    } catch (e) {
      $('pkMsg').textContent = '❌ ' + e.message;
    }
  }

  function openPostKit() {
    const m = ensureModal();
    if (!m.open) m.showModal();
    generateKit();
  }

  if (typeof window !== 'undefined' && window.studio) {
    window.studio.openPostKit = openPostKit;
  }
}
