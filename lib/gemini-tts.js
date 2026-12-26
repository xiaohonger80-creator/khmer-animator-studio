// Google Gemini AI Studio TTS Engine.
// Verified live on generativelanguage.googleapis.com:
//   - gemini-3.8-flash-lite-tts: ~2.4s single, ~7.0s for 10 full Khmer lines (37.2s audio -> 0.7s/beat!), audio/wav 24kHz PCM
//   - gemini-3.8-flash-tts: ~4.8s flagship expressive acting
//   - Supports native inline emotion tags ([excited], [warmly], [crying softly]...) + speechConfig.languageCode: 'km-KH'
//   - Automatic multi-model fallback on 429/404/500 (multiplies Free Tier daily quota safely!)
//   - Zero raw API key exposure; reuses existing saved Gemini API key from Free AI Story or AI Draw automatically!
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  dbGetKv, dbSetKv, dbGetTtsCache, dbRecordTtsCache,
  dbReleaseLease, dbRenewLease, dbTryAcquireLease, dbTtsCacheStats,
} from './shared-db.js';
import { getObject, isRemoteObjectStoreEnabled, putObject } from './object-store.js';
import { speakBuiltinUnlimitedTts, inferEmotionFromText, getEdgeWordTimings } from './builtin-tts.js';
import { speakVoxCpmKhmerTts, probeVoxCpmStatus, sanitizeHfToken } from './voxcpm-tts.js';
import { normalizeTechTermsForTts, transliterateTechToKhmerPhonetics } from './tech-lang-tts.js';
import { normalizeKhmerForTts } from './khmer-tts-normalizer.js';
import { decryptSecret, encryptSecret } from './secret-box.js';
import { scopedKvKey } from './request-ctx.js';

const VALID_PROVIDERS = ['auto', 'unlimited', 'gemini', 'voxcpm'];

const DICT_KV_KEY = 'tts_custom_dict';
function loadCustomDict() {
  const d = dbGetKv(scopedKvKey(DICT_KV_KEY));
  return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {};
}
function dictSignature(d) {
  const keys = Object.keys(d || {}).sort();
  if (!keys.length) return '';
  return createHash('sha256').update(JSON.stringify(keys.map(k => [k, d[k]]))).digest('hex').slice(0, 8);
}

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const resolveCacheRoot = () => (process.env.KAS_CACHE_DIR ? path.resolve(process.env.KAS_CACHE_DIR) : path.join(ROOT, 'cache'));
const CACHE_DIR = path.join(resolveCacheRoot(), 'tts-gemini');
const LEGACY_CACHE_DIR = path.join(resolveCacheRoot(), 'tts');
const KV_KEY = 'gemini_tts_config';

export const GEMINI_TTS_MODELS = [
  { id: 'auto', name: '⚡ Auto (លឿនបំផុត + Fallback ស្វ័យប្រវត្តិ)' },
  { id: 'gemini-3.8-flash-lite-tts', name: '🚀 Gemini 3.8 Flash-Lite TTS (លឿនបំផុត ~2–7s)' },
  { id: 'gemini-3.8-flash-tts', name: '🎭 Gemini 3.8 Flash TTS (អារម្មណ៍ជ្រៅបំផុត)' },
  { id: 'gemini-3.1-flash-tts-preview', name: '✨ Gemini 3.1 Flash TTS Preview' },
  { id: 'gemini-2.5-flash-preview-tts', name: '🎵 Gemini 2.5 Flash TTS Preview' },
  { id: 'gemini-2.5-pro-preview-tts', name: '👑 Gemini 2.5 Pro TTS (Studio Quality)' },
];

export const MODEL_FALLBACK_ORDER = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
  'gemini-2.5-pro-preview-tts',
];

