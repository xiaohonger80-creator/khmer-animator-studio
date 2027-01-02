// Free-Tier AI Story Writer Router for Khmer Animator AI Studio.
// Supports genuinely free (no-credit-card) APIs with strong Khmer script & structured JSON output:
//   - Google Gemini API (aistudio.google.com/apikey) — best Khmer quality, free tier + auto model discovery/fallback
//   - Groq API (console.groq.com/keys) — ultra-fast free tier (OpenAI-compatible)
//   - OpenRouter (:free / openrouter/free) — single key access to dozens of free open-weight models
//   - GitHub Models — free with a GitHub account token
//   - Custom OpenAI-compatible endpoint (LM Studio, Ollama /v1, vLLM, etc.)
// Reuses existing `geminiKey` / `openaiKey` saved for AI Draw or env vars so users only enter a key once!
import { PLACES, TIMES, WEATHERS, MOODS, EMOTIONS, PROPS, LOOKS, DOING, ROLES, CUTS, INDOOR_PLACES } from '../public/js/catalog.js';
import { analyzeKhmerName, analyzeDialogueForCharacter, alignLookWithGender } from '../public/js/khmer-identity.js';
import { storyPrompt } from '../public/js/prompt.js';
import { dbGetKv, dbSetKv } from './shared-db.js';
import { scopedKvKey } from './request-ctx.js';
import { encryptSecret, decryptSecret } from './secret-box.js';
import { storyGate } from './perf-scale.js';
import { STORY_BATCH_SIZE, MAX_STORY_SCENES, createBatchId, loadBatchState, saveBatchState, deleteBatchState, buildBatchHandoff } from './story-batches.js';

const KV_KEY = 'free_ai_story_config';

const PLACE_KEYS = Object.keys(PLACES);
const TIME_KEYS = Object.keys(TIMES);
const WEATHER_KEYS = Object.keys(WEATHERS);
const MOOD_KEYS = Object.keys(MOODS);
const CUT_KEYS = Object.keys(CUTS);
const DOING_KEYS = Object.keys(DOING);
const INDOOR_SET = INDOOR_PLACES;
const RIDE_SET = new Set(['motorbike', 'bicycle', 'car', 'tuktuk', 'truck', 'tractor', 'oxcart', 'row', 'motorboat', 'boat', 'bus']);

export const FREE_PROVIDERS = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini (Free Tier)',
    badge: 'ល្អបំផុតសម្រាប់ភាសាខ្មែរ',
    keyUrl: 'https://aistudio.google.com/apikey',
    defaultModel: 'gemini-2.5-flash',
    fallbackModels: ['gemini-2.5-flash-lite', 'gemini-3-flash-preview', 'gemini-flash-latest'],
    noCard: true,
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter (:free Models)',
    badge: 'ច្រើនម៉ូដែលឥតគិតថ្លៃ (Router)',
    keyUrl: 'https://openrouter.ai/keys',
    defaultModel: 'openrouter/free',
    fallbackModels: ['google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free'],
    noCard: true,
  },
  groq: {
    id: 'groq',
    name: 'Groq API (Free Tier)',
    badge: 'ល្បឿនលឿនបំផុត (LPU)',
    keyUrl: 'https://console.groq.com/keys',
    defaultModel: 'openai/gpt-oss-120b',
    fallbackModels: ['openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'llama-3.3-70b-versatile'],
    noCard: true,
  },
  github: {
    id: 'github',
    name: 'GitHub Models (Free)',
    badge: 'ប្រើ GitHub Token ឥតគិតថ្លៃ',
    keyUrl: 'https://github.com/settings/tokens',
    defaultModel: 'openai/gpt-4o-mini',
    fallbackModels: ['meta/llama-3.3-70b-instruct'],
    noCard: true,
  },
  custom: {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    badge: 'Ollama /v1 · LM Studio · vLLM',
    keyUrl: '',
    defaultModel: '',
    fallbackModels: [],
    noCard: true,
  },
};

const VALID_PROVIDER_IDS = new Set(['auto', ...Object.keys(FREE_PROVIDERS)]);

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};

async function readBody(req, limit = 1_500_000) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

const FREE_KEY_FIELDS = ['geminiKey', 'openrouterKey', 'groqKey', 'githubKey', 'customKey'];

function decryptField(v) {
  if (!v) return '';
  try { return String(decryptSecret(v) || ''); } catch { return ''; }
}

