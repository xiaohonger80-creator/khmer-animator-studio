// UI & Studio Hooks for Live AI Drawing (Objects, Locations, Characters) + Saved Reusable Library.
// Attaches cleanly via additive DOM observers and callbacks without modifying existing app.js workflows.
import { PLACES, PROPS, LOOKS } from './catalog.js';
import { INFO, infoOf } from './names.js';
import { LOOK_KM } from './paste.js';
import { SETS, drawProp, sky, clouds, tint, INDOOR } from './places.js';
import { drawActor, poseAt, LOOK } from './rig.js';
import {
  getAiState,
  getAiAssets,
  onAiAssetsChange,
  loadAiAssets,
  requestAiDraw,
  requestAiUpload,
  requestAiDelete,
  requestDetectMissing,
  saveAiConfig,
} from './ai-draw.js';
import { initFunnySkill } from './funny-skill-ui.js';
import { initTtsStudio } from './ttsStudioUI.js';
import { initBrandingOverlay } from './branding-overlay.js';
import { initStudioPlus } from './studio-plus-init.js';

export { loadAiAssets };

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const seeded = s => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
const TYPE_KM = { object: 'វត្ថុ', place: 'ទីតាំង', character: 'តួអង្គ' };
const ENGINE_KM = {
  claude: 'Claude AI',
  gemini: 'Gemini AI',
  'gemini-image': 'Gemini Image AI',
  openai: 'OpenAI',
  'openai-image': 'OpenAI Image',
  ollama: 'Ollama (ក្នុងម៉ាស៊ីន)',
  'sd-image': 'Stable Diffusion',
  quick: 'គូររហ័សក្នុងកម្មវិធី',
  upload: 'រូបភាពផ្ទាល់ខ្លួន',
  builtin: '🔒 មានស្រាប់',
};
const IDEAS = {
  object: ['ទូកង', 'ដាវភ្លើង', 'កញ្ចក់វេទមន្ត', 'ដ្រូន', 'កាហ្វេ', 'គុយទាវ', 'សត្វភីនិក', 'ចេតិយ'],
  place: ['វាំងរាជ', 'ឆ្នេរសមុទ្រ', 'ទឹកជ្រោះ', 'ហាងកាហ្វេ', 'ឋានសួគ៌', 'បាតសមុទ្រ', 'ព្រលានយន្តហោះ', 'កីឡដ្ឋាន'],
  character: ['ទេពអប្សរ', 'យក្ស', 'ព្រះនាង', 'ព្រះអង្គម្ចាស់', 'តាឥសី', 'អ្នកអវកាស', 'ចុងភៅ', 'នីនចា'],
};
const ROLE_KM = { h: 'តួឯក', f: 'មិត្ត', e: 'ចាស់ទុំ', x: 'ភ្ញៀវ' };
const CORE_PROP_KM = {
  compost: 'រណ្តៅជីកំប៉ុស', chest: 'ហិប', boat: 'ទូក', fire: 'ភ្លើង', table: 'តុ', well: 'អណ្តូងទឹក',
  basket: 'កន្ត្រក', sign: 'ផ្លាកសញ្ញា', drum: 'ស្គរ', mango: 'ដើមស្វាយ', radio: 'វិទ្យុ', ship: 'កប៉ាល់',
  cart: 'រទេះរុញ', tent: 'តង់', crystal: 'គ្រីស្តាល់', flowers: 'ផ្កា', trophy: 'ពានរង្វាន់', lamp: 'ចង្កៀង',
  sack: 'បាវ', bridge: 'ស្ពាន', brokenbridge: 'ស្ពានបាក់', motorbike: 'ម៉ូតូ', bicycle: 'កង់', car: 'ឡាន',
  tuktuk: 'កង់បីទុកទុក', truck: 'ឡានដឹកទំនិញ', tractor: 'ត្រាក់ទ័រ', oxcart: 'រទេះគោ', bus: 'ឡានក្រុង',
  plane: 'យន្តហោះ', house: 'ផ្ទះ', tree: 'ដើមឈើ', rock: 'ថ្ម', bed: 'គ្រែ', chair: 'កៅអី', tv: 'ទូរទស្សន៍',
  computer: 'កុំព្យូទ័រ', jar: 'ពាងទឹក', ball: 'បាល់', ladder: 'ជណ្តើរ', books: 'សៀវភៅ', money: 'លុយ', birthday: 'នំខួបកំណើត',
};

let hooks = null;
let modal = null;
let activeTab = 'draw';
let drawType = 'object';
let targetSceneId = null;
let currentAsset = null;
let previewTime = 'day';
let previewAction = 'wave';
let previewInHand = false;
let previewRaf = 0;
let libFilter = 'all';
let libSource = 'all'; // 'all' | 'custom' | 'builtin'
let libQuery = '';
let libPage = 0;
const LIB_PAGE_SIZE = 24;
let variantCount = 0;
let drawBusy = false;
let builtinCache = null;
let builtinCacheSig = '';

function getBuiltinAssets() {
  const placeKeys = Object.keys(PLACES).filter(k => !k.startsWith('ai_'));
  const propKeys = PROPS.filter(k => !k.startsWith('ai_'));
  const lookKeys = LOOKS.filter(k => !k.startsWith('ai_'));
  const sig = `${placeKeys.length}|${propKeys.length}|${lookKeys.length}`;
  if (builtinCache && builtinCacheSig === sig) return builtinCache;

  const sortCoreFirst = (keys, prefixTest) => {
    const core = [], world = [];
    for (const k of keys) (prefixTest(k) ? world : core).push(k);
    return [...core, ...world];
  };

  const out = [];
  for (const key of sortCoreFirst(propKeys, k => /^(?:wa|wam|wo|wom)_/.test(k))) {
    const inf = infoOf(key) || {};
    const km = inf.km?.[0] || CORE_PROP_KM[key] || key;
    const en = inf.en?.[0] || key;
    out.push({
      id: `builtin:object:${key}`,
      key,
      type: 'object',
      engine: 'builtin',
      _builtin: true,
      name_km: km,
      name_en: en,
      words_km: inf.km || [],
      hand: Boolean(inf.hand),
      w: Number(inf.w) || 60,
      h: Number(inf.h) || 85,
    });
  }
  for (const key of sortCoreFirst(placeKeys, k => k.startsWith('wp_'))) {
    const km = PLACES[key] || key;
    out.push({
      id: `builtin:place:${key}`,
      key,
      type: 'place',
      engine: 'builtin',
      _builtin: true,
      name_km: km,
      name_en: key.replace(/_/g, ' '),
      words_km: [],
    });
  }
  for (const key of sortCoreFirst(lookKeys, k => /^(?:wc|wcm)_/.test(k))) {
    const lk = LOOK[key] || {};
    const km = LOOK_KM[key] || lk.km || key;
    const en = lk.en || key.replace(/_/g, ' ');
    out.push({
      id: `builtin:character:${key}`,
      key,
      type: 'character',
      engine: 'builtin',
      _builtin: true,
      name_km: km,
      name_en: en,
      gender: lk.gender || '',
      words_km: [],
    });
  }

  builtinCache = out;
  builtinCacheSig = sig;
  return out;
}

