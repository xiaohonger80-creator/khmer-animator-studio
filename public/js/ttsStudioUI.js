// VoxCPM2-Khmer Online Cloud GPU Pool, Instant Voice Clone, 16-Tune Emotion Studio & `[` Auto-Suggest UI
import { VoxCpmTTSService } from './ttsService.js';
import {
  getActiveTtsProvider,
  setActiveTtsProvider,
  onTtsProviderChange,
  getStoryVoicePrefs,
  setStoryVoicePrefs,
  onStoryVoicePrefsChange,
  initGeminiTtsSidebar,
} from './gemini-tts-studio.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

const STORY_ROLES = [
  ['n', 'អ្នកនិទាន (Narrator)'],
  ['h', 'តួឯក (Hero)'],
  ['f', 'មិត្ត (Friend)'],
  ['e', 'ចាស់ទុំ (Elder)'],
  ['x', 'ភ្ញៀវ (Guest)'],
];

let modal = null;
let service = null;
let poolDraft = [];
let suggestItems = [];
let suggestIdx = 0;
let suggestRange = null;

function showMsg(kind, msg) {
  const box = $('vcmMsg');
  if (!box) return;
  box.textContent = msg || '';
  box.style.color = kind === 'err' ? '#fca5a5' : kind === 'ok' ? '#86efac' : '#ffe27a';
}

function syncProviderUi() {
  const cur = getActiveTtsProvider();
  const isEdgeOnly = cur === 'edge';
  const isHybrid = cur === 'hybrid';
  const btn = $('ttsStudioBtn');
  if (btn) btn.textContent = isHybrid ? '🎭 Hybrid TTS' : isEdgeOnly ? '🎙 Edge TTS' : '☁ VoxCPM2-Khmer';
  const provSel = $('kasModalTtsProvider');
  if (provSel && provSel.value !== cur) provSel.value = cur;
  const edgeCard = $('kasEdgeCard');
  if (edgeCard) edgeCard.hidden = cur === 'voxcpm';
  const edgeInfo = $('kasEdgeInfoText');
  if (edgeInfo) {
    edgeInfo.innerHTML = isHybrid
      ? '🎭 <strong>Hybrid Mode (Default):</strong> អ្នកនិទាន (Narrator) ប្រើ <strong>VoxCPM-Khmer Free</strong> (មិនបាច់ API/Token!) ឬ Colab GPU បើអ្នកភ្ជាប់ + តួអង្គទាំងអស់ប្រើ <strong>Edge TTS</strong> (លឿន &amp; ឥតគិតថ្លៃ)។'
      : '✅ <strong>Edge TTS</strong> ភ្ជាប់ស្រាប់ទាំង Web និង Desktop App — មិនបាច់ Colab URL ឬ Token ទេ! សំឡេងខ្មែរ <strong>ស្រីមុំ</strong> &amp; <strong>ពិសិដ្ឋ</strong> + បំបែកវ័យ/ភេទ ៣០ តួអង្គស្វ័យប្រវត្តិ។';
  }
  const h3 = $('vcmModalTitle');
  if (h3) h3.textContent = isHybrid
    ? '🎭 Hybrid TTS: អ្នកនិទាន VoxCPM2-Khmer + តួ Edge TTS'
    : isEdgeOnly
      ? '🎙 ប្រព័ន្ធសម្លេង Microsoft Edge TTS (លឿន & ឥតគិតថ្លៃ)'
      : '☁ ប្រព័ន្ធសម្លេង VoxCPM2-Khmer (Online Cloud GPU Pool · 48 kHz)';
}

function updateBadge() {
  const pill = $('vcmHealthPill');
  const side = $('voxSidebarStatus');
  if (!service) return;
  const st = service.status;
  const txt = !st ? '⏳ កំពុងពិនិត្យ Cloud GPU Pool...' : (st.detail || (st.online ? 'Cloud GPU Ready' : 'Offline'));
  if (pill) {
    pill.textContent = st?.online ? `✅ ${txt}` : `⚠️ ${txt}`;
    pill.style.color = st?.online ? '#86efac' : '#fde68a';
  }
  if (side && getActiveTtsProvider() === 'voxcpm' && st) {
    side.textContent = st.online ? `✅ ${st.activeEndpoint?.name || 'Cloud GPU Ready'}` : '⚠ មិនទាន់ភ្ជាប់ Colab GPU — ចុច ⚙️';
    side.style.color = st.online ? '#86efac' : '#fde68a';
  }
}

