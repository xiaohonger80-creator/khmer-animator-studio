// UI & Studio Integration for `2d-funny-khmer-cartoon` Skill + 12 Expressive Emotions & Comedy SFX.
// Loaded from our additive `ai-draw-ui.js` — ZERO modifications to any original studio file!
import { importAi } from './story.js';
import { drawActor, poseAt } from './rig.js';
import {
  EMOTION_LIST,
  EMOTION_MAP,
  funnySettings,
  saveFunnySettings,
  detectBeatEmotion,
  playEmotionPreview,
  installAudioEmotionHooks,
} from './funny-emotion-audio.js';
import {
  drawEmotionVisual,
  applyChibiStyle,
  installVisualEmotionHooks,
} from './funny-cartoon-fx.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

let hooks = null;
let modal = null;
let skillMeta = null;
let tab = 'emotions';
let previewEmo = 'laugh';
let selectedIdeaId = 'wifi';
let rafId = 0;

const EMO_TO_RIG_ACT = {
  happy: ['cheer', 'happy'],
  excited: ['jump', 'happy'],
  laugh: ['laugh', 'happy'],
  cry: ['cry', 'sad'],
  scared: ['scared', 'scared'],
  surprised: ['shock', 'surprised'],
  angry: ['angry', 'angry'],
  love: ['wave', 'happy'],
  confused: ['think', 'neutral'],
  smug: ['point', 'happy'],
  dizzy: ['sit', 'sad'],
  comedy: ['talk', 'surprised'],
};

function startEmoPreview() {
  cancelAnimationFrame(rafId);
  const t0 = performance.now();
  const frame = now => {
    if (!modal?.open || tab !== 'emotions') return;
    const cv = $('fskCanvas');
    if (cv) {
      const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, t = (now - t0) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#2e2144'); bg.addColorStop(0.76, '#1f172e'); bg.addColorStop(0.76, '#392e46'); bg.addColorStop(1, '#251d30');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      const [act, rigEmo] = EMO_TO_RIG_ACT[previewEmo] || ['talk', 'happy'];
      const sc = H * 0.0033;
      const mouth = ['laugh', 'cry', 'angry', 'excited', 'comedy'].includes(previewEmo) ? Math.abs(Math.sin(t * 10)) * 0.7 : 0.1;
      const actorX = W * 0.5, actorY = H * 0.84;
      ctx.save();
      ctx.translate(actorX, actorY);
      drawActor(ctx, { pose: poseAt(act, t), look: 'grandma', dir: 1, scale: sc, emo: rigEmo, mouth, t, seed: 2 });
      ctx.restore();
      const headY = actorY - 146 * sc;
      const headR = 34 * sc * (funnySettings.chibiStyle ? 1.25 : 1);
      drawEmotionVisual(ctx, previewEmo, actorX, headY, headR, t, 1);
    }
    rafId = requestAnimationFrame(frame);
  };
  rafId = requestAnimationFrame(frame);
}

function loadRawComedyIntoStudio(raw, vertical916 = false) {
  const built = importAi(raw);
  // Preserve skill emotion & SFX cues on every beat (importAi strips unknown keys)
  raw.scenes?.forEach((rs, si) => {
    const bs = built.scenes[si];
    if (!bs) return;
    rs.beats?.forEach((rb, bi) => {
      const bb = bs.beats[bi];
      if (!bb) return;
      if (rb._emoFx) bb._emoFx = rb._emoFx;
      if (rb._sfxCue) bb._sfxCue = rb._sfxCue;
    });
  });
  if (vertical916) {
    const btn916 = [...document.querySelectorAll('#ratio button')].find(b => b.textContent.includes('9:16'));
    if (btn916) btn916.click();
  }
  hooks.useStory(built, 0);
  if (modal?.open) modal.close();
  hooks.notice?.(`🎭 បានផ្ទុករឿងកំប្លែង «${built.title.km}» រួចរាល់! ចុច Play (▶) ដើម្បីបង្កើតសម្លេង និងចាក់មើល។`);
}

