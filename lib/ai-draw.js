// Live AI drawing engine & reusable custom asset store (objects, locations, characters).
// Works with Claude API, Gemini API (SVG or Image), OpenAI API (SVG or Image), local Ollama,
// local Stable Diffusion WebUI, and an instant built-in procedural vector fallback.
import path from 'node:path';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { totalmem } from 'node:os';
import { PLACES, PROPS, LOOKS } from '../public/js/catalog.js';
import { INFO, syncCustomThing } from '../public/js/names.js';
import { handleFunnySkill } from './funny-skill.js';
import { dbGetKv, dbListCustomAssets, dbReplaceAllCustomAssets, dbSetKv, migrateLegacyJsonOnce } from './shared-db.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'custom-assets');
const FILES_DIR = path.join(DIR, 'files');
const DB_FILE = path.join(DIR, 'assets.json');
const CFG_FILE = path.join(DIR, 'config.json');
const OLLAMA = 'http://127.0.0.1:11434';

const BUILTIN_PLACES = new Set(Object.keys(PLACES));
const BUILTIN_PROPS = new Set(PROPS);
const BUILTIN_LOOKS = new Set(LOOKS);

const MIME = { '.svg': 'image/svg+xml; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};
async function readBody(req, limit = 12e6) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('ឯកសារធំពេក');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

// ---------- persistent store ----------
let cacheAssets = null;
let cacheAssetsVer = null;
let cacheConfig = null;
let cacheConfigVer = null;

async function ensureDirs() {
  await mkdir(FILES_DIR, { recursive: true });
}
async function writeAtomic(file, content) {
  await ensureDirs();
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, content);
  await rename(tmp, file);
}

export async function loadConfig() {
  await migrateLegacyJsonOnce();
  const ver = dbGetKv('ai_assets_config_ver');
  if (cacheConfig && cacheConfigVer === ver) return cacheConfig;
  const fromDb = dbGetKv('ai_assets_config');
  if (fromDb && typeof fromDb === 'object') {
    cacheConfig = {
      engine: fromDb.engine || 'auto',
      imageMode: fromDb.imageMode || 'vector',
      anthropicKey: fromDb.anthropicKey || '',
      geminiKey: fromDb.geminiKey || '',
      geminiModel: fromDb.geminiModel || 'gemini-2.5-flash',
      geminiImageModel: fromDb.geminiImageModel || 'gemini-2.5-flash-image',
      openaiKey: fromDb.openaiKey || '',
      openaiBaseUrl: fromDb.openaiBaseUrl || 'https://api.openai.com/v1',
      openaiModel: fromDb.openaiModel || 'gpt-4o-mini',
      openaiImageModel: fromDb.openaiImageModel || 'gpt-image-1',
      ollamaModel: fromDb.ollamaModel || '',
      sdUrl: fromDb.sdUrl || 'http://127.0.0.1:7860',
      autoCutout: fromDb.autoCutout !== false,
    };
    cacheConfigVer = ver;
    return cacheConfig;
  }
  try {
    const c = JSON.parse(await readFile(CFG_FILE, 'utf8'));
    cacheConfig = {
      engine: c.engine || 'auto',
      imageMode: c.imageMode || 'vector', // 'vector' (SVG+Rig) | 'raster' (PNG image gen when supported)
      anthropicKey: c.anthropicKey || '',
      geminiKey: c.geminiKey || '',
      geminiModel: c.geminiModel || 'gemini-2.5-flash',
      geminiImageModel: c.geminiImageModel || 'gemini-2.5-flash-image',
      openaiKey: c.openaiKey || '',
      openaiBaseUrl: c.openaiBaseUrl || 'https://api.openai.com/v1',
      openaiModel: c.openaiModel || 'gpt-4o-mini',
      openaiImageModel: c.openaiImageModel || 'gpt-image-1',
      ollamaModel: c.ollamaModel || '',
      sdUrl: c.sdUrl || 'http://127.0.0.1:7860',
      autoCutout: c.autoCutout !== false,
    };
  } catch {
    cacheConfig = {
      engine: 'auto',
      imageMode: 'vector',
      anthropicKey: '',
      geminiKey: '',
      geminiModel: 'gemini-2.5-flash',
      geminiImageModel: 'gemini-2.5-flash-image',
      openaiKey: '',
      openaiBaseUrl: 'https://api.openai.com/v1',
      openaiModel: 'gpt-4o-mini',
      openaiImageModel: 'gpt-image-1',
      ollamaModel: '',
      sdUrl: 'http://127.0.0.1:7860',
      autoCutout: true,
    };
  }
  cacheConfigVer = ver;
  return cacheConfig;
}

function publicConfig(c) {
  return {
    engine: c.engine,
    imageMode: c.imageMode,
    hasAnthropicKey: Boolean(c.anthropicKey || process.env.ANTHROPIC_API_KEY),
    hasGeminiKey: Boolean(c.geminiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY),
    hasOpenaiKey: Boolean(c.openaiKey || process.env.OPENAI_API_KEY),
    geminiModel: c.geminiModel,
    geminiImageModel: c.geminiImageModel,
    openaiBaseUrl: c.openaiBaseUrl,
    openaiModel: c.openaiModel,
    openaiImageModel: c.openaiImageModel,
    ollamaModel: c.ollamaModel,
    sdUrl: c.sdUrl,
    autoCutout: c.autoCutout,
  };
}

export async function saveConfig(patch) {
  const cur = { ...(await loadConfig()) };
  const strFields = ['engine', 'imageMode', 'geminiModel', 'geminiImageModel', 'openaiBaseUrl', 'openaiModel', 'openaiImageModel', 'ollamaModel', 'sdUrl'];
  for (const k of strFields) if (typeof patch[k] === 'string') cur[k] = patch[k].trim().slice(0, 240);
  if (typeof patch.autoCutout === 'boolean') cur.autoCutout = patch.autoCutout;
  for (const k of ['anthropicKey', 'geminiKey', 'openaiKey']) {
    if (patch[k] === '__CLEAR__') cur[k] = '';
    else if (typeof patch[k] === 'string' && patch[k].trim()) cur[k] = patch[k].trim().slice(0, 300);
  }
  const ver = Date.now();
  cacheConfig = cur;
  cacheConfigVer = ver;
  dbSetKv('ai_assets_config', cur);
  dbSetKv('ai_assets_config_ver', ver);
  await writeAtomic(CFG_FILE, JSON.stringify(cur, null, 2));
  return publicConfig(cur);
}

export async function loadAssets() {
  await migrateLegacyJsonOnce();
  const ver = dbGetKv('ai_assets_ver');
  if (cacheAssets && cacheAssetsVer === ver) return cacheAssets;
  try {
    const rows = dbListCustomAssets();
    if (rows.length || ver !== null) {
      cacheAssets = rows;
    } else {
      const list = JSON.parse(await readFile(DB_FILE, 'utf8'));
      cacheAssets = Array.isArray(list) ? list : [];
    }
  } catch {
    cacheAssets = [];
  }
  cacheAssetsVer = ver;
  syncServerCatalog(cacheAssets);
  return cacheAssets;
}

async function persistAssets(list) {
  const ver = Date.now();
  cacheAssets = list;
  cacheAssetsVer = ver;
  syncServerCatalog(list);
  dbReplaceAllCustomAssets(list);
  dbSetKv('ai_assets_ver', ver);
  await writeAtomic(DB_FILE, JSON.stringify(list, null, 2));
}

function syncServerCatalog(list) {
  for (const k of Object.keys(PLACES)) if (!BUILTIN_PLACES.has(k)) delete PLACES[k];
  for (let i = PROPS.length - 1; i >= 0; i--) if (!BUILTIN_PROPS.has(PROPS[i])) PROPS.splice(i, 1);
  for (let i = LOOKS.length - 1; i >= 0; i--) if (!BUILTIN_LOOKS.has(LOOKS[i])) LOOKS.splice(i, 1);
  for (const k of Object.keys(INFO)) if (k.startsWith('ai_')) syncCustomThing(k, null);

  for (const a of list) {
    if (!a?.key || !a.key.startsWith('ai_')) continue;
    if (a.type === 'place') {
      PLACES[a.key] = a.name_km || a.name_en || a.key;
    } else if (a.type === 'object') {
      if (!PROPS.includes(a.key)) PROPS.push(a.key);
      syncCustomThing(a.key, {
        kind: a.kind || 'thing',
        km: uniqWords([a.name_km, ...(a.words_km || [])]),
        en: uniqWords([a.name_en, ...(a.words_en || [])]),
        w: Number(a.w) || 60,
        h: Number(a.h) || 80,
        ...(a.hand ? { hand: true } : {}),
        ...(a.out ? { out: true } : {}),
        ...(a.air ? { air: true } : {}),
        ...(a.roam ? { roam: true } : {}),
        ...(a.water ? { water: true } : {}),
        ...(a.back ? { back: true } : {}),
      });
    } else if (a.type === 'character') {
      if (!LOOKS.includes(a.key)) LOOKS.push(a.key);
    }
  }
}

// Sync saved assets into Node catalog immediately on startup
loadAssets().catch(() => {});

// ---------- helpers & SVG sanitizer ----------
const uniqWords = arr => [...new Set((arr || []).map(x => String(x || '').trim()).filter(Boolean))];
const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || a));

function slugify(text, fallback) {
  const ascii = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  if (ascii.length >= 2) return 'ai_' + ascii;
  const h = createHash('sha1').update(String(text || Date.now())).digest('hex').slice(0, 8);
  return `ai_${fallback}_${h}`;
}

function uniqueKey(base, existing, keepId) {
  const taken = new Set(existing.filter(a => a.id !== keepId).map(a => a.key));
  let k = base;
  for (let i = 2; taken.has(k) || BUILTIN_PLACES.has(k) || BUILTIN_PROPS.has(k) || BUILTIN_LOOKS.has(k); i++) {
    k = `${base}_${i}`;
  }
  return k;
}