function propLabel(key) {
  const custom = getAiAssets().find(a => a.key === key);
  if (custom) return `✨ ${custom.name_km}`;
  return INFO[key]?.km?.[0] || CORE_PROP_KM[key] || key;
}

function getTargetScene() {
  const story = hooks?.getStory?.();
  if (!story?.scenes?.length) return null;
  if (targetSceneId) {
    const exact = story.scenes.find(s => s.id === targetSceneId);
    if (exact) return exact;
  }
  const idx = hooks?.getSceneIndex?.();
  return story.scenes[idx >= 0 ? idx : 0] || story.scenes[0];
}

function applyAssetToStudio(asset, roleOverride = null) {
  const story = hooks?.getStory?.();
  if (!story || !asset) return false;

  if (asset.type === 'place') {
    const sc = getTargetScene();
    if (!sc) return false;
    sc.place = asset.key;
    hooks.edited(false);
    hooks.renderScript();
    return true;
  }
  if (asset.type === 'object') {
    const sc = getTargetScene();
    if (!sc) return false;
    sc.props ||= [];
    if (!sc.props.some(p => p.name === asset.key)) {
      const xs = [0.72, -0.72, 0.32, -0.32];
      const usedX = new Set(sc.props.map(p => Math.round(p.x * 10)));
      const x = xs.find(v => !usedX.has(Math.round(v * 10))) ?? 0.65;
      sc.props.push({ name: asset.key, x });
    }
    hooks.edited(false);
    hooks.renderScript();
    return true;
  }
  if (asset.type === 'character') {
    const roles = Object.keys(story.cast || {});
    const role = (roleOverride && story.cast[roleOverride]) ? roleOverride : roles[0];
    if (!role) return false;
    story.cast[role].look = asset.key;
    story.cast[role].gender = asset.gender || story.cast[role].gender;
    hooks.edited(false);
    hooks.renderScript();
    return true;
  }
  return false;
}

// ---------- live Canvas preview inside modal & library cards ----------
function renderAssetPreview(canvas, asset, t = 0, { time = 'day', action = 'wave', inHandMode = false } = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  if (!asset) {
    ctx.fillStyle = '#1b1424';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#bfb0c4';
    ctx.font = '600 16px "Kantumruy Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('វាយឈ្មោះខាងស្តាំ រួចចុច «ឱ្យ AI គូរភ្លាមៗ»', W / 2, H / 2);
    return;
  }

  const u = Math.min(W, H) / 720;
  if (asset.type === 'place' && SETS[asset.key]) {
    const S = { W, H, u, h: H * 0.61, g: H * 0.8, t, time, weather: 'clear', place: asset.key, seed: 7, grow: 0.6, wind: 1, rand: seeded(77), noSky: false };
    if (!INDOOR.has(asset.key)) { sky(ctx, S); clouds(ctx, S); }
    S.noSky = true;
    SETS[asset.key].back(ctx, S);
    SETS[asset.key].live?.(ctx, S);
    tint(ctx, S);
    return;
  }

  // Soft studio backdrop for Object / Character
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#322544');
  bg.addColorStop(0.76, '#231932');
  bg.addColorStop(0.76, '#3b3048');
  bg.addColorStop(1, '#261e30');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (asset.type === 'object') {
    if (inHandMode && asset.hand) {
      const sc = H * 0.0033;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.84);
      drawActor(ctx, { pose: poseAt('hold:' + asset.key, t), look: 'boy', dir: 1, scale: sc, emo: 'happy', mouth: 0, t, seed: 1 });
      ctx.restore();
    } else {
      const w = Number(asset.w) || 60, h = Number(asset.h) || 85;
      const sc = Math.min((W * 0.66) / (w * 2), (H * 0.68) / Math.max(h, 40));
      drawProp(ctx, asset.key, W / 2, H * 0.82, sc, t, { wet: false, seed: 2 });
    }
    return;
  }

  if (asset.type === 'character' && LOOK[asset.key]) {
    const L = LOOK[asset.key];
    const sc = (H * 0.0034) / Math.pow(L.scale || 1, 0.55);
    const mouth = action === 'talk' ? Math.abs(Math.sin(t * 9)) * 0.75 : 0;
    ctx.save();
    ctx.translate(W / 2, H * 0.84);
    drawActor(ctx, { pose: poseAt(action, t), look: asset.key, dir: 1, scale: sc, emo: action === 'cheer' ? 'happy' : 'neutral', mouth, t, seed: 1 });
    ctx.restore();
  }
}

function startPreviewLoop() {
  cancelAnimationFrame(previewRaf);
  const t0 = performance.now();
  const loop = now => {
    if (!modal?.open || activeTab !== 'draw') return;
    const cv = $('aidPreview');
    if (cv) renderAssetPreview(cv, currentAsset, (now - t0) / 1000, { time: previewTime, action: previewAction, inHandMode: previewInHand });
    previewRaf = requestAnimationFrame(loop);
  };
  previewRaf = requestAnimationFrame(loop);
}