function renderPoolRows(results = []) {
  const box = $('vcmPoolRows');
  if (!box) return;
  const resMap = new Map((results || []).map(r => [r.id, r]));
  const models = service.models || [];
  box.replaceChildren(...poolDraft.map((ep, idx) => {
    const row = el('div', { style: 'border:1px solid #334155;border-radius:9px;padding:8px;background:rgba(15,23,42,.65);display:grid;gap:6px;' });
    const top = el('div', { style: 'display:grid;grid-template-columns:auto 1fr 1fr auto auto auto;gap:6px;align-items:center;' });
    const chk = el('input', { type: 'checkbox', checked: ep.enabled !== false, onchange: () => { ep.enabled = chk.checked; } });
    const nameIn = el('input', { type: 'text', className: 'kas-cg-input', value: ep.name || '', placeholder: 'Label', oninput: () => { ep.name = nameIn.value; } });
    const modelSel = el('select', { className: 'kas-cg-input' }, ...models.map(m => el('option', { value: m.id, textContent: m.label })));
    modelSel.value = ep.modelId || models[0]?.id || 'sumnim/VoxCPM2-Khmer';
    modelSel.onchange = () => { ep.modelId = modelSel.value; };
    const up = el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '↑', disabled: idx === 0, onclick: () => { [poolDraft[idx - 1], poolDraft[idx]] = [poolDraft[idx], poolDraft[idx - 1]]; renderPoolRows(); } });
    const dn = el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '↓', disabled: idx === poolDraft.length - 1, onclick: () => { [poolDraft[idx + 1], poolDraft[idx]] = [poolDraft[idx], poolDraft[idx + 1]]; renderPoolRows(); } });
    const rm = el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '🗑', onclick: () => { poolDraft.splice(idx, 1); renderPoolRows(); } });
    top.append(chk, nameIn, modelSel, up, dn, rm);

    const bot = el('div', { style: 'display:grid;grid-template-columns:1.4fr 1fr auto auto;gap:6px;align-items:center;' });
    const urlIn = el('input', { type: 'text', className: 'kas-cg-input', value: ep.serverUrl || '', placeholder: 'https://xxxx.trycloudflare.com', oninput: () => { ep.serverUrl = urlIn.value.trim(); } });
    const tokIn = el('input', { type: 'password', className: 'kas-cg-input', value: '', placeholder: ep.hasToken ? '•••••••• (saved · optional)' : 'API Token (មិនចាំបាច់ទេ / Optional)', oninput: () => { ep.apiToken = tokIn.value.trim(); } });
    const probe = resMap.get(ep.id);
    const stText = probe ? (probe.connected ? `🟢 ${probe.latencyMs}ms` : `🔴 ${probe.lastError || 'err'}`) : (ep.status || 'no_url');
    const stBadge = el('span', { style: 'font-size:11px;white-space:nowrap;color:#cbd5e1;', textContent: stText });
    const testBtn = el('button', {
      type: 'button', className: 'kas-cg-btn-sm', textContent: 'Test',
      onclick: async () => {
        stBadge.textContent = '⏳...';
        const r = await service.testEndpoint({ id: ep.id, serverUrl: ep.serverUrl, apiToken: ep.apiToken || '' });
        stBadge.textContent = r.connected ? `🟢 ${r.latencyMs}ms` : `🔴 ${r.lastError || 'offline'}`;
      },
    });
    bot.append(urlIn, tokIn, testBtn, stBadge);
    row.append(top, bot);
    return row;
  }));
}