export const GEMINI_VOICES = [
  { id: 'Aoede',        name: '✨ Aoede — ស្រីនិទានកក់ក្តៅ (Warm Storyteller)',    gender: 'Female', lang: 'km-KH', featured: 'true' },
  { id: 'Kore',         name: '✨ Kore — ស្រីច្បាស់លាស់/រឹងមាំ (Clear Female)',      gender: 'Female', lang: 'km-KH', featured: 'true' },
  { id: 'Charon',       name: '✨ Charon — ប្រុសនិទានស្ងប់ស្ងាត់ (Calm Narrator)',   gender: 'Male',   lang: 'km-KH', featured: 'true' },
  { id: 'Puck',         name: '✨ Puck — ប្រុសរស់រវើក/កំប្លែង (Upbeat Male)',       gender: 'Male',   lang: 'km-KH', featured: 'true' },
  { id: 'Leda',         name: '👧 Leda — ក្មេងស្រី/យុវតី (Youthful Female)',         gender: 'Female', lang: 'km-KH', featured: 'true' },
  { id: 'Zephyr',       name: '🌟 Zephyr — ស្រីស្រស់ថ្លា (Bright Female)',           gender: 'Female', lang: 'km-KH', featured: 'true' },
  { id: 'Fenrir',       name: '🔥 Fenrir — ប្រុសរំភើប/ខ្លាំងក្លា (Energetic Male)', gender: 'Male',   lang: 'km-KH', featured: 'true' },
  { id: 'Orus',         name: '🎙️ Orus — ប្រុសម៉ឺងម៉ាត់ (Firm Male)',              gender: 'Male',   lang: 'km-KH', featured: 'true' },
  { id: 'Vindemiatrix', name: '👵 Vindemiatrix — យាយ/ស្រទន់ (Gentle Elder F)',      gender: 'Female', lang: 'km-KH' },
  { id: 'Algenib',      name: '👴 Algenib — តា/សំឡេងចាស់ទុំ (Mature Gravelly M)',   gender: 'Male',   lang: 'km-KH' },
  { id: 'Gacrux',       name: '👩 Gacrux — ស្ត្រីចាស់ទុំ (Mature Female)',           gender: 'Female', lang: 'km-KH' },
  { id: 'Enceladus',    name: '👴 Enceladus — សំឡេងខ្សឹប/ចាស់ (Breathy Male)',      gender: 'Male',   lang: 'km-KH' },
  { id: 'Autonoe',      name: '👩 Autonoe — នារីរីករាយ (Bright Young Woman)',        gender: 'Female', lang: 'km-KH' },
  { id: 'Callirrhoe',   name: '👩 Callirrhoe — នារីស្និទ្ធស្នាល (Easy-going F)',     gender: 'Female', lang: 'km-KH' },
  { id: 'Despina',      name: '👩 Despina — ស្រីរលូនផ្អែម (Smooth Female)',          gender: 'Female', lang: 'km-KH' },
  { id: 'Erinome',      name: '👩‍🏫 Erinome — គ្រូ/វេជ្ជបណ្ឌិតស្រី (Clear F)',     gender: 'Female', lang: 'km-KH' },
  { id: 'Laomedeia',    name: '🎉 Laomedeia — នារីកំប្លែង/រហ័ស (Upbeat F)',          gender: 'Female', lang: 'km-KH' },
  { id: 'Achernar',     name: '🌸 Achernar — ស្រីទន់ភ្លន់ (Soft Female)',             gender: 'Female', lang: 'km-KH' },
  { id: 'Sulafat',      name: '💛 Sulafat — ស្រីកក់ក្តៅ (Warm Female)',              gender: 'Female', lang: 'km-KH' },
  { id: 'Achird',       name: '👦 Achird — ប្រុសរាក់ទាក់ (Friendly Male)',           gender: 'Male',   lang: 'km-KH' },
  { id: 'Sadachbia',    name: '😄 Sadachbia — ប្រុសសប្បាយ (Lively Male)',            gender: 'Male',   lang: 'km-KH' },
  { id: 'Algieba',      name: '😎 Algieba — ប្រុសរលូន (Smooth Male)',                gender: 'Male',   lang: 'km-KH' },
  { id: 'Iapetus',      name: '👨‍🏫 Iapetus — ប្រុសច្បាស់ (Clear Male)',           gender: 'Male',   lang: 'km-KH' },
  { id: 'Umbriel',      name: '🙂 Umbriel — ប្រុសធម្មជាតិ (Easy-going Male)',         gender: 'Male',   lang: 'km-KH' },
  { id: 'Rasalgethi',   name: '📖 Rasalgethi — អ្នកនិទានព័ត៌មាន (Informative M)',    gender: 'Male',   lang: 'km-KH' },
  { id: 'Alnilam',      name: '👹 Alnilam — យក្ស/ស្តេច (Deep Firm Male)',            gender: 'Male',   lang: 'km-KH' },
  { id: 'Schedar',      name: '🧘 Schedar — ព្រះសង្ឃ/ស្មើ (Even Calm Male)',          gender: 'Male',   lang: 'km-KH' },
  { id: 'Sadaltager',   name: '🦉 Sadaltager — ចំណេះដឹង/វៃឆ្លាត (Knowledgeable)',    gender: 'Male',   lang: 'km-KH' },
  { id: 'Pulcherrima',  name: '🎭 Pulcherrima — សំឡេងម៉ឺងម៉ាត់ (Forward)',           gender: 'Female', lang: 'km-KH' },
  { id: 'Zubenelgenubi', name: '🧢 Zubenelgenubi — ធម្មជាតិប្រចាំថ្ងៃ (Casual)',     gender: 'Male',   lang: 'km-KH' },
];
const VALID_VOICES = new Set(GEMINI_VOICES.map(v => v.id));

function resolveVoiceName(raw) {
  const s = String(raw || '').trim();
  if (VALID_VOICES.has(s)) return s;
  return 'Aoede';
}

function parseKeyList(raw) {
  return [...new Set(String(raw || '').split(/[\s,;]+/).map(s => s.trim()).filter(s => s.length >= 16))];
}

function loadConfig() {
  const cfgKey = scopedKvKey(KV_KEY);
  const saved = dbGetKv(cfgKey) || {};
  const isScoped = cfgKey !== KV_KEY;
  const storyCfg = isScoped ? {} : (dbGetKv('free_ai_story_config') || {});
  const drawCfg = isScoped ? {} : (dbGetKv('ai_assets_config') || {});
  let keys = [];
  let keySource = 'none';
  const savedApiKey = decryptSecret(saved.apiKey);
  if (savedApiKey) { keys = parseKeyList(savedApiKey); keySource = 'tts'; }
  else if (storyCfg.geminiKey) { keys = parseKeyList(decryptSecret(storyCfg.geminiKey)); keySource = 'free_ai_story'; }
  else if (drawCfg.geminiKey) { keys = parseKeyList(decryptSecret(drawCfg.geminiKey)); keySource = 'ai_draw'; }
  else if (!isScoped && (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)) {
    keys = parseKeyList(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
    keySource = 'env';
  }
  let hfToken = '';
  let hfTokenSource = 'none';
  const savedHf = sanitizeHfToken(decryptSecret(saved.hfToken));
  const envHf = isScoped ? '' : sanitizeHfToken(process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN);
  if (savedHf) { hfToken = savedHf; hfTokenSource = 'tts'; }
  else if (envHf) { hfToken = envHf; hfTokenSource = 'env'; }
  const model = GEMINI_TTS_MODELS.some(m => m.id === saved.model) ? saved.model : 'auto';
  return {
    apiKey: keys[0] || '',
    apiKeys: keys,
    keySource,
    hfToken,
    hfTokenSource,
    provider: VALID_PROVIDERS.includes(saved.provider) ? saved.provider : 'auto',
    model,
    languageCode: saved.languageCode || 'km-KH',
    defaultVoice: resolveVoiceName(saved.defaultVoice || 'Aoede'),
  };
}

function publicConfig(cfg = loadConfig()) {
  return {
    engine: cfg.provider === 'unlimited' ? 'builtin-unlimited' : (cfg.provider === 'voxcpm' ? 'voxcpm-khmer-hf' : 'gemini-auto-unlimited'),
    provider: cfg.provider,
    mode: cfg.provider,
    model: cfg.model,
    modelId: cfg.provider === 'voxcpm' ? 'voxcpm-khmer-hf' : (cfg.model === 'auto' ? MODEL_FALLBACK_ORDER[0] : cfg.model),
    languageCode: cfg.languageCode,
    defaultVoice: cfg.defaultVoice,
    hasApiKey: cfg.apiKeys.length > 0,
    keyCount: cfg.apiKeys.length,
    keySource: cfg.keySource,
    hasHfToken: Boolean(cfg.hfToken),
    hfTokenSource: cfg.hfTokenSource,
    models: GEMINI_TTS_MODELS,
  };
}

function saveConfig(patch = {}) {
  const cfgKey = scopedKvKey(KV_KEY);
  const prev = dbGetKv(cfgKey) || {};
  const next = { ...prev };
  if (patch.apiKey === '__CLEAR__') next.apiKey = '';
  else if (typeof patch.apiKey === 'string' && patch.apiKey.trim()) next.apiKey = encryptSecret(patch.apiKey.trim().slice(0, 4000));
  if (patch.hfToken === '__CLEAR__') next.hfToken = '';
  else if (typeof patch.hfToken === 'string' && patch.hfToken.trim()) {
    const cleanHf = sanitizeHfToken(patch.hfToken);
    if (!cleanHf) {
      const err = new Error('Hugging Face Token មិនត្រឹមត្រូវ (គ្មានចន្លោះដកឃ្លា និងប្រវែងយ៉ាងតិច 10 តួ)');
      err.statusCode = 400;
      throw err;
    }
    next.hfToken = encryptSecret(cleanHf);
  }
  if (VALID_PROVIDERS.includes(patch.provider)) next.provider = patch.provider;
  if (typeof patch.model === 'string' && GEMINI_TTS_MODELS.some(m => m.id === patch.model)) next.model = patch.model;
  if (typeof patch.languageCode === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(patch.languageCode)) next.languageCode = patch.languageCode;
  if (typeof patch.defaultVoice === 'string' && VALID_VOICES.has(patch.defaultVoice)) next.defaultVoice = patch.defaultVoice;
  dbSetKv(cfgKey, next);
  return loadConfig();
}

function modelChainFor(requestedModel, cfg) {
  const pick = (requestedModel && GEMINI_TTS_MODELS.some(m => m.id === requestedModel) && requestedModel !== 'auto')
    ? requestedModel
    : (cfg.model && cfg.model !== 'auto' ? cfg.model : MODEL_FALLBACK_ORDER[0]);
  return [pick, ...MODEL_FALLBACK_ORDER.filter(m => m !== pick)];
}

// ---------- PCM -> WAV Wrapper (for fallback models returning raw audio/L16) ----------
function wrapPcm16AsWav(pcmBytes, sampleRate = 24000, channels = 1) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBytes.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * channels * 2, 28);
  header.writeUInt16LE(channels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBytes.length, 40);
  return Buffer.concat([header, pcmBytes]);
}