function ensureModal() {
  if (modal) return modal;
  modal = el('dialog', { id: 'funnySkillBox' });
  modal.innerHTML = `
    <form method="dialog">
      <div class="fsk-head">
        <h2>🎭 តុក្កតាខ្មែរកំប្លែង (Skill) · សម្លេង និងរូបារម្មណ៍</h2>
        <button type="button" id="fskClose" class="plain">បិទ</button>
      </div>
      <div class="seg" id="fskTabs" role="radiogroup"></div>

      <!-- TAB 1: EMOTIONS & SFX SOUNDBOARD -->
      <div id="fskTabEmo" class="fsk-grid">
        <div class="col">
          <div class="fsk-preview-box"><canvas id="fskCanvas" width="460" height="345"></canvas></div>
          <div class="fsk-toggles">
            <label class="fsk-chk"><input type="checkbox" id="fskVisOn"> បើករូបារម្មណ៍លើតួអង្គ (សប្បាយ រំភើប យំ សើច ភ័យខ្លាច...)</label>
            <label class="fsk-chk"><input type="checkbox" id="fskSfxOn"> បើកសម្លេងអារម្មណ៍ & SFX កំប្លែង (ដាក់ចូលវីដេអូ MP4 ផង)</label>
            <label class="fsk-chk"><input type="checkbox" id="fskTtsOn"> បញ្ចេញសំឡេងនិយាយតាមអារម្មណ៍ (សប្បាយ/យំ/ភ័យ/ខឹង)</label>
            <label class="fsk-chk"><input type="checkbox" id="fskChibiOn"> ម៉ូដ 2D Chibi ក្បាលធំ (តាមរចនាបថ Skill)</label>
            <div class="fsk-slider">
              <span>កម្រិតសម្លេងអារម្មណ៍</span>
              <input type="range" id="fskSfxLvl" min="0" max="1.4" step="0.1">
              <span id="fskSfxVal">90%</span>
            </div>
          </div>
        </div>
        <div class="col">
          <p class="hint">ចុចលើអារម្មណ៍ណាមួយដើម្បី <strong>ស្តាប់សម្លេង</strong> និង <strong>មើលរូបារម្មណ៍ផ្ទាល់</strong> (ប្រព័ន្ធប្រើស្វ័យប្រវត្តិតាមសាច់រឿង ឬអ្នកអាចជ្រើសដាច់ដោយឡែកលើប្រយោគនីមួយៗក្នុងសាច់រឿង!)៖</p>
          <div id="fskEmoGrid" class="fsk-emo-grid"></div>
          <strong style="font-size:13px;margin-top:4px">🔊 Sound Effects កំប្លែងបន្ថែម (ពី Skill sound-design)៖</strong>
          <div id="fskSfxRow" class="fsk-sfx-row"></div>
        </div>
      </div>

      <!-- TAB 2: 2D FUNNY KHMER CARTOON SKILL STORY GENERATOR -->
      <div id="fskTabSkill" class="col" hidden>
        <p class="hint">រឿងកំប្លែងខ្លី ~៦០ វិនាទី តាមរូបមន្ត Skill៖ <strong>Absurd Hook → Goal → Misunderstanding → Escalation → Payoff → Twist Punchline</strong></p>
        <div class="fsk-examples">
          <div class="fsk-ex-card">
            <strong>👵 យាយចង់លក់បន្លែតាមឡាយ</strong>
            <span class="hint">រឿងគំរូផ្លូវការក្នុង Skill · យាយ និងចៅ · កំប្លែងលក់អនឡាញ</span>
            <button type="button" id="fskExGrandma" class="gold">▶ ផ្ទុករឿងនេះលេងភ្លាម</button>
          </div>
          <div class="fsk-ex-card">
            <strong>🐓 មាន់រងាវត្រង់ម៉ោង</strong>
            <span class="hint">រឿងគំរូផ្លូវការក្នុង Skill · ពូសុខ និងមីងណា · កំប្លែងភូមិ</span>
            <button type="button" id="fskExRooster" class="gold">▶ ផ្ទុករឿងនេះលេងភ្លាម</button>
          </div>
        </div>
        <strong style="font-size:14px">ជ្រើសគំនិតរឿងកំប្លែងទាំង ១០ ឬវាយគំនិតផ្ទាល់ខ្លួន៖</strong>
        <div id="fskIdeas" class="fsk-ideas"></div>
        <label class="col"><span>ឬសរសេរគំនិតរឿងកំប្លែងផ្ទាល់ខ្លួន (ទុកទទេដើម្បីប្រើចំណងជើងដែលជ្រើសខាងលើ)</span><input type="text" id="fskCustomIdea" maxlength="200" placeholder="ឧ. ពូសំអាងទិញរ៉ូបូតបោសផ្ទះ តែវាដេញឆ្កែពេញភូមិ..."></label>
        <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">
          <label class="fsk-chk" style="display:flex;gap:7px;align-items:center;font-size:14px;margin:0"><input type="checkbox" id="fskVert916" checked> ប្តូរទៅទំហំ 9:16 (TikTok / Reels)</label>
          <label class="fsk-chk" style="display:flex;gap:7px;align-items:center;font-size:14px;margin:0"><input type="checkbox" id="fskUseAi"> ប្រើ AI សរសេរថ្មី (បើមាន Claude / Gemini / Ollama)</label>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" id="fskGenerate" class="primary" style="flex:2">🎬 បង្កើតរឿងកំប្លែងឥឡូវ</button>
          <button type="button" id="fskImportBtn" style="flex:1">📁 នាំចូល Skill project.json</button>
        </div>
        <p id="fskMsg" class="fsk-msg" role="status"></p>
      </div>

      <!-- TAB 3: SKILL INFO -->
      <div id="fskTabInfo" class="col" hidden>
        <p class="hint" id="fskPathInfo"></p>
        <div id="fskDoc" class="fsk-doc"></div>
      </div>

      <input type="file" id="fskJsonFile" accept=".json,application/json" hidden>
    </form>
  `;
  document.body.append(modal);

  $('fskClose').onclick = () => modal.close();
  modal.onclose = () => cancelAnimationFrame(rafId);

  // Sync settings checkboxes
  const syncChecks = () => {
    $('fskVisOn').checked = Boolean(funnySettings.visualEmotions);
    $('fskSfxOn').checked = Boolean(funnySettings.emotionSfx);
    $('fskTtsOn').checked = Boolean(funnySettings.emotionVoice);
    $('fskChibiOn').checked = Boolean(funnySettings.chibiStyle);
    $('fskSfxLvl').value = funnySettings.sfxLevel ?? 0.9;
    $('fskSfxVal').textContent = Math.round((funnySettings.sfxLevel ?? 0.9) * 100) + '%';
  };
  syncChecks();

  $('fskVisOn').onchange = e => { funnySettings.visualEmotions = e.target.checked; saveFunnySettings(); hooks?.paint?.(); };
  $('fskSfxOn').onchange = e => { funnySettings.emotionSfx = e.target.checked; saveFunnySettings(); if (hooks?.getStory?.()) hooks.edited?.(true); };
  $('fskTtsOn').onchange = e => { funnySettings.emotionVoice = e.target.checked; saveFunnySettings(); if (hooks?.getStory?.()) hooks.edited?.(true); };
  $('fskChibiOn').onchange = e => {
    funnySettings.chibiStyle = e.target.checked;
    saveFunnySettings();
    applyChibiStyle(funnySettings.chibiStyle);
    hooks?.stage?.reset?.();
    hooks?.paint?.();
    hooks?.drawStrip?.();
  };
  $('fskSfxLvl').oninput = e => {
    funnySettings.sfxLevel = +e.target.value;
    $('fskSfxVal').textContent = Math.round(funnySettings.sfxLevel * 100) + '%';
    saveFunnySettings();
  };
  $('fskSfxLvl').onchange = () => { if (hooks?.getStory?.()) hooks.edited?.(true); };

  // Emotion Soundboard
  const renderEmoGrid = () => {
    $('fskEmoGrid').replaceChildren(...EMOTION_LIST.map(em => {
      const b = el('button', {
        type: 'button', className: 'fsk-emo-btn',
        onclick: () => {
          previewEmo = em.key;
          renderEmoGrid();
          playEmotionPreview(em.key).catch(() => {});
        },
      }, el('i', { textContent: em.icon }), el('span', { textContent: em.km }));
      b.setAttribute('aria-pressed', String(previewEmo === em.key));
      return b;
    }));
  };
  renderEmoGrid();

  const BONUS_SFX = [
    ['cash', '💰 កាក់លុយ (Ka-ching)'], ['rooster', '🐓 មាន់រងាវ'], ['scratch', '💿 ឈប់ភ្លាម (Scratch)'],
    ['thud', '💥 ធ្លាក់គ្រឹប (Thud)'], ['boing', '🌀 លោត Boing'], ['crickets', '🦗 ស្ងាត់ច្រៀប'], ['ding', '🔔 ឌីង (Ding)'],
  ];
  $('fskSfxRow').replaceChildren(...BONUS_SFX.map(([k, label]) => el('button', {
    type: 'button', textContent: label, onclick: () => playEmotionPreview(k).catch(() => {}),
  })));

  // Example loaders
  const loadExample = async (file, btn) => {
    btn.disabled = true; $('fskMsg').textContent = 'កំពុងផ្ទុករឿងគំរូ Skill...';
    try {
      const r = await fetch('/api/funny-skill/example', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ file }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      loadRawComedyIntoStudio(j.story, $('fskVert916').checked);
    } catch (e) { $('fskMsg').textContent = e.message; $('fskMsg').classList.add('err'); }
    finally { btn.disabled = false; }
  };
  $('fskExGrandma').onclick = e => loadExample('grandma-grandson-comedy.json', e.target);
  $('fskExRooster').onclick = e => loadExample('cambodian-village-comedy.json', e.target);

  $('fskGenerate').onclick = async () => {
    const btn = $('fskGenerate');
    btn.disabled = true; $('fskMsg').classList.remove('err');
    $('fskMsg').textContent = $('fskUseAi').checked ? 'AI កំពុងសរសេររឿងកំប្លែងតាមរូបមន្ត Skill...' : 'កំពុងបង្កើតរឿងកំប្លែង...';
    try {
      const r = await fetch('/api/funny-skill/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ideaId: selectedIdeaId, idea: $('fskCustomIdea').value.trim(), useAi: $('fskUseAi').checked }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      loadRawComedyIntoStudio(j.story, $('fskVert916').checked);
    } catch (e) { $('fskMsg').textContent = e.message; $('fskMsg').classList.add('err'); }
    finally { btn.disabled = false; }
  };

  $('fskImportBtn').onclick = () => $('fskJsonFile').click();
  $('fskJsonFile').onchange = async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    $('fskMsg').classList.remove('err'); $('fskMsg').textContent = 'កំពុងបំប្លែងឯកសារ Skill...';
    try {
      const project = JSON.parse(await f.text());
      const r = await fetch('/api/funny-skill/convert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ project }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      loadRawComedyIntoStudio(j.story, $('fskVert916').checked);
    } catch (err) { $('fskMsg').textContent = err.message; $('fskMsg').classList.add('err'); }
  };

  return modal;
}

function renderIdeas() {
  const list = skillMeta?.ideas || [];
  $('fskIdeas')?.replaceChildren(...list.map(it => {
    const b = el('button', {
      type: 'button', className: 'fsk-idea-btn',
      onclick: () => { selectedIdeaId = it.id; renderIdeas(); },
    }, el('span', { textContent: it.title_km }), el('small', { textContent: it.cat }));
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(selectedIdeaId === it.id));
    return b;
  }));
}