function populateSelects() {
  if (!service || !modal) return;
  const voices = service.voices || [];
  const vs = $('vcmVoiceSel');
  if (vs) {
    const cur = vs.value || service.config?.defaultVoiceId || '__design__';
    vs.replaceChildren(...voices.map(v => el('option', { value: v.id, textContent: v.name })));
    vs.value = voices.some(v => v.id === cur) ? cur : (voices[0]?.id || '__design__');
  }
  const sp = getStoryVoicePrefs();
  for (const [role] of STORY_ROLES) {
    const rs = $(`vcmRole_${role}`);
    if (!rs) continue;
    rs.replaceChildren(
      el('option', { value: '', textContent: '— Default / Voice Design —' }),
      ...voices.map(v => el('option', { value: v.id, textContent: v.name })),
    );
    rs.value = sp.roleRefs?.[role] || '';
  }
  const ts = $('vcmTuneSel');
  if (ts && service.tunes?.length) {
    const cur = sp.humanStyle || 'normal';
    ts.replaceChildren(...service.tunes.map(t => el('option', { value: t.id, textContent: `${t.icon} ${t.label_km} — ${t.label_en}` })));
    ts.value = service.tunes.some(t => t.id === cur) ? cur : 'normal';
  }
  if ($('vcmCloneMode')) $('vcmCloneMode').value = sp.cloneMode || 'reference';
  if ($('vcmMastering')) $('vcmMastering').value = sp.mastering || 'cinema';
  if ($('vcmEmoMode')) $('vcmEmoMode').value = sp.emotionStyleMode || 'strict';
  if ($('vcmSpeed')) $('vcmSpeed').value = sp.speedMode || 'fast';
  if ($('vcmUseTag')) $('vcmUseTag').checked = sp.useStyleTag !== false;
  if ($('vcmCleanNoise')) $('vcmCleanNoise').checked = sp.cleanRefNoise !== false;
  if ($('vcmSingleVoiceAll')) $('vcmSingleVoiceAll').checked = Boolean(sp.singleVoiceAllRoles);
  if ($('vcmAutoFailover')) $('vcmAutoFailover').checked = service.config?.autoFailover !== false;

  const list = $('vcmProfilesList');
  if (list) {
    const saved = voices.filter(v => v.isProfile);
    list.replaceChildren(...(saved.length ? saved.map(v =>
      el('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:5px 8px;border-radius:8px;border:1px solid #334155;background:rgba(15,23,42,.55);font-size:12px;' },
        el('strong', { textContent: v.name }),
        el('audio', { controls: true, preload: 'none', src: v.refUrl, style: 'height:26px;max-width:190px;' }),
        el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '🗑',
          onclick: async () => {
            if (!confirm(`លុបសម្លេង "${v.id}"?`)) return;
            await service.deleteVoiceProfile(v.id);
            populateSelects();
          },
        }),
      )
    ) : [el('span', { className: 'hint', textContent: 'មិនទាន់មាន Voice Profile ទេ — Upload សម្លេង 4–9s ខាងលើដើម្បី Clone!' })]));
  }
}

// ---------- `[` / `[]` Auto-Suggest Popup on `#vcmTestText` ----------
function findSuggestContext(ta) {
  const pos = ta.selectionStart ?? 0;
  if (pos !== (ta.selectionEnd ?? pos)) return null;
  const before = ta.value.slice(0, pos);
  const after = ta.value.slice(pos);
  if (before.endsWith('[]')) return { start: pos - 2, end: pos, query: '' };
  const ls = before.lastIndexOf('\n') + 1;
  const line = before.slice(ls);
  const oi = line.lastIndexOf('[');
  if (oi === -1) return null;
  const bw = line.slice(oi + 1);
  if (bw.includes(']') || bw.length > 24 || /^\d+$/.test(bw)) return null;
  return { start: ls + oi, end: after.startsWith(']') ? pos + 1 : pos, query: bw.trim().toLowerCase() };
}

function closeSuggest() {
  suggestItems = [];
  suggestRange = null;
  const box = $('vcmSuggest');
  if (box) box.style.display = 'none';
}

function applySuggest(t) {
  const ta = $('vcmTestText');
  if (!ta || !t || !suggestRange) return;
  const { start, end } = suggestRange;
  const after = ta.value.slice(end);
  const ins = after.startsWith(' ') ? `[${t.id}]` : `[${t.id}] `;
  ta.value = ta.value.slice(0, start) + ins + after;
  const pos = start + `[${t.id}] `.length;
  ta.focus();
  ta.setSelectionRange(Math.min(pos, ta.value.length), Math.min(pos, ta.value.length));
  closeSuggest();
}

function renderSuggest() {
  const box = $('vcmSuggest');
  if (!box || !suggestItems.length) return closeSuggest();
  box.replaceChildren(...suggestItems.map((t, i) => el('button', {
    type: 'button',
    textContent: `${t.icon} ${t.label_km} (${t.label_en})  [${t.id}]`,
    style: `display:block;width:100%;text-align:left;padding:5px 8px;border:0;border-radius:6px;cursor:pointer;font-size:12px;background:${i === suggestIdx ? 'rgba(245,158,11,.25)' : 'transparent'};color:${i === suggestIdx ? '#fde68a' : '#e2e8f0'};`,
    onmousedown: e => { e.preventDefault(); applySuggest(t); },
  })));
  box.style.display = 'block';
}