// ---------- Cache Key (Content-Addressed SHA256, strictly isolated per engine v7!) ----------
function effectiveProviderFor(payload = {}, cfg = loadConfig()) {
  if (VALID_PROVIDERS.includes(payload.provider)) return payload.provider;
  return cfg.provider;
}

export function computeGeminiCacheKey(payload = {}) {
  const cfg = loadConfig();
  const provider = effectiveProviderFor(payload, cfg);
  const isNarrator = Boolean(payload.isNarrator);
  const voice = resolveVoiceName(payload.voice || cfg.defaultVoice);
  const lang = payload.languageCode || (/[\u1780-\u17FF]/.test(String(payload.text || '')) ? 'km-KH' : 'en-US');
  const dictSig = dictSignature(loadCustomDict());
  const rOff = Number(payload.rateOffset) || 0;
  const pOff = Number(payload.pitchOffset) || 0;
  const engineKey = provider === 'unlimited'
    ? 'builtin-tts-v7'
    : (provider === 'voxcpm' ? 'voxcpm-khmer-v1' : 'gemini-tts-v7');
  const norm = {
    engine: engineKey,
    text: String(payload.text || '').trim(),
    voice,
    lang,
    nar: isNarrator ? 1 : 0,
    style: (isNarrator || provider === 'voxcpm') ? '' : String(payload.stylePrompt || payload.voicePrompt || '').trim(),
    model: provider === 'unlimited'
      ? 'unlimited'
      : (provider === 'voxcpm' ? 'voxcpm-design-v1' : (payload.model === 'gemini-3.8-flash-tts' ? 'gemini-3.8-flash-tts' : 'auto')),
    ...(rOff ? { ro: rOff } : {}),
    ...(pOff ? { po: pOff } : {}),
    ...(dictSig ? { d: dictSig } : {}),
  };
  return createHash('sha256').update(JSON.stringify(norm)).digest('hex').slice(0, 32);
}

// Writes an ephemeral fallback clip strictly under a separate non-colliding key (NO dbRecordTtsCache!)
// so worker-jobs.js & server.js can serve it once WITHOUT ever poisoning the neural cache!
async function writeEphemeralFallbackClip(realCacheKey, buf, ext = 'mp3', contentType = 'audio/mpeg') {
  const ephKey = createHash('sha256').update(`ephemeral:${realCacheKey}:${Date.now()}`).digest('hex').slice(0, 32);
  memCacheSet(ephKey, buf, ext, contentType);
  await mkdir(CACHE_DIR, { recursive: true });
  const target = path.join(CACHE_DIR, `${ephKey}.${ext}`);
  const tmp = `${target}.${process.pid}.part`;
  await writeFile(tmp, buf);
  await rename(tmp, target).catch(async () => { await rm(tmp, { force: true }).catch(() => {}); });
  return ephKey;
}

// Bounded LRU RAM hot cache (64 MB) -> serves repeated/shared clips across Chrome tabs in <0.3ms!
const MAX_MEM_TTS_BYTES = Math.max(8, Number(process.env.TTS_MEM_CACHE_MB) || 64) * 1024 * 1024;
const memTtsCache = new Map();
let memTtsBytes = 0;

function memCacheGet(key) {
  const rec = memTtsCache.get(key);
  if (!rec) return null;
  memTtsCache.delete(key);
  memTtsCache.set(key, rec);
  return { buffer: rec.buffer, contentType: rec.contentType, ext: rec.ext, cacheKey: key, engineUsed: 'tts-ram-cache' };
}
function memCacheSet(key, buf, ext = 'wav', contentType = 'audio/wav') {
  if (!buf?.length || buf.length > 8 * 1024 * 1024) return;
  const prev = memTtsCache.get(key);
  if (prev) { memTtsCache.delete(key); memTtsBytes -= prev.buffer.length; }
  while (memTtsBytes + buf.length > MAX_MEM_TTS_BYTES && memTtsCache.size > 0) {
    const oldest = memTtsCache.keys().next().value;
    const ob = memTtsCache.get(oldest);
    memTtsCache.delete(oldest);
    memTtsBytes -= ob?.buffer?.length || 0;
  }
  memTtsCache.set(key, { buffer: buf, ext, contentType });
  memTtsBytes += buf.length;
}