// ---------- Build Modal Dialog ----------
function ensureModal() {
  if (modal) return modal;
  modal = el('dialog', { id: 'aiDrawBox' });
  modal.innerHTML = `
    <form method="dialog" id="aidForm">
      <div class="aid-head">
        <h2>✨ AI គូររូបថ្មីភ្លាមៗ និងបណ្ណាល័យរក្សាទុក</h2>
        <button type="button" id="aidCloseTop" class="plain">បិទ</button>
      </div>
      <div class="seg aid-tabs" id="aidTabs" role="radiogroup"></div>

      <!-- TAB 1: DRAW NEW -->
      <div id="aidTabDraw" class="aid-grid">
        <div class="aid-preview-col">
          <div class="aid-canvas-wrap">
            <canvas id="aidPreview" width="560" height="350"></canvas>
            <span id="aidEngineTag" class="aid-engine-tag" hidden></span>
          </div>
          <div id="aidPreviewBar" class="aid-preview-bar"></div>
          <div id="aidApplyBox" class="aid-apply-box" hidden></div>
        </div>

        <div class="aid-form-col">
          <div class="seg" id="aidTypeSeg" role="radiogroup"></div>
          <label class="col"><span>ឈ្មោះ (ខ្មែរ ឬ English)</span><input type="text" id="aidName" maxlength="60" placeholder="ឧ. ទូកង, វាំងរាជ, ទេពអប្សរ..."></label>
          <div class="aid-chips" id="aidChips"></div>
          <label class="col"><span>ពិពណ៌នាបន្ថែម (ស្រេចចិត្ត៖ ពណ៌ ទម្រង់ លម្អិត)</span><textarea id="aidDesc" rows="2" maxlength="300" placeholder="ឧ. ពណ៌មាស មានពន្លឺភ្លឺ រចនាបថខ្មែរបុរាណ..."></textarea></label>
          <div id="aidOpts" class="aid-opts"></div>
          <div class="aid-actions">
            <button type="button" id="aidGo" class="primary">✨ ឱ្យ AI គូរ និងរក្សាទុកភ្លាមៗ</button>
            <div class="aid-sub-actions">
              <button type="button" id="aidRegen" disabled>🔄 គូរម៉ូដផ្សេង</button>
              <button type="button" id="aidUploadBtn">📁 យករូបពីកុំព្យូទ័រ (PNG/SVG)</button>
            </div>
          </div>
          <p id="aidStatus" class="aid-status" role="status"></p>
        </div>
      </div>

      <!-- TAB 2: SAVED & BUILT-IN LIBRARY -->
      <div id="aidTabLib" class="col" hidden>
        <div class="aid-lib-bar">
          <div class="seg" id="aidLibFilter" role="radiogroup"></div>
          <div class="seg aid-lib-src" id="aidLibSource" role="radiogroup"></div>
          <input type="text" id="aidLibSearch" placeholder="ស្វែងរក (ខ្មែរ/English)...">
        </div>
        <div id="aidLibGrid" class="aid-lib-grid"></div>
        <div id="aidLibPager" class="aid-lib-pager">
          <button type="button" id="aidLibPrev">⬅ មុន</button>
          <span id="aidLibInfo" class="hint"></span>
          <button type="button" id="aidLibNext">បន្ទាប់ ➡</button>
        </div>
      </div>

      <!-- TAB 3: ENGINE SETTINGS -->
      <div id="aidTabCfg" class="col" hidden>
        <p class="hint">កម្មវិធីអាចប្រើ AI ច្រើនប្រភេទដើម្បីគូររូប។ បើមិនដាក់ API Key ទេ វាប្រើ Ollama ក្នុងម៉ាស៊ីន ឬម៉ាស៊ីនគូររហ័សក្នុងកម្មវិធីភ្លាមៗ។</p>
        <div id="aidEngines" class="aid-engines"></div>
        <div class="aid-cfg-grid">
          <label>ម៉ាស៊ីន AI សម្រាប់គូរ
            <select id="aidCfgEngine">
              <option value="auto">ស្វ័យប្រវត្តិ (យក AI ល្អបំផុតដែលមាន)</option>
              <option value="claude">Claude API (Vector 2D)</option>
              <option value="gemini">Gemini API (SVG / រូបភាព AI)</option>
              <option value="openai">OpenAI API (SVG / រូបភាព AI)</option>
              <option value="ollama">Ollama (AI ក្នុងម៉ាស៊ីន ឥតគិតថ្លៃ)</option>
              <option value="sd">Stable Diffusion ក្នុងម៉ាស៊ីន</option>
              <option value="quick">គូររហ័សក្នុងកម្មវិធី (មិនត្រូវការអ៊ីនធឺណិត)</option>
            </select>
          </label>
          <label>របៀបគូររូប (សម្រាប់ Gemini / OpenAI)
            <select id="aidCfgMode">
              <option value="vector">Vector 2D ដូចរចនាបថកម្មវិធី (SVG + តុក្កតាមានចលនា)</option>
              <option value="raster">រូបភាព AI ពេញ (PNG Image Generation)</option>
            </select>
          </label>
          <label>Gemini API Key (ស្រេចចិត្ត)<div class="aid-key-row"><input type="password" id="aidKeyGemini" placeholder="ដាក់ Key ថ្មី..."><button type="button" data-clear="geminiKey">លុប</button></div></label>
          <label>Anthropic Claude Key (ស្រេចចិត្ត)<div class="aid-key-row"><input type="password" id="aidKeyClaude" placeholder="ដាក់ Key ថ្មី..."><button type="button" data-clear="anthropicKey">លុប</button></div></label>
          <label>OpenAI API Key (ស្រេចចិត្ត)<div class="aid-key-row"><input type="password" id="aidKeyOpenai" placeholder="ដាក់ Key ថ្មី..."><button type="button" data-clear="openaiKey">លុប</button></div></label>
          <label>Stable Diffusion URL (ស្រេចចិត្ត)<input type="text" id="aidSdUrl" placeholder="http://127.0.0.1:7860"></label>
        </div>
        <label class="aid-check"><input type="checkbox" id="aidAutoCutout" checked> លុបផ្ទៃខាងក្រោយស ស្វ័យប្រវត្តិ (សម្រាប់រូបភាព PNG វត្ថុ និងតួអង្គ)</label>
        <div class="aid-sub-actions">
          <button type="button" id="aidCfgSave" class="gold">រក្សាទុកការកំណត់</button>
          <span id="aidCfgMsg" class="aid-status"></span>
        </div>
      </div>
      <input type="file" id="aidFileInput" accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg" hidden>
    </form>
  `;
  document.body.append(modal);

  $('aidCloseTop').onclick = () => modal.close();
  modal.onclose = () => cancelAnimationFrame(previewRaf);
  $('aidForm').onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'aidName') { e.preventDefault(); runDraw(); } };
  $('aidGo').onclick = () => runDraw(false);
  $('aidRegen').onclick = () => runDraw(true);
  $('aidUploadBtn').onclick = () => $('aidFileInput').click();
  $('aidFileInput').onchange = handleUploadFile;
  $('aidLibSearch').oninput = e => { libQuery = e.target.value.trim().toLowerCase(); libPage = 0; renderLibrary(); };
  $('aidLibPrev').onclick = () => { if (libPage > 0) { libPage--; renderLibrary(); } };
  $('aidLibNext').onclick = () => { libPage++; renderLibrary(); };
  $('aidCfgSave').onclick = handleSaveConfig;
  modal.querySelectorAll('[data-clear]').forEach(btn => {
    btn.onclick = async () => {
      try {
        await saveAiConfig({ [btn.dataset.clear]: '__CLEAR__' });
        renderConfigTab();
        $('aidCfgMsg').textContent = 'បានលុប Key រួចហើយ។';
      } catch (e) { $('aidCfgMsg').textContent = e.message; }
    };
  });
  return modal;
}