function loadConfig() {
  const saved = dbGetKv(scopedKvKey(KV_KEY)) || {};
  const drawCfg = dbGetKv(scopedKvKey('ai_assets_config')) || {};
  return {
    provider: VALID_PROVIDER_IDS.has(saved.provider) ? saved.provider : 'auto',
    geminiKey: decryptField(saved.geminiKey) || decryptField(drawCfg.geminiKey) || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
    geminiModel: saved.geminiModel || FREE_PROVIDERS.gemini.defaultModel,
    openrouterKey: decryptField(saved.openrouterKey) || process.env.OPENROUTER_API_KEY || '',
    openrouterModel: saved.openrouterModel || FREE_PROVIDERS.openrouter.defaultModel,
    groqKey: decryptField(saved.groqKey) || process.env.GROQ_API_KEY || '',
    groqModel: saved.groqModel || FREE_PROVIDERS.groq.defaultModel,
    githubKey: decryptField(saved.githubKey) || process.env.GITHUB_TOKEN || '',
    githubModel: saved.githubModel || FREE_PROVIDERS.github.defaultModel,
    customBaseUrl: saved.customBaseUrl || process.env.FREE_AI_BASE_URL || 'http://127.0.0.1:11434/v1',
    customKey: decryptField(saved.customKey) || process.env.FREE_AI_API_KEY || '',
    customModel: saved.customModel || '',
  };
}

function publicConfig(cfg) {
  return {
    provider: cfg.provider,
    geminiModel: cfg.geminiModel,
    openrouterModel: cfg.openrouterModel,
    groqModel: cfg.groqModel,
    githubModel: cfg.githubModel,
    customBaseUrl: cfg.customBaseUrl,
    customModel: cfg.customModel,
    hasKey: {
      gemini: Boolean(cfg.geminiKey),
      openrouter: Boolean(cfg.openrouterKey),
      groq: Boolean(cfg.groqKey),
      github: Boolean(cfg.githubKey),
      custom: Boolean(cfg.customModel && cfg.customBaseUrl),
    },
    providers: Object.values(FREE_PROVIDERS),
  };
}

function saveConfig(patch = {}) {
  const key = scopedKvKey(KV_KEY);
  const prev = dbGetKv(key) || {};
  const next = { ...prev };
  if (VALID_PROVIDER_IDS.has(patch.provider)) next.provider = patch.provider;
  for (const f of ['geminiModel', 'openrouterModel', 'groqModel', 'githubModel', 'customBaseUrl', 'customModel']) {
    if (typeof patch[f] === 'string') next[f] = patch[f].trim().slice(0, 240);
  }
  for (const k of FREE_KEY_FIELDS) {
    if (patch[k] === '__CLEAR__') next[k] = '';
    else if (typeof patch[k] === 'string' && patch[k].trim()) next[k] = encryptSecret(patch[k].trim().slice(0, 400));
    else if (typeof prev[k] === 'string' && prev[k]) next[k] = encryptSecret(decryptField(prev[k]));
  }
  dbSetKv(key, next);
  return loadConfig();
}