export function sanitizeSvg(raw, defaultViewBox = '0 0 240 240') {
  if (typeof raw !== 'string') return '';
  let s = raw.trim();
  const start = s.indexOf('<svg');
  const end = s.lastIndexOf('</svg>');
  if (start < 0 || end < 0) return '';
  s = s.slice(start, end + 6);
  // Strip dangerous tags and event handlers so SVG is XSS-safe and keeps Canvas origin-clean
  s = s.replace(/<\s*(script|foreignObject|iframe|object|embed|link|meta|style)[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  s = s.replace(/<\s*(script|foreignObject|iframe|object|embed|link|meta|image)[^>]*\/?>/gi, '');
  s = s.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/(?:xlink:)?href\s*=\s*(?:"\s*(?:https?:|javascript:|data:(?!image\/))[^"]*"|'\s*(?:https?:|javascript:|data:(?!image\/))[^']*')/gi, '');
  s = s.replace(/url\(\s*['"]?\s*https?:[^)]+\)/gi, 'none');
  if (!/\bxmlns\s*=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  if (!/\bviewBox\s*=/.test(s)) s = s.replace('<svg', `<svg viewBox="${defaultViewBox}"`);
  // Must contain at least one drawing element
  if (!/<(path|circle|ellipse|rect|polygon|polyline|line|g)\b/i.test(s)) return '';
  return s;
}

// ---------- engine availability ----------
async function getOllamaModels() {
  try {
    const r = await fetch(OLLAMA + '/api/tags', { signal: AbortSignal.timeout(1200) });
    if (!r.ok) return [];
    const j = await r.json();
    const valid = (j.models || [])
      .filter(m => !m.capabilities || m.capabilities.includes('completion'))
      .filter(m => !/embed/i.test(m.name) && m.size > 5e8 && m.size < totalmem() * 0.75);
    // Prefer responsive GPU-friendly models (3-9 GB) first so 4-8 GB GPUs don't OOM/timeout while drawing
    valid.sort((a, b) => {
      const aFit = a.size <= 9.5e9 ? 1 : 0, bFit = b.size <= 9.5e9 ? 1 : 0;
      if (aFit !== bFit) return bFit - aFit;
      return b.size - a.size;
    });
    return valid.map(m => m.name);
  } catch {
    return [];
  }
}

async function pingSd(url) {
  try {
    const r = await fetch(url.replace(/\/$/, '') + '/sdapi/v1/sd-models', { signal: AbortSignal.timeout(900) });
    return r.ok;
  } catch {
    return false;
  }
}

async function detectEngines(cfg) {
  const [ollamaModels, sdOk] = await Promise.all([getOllamaModels(), pingSd(cfg.sdUrl || 'http://127.0.0.1:7860')]);
  const hasAnthropic = Boolean(cfg.anthropicKey || process.env.ANTHROPIC_API_KEY);
  const hasGemini = Boolean(cfg.geminiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  const hasOpenai = Boolean(cfg.openaiKey || process.env.OPENAI_API_KEY);
  return {
    claude: { ready: hasAnthropic, label: 'Claude API (Vector SVG)' },
    gemini: { ready: hasGemini, label: 'Gemini API (SVG / រូបភាព AI)' },
    openai: { ready: hasOpenai, label: 'OpenAI API (SVG / រូបភាព AI)' },
    ollama: { ready: ollamaModels.length > 0, label: 'Ollama (AI ក្នុងម៉ាស៊ីន ឥតគិតថ្លៃ)', models: ollamaModels },
    sd: { ready: sdOk, label: 'Stable Diffusion ក្នុងម៉ាស៊ីន' },
    quick: { ready: true, label: 'គូររហ័សក្នុងកម្មវិធី (មិនត្រូវការអ៊ីនធឺណិត)' },
  };
}

// ---------- LLM Prompts for crisp studio-matching 2D cartoon vector art ----------
const STYLE_RULES = `Art style: Khmer Animator 2D storybook cartoon style.
- Clean bold outlines: stroke="#2b1c24" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round".
- Warm, vibrant flat cartoon fills with soft highlight/shadow shapes (gradients allowed with unique id prefix).
- Crisp geometric/organic SVG (<path>, <ellipse>, <circle>, <rect>, <polygon>). NO <text> unless it's a tiny shop sign, NO <script>, NO <image>, NO external URLs.
- Make it genuinely detailed (12 to 45 clean SVG shapes), recognizable, charming, and family-friendly.`;

function buildVectorPrompt({ type, name, description, options = {} }) {
  const detail = description ? `\nDetails requested: ${description}` : '';
  if (type === 'object') {
    const handNote = options.hand === true ? 'This is a small handheld item (set hand: true).' : options.hand === false ? 'This is placed on the ground (set hand: false).' : 'Set hand: true ONLY if a person can naturally hold it in one or two hands.';
    return `Design a 2D cartoon OBJECT/PROP for a Cambodian animated film.
Item requested: "${name}"${detail}
${handNote}
${STYLE_RULES}
SVG requirements:
- viewBox="0 0 240 240", transparent background (NO background rectangle!).
- Draw the object centered horizontally around x=120, resting firmly on the bottom ground line at y=228 (top near y=20..80 depending on proportions).
- Return ONLY valid JSON with these exact keys:
{
  "name_km": "short Khmer name",
  "name_en": "short English name (2-3 words)",
  "words_km": ["Khmer word 1", "Khmer synonym"],
  "words_en": ["english word 1", "synonym"],
  "kind": "thing" | "animal" | "weapon",
  "w": 45 to 140 (half-width in studio units; small handheld 20-40, medium 50-85, large building/vehicle 100-140),
  "h": 35 to 180 (height in studio units; a person is 180 tall),
  "hand": true or false,
  "out": true or false (outdoor only?),
  "air": true or false (flies/floats in air?),
  "roam": true or false (living animal that walks?),
  "water": true or false (floats/swims on river?),
  "back": true or false (large object standing behind actors?),
  "anim": "none" | "bob" | "sway" | "float" | "glow" | "pulse" | "flicker",
  "glowColor": "#ffd875",
  "svg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 240 240\\">...</svg>"
}`;
  }
  if (type === 'place') {
    const indoorNote = options.indoor === true ? 'This MUST be an INDOOR setting (indoor: true, skyTransparent: false, draw full room walls, floor, ceiling/windows).'
      : options.indoor === false ? 'This MUST be an OUTDOOR setting (indoor: false, skyTransparent: true — leave the sky above y=440 transparent so the studio dynamic day/dusk/night sky & clouds show behind!).'
      : 'Decide if indoor or outdoor. If outdoor, set skyTransparent: true and leave the sky area transparent (draw NO sky fill rectangle!) so our dynamic dawn/day/dusk/night sky & clouds appear behind your horizon/buildings/trees!';
    return `Design a 2D cartoon LOCATION/BACKGROUND SET for a Cambodian animated film.
Location requested: "${name}"${detail}
${indoorNote}
${STYLE_RULES}
SVG requirements:
- viewBox="0 0 1280 720".
- Horizon / floor-wall seam sits at y=440. Characters stand and walk between y=460 and y=660 (keep the center foreground open so actors stand cleanly on the ground!).
- Include rich Cambodian/thematic landmarks, architecture, trees/furniture, layered depth, and textured ground from y=440 to y=720.
- Return ONLY valid JSON with these exact keys:
{
  "name_km": "short Khmer location name",
  "name_en": "short English location name",
  "words_km": ["Khmer place word 1", "synonym"],
  "words_en": ["english place word 1", "synonym"],
  "indoor": true or false,
  "skyTransparent": true or false (true for normal outdoor places, false for indoor/cave/underwater/space),
  "fx": "none" | "fireflies" | "ripples" | "lanterns" | "sparkles" | "petals" | "bubbles" | "steam" | "snow",
  "groundColor": "#hex color of ground",
  "svg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 1280 720\\">...</svg>"
}`;
  }
  // character
  return `Design an articulated 2D cartoon CHARACTER for Khmer Animator Studio.
Character requested: "${name}"${detail}
${options.gender ? `Gender: ${options.gender === 'f' ? 'female (f)' : 'male (m)'}` : ''}
${STYLE_RULES}
Our studio animates characters with a 2D IK puppet skeleton (with lip-sync, 6 emotions, walking, riding vehicles, fighting, dancing) AND layers your custom SVG art right on top of the head, back, and torso!
SVG overlay coordinate spaces (all transparent background, NO background box):
- headSvg: viewBox="0 0 120 120" where head center is (60,60), skull radius is 31 (top of skull y=29, bottom y=91, facing RIGHT -> +x). Draw bespoke crowns, headdresses, hats, helmets, horns, masks, ear ornaments, or hair accessories!
- backSvg: viewBox="0 0 160 160" where hip is (80,105) and shoulders are (80,53), facing RIGHT. Draw capes, wings, celestial ribbons, backpacks, glowing auras, or tails!
- frontSvg: viewBox="0 0 120 120" where torso spans x=42..78, y=27..80 (hip at y=80, shoulders at y=28). Draw Khmer sbai sash, armor plates, royal jewelry, apron, emblem, or belt!
Return ONLY valid JSON with these exact keys:
{
  "name_km": "short Khmer character name",
  "name_en": "short English character name",
  "words_km": ["Khmer word 1", "synonym"],
  "words_en": ["english word 1", "synonym"],
  "gender": "m" | "f",
  "rig": {
    "skin": "#hex", "hair": "#hex",
    "style": "short" | "spiky" | "pony" | "bob" | "long" | "bun" | "bald" | "shaved",
    "shirt": "#hex", "sleeve": 0 or 1,
    "pants": "#hex", "bottom": "" | "sarong" | "skirt" | "fade", "shorts": 0 or 1,
    "krama": "" or "#hex", "hat": "" | "crown" | "palm" | "cap",
    "beard": "" or "#hex", "tache": "" or "#hex", "band": "" or "#hex",
    "scale": 0.7 to 1.28, "wide": 0.9 to 1.3, "big": 0 or 1.2, "stoop": 0 to 0.14, "glow": 0 or 1,
    "head": "" | "beast" | "robot" | "ghost",
    "inner": "#hex (if beast)",
    "b": null or { "ear": "round"|"point"|"wide"|"leaf"|"big"|"flop", "horn": ""|"cow"|"buffalo"|"goat"|"antler", "nose": ""|"snout"|"wide"|"beak"|"trunk"|"jaw"|"slit", "beak": "#hex", "mane": "#hex", "tail": 0..14, "fang": 0|1, "whisker": 0|1, "tuft": 0|1 }
  },
  "headSvg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 120 120\\">...</svg>" or "",
  "backSvg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 160 160\\">...</svg>" or "",
  "frontSvg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 120 120\\">...</svg>" or ""
}`;
}

function buildRasterPrompt({ type, name, description, options = {} }) {
  const detail = description ? `, ${description}` : '';
  const base = '2D Cambodian storybook cartoon animation illustration, bold clean dark plum outlines (#2b1c24), warm vibrant flat cel-shaded colors, charming friendly aesthetic, no text, no watermark';
  if (type === 'place') {
    const indoor = options.indoor ? 'indoor interior scene with flat floor across lower third for characters to stand on' : 'wide scenic landscape with clear ground foreground across lower third for characters to walk on';
    return `${base}, 16:9 wide background set of ${name}${detail}, ${indoor}, NO characters or people in the scene.`;
  }
  if (type === 'character') {
    return `${base}, full-body standing cartoon character design of ${name}${detail}, facing three-quarter right, feet visible at bottom, centered on a solid pure white (#FFFFFF) background with clean edges, no ground shadow, single character.`;
  }
  return `${base}, single cartoon prop/object illustration of ${name}${detail}, centered cleanly on a solid pure white (#FFFFFF) background, crisp silhouette, no extra clutter.`;
}

function extractJson(text) {
  const s = String(text || '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('AI មិនបានឆ្លើយជា JSON');
  return JSON.parse(s.slice(a, b + 1));
}

// ---------- AI Provider Implementations ----------
async function askClaude(prompt, cfg) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const opts = cfg.anthropicKey ? { apiKey: cfg.anthropicKey } : {};
  const client = new Anthropic(opts);
  const msg = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 6000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    messages: [{ role: 'user', content: prompt }],
  });
  const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return extractJson(text);
}

async function askGeminiVector(prompt, cfg) {
  const key = cfg.geminiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) throw new Error('មិនមាន Gemini API Key');
  const model = cfg.geminiModel || 'gemini-2.5-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(45000),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || `Gemini HTTP ${r.status}`);
  const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  return extractJson(text);
}

async function askGeminiImage(req, cfg) {
  const key = cfg.geminiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) throw new Error('មិនមាន Gemini API Key');
  const model = cfg.geminiImageModel || 'gemini-2.5-flash-image';
  const prompt = buildRasterPrompt(req);
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
    }),
    signal: AbortSignal.timeout(60000),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || `Gemini Image HTTP ${r.status}`);
  const part = (j.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data);
  if (!part) throw new Error('Gemini មិនបានបញ្ជូនរូបភាពមក');
  return { buf: Buffer.from(part.inlineData.data, 'base64'), mime: part.inlineData.mimeType || 'image/png' };
}

async function askOpenAIVector(prompt, cfg) {
  const key = cfg.openaiKey || process.env.OPENAI_API_KEY;
  if (!key) throw new Error('មិនមាន OpenAI API Key');
  const base = (cfg.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
  const r = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: cfg.openaiModel || 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    }),
    signal: AbortSignal.timeout(45000),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || `OpenAI HTTP ${r.status}`);
  return extractJson(j.choices?.[0]?.message?.content || '');
}