function segButtons(container, items, active, onPick) {
  container.replaceChildren(...items.map(([v, label]) => {
    const b = el('button', { type: 'button', textContent: label, onclick: () => onPick(v) });
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(v === active));
    return b;
  }));
}

function setStatus(msg, isErr = false) {
  const s = $('aidStatus');
  if (!s) return;
  s.textContent = msg || '';
  s.classList.toggle('err', isErr);
}

function renderTypeOptions() {
  const box = $('aidOpts');
  if (drawType === 'object') {
    box.innerHTML = `
      <label>ប្រភេទវត្ថុ<select id="aidObjKind"><option value="thing">សម្ភារៈ / វត្ថុ</option><option value="animal">សត្វ</option><option value="weapon">អាវុធ / វេទមន្ត</option></select></label>
      <label>ចលនា<select id="aidObjAnim"><option value="">ស្វ័យប្រវត្តិ</option><option value="none">ឈរស្ងៀម</option><option value="bob">ញ័រតិចៗ / លើទឹក</option><option value="sway">យោលតាមខ្យល់</option><option value="float">អណ្តែតលើអាកាស</option><option value="glow">មានពន្លឺភ្លឺ</option><option value="pulse">រស់រវើកតិចៗ</option></select></label>
      <label class="aid-check"><input type="checkbox" id="aidObjHand"> តួអង្គអាចកាន់ក្នុងដៃបាន</label>
      <label class="aid-check"><input type="checkbox" id="aidObjAir"> ហោះ / អណ្តែតលើមេឃ</label>
    `;
  } else if (drawType === 'place') {
    box.innerHTML = `
      <label>បរិយាកាស<select id="aidPlaceIndoor"><option value="">ស្វ័យប្រវត្តិ</option><option value="0">ក្រៅផ្ទះ (មានមេឃ ថ្ងៃ/យប់)</option><option value="1">ក្នុងផ្ទះ / អគារ</option></select></label>
      <label>ឥទ្ធិពលរស់រវើក<select id="aidPlaceFx"><option value="">ស្វ័យប្រវត្តិ</option><option value="none">គ្មាន</option><option value="sparkles">ពន្លឺភ្លឺវេទមន្ត</option><option value="fireflies">អំពិលអំពែក</option><option value="ripples">រលកទឹក</option><option value="petals">ត្របកផ្កាធ្លាក់</option><option value="bubbles">ពពុះទឹក</option><option value="lanterns">ចង្កៀងគោម</option><option value="snow">ព្រិលធ្លាក់</option><option value="steam">ផ្សែងក្តៅ</option></select></label>
    `;
  } else {
    box.innerHTML = `
      <label>ភេទតួអង្គ<select id="aidCharGender"><option value="">ស្វ័យប្រវត្តិ</option><option value="m">ប្រុស</option><option value="f">ស្រី</option></select></label>
      <label class="hint" style="align-self:center">តួអង្គ AI មានចលនាដើរ និយាយ អារម្មណ៍ និងកាន់វត្ថុពេញលេញ!</label>
    `;
  }
}

function renderPreviewControls() {
  const bar = $('aidPreviewBar');
  const tag = $('aidEngineTag');
  if (currentAsset) {
    tag.hidden = false;
    tag.textContent = `${TYPE_KM[currentAsset.type]} · ${ENGINE_KM[currentAsset.engine] || currentAsset.engine}`;
  } else {
    tag.hidden = true;
  }

  if (drawType === 'place') {
    bar.replaceChildren(...[['dawn', 'ព្រលឹម'], ['day', 'ថ្ងៃ'], ['dusk', 'ល្ងាច'], ['night', 'យប់']].map(([k, l]) => {
      const b = el('button', { type: 'button', textContent: l, onclick: () => { previewTime = k; renderPreviewControls(); } });
      b.setAttribute('aria-checked', String(previewTime === k));
      return b;
    }));
  } else if (drawType === 'character') {
    bar.replaceChildren(...[['wave', 'បក់ដៃ'], ['walk', 'ដើរ'], ['talk', 'និយាយ'], ['cheer', 'អបអរ'], ['dance', 'រាំ']].map(([k, l]) => {
      const b = el('button', { type: 'button', textContent: l, onclick: () => { previewAction = k; renderPreviewControls(); } });
      b.setAttribute('aria-checked', String(previewAction === k));
      return b;
    }));
  } else {
    bar.replaceChildren(...[['ground', 'ដាក់លើដី'], ...(currentAsset?.hand ? [['hand', 'សាកកាន់ក្នុងដៃ']] : [])].map(([k, l]) => {
      const b = el('button', { type: 'button', textContent: l, onclick: () => { previewInHand = k === 'hand'; renderPreviewControls(); } });
      b.setAttribute('aria-checked', String((k === 'hand') === previewInHand));
      return b;
    }));
  }
  renderApplyBox();
}