// ---------- Live Free Model Discovery ----------
export async function listLiveModels(provider, cfg = loadConfig()) {
  if (provider === 'gemini') {
    const key = cfg.geminiKey;
    if (!key) return [FREE_PROVIDERS.gemini.defaultModel, ...FREE_PROVIDERS.gemini.fallbackModels];
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) throw new Error(`Gemini models HTTP ${r.status}`);
    const j = await r.json();
    const list = (j.models || [])
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(id => /^(gemini|gemma)/i.test(id) && !/embedding|imagen|tts|veo|audio|live|robotics/i.test(id));
    list.sort((a, b) => {
      const score = id => (/flash-lite/i.test(id) ? 3 : /flash/i.test(id) ? 4 : /gemma/i.test(id) ? 2 : 1);
      return score(b) - score(a) || b.localeCompare(a);
    });
    return list.slice(0, 24);
  }

  if (provider === 'openrouter') {
    const r = await fetch('https://openrouter.ai/api/v1/models', { signal: AbortSignal.timeout(10_000) });
    if (!r.ok) throw new Error(`OpenRouter models HTTP ${r.status}`);
    const j = await r.json();
    const free = (j.data || [])
      .filter(m => m?.id && Number(m.pricing?.prompt ?? 1) === 0 && Number(m.pricing?.completion ?? 1) === 0 && !/lyria|music|tts|audio|whisper|embed|imagen|veo/i.test(m.id))
      .map(m => m.id);
    free.sort((a, b) => {
      const rank = id => (/^google\/gemma/i.test(id) ? 4 : /^qwen\//i.test(id) ? 3 : /deepseek|llama/i.test(id) ? 2 : 1);
      return rank(b) - rank(a) || a.localeCompare(b);
    });
    return ['openrouter/free', ...free.filter(x => x !== 'openrouter/free')].slice(0, 30);
  }

  if (provider === 'groq') {
    if (!cfg.groqKey) return [FREE_PROVIDERS.groq.defaultModel, ...FREE_PROVIDERS.groq.fallbackModels];
    const r = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${cfg.groqKey}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) throw new Error(`Groq models HTTP ${r.status}`);
    const j = await r.json();
    const list = (j.data || [])
      .map(m => m.id)
      .filter(id => id && !/whisper|tts|guard|playai|orpheus|embed/i.test(id));
    list.sort((a, b) => {
      const rank = id => (/gpt-oss-120b/i.test(id) ? 5 : /qwen/i.test(id) ? 4 : /gpt-oss-20b/i.test(id) ? 3 : /llama.*70b/i.test(id) ? 2 : 1);
      return rank(b) - rank(a) || a.localeCompare(b);
    });
    return list.slice(0, 24);
  }

  if (provider === 'github') {
    return [FREE_PROVIDERS.github.defaultModel, ...FREE_PROVIDERS.github.fallbackModels];
  }
  return cfg.customModel ? [cfg.customModel] : [];
}

// ---------- Robust JSON Extraction & Khmer Story Schema Repair ----------
export function extractJsonLoose(rawText) {
  let s = String(rawText || '').trim();
  // Strip <think>...</think> reasoning blocks emitted by some free reasoning models
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  // Strip markdown code fences
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('AI មិនបានឆ្លើយជាទម្រង់ JSON ទេ។');
  let body = s.slice(a, b + 1);
  try {
    return JSON.parse(body);
  } catch {
    // Repair common trailing commas before ] or }
    body = body.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(body);
  }
}