async function askOpenAIImage(req, cfg) {
  const key = cfg.openaiKey || process.env.OPENAI_API_KEY;
  if (!key) throw new Error('មិនមាន OpenAI API Key');
  const base = (cfg.openaiBaseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
  const size = req.type === 'place' ? '1536x1024' : '1024x1024';
  const model = cfg.openaiImageModel || 'gpt-image-1';
  const payload = { model, prompt: buildRasterPrompt(req), n: 1, size };
  if (/dall-e/i.test(model)) payload.response_format = 'b64_json';
  const r = await fetch(`${base}/images/generations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(60000),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || `OpenAI Image HTTP ${r.status}`);
  const item = j.data?.[0];
  if (item?.b64_json) return { buf: Buffer.from(item.b64_json, 'base64'), mime: 'image/png' };
  if (item?.url) {
    const img = await fetch(item.url, { signal: AbortSignal.timeout(30000) });
    return { buf: Buffer.from(await img.arrayBuffer()), mime: img.headers.get('content-type') || 'image/png' };
  }
  throw new Error('OpenAI មិនបានបញ្ជូនរូបភាពមក');
}

async function askOllamaVector(prompt, cfg) {
  const list = await getOllamaModels();
  const model = (cfg.ollamaModel && list.includes(cfg.ollamaModel)) ? cfg.ollamaModel : list[0];
  if (!model) throw new Error('រក Ollama មិនឃើញ');
  const body = {
    model,
    stream: false,
    format: 'json',
    keep_alive: '2m',
    options: { temperature: 0.7, num_ctx: 4096, num_predict: 2600 },
    messages: [{ role: 'user', content: prompt }],
  };
  if (!/qwen2/.test(model)) body.think = false;
  for (let tryNo = 0; tryNo < 2; tryNo++) {
    let r = await fetch(OLLAMA + '/api/chat', { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(90000) });
    if (!r.ok && body.think === false) {
      delete body.think;
      r = await fetch(OLLAMA + '/api/chat', { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(90000) });
    }
    if (!r.ok) {
      const why = (await r.text()).slice(0, 220);
      if (tryNo === 0 && /wsarecv|forcibly closed|EOF|runner/i.test(why)) { await new Promise(w => setTimeout(w, 1500)); continue; }
      throw new Error('Ollama: ' + why);
    }
    const j = await r.json();
    if (j.error) {
      if (tryNo === 0 && /wsarecv|forcibly closed|EOF|runner/i.test(j.error)) { await new Promise(w => setTimeout(w, 1500)); continue; }
      throw new Error('Ollama: ' + j.error);
    }
    return extractJson(j.message?.content || '');
  }
  throw new Error('Ollama ឆ្លើយតបមិនបាន');
}

async function askSdImage(req, cfg) {
  const base = (cfg.sdUrl || 'http://127.0.0.1:7860').replace(/\/$/, '');
  const r = await fetch(`${base}/sdapi/v1/txt2img`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: buildRasterPrompt(req),
      negative_prompt: 'photorealistic, 3d render, blurry, watermark, text, ugly, deformed',
      width: req.type === 'place' ? 1024 : 512,
      height: req.type === 'place' ? 576 : 512,
      steps: 20,
      cfg_scale: 7,
    }),
    signal: AbortSignal.timeout(90000),
  });
  const j = await r.json();
  if (!r.ok || !j.images?.[0]) throw new Error('Stable Diffusion បង្កើតរូបមិនបាន');
  return { buf: Buffer.from(j.images[0], 'base64'), mime: 'image/png' };
}

// ---------- Instant Smart Procedural Vector Composer (100% offline, studio-matched #2b1c24 style) ----------
const INK = '#2b1c24';
const HASH = s => { let h = 2166136261; for (const ch of String(s || '')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const COLOR_HINTS = [
  [/ក្រហម|ភ្លើង|ឈាម|\bred\b|crimson|fire|ruby/i, ['#d8413a', '#a82628', '#ff8c66']],
  [/មាស|លឿង|ព្រះអាទិត្យ|\bgold\b|golden|yellow|sun/i, ['#f0c040', '#c78c20', '#fff0a8']],
  [/ខៀវ|ទឹក|សមុទ្រ|មេឃ|\bblue\b|ocean|water|aqua|ice|crystal/i, ['#3f90c8', '#235e90', '#9ee2f5']],
  [/បៃតង|ព្រៃ|ស្លឹក|មរកត|\bgreen\b|emerald|forest|leaf|jade/i, ['#4ea356', '#2e723a', '#96d882']],
  [/ស្វាយ|វេទមន្ត|រាត្រី|\bpurple\b|violet|magic|mystic/i, ['#8b56b8', '#562e82', '#d2a6f5']],
  [/ផ្កាឈូក|កុលាប|\bpink\b|rose|sakura|lotus/i, ['#e6729a', '#b8426c', '#ffd0e0']],
  [/ទឹកក្រូច|\borange\b|amber|sunset/i, ['#e88434', '#b85a1c', '#ffd098']],
  [/ខ្មៅ|ងងឹត|ស្រមោល|នីនចា|\bblack\b|dark|shadow|night|ninja/i, ['#3b3646', '#1e1a26', '#7b748a']],
  [/ស\b|ព្រិល|ពពក|ប្រាក់|\bwhite\b|snow|cloud|silver|angel/i, ['#eef3f7', '#b6c4d0', '#ffffff']],
  [/ត្នោត|ឈើ|ដី|\bbrown\b|wood|earth|sand/i, ['#b07b4a', '#784c2b', '#e3c094']],
];
const pickPalette = (text, seed) => {
  for (const [re, p] of COLOR_HINTS) if (re.test(text)) return p;
  const fallback = [
    ['#e89a3c', '#b56a20', '#ffe09e'],
    ['#3d9a94', '#236966', '#98e6df'],
    ['#d85850', '#9c322c', '#ffb0a0'],
    ['#5486c8', '#305790', '#a6ccf5'],
    ['#8a60b8', '#593680', '#cfaef5'],
    ['#68a852', '#427632', '#b4e498'],
  ];
  return fallback[seed % fallback.length];
};

function quickPlace(name, description, options = {}) {
  const text = `${name} ${description || ''}`, seed = HASH(text + (options.variant || 0));
  const [c1, c2, c3] = pickPalette(text, seed);
  const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const mk = (body, extra = {}) => ({
    name_km: name,
    name_en: extra.en || 'Custom Place',
    words_km: uniqWords([name, ...(extra.wkm || [])]),
    words_en: uniqWords([extra.en || '', ...(extra.wen || [])]),
    indoor: Boolean(extra.indoor),
    skyTransparent: extra.skyTransparent ?? !extra.indoor,
    fx: extra.fx || 'none',
    groundColor: extra.ground || '#a88c5e',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">${body}</svg>`,
  });

  // 1. Royal Palace / Castle / Throne
  if (/វាំង|រាជវាំង|បរមរាជវាំង|ប្រាសាទរាជ|palace|castle|throne|kingdom/i.test(text)) {
    return mk(`
      <defs>
        <linearGradient id="gFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e8d4a2"/><stop offset="100%" stop-color="#c9ab70"/></linearGradient>
        <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffe580"/><stop offset="100%" stop-color="#d49420"/></linearGradient>
      </defs>
      <path d="M0 440 Q260 360 540 410 T1280 430 L1280 720 L0 720 Z" fill="#78aa7e"/>
      <g ${S}>
        <rect x="260" y="255" width="760" height="190" fill="#fbf3dc"/>
        <rect x="330" y="210" width="620" height="235" fill="#fff7e6"/>
        <polygon points="220,260 360,185 920,185 1060,260" fill="#c83c34"/>
        <polygon points="295,215 430,145 850,145 985,215" fill="#e29a28"/>
        <polygon points="560,148 640,36 720,148" fill="url(#gGold)"/>
        <path d="M640,18 L640,50 M625,110 L655,110 M615,135 L665,135" stroke="#fff7cc" stroke-width="4"/>
        <polygon points="320,210 355,130 390,210" fill="url(#gGold)"/>
        <polygon points="890,210 925,130 960,210" fill="url(#gGold)"/>
        <path d="M585 445 L585 320 Q640 272 695 320 L695 445 Z" fill="#5e1f2c"/>
        <rect x="400" y="295" width="52" height="90" rx="22" fill="#d9942a"/>
        <rect x="490" y="295" width="52" height="90" rx="22" fill="#d9942a"/>
        <rect x="738" y="295" width="52" height="90" rx="22" fill="#d9942a"/>
        <rect x="828" y="295" width="52" height="90" rx="22" fill="#d9942a"/>
        <rect x="0" y="440" width="1280" height="280" fill="url(#gFloor)" stroke="none"/>
        <polygon points="555,440 725,440 860,720 420,720" fill="#b82c36"/>
        <polygon points="575,440 705,440 815,720 465,720" fill="#d43c44" stroke="#f3c94b" stroke-width="5"/>
        <rect x="0" y="426" width="555" height="22" fill="#f3e6c6"/>
        <rect x="725" y="426" width="555" height="22" fill="#f3e6c6"/>
        <circle cx="150" cy="406" r="24" fill="#4f9450"/><circle cx="195" cy="414" r="18" fill="#5fa85c"/>
        <circle cx="1130" cy="406" r="24" fill="#4f9450"/><circle cx="1085" cy="414" r="18" fill="#5fa85c"/>
      </g>`, { en: 'Royal Palace', wkm: ['វាំងរាជ', 'ព្រះបរមរាជវាំង', 'រាជវាំង'], wen: ['royal palace', 'palace'], fx: 'sparkles', ground: '#d6ba84' });
  }

  // 2. Beach / Ocean / Island
  if (/ឆ្នេរ|សមុទ្រ|កោះ|beach|ocean|sea|island|coast/i.test(text)) {
    return mk(`
      <defs>
        <linearGradient id="gSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2c8ab8"/><stop offset="100%" stop-color="#5ec8dc"/></linearGradient>
        <linearGradient id="gSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f5dc9c"/><stop offset="100%" stop-color="#deb66e"/></linearGradient>
      </defs>
      <path d="M840 432 Q940 350 1050 385 Q1130 355 1210 432 Z" fill="#5c9e78" ${S}/>
      <rect x="0" y="420" width="1280" height="115" fill="url(#gSea)"/>
      <path d="M0 505 Q320 478 640 508 T1280 502 L1280 538 L0 538 Z" fill="#e6f9ff" opacity=".82"/>
      <path d="M0 518 Q340 492 680 520 T1280 512 L1280 720 L0 720 Z" fill="url(#gSand)"/>
      <g ${S}>
        <path d="M120 580 Q150 430 205 290 L226 296 Q175 430 152 580 Z" fill="#9a6840"/>
        <path d="M214 292 Q130 250 72 308 Q145 294 214 292 Z" fill="#4f9a4a"/>
        <path d="M214 292 Q165 215 110 232 Q168 258 214 292 Z" fill="#5fb054"/>
        <path d="M214 292 Q280 218 340 250 Q278 268 214 292 Z" fill="#4f9a4a"/>
        <path d="M214 292 Q305 268 352 328 Q284 298 214 292 Z" fill="#5fb054"/>
        <circle cx="204" cy="306" r="10" fill="#6b4426"/><circle cx="222" cy="308" r="10" fill="#7a4e2c"/>
        <line x1="1040" y1="560" x2="1055" y2="410" stroke-width="8" stroke="#c89e64"/>
        <path d="M950 435 Q1055 345 1160 435 Z" fill="#e04e44"/>
        <path d="M1005 435 Q1055 352 1105 435 Z" fill="#fff7e2"/>
        <ellipse cx="900" cy="645" rx="18" ry="11" fill="#f3a6b2"/>
        <ellipse cx="320" cy="655" rx="14" ry="8" fill="#f5c678"/>
      </g>`, { en: 'Tropical Beach', wkm: ['ឆ្នេរសមុទ្រ', 'ឆ្នេរ', 'កោះ'], wen: ['beach', 'tropical beach', 'island'], fx: 'ripples', ground: '#e5c17c' });
  }

  // 3. Waterfall
  if (/ទឹកជ្រោះ|ជ្រោះ|waterfall|cascade/i.test(text)) {
    return mk(`
      <defs>
        <linearGradient id="gFall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c6f4ff"/><stop offset="100%" stop-color="#48a8cf"/></linearGradient>
      </defs>
      <g ${S}>
        <polygon points="0,240 290,220 450,280 470,470 0,470" fill="#6a706e"/>
        <polygon points="810,275 960,210 1280,235 1280,470 790,470" fill="#6a706e"/>
        <rect x="440" y="255" width="380" height="225" fill="url(#gFall)"/>
        <path d="M485 260 L475 468 M550 260 L545 468 M635 260 L640 468 M715 260 L725 468" stroke="#ffffff" stroke-width="10" opacity=".7"/>
        <rect x="0" y="455" width="1280" height="265" fill="#3a90ad" stroke="none"/>
        <path d="M0 545 Q340 508 660 545 T1280 532 L1280 720 L0 720 Z" fill="#5e9a50"/>
        <ellipse cx="630" cy="472" rx="230" ry="30" fill="#e6f9ff" stroke="none" opacity=".88"/>
        <ellipse cx="165" cy="225" rx="125" ry="62" fill="#3f8246"/>
        <ellipse cx="1115" cy="220" rx="135" ry="65" fill="#3f8246"/>
        <ellipse cx="145" cy="590" rx="75" ry="38" fill="#8b8882"/>
        <ellipse cx="1125" cy="605" rx="85" ry="40" fill="#8b8882"/>
      </g>`, { en: 'Jungle Waterfall', wkm: ['ទឹកជ្រោះ', 'ជ្រោះ'], wen: ['waterfall'], fx: 'ripples', ground: '#5e9a50' });
  }

  // 4. Cafe / Restaurant / Shop (Indoor)
  if (/ហាង|កាហ្វេ|ភោជនីយដ្ឋាន|cafe|coffee|restaurant|shop|bakery|store/i.test(text)) {
    return mk(`
      <defs>
        <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f3dfc0"/><stop offset="100%" stop-color="#dfb988"/></linearGradient>
        <linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a8744a"/><stop offset="100%" stop-color="#7c5033"/></linearGradient>
      </defs>
      <rect x="0" y="0" width="1280" height="475" fill="url(#gWall)"/>
      <rect x="0" y="475" width="1280" height="245" fill="url(#gWood)"/>
      <g ${S}>
        <rect x="85" y="120" width="290" height="215" rx="8" fill="#9cd6ec"/>
        <line x1="230" y1="120" x2="230" y2="335" stroke="#7c5033" stroke-width="8"/>
        <rect x="440" y="110" width="380" height="135" rx="8" fill="#2e3b38"/>
        <line x1="480" y1="150" x2="770" y2="150" stroke="#f3c94b" stroke-width="5"/>
        <line x1="480" y1="185" x2="730" y2="185" stroke="#fff6e0" stroke-width="4"/>
        <line x1="480" y1="215" x2="680" y2="215" stroke="#fff6e0" stroke-width="4"/>
        <rect x="460" y="340" width="520" height="142" rx="6" fill="#8a5a38"/>
        <rect x="446" y="328" width="548" height="22" rx="5" fill="#d49e68"/>
        <rect x="520" y="268" width="90" height="60" rx="8" fill="#5e6872"/>
        <circle cx="565" cy="298" r="14" fill="#d9e4ea"/>
        <rect x="670" y="286" width="150" height="42" rx="8" fill="#d9f0f8" opacity=".85"/>
        <circle cx="715" cy="312" r="12" fill="#e88a64"/><circle cx="765" cy="312" r="12" fill="#f3c94b"/>
        <line x1="340" y1="0" x2="340" y2="85" stroke-width="4"/><polygon points="300,115 340,80 380,115" fill="#e89a3c"/>
        <line x1="640" y1="0" x2="640" y2="75" stroke-width="4"/><polygon points="600,105 640,70 680,105" fill="#e89a3c"/>
        <line x1="940" y1="0" x2="940" y2="85" stroke-width="4"/><polygon points="900,115 940,80 980,115" fill="#e89a3c"/>
        <rect x="1080" y="365" width="76" height="115" rx="8" fill="#c26e44"/>
        <ellipse cx="1118" cy="340" rx="52" ry="44" fill="#4e9452"/>
      </g>`, { en: 'Cozy Cafe', wkm: ['ហាងកាហ្វេ', 'ហាង', 'ភោជនីយដ្ឋាន'], wen: ['cafe', 'coffee shop', 'restaurant'], indoor: true, skyTransparent: false, fx: 'steam', ground: '#94623d' });
  }

  // 5. Heaven / Cloud Realm / Magic Kingdom
  if (/ឋានសួគ៌|ទេវលោក|វេទមន្ត|ពពក|heaven|cloud|magic|fairy|sky realm/i.test(text)) {
    return mk(`
      <defs>
        <linearGradient id="gSkyM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6986d6"/><stop offset="55%" stop-color="#c69ce6"/><stop offset="100%" stop-color="#ffe5b8"/></linearGradient>
      </defs>
      <rect x="0" y="0" width="1280" height="720" fill="url(#gSkyM)"/>
      <path d="M120 440 A520 340 0 0 1 1160 440" fill="none" stroke="#ff9aa2" stroke-width="16" opacity=".45"/>
      <path d="M140 440 A500 320 0 0 1 1140 440" fill="none" stroke="#ffdf8a" stroke-width="16" opacity=".45"/>
      <path d="M160 440 A480 300 0 0 1 1120 440" fill="none" stroke="#9ee6d4" stroke-width="16" opacity=".45"/>
      <g ${S}>
        <polygon points="565,245 640,120 715,245" fill="#f3c94b"/>
        <rect x="575" y="245" width="130" height="145" fill="#fff7e2"/>
        <path d="M612 390 L612 308 Q640 278 668 308 L668 390 Z" fill="#9058b8"/>
        <ellipse cx="640" cy="410" rx="180" ry="42" fill="#fff9f0"/>
        <path d="M-40 510 Q110 430 260 490 Q410 420 600 485 Q800 415 990 485 Q1140 430 1320 500 L1320 720 L-40 720 Z" fill="#fffaf4"/>
        <path d="M-20 585 Q240 530 480 578 Q740 520 1000 578 Q1160 545 1300 580 L1300 720 L-20 720 Z" fill="#f0e8fa" stroke="none"/>
      </g>`, { en: 'Cloud Kingdom', wkm: ['ឋានសួគ៌', 'ពិភពវេទមន្ត'], wen: ['heaven', 'cloud kingdom', 'magic realm'], indoor: false, skyTransparent: false, fx: 'sparkles', ground: '#f5eefc' });
  }

  // 6. Underwater / Sea Kingdom
  if (/បាតសមុទ្រ|នគរបាតាល|ក្រោមទឹក|underwater|atlantis|coral/i.test(text)) {
    return mk(`
      <defs>
        <linearGradient id="gDeep" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1c6e8c"/><stop offset="65%" stop-color="#134866"/><stop offset="100%" stop-color="#0d2e47"/></linearGradient>
      </defs>
      <rect x="0" y="0" width="1280" height="720" fill="url(#gDeep)"/>
      <polygon points="240,0 380,0 260,520 80,520" fill="#8ef0ff" opacity=".12"/>
      <polygon points="740,0 920,0 780,520 580,520" fill="#8ef0ff" opacity=".12"/>
      <g ${S}>
        <path d="M0 500 Q320 465 640 500 T1280 488 L1280 720 L0 720 Z" fill="#d9c28a"/>
        <path d="M130 560 Q110 470 140 380 Q160 470 155 560 Z" fill="#329c74"/>
        <path d="M180 570 Q205 490 175 410 Q150 490 165 570 Z" fill="#46b888"/>
        <path d="M1080 565 Q1050 465 1095 370 Q1125 470 1105 565 Z" fill="#329c74"/>
        <path d="M260 540 C245 480 285 455 290 510 C310 460 340 485 320 540 Z" fill="#ec6c7a"/>
        <path d="M920 540 C905 485 945 460 955 510 C975 460 1005 485 985 540 Z" fill="#f09a54"/>
        <rect x="520" y="340" width="44" height="165" rx="6" fill="#7cb2be"/>
        <rect x="710" y="355" width="44" height="150" rx="6" fill="#7cb2be"/>
      </g>`, { en: 'Underwater Kingdom', wkm: ['បាតសមុទ្រ', 'ក្រោមទឹក'], wen: ['underwater', 'sea kingdom'], indoor: false, skyTransparent: false, fx: 'bubbles', ground: '#d9c28a' });
  }

  // 7. Airport / Train Station / Harbor
  if (/ព្រលាន|យន្តហោះ|ស្ថានីយ|កំពង់ផែ|airport|station|harbor|port/i.test(text)) {
    return mk(`
      <g ${S}>
        <rect x="0" y="440" width="1280" height="280" fill="#7c828c" stroke="none"/>
        <rect x="130" y="260" width="760" height="185" rx="12" fill="#e6ecf0"/>
        <rect x="160" y="295" width="700" height="105" rx="8" fill="#82c2dc"/>
        <rect x="960" y="130" width="82" height="315" fill="#d8dee4"/>
        <polygon points="925,140 960,85 1042,85 1077,140" fill="#529ab8"/>
        <rect x="935" y="70" width="132" height="20" rx="6" fill="#d23a40"/>
        <rect x="60" y="575" width="140" height="14" rx="4" fill="#f3c94b" stroke="none"/>
        <rect x="310" y="575" width="140" height="14" rx="4" fill="#f3c94b" stroke="none"/>
        <rect x="560" y="575" width="140" height="14" rx="4" fill="#f3c94b" stroke="none"/>
        <rect x="810" y="575" width="140" height="14" rx="4" fill="#f3c94b" stroke="none"/>
        <rect x="1060" y="575" width="140" height="14" rx="4" fill="#f3c94b" stroke="none"/>
      </g>`, { en: 'Modern Terminal', wkm: ['ព្រលានយន្តហោះ', 'ស្ថានីយ'], wen: ['airport', 'station'], ground: '#7c828c' });
  }

  // 8. Stadium / Sports Arena
  if (/កីឡដ្ឋាន|ទីលាន|បាល់ទាត់|stadium|arena|pitch/i.test(text)) {
    return mk(`
      <g ${S}>
        <path d="M0 320 Q640 245 1280 320 L1280 450 L0 450 Z" fill="#526278"/>
        <path d="M0 365 Q640 300 1280 365" fill="none" stroke="#c8d4e0" stroke-width="5"/>
        <path d="M0 405 Q640 350 1280 405" fill="none" stroke="#c8d4e0" stroke-width="5"/>
        <line x1="160" y1="310" x2="160" y2="145" stroke-width="8" stroke="#c9d2dc"/>
        <rect x="120" y="125" width="80" height="32" rx="6" fill="#fff6cc"/>
        <line x1="1120" y1="310" x2="1120" y2="145" stroke-width="8" stroke="#c9d2dc"/>
        <rect x="1080" y="125" width="80" height="32" rx="6" fill="#fff6cc"/>
        <rect x="0" y="445" width="1280" height="275" fill="#5aa84c" stroke="none"/>
        <rect x="0" y="495" width="1280" height="55" fill="#68b856" stroke="none"/>
        <rect x="0" y="605" width="1280" height="60" fill="#68b856" stroke="none"/>
        <ellipse cx="640" cy="580" rx="165" ry="34" fill="none" stroke="#ffffff" stroke-width="6"/>
        <rect x="530" y="365" width="220" height="86" fill="none" stroke="#ffffff" stroke-width="8"/>
      </g>`, { en: 'Sports Stadium', wkm: ['កីឡដ្ឋាន', 'ទីលានបាល់ទាត់'], wen: ['stadium', 'football field'], ground: '#5aa84c' });
  }

  // 9. Indoor room / Library / Office / Classroom
  if (options.indoor || /បន្ទប់|បណ្ណាល័យ|ការិយាល័យ|ថ្នាក់រៀន|library|office|classroom|bedroom|hall|room/i.test(text)) {
    return mk(`
      <defs>
        <linearGradient id="gRWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${c3}"/><stop offset="100%" stop-color="${c1}"/></linearGradient>
      </defs>
      <rect x="0" y="0" width="1280" height="475" fill="url(#gRWall)"/>
      <rect x="0" y="475" width="1280" height="245" fill="#9a6b44"/>
      <rect x="0" y="466" width="1280" height="12" fill="#6e472b"/>
      <g ${S}>
        <rect x="490" y="115" width="300" height="190" rx="8" fill="#a8dff0"/>
        <line x1="640" y1="115" x2="640" y2="305" stroke="#7c5033" stroke-width="8"/>
        <rect x="105" y="135" width="230" height="335" rx="6" fill="#825334"/>
        <rect x="125" y="165" width="190" height="65" fill="#b88456"/>
        <rect x="125" y="255" width="190" height="65" fill="#b88456"/>
        <rect x="125" y="345" width="190" height="65" fill="#b88456"/>
        <rect x="945" y="135" width="230" height="335" rx="6" fill="#825334"/>
        <rect x="965" y="165" width="190" height="65" fill="#b88456"/>
        <rect x="965" y="255" width="190" height="65" fill="#b88456"/>
        <rect x="965" y="345" width="190" height="65" fill="#b88456"/>
        <ellipse cx="640" cy="605" rx="340" ry="52" fill="${c2}" stroke="#f3c94b" stroke-width="5"/>
      </g>`, { en: 'Indoor Hall', indoor: true, skyTransparent: false, ground: '#9a6b44' });
  }

  // 10. Generic Thematic Outdoor Landscape (transparent sky!)
  const isSnow = /ព្រិល|រងា|snow|winter|ice/i.test(text);
  const isDesert = /ខ្សាច់|វាលខ្សាច់|desert|dune/i.test(text);
  const gA = isSnow ? '#edf6fc' : isDesert ? '#f0cf88' : '#8bc264';
  const gB = isSnow ? '#cfe4f2' : isDesert ? '#d4a45a' : '#739c4c';
  const hCol = isSnow ? '#b8d4e6' : isDesert ? '#e0b068' : c2;
  return mk(`
    <defs>
      <linearGradient id="gGnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${gA}"/><stop offset="100%" stop-color="${gB}"/></linearGradient>
    </defs>
    <path d="M0 448 Q220 320 480 415 Q780 310 1050 405 Q1180 365 1280 430 L1280 720 L0 720 Z" fill="${hCol}"/>
    <rect x="0" y="445" width="1280" height="275" fill="url(#gGnd)"/>
    <g ${S}>
      <rect x="520" y="305" width="240" height="150" rx="8" fill="#f6e6c4"/>
      <polygon points="485,310 640,210 795,310" fill="${c1}"/>
      <rect x="610" y="375" width="60" height="80" rx="6" fill="#6b4530"/>
      <rect x="546" y="340" width="44" height="44" rx="4" fill="#ffe6a8"/>
      <rect x="690" y="340" width="44" height="44" rx="4" fill="#ffe6a8"/>
      <line x1="160" y1="470" x2="160" y2="335" stroke-width="14" stroke="#785034"/>
      <circle cx="160" cy="300" r="70" fill="${isSnow ? '#dff0fa' : '#4d9448'}"/>
      <line x1="1120" y1="470" x2="1120" y2="345" stroke-width="14" stroke="#785034"/>
      <circle cx="1120" cy="312" r="64" fill="${isSnow ? '#dff0fa' : '#58a350'}"/>
      <ellipse cx="640" cy="590" rx="460" ry="62" fill="${c3}" opacity=".45" stroke="none"/>
    </g>`, { en: 'Scenic Place', fx: isSnow ? 'snow' : 'none', ground: gA });
}