function switchTab(t) {
  tab = t;
  $('fskTabs').replaceChildren(...[
    ['emotions', '🎭 សម្លេង និងរូបារម្មណ៍'],
    ['skill', '🎬 រឿងកំប្លែង Skill (9:16)'],
    ['info', '📖 ព័ត៌មាន Skill'],
  ].map(([k, label]) => {
    const b = el('button', { type: 'button', textContent: label, onclick: () => switchTab(k) });
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(tab === k));
    return b;
  }));
  $('fskTabEmo').hidden = t !== 'emotions';
  $('fskTabSkill').hidden = t !== 'skill';
  $('fskTabInfo').hidden = t !== 'info';
  if (t === 'emotions') startEmoPreview();
  else {
    cancelAnimationFrame(rafId);
    if (t === 'skill') renderIdeas();
    if (t === 'info' && skillMeta) {
      $('fskPathInfo').textContent = skillMeta.installed
        ? `✅ បានដំឡើង Skill 2d-funny-khmer-cartoon រួចរាល់ (${skillMeta.skillPath}) និងភ្ជាប់ចូលកម្មវិធីស្វ័យប្រវត្តិ!`
        : '⚠️ រកមិនឃើញឯកសារ Skill';
      $('fskDoc').textContent = [skillMeta.docs?.beats, skillMeta.docs?.visual, skillMeta.docs?.sound].filter(Boolean).join('\n\n────────────────────────\n\n');
    }
  }
}