const cleanKh = s => String(s || '')
  .normalize('NFC')
  .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
  .replace(/\u17D2{2,}/g, '\u17D2')
  .replace(/[“”"`]+/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const pickEnum = (val, list, fallback) => {
  const s = String(val || '').trim().toLowerCase();
  if (list.includes(s)) return s;
  const hit = list.find(k => k.toLowerCase() === s);
  return hit || fallback;
};

export function normalizeStoryJson(raw, previous = null) {
  if (!raw || typeof raw !== 'object') throw new Error('ទិន្នន័យរឿងមិនត្រឹមត្រូវ');
  const notes = [];
  const baseCast = previous?.cast || null;

  // 1. Normalize cast (ensure role 'h' ALWAYS exists!)
  const inCast = Array.isArray(raw.cast) ? raw.cast : [];
  const castOut = [];
  const usedRoles = new Set();
  for (const c of inCast) {
    if (!c || typeof c !== 'object') continue;
    let role = String(c.role || '').trim().toLowerCase();
    if (!ROLES.includes(role)) {
      role = ROLES.find(r => !usedRoles.has(r) && !baseCast?.[r]) || 'x';
      notes.push('role_mapped');
    }
    if (usedRoles.has(role)) continue;
    usedRoles.add(role);
    const gender = c.gender === 'f' ? 'f' : 'm';
    const look = pickEnum(c.look, LOOKS, gender === 'f' ? 'girl' : 'boy');
    castOut.push({
      role,
      name_km: cleanKh(c.name_km || c.name?.km || c.name || 'តួអង្គ').slice(0, 40) || 'តួអង្គ',
      name_en: String(c.name_en || c.name?.en || c.name || 'Character').trim().slice(0, 40) || 'Character',
      gender,
      look,
    });
  }
  if (!castOut.some(c => c.role === 'h') && !baseCast?.h) {
    castOut.unshift({ role: 'h', name_km: 'សុភា', name_en: 'Sophea', gender: 'f', look: 'girl' });
    notes.push('hero_added');
  }
  const allRoles = new Set([...castOut.map(c => c.role), ...Object.keys(baseCast || {})]);

  // 2. Normalize scenes & beats strictly against catalog enums (up to 600 scenes / 120 beats; report any truncation explicitly!)
  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
  if (!rawScenes.length) throw new Error('AI មិនបានបង្កើតឈុត (scenes) ណាមួយទេ។');
  const truncations = [];
  if (rawScenes.length > MAX_STORY_SCENES) {
    truncations.push({ field: 'scenes', kept: MAX_STORY_SCENES, dropped: rawScenes.length - MAX_STORY_SCENES, total: rawScenes.length });
    notes.push(`scenes_truncated:${rawScenes.length}->${MAX_STORY_SCENES}`);
  }
  const scenesOut = rawScenes.slice(0, MAX_STORY_SCENES).map((s, idx) => {
    const rawBeats = Array.isArray(s?.beats) ? s.beats : [];
    if (rawBeats.length > 120) {
      truncations.push({ scene: idx + 1, field: 'beats', kept: 120, dropped: rawBeats.length - 120, total: rawBeats.length });
      notes.push(`scene_${idx + 1}_beats_truncated:${rawBeats.length}->120`);
    }
    const beats = rawBeats.slice(0, 120).map(b => {
      let who = String(b?.who || 'n').trim().toLowerCase();
      if (who !== 'n' && !allRoles.has(who)) who = 'n';
      let km = cleanKh(b?.km || b?.khmer || b?.line_km || '');
      if (km && !/[។!?៕…]$/.test(km)) km += '។';
      const en = String(b?.en || b?.english || b?.line || '').trim().slice(0, 400);
      const rawActs = Array.isArray(b?.actions) ? b.actions : [];
      const actions = rawActs.filter(a => a && allRoles.has(String(a.role || '').toLowerCase())).map(a => {
        const role = String(a.role).toLowerCase();
        const actRaw = String(a.action || 'idle').trim().toLowerCase();
        const action = DOING_KEYS.includes(actRaw) ? actRaw : 'talk';
        const emotion = pickEnum(a.emotion || a.emo, EMOTIONS, 'neutral');
        const mv = a.move_to;
        const move_to = (mv !== null && mv !== undefined && Number.isFinite(Number(mv)))
          ? Math.max(-1.6, Math.min(1.6, Number(mv)))
          : null;
        return { role, action, move_to, emotion };
      });
      if (!actions.length && who !== 'n') {
        actions.push({ role: who, action: 'talk', move_to: null, emotion: 'neutral' });
      }
      return { who, km: km.slice(0, 400), en, actions };
    }).filter(b => b.km || b.en);

    if (!beats.length) return null;

    // Ensure every speaking/acting role is present in scene.actors
    const actors = [];
    const seenActors = new Set();
    for (const a of Array.isArray(s?.actors) ? s.actors : []) {
      const r = String(a?.role || '').toLowerCase();
      if (!allRoles.has(r) || seenActors.has(r) || actors.length >= 5) continue;
      seenActors.add(r);
      const x = Number.isFinite(Number(a.x)) ? Math.max(-1.4, Math.min(1.4, Number(a.x))) : (-0.5 + actors.length * 0.45);
      actors.push({ role: r, x });
    }
    for (const b of beats) {
      for (const r of [b.who, ...b.actions.map(a => a.role)]) {
        if (allRoles.has(r) && !seenActors.has(r) && actors.length < 5) {
          seenActors.add(r);
          actors.push({ role: r, x: Math.max(-0.9, Math.min(0.9, -0.45 + actors.length * 0.42)) });
        }
      }
    }

    let place = pickEnum(s?.place, PLACE_KEYS, 'village');
    const usedActs = beats.flatMap(b => b.actions.map(a => a.action));
    if (INDOOR_SET.has(place) && usedActs.some(a => a === 'row' || a === 'motorboat' || a === 'boat')) place = 'river';
    else if (INDOOR_SET.has(place) && usedActs.some(a => RIDE_SET.has(a))) place = 'road';

    const props = (Array.isArray(s?.props) ? s.props : [])
      .map(p => ({ name: String(p?.name || p || '').trim().toLowerCase(), x: Number.isFinite(Number(p?.x)) ? Math.max(-1, Math.min(1, Number(p.x))) : 0.68 }))
      .filter(p => PROPS.includes(p.name))
      .slice(0, 4);

    return {
      title_km: cleanKh(s?.title_km || s?.title?.km || `ឈុតទី ${idx + 1}`).slice(0, 80) || `ឈុតទី ${idx + 1}`,
      title_en: String(s?.title_en || s?.title?.en || `Scene ${idx + 1}`).trim().slice(0, 80),
      place,
      time: pickEnum(s?.time, TIME_KEYS, 'day'),
      weather: pickEnum(s?.weather, WEATHER_KEYS, 'clear'),
      mood: pickEnum(s?.mood, MOOD_KEYS, 'calm'),
      cut: pickEnum(s?.cut, CUT_KEYS, idx === 0 ? 'iris' : 'cut'),
      actors,
      props,
      growth_start: Number.isFinite(Number(s?.growth_start)) ? Math.max(0, Math.min(1, Number(s.growth_start))) : 0.4,
      growth_end: Number.isFinite(Number(s?.growth_end)) ? Math.max(0, Math.min(1, Number(s.growth_end))) : 0.7,
      beats,
    };
  }).filter(Boolean);

  if (!scenesOut.length) throw new Error('AI មិនបានបង្កើតប្រយោគនិយាយត្រឹមត្រូវទេ។');

  // Guard character age & gender consistency: analyze ALL dialogue sentences FIRST, then distinguish names (e.g. តារា) from age titles (e.g. តា)
  const flatBeats = scenesOut.flatMap(s => s.beats.map(b => ({
    who: b.who,
    name: castOut.find(x => x.role === b.who)?.name_km || '',
    text: b.km || '',
    isDialogue: b.who !== 'n',
  })));
  for (const c of castOut) {
    const dlg = analyzeDialogueForCharacter({ name: c.name_km, role: c.role, beats: flatBeats });
    const nameInfo = analyzeKhmerName(c.name_km, c.name_en);
    // Priority: dialogue polite particle (ចាស/បាទ) > unmistakable Khmer name gender (ពិសី=f, ពិសិដ្ឋ=m) > AI output
    if (dlg.gender) c.gender = dlg.gender;
    else if (nameInfo.gender) c.gender = nameInfo.gender;

    if (dlg.roleHint === 'singer' || nameInfo.isCelebrity) {
      if (c.look !== 'singer') { c.look = 'singer'; notes.push('cast_role_fixed'); }
      continue;
    }
    if (nameInfo.isBossOrOfficial) {
      if (['kid', 'kidf'].includes(c.look)) { c.look = c.gender === 'f' ? 'officef' : 'office'; notes.push('cast_role_fixed'); }
      const alignedBoss = alignLookWithGender(c.look, c.gender);
      if (alignedBoss !== c.look) { c.look = alignedBoss; notes.push('cast_gender_fixed'); }
      continue;
    }
    // Dialogue-backed age overrides name collisions (e.g. តារា speaking to តា is young/boy, NOT grandpa!)
    if (dlg.ageHint === 'child' || dlg.ageHint === 'young') {
      const preferChild = dlg.ageHint === 'child' || nameInfo.isChild;
      if (['grandma', 'grandma2', 'grandpa', 'grandpa2', 'mother', 'father', 'woman', 'man'].includes(c.look)) {
        c.look = preferChild ? (c.gender === 'f' ? 'kidf' : 'kid') : (c.gender === 'f' ? 'girl' : 'boy');
        notes.push('cast_young_fixed');
      } else {
        const aligned = alignLookWithGender(c.look, c.gender);
        if (aligned !== c.look) { c.look = aligned; notes.push('cast_gender_fixed'); }
      }
      continue;
    }
    if (dlg.ageHint === 'elder' || nameInfo.isElderF || nameInfo.isElderM) {
      if (dlg.ageHint === 'elder' ? c.gender === 'f' : nameInfo.isElderF) {
        if (!['grandma', 'grandma2'].includes(c.look)) { c.look = 'grandma'; c.gender = 'f'; notes.push('cast_elder_f_fixed'); }
      } else {
        if (!['grandpa', 'grandpa2'].includes(c.look)) { c.look = 'grandpa'; c.gender = 'm'; notes.push('cast_elder_m_fixed'); }
      }
      continue;
    }
    if (dlg.ageHint === 'adult' || nameInfo.isAdult) {
      if (['kid', 'kidf', 'grandma', 'grandma2', 'grandpa', 'grandpa2'].includes(c.look)) {
        c.look = c.gender === 'f'
          ? (['ម៉ាក់', 'ម៉ែ', 'ម្តាយ', 'ម្ដាយ', 'អ្នកម្តាយ', 'អ្នកម្ដាយ', 'អ្នកម៉ាក់'].includes(nameInfo.title) ? 'mother' : 'woman')
          : (['ប៉ា', 'ពុក', 'ឪពុក', 'លោកប៉ា', 'លោកឪពុក'].includes(nameInfo.title) ? 'father' : 'man');
        notes.push('cast_adult_fixed');
      } else {
        const aligned = alignLookWithGender(c.look, c.gender);
        if (aligned !== c.look) { c.look = aligned; notes.push('cast_gender_fixed'); }
      }
      continue;
    }
    if (nameInfo.isYoung) {
      if (['grandma', 'grandma2', 'grandpa', 'grandpa2', 'mother', 'father', 'woman', 'man'].includes(c.look)) {
        c.look = nameInfo.isChild ? (c.gender === 'f' ? 'kidf' : 'kid') : (c.gender === 'f' ? 'girl' : 'boy');
        notes.push('cast_young_fixed');
      } else {
        const aligned = alignLookWithGender(c.look, c.gender);
        if (aligned !== c.look) { c.look = aligned; notes.push('cast_gender_fixed'); }
      }
      continue;
    }
    // Universal gender-to-look guard for ALL adult/uniform/worker/delivery roles (e.g. ពិសី + delivery -> sportyf!)
    const alignedLook = alignLookWithGender(c.look, c.gender);
    if (alignedLook !== c.look) {
      c.look = alignedLook;
      notes.push('cast_gender_fixed');
    }
  }

  return {
    story: {
      title_km: cleanKh(raw.title_km || raw.title?.km || 'រឿងថ្មី').slice(0, 80) || 'រឿងថ្មី',
      title_en: String(raw.title_en || raw.title?.en || 'Khmer Story').trim().slice(0, 80) || 'Khmer Story',
      cast: castOut,
      scenes: scenesOut,
    },
    repairedNotes: [...new Set(notes)],
    truncations,
  };
}

// ---------- Provider Callers ----------
const SYSTEM_BRIEF = 'You are an expert Cambodian Khmer screenwriter for 2D animated films. Write natural, warm, expressive everyday spoken Khmer script (no English mixed inside Khmer lines). Strictly match Cambodian character name gender to both `gender` and `look` (e.g. ពិសី/Pisey, បុប្ផា, ស្រីមុំ, ម៉ាលី, សុជាតា, ធីតា, កល្យាណ, ដាវី = gender "f" with female look like girl/girl2/sportyf/woman/woman2/officef; ពិសិដ្ឋ/Piseth, វីរៈ, ដារ៉ា, វិសាល, សុវណ្ណ, សំណាង = gender "m" with male look like boy/sporty/man/delivery/worker/office). Always return strictly valid JSON matching the exact schema requested, with NO markdown fences and NO commentary.';

async function callGemini({ cfg, prompt, modelOverride }) {
  const key = cfg.geminiKey;
  if (!key) throw new Error('មិនទាន់មាន Google Gemini API Key (សូមយកឥតគិតថ្លៃនៅ aistudio.google.com/apikey)');
  const candidates = [...new Set([modelOverride || cfg.geminiModel, ...FREE_PROVIDERS.gemini.fallbackModels].filter(Boolean))];
  let lastErr;
  for (const model of candidates) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_BRIEF }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.75,
          responseMimeType: 'application/json',
          maxOutputTokens: 16384,
        },
      }),
      signal: AbortSignal.timeout(90_000),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      if (!text) throw new Error('Gemini មិនបានឆ្លើយអត្ថបទមកទេ។');
      return { text, modelUsed: model };
    }
    const msg = j.error?.message || `Gemini HTTP ${r.status}`;
    lastErr = new Error(msg);
    if (r.status === 404 || /not found|deprecated|retired|no longer available/i.test(msg)) continue;
    throw lastErr;
  }
  throw lastErr || new Error('Gemini failed');
}