function quickObject(name, description, options = {}) {
  const text = `${name} ${description || ''}`, seed = HASH(text + (options.variant || 0));
  const [c1, c2, c3] = pickPalette(text, seed);
  const S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const mk = (body, extra = {}) => ({
    name_km: name,
    name_en: extra.en || 'Custom Object',
    words_km: uniqWords([name, ...(extra.wkm || [])]),
    words_en: uniqWords([extra.en || '', ...(extra.wen || [])]),
    kind: extra.kind || 'thing',
    w: extra.w || 65,
    h: extra.h || 85,
    hand: options.hand ?? Boolean(extra.hand),
    out: options.out ?? Boolean(extra.out),
    air: options.air ?? Boolean(extra.air),
    roam: Boolean(extra.roam),
    water: Boolean(extra.water),
    back: Boolean(extra.back),
    anim: extra.anim || 'none',
    glowColor: extra.glowColor || c3,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">${body}</svg>`,
  });

  // Khmer Dragon Boat (ទូកង)
  if (/ទូកង|ទូកប្រណាំង|dragon boat|racing boat/i.test(text)) {
    return mk(`
      <g ${S}>
        <path d="M18 145 Q42 180 120 182 Q198 180 222 125 Q232 98 214 90 Q204 128 182 146 L52 148 Q30 138 18 145 Z" fill="#c8343a"/>
        <path d="M40 165 Q120 176 202 152" fill="none" stroke="#f3c94b" stroke-width="8"/>
        <path d="M214 90 Q226 68 202 64 Q194 78 206 94 Z" fill="#f3c94b"/>
        <circle cx="206" cy="76" r="4" fill="${INK}" stroke="none"/>
        <path d="M10 198 Q65 182 120 198 T230 198" fill="none" stroke="#5ec8dc" stroke-width="10"/>
      </g>`, { en: 'Dragon Boat', wkm: ['ទូកង', 'ទូកប្រណាំង'], wen: ['dragon boat'], w: 125, h: 92, out: true, water: true, back: true, anim: 'bob' });
  }
  // Magic sword / wand / weapon
  if (/ដាវ|លំពែង|ដំបង|ធ្នូ|អាវុធ|sword|blade|wand|staff|axe|weapon/i.test(text)) {
    return mk(`
      <g ${S}>
        <ellipse cx="120" cy="110" rx="54" ry="86" fill="${c3}" opacity=".35" stroke="none"/>
        <polygon points="120,18 138,52 132,168 108,168 102,52" fill="${c3}"/>
        <polygon points="120,24 120,166 132,166 136,54" fill="${c1}" opacity=".55" stroke="none"/>
        <rect x="78" y="162" width="84" height="18" rx="8" fill="#f3c94b"/>
        <circle cx="120" cy="171" r="9" fill="${c1}"/>
        <rect x="111" y="180" width="18" height="36" rx="5" fill="#6b4530"/>
        <circle cx="120" cy="222" r="11" fill="#f3c94b"/>
      </g>`, { en: 'Magic Sword', kind: 'weapon', w: 34, h: 110, hand: true, anim: 'glow', glowColor: c3 });
  }
  // Potion / Coffee / Drink / Cup
  if (/កាហ្វេ|តែ|ភេសជ្ជៈ|ថ្នាំវេទមន្ត|ដប|coffee|tea|boba|potion|drink|juice/i.test(text)) {
    return mk(`
      <g ${S}>
        <path d="M72 95 L168 95 L154 222 L86 222 Z" fill="${c1}"/>
        <rect x="64" y="76" width="112" height="22" rx="10" fill="#fff6e6"/>
        <path d="M126 30 L138 78" stroke="#f3c94b" stroke-width="10"/>
        <ellipse cx="120" cy="156" rx="28" ry="26" fill="#fff6e6"/>
        <circle cx="120" cy="156" r="14" fill="${c2}"/>
        <path d="M98 58 Q92 42 102 30 M142 58 Q148 42 138 30" fill="none" stroke="#ffffff" stroke-width="5" opacity=".8"/>
      </g>`, { en: 'Drink Cup', w: 32, h: 62, hand: true, anim: 'pulse' });
  }
  // Food / Noodles / Cake / Pizza / Burger
  if (/គុយទាវ|នំ|ម្ហូប|អាហារ|ភីហ្សា|ប៊ឺហ្គឺ|noodle|soup|pizza|burger|food|dish/i.test(text)) {
    return mk(`
      <g ${S}>
        <path d="M36 135 Q42 220 120 222 Q198 220 204 135 Z" fill="${c1}"/>
        <ellipse cx="120" cy="135" rx="84" ry="24" fill="#fff7e2"/>
        <ellipse cx="120" cy="133" rx="70" ry="17" fill="#f2ba58"/>
        <circle cx="94" cy="128" r="11" fill="#e05844"/><circle cx="132" cy="125" r="10" fill="#5aa84c"/><circle cx="154" cy="134" r="9" fill="#fff"/>
        <line x1="158" y1="68" x2="215" y2="112" stroke="#8a5a38" stroke-width="7"/>
        <line x1="146" y1="78" x2="206" y2="122" stroke="#8a5a38" stroke-width="7"/>
      </g>`, { en: 'Khmer Dish', w: 46, h: 58, hand: true, anim: 'none' });
  }
  // Drone / Flying vehicle / Spaceship / Car
  if (/ដ្រូន|យាន|រថយន្ត|ឡាន|ហោះ|drone|jet|spaceship|ufo|car|vehicle/i.test(text)) {
    const flies = /ដ្រូន|យាន|ហោះ|drone|jet|spaceship|ufo/i.test(text);
    return mk(`
      <g ${S}>
        <ellipse cx="120" cy="150" rx="88" ry="38" fill="${c1}"/>
        <path d="M68 132 Q120 62 172 132 Z" fill="#9ee8f5"/>
        <circle cx="72" cy="152" r="11" fill="#f3c94b"/><circle cx="120" cy="158" r="11" fill="#f3c94b"/><circle cx="168" cy="152" r="11" fill="#f3c94b"/>
        ${flies
          ? `<line x1="42" y1="115" x2="86" y2="115" stroke="#fff" stroke-width="6"/><line x1="154" y1="115" x2="198" y2="115" stroke="#fff" stroke-width="6"/>`
          : `<circle cx="72" cy="196" r="24" fill="#2d2b34"/><circle cx="72" cy="196" r="11" fill="#c9d0d6"/><circle cx="168" cy="196" r="24" fill="#2d2b34"/><circle cx="168" cy="196" r="11" fill="#c9d0d6"/>`}
      </g>`, { en: flies ? 'Flying Craft' : 'Custom Vehicle', w: 105, h: 115, out: true, air: flies, back: true, anim: flies ? 'float' : 'none' });
  }
  // Mirror / Magic Orb / Crystal / Treasure
  if (/កញ្ចក់|កំណប់|គ្រីស្តាល់|ត្បូង|វេទមន្ត|mirror|crystal|orb|gem|treasure|relic/i.test(text)) {
    return mk(`
      <g ${S}>
        <ellipse cx="120" cy="118" rx="74" ry="88" fill="${c3}" opacity=".35" stroke="none"/>
        <ellipse cx="120" cy="115" rx="64" ry="82" fill="#f0c040"/>
        <ellipse cx="120" cy="115" rx="48" ry="66" fill="#9ee8f8"/>
        <path d="M92 84 L126 58 M98 122 L144 84" stroke="#ffffff" stroke-width="7" opacity=".85"/>
        <rect x="92" y="192" width="56" height="32" rx="8" fill="#c78c20"/>
      </g>`, { en: 'Magic Mirror', w: 50, h: 105, hand: false, anim: 'glow', glowColor: '#9ee8f8' });
  }
  // Stupa / Arch Gate / Fountain / Statue / Building
  if (/ចេតិយ|ខ្លោងទ្វារ|ទឹកបាញ់|ប្រាសាទ|ស្តូប|stupa|gate|fountain|tower|monument/i.test(text)) {
    return mk(`
      <g ${S}>
        <rect x="44" y="196" width="152" height="28" rx="6" fill="#d8cca8"/>
        <rect x="64" y="160" width="112" height="38" rx="5" fill="#e6dcc0"/>
        <polygon points="74,162 120,32 166,162" fill="${c1}"/>
        <polygon points="94,162 120,66 146,162" fill="${c3}" opacity=".45" stroke="none"/>
        <circle cx="120" cy="24" r="10" fill="#f3c94b"/>
      </g>`, { en: 'Khmer Monument', w: 92, h: 165, out: true, back: true, anim: 'none' });
  }
  // Creature / Phoenix / Unicorn / Mythical Animal
  if (/សត្វ|ភីនិក|នាគ|យូនីខន|បក្សី|phoenix|unicorn|dragon|creature|pet|monster/i.test(text)) {
    const air = /ភីនិក|ស្លាប|ហោះ|បក្សី|phoenix|bird|pegasus/i.test(text);
    return mk(`
      <g ${S}>
        <path d="M115 110 Q40 48 22 108 Q60 132 115 135 Z" fill="${c1}"/>
        <path d="M125 110 Q200 48 218 108 Q180 132 125 135 Z" fill="${c1}"/>
        <ellipse cx="120" cy="148" rx="44" ry="38" fill="${c2}"/>
        <circle cx="120" cy="96" r="28" fill="${c1}"/>
        <polygon points="108,68 120,38 132,68" fill="#f3c94b"/>
        <circle cx="110" cy="94" r="5" fill="#fff" stroke="none"/><circle cx="111" cy="94" r="3" fill="${INK}" stroke="none"/>
        <circle cx="130" cy="94" r="5" fill="#fff" stroke="none"/><circle cx="129" cy="94" r="3" fill="${INK}" stroke="none"/>
        <polygon points="113,106 127,106 120,120" fill="#f3c94b"/>
      </g>`, { en: 'Mythical Creature', kind: 'animal', w: 72, h: 120, out: true, air, roam: !air, anim: air ? 'float' : 'bob' });
  }
  // Flower / Magic Plant / Tree
  if (/ផ្កា|ដើម|រុក្ខជាតិ|flower|plant|tree|lotus|rose|leaf/i.test(text)) {
    return mk(`
      <g ${S}>
        <path d="M120 226 Q116 170 120 112" fill="none" stroke="#448c44" stroke-width="11"/>
        <ellipse cx="92" cy="176" rx="28" ry="12" transform="rotate(-24 92 176)" fill="#56a84e"/>
        <ellipse cx="148" cy="166" rx="28" ry="12" transform="rotate(24 148 166)" fill="#56a84e"/>
        <circle cx="120" cy="76" r="24" fill="${c1}"/>
        <circle cx="92" cy="98" r="24" fill="${c1}"/>
        <circle cx="148" cy="98" r="24" fill="${c1}"/>
        <circle cx="102" cy="126" r="22" fill="${c1}"/>
        <circle cx="138" cy="126" r="22" fill="${c1}"/>
        <circle cx="120" cy="102" r="20" fill="#f3c94b"/>
      </g>`, { en: 'Bloom', w: 48, h: 86, hand: true, anim: 'sway' });
  }
  // Generic crisp cartoon item
  return mk(`
    <g ${S}>
      <rect x="46" y="76" width="148" height="146" rx="26" fill="${c1}"/>
      <rect x="64" y="94" width="112" height="110" rx="18" fill="${c3}" opacity=".45" stroke="none"/>
      <polygon points="120,96 134,132 172,134 142,156 152,192 120,170 88,192 98,156 68,134 106,132" fill="#f3c94b"/>
      <path d="M88 76 Q120 38 152 76" fill="none" stroke="${c2}" stroke-width="10"/>
    </g>`, { en: 'Custom Item', w: 54, h: 78, hand: true, anim: 'pulse' });
}