function updateSuggest() {
  const ta = $('vcmTestText');
  const tunes = service?.tunes || [];
  if (!ta || !tunes.length) return;
  const ctx = findSuggestContext(ta);
  if (!ctx) return closeSuggest();
  const q = ctx.query;
  const matches = !q ? tunes : tunes.filter(t =>
    t.id.toLowerCase().includes(q) ||
    t.label_en.toLowerCase().includes(q) ||
    t.label_km.toLowerCase().includes(q) ||
    (t.aliases || []).some(a => String(a).toLowerCase().includes(q))
  );
  if (!matches.length) return closeSuggest();
  suggestItems = matches;
  suggestRange = { start: ctx.start, end: ctx.end };
  suggestIdx = Math.min(Math.max(0, suggestIdx), matches.length - 1);
  renderSuggest();
}

function ensureModal() {
  if (modal) return modal;
  service ||= new VoxCpmTTSService();

  modal = el('dialog', { id: 'ttsStudioModal', className: 'kas-modal kas-cfx-modal' });
  modal.style.maxWidth = '780px';
  modal.innerHTML = `
    <div class="kas-slm-head">
      <h3 id="vcmModalTitle">🎭 Hybrid TTS: អ្នកនិទាន VoxCPM2-Khmer + តួ Edge TTS</h3>
      <button type="button" id="vcmCloseBtn" class="plain">បិទ</button>
    </div>
    <div class="kas-cfx-body">
      <div class="kas-qc-card" style="border-color:#10b98188;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <strong>⚙️ ម៉ាស៊ីនសំឡេងសកម្ម (Active TTS Engine)</strong>
          <select id="kasModalTtsProvider" class="kas-cg-input" style="max-width:360px;">
            <option value="hybrid">🎭 Hybrid (Default · អ្នកនិទាន VoxCPM2 + តួ Edge TTS)</option>
            <option value="edge">🎙 Microsoft Edge TTS ទាំងអស់ (លឿន &amp; ឥតគិតថ្លៃ)</option>
            <option value="voxcpm">☁ VoxCPM2-Khmer ទាំងអស់ (Cloud GPU · សំឡេងភាពយន្ត)</option>
          </select>
        </div>
        <div id="kasEdgeCard" style="margin-top:8px;padding-top:8px;border-top:1px solid #334155;font-size:12px;color:#cbd5e1;display:grid;gap:6px;">
          <div id="kasEdgeInfoText">🎭 <strong>Hybrid Mode (Default):</strong> អ្នកនិទាន (Narrator) ប្រើ <strong>VoxCPM2-Khmer</strong> សំឡេងភាពយន្ត Lock ថេរ + តួអង្គទាំងអស់ប្រើ <strong>Edge TTS</strong> (លឿន &amp; ឥតគិតថ្លៃ)។</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select id="kasEdgeTestVoice" class="kas-cg-input" style="max-width:210px;">
              <option value="Aoede">👩 ស្រីមុំ (Sreymom)</option>
              <option value="Charon">👨 ពិសិដ្ឋ (Piseth)</option>
            </select>
            <button type="button" id="kasEdgeTestBtn" class="kas-primary-btn">▶ សាកសំឡេង Edge TTS</button>
            <span id="kasEdgeTestMsg" style="font-size:12px;color:#86efac;"></span>
          </div>
        </div>
      </div>
      <p id="vcmHealthPill" style="margin:0;font-size:12px;font-weight:700"></p>

      <div class="kas-qc-card" style="border-color:#38bdf866;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <strong>🆓 Zero-Config Online (មិនបាច់ Link · មិនបាច់ API · មិនបាច់ HF Token!)</strong>
          <span style="font-size:11.5px;color:#86efac;">⚡ Multi-Space Auto-Failover + 6-Step Fast Mode</span>
        </div>
        <details style="margin-top:6px;">
          <summary style="cursor:pointer;font-size:12px;color:#cbd5e1;">☁ Cloud GPU Link ផ្ទាល់ខ្លួន (Optional — មិនបាច់ដាក់ក៏ប្រើ VoxCPM-Khmer Free បាន)</summary>
          <div style="display:flex;justify-content:flex-end;margin:6px 0;">
            <label style="font-size:12px;display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" id="vcmAutoFailover" checked> ⚡ Auto-Switch ពេល API Error</label>
          </div>
          <div id="vcmPoolRows" style="display:grid;gap:7px;"></div>
          <div class="kas-pk-actions" style="margin-top:8px;">
            <button type="button" id="vcmAddEpBtn" class="kas-cg-btn-sm">+ Add GPU Link</button>
            <button type="button" id="vcmTestAllBtn" class="kas-cg-btn-sm">🔍 Test All</button>
            <button type="button" id="vcmSavePoolBtn" class="kas-primary-btn">💾 Save Pool &amp; Connect</button>
            <button type="button" id="vcmHealthBtn" class="kas-cg-btn-sm">🩺 Health</button>
          </div>
          <div id="vcmHealthBox" hidden style="margin-top:6px;padding:7px 9px;border-radius:8px;border:1px solid #334155;background:rgba(15,23,42,.65);font-size:11.5px;white-space:pre-wrap;"></div>
        </details>
      </div>

      <h4 class="kas-cfx-h">🎬 កំណត់សម្លេងសម្រាប់សាច់រឿង (Story Roles &amp; Zero-Noise)</h4>
      <div class="kas-cfx-inputs">
        <label class="kas-exp-field"><span>Clone Mode</span>
          <select id="vcmCloneMode" class="kas-cg-input">
            <option value="reference">Reference Only (ល្អបំផុតសម្រាប់អារម្មណ៍)</option>
            <option value="ultimate">Ultimate (Audio + Text)</option>
            <option value="design">Voice Design (1 AI Voice · Locked)</option>
          </select>
        </label>
        <label class="kas-exp-field"><span>🔇 Mastering / Noise Removal</span>
          <select id="vcmMastering" class="kas-cg-input">
            <option value="cinema">🎬 Cinema 48 kHz (ភាពយន្ត)</option>
            <option value="studio_clean">🔇 Zero-Noise Studio (Max Denoise)</option>
            <option value="clarity">✨ Khmer+EN Clarity + Denoise</option>
            <option value="broadcast">📻 Broadcast + Denoise</option>
            <option value="trim">Clean Silence Trim</option>
          </select>
        </label>
        <label class="kas-exp-field"><span>⚡ Steps Quality</span>
          <select id="vcmSpeed" class="kas-cg-input">
            <option value="fast">⚡ Fast Online (6 steps · លឿនបំផុត)</option>
            <option value="balanced">Balanced (8 steps · ច្បាស់ល្អ)</option>
            <option value="studio">Crisp Studio (20 / 10 HF steps)</option>
          </select>
        </label>
      </div>
      <div class="kas-cfx-inputs">
        <label class="kas-exp-field"><span>🔒 ការ Lock សម្លេងតួ (Character Emotion Mode)</span>
          <select id="vcmEmoMode" class="kas-cg-input">
            <option value="strict">🔒 Strict Lock (ណែនាំ — សម្លេងតួមិនដូរ 100%)</option>
            <option value="gentle">🎭 Gentle Tone (អារម្មណ៍ស្រាល + Lock)</option>
            <option value="expressive">🔥 Expressive (អារម្មណ៍ខ្លាំង — អាចប្រែសម្លេងតិចតួច)</option>
          </select>
        </label>
      </div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12px;margin:4px 0 8px;align-items:center;">
        <label style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" id="vcmUseTag" checked> 🏷 AI Emotion Tag (VoxCPM2)</label>
        <label style="display:inline-flex;align-items:center;gap:5px;"><input type="checkbox" id="vcmCleanNoise" checked> 🔇 Auto-Denoise Reference Audio</label>
        <label style="display:inline-flex;align-items:center;gap:5px;" title="បិទ = ក្មេង/ចាស់/ប្រុស/ស្រី/អ្នកនិទាន ចាប់សម្លេងដាច់ដោយឡែក Lock កុំឱ្យដូរ!"><input type="checkbox" id="vcmSingleVoiceAll"> 🎙 ប្រើសម្លេងអ្នកនិទានរួមគ្រប់តួ</label>
        <button type="button" id="vcmResetAnchorsBtn" class="kas-cg-btn-sm" title="លុបសោ Voice Lock ដើម្បីចាប់សម្លេងថ្មី">🔄 Reset Voice Lock</button>
      </div>
      <div class="kas-cfx-inputs" id="vcmRolesGrid"></div>

      <h4 class="kas-cfx-h">🎙️ Clone សម្លេងថ្មី (Private Local voices/ · Auto-Denoised)</h4>
      <div class="kas-cfx-inputs">
        <label class="kas-exp-field"><span>ឈ្មោះសម្លេង</span><input type="text" id="vcmNewName" class="kas-cg-input" placeholder="ឧ. MyVoice"></label>
        <label class="kas-exp-field"><span>Audio 4–9s (WAV/MP3/OGG/M4A)</span><input type="file" id="vcmNewFile" accept="audio/*" class="kas-cg-input"></label>
      </div>
      <input type="text" id="vcmNewRefText" class="kas-cg-input" placeholder="អត្ថបទខ្មែរត្រូវ 100% តាមសម្លេង (ទុកទទេបានបើប្រើ Reference Only)" style="margin-bottom:6px;">
      <div class="kas-pk-actions"><button type="button" id="vcmSaveVoiceBtn" class="kas-cg-btn-sm">➕ Save Voice Profile</button></div>
      <div id="vcmProfilesList" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;"></div>

      <h4 class="kas-cfx-h">🎭 សាកល្បងសម្លេង &amp; 16 ម៉ូដ Tune (វាយ [ ឬ [] ដើម្បី Auto-Suggest)</h4>
      <div class="kas-cfx-inputs">
        <label class="kas-exp-field"><span>Voice Profile</span><select id="vcmVoiceSel" class="kas-cg-input"></select></label>
        <label class="kas-exp-field"><span>Default Tune</span><select id="vcmTuneSel" class="kas-cg-input"></select></label>
      </div>
      <div style="position:relative;">
        <textarea id="vcmTestText" rows="3" class="kas-cg-input" placeholder="វាយ [ ឬ [] ដើម្បីជ្រើសអារម្មណ៍ស្វ័យប្រវត្តិ (ឧ. [news] សួស្តី។ [question] តើអ្នកសុខសប្បាយទេ? [angry] ឈប់ភ្លាម!)"></textarea>
        <div id="vcmSuggest" style="display:none;position:absolute;left:0;right:0;top:100%;max-height:190px;overflow-y:auto;background:#0f1623;border:1px solid #f59e0b;border-radius:9px;padding:4px;z-index:80;"></div>
      </div>
      <div class="kas-pk-actions" style="margin-top:6px;">
        <button type="button" id="vcmPlayBtn" class="kas-primary-btn">▶ បង្កើត &amp; ចាក់សាក</button>
        <button type="button" id="vcmStopBtn" class="kas-cg-btn-sm" disabled>⏹ ឈប់</button>
        <button type="button" id="vcmDlBtn" class="kas-cg-btn-sm" disabled>⬇ ទាញយក WAV</button>
        <button type="button" id="vcmNormPrevBtn" class="kas-cg-btn-sm">🔍 មើលអត្ថបទមុនអាន</button>
      </div>
      <p id="vcmNormPrevOut" class="hint" style="margin:4px 0 0;font-size:12px;color:#fde68a;"></p>
      <p id="vcmMsg" class="kas-slm-msg"></p>
    </div>
  `;
  document.body.append(modal);

  const rg = $('vcmRolesGrid');
  for (const [role, label] of STORY_ROLES) {
    const sel = el('select', { id: `vcmRole_${role}`, className: 'kas-cg-input' });
    sel.onchange = () => {
      setStoryVoicePrefs({ roleRefs: { [role]: sel.value } });
      showMsg('ok', `✅ រក្សាទុកសម្លេង ${label}`);
    };
    rg.append(el('label', { className: 'kas-exp-field' }, el('span', { textContent: label }), sel));
  }

  $('vcmCloseBtn').onclick = () => { service.stop(); closeSuggest(); modal.close(); };
  $('vcmAddEpBtn').onclick = () => {
    poolDraft.push({ id: `ep_${Date.now().toString(36)}`, name: `Backup ${poolDraft.length + 1}`, modelId: 'sumnim/VoxCPM2-Khmer', serverUrl: '', apiToken: '', enabled: true, priority: poolDraft.length + 1 });
    renderPoolRows();
  };
  $('vcmTestAllBtn').onclick = async () => {
    showMsg('', '⏳ កំពុងតេស្ត API Links ទាំងអស់...');
    const res = await service.testAllEndpoints();
    renderPoolRows(res.results || []);
    updateBadge();
    showMsg('ok', '✅ តេស្តរួចរាល់');
  };
  $('vcmSavePoolBtn').onclick = async () => {
    try {
      const payload = {
        autoFailover: $('vcmAutoFailover').checked,
        endpoints: poolDraft.map((ep, i) => ({ ...ep, priority: i + 1 })),
      };
      await service.saveConfig(payload);
      poolDraft = (service.config?.endpoints || []).map(e => ({ ...e, apiToken: '' }));
      renderPoolRows();
      updateBadge();
      showMsg('ok', '✅ បានរក្សាទុក Cloud GPU Pool (API Token អ៊ិនគ្រីបសុវត្ថិភាព)!');
    } catch (e) {
      showMsg('err', `⚠ ${e.message}`);
    }
  };
  $('vcmHealthBtn').onclick = async () => {
    const box = $('vcmHealthBox');
    box.hidden = false;
    box.textContent = '⏳ កំពុងពិនិត្យ...';
    const r = await fetch('/api/voxcpm/health', { cache: 'no-store' });
    const h = await r.json();
    box.textContent = `Node.js: ${h.node}\nFFmpeg: ${h.ffmpeg?.ok ? '✅' : '❌'} ${h.ffmpeg?.detail}\nCloud Pool: ${h.tts?.detail || 'Offline'}`;
  };
  $('vcmCloneMode').onchange = e => setStoryVoicePrefs({ cloneMode: e.target.value });
  $('vcmMastering').onchange = e => setStoryVoicePrefs({ mastering: e.target.value });
  $('vcmEmoMode').onchange = e => {
    setStoryVoicePrefs({ emotionStyleMode: e.target.value });
    showMsg('ok', e.target.value === 'strict' ? '🔒 Strict Lock៖ សម្លេងតួរក្សាដដែលដូចអ្នកនិទាន' : `🎭 បានប្តូរទៅ ${e.target.value}`);
  };
  $('vcmSpeed').onchange = e => setStoryVoicePrefs({ speedMode: e.target.value });
  $('vcmUseTag').onchange = e => setStoryVoicePrefs({ useStyleTag: e.target.checked });
  $('vcmCleanNoise').onchange = e => setStoryVoicePrefs({ cleanRefNoise: e.target.checked });
  $('vcmSingleVoiceAll').onchange = e => {
    setStoryVoicePrefs({ singleVoiceAllRoles: e.target.checked });
    showMsg('ok', e.target.checked ? '🎙 បានបើក Single-Voice Mode (អ្នកនិទានរួម)' : '🔒 ក្មេង/ចាស់/ប្រុស/ស្រី/អ្នកនិទាន Auto-Lock ដាច់ដោយឡែក');
  };
  $('vcmResetAnchorsBtn').onclick = async () => {
    try {
      const r = await fetch('/api/voxcpm/anchors/reset', { method: 'POST' });
      const j = await r.json().catch(() => ({}));
      window.studio?.audioCacheClear?.();
      showMsg('ok', `🔄 បាន Reset Voice Lock (${j.removed || 0} anchors) — ចុចចាក់/Generate ដើម្បីចាប់សម្លេងថ្មី`);
    } catch (e) {
      showMsg('err', `⚠ ${e.message}`);
    }
  };
  $('vcmTuneSel').onchange = e => setStoryVoicePrefs({ humanStyle: e.target.value });

  $('vcmSaveVoiceBtn').onclick = async () => {
    const file = $('vcmNewFile')?.files?.[0];
    const name = $('vcmNewName')?.value?.trim();
    if (!file || !name) return showMsg('err', '⚠ សូមបំពេញឈ្មោះ និងរើសឯកសារសម្លេង 4–9s!');
    try {
      showMsg('', '⏳ កំពុងសម្អាត Noise និងរក្សាទុក Voice Profile...');
      await service.uploadVoiceProfile({ name, refText: $('vcmNewRefText').value.trim(), file, denoise: true });
      $('vcmNewName').value = '';
      $('vcmNewRefText').value = '';
      $('vcmNewFile').value = '';
      populateSelects();
      showMsg('ok', `✅ បានរក្សាទុកសម្លេង "${name}" (Zero-Noise)!`);
    } catch (e) {
      showMsg('err', `⚠ ${e.message}`);
    }
  };

  $('vcmPlayBtn').onclick = () => {
    showMsg('', '⏳ កំពុងបង្កើតសម្លេងពី VoxCPM2-Khmer Cloud GPU...');
    return service.speak({
      text: $('vcmTestText').value,
      voiceId: $('vcmVoiceSel').value || '__design__',
      cloneMode: $('vcmCloneMode').value || 'reference',
      tune: $('vcmTuneSel').value || 'normal',
      mastering: $('vcmMastering').value || 'studio_clean',
      useStyleTag: $('vcmUseTag').checked,
      cleanRefNoise: $('vcmCleanNoise').checked,
    });
  };
  $('vcmStopBtn').onclick = () => service.stop();
  $('vcmDlBtn').onclick = () => service.downloadLast();
  $('vcmNormPrevBtn').onclick = async () => {
    const r = await fetch('/api/voxcpm/normalize-preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: $('vcmTestText').value }) });
    if (r.ok) {
      const j = await r.json();
      $('vcmNormPrevOut').textContent = `អានជា៖ ${j.normalized}${j.tuneTags ? ` (🎭 ${j.tuneTags} tag)` : ''}`;
    }
  };

  const ta = $('vcmTestText');
  ta.addEventListener('input', updateSuggest);
  ta.addEventListener('click', updateSuggest);
  ta.addEventListener('blur', () => setTimeout(closeSuggest, 120));
  ta.addEventListener('keydown', e => {
    if (!suggestItems.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); suggestIdx = (suggestIdx + 1) % suggestItems.length; renderSuggest(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); suggestIdx = (suggestIdx - 1 + suggestItems.length) % suggestItems.length; renderSuggest(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); applySuggest(suggestItems[suggestIdx]); }
    else if (e.key === 'Escape') { e.preventDefault(); closeSuggest(); }
  });

  service.subscribe(({ event, message, endpoint }) => {
    if (event === 'state') {
      const busy = service.state === 'loading';
      $('vcmPlayBtn').disabled = busy;
      $('vcmPlayBtn').textContent = busy ? '⏳ កំពុងបង្កើត...' : '▶ បង្កើត & ចាក់សាក';
      $('vcmStopBtn').disabled = service.state === 'idle';
      $('vcmDlBtn').disabled = !service.lastBlob;
    }
    if (event === 'status') updateBadge();
    if (event === 'done') showMsg('ok', `✅ រួចរាល់${endpoint ? ` · ${endpoint}` : ''}`);
    if (event === 'error' && message) showMsg('err', `⚠ ${message}`);
  });

  const provSel = $('kasModalTtsProvider');
  if (provSel) {
    provSel.value = getActiveTtsProvider();
    provSel.onchange = () => {
      setActiveTtsProvider(provSel.value);
      syncProviderUi();
    };
  }
  const edgeTestBtn = $('kasEdgeTestBtn');
  if (edgeTestBtn) {
    edgeTestBtn.onclick = async () => {
      const msg = $('kasEdgeTestMsg');
      edgeTestBtn.disabled = true;
      msg.style.color = '#fde68a';
      msg.textContent = '⏳ កំពុងបង្កើតសម្លេង Edge TTS...';
      try {
        const r = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'edge',
            text: 'សួស្តី! នេះជាការសាកល្បងសម្លេង Microsoft Edge TTS ជាម៉ាស៊ីនលំនាំដើម។',
            voice: $('kasEdgeTestVoice')?.value || 'Aoede',
            isNarrator: true,
          }),
        });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`);
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play();
        const eng = r.headers.get('X-TTS-Engine') || 'edge-tts';
        msg.style.color = '#86efac';
        msg.textContent = `✅ រួចរាល់ (${eng})`;
      } catch (e) {
        msg.style.color = '#fca5a5';
        msg.textContent = `⚠ ${e.message}`;
      } finally {
        edgeTestBtn.disabled = false;
      }
    };
  }
  onTtsProviderChange(syncProviderUi);
  syncProviderUi();
  onStoryVoicePrefsChange(() => populateSelects());
  return modal;
}

export async function openTtsStudio() {
  ensureModal();
  if (!$('vcmTestText').value.trim()) {
    $('vcmTestText').value = '[news] សួស្តី! នេះជាការសាកល្បងសម្លេង VoxCPM2-Khmer ផ្ទាល់។\n[question] តើអ្នកសុខសប្បាយទេ?\n[laugh] ហាហា សប្បាយចិត្តណាស់!';
  }
  if (!modal.open) modal.showModal();
  syncProviderUi();
  await service.checkStatus();
  poolDraft = (service.config?.endpoints || []).map(e => ({ ...e, apiToken: '' }));
  renderPoolRows();
  populateSelects();
  updateBadge();
}

export function initTtsStudio(studioHooks) {
  const topActions = document.querySelector('.top-actions');
  if (topActions && !$('ttsStudioBtn')) {
    const cur = getActiveTtsProvider();
    const btn = el('button', {
      id: 'ttsStudioBtn', type: 'button', textContent: cur === 'voxcpm' ? '☁ VoxCPM2-Khmer' : cur === 'edge' ? '🎙 Edge TTS' : '🎭 Hybrid TTS',
      onclick: () => openTtsStudio(),
    });
    const fskBtn = $('funnySkillBtn');
    if (fskBtn) fskBtn.after(btn);
    else topActions.prepend(btn);
  }
  onTtsProviderChange(syncProviderUi);
  initGeminiTtsSidebar(studioHooks, () => openTtsStudio());
  if (typeof window !== 'undefined' && window.studio) {
    window.studio.ttsStudio = { open: openTtsStudio, get service() { return service; } };
  }
}