async function callOpenAiCompat({ baseUrl, apiKey, model, fallbackModels = [], prompt, extraHeaders = {}, providerLabel }) {
  if (!apiKey && !/localhost|127\.0\.0\.1/i.test(baseUrl)) {
    throw new Error(`មិនទាន់មាន ${providerLabel} API Key`);
  }
  const url = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const candidates = [...new Set([model, ...fallbackModels].filter(Boolean))];
  let lastErr;
  for (const m of candidates) {
    const headers = { 'Content-Type': 'application/json', ...extraHeaders };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const body = {
      model: m,
      messages: [
        { role: 'system', content: SYSTEM_BRIEF },
        { role: 'user', content: prompt },
      ],
      temperature: 0.75,
      response_format: { type: 'json_object' },
      max_tokens: 12000,
    };
    let r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(100_000) });
    if (!r.ok && r.status === 400) {
      // Some free models reject response_format: json_object — retry cleanly relying on system prompt
      delete body.response_format;
      r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(100_000) });
    }
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      const text = j.choices?.[0]?.message?.content || '';
      if (!text) throw new Error(`${providerLabel} មិនបានឆ្លើយអត្ថបទមកទេ។`);
      return { text, modelUsed: j.model || m };
    }
    const msg = j.error?.message || j.message || `${providerLabel} HTTP ${r.status}`;
    lastErr = new Error(msg);
    if (r.status === 404 || r.status === 429 || /decommissioned|not found|unavailable|rate.?limit/i.test(msg)) continue;
    throw lastErr;
  }
  throw lastErr || new Error(`${providerLabel} failed`);
}