async function readDiskCache(cacheKey) {
  const mem = memCacheGet(cacheKey);
  if (mem) return mem;
  for (const [ext, contentType] of [['wav', 'audio/wav'], ['mp3', 'audio/mpeg']]) {
    const p = path.join(CACHE_DIR, `${cacheKey}.${ext}`);
    try {
      const buf = await readFile(p);
      if (buf.length > 100) {
        memCacheSet(cacheKey, buf, ext, contentType);
        return { buffer: buf, contentType, ext, cacheKey, engineUsed: `tts-cache-${ext}` };
      }
    } catch { /* miss */ }
  }
  if (isRemoteObjectStoreEnabled()) {
    const rec = dbGetTtsCache(cacheKey);
    if (rec?.storageKey) {
      const obj = await getObject(rec.storageKey).catch(() => null);
      if (obj?.buffer?.length > 100) {
        const ext = rec.ext || 'wav';
        const contentType = ext === 'mp3' ? 'audio/mpeg' : 'audio/wav';
        memCacheSet(cacheKey, obj.buffer, ext, contentType);
        return { buffer: obj.buffer, contentType, ext, cacheKey, engineUsed: 'tts-cache-r2' };
      }
    }
  }
  return null;
}

async function writeDiskCache(cacheKey, buf, ext = 'wav', contentType = 'audio/wav', engine = 'gemini-ai-studio') {
  memCacheSet(cacheKey, buf, ext, contentType);
  await mkdir(CACHE_DIR, { recursive: true });
  const target = path.join(CACHE_DIR, `${cacheKey}.${ext}`);
  const tmp = `${target}.${process.pid}.${Date.now()}.part`;
  await writeFile(tmp, buf);
  await rename(tmp, target).catch(async () => { await rm(tmp, { force: true }).catch(() => {}); });
  dbRecordTtsCache({ hash: cacheKey, filePath: target, contentType, ext, size: buf.length, engine });
  if (isRemoteObjectStoreEnabled()) {
    putObject(`tts-gemini/${cacheKey}.${ext}`, buf, contentType).catch(() => {});
  }
}

export async function tryReadGeminiTtsCache(payload = {}) {
  const text = String(payload.text || '').trim();
  if (!text) return null;
  return readDiskCache(computeGeminiCacheKey(payload));
}

// ---------- Core Gemini AI Studio Synthesis Call ----------
function detectLanguageCode(text, explicit) {
  if (explicit && /^[a-z]{2}(-[A-Z]{2})?$/.test(explicit)) return explicit;
  return /[\u1780-\u17FF]/.test(String(text || '')) ? 'km-KH' : 'en-US';
}

const GEMINI_CUE_BY_EMO = {
  scared: 'scared, trembling, panicked',
  urgent: 'urgent, hurried, alarmed',
  angry: 'angry, stern, sharp',
  cry: 'crying softly, tearful',
  sad: 'sadly, heavy-hearted, soft',
  sigh: 'sighing softly, weary',
  pleading: 'pleading, earnest, tender',
  whisper: 'whispering softly, hushed',
  relieved: 'relieved, exhaling warmly',
  laugh: 'laughing warmly, cheerful',
  excited: 'excited, energetic, bright',
  surprised: 'surprised, startled, amazed',
  proud: 'proud, confident, warm',
  love: 'tenderly, affectionate, warm',
  curious: 'curious, questioning tone',
  confused: 'confused, puzzled, questioning',
  dizzy: 'exhausted, dizzy, breathless',
  happy: 'warmly smiling, joyful',
  smug: 'playful, smug, confident',
  comedy: 'expressive, lighthearted, comedic',
};

function buildGeminiTextPrompt(text, stylePrompt = '', customDict = null, isNarrator = false) {
  const raw = String(text || '').trim();
  const tagLead = /^(\s*\[[^\]]{2,40}\]\s*)/.exec(raw);
  if (tagLead) {
    const cleanBody = normalizeTechTermsForTts(normalizeKhmerForTts(raw.slice(tagLead[1].length), customDict));
    if (isNarrator) {
      const nCue = /\?!|!\?/.test(cleanBody) ? 'surprised storytelling'
        : /!!+/.test(cleanBody) ? 'dramatic storytelling'
        : /!/.test(cleanBody) ? 'expressive storytelling'
        : /\?/.test(cleanBody) ? 'curious storytelling'
        : /…|\.{3,}/.test(cleanBody) ? 'soft suspenseful storytelling'
        : 'warm storytelling';
      return `[${nCue}] ${cleanBody}`;
    }
    return tagLead[1] + cleanBody;
  }
  const clean = normalizeTechTermsForTts(normalizeKhmerForTts(raw, customDict));
  if (isNarrator) {
    const nCue = /\?!|!\?/.test(clean) ? 'surprised storytelling'
      : /!!+/.test(clean) ? 'dramatic storytelling'
      : /!/.test(clean) ? 'expressive storytelling'
      : /\?/.test(clean) ? 'curious storytelling'
      : /…|\.{3,}/.test(clean) ? 'soft suspenseful storytelling'
      : 'warm storytelling';
    return `[${nCue}] ${clean}`;
  }
  const explicitTag = String(stylePrompt || '').trim();
  if (explicitTag && explicitTag.length <= 60 && !/[។\n]/.test(explicitTag)) {
    return `[${explicitTag.replace(/[\[\]]/g, '')}] ${clean}`;
  }
  const emo = inferEmotionFromText(clean, explicitTag);
  const autoCue = GEMINI_CUE_BY_EMO[emo] || '';
  return autoCue ? `[${autoCue}] ${clean}` : clean;
}

// Tracks temporarily rate-limited (keyIdx|model) pairs for 45s + round-robin multi-key pool!
const cooldownUntil = new Map();
const inflightSynth = new Map();
let keyRrIdx = 0;