function quickCharacter(name, description, options = {}) {
  const text = `${name} ${description || ''}`, seed = HASH(text + (options.variant || 0));
  const [c1, c2, c3] = pickPalette(text, seed);
  const S = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  const fem = options.gender ? options.gender === 'f' : /ស្រី|នាង|អប្សរ|ទេពធីតា|មច្ឆា|មហាក្សត្រី|មេធ្មប់|យាយ|ម្តាយ|princess|queen|apsara|girl|woman|fairy|mermaid|witch|goddess|lady/i.test(text);
  const baseRig = {
    skin: fem ? '#e3ae83' : '#d69c6f',
    hair: '#221814',
    style: fem ? 'long' : 'short',
    shirt: c1,
    sleeve: 1,
    pants: c2,
    bottom: fem ? 'sarong' : '',
    shorts: 0,
    krama: '',
    hat: '',
    beard: '',
    tache: '',
    band: '',
    scale: fem ? 0.94 : 1.0,
    wide: 1.0,
    big: 0,
    stoop: 0,
    glow: 0,
    head: '',
    inner: '',
    b: null,
  };

  // 1. Yaksa / Giant / Demon (យក្ស)
  if (/យក្ស|អសុរ|giant|yaksa|ogre|demon/i.test(text)) {
    return {
      name_km: name, name_en: 'Yaksa Giant', words_km: uniqWords([name, 'យក្ស', 'អសុរ']), words_en: ['yaksa', 'giant'],
      gender: 'm', renderMode: 'rig',
      rig: { ...baseRig, skin: /ក្រហម|red/i.test(text) ? '#c84a42' : '#4f8c56', hair: '#1d1620', style: 'short', shirt: '#9c2638', pants: '#3b2442', bottom: 'sarong', scale: 1.24, wide: 1.26 },
      headSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <polygon points="32,42 36,18 48,28 60,4 72,28 84,18 88,42" fill="#f3c94b"/>
        <circle cx="60" cy="30" r="5" fill="#d8343a"/>
        <polygon points="56,74 61,74 58,86" fill="#ffffff"/>
        <polygon points="73,74 78,74 76,86" fill="#ffffff"/>
      </g></svg>`,
      backSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}>
        <path d="M62 56 L30 144 Q64 156 96 142 L94 56 Z" fill="#7c1f2e"/>
      </g></svg>`,
      frontSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <path d="M42 32 L78 32 L74 78 L46 78 Z" fill="none" stroke="#f3c94b" stroke-width="5"/>
        <line x1="44" y1="34" x2="76" y2="76" stroke="#f3c94b" stroke-width="6"/>
        <line x1="76" y1="34" x2="44" y2="76" stroke="#f3c94b" stroke-width="6"/>
        <circle cx="60" cy="54" r="7" fill="#d8343a"/>
      </g></svg>`,
    };
  }

  // 2. Apsara / Goddess / Fairy / Angel (ទេពអប្សរ / ទេវតា)
  if (/អប្សរ|ទេពធីតា|ទេវតា|apsara|angel|fairy|goddess/i.test(text)) {
    return {
      name_km: name, name_en: 'Khmer Apsara', words_km: uniqWords([name, 'ទេពអប្សរ', 'អប្សរា', 'ទេវតា']), words_en: ['apsara', 'angel', 'goddess'],
      gender: fem ? 'f' : 'm', renderMode: 'rig',
      rig: { ...baseRig, skin: '#e8b88c', style: 'bun', shirt: '#e6ae36', sleeve: 0, pants: '#a82a46', bottom: 'sarong', scale: 0.96, glow: 1 },
      headSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <polygon points="34,42 42,16 50,30 60,4 70,30 78,16 86,42" fill="#f7d24e"/>
        <polygon points="48,38 60,12 72,38" fill="#ffe68a"/>
        <circle cx="60" cy="34" r="4.5" fill="#d83844"/>
        <ellipse cx="38" cy="64" rx="4" ry="9" fill="#f7d24e"/>
      </g></svg>`,
      backSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}>
        <path d="M74 62 Q22 28 18 76 Q32 106 66 96" fill="#ffe694" opacity=".88"/>
        <path d="M88 62 Q138 28 142 76 Q128 106 94 96" fill="#ffe694" opacity=".88"/>
        <path d="M56 58 Q18 110 42 150 Q66 130 68 92" fill="#f5b842" opacity=".85"/>
      </g></svg>`,
      frontSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <path d="M44 30 Q60 44 76 30 L72 48 Q60 56 48 48 Z" fill="#f7d24e"/>
        <path d="M46 34 L74 78" stroke="#f7d24e" stroke-width="8"/>
        <rect x="44" y="72" width="32" height="9" rx="3" fill="#f7d24e"/>
      </g></svg>`,
    };
  }

  // 3. Princess / Queen (ព្រះនាង)
  if (/ព្រះនាង|មហាក្សត្រី|ម្ចាស់ក្សត្រី|princess|queen/i.test(text)) {
    return {
      name_km: name, name_en: 'Khmer Princess', words_km: uniqWords([name, 'ព្រះនាង', 'ម្ចាស់ក្សត្រី']), words_en: ['princess', 'queen'],
      gender: 'f', renderMode: 'rig',
      rig: { ...baseRig, skin: '#e8b68c', style: 'long', shirt: '#d85484', sleeve: 0, pants: '#7e2a62', bottom: 'sarong', scale: 0.94 },
      headSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <polygon points="36,42 44,20 52,32 60,12 68,32 76,20 84,42" fill="#f3c94b"/>
        <circle cx="60" cy="32" r="5" fill="#e0467a"/>
      </g></svg>`,
      backSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}>
        <path d="M62 56 L36 146 Q68 156 96 146 L94 56 Z" fill="#b8346a" opacity=".9"/>
      </g></svg>`,
      frontSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <path d="M46 34 Q60 46 74 34" fill="none" stroke="#f3c94b" stroke-width="5"/>
        <circle cx="60" cy="43" r="4.5" fill="#58c9f0"/>
      </g></svg>`,
    };
  }

  // 4. Prince / Warrior / Superhero / Knight (ព្រះអង្គម្ចាស់ / វីរបុរស)
  if (/ព្រះអង្គម្ចាស់|វីរបុរស|អ្នកក្លាហាន|អ្នកចម្បាំង|ទាហានបុរាណ|prince|hero|superhero|warrior|knight/i.test(text)) {
    return {
      name_km: name, name_en: 'Hero Warrior', words_km: uniqWords([name, 'ព្រះអង្គម្ចាស់', 'វីរបុរស']), words_en: ['prince', 'hero', 'warrior'],
      gender: fem ? 'f' : 'm', renderMode: 'rig',
      rig: { ...baseRig, shirt: c1, pants: c2, sleeve: 1, scale: 1.02, wide: 1.08 },
      headSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <path d="M32 42 Q60 28 88 42 L84 32 Q60 18 36 32 Z" fill="#f3c94b"/>
        <polygon points="54,32 60,12 66,32" fill="#f3c94b"/>
      </g></svg>`,
      backSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}>
        <path d="M62 54 L26 144 Q64 158 94 142 L94 54 Z" fill="#c8343a"/>
      </g></svg>`,
      frontSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <polygon points="60,38 72,46 68,62 60,68 52,62 48,46" fill="#f3c94b"/>
        <rect x="44" y="72" width="32" height="9" rx="3" fill="#f3c94b"/>
      </g></svg>`,
    };
  }

  // 5. Wizard / Witch / Hermit Sage (ឥសី / គ្រូមន្តអាគម / មេធ្មប់)
  if (/ឥសី|មន្តអាគម|មេធ្មប់|wizard|witch|mage|hermit|sage|sorcerer/i.test(text)) {
    const hermit = /ឥសី|hermit|sage/i.test(text);
    return {
      name_km: name, name_en: hermit ? 'Khmer Sage' : 'Mystic Wizard',
      words_km: uniqWords([name, ...(hermit ? ['ឥសី', 'តាឥសី'] : ['គ្រូមន្តអាគម', 'មេធ្មប់'])]),
      words_en: hermit ? ['hermit', 'sage'] : ['wizard', 'witch'],
      gender: fem ? 'f' : 'm', renderMode: 'rig',
      rig: { ...baseRig, hair: hermit ? '#e6e0d6' : '#2c2238', beard: fem ? '' : '#ebe5da', shirt: hermit ? '#b86e34' : '#58348a', pants: hermit ? '#8c4e24' : '#3a2060', bottom: 'sarong', scale: 0.98 },
      headSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        ${hermit
          ? `<ellipse cx="60" cy="24" rx="14" ry="18" fill="#d8823c"/><path d="M40 36 Q60 28 80 36" fill="none" stroke="#f3c94b" stroke-width="5"/>`
          : `<ellipse cx="60" cy="40" rx="40" ry="8" fill="#462872"/><polygon points="36,38 66,4 82,38" fill="#5e3898"/><path d="M42 36 Q60 30 78 36" fill="none" stroke="#f3c94b" stroke-width="5"/>`}
      </g></svg>`,
      backSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}>
        <path d="M62 56 L32 146 Q68 156 96 144 L94 56 Z" fill="${hermit ? '#a05a28' : '#3f2270'}"/>
        <circle cx="48" cy="112" r="4" fill="#f3c94b" stroke="none"/><circle cx="64" cy="130" r="3" fill="#f3c94b" stroke="none"/>
      </g></svg>`,
      frontSvg: '',
    };
  }

  // 6. Astronaut / Alien (អ្នកអវកាស / មនុស្សភពផ្កាយ)
  if (/អវកាស|ភពផ្កាយ|astronaut|alien|space/i.test(text)) {
    const alien = /ភពផ្កាយ|alien/i.test(text);
    return {
      name_km: name, name_en: alien ? 'Space Alien' : 'Astronaut',
      words_km: uniqWords([name, alien ? 'មនុស្សភពផ្កាយ' : 'អ្នកអវកាស']), words_en: [alien ? 'alien' : 'astronaut'],
      gender: fem ? 'f' : 'm', renderMode: 'rig',
      rig: { ...baseRig, skin: alien ? '#78cc66' : baseRig.skin, style: alien ? 'shaved' : 'short', shirt: alien ? '#5b4298' : '#f2f5f8', pants: alien ? '#382a64' : '#dce4ec', bottom: '', scale: 0.98 },
      headSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        ${alien
          ? `<line x1="48" y1="30" x2="38" y2="10" stroke="#78cc66" stroke-width="5"/><circle cx="38" cy="10" r="6" fill="#f3c94b"/><line x1="72" y1="30" x2="82" y2="10" stroke="#78cc66" stroke-width="5"/><circle cx="82" cy="10" r="6" fill="#f3c94b"/>`
          : `<circle cx="60" cy="58" r="38" fill="rgba(165,232,250,0.28)" stroke="#d8e2ea" stroke-width="5"/><path d="M36 42 Q48 30 62 32" fill="none" stroke="#ffffff" stroke-width="4"/>`}
      </g></svg>`,
      backSvg: alien ? '' : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}><rect x="44" y="54" width="24" height="54" rx="8" fill="#c6d0da"/></g></svg>`,
      frontSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}><rect x="48" y="42" width="24" height="18" rx="4" fill="#3a4c5e"/><circle cx="55" cy="51" r="3" fill="#ff6b5c" stroke="none"/><circle cx="65" cy="51" r="3" fill="#7df4e6" stroke="none"/></g></svg>`,
    };
  }

  // 7. Chef (ចុងភៅ)
  if (/ចុងភៅ|chef|baker/i.test(text)) {
    return {
      name_km: name, name_en: 'Chef', words_km: uniqWords([name, 'ចុងភៅ']), words_en: ['chef', 'cook'],
      gender: fem ? 'f' : 'm', renderMode: 'rig',
      rig: { ...baseRig, shirt: '#ffffff', pants: '#343844', bottom: '', scale: 0.98 },
      headSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <circle cx="46" cy="22" r="13" fill="#ffffff"/><circle cx="60" cy="16" r="15" fill="#ffffff"/><circle cx="74" cy="22" r="13" fill="#ffffff"/>
        <rect x="38" y="24" width="44" height="16" rx="4" fill="#ffffff"/>
      </g></svg>`,
      backSvg: '',
      frontSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        <polygon points="50,32 70,32 60,44" fill="#d23a40"/>
        <circle cx="54" cy="52" r="2.5" fill="${INK}" stroke="none"/><circle cx="66" cy="52" r="2.5" fill="${INK}" stroke="none"/>
        <circle cx="54" cy="64" r="2.5" fill="${INK}" stroke="none"/><circle cx="66" cy="64" r="2.5" fill="${INK}" stroke="none"/>
      </g></svg>`,
    };
  }

  // 8. Ninja / Pirate (នីនចា / ចោរសមុទ្រ)
  if (/នីនចា|ចោរសមុទ្រ|ninja|pirate/i.test(text)) {
    const pirate = /ចោរសមុទ្រ|pirate/i.test(text);
    return {
      name_km: name, name_en: pirate ? 'Pirate' : 'Ninja',
      words_km: uniqWords([name, pirate ? 'ចោរសមុទ្រ' : 'នីនចា']), words_en: [pirate ? 'pirate' : 'ninja'],
      gender: fem ? 'f' : 'm', renderMode: 'rig',
      rig: { ...baseRig, shirt: pirate ? '#9a2a36' : '#2c2938', pants: '#23202e', bottom: '', band: pirate ? '' : '#d23a40', scale: 0.98 },
      headSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}>
        ${pirate
          ? `<path d="M24 42 Q60 12 96 42 Q60 32 24 42 Z" fill="#2c2632"/><circle cx="60" cy="30" r="6" fill="#fff"/>`
          : `<path d="M36 62 Q62 56 88 64 L84 82 Q60 88 38 80 Z" fill="#23202e"/>`}
      </g></svg>`,
      backSvg: pirate ? '' : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}><line x1="48" y1="36" x2="108" y2="112" stroke="#2c2938" stroke-width="7"/><line x1="48" y1="36" x2="58" y2="48" stroke="#f3c94b" stroke-width="7"/></g></svg>`,
      frontSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}><rect x="42" y="70" width="36" height="10" rx="3" fill="${pirate ? '#f3c94b' : '#d23a40'}"/></g></svg>`,
    };
  }

  // 9. Generic Custom Character (smartly colored & accessorized from prompt!)
  const hasWings = /ស្លាប|wing/i.test(text);
  const hasCape = /អាវធំ|អាវគ្រប|cape|cloak/i.test(text);
  const hasCrown = /មកុដ|ម្កុដ|ស្តេច|crown|royal/i.test(text);
  const hasHat = /មួក|hat|cap/i.test(text);
  const isChild = /ក្មេង|កុមារ|កូន|child|kid/i.test(text);
  const isElder = /តា|យាយ|ចាស់|old|elder/i.test(text);
  return {
    name_km: name, name_en: 'Custom Character', words_km: uniqWords([name]), words_en: [],
    gender: fem ? 'f' : 'm', renderMode: 'rig',
    rig: {
      ...baseRig,
      hair: isElder ? '#dcd6d0' : baseRig.hair,
      style: isElder ? (fem ? 'bun' : 'bald') : fem ? (seed % 2 ? 'long' : 'pony') : (seed % 2 ? 'spiky' : 'short'),
      scale: isChild ? 0.72 : isElder ? 0.92 : baseRig.scale,
      big: isChild ? 1.2 : 0,
      stoop: isElder ? 0.1 : 0,
      krama: /ក្រមា|krama|scarf/i.test(text) ? c3 : '',
    },
    headSvg: hasCrown
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}><polygon points="36,42 42,20 52,32 60,12 68,32 78,20 84,42" fill="#f3c94b"/></g></svg>`
      : hasHat
        ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}><ellipse cx="60" cy="40" rx="40" ry="8" fill="${c2}"/><path d="M36 38 Q60 12 84 38 Z" fill="${c1}"/></g></svg>`
        : '',
    backSvg: hasWings
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}><path d="M72 60 Q20 26 16 78 Q34 106 66 96" fill="${c3}"/><path d="M88 60 Q140 26 144 78 Q126 106 94 96" fill="${c3}"/></g></svg>`
      : hasCape
        ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><g ${S}><path d="M62 56 L30 144 Q64 156 94 144 L94 56 Z" fill="${c2}"/></g></svg>`
        : '',
    frontSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g ${S}><circle cx="60" cy="48" r="7" fill="${c3}"/></g></svg>`,
  };
}

// ---------- Normalize & Build Asset Payload ----------
function normalizeRig(r = {}, gender = 'm') {
  const styles = ['short', 'spiky', 'pony', 'bob', 'long', 'bun', 'bald', 'shaved'];
  const bottoms = ['', 'sarong', 'skirt', 'fade'];
  const hats = ['', 'crown', 'palm', 'cap'];
  const heads = ['', 'beast', 'robot', 'ghost', 'rabbit', 'monkey', 'tiger'];
  const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.trim()) ? v.trim() : d);
  const out = {
    skin: hex(r.skin, gender === 'f' ? '#e3ae83' : '#d69c6f'),
    hair: hex(r.hair, '#221814'),
    style: styles.includes(r.style) ? r.style : (gender === 'f' ? 'long' : 'short'),
    shirt: hex(r.shirt, '#3f7d8a'),
    sleeve: r.sleeve ? 1 : 0,
    pants: hex(r.pants, '#3b4a6b'),
    bottom: bottoms.includes(r.bottom) ? r.bottom : (gender === 'f' ? 'sarong' : ''),
    shorts: r.shorts ? 1 : 0,
    krama: hex(r.krama, ''),
    hat: hats.includes(r.hat) ? r.hat : '',
    beard: hex(r.beard, ''),
    tache: hex(r.tache, ''),
    band: hex(r.band, ''),
    scale: clamp(r.scale ?? 0.96, 0.62, 1.32),
    wide: clamp(r.wide ?? 1, 0.85, 1.35),
    big: r.big ? clamp(r.big, 1, 1.32) : 0,
    stoop: r.stoop ? clamp(r.stoop, 0, 0.16) : 0,
    glow: r.glow ? 1 : 0,
    head: heads.includes(r.head) ? r.head : '',
  };
  if (out.head === 'beast' && r.b && typeof r.b === 'object') {
    out.inner = hex(r.inner, '#f5e4c8');
    out.b = { ...r.b };
  }
  return out;
}

// ---------- Main Draw Entrypoint ----------
export async function drawAsset({ type, name, description = '', engine, imageMode, options = {}, saveNow = true, existingId = null }) {
  if (!['object', 'place', 'character'].includes(type)) throw new Error('ប្រភេទរូបមិនត្រឹមត្រូវ');
  const label = String(name || '').trim().slice(0, 60);
  if (!label) throw new Error('សូមវាយឈ្មោះវត្ថុ ទីតាំង ឬតួអង្គ');

  const cfg = await loadConfig();
  const avail = await detectEngines(cfg);
  const wantEngine = engine || cfg.engine || 'auto';
  const wantMode = imageMode || cfg.imageMode || 'vector';

  const order = wantEngine === 'auto'
    ? [
        ...(avail.gemini.ready ? ['gemini'] : []),
        ...(avail.claude.ready ? ['claude'] : []),
        ...(avail.openai.ready ? ['openai'] : []),
        ...(avail.ollama.ready ? ['ollama'] : []),
        ...(wantMode === 'raster' && avail.sd.ready ? ['sd'] : []),
        'quick',
      ]
    : [wantEngine, ...(wantEngine !== 'quick' ? ['quick'] : [])];

  let used = 'quick';
  let fallbackReason = '';
  let result = null;
  let raster = null;

  for (const eng of order) {
    try {
      if (eng === 'quick') {
        used = 'quick';
        result = type === 'place' ? quickPlace(label, description, options)
          : type === 'character' ? quickCharacter(label, description, options)
            : quickObject(label, description, options);
        break;
      }
      if (eng === 'sd' || (wantMode === 'raster' && (eng === 'gemini' || eng === 'openai'))) {
        raster = eng === 'sd' ? await askSdImage({ type, name: label, description, options }, cfg)
          : eng === 'gemini' ? await askGeminiImage({ type, name: label, description, options }, cfg)
            : await askOpenAIImage({ type, name: label, description, options }, cfg);
        used = eng + '-image';
        // Also populate smart metadata (without needing another slow call)
        result = type === 'place' ? quickPlace(label, description, options)
          : type === 'character' ? quickCharacter(label, description, options)
            : quickObject(label, description, options);
        break;
      }
      const prompt = buildVectorPrompt({ type, name: label, description, options });
      const raw = eng === 'claude' ? await askClaude(prompt, cfg)
        : eng === 'gemini' ? await askGeminiVector(prompt, cfg)
          : eng === 'openai' ? await askOpenAIVector(prompt, cfg)
            : await askOllamaVector(prompt, cfg);

      // Verify vector output is actually usable
      if (type === 'object' || type === 'place') {
        const vb = type === 'place' ? '0 0 1280 720' : '0 0 240 240';
        const svg = sanitizeSvg(raw.svg, vb);
        if (!svg) throw new Error('SVG មិនត្រឹមត្រូវ');
        raw.svg = svg;
      } else {
        raw.headSvg = raw.headSvg ? sanitizeSvg(raw.headSvg, '0 0 120 120') : '';
        raw.backSvg = raw.backSvg ? sanitizeSvg(raw.backSvg, '0 0 160 160') : '';
        raw.frontSvg = raw.frontSvg ? sanitizeSvg(raw.frontSvg, '0 0 120 120') : '';
        raw.renderMode = 'rig';
      }
      used = eng;
      result = raw;
      break;
    } catch (e) {
      console.error(`[ai-draw:${eng}]`, e.message || e);
      if (!fallbackReason) fallbackReason = `${eng}: ${e.message || 'failed'}`;
    }
  }

  const assets = await loadAssets();
  const prev = existingId ? assets.find(a => a.id === existingId) : null;
  const baseKey = prev ? prev.key : uniqueKey(slugify(result.name_en || label, type.slice(0, 3)), assets, existingId);
  const id = prev ? prev.id : `ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const record = {
    id,
    key: baseKey,
    type,
    name_km: String(result.name_km || label).trim().slice(0, 50) || label,
    name_en: String(result.name_en || label).trim().slice(0, 50) || baseKey,
    words_km: uniqWords([label, result.name_km, ...(result.words_km || [])]),
    words_en: uniqWords([result.name_en, ...(result.words_en || [])]).filter(w => /[a-z]/i.test(w)),
    prompt: description || label,
    engine: used,
    fallbackReason: used === 'quick' && wantEngine !== 'quick' ? fallbackReason : '',
    createdAt: prev?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const pendingFiles = {}; // filename -> Buffer | string

  if (type === 'object') {
    record.kind = ['thing', 'animal', 'weapon'].includes(result.kind) ? result.kind : 'thing';
    record.w = Math.round(clamp(result.w ?? 60, 18, 175));
    record.h = Math.round(clamp(result.h ?? 85, 22, 220));
    record.hand = options.hand ?? Boolean(result.hand);
    record.out = options.out ?? Boolean(result.out);
    record.air = options.air ?? Boolean(result.air);
    record.roam = Boolean(result.roam);
    record.water = Boolean(result.water);
    record.back = Boolean(result.back || record.h > 130 || record.w > 95);
    record.anim = ['none', 'bob', 'sway', 'float', 'glow', 'pulse', 'flicker'].includes(result.anim) ? result.anim : 'none';
    record.glowColor = result.glowColor || '#ffd875';
    if (raster) {
      const ext = raster.mime.includes('webp') ? 'webp' : raster.mime.includes('jpeg') ? 'jpg' : 'png';
      record.mediaType = ext;
      record.file = `${baseKey}.${ext}`;
      record.cutout = cfg.autoCutout !== false;
      pendingFiles[record.file] = raster.buf;
    } else {
      record.mediaType = 'svg';
      record.file = `${baseKey}.svg`;
      pendingFiles[record.file] = sanitizeSvg(result.svg, '0 0 240 240');
    }
  } else if (type === 'place') {
    record.indoor = options.indoor ?? Boolean(result.indoor);
    record.fx = ['none', 'fireflies', 'ripples', 'lanterns', 'sparkles', 'petals', 'bubbles', 'steam', 'snow'].includes(result.fx) ? result.fx : 'none';
    record.groundColor = result.groundColor || '#a88c5e';
    if (raster) {
      const ext = raster.mime.includes('webp') ? 'webp' : raster.mime.includes('jpeg') ? 'jpg' : 'png';
      record.mediaType = ext;
      record.skyTransparent = false;
      record.file = `${baseKey}.${ext}`;
      pendingFiles[record.file] = raster.buf;
    } else {
      record.mediaType = 'svg';
      record.skyTransparent = result.skyTransparent ?? !record.indoor;
      record.file = `${baseKey}.svg`;
      pendingFiles[record.file] = sanitizeSvg(result.svg, '0 0 1280 720');
    }
  } else if (type === 'character') {
    record.gender = (options.gender || result.gender) === 'f' ? 'f' : 'm';
    record.rig = normalizeRig(result.rig, record.gender);
    if (raster) {
      const ext = raster.mime.includes('webp') ? 'webp' : raster.mime.includes('jpeg') ? 'jpg' : 'png';
      record.renderMode = 'sprite';
      record.mediaType = ext;
      record.file = `${baseKey}.${ext}`;
      record.cutout = cfg.autoCutout !== false;
      pendingFiles[record.file] = raster.buf;
    } else {
      record.renderMode = 'rig';
      record.mediaType = 'svg';
      for (const [field, fileKey, vb] of [
        ['headSvg', 'headSvgFile', '0 0 120 120'],
        ['backSvg', 'backSvgFile', '0 0 160 160'],
        ['frontSvg', 'frontSvgFile', '0 0 120 120'],
      ]) {
        const clean = result[field] ? sanitizeSvg(result[field], vb) : '';
        if (clean) {
          record[fileKey] = `${baseKey}_${field.replace('Svg', '')}.svg`;
          pendingFiles[record[fileKey]] = clean;
        }
      }
    }
  }

  if (saveNow) {
    await ensureDirs();
    for (const [fname, content] of Object.entries(pendingFiles)) {
      await writeAtomic(path.join(FILES_DIR, fname), content);
    }
    const next = prev ? assets.map(a => (a.id === prev.id ? record : a)) : [...assets, record];
    await persistAssets(next);
    return { asset: record, saved: true };
  }

  // Return inline preview data when saveNow === false
  const inline = {};
  for (const [fname, content] of Object.entries(pendingFiles)) {
    inline[fname] = Buffer.isBuffer(content)
      ? `data:${MIME[path.extname(fname)] || 'image/png'};base64,${content.toString('base64')}`
      : content;
  }
  return { asset: record, saved: false, inline };
}