function pickAutoProvider(cfg) {
  if (cfg.geminiKey) return 'gemini';
  if (cfg.openrouterKey) return 'openrouter';
  if (cfg.groqKey) return 'groq';
  if (cfg.githubKey) return 'github';
  if (cfg.customModel && cfg.customBaseUrl) return 'custom';
  return null;
}

export async function generateFreeAiStory({ idea, scenes = 8, previous = null, provider = null, model = null, batchId = null, _callOverride = null }) {
  const cfg = loadConfig();
  const chosen = (!provider || provider === 'auto')
    ? (cfg.provider === 'auto' ? pickAutoProvider(cfg) : cfg.provider)
    : provider;
  if (!_callOverride && (!chosen || !FREE_PROVIDERS[chosen])) {
    const err = new Error('មិនទាន់បានបញ្ចូល Free AI API Key ទេ។ សូមជ្រើស Google Gemini, OpenRouter ឬ Groq ហើយបិទភ្ជាប់ Key ឥតគិតថ្លៃ។');
    err.statusCode = 400;
    throw err;
  }

  const totalTarget = Math.max(4, Math.min(MAX_STORY_SCENES, Number(scenes) || 8));
  const runOneCall = async prompt => {
    if (_callOverride) return _callOverride(prompt);
    if (chosen === 'gemini') return callGemini({ cfg, prompt, modelOverride: model });
    if (chosen === 'openrouter') return callOpenAiCompat({
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: cfg.openrouterKey,
      model: model || cfg.openrouterModel || FREE_PROVIDERS.openrouter.defaultModel,
      fallbackModels: FREE_PROVIDERS.openrouter.fallbackModels,
      prompt,
      extraHeaders: { 'X-Title': 'Khmer Animator AI Studio' },
      providerLabel: 'OpenRouter Free',
    });
    if (chosen === 'groq') return callOpenAiCompat({
      baseUrl: 'https://api.groq.com/openai/v1',
      apiKey: cfg.groqKey,
      model: model || cfg.groqModel || FREE_PROVIDERS.groq.defaultModel,
      fallbackModels: FREE_PROVIDERS.groq.fallbackModels,
      prompt,
      providerLabel: 'Groq Free',
    });
    if (chosen === 'github') return callOpenAiCompat({
      baseUrl: 'https://models.github.ai/inference',
      apiKey: cfg.githubKey,
      model: model || cfg.githubModel || FREE_PROVIDERS.github.defaultModel,
      fallbackModels: FREE_PROVIDERS.github.fallbackModels,
      prompt,
      providerLabel: 'GitHub Models',
    });
    return callOpenAiCompat({
      baseUrl: cfg.customBaseUrl,
      apiKey: cfg.customKey,
      model: model || cfg.customModel,
      prompt,
      providerLabel: 'Custom OpenAI-Compatible',
    });
  };

  // Short stories (<= 10 scenes) run in a single call; longer stories run in ~10-scene batches with checkpoint/resume!
  const useBatches = totalTarget > STORY_BATCH_SIZE || Boolean(batchId);
  const activeBatchId = useBatches ? (batchId || createBatchId('freeai')) : null;
  const resumed = activeBatchId ? loadBatchState(activeBatchId) : null;
  let accScenes = resumed ? [...resumed.scenes] : [];
  let accCast = resumed?.cast || [];
  let titleKm = resumed?.title_km || '';
  let titleEn = resumed?.title_en || '';
  let modelUsed = resumed?.modelUsed || '';
  const allNotes = new Set(resumed?.repairedNotes || []);
  const allTruncs = [...(resumed?.truncations || [])];
  const totalBatches = Math.ceil(totalTarget / STORY_BATCH_SIZE);
  let completedBatches = resumed?.completedBatches || 0;

  while (accScenes.length < totalTarget) {
    const remaining = totalTarget - accScenes.length;
    const chunkSize = Math.min(STORY_BATCH_SIZE, remaining);
    const handoffPrev = accScenes.length
      ? buildBatchHandoff({ titleKm, titleEn, cast: accCast, scenes: accScenes })
      : previous;
    const basePrompt = storyPrompt({ idea: String(idea || '').slice(0, 3000), scenes: chunkSize, previous: handoffPrev });
    const batchNote = accScenes.length
      ? `\n\nBATCH CONTINUATION (${completedBatches + 1}/${totalBatches}): Already written summary: ${handoffPrev.batchSummary}. Last lines: ${(handoffPrev.lastLines || []).join(' | ')}. Continue the SAME conflict seamlessly without repeating scenes.`
      : '';
    let out;
    try {
      out = await runOneCall(basePrompt + batchNote);
    } catch (err) {
      if (activeBatchId && accScenes.length) {
        err.batchId = activeBatchId;
        err.completedBatches = completedBatches;
        err.totalBatches = totalBatches;
        err.savedScenes = accScenes.length;
      }
      throw err;
    }
    modelUsed = out.modelUsed || modelUsed;
    const parsed = extractJsonLoose(out.text);
    const norm = normalizeStoryJson(parsed, handoffPrev);
    if (!titleKm) titleKm = norm.story.title_km;
    if (!titleEn) titleEn = norm.story.title_en;
    if (!accCast.length) accCast = norm.story.cast;
    else {
      for (const c of norm.story.cast) if (!accCast.some(x => x.role === c.role)) accCast.push(c);
    }
    accScenes.push(...norm.story.scenes.slice(0, remaining));
    completedBatches++;
    for (const n of norm.repairedNotes) allNotes.add(n);
    allTruncs.push(...(norm.truncations || []));
    if (activeBatchId) {
      saveBatchState(activeBatchId, {
        title_km: titleKm, title_en: titleEn, cast: accCast, scenes: accScenes,
        completedBatches, totalBatches, targetScenes: totalTarget, modelUsed,
        repairedNotes: [...allNotes], truncations: allTruncs,
      });
    }
    if (!useBatches) break;
  }

  if (activeBatchId) deleteBatchState(activeBatchId);
  return {
    story: { title_km: titleKm || 'រឿងថ្មី', title_en: titleEn || 'Khmer Story', cast: accCast, scenes: accScenes },
    providerUsed: chosen || 'custom',
    modelUsed,
    repairedNotes: [...allNotes],
    truncations: allTruncs,
    ...(activeBatchId ? { batchId: activeBatchId, completedBatches, totalBatches } : {}),
  };
}