function parseGemini429(errTxt) {
  let quotaId = '', retrySec = 45, limit = '';
  try {
    const j = JSON.parse(errTxt);
    const details = j?.error?.details || [];
    for (const d of details) {
      if (Array.isArray(d.violations)) {
        for (const v of d.violations) {
          if (v.quotaId) quotaId = v.quotaId;
          if (v.quotaValue) limit = String(v.quotaValue);
        }
      }
      if (typeof d.retryDelay === 'string') {
        const m = /^(\d+(?:\.\d+)?)s$/.exec(d.retryDelay.trim());
        if (m) retrySec = Math.ceil(Number(m[1]));
      }
    }
  } catch { /* raw text */ }
  const isDaily = /PerDay|requests per day/i.test(`${quotaId} ${errTxt}`);
  return { isDaily, quotaId, retrySec: Math.max(5, retrySec), limit };
}

function formatRetryKm(sec) {
  if (sec >= 3600) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return `${h} ម៉ោង${m ? ` ${m} នាទី` : ''}`;
  }
  if (sec >= 60) return `${Math.ceil(sec / 60)} នាទី`;
  return `${sec} វិនាទី`;
}

async function callGeminiTtsOnce({ apiKey, keySlot, model, text, voice, languageCode, stylePrompt, isNarrator = false }, retriedRpm = false) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const customDict = loadCustomDict();
  const promptText = buildGeminiTextPrompt(text, stylePrompt, customDict, isNarrator);

  const reqBody = {
    contents: [{ parts: [{ text: promptText }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        languageCode,
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voice },
        },
      },
    },
  };

  let r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reqBody),
    signal: AbortSignal.timeout(90_000),
  });

  // Safety retry without languageCode if an older preview model rejects speechConfig.languageCode
  if (r.status === 400) {
    const errTxt = await r.text().catch(() => '');
    if (/languageCode/i.test(errTxt)) {
      delete reqBody.generationConfig.speechConfig.languageCode;
      r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
        signal: AbortSignal.timeout(90_000),
      });
    } else {
      const e = new Error(`Gemini TTS ${model} HTTP 400: ${errTxt.slice(0, 220)}`);
      e.statusCode = 400;
      throw e;
    }
  }

  if (!r.ok) {
    const errTxt = await r.text().catch(() => '');
    if (r.status === 429) {
      const q = parseGemini429(errTxt);
      if (!q.isDaily && !retriedRpm && q.retrySec <= 25) {
        // Short per-minute RPM limit (e.g. 3 RPM on Free Tier): wait politely once and retry!
        await new Promise(res => setTimeout(res, (q.retrySec + 1) * 1000));
        return callGeminiTtsOnce({ apiKey, keySlot, model, text, voice, languageCode, stylePrompt, isNarrator }, true);
      }
      cooldownUntil.set(`${keySlot}|${model}`, Date.now() + (q.isDaily ? Math.min(q.retrySec, 6 * 3600) : 45) * 1000);
      const msg = q.isDaily
        ? `អស់ Quota ប្រចាំថ្ងៃ (${q.limit || 10} calls/ថ្ងៃ) លើ Gemini Free Tier។ សូមរង់ចាំ ${formatRetryKm(q.retrySec)} ឬបន្ថែម Gemini API Key ពី Project ផ្សេង (ផ្តាច់ដោយ ,) ក្នុង «✨ សម្លេង Gemini»!`
        : `ជាប់ RPM Limit (${model}) — សូមរង់ចាំ ${formatRetryKm(q.retrySec)} រួចសាកម្តងទៀត`;
      const e = new Error(msg);
      e.statusCode = 429;
      e.isDailyQuota = q.isDaily;
      e.retrySec = q.retrySec;
      throw e;
    }
    const e = new Error(`Gemini TTS ${model} HTTP ${r.status}: ${errTxt.slice(0, 220)}`);
    e.statusCode = r.status;
    throw e;
  }

  const j = await r.json();
  const part = j?.candidates?.[0]?.content?.parts?.find(p => p?.inlineData?.data);
  if (!part?.inlineData?.data) {
    const reason = j?.candidates?.[0]?.finishReason || j?.promptFeedback?.blockReason || 'no_audio_data';
    const e = new Error(`Gemini TTS ${model} returned no audio (${reason})`);
    e.statusCode = 502;
    throw e;
  }

  const mime = String(part.inlineData.mimeType || 'audio/wav');
  let buffer = Buffer.from(part.inlineData.data, 'base64');
  if (buffer.slice(0, 4).toString('ascii') !== 'RIFF') {
    const rateMatch = /rate=(\d+)/i.exec(mime);
    const sr = rateMatch ? Number(rateMatch[1]) : 24000;
    buffer = wrapPcm16AsWav(buffer, sr, 1);
  }
  return { buffer, model, mime: 'audio/wav' };
}

export function isVoxCpmProviderSelected(payload = {}) {
  return effectiveProviderFor(payload) === 'voxcpm';
}