export async function openFunnySkill(startTab = 'emotions') {
  ensureModal();
  if (!skillMeta) {
    try { skillMeta = await (await fetch('/api/funny-skill')).json(); } catch { skillMeta = { installed: false, ideas: [], docs: {} }; }
  }
  switchTab(startTab);
  if (!modal.open) modal.showModal();
}

// ---------- Non-destructive Per-Beat Emotion Picker in #scenes ----------
function enhanceBeatsInScript() {
  const story = hooks?.getStory?.();
  if (!story?.scenes) return;
  const byId = new Map();
  for (const s of story.scenes) for (const b of s.beats || []) byId.set(b.id, { b, s });

  for (const row of document.querySelectorAll('#scenes .beat')) {
    const top = row.querySelector('.beat-top');
    if (!top || top.querySelector('.fsk-beat-emo')) continue;
    const entry = byId.get(row.dataset.b);
    if (!entry || entry.b.who === '-') continue;

    const autoEmo = detectBeatEmotion({ ...entry.b, id: '__probe__' }, entry.s);
    const autoDef = autoEmo && EMOTION_MAP[autoEmo];
    const autoLabel = autoDef ? `🎭 ស្វ័យប្រវត្តិ (${autoDef.icon} ${autoDef.km})` : '🎭 អារម្មណ៍៖ ស្វ័យប្រវត្តិ';

    const sel = el('select', { className: 'fsk-beat-emo', 'aria-label': 'រូបារម្មណ៍ និងសម្លេង' },
      el('option', { value: '', textContent: autoLabel }),
      ...EMOTION_LIST.map(em => el('option', { value: em.key, textContent: `${em.icon} ${em.km}` })),
      el('option', { value: 'none', textContent: '🔇 បិទអារម្មណ៍ប្រយោគនេះ' }),
    );
    sel.value = funnySettings.overrides?.[entry.b.id] || '';
    sel.onchange = () => {
      if (sel.value) funnySettings.overrides[entry.b.id] = sel.value;
      else delete funnySettings.overrides[entry.b.id];
      saveFunnySettings();
      if (sel.value && sel.value !== 'none') playEmotionPreview(sel.value).catch(() => {});
      if (hooks?.getStory?.()) hooks.edited?.(true);
      hooks?.paint?.();
    };
    top.append(sel);
  }
}

export function initFunnySkill(studioHooks) {
  hooks = studioHooks;
  installAudioEmotionHooks();
  installVisualEmotionHooks();

  // Add Header Button cleanly right beside AI Draw button
  const topActions = document.querySelector('.top-actions');
  if (topActions && !$('funnySkillBtn')) {
    const btn = el('button', {
      id: 'funnySkillBtn', type: 'button', textContent: '🎭 កំប្លែង & អារម្មណ៍',
      onclick: () => openFunnySkill('emotions'),
    });
    const aiBtn = $('aiDrawBtn');
    if (aiBtn) aiBtn.after(btn); else topActions.prepend(btn);
  }

  // Observe #scenes so every expanded beat gets the per-beat Emotion picker
  const scenesBox = $('scenes');
  if (scenesBox) {
    new MutationObserver(enhanceBeatsInScript).observe(scenesBox, { childList: true, subtree: true });
    enhanceBeatsInScript();
  }

  if (window.studio) {
    window.studio.funnySkill = { open: openFunnySkill, settings: funnySettings, playPreview: playEmotionPreview, applyChibiStyle };
  }
}
