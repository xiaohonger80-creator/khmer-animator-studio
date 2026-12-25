// Google Gemini AI Studio TTS Voice Studio Modal UI
import { GeminiTTSService } from './ttsService.js';
import {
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

const EMOTION_CHIPS = [
  ['😊 សប្បាយ', 'warmly smiling, joyful'],
  ['🤩 រំភើប', 'excited, energetic'],
  ['😂 សើចស្រាល', 'laughing warmly'],
  ['😭 យំ', 'crying softly, tearful'],
  ['😔 ពិបាកចិត្ត', 'sadly, heavy-hearted, soft'],
  ['😮‍💨 ដកដង្ហើមធំ', 'sighing softly, weary'],
  ['😱 ភ័យខ្លាច', 'scared, trembling'],
  ['😲 ភ្ញាក់ផ្អើល', 'surprised, amazed'],
  ['😡 ខឹង', 'angry, stern'],
  ['⚡ ប្រញាប់', 'urgent, hurried'],
  ['💛 កក់ក្តៅ', 'tenderly, affectionate'],
  ['🥺 អង្វរ', 'pleading, earnest, tender'],
  ['😌 ធូរចិត្ត', 'relieved, exhaling warmly'],
  ['🏆 មោទនភាព', 'proud, confident, smiling'],
  ['🤫 ខ្សឹប', 'whispering softly'],
  ['🧐 ចង់ដឹង', 'curious, gently questioning'],
  ['🎬 បែបកុន', 'dramatic cinematic'],
  ['✨ សម្អាត', ''],
];

const STORY_ROLES = [
  ['n', 'អ្នកនិទាន (Narrator)'],
  ['h', 'តួឯក (Hero)'],
  ['f', 'មិត្ត (Friend)'],
  ['e', 'ចាស់ទុំ (Elder)'],
];

let modal = null;
let service = null;
let selectedVoice = 'Aoede';

function showMsg(kind, msg) {
  const box = $('gemTtsMsg');
  if (!box) return;
  box.textContent = msg || '';
  box.style.color = kind === 'err' ? '#fca5a5' : kind === 'ok' ? '#86efac' : '#ffe27a';
}

function updateBadge() {
  const pill = $('gemHealthPill');
  if (!pill || !service) return;
  const st = service.status;
  if (!st) {
    pill.textContent = '⏳ កំពុងពិនិត្យ Gemini AI Studio...';
    return;
  }
  pill.textContent = st.ready
    ? `✅ ${st.detail}`
    : `⚠️ ${st.detail || 'មិនទាន់មាន Gemini API Key'}`;
  pill.style.color = st.ready ? '#86efac' : '#fde68a';
}

function populateSelects() {
  if (!service || !modal) return;
  const vs = $('gemVoiceSel');
  if (vs) {
    const cur = vs.value || selectedVoice;
    vs.replaceChildren(...service.voices.map(v => el('option', { value: v.id, textContent: v.name })));
    vs.value = service.voices.some(v => v.id === cur) ? cur : service.voices[0]?.id || 'Aoede';
    selectedVoice = vs.value;
  }

  const ms = $('gemModelSel');
  if (ms && service.models?.length) {
    const cur = service.config?.model || 'auto';
    ms.replaceChildren(...service.models.map(m => el('option', { value: m.id, textContent: m.name })));
    ms.value = service.models.some(m => m.id === cur) ? cur : 'auto';
  }

  const sp = getStoryVoicePrefs();
  for (const [role] of STORY_ROLES) {
    const rs = $(`gemRole_${role}`);
    if (!rs) continue;
    rs.replaceChildren(
      el('option', { value: '', textContent: '— Auto តាមអាយុ & ភេទតួអង្គ —' }),
      ...service.voices.map(v => el('option', { value: v.id, textContent: v.name })),
    );
    rs.value = sp.roleRefs?.[role] || '';
  }
  if ($('gemSpeedSel')) $('gemSpeedSel').value = sp.speedMode;
  if ($('gemStyleSel')) $('gemStyleSel').value = sp.humanStyle;
  if ($('gemProviderSel') && service.config?.provider) {
    $('gemProviderSel').value = service.config.provider;
  }
  if ($('gemApiKey')) {
    $('gemApiKey').placeholder = service.config?.hasApiKey
      ? `•••••••• (ភ្ជាប់ ${service.config.keyCount || 1} Key ពី ${service.config.keySource} — ដាក់ច្រើនផ្តាច់ដោយ ,)`
      : 'AIza..., AIza... (ដាក់ 1 ឬច្រើន Key ដើម្បីលឿន!)';
  }
}

function updateButtons() {
  if (!service || !modal) return;
  const busy = service.state === 'loading';
  const play = $('gemPlayBtn');
  if (play) { play.disabled = busy; play.textContent = busy ? '⏳ កំពុងបង្កើត...' : '▶ បង្កើត & ចាក់សាក'; }
  if ($('gemStopBtn')) $('gemStopBtn').disabled = service.state === 'idle';
  if ($('gemDlBtn')) $('gemDlBtn').disabled = !service.lastBlob;
}

function ensureModal() {
  if (modal) return modal;
  service ||= new GeminiTTSService();

  modal = el('dialog', { id: 'ttsStudioModal', className: 'kas-modal kas-cfx-modal' });
  modal.innerHTML = `
    <div class="kas-slm-head">
      <h3>✨ Google AI Studio — Gemini TTS (30 សម្លេងខ្មែរធម្មជាតិ & អារម្មណ៍ពិត)</h3>
      <button type="button" id="gemCloseBtn" class="plain">បិទ</button>
    </div>
    <div class="kas-cfx-body">
      <p id="gemHealthPill" style="margin:0;font-size:12px;font-weight:700"></p>

      <div class="kas-qc-card">
        <label class="kas-exp-field">
          <span>♾️ ប្រព័ន្ធសំឡេង (Voice Engine Mode)</span>
          <select id="gemProviderSel" class="kas-cg-input">
            <option value="auto">⚡ Auto (Gemini → Built-In ឥតកំណត់ស្វ័យប្រវត្តិពេលអស់ Quota!)</option>
            <option value="unlimited">♾️ Built-In ឥតកំណត់ (Sreymom / Piseth Neural · គ្មាន Quota 10/ថ្ងៃ!)</option>
            <option value="gemini">✨ Gemini AI Studio តែមួយគត់</option>
          </select>
        </label>
        <div class="kas-cfx-inputs">
          <label class="kas-exp-field">
            <span>🔑 Gemini API Key — ដាក់ច្រើន Key (ផ្តាច់ដោយ ,) ដើម្បីលឿនគុណច្រើនដង! (<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:#7dd3fc">យក Free Key</a>)</span>
            <input type="password" id="gemApiKey" class="kas-cg-input" autocomplete="off">
          </label>
          <label class="kas-exp-field">
            <span>🚀 Model Gemini TTS</span>
            <select id="gemModelSel" class="kas-cg-input"></select>
          </label>
        </div>
        <div class="kas-pk-actions">
          <button type="button" id="gemSaveCfgBtn" class="kas-primary-btn">💾 រក្សាទុកការកំណត់</button>
          <button type="button" id="gemRefreshBtn" class="kas-cg-btn-sm">🔄 ពិនិត្យស្ថានភាព</button>
        </div>
        <small style="color:rgba(232,226,239,.72);font-size:10.5px">ប្រព័ន្ធប្រើ Gemini 3.8 Flash-Lite TTS Mega-Batch (16 ប្រយោគ/call ≈ 0.7s/ប្រយោគ!) និងបង្វិល Fallback ស្វ័យប្រវត្តិទៅ Flash/3.1/2.5 ពេលជាប់ Quota (429)។</small>
      </div>

      <h4 class="kas-cfx-h">🎬 កំណត់សម្លេងសម្រាប់សាច់រឿង (Story Studio)</h4>
      <div class="kas-cfx-inputs">
        <label class="kas-exp-field"><span>⚡ ល្បឿន & Batch Mode</span>
          <select id="gemSpeedSel" class="kas-cg-input">
            <option value="fast">⚡ លឿនបំផុត (Flash-Lite · Batch 20 · 4× parallel)</option>
            <option value="balanced">✨ តុល្យភាព (Flash · Batch 10 · 3× parallel)</option>
            <option value="studio">🎧 អារម្មណ៍ខ្ពស់ (Flash · ១ប្រយោគម្តង)</option>
          </select>
        </label>
        <label class="kas-exp-field"><span>🎭 រចនាបថនិទាន</span>
          <select id="gemStyleSel" class="kas-cg-input">
            <option value="natural">✨ ធម្មជាតិដូចមនុស្សពិត</option>
            <option value="cinematic">🎬 និទានបែបកុន</option>
            <option value="warm">💛 កក់ក្តៅជិតស្និទ្ធ</option>
          </select>
        </label>
      </div>
      <div class="kas-cfx-inputs" id="gemRolesGrid"></div>

      <h4 class="kas-cfx-h">🎙️ សាកល្បងសម្លេង & អារម្មណ៍ផ្ទាល់</h4>
      <div class="kas-cfx-inputs">
        <label class="kas-exp-field"><span>ជ្រើសសម្លេង (30 សម្លេង Gemini)</span><select id="gemVoiceSel" class="kas-cg-input"></select></label>
        <label class="kas-exp-field"><span>Emotion Tag (អារម្មណ៍)</span><input type="text" id="gemEmoInput" class="kas-cg-input" placeholder="ឧ. excited, crying softly"></label>
      </div>
      <div id="gemEmoChips" class="kas-cfx-presets"></div>
      <textarea id="gemTestText" rows="3" class="kas-cg-input" placeholder="វាយអត្ថបទខ្មែរសម្រាប់សាកស្តាប់..."></textarea>
      <div class="kas-pk-actions">
        <button type="button" id="gemPlayBtn" class="kas-primary-btn">▶ បង្កើត & ចាក់សាក</button>
        <button type="button" id="gemStopBtn" class="kas-cg-btn-sm" disabled>⏹ ឈប់</button>
        <button type="button" id="gemDlBtn" class="kas-cg-btn-sm" disabled>⬇ ទាញយក WAV</button>
      </div>
      <p id="gemTtsMsg" class="kas-slm-msg"></p>

      <h4 class="kas-cfx-h">📚 បង្រៀន AI អានពាក្យខ្មែរ / បច្ចេកទេស (Custom Dictionary)</h4>
      <p class="hint" style="margin:0 0 6px;font-size:12px;">បន្ថែមពាក្យដែល AI អានខុស ដើម្បីឲ្យអានបានត្រឹមត្រូវ ១០០% ដោយ<strong>សម្លេងតួអង្គតែមួយ</strong> (ប្រព័ន្ធស្គាល់ <code>ៗ</code>, លេខ, $, ៛, %, កាលបរិច្ឆេទ, ម៉ោង, <code>។ល។</code> និងបម្លែងពាក្យបច្ចេកទេសដូច <code>AI → អេអាយ</code>, <code>QR Code → ឃ្យូអរកូដ</code> ស្វ័យប្រវត្តិ)។</p>
      <div class="kas-cfx-inputs">
        <label class="kas-exp-field"><span>ពាក្យដើម</span><input type="text" id="gemDictWord" class="kas-cg-input" placeholder="ឧ. Twenty4 ឬ ជីកំប៉ុស"></label>
        <label class="kas-exp-field"><span>អានជា</span><input type="text" id="gemDictSpeak" class="kas-cg-input" placeholder="ឧ. Twenty Four ឬ ជី កំប៉ុស"></label>
      </div>
      <div class="kas-pk-actions">
        <button type="button" id="gemDictAddBtn" class="kas-cg-btn-sm">+ បង្រៀនពាក្យនេះ</button>
        <button type="button" id="gemNormPrevBtn" class="kas-cg-btn-sm">🔍 មើលអត្ថបទមុនអាន</button>
      </div>
      <div id="gemDictList" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;"></div>
      <p id="gemNormPrevOut" class="hint" style="margin-top:6px;font-size:12px;color:#fde68a;"></p>
    </div>
  `;
  document.body.append(modal);

  // Per-role voice pickers
  const rg = $('gemRolesGrid');
  for (const [role, label] of STORY_ROLES) {
    const sel = el('select', { id: `gemRole_${role}`, className: 'kas-cg-input' });
    sel.onchange = () => {
      setStoryVoicePrefs({ roleRefs: { [role]: sel.value } });
      showMsg('ok', `✅ បានរក្សាទុកសម្លេងសម្រាប់ ${label}`);
    };
    rg.append(el('label', { className: 'kas-exp-field' }, el('span', { textContent: label }), sel));
  }

  // Emotion chips
  const chips = $('gemEmoChips');
  for (const [lbl, tag] of EMOTION_CHIPS) {
    chips.append(el('button', {
      type: 'button',
      className: 'kas-cg-btn-sm',
      textContent: lbl,
      onclick: () => { $('gemEmoInput').value = tag; },
    }));
  }

  $('gemCloseBtn').onclick = () => { service.stop(); modal.close(); };
  $('gemVoiceSel').onchange = e => { selectedVoice = e.target.value; };
  $('gemSpeedSel').onchange = e => { setStoryVoicePrefs({ speedMode: e.target.value }); showMsg('ok', '✅ បានប្តូរល្បឿនបង្កើតសម្លេង'); };
  $('gemStyleSel').onchange = e => { setStoryVoicePrefs({ humanStyle: e.target.value }); showMsg('ok', '✅ បានប្តូររចនាបថនិទាន'); };

  $('gemSaveCfgBtn').onclick = async () => {
    try {
      const patch = {
        provider: $('gemProviderSel')?.value || 'auto',
        model: $('gemModelSel').value || 'auto',
      };
      const k = $('gemApiKey').value.trim();
      if (k) patch.apiKey = k;
      await service.saveConfig(patch);
      $('gemApiKey').value = '';
      populateSelects();
      updateBadge();
      showMsg('ok', '✅ បានរក្សាទុក Gemini AI Studio TTS!');
    } catch (e) {
      showMsg('err', `⚠ ${e.message}`);
    }
  };
  $('gemRefreshBtn').onclick = async () => {
    showMsg('', '⏳ កំពុងពិនិត្យ...');
    await service.checkStatus();
    populateSelects();
    updateBadge();
    showMsg('ok', '✅ ពិនិត្យរួចរាល់');
  };
  $('gemPlayBtn').onclick = () => service.speak({
    text: $('gemTestText').value,
    voice: $('gemVoiceSel').value || 'Aoede',
    stylePrompt: $('gemEmoInput').value.trim(),
    model: $('gemModelSel').value || 'auto',
  });
  $('gemStopBtn').onclick = () => service.stop();
  $('gemDlBtn').onclick = () => service.downloadLast();

  // Custom Pronunciation Dictionary (Teach AI voice any word once!)
  const loadDict = async () => {
    try {
      const r = await fetch('/api/gemini-tts/dict');
      if (!r.ok) return;
      const { entries = {} } = await r.json();
      const box = $('gemDictList');
      if (!box) return;
      box.replaceChildren(...Object.entries(entries).map(([w, sp]) => {
        const chip = el('span', { className: 'kas-cg-btn-sm', style: 'display:inline-flex;align-items:center;gap:6px;' },
          el('span', { textContent: `${w} → ${sp}` }),
          el('button', {
            type: 'button',
            textContent: '×',
            title: 'លុប',
            style: 'border:0;background:transparent;color:#fb7185;cursor:pointer;font-weight:700;padding:0 2px;',
            onclick: async () => {
              await fetch('/api/gemini-tts/dict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deleteWord: w }) });
              loadDict();
            },
          }),
        );
        return chip;
      }));
    } catch { /* ignore offline */ }
  };
  $('gemDictAddBtn').onclick = async () => {
    const word = $('gemDictWord').value.trim();
    const speakAs = $('gemDictSpeak').value.trim();
    if (!word || !speakAs) return showMsg('err', '⚠ សូមបំពេញទាំង «ពាក្យដើម» និង «អានជា»');
    const r = await fetch('/api/gemini-tts/dict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ word, speakAs }) });
    if (r.ok) {
      $('gemDictWord').value = '';
      $('gemDictSpeak').value = '';
      showMsg('ok', `✅ បានបង្រៀន AI៖ «${word}» → «${speakAs}»`);
      loadDict();
    }
  };
  $('gemNormPrevBtn').onclick = async () => {
    const r = await fetch('/api/gemini-tts/normalize-preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: $('gemTestText').value }) });
    if (r.ok) {
      const { normalized } = await r.json();
      $('gemNormPrevOut').textContent = `អានជា៖ ${normalized}`;
    }
  };
  loadDict();

  service.subscribe(({ event, message }) => {
    if (event === 'state') updateButtons();
    if (event === 'status') updateBadge();
    if (event === 'error' && message) showMsg('err', `⚠ ${message}`);
  });

  onStoryVoicePrefsChange(next => {
    if ($('gemSpeedSel')) $('gemSpeedSel').value = next.speedMode;
    if ($('gemStyleSel')) $('gemStyleSel').value = next.humanStyle;
  });

  return modal;
}

export async function openTtsStudio() {
  ensureModal();
  if (!$('gemTestText').value.trim()) {
    $('gemTestText').value = 'សួស្តី! ថ្ងៃនេះខ្ញុំនឹងនិទានរឿងដ៏ពិរោះមួយ ជាមួយសម្លេងខ្មែរធម្មជាតិ និងអារម្មណ៍ពិតពី Google AI Studio Gemini។';
  }
  populateSelects();
  updateButtons();
  updateBadge();
  if (!modal.open) modal.showModal();
  await service.checkStatus();
  populateSelects();
  updateBadge();
}

export function initTtsStudio(studioHooks) {
  const topActions = document.querySelector('.top-actions');
  if (topActions && !$('ttsStudioBtn')) {
    const btn = el('button', {
      id: 'ttsStudioBtn', type: 'button', textContent: '🎙️ សម្លេង AI (ឥតកំណត់)',
      onclick: () => openTtsStudio(),
    });
    const fskBtn = $('funnySkillBtn');
    if (fskBtn) fskBtn.after(btn);
    else topActions.prepend(btn);
  }
  initGeminiTtsSidebar(studioHooks, () => openTtsStudio());
  if (typeof window !== 'undefined' && window.studio) {
    window.studio.ttsStudio = { open: openTtsStudio, get service() { return service; } };
  }
}