// Save a user-uploaded / custom-edited asset directly
export async function saveUploadedAsset(payload) {
  const { type, name_km, name_en, words_km, words_en, dataUrl, svgText, options = {}, id: existingId } = payload;
  if (!['object', 'place', 'character'].includes(type)) throw new Error('ប្រភេទរូបមិនត្រឹមត្រូវ');
  const label = String(name_km || name_en || '').trim().slice(0, 50);
  if (!label) throw new Error('សូមដាក់ឈ្មោះ');

  const assets = await loadAssets();
  const prev = existingId ? assets.find(a => a.id === existingId) : null;
  const key = prev ? prev.key : uniqueKey(slugify(name_en || label, type.slice(0, 3)), assets, existingId);
  const id = prev ? prev.id : `ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  let fileBuf = null, ext = 'svg';
  if (svgText) {
    const vb = type === 'place' ? '0 0 1280 720' : '0 0 240 240';
    const clean = sanitizeSvg(svgText, vb);
    if (!clean) throw new Error('ឯកសារ SVG មិនត្រឹមត្រូវ');
    fileBuf = clean;
    ext = 'svg';
  } else if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
    const m = /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!m) throw new Error('ទម្រង់រូបភាពមិនគាំទ្រ');
    if (m[1] === 'svg+xml') {
      const vb = type === 'place' ? '0 0 1280 720' : '0 0 240 240';
      const clean = sanitizeSvg(Buffer.from(m[2], 'base64').toString('utf8'), vb);
      if (!clean) throw new Error('ឯកសារ SVG មិនត្រឹមត្រូវ');
      fileBuf = clean;
      ext = 'svg';
    } else {
      fileBuf = Buffer.from(m[2], 'base64');
      ext = m[1] === 'jpeg' ? 'jpg' : m[1];
    }
  } else {
    throw new Error('គ្មានទិន្នន័យរូបភាព');
  }

  const fname = `${key}.${ext}`;
  await writeAtomic(path.join(FILES_DIR, fname), fileBuf);

  const record = {
    id, key, type,
    name_km: label,
    name_en: String(name_en || label).trim().slice(0, 50),
    words_km: uniqWords([label, ...(words_km || [])]),
    words_en: uniqWords([name_en, ...(words_en || [])]).filter(w => /[a-z]/i.test(w)),
    mediaType: ext,
    file: fname,
    engine: 'upload',
    createdAt: prev?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (type === 'object') {
    record.kind = options.kind || 'thing';
    record.w = Math.round(clamp(options.w ?? 65, 18, 175));
    record.h = Math.round(clamp(options.h ?? 90, 22, 220));
    record.hand = Boolean(options.hand);
    record.out = Boolean(options.out);
    record.air = Boolean(options.air);
    record.back = Boolean(options.back || record.h > 130);
    record.anim = options.anim || 'none';
    record.cutout = ext !== 'svg' && Boolean(options.cutout);
  } else if (type === 'place') {
    record.indoor = Boolean(options.indoor);
    record.skyTransparent = ext === 'svg' && !record.indoor && Boolean(options.skyTransparent);
    record.fx = options.fx || 'none';
    record.groundColor = options.groundColor || '#a88c5e';
  } else if (type === 'character') {
    record.gender = options.gender === 'f' ? 'f' : 'm';
    record.renderMode = 'sprite';
    record.cutout = ext !== 'svg' && Boolean(options.cutout);
    record.rig = normalizeRig({ scale: options.scale ?? 1 }, record.gender);
  }

  const next = prev ? assets.map(a => (a.id === prev.id ? record : a)) : [...assets, record];
  await persistAssets(next);
  return { asset: record, saved: true };
}

export async function deleteAsset(id) {
  const assets = await loadAssets();
  const target = assets.find(a => a.id === id);
  if (!target) return false;
  for (const fk of ['file', 'headSvgFile', 'backSvgFile', 'frontSvgFile']) {
    if (target[fk]) await rm(path.join(FILES_DIR, path.basename(target[fk])), { force: true }).catch(() => {});
  }
  await persistAssets(assets.filter(a => a.id !== id));
  return true;
}

// ---------- Missing Asset Detector for Stories ----------
const MISSING_CATALOG = [
  // Missing Locations
  { type: 'place', name_km: 'វាំងរាជ', name_en: 'Royal Palace', re: /ព្រះបរមរាជវាំង|រាជវាំង|វាំងរាជ|royal palace|\bpalace\b|\bcastle\b/i },
  { type: 'place', name_km: 'ឆ្នេរសមុទ្រ', name_en: 'Tropical Beach', re: /ឆ្នេរសមុទ្រ|មាត់សមុទ្រ|លើកោះ|កោះស្ងាត់|\bbeach\b|\bisland\b/i },
  { type: 'place', name_km: 'ទឹកជ្រោះ', name_en: 'Waterfall', re: /ទឹកជ្រោះ|ជ្រោះធំ|\bwaterfall\b/i },
  { type: 'place', name_km: 'ហាងកាហ្វេ', name_en: 'Cafe', re: /ហាងកាហ្វេ|\bcafe\b|coffee shop/i },
  { type: 'place', name_km: 'ភោជនីយដ្ឋាន', name_en: 'Restaurant', re: /ភោជនីយដ្ឋាន|ហាងបាយ|ហាងអាហារ|\brestaurant\b/i },
  { type: 'place', name_km: 'ព្រលានយន្តហោះ', name_en: 'Airport', re: /ព្រលានយន្តហោះ|អាកាសយានដ្ឋាន|\bairport\b/i },
  { type: 'place', name_km: 'កំពង់ផែ', name_en: 'Harbor', re: /កំពង់ផែ|\bharbor\b|\bport\b/i },
  { type: 'place', name_km: 'កីឡដ្ឋាន', name_en: 'Stadium', re: /កីឡដ្ឋាន|ទីលានបាល់ទាត់|\bstadium\b/i },
  { type: 'place', name_km: 'ឋានសួគ៌', name_en: 'Cloud Kingdom', re: /ឋានសួគ៌|ទេវលោក|ពិភពវេទមន្ត|\bheaven\b|magic kingdom/i },
  { type: 'place', name_km: 'បាតសមុទ្រ', name_en: 'Underwater Kingdom', re: /បាតសមុទ្រ|នគរបាតាល|ក្រោមសមុទ្រ|\bunderwater\b/i },
  { type: 'place', name_km: 'បណ្ណាល័យ', name_en: 'Library', re: /បណ្ណាល័យ|\blibrary\b/i },
  { type: 'place', name_km: 'ការិយាល័យ', name_en: 'Office', re: /ការិយាល័យ|ក្រុមហ៊ុន|\boffice\b/i },
  { type: 'place', name_km: 'វាលខ្សាច់', name_en: 'Desert', re: /វាលខ្សាច់|\bdesert\b/i },
  { type: 'place', name_km: 'ភ្នំភ្លើង', name_en: 'Volcano', re: /ភ្នំភ្លើង|\bvolcano\b/i },
  { type: 'place', name_km: 'វាលព្រិល', name_en: 'Snowy Mountain', re: /វាលព្រិល|ធ្លាក់ព្រិល|ភ្នំព្រិល|\bsnowy?\b/i },
  // Missing Characters
  { type: 'character', name_km: 'យក្ស', name_en: 'Yaksa Giant', re: /យក្ស|អសុរ|\byaksa\b|\bgiant\b|\bogre\b/i, gender: 'm' },
  { type: 'character', name_km: 'ទេពអប្សរ', name_en: 'Khmer Apsara', re: /ទេពអប្សរ|អប្សរា|\bapsara\b/i, gender: 'f' },
  { type: 'character', name_km: 'ទេវតា', name_en: 'Deity Angel', re: /ទេវតា|ទេពធីតា|\bangel\b|\bfairy\b|\bgoddess\b/i, gender: 'f' },
  { type: 'character', name_km: 'ព្រះនាង', name_en: 'Princess', re: /ព្រះនាង|ម្ចាស់ក្សត្រី|មហាក្សត្រី|\bprincess\b|\bqueen\b/i, gender: 'f' },
  { type: 'character', name_km: 'ព្រះអង្គម្ចាស់', name_en: 'Prince', re: /ព្រះអង្គម្ចាស់|\bprince\b/i, gender: 'm' },
  { type: 'character', name_km: 'តាឥសី', name_en: 'Hermit Sage', re: /តាឥសី|ឥសី|\bhermit\b|\bsage\b/i, gender: 'm' },
  { type: 'character', name_km: 'គ្រូមន្តអាគម', name_en: 'Wizard', re: /គ្រូមន្តអាគម|មេធ្មប់|\bwizard\b|\bwitch\b|\bmage\b/i, gender: 'm' },
  { type: 'character', name_km: 'ចុងភៅ', name_en: 'Chef', re: /ចុងភៅ|\bchef\b/i, gender: 'm' },
  { type: 'character', name_km: 'អ្នកអវកាស', name_en: 'Astronaut', re: /អ្នកអវកាស|\bastronaut\b/i, gender: 'm' },
  { type: 'character', name_km: 'មនុស្សភពផ្កាយ', name_en: 'Alien', re: /មនុស្សភពផ្កាយ|\balien\b/i, gender: 'm' },
  { type: 'character', name_km: 'នីនចា', name_en: 'Ninja', re: /នីនចា|\bninja\b/i, gender: 'm' },
  { type: 'character', name_km: 'ចោរសមុទ្រ', name_en: 'Pirate', re: /ចោរសមុទ្រ|\bpirate\b/i, gender: 'm' },
  { type: 'character', name_km: 'វីរបុរស', name_en: 'Superhero', re: /វីរបុរស|ស៊ូពើហ៊ីរ៉ូ|\bsuperhero\b/i, gender: 'm' },
  { type: 'character', name_km: 'នាងមច្ឆា', name_en: 'Mermaid', re: /នាងមច្ឆា|មច្ឆា|\bmermaid\b/i, gender: 'f' },
  // Missing Objects
  { type: 'object', name_km: 'ទូកង', name_en: 'Khmer Dragon Boat', re: /ទូកង|ទូកប្រណាំង|dragon boat/i },
  { type: 'object', name_km: 'ដាវភ្លើង', name_en: 'Magic Fire Sword', re: /ដាវភ្លើង|ដាវវេទមន្ត|ដាវមាស|magic sword|fire sword/i },
  { type: 'object', name_km: 'កញ្ចក់វេទមន្ត', name_en: 'Magic Mirror', re: /កញ្ចក់វេទមន្ត|magic mirror/i },
  { type: 'object', name_km: 'ថ្នាំវេទមន្ត', name_en: 'Magic Potion', re: /ថ្នាំវេទមន្ត|ទឹកវេទមន្ត|magic potion|\bpotion\b/i },
  { type: 'object', name_km: 'ដ្រូន', name_en: 'Drone', re: /ដ្រូន|\bdrone\b/i },
  { type: 'object', name_km: 'កាហ្វេ', name_en: 'Coffee Cup', re: /កែវកាហ្វេ|ផឹកកាហ្វេ|កាហ្វេ|\bcoffee\b/i },
  { type: 'object', name_km: 'តែទឹកដោះគោ', name_en: 'Milk Tea', re: /តែទឹកដោះគោ|bubble tea|\bboba\b/i },
  { type: 'object', name_km: 'គុយទាវ', name_en: 'Noodle Bowl', re: /គុយទាវ|នំបញ្ចុក|\bnoodles?\b/i },
  { type: 'object', name_km: 'ចេតិយ', name_en: 'Khmer Stupa', re: /ចេតិយ|\bstupa\b/i },
  { type: 'object', name_km: 'សត្វភីនិក', name_en: 'Phoenix', re: /សត្វភីនិក|ភីនិក|\bphoenix\b/i },
  { type: 'object', name_km: 'យូនីខន', name_en: 'Unicorn', re: /យូនីខន|សេះមានស្លាប|\bunicorn\b|\bpegasus\b/i },
];

export async function detectMissing(text, deep = false) {
  const src = String(text || '').slice(0, 12000);
  if (!src.trim()) return [];
  const saved = await loadAssets();
  const hasSaved = (type, km, en) => saved.some(a => a.type === type && (
    [a.name_km, ...(a.words_km || [])].some(w => w && w === km) ||
    (en && [a.name_en, ...(a.words_en || [])].some(w => w && w.toLowerCase() === en.toLowerCase()))
  ));

  const found = [];
  for (const item of MISSING_CATALOG) {
    if (item.re.test(src) && !hasSaved(item.type, item.name_km, item.name_en)) {
      found.push({ type: item.type, name_km: item.name_km, name_en: item.name_en, gender: item.gender });
    }
  }

  if (deep) {
    const cfg = await loadConfig();
    const avail = await detectEngines(cfg);
    const prompt = `Read this Khmer/English story and list up to 6 IMPORTANT missing locations (place), special characters (character), or special objects/creatures (object) that are NOT in our built-in library.
Built-in places: ${Object.values(PLACES).join(', ')}.
Built-in character looks: farmer, boy, girl, father, mother, grandpa, grandma, monk, doctor, police, king, ghost, robot, talking forest/farm animals.
Return ONLY JSON: { "missing": [{ "type": "object"|"place"|"character", "name_km": "Khmer name", "name_en": "English name", "description": "short visual description", "gender": "m"|"f" }] }

Story:
${src.slice(0, 4000)}`;
    try {
      let aiRes = null;
      if (avail.gemini.ready) aiRes = await askGeminiVector(prompt, cfg);
      else if (avail.claude.ready) aiRes = await askClaude(prompt, cfg);
      else if (avail.openai.ready) aiRes = await askOpenAIVector(prompt, cfg);
      else if (avail.ollama.ready) aiRes = await askOllamaVector(prompt, cfg);
      for (const m of aiRes?.missing || []) {
        if (!['object', 'place', 'character'].includes(m.type) || !m.name_km) continue;
        if (hasSaved(m.type, m.name_km, m.name_en)) continue;
        if (found.some(f => f.type === m.type && (f.name_km === m.name_km || (m.name_en && f.name_en?.toLowerCase() === m.name_en.toLowerCase())))) continue;
        found.push({
          type: m.type,
          name_km: String(m.name_km).trim().slice(0, 40),
          name_en: String(m.name_en || '').trim().slice(0, 40),
          description: String(m.description || '').trim().slice(0, 140),
          gender: m.gender === 'f' ? 'f' : 'm',
        });
      }
    } catch (e) {
      console.error('[ai-draw:detect]', e.message || e);
    }
  }

  return found.slice(0, 12);
}

// ---------- HTTP API Router (mounted in server.js via 1 line) ----------
export async function handleAiAssets(req, res, p) {
  if (await handleFunnySkill(req, res, p)) return true;
  if (!p.startsWith('/api/ai-assets')) return false;

  if (req.method === 'GET' && p === '/api/ai-assets') {
    const [assets, cfg] = await Promise.all([loadAssets(), loadConfig()]);
    const engines = await detectEngines(cfg);
    json(res, 200, { assets, engines, config: publicConfig(cfg) });
    return true;
  }

  if (req.method === 'GET' && p.startsWith('/api/ai-assets/file/')) {
    const name = path.basename(p.slice('/api/ai-assets/file/'.length));
    if (!/^[a-z0-9_-]+\.(svg|png|jpg|webp)$/i.test(name)) { json(res, 400, { error: 'bad file' }); return true; }
    const file = path.join(FILES_DIR, name);
    const st = await stat(file).catch(() => null);
    if (!st?.isFile()) { json(res, 404, { error: 'not found' }); return true; }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(name).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Content-Length': data.length,
    });
    res.end(data);
    return true;
  }

  if (req.method === 'POST' && p === '/api/ai-assets/draw') {
    try {
      const b = await readBody(req);
      const out = await drawAsset({
        type: b.type,
        name: b.name,
        description: b.description || '',
        engine: b.engine,
        imageMode: b.imageMode,
        options: b.options || {},
        saveNow: b.saveNow !== false,
        existingId: b.existingId || null,
      });
      json(res, 200, out);
    } catch (e) {
      console.error('[ai-draw]', e);
      json(res, 400, { error: e.message || 'គូររូបមិនបាន' });
    }
    return true;
  }

  if (req.method === 'POST' && p === '/api/ai-assets/upload') {
    try {
      const b = await readBody(req);
      const out = await saveUploadedAsset(b);
      json(res, 200, out);
    } catch (e) {
      console.error('[ai-draw:upload]', e);
      json(res, 400, { error: e.message || 'រក្សាទុកមិនបាន' });
    }
    return true;
  }

  if (req.method === 'POST' && p === '/api/ai-assets/detect') {
    try {
      const b = await readBody(req);
      const missing = await detectMissing(b.text || '', Boolean(b.deep));
      json(res, 200, { missing });
    } catch (e) {
      json(res, 400, { error: e.message || 'ពិនិត្យមិនបាន' });
    }
    return true;
  }

  if (p === '/api/ai-assets/config') {
    if (req.method === 'GET') {
      const cfg = await loadConfig();
      json(res, 200, { config: publicConfig(cfg), engines: await detectEngines(cfg) });
      return true;
    }
    if (req.method === 'POST') {
      try {
        const b = await readBody(req);
        const config = await saveConfig(b);
        json(res, 200, { config, engines: await detectEngines(await loadConfig()) });
      } catch (e) {
        json(res, 400, { error: e.message });
      }
      return true;
    }
  }

  if (req.method === 'DELETE' && p.startsWith('/api/ai-assets/')) {
    const id = p.slice('/api/ai-assets/'.length);
    const ok = await deleteAsset(id);
    json(res, ok ? 200 : 404, ok ? { ok: true } : { error: 'not found' });
    return true;
  }

  json(res, 405, { error: 'method' });
  return true;
}