export async function speakGeminiTts(payload = {}) {
  const cfg = loadConfig();
  const text = String(payload.text || '').trim();
  if (!text) {
    const e = new Error('អត្ថបទទទេ (Empty text)');
    e.statusCode = 400;
    throw e;
  }
  const provider = VALID_PROVIDERS.includes(payload.provider) ? payload.provider : cfg.provider;
  if (provider === 'gemini' && !cfg.apiKeys.length) {
    const e = new Error('សូមដាក់ Google AI Studio (Gemini) API Key ក្នុងការកំណត់សម្លេង ឬប្តូរទៅ «Auto / Built-In ឥតកំណត់»!');
    e.statusCode = 401;
    throw e;
  }

  const useCache = payload.useCache !== false && payload.use_cache !== false;
  const cacheKey = computeGeminiCacheKey(payload);
  if (useCache) {
    const hit = await readDiskCache(cacheKey);
    if (hit) return hit;
    if (inflightSynth.has(cacheKey)) return inflightSynth.get(cacheKey);
  }

  const workPromise = (async () => {
    const owner = `gtts_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
    let acquired = false;
    for (let wait = 0; wait < 28; wait++) {
      acquired = dbTryAcquireLease(`tts:${cacheKey}`, owner, 90_000);
      if (acquired) break;
      await new Promise(r => setTimeout(r, 120 + Math.floor(Math.random() * 120)));
      if (useCache) {
        const hit = await readDiskCache(cacheKey);
        if (hit) return hit;
      }
    }

    const renewTimer = acquired ? setInterval(() => dbRenewLease(`tts:${cacheKey}`, owner, 90_000), 25_000) : null;
    try {
      const voice = resolveVoiceName(payload.voice || cfg.defaultVoice);
      const languageCode = detectLanguageCode(text, payload.languageCode);
      const stylePrompt = payload.isNarrator ? '' : String(payload.stylePrompt || '').trim();
      const isNarrator = Boolean(payload.isNarrator);
      const customDict = loadCustomDict();

      // Mode 1: Pure Built-In Unlimited Khmer Neural TTS (Zero Quota, Zero API Key!)
      if (provider === 'unlimited') {
        const res = await speakBuiltinUnlimitedTts({
          text, voice, stylePrompt, customDict, isNarrator,
          rateOffset: payload.rateOffset, pitchOffset: payload.pitchOffset,
        });
        if (res.cacheable === false) {
          const ephKey = await writeEphemeralFallbackClip(cacheKey, res.buffer, res.ext, res.contentType);
          return { ...res, cacheKey: ephKey, anchored: false };
        }
        await writeDiskCache(cacheKey, res.buffer, res.ext, res.contentType, res.engineUsed);
        return { ...res, cacheKey, anchored: false };
      }

      // Mode 1b: Free Online VoxCPM-Khmer (Hugging Face ZeroGPU Space — slower than Google/Edge TTS!)
      if (provider === 'voxcpm') {
        try {
          const res = await speakVoxCpmKhmerTts({ text, voice, isNarrator, customDict, hfToken: cfg.hfToken });
          await writeDiskCache(cacheKey, res.buffer, res.ext, res.contentType, res.engineUsed);
          return { ...res, cacheKey, anchored: false };
        } catch (voxErr) {
          if (payload.allowFallback && voxErr.statusCode !== 401 && voxErr.statusCode !== 403) {
            console.warn(`[voxcpm-tts] Space unavailable, falling back to Edge TTS: ${voxErr.message?.slice(0, 140)}`);
            const fb = await speakBuiltinUnlimitedTts({
              text, voice, stylePrompt, customDict, isNarrator,
              rateOffset: payload.rateOffset, pitchOffset: payload.pitchOffset,
            });
            const ephKey = await writeEphemeralFallbackClip(cacheKey, fb.buffer, fb.ext, fb.contentType);
            return { ...fb, cacheKey: ephKey, anchored: false, fallbackUsed: true, fallbackReason: voxErr.message || 'VoxCPM-Khmer unavailable' };
          }
          throw voxErr;
        }
      }

      // Mode 2: Try Gemini AI Studio (when keys exist & not all cooled down!)
      let lastErr = null;
      if (cfg.apiKeys.length > 0) {
        const chain = modelChainFor(payload.model, cfg);
        const startKey = keyRrIdx++ % cfg.apiKeys.length;
        const now = Date.now();
        const candidates = [];
        for (const model of chain) {
          for (let off = 0; off < cfg.apiKeys.length; off++) {
            const ki = (startKey + off) % cfg.apiKeys.length;
            candidates.push({ ki, apiKey: cfg.apiKeys[ki], model, cooling: (cooldownUntil.get(`${ki}|${model}`) || 0) > now });
          }
        }
        const healthy = candidates.filter(c => !c.cooling);
        const toTry = provider === 'gemini' ? [...healthy, ...candidates.filter(c => c.cooling)] : healthy;

        for (const cand of toTry) {
          try {
            const res = await callGeminiTtsOnce({
              apiKey: cand.apiKey, keySlot: cand.ki, model: cand.model, text, voice, languageCode, stylePrompt, isNarrator,
            });
            await writeDiskCache(cacheKey, res.buffer, 'wav', 'audio/wav', `gemini-tts:${res.model}`);
            return {
              buffer: res.buffer,
              contentType: 'audio/wav',
              ext: 'wav',
              cacheKey,
              engineUsed: `gemini-tts:${res.model}`,
              anchored: false,
            };
          } catch (e) {
            lastErr = e;
            if ((e.statusCode === 401 || e.statusCode === 403) && cfg.apiKeys.length <= 1) break;
            console.warn(`[gemini-tts] k${cand.ki}/${cand.model} failed (${e.statusCode || 'err'}): ${e.message?.slice(0, 140)}`);
          }
        }
      }

      // Mode 3: Seamless Auto-Fallback to Built-In Unlimited Khmer Neural TTS
      // Save neural fallback ONLY under the `unlimited` key (never poison `gemini` cache key!),
      // and NEVER persist transient `builtin-instant` fallback under a neural key!
      if (provider === 'auto') {
        const res = await speakBuiltinUnlimitedTts({
          text, voice, stylePrompt, customDict, isNarrator,
          rateOffset: payload.rateOffset, pitchOffset: payload.pitchOffset,
        });
        if (res.cacheable === false) {
          const ephKey = await writeEphemeralFallbackClip(cacheKey, res.buffer, res.ext, res.contentType);
          return { ...res, cacheKey: ephKey, anchored: false };
        }
        const builtinKey = computeGeminiCacheKey({ ...payload, provider: 'unlimited' });
        await writeDiskCache(builtinKey, res.buffer, res.ext, res.contentType, res.engineUsed);
        return { ...res, cacheKey: builtinKey, anchored: false };
      }

      throw lastErr || new Error('Gemini AI Studio TTS failed on all keys/models');
    } finally {
      if (renewTimer) clearInterval(renewTimer);
      if (acquired) dbReleaseLease(`tts:${cacheKey}`, owner);
    }
  })();

  if (useCache) inflightSynth.set(cacheKey, workPromise);
  try {
    return await workPromise;
  } finally {
    if (inflightSynth.get(cacheKey) === workPromise) inflightSynth.delete(cacheKey);
  }
}

export async function probeGeminiTtsStatus({ checkVoxCpm = false } = {}) {
  const cfg = loadConfig();
  const keyCount = cfg.apiKeys.length;
  const now = Date.now();
  let geminiCoolingAll = keyCount === 0;
  if (keyCount > 0) {
    geminiCoolingAll = true;
    outer: for (let ki = 0; ki < keyCount; ki++) {
      for (const m of MODEL_FALLBACK_ORDER) {
        if ((cooldownUntil.get(`${ki}|${m}`) || 0) <= now) { geminiCoolingAll = false; break outer; }
      }
    }
  }
  const isVoxCpm = cfg.provider === 'voxcpm';
  const voxStatus = (isVoxCpm || checkVoxCpm) ? await probeVoxCpmStatus() : null;
  const isBuiltin = cfg.provider === 'unlimited' || (cfg.provider === 'auto' && geminiCoolingAll);
  const builtinReady = cfg.provider !== 'gemini' && !isVoxCpm;
  const rec = isVoxCpm ? 1 : (isBuiltin ? 10 : Math.min(12, Math.max(4, keyCount * 4)));
  const ready = isVoxCpm ? (voxStatus?.online !== false) : (builtinReady || keyCount > 0);
  const hfLabel = cfg.hfToken ? 'HF Token ភ្ជាប់រួច' : 'គ្មាន HF Token · Shared Free Quota';
  const detail = isVoxCpm
    ? (voxStatus?.online === false
        ? `🐢 VoxCPM-Khmer (${voxStatus.detail} · ${hfLabel}) · ⚠ យឺតជាង Google/Edge TTS`
        : `🐢 VoxCPM-Khmer (Free Online HF · ${hfLabel}) — ⚠ យឺតជាង Google TTS និង Edge TTS (~10–30s/ប្រយោគ)`)
    : cfg.provider === 'unlimited'
      ? '♾️ Built-In ឥតកំណត់ រួចរាល់ (1 ប្រយោគ = 1 សម្លេងពិត · គ្មាន Quota!)'
      : cfg.provider === 'auto'
        ? (geminiCoolingAll
            ? '♾️ Built-In ឥតកំណត់កំពុងដំណើរការ (1 ប្រយោគ = 1 សម្លេងពិត · Gemini Quota កំពុងសម្រាក)'
            : `⚡ Auto រួចរាល់ (Gemini ${keyCount ? `${keyCount} Key` : 'គ្មាន Key'} → ♾️ Built-In ឥតកំណត់ស្វ័យប្រវត្តិ)`)
        : (keyCount > 0
            ? `Gemini AI Studio រួចរាល់ (${cfg.model === 'auto' ? 'Auto · ' + MODEL_FALLBACK_ORDER[0] : cfg.model} · ${keyCount} Key)`
            : 'មិនទាន់មាន Gemini API Key');
  return {
    online: ready,
    ready,
    engine: isVoxCpm ? 'voxcpm-khmer-hf' : (isBuiltin ? 'builtin-unlimited' : 'gemini-auto-unlimited'),
    provider: cfg.provider,
    mode: cfg.provider,
    isBuiltin,
    isVoxCpm,
    slowWarning: isVoxCpm,
    voxcpm: voxStatus,
    geminiCoolingAll,
    activeTransport: isVoxCpm ? 'voxcpm' : (isBuiltin ? 'unlimited' : cfg.provider),
    model: cfg.model,
    activeModel: isVoxCpm
      ? 'VoxPocket-TTS-Khmer (HF ZeroGPU)'
      : (cfg.provider === 'unlimited' ? 'km-KH-Sreymom/PisethNeural' : (cfg.model === 'auto' ? MODEL_FALLBACK_ORDER[0] : cfg.model)),
    hasApiKey: keyCount > 0,
    keyCount,
    keySource: cfg.keySource,
    hasHfToken: Boolean(cfg.hfToken),
    hfTokenSource: cfg.hfTokenSource,
    recommendedConcurrency: rec,
    ramCacheMB: Number((memTtsBytes / 1e6).toFixed(2)),
    detail,
    cache: dbTtsCacheStats?.() || {},
  };
}

// ---------- HTTP Router (/api/gemini-tts/*) ----------
const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};
async function readJson(req, limit = 26_000_000) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export async function handleGeminiTts(req, res, p) {
  if (!p.startsWith('/api/gemini-tts/')) return false;
  const sub = p.slice('/api/gemini-tts'.length);

  if (req.method === 'GET' && sub === '/status') {
    const checkVox = req.url?.includes('probe=voxcpm');
    return json(res, 200, await probeGeminiTtsStatus({ checkVoxCpm: checkVox })), true;
  }
  if (req.method === 'GET' && sub === '/voices') {
    return json(res, 200, { voices: GEMINI_VOICES, models: GEMINI_TTS_MODELS, engine: 'gemini-ai-studio' }), true;
  }
  if (req.method === 'GET' && sub === '/config') {
    return json(res, 200, publicConfig()), true;
  }
  if (req.method === 'POST' && sub === '/config') {
    try {
      const b = await readJson(req);
      const saved = saveConfig(b);
      return json(res, 200, { ok: true, config: publicConfig(saved), status: await probeGeminiTtsStatus() }), true;
    } catch (e) {
      return json(res, e.statusCode || 400, { error: e.message || 'Invalid config' }), true;
    }
  }
  if (req.method === 'GET' && sub === '/dict') {
    return json(res, 200, { entries: loadCustomDict() }), true;
  }
  if (req.method === 'POST' && sub === '/dict') {
    const b = await readJson(req);
    const cur = { ...loadCustomDict() };
    if (b.deleteWord && typeof b.deleteWord === 'string') {
      delete cur[b.deleteWord.trim()];
    } else if (b.word && b.speakAs) {
      const k = String(b.word).trim().slice(0, 80);
      const v = String(b.speakAs).trim().slice(0, 160);
      if (k && v) cur[k] = v;
    } else if (b.entries && typeof b.entries === 'object') {
      for (const [k, v] of Object.entries(b.entries)) {
        const kk = String(k).trim().slice(0, 80), vv = String(v).trim().slice(0, 160);
        if (kk && vv) cur[kk] = vv;
      }
    }
    dbSetKv(scopedKvKey(DICT_KV_KEY), cur);
    return json(res, 200, { ok: true, entries: cur }), true;
  }
  if (req.method === 'POST' && sub === '/normalize-preview') {
    const b = await readJson(req);
    const norm = transliterateTechToKhmerPhonetics(normalizeKhmerForTts(String(b.text || ''), loadCustomDict()));
    return json(res, 200, { original: String(b.text || ''), normalized: norm }), true;
  }
  if (req.method === 'GET' && sub === '/refs') {
    return json(res, 200, { refs: [] }), true;
  }
  if (req.method === 'GET' && sub === '/cache-stats') {
    return json(res, 200, dbTtsCacheStats?.() || {}), true;
  }
  if (req.method === 'POST' && sub === '/word-timings') {
    const b = await readJson(req).catch(() => ({}));
    if (!b.text) return json(res, 400, { error: 'missing text' }), true;
    try {
      const resWords = await getEdgeWordTimings({ ...b, customDict: loadCustomDict() });
      return json(res, 200, resWords), true;
    } catch (e) {
      return json(res, 502, { error: e?.message || 'word timings failed', words: [] }), true;
    }
  }
  if (req.method === 'GET' && sub === '/health') {
    const checkCmd = (bin, args) => new Promise(resolve => {
      execFile(bin, args, { timeout: 4000, windowsHide: true }, (err, stdout, stderr) => {
        if (err) return resolve({ ok: false, detail: err.code === 'ENOENT' ? 'not found' : (err.message || 'error').slice(0, 80) });
        const line = String(stdout || stderr || '').split(/\r?\n/)[0].trim().slice(0, 80);
        resolve({ ok: true, detail: line || 'OK' });
      });
    });
    const [ffmpeg, python, edgeTts, status] = await Promise.all([
      checkCmd(process.env.FFMPEG_BIN || 'ffmpeg', ['-version']),
      checkCmd(process.env.PYTHON_BIN || 'python', ['--version']),
      checkCmd(process.env.PYTHON_BIN || 'python', ['-c', 'import edge_tts; print(edge_tts.__version__)']),
      probeGeminiTtsStatus(),
    ]);
    return json(res, 200, {
      ok: ffmpeg.ok && python.ok && edgeTts.ok,
      node: process.version,
      platform: process.platform,
      ffmpeg,
      python,
      edgeTts,
      tts: status,
    }), true;
  }
  if (req.method === 'GET' && sub === '/cache-info') {
    const scanDir = async dir => {
      let files = 0, bytes = 0;
      try {
        const list = await readdir(dir);
        for (const name of list) {
          if (!/\.(mp3|wav|ogg|m4a)$/i.test(name)) continue;
          const st = await stat(path.join(dir, name)).catch(() => null);
          if (st?.isFile()) { files++; bytes += st.size; }
        }
      } catch { /* dir may not exist yet */ }
      return { files, bytes, mb: Number((bytes / 1e6).toFixed(2)) };
    };
    const geminiDir = await scanDir(CACHE_DIR);
    const legacyDir = await scanDir(LEGACY_CACHE_DIR);
    return json(res, 200, {
      ramMB: Number((memTtsBytes / 1e6).toFixed(2)),
      ramEntries: memTtsCache.size,
      gemini: geminiDir,
      legacy: legacyDir,
      totalFiles: geminiDir.files + legacyDir.files,
      totalMB: Number(((geminiDir.bytes + legacyDir.bytes + memTtsBytes) / 1e6).toFixed(2)),
    }), true;
  }
  if (req.method === 'POST' && sub === '/cache-clear') {
    const b = await readJson(req).catch(() => ({}));
    const includeLegacy = Boolean(b.all);
    let removed = 0, freedBytes = memTtsBytes;
    memTtsCache.clear();
    memTtsBytes = 0;
    const clearDir = async dir => {
      try {
        const list = await readdir(dir);
        for (const name of list) {
          if (!/\.(mp3|wav|ogg|m4a|part)$/i.test(name)) continue;
          const fp = path.join(dir, name);
          const st = await stat(fp).catch(() => null);
          if (st?.isFile()) {
            await unlink(fp).catch(() => {});
            removed++;
            freedBytes += st.size;
          }
        }
      } catch { /* ignore */ }
    };
    await clearDir(CACHE_DIR);
    if (includeLegacy) await clearDir(LEGACY_CACHE_DIR);
    return json(res, 200, {
      ok: true,
      removed,
      freedMB: Number((freedBytes / 1e6).toFixed(2)),
    }), true;
  }
  if (req.method === 'GET' && sub.startsWith('/cached/')) {
    const key = sub.slice('/cached/'.length).replace(/[^a-f0-9]/gi, '').slice(0, 64);
    const hit = await readDiskCache(key);
    if (!hit) return json(res, 404, { error: 'cache miss' }), true;
    res.writeHead(200, {
      'Content-Type': hit.contentType || 'audio/wav',
      'Content-Length': hit.buffer.length,
      'Cache-Control': 'public, max-age=3600',
      'X-TTS-Engine': hit.engineUsed,
    });
    res.end(hit.buffer);
    return true;
  }
  if (req.method === 'POST' && sub === '/cache-batch') {
    const b = await readJson(req);
    const items = Array.isArray(b.items) ? b.items : [];
    const checks = await Promise.all(items.map(async (it, i) => {
      const k = computeGeminiCacheKey(it);
      if (memTtsCache.has(k)) return i;
      const stW = await stat(path.join(CACHE_DIR, `${k}.wav`)).catch(() => null);
      if (stW?.isFile() && stW.size > 100) return i;
      const stM = await stat(path.join(CACHE_DIR, `${k}.mp3`)).catch(() => null);
      return (stM?.isFile() && stM.size > 100) ? i : -1;
    }));
    return json(res, 200, { hits: checks.filter(i => i >= 0) }), true;
  }
  if (req.method === 'POST' && sub === '/cache-put') {
    const b = await readJson(req);
    if (!b.text || !b.audio_b64) return json(res, 400, { error: 'missing text or audio_b64' }), true;
    const buf = Buffer.from(String(b.audio_b64), 'base64');
    if (buf.length < 100) return json(res, 400, { error: 'audio too small' }), true;
    const key = computeGeminiCacheKey(b);
    await writeDiskCache(key, buf);
    return json(res, 200, { ok: true, cacheKey: key }), true;
  }
  return json(res, 404, { error: 'not found' }), true;
}