function renderApplyBox() {
  const box = $('aidApplyBox');
  const story = hooks?.getStory?.();
  if (!currentAsset || !story) { box.hidden = true; return; }
  box.hidden = false;
  box.replaceChildren();
  const sc = getTargetScene();
  const isBuiltin = Boolean(currentAsset._builtin);
  const srcNote = isBuiltin ? 'រូបមានស្រាប់ក្នុងកម្មវិធី (🔒 មិនអាចលុបបាន)' : 'រក្សាទុកក្នុងបណ្ណាល័យរួចហើយ · ប្រើបានរហូត!';
  if (currentAsset.type === 'place') {
    box.append(
      el('div', { className: 'hint', textContent: `${currentAsset.name_km} — ${srcNote}` }),
      el('button', {
        type: 'button', className: 'gold',
        textContent: `✅ ដាក់ជាទីតាំងក្នុងឈុត «${sc?.title?.km || 'បច្ចុប្បន្ន'}» ភ្លាម`,
        onclick: () => { applyAssetToStudio(currentAsset); setStatus(`បានដាក់ទីតាំង «${currentAsset.name_km}» ក្នុងឈុតរួចហើយ!`); },
      }),
    );
  } else if (currentAsset.type === 'object') {
    box.append(
      el('div', { className: 'hint', textContent: `${currentAsset.name_km}${currentAsset.hand ? ' · អាចកាន់ក្នុងដៃបាន' : ''} — ${srcNote}` }),
      el('button', {
        type: 'button', className: 'gold',
        textContent: `✅ ដាក់វត្ថុនេះក្នុងឈុត «${sc?.title?.km || 'បច្ចុប្បន្ន'}» ភ្លាម`,
        onclick: () => { applyAssetToStudio(currentAsset); setStatus(`បានបន្ថែមវត្ថុ «${currentAsset.name_km}» ក្នុងឈុតរួចហើយ!`); },
      }),
    );
  } else {
    const sel = el('select', {}, ...Object.entries(story.cast || {}).map(([r, c]) => el('option', { value: r, textContent: `${ROLE_KM[r] || r}៖ ${c.name.km}` })));
    const row = el('div', { className: 'aid-apply-row' }, sel, el('button', {
      type: 'button', className: 'gold', textContent: '✅ ដាក់ឱ្យតួអង្គនេះភ្លាម',
      onclick: () => { applyAssetToStudio(currentAsset, sel.value); setStatus(`បានប្តូររូបរាង ${story.cast[sel.value].name.km} ជា «${currentAsset.name_km}» រួចហើយ!`); },
    }));
    box.append(el('div', { className: 'hint', textContent: `តួអង្គ «${currentAsset.name_km}» — ${srcNote}` }), row);
  }
}

function renderDrawTab() {
  segButtons($('aidTypeSeg'), [['object', '📦 វត្ថុ'], ['place', '🏞️ ទីតាំង'], ['character', '🧑 តួអង្គ']], drawType, v => {
    drawType = v;
    previewInHand = false;
    if (currentAsset && currentAsset.type !== v) currentAsset = null;
    $('aidRegen').disabled = !currentAsset || Boolean(currentAsset._builtin);
    renderDrawTab();
  });
  $('aidChips').replaceChildren(...(IDEAS[drawType] || []).map(w => el('button', {
    type: 'button', className: 'aid-chip', textContent: w,
    onclick: () => { $('aidName').value = w; $('aidName').focus(); },
  })));
  renderTypeOptions();
  renderPreviewControls();
}

function collectDrawOptions() {
  const opts = { variant: variantCount };
  if (drawType === 'object') {
    const kind = $('aidObjKind')?.value; if (kind) opts.kind = kind;
    const anim = $('aidObjAnim')?.value; if (anim) opts.anim = anim;
    if ($('aidObjHand')?.checked) opts.hand = true;
    if ($('aidObjAir')?.checked) opts.air = true;
  } else if (drawType === 'place') {
    const ind = $('aidPlaceIndoor')?.value; if (ind !== '') opts.indoor = ind === '1';
    const fx = $('aidPlaceFx')?.value; if (fx) opts.fx = fx;
  } else {
    const g = $('aidCharGender')?.value; if (g) opts.gender = g;
  }
  return opts;
}

async function runDraw(isRegen = false) {
  if (drawBusy) return;
  const name = $('aidName').value.trim();
  if (!name) { setStatus('សូមវាយឈ្មោះវត្ថុ ទីតាំង ឬតួអង្គជាមុនសិន។', true); $('aidName').focus(); return; }
  drawBusy = true;
  if (isRegen) variantCount++; else variantCount = 0;
  $('aidGo').disabled = $('aidRegen').disabled = true;
  setStatus(`AI កំពុងគូរ${TYPE_KM[drawType]} «${name}» ភ្លាមៗ...`);
  try {
    const existingId = isRegen && currentAsset && !currentAsset._builtin && currentAsset.type === drawType ? currentAsset.id : null;
    const { asset } = await requestAiDraw({
      type: drawType,
      name,
      description: $('aidDesc').value.trim(),
      options: collectDrawOptions(),
      saveNow: true,
      existingId,
    });
    currentAsset = asset;
    previewInHand = false;
    $('aidRegen').disabled = false;
    renderPreviewControls();
    const note = asset.fallbackReason ? ` (ប្រើគូររហ័ស ព្រោះ ${asset.fallbackReason})` : '';
    setStatus(`✨ គូរ និងរក្សាទុក «${asset.name_km}» រួចរាល់!${note}`);
    refreshStudioUI();
  } catch (e) {
    setStatus(e.message || 'គូររូបមិនបាន', true);
  } finally {
    drawBusy = false;
    $('aidGo').disabled = false;
    $('aidRegen').disabled = !currentAsset || Boolean(currentAsset._builtin);
  }
}

async function handleUploadFile(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const name = $('aidName').value.trim() || file.name.replace(/\.[^.]+$/, '');
  $('aidName').value = name;
  setStatus('កំពុងរក្សាទុករូបភាព...');
  try {
    const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
    let payload;
    if (isSvg) {
      payload = { type: drawType, name_km: name, name_en: name, svgText: await file.text(), options: collectDrawOptions() };
    } else {
      const dataUrl = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
      const opts = collectDrawOptions();
      opts.cutout = getAiState().config.autoCutout !== false;
      payload = { type: drawType, name_km: name, name_en: name, dataUrl, options: opts };
    }
    const { asset } = await requestAiUpload(payload);
    currentAsset = asset;
    $('aidRegen').disabled = false;
    renderPreviewControls();
    setStatus(`📁 រក្សាទុករូបភាព «${asset.name_km}» រួចរាល់!`);
    refreshStudioUI();
  } catch (err) {
    setStatus(err.message || 'រក្សាទុកមិនបាន', true);
  }
}