// ---------- HTTP Router ----------
export async function handleFreeAiStory(req, res, p, url) {
  if (!p.startsWith('/api/free-ai')) return false;
  try {
    if (req.method === 'GET' && p === '/api/free-ai/config') {
      return json(res, 200, publicConfig(loadConfig())), true;
    }
    if (req.method === 'POST' && p === '/api/free-ai/config') {
      const b = await readBody(req);
      return json(res, 200, { ok: true, ...publicConfig(saveConfig(b)) }), true;
    }
    if (req.method === 'GET' && p === '/api/free-ai/models') {
      const provider = String(url?.searchParams?.get('provider') || 'gemini').toLowerCase();
      if (!FREE_PROVIDERS[provider]) return json(res, 400, { error: 'Unknown provider' }), true;
      const models = await listLiveModels(provider);
      return json(res, 200, { provider, models }), true;
    }
    if (req.method === 'POST' && p === '/api/free-ai/story') {
      const b = await readBody(req, 3_000_000);
      const out = await storyGate.run(() => generateFreeAiStory({
        idea: b.idea,
        scenes: b.scenes,
        previous: b.previous || null,
        provider: b.provider || null,
        model: b.model || null,
        batchId: b.batchId || null,
      }));
      return json(res, 200, out), true;
    }
    return json(res, 405, { error: 'method' }), true;
  } catch (e) {
    console.error('[free-ai]', e.message || e);
    return json(res, e.statusCode || 502, {
      error: e.message || 'Free AI story error',
      ...(e.batchId ? { batchId: e.batchId, completedBatches: e.completedBatches, totalBatches: e.totalBatches, savedScenes: e.savedScenes } : {}),
    }), true;
  }
}