function renderLibrary() {
  const grid = $('aidLibGrid');
  if (!grid) return;
  segButtons($('aidLibFilter'), [['all', 'ទាំងអស់'], ['object', 'វត្ថុ'], ['place', 'ទីតាំង'], ['character', 'តួអង្គ']], libFilter, v => { libFilter = v; libPage = 0; renderLibrary(); });
  segButtons($('aidLibSource'), [['all', 'ទាំងអស់'], ['custom', '✨ រូបខ្ញុំ'], ['builtin', '🔒 មានស្រាប់']], libSource, v => { libSource = v; libPage = 0; renderLibrary(); });

  const customList = getAiAssets().slice().reverse();
  const builtinList = getBuiltinAssets();
  const combined = libSource === 'custom'
    ? customList
    : libSource === 'builtin'
      ? builtinList
      : [...customList, ...builtinList];

  const list = combined.filter(a => {
    if (libFilter !== 'all' && a.type !== libFilter) return false;
    if (!libQuery) return true;
    return `${a.name_km || ''} ${a.name_en || ''} ${a.key || ''} ${(a.words_km || []).join(' ')}`.toLowerCase().includes(libQuery);
  });

  const pager = $('aidLibPager');
  if (!list.length) {
    if (pager) pager.hidden = true;
    grid.replaceChildren(el('div', {
      className: 'aid-empty',
      textContent: libSource === 'custom'
        ? 'មិនទាន់មានរូបដែលអ្នកបានគូររក្សាទុកទេ។ សាកជ្រើស «🔒 មានស្រាប់» ឬ «🎨 គូរថ្មីភ្លាមៗ»!'
        : 'រកមិនឃើញរូបត្រូវនឹងពាក្យស្វែងរកទេ។',
    }));
    return;
  }

  const totalPages = Math.max(1, Math.ceil(list.length / LIB_PAGE_SIZE));
  libPage = Math.max(0, Math.min(libPage, totalPages - 1));
  const slice = list.slice(libPage * LIB_PAGE_SIZE, (libPage + 1) * LIB_PAGE_SIZE);

  if (pager) {
    pager.hidden = totalPages <= 1 && list.length <= LIB_PAGE_SIZE;
    $('aidLibInfo').textContent = `ទំព័រ ${kmNum(libPage + 1)} / ${kmNum(totalPages)} (${kmNum(list.length)} រូប)`;
    $('aidLibPrev').disabled = libPage <= 0;
    $('aidLibNext').disabled = libPage >= totalPages - 1;
  }

  grid.replaceChildren(...slice.map(a => {
    const isBuiltin = Boolean(a._builtin);
    const cv = el('canvas', { width: 240, height: 140 });
    renderAssetPreview(cv, a, 0.5);

    const btns = [
      el('button', {
        type: 'button', className: 'gold', textContent: 'ប្រើឥឡូវ',
        onclick: () => {
          if (!hooks?.getStory?.()) {
            hooks?.notice?.('សូមបង្កើត ឬបើករឿងជាមុនសិន ដើម្បីដាក់ចូលរឿង!');
            return;
          }
          if (a.type === 'character') { openAiDraw({ type: a.type, asset: a }); return; }
          applyAssetToStudio(a);
          hooks?.notice?.(`បានប្រើ ${TYPE_KM[a.type]} «${a.name_km}» ក្នុងឈុតរួចហើយ!`);
          modal.close();
        },
      }),
    ];

    if (isBuiltin) {
      btns.push(el('button', {
        type: 'button', textContent: 'មើល',
        title: 'មើលគំរូធំ (រូបមានស្រាប់ មិនអាចលុបបាន)',
        onclick: () => { openAiDraw({ type: a.type, asset: a }); },
      }));
    } else {
      btns.push(
        el('button', {
          type: 'button', textContent: 'កែ/គូរថ្មី',
          onclick: () => { openAiDraw({ type: a.type, asset: a, name: a.name_km, desc: a.prompt || '' }); },
        }),
        el('button', {
          type: 'button', textContent: 'លុប',
          onclick: async () => {
            try {
              const story = hooks?.getStory?.();
              if (story) {
                for (const s of story.scenes || []) {
                  if (s.place === a.key) s.place = 'village';
                  if (s.props) s.props = s.props.filter(p => p.name !== a.key);
                  for (const b of s.beats || []) {
                    if (b.prop === a.key) delete b.prop;
                    for (const act of b.acts || []) if (act.action === 'hold:' + a.key) act.action = 'idle';
                  }
                }
                for (const c of Object.values(story.cast || {})) if (c.look === a.key) c.look = c.gender === 'f' ? 'girl' : 'boy';
              }
              await requestAiDelete(a.id);
              if (currentAsset?.id === a.id) currentAsset = null;
              renderLibrary();
              hooks?.edited?.(false);
              refreshStudioUI();
            } catch (err) { hooks?.notice?.(err.message); }
          },
        }),
      );
    }

    const card = el('div', { className: `aid-card${isBuiltin ? ' is-builtin' : ''}` },
      cv,
      el('div', { className: 'aid-card-body' },
        el('div', { className: 'aid-card-top' },
          el('span', { className: 'aid-card-name', textContent: a.name_km, title: `${a.name_km} (${a.name_en || a.key})` }),
          el('span', { className: 'aid-kind', textContent: TYPE_KM[a.type] }),
        ),
        el('div', { className: 'aid-card-meta', textContent: `${ENGINE_KM[a.engine] || a.engine}${a.hand ? ' · កាន់ដៃបាន' : ''}` }),
        el('div', { className: 'aid-card-btns' }, ...btns),
      ),
    );
    return card;
  }));
}

function renderConfigTab() {
  const { engines, config } = getAiState();
  $('aidEngines').replaceChildren(...Object.entries(engines || {}).map(([k, info]) => {
    const extra = info.models?.length ? ` (${info.models[0]})` : '';
    return el('div', { className: 'aid-eng-pill' },
      el('span', { className: 'aid-dot' + (info.ready ? ' on' : '') }),
      el('span', { textContent: `${info.label || k}${extra}` }),
    );
  }));
  $('aidCfgEngine').value = config.engine || 'auto';
  $('aidCfgMode').value = config.imageMode || 'vector';
  $('aidKeyGemini').value = '';
  $('aidKeyGemini').placeholder = config.hasGeminiKey ? '•••••••• (បានដាក់រួច)' : 'ដាក់ Gemini API Key...';
  $('aidKeyClaude').value = '';
  $('aidKeyClaude').placeholder = config.hasAnthropicKey ? '•••••••• (បានដាក់រួច)' : 'ដាក់ Anthropic API Key...';
  $('aidKeyOpenai').value = '';
  $('aidKeyOpenai').placeholder = config.hasOpenaiKey ? '•••••••• (បានដាក់រួច)' : 'ដាក់ OpenAI API Key...';
  $('aidSdUrl').value = config.sdUrl || 'http://127.0.0.1:7860';
  $('aidAutoCutout').checked = config.autoCutout !== false;
  $('aidCfgMsg').textContent = '';
}

async function handleSaveConfig() {
  $('aidCfgMsg').textContent = 'កំពុងរក្សាទុក...';
  try {
    await saveAiConfig({
      engine: $('aidCfgEngine').value,
      imageMode: $('aidCfgMode').value,
      geminiKey: $('aidKeyGemini').value.trim(),
      anthropicKey: $('aidKeyClaude').value.trim(),
      openaiKey: $('aidKeyOpenai').value.trim(),
      sdUrl: $('aidSdUrl').value.trim(),
      autoCutout: $('aidAutoCutout').checked,
    });
    renderConfigTab();
    $('aidCfgMsg').textContent = '✅ បានរក្សាទុកការកំណត់រួចហើយ!';
  } catch (e) {
    $('aidCfgMsg').textContent = e.message;
  }
}

function switchTab(t) {
  activeTab = t;
  const customCount = getAiAssets().length;
  const builtinCount = getBuiltinAssets().length;
  segButtons($('aidTabs'), [
    ['draw', '🎨 គូរថ្មីភ្លាមៗ'],
    ['lib', `📚 បណ្ណាល័យ (${kmNum(customCount + builtinCount)})`],
    ['cfg', '⚙️ ម៉ាស៊ីន AI'],
  ], activeTab, switchTab);
  $('aidTabDraw').hidden = t !== 'draw';
  $('aidTabLib').hidden = t !== 'lib';
  $('aidTabCfg').hidden = t !== 'cfg';
  if (t === 'draw') { renderDrawTab(); startPreviewLoop(); }
  else { cancelAnimationFrame(previewRaf); if (t === 'lib') renderLibrary(); else renderConfigTab(); }
}

export function openAiDraw({ type = 'object', name = '', desc = '', sceneId = null, tab = 'draw', asset = null } = {}) {
  ensureModal();
  drawType = type;
  targetSceneId = sceneId;
  currentAsset = asset;
  previewInHand = false;
  if (name) $('aidName').value = name;
  else if (!asset) $('aidName').value = '';
  $('aidDesc').value = desc || '';
  $('aidRegen').disabled = !currentAsset || Boolean(currentAsset._builtin);
  setStatus('');
  switchTab(tab);
  if (!modal.open) modal.showModal();
  if (tab === 'draw') $('aidName').focus();
}

function refreshStudioUI() {
  updateHeaderBadge();
  hooks?.stage?.reset?.();
  hooks?.paint?.();
  hooks?.drawStrip?.();
  hooks?.renderScript?.();
  if ($('ai')?.open) hooks?.readPaste?.();
}

function updateHeaderBadge() {
  const btn = $('aiDrawBtn');
  if (!btn) return;
  const n = getAiAssets().length;
  btn.replaceChildren('✨ AI គូររូប', ...(n ? [el('span', { className: 'aid-badge', textContent: kmNum(n) })] : []));
}

// ---------- Inline Scene Bar (non-destructively attached below .sc-set in #scenes) ----------
function enhanceSceneElement(details) {
  if (!details?.open) return;
  const scSet = details.querySelector('.sc-set');
  if (!scSet || details.querySelector('.aid-scene-bar')) return;
  const story = hooks?.getStory?.();
  const scene = story?.scenes?.find(s => s.id === details.dataset.id);
  if (!scene) return;

  const bar = el('div', { className: 'aid-scene-bar' });
  const propList = el('div', { className: 'aid-scene-props' });
  const renderProps = () => {
    propList.replaceChildren(
      el('span', { className: 'hint', textContent: 'វត្ថុក្នុងឈុត៖' }),
      ...((scene.props || []).length
        ? scene.props.map((p, idx) => el('span', { className: 'aid-prop-tag' },
            propLabel(p.name),
            el('button', {
              type: 'button', title: 'ដកវត្ថុចេញ', textContent: '×',
              onclick: () => { scene.props.splice(idx, 1); hooks.edited(false); renderProps(); },
            }),
          ))
        : [el('span', { className: 'hint', textContent: 'គ្មាន' })]),
    );
  };
  renderProps();

  const customProps = getAiAssets().filter(a => a.type === 'object');
  const addSel = el('select', { 'aria-label': 'បន្ថែមវត្ថុក្នុងឈុត' },
    el('option', { value: '', textContent: '+ ជ្រើសវត្ថុដាក់ក្នុងឈុត...' }),
    ...customProps.map(a => el('option', { value: a.key, textContent: `✨ ${a.name_km}` })),
    ...PROPS.filter(k => !k.startsWith('ai_')).slice(0, 80).map(k => el('option', { value: k, textContent: INFO[k]?.km?.[0] || k })),
  );
  addSel.onchange = () => {
    const key = addSel.value;
    addSel.value = '';
    if (!key) return;
    scene.props ||= [];
    if (!scene.props.some(p => p.name === key)) {
      const xs = [0.72, -0.72, 0.32, -0.32];
      const usedX = new Set(scene.props.map(p => Math.round(p.x * 10)));
      scene.props.push({ name: key, x: xs.find(v => !usedX.has(Math.round(v * 10))) ?? 0.68 });
      hooks.edited(false);
      renderProps();
    }
  };

  const controls = el('div', { className: 'aid-scene-controls' },
    addSel,
    el('button', { type: 'button', className: 'aid-mini-gold', textContent: '+ ទីតាំង AI', onclick: () => openAiDraw({ type: 'place', sceneId: scene.id }) }),
    el('button', { type: 'button', className: 'aid-mini-gold', textContent: '+ វត្ថុ AI', onclick: () => openAiDraw({ type: 'object', sceneId: scene.id }) }),
    el('button', { type: 'button', className: 'aid-mini-gold', textContent: '+ តួអង្គ AI', onclick: () => openAiDraw({ type: 'character', sceneId: scene.id }) }),
  );
  bar.append(propList, controls);
  scSet.after(bar);
}

// ---------- Paste Story Missing-Asset Auto-Detector (non-destructively attached inside #pasteCast) ----------
let detectSeq = 0;
let detectTimer = 0;

async function runPasteDetect(deep = false) {
  const box = $('pasteCast');
  const txt = $('aiJson')?.value?.trim() || '';
  if (!box || !txt || /"scenes"\s*:/.test(txt)) return;
  const seq = ++detectSeq;
  try {
    const missing = await requestDetectMissing(txt, deep);
    if (seq !== detectSeq || !$('pasteCast')) return;
    renderPasteDetectCard(missing, deep);
  } catch { /* ignore transient error */ }
}

function renderPasteDetectCard(missing, scannedDeep = false) {
  const host = $('pasteCast');
  if (!host) return;
  host.querySelector('.aid-detect-box')?.remove();
  const card = el('div', { className: 'aid-detect-box' });

  const drawOne = async (item, btn) => {
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = `⏳ កំពុងគូរ ${item.name_km}...`;
    try {
      await requestAiDraw({
        type: item.type,
        name: item.name_km,
        description: item.description || item.name_en || '',
        options: item.gender ? { gender: item.gender } : {},
        saveNow: true,
      });
      updateHeaderBadge();
      hooks?.readPaste?.();
    } catch (e) {
      btn.textContent = old;
      btn.disabled = false;
      if ($('aiMsg')) $('aiMsg').textContent = e.message;
    }
  };

  if (missing.length) {
    const head = el('div', { className: 'aid-detect-head' },
      el('strong', { textContent: `✨ រកឃើញរូបថ្មី ${kmNum(missing.length)} ដែលមិនទាន់មាន` }),
      el('span', { className: 'hint', textContent: 'ចុចដើម្បីឱ្យ AI គូរ និងរក្សាទុកភ្លាមៗ' }),
    );
    const list = el('div', { className: 'aid-detect-list' }, ...missing.map(m => {
      const btn = el('button', {
        type: 'button', className: 'aid-detect-btn',
        textContent: `+ គូរ${TYPE_KM[m.type]}៖ ${m.name_km}`,
        onclick: () => drawOne(m, btn),
      });
      return btn;
    }));
    const drawAllBtn = el('button', {
      type: 'button', className: 'gold',
      textContent: `✨ AI គូរទាំង ${kmNum(missing.length)} រូបភ្លាមៗ`,
      onclick: async () => {
        drawAllBtn.disabled = true;
        for (let i = 0; i < missing.length; i++) {
          const m = missing[i];
          drawAllBtn.textContent = `⏳ កំពុងគូរ (${kmNum(i + 1)}/${kmNum(missing.length)}) ${m.name_km}...`;
          try {
            await requestAiDraw({
              type: m.type, name: m.name_km,
              description: m.description || m.name_en || '',
              options: m.gender ? { gender: m.gender } : {},
              saveNow: true,
            });
          } catch (e) { console.error(e); }
        }
        updateHeaderBadge();
        hooks?.readPaste?.();
      },
    });
    const bar = el('div', { className: 'aid-detect-bar' },
      drawAllBtn,
      ...(!scannedDeep ? [el('button', { type: 'button', textContent: '🔍 AI ស្កេនបន្ថែម', onclick: e => { e.target.disabled = true; e.target.textContent = '⏳ កំពុងស្កេន...'; runPasteDetect(true); } })] : []),
      el('button', { type: 'button', textContent: '+ គូររូបផ្សេងទៀត', onclick: () => openAiDraw({ type: 'character' }) }),
    );
    card.append(head, list, bar);
  } else {
    const bar = el('div', { className: 'aid-detect-bar' },
      el('button', {
        type: 'button', className: 'aid-mini-gold',
        textContent: '🔍 ឱ្យ AI ស្កេនរកវត្ថុ/ទីតាំង/តួអង្គថ្មី',
        onclick: e => { e.target.disabled = true; e.target.textContent = '⏳ កំពុងស្កេន...'; runPasteDetect(true); },
      }),
      el('button', { type: 'button', textContent: '+ គូរតួអង្គ/ទីតាំង/វត្ថុ AI ថ្មី', onclick: () => openAiDraw({ type: 'character' }) }),
    );
    card.append(bar);
  }

  host.prepend(card);
}

// ---------- Init & Wiring ----------
export function initAiDraw(studioHooks) {
  hooks = studioHooks;

  // 1. Add Header Button (purely additive)
  const topActions = document.querySelector('.top-actions');
  if (topActions && !$('aiDrawBtn')) {
    const btn = el('button', { id: 'aiDrawBtn', type: 'button', onclick: () => openAiDraw({ type: 'object', tab: 'draw' }) });
    topActions.prepend(btn);
    updateHeaderBadge();
  }

  // 2. Observe #scenes so any expanded scene gets our inline AI quick-draw + prop bar
  const scenesBox = $('scenes');
  if (scenesBox) {
    const scanScenes = () => { for (const d of scenesBox.children) if (d.open) enhanceSceneElement(d); };
    new MutationObserver(scanScenes).observe(scenesBox, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    scanScenes();
  }

  // 3. Observe #pasteCast so pasted stories automatically detect missing objects/places/characters
  const pasteCast = $('pasteCast');
  if (pasteCast) {
    new MutationObserver(muts => {
      if (muts.every(m => [...m.addedNodes, ...m.removedNodes].every(n => n.classList?.contains('aid-detect-box')))) return;
      clearTimeout(detectTimer);
      if (pasteCast.children.length) detectTimer = setTimeout(() => runPasteDetect(false), 180);
    }).observe(pasteCast, { childList: true });
  }

  onAiAssetsChange(() => {
    updateHeaderBadge();
    if (modal?.open && activeTab === 'lib') renderLibrary();
  });

  if (window.studio) {
    window.studio.aiDraw = { open: openAiDraw, assets: getAiAssets, draw: requestAiDraw, reload: loadAiAssets };
  }
  initFunnySkill(studioHooks);
  initTtsStudio(studioHooks);
  initBrandingOverlay(studioHooks);
  initStudioPlus(studioHooks);
}
