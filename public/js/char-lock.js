// Smart Random Character Face/Appearance DNA & Series Character Lock Registry.
//   - New standalone story -> fresh random distinct faces, hair, outfits, and accessories (never clones).
//   - Series / Multi-episode story -> locks EVERY character's look, face DNA, name, gender & voice anchor
//     so characters never swap or confuse across episodes, parts, reloads, or multiple Chrome tabs!
import { Stage } from './stage.js';
import { LOOK } from './rig.js';
import { analyzeKhmerName, alignLookWithGender } from './khmer-identity.js';
import { ensureAutoCharactersForStory, registerAutoLook } from './auto-cast-ai.js';

const LS_KEY = 'kas-series-locks-v1';
const DNA_KEYS = ['skin', 'hair', 'style', 'shirt', 'pants', 'krama', 'band', 'glasses'];

// Non-human / sacred / uniform looks whose core silhouettes stay recognizable
const KEEP_STYLE_LOOKS = new Set([
  'monk', 'doctor', 'doctorf', 'police', 'king', 'prince', 'princess',
  'angel', 'angelf', 'yak', 'yakf', 'ghost', 'chef', 'worker', 'delivery',
  'robot', 'robot_mech', 'robot_nano', 'robot_cyber', 'robot_gold',
  'ap', 'preta', 'prey', 'bananaghost', 'kanto_kh', 'sorcerer', 'taihong', 'banyanghost',
  'mummy', 'mummy_queen', 'zombie', 'vampire', 'skeleton', 'franken', 'wellghost', 'clown_scary', 'ugly_witch', 'plague_doc',
  'asian_dragon', 'khmer_naga', 'euro_dragon', 'ice_dragon', 'phoenix_myth', 'unicorn_myth', 'griffin_myth', 'kitsune_myth', 'kingkong', 'godzilla',
  'hero_iron', 'hero_cap', 'hero_spider', 'hero_thor', 'hero_hulk', 'hero_panther', 'hero_strange',
  'hero_bat', 'hero_super', 'hero_wonder', 'hero_flash', 'hero_aqua', 'hero_saiyan', 'hero_ultra',
]);

const SKIN_POOL = ['#c88b62', '#d2976b', '#dc9f74', '#e3ae83', '#ebb990', '#be8158'];
const HAIR_YOUNG = ['#1b1514', '#231918', '#2d1f1c', '#18141a', '#35241f', '#241a22'];
const HAIR_OLD = ['#dcd6cf', '#e9e4dc', '#c9c3bc', '#bdb6ae', '#f0ebe3'];
const SHIRT_POOL = [
  '#3f7d58', '#e2a032', '#d9587a', '#2f9a94', '#2f78b7', '#9a4f8c', '#c8503c',
  '#5b86b8', '#b8863b', '#2f8f8a', '#d98a4a', '#4f9bd1', '#e07a34', '#7a5a9a',
  '#4a8f6a', '#c94f6d', '#3e6fa8', '#d69c3a',
];
const PANTS_POOL = [
  '#3b4a6b', '#31506e', '#4b3b78', '#233a55', '#33363f', '#2f6b5c', '#57407a',
  '#4a5a3f', '#7a3550', '#3f4f7a', '#5a4a3c', '#2b3342', '#3f5a5a', '#6b3e4e',
];
const KRAMA_POOL = ['#c8343a', '#3a62a8', '#3f8f7d', '#e8b23a', '#b8404a', '#4f7f4a'];
const STYLE_MALE = ['short', 'spiky'];
const STYLE_FEMALE = ['pony', 'bob', 'long', 'bun'];
const STYLE_ELDER_M = ['bald', 'short'];
const STYLE_ELDER_F = ['bun', 'bob'];

const hashStr = s => {
  let h = 2166136261;
  const txt = String(s || '');
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const prng = seed => {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];

export function seriesKeyFor(story) {
  if (!story) return '';
  if (story.seriesId) return story.seriesId;
  const baseTitle = String(story.title?.km || story.title?.en || story.id || 'series')
    .replace(/\s*(?:វគ្គទី|ភាគទី|ep\.?|episode|part)\s*[០-៩\d]+.*$/i, '')
    .trim().toLowerCase();
  return `ser_${hashStr(baseTitle || story.id).toString(36)}`;
}

// ---------- Local + Server-Synced Registry ----------
let registry = loadLocalRegistry();
function loadLocalRegistry() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch { return {}; }
}
function saveLocalRegistry() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(registry)); } catch { /* ignore */ }
}

export async function syncLocksFromServer() {
  if (typeof fetch !== 'function') return registry;
  try {
    const r = await fetch('/api/series-locks');
    if (!r.ok) return registry;
    const j = await r.json();
    if (j?.locks && typeof j.locks === 'object') {
      for (const [k, v] of Object.entries(j.locks)) {
        if (!registry[k] || (v.updatedAt || 0) >= (registry[k].updatedAt || 0)) registry[k] = v;
      }
      saveLocalRegistry();
    }
  } catch { /* offline / server older */ }
  return registry;
}

async function pushLockToServer(entry) {
  if (typeof fetch !== 'function' || !entry?.id) return;
  try {
    await fetch('/api/series-locks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
  } catch { /* offline ok */ }
}

export function getLockedSeries(story) {
  const sid = seriesKeyFor(story);
  return sid && registry[sid]?.locked ? registry[sid] : null;
}
export function listLockedSeries() {
  return Object.values(registry).filter(e => e?.id).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

// ---------- Random Distinct Face / Outfit DNA Generator ----------
export function generateFaceDna(look, { seed = Math.floor(Math.random() * 1e9), usedShirts = new Set(), usedFaces = new Set(), role = 'h', gender = 'm' } = {}) {
  const L = LOOK[look];
  if (!L || L.head || L.quadruped || L._worldSpec) return null; // keep animals/robots/yaksha/world-pack silhouettes untouched
  const r = prng(seed);

  const isOld = look.startsWith('grandpa') || look.startsWith('grandma');
  const isFem = gender === 'f' || ['girl', 'girl2', 'sportyf', 'mother', 'grandma', 'grandma2', 'kidf', 'woman', 'woman2', 'doctorf', 'officef', 'teacher', 'princess', 'singer', 'angelf'].includes(look);

  if (KEEP_STYLE_LOOKS.has(look)) {
    // Only subtle natural skin/hair uniqueness so uniforms & sacred looks stay authentic
    return {
      skin: pick(SKIN_POOL, r),
      hair: isOld ? pick(HAIR_OLD, r) : pick(HAIR_YOUNG, r),
      faceSeed: Math.floor(r() * 999999),
      keepUniform: true,
    };
  }

  let shirt = pick(SHIRT_POOL.filter(c => !usedShirts.has(c)), r) || pick(SHIRT_POOL, r);
  usedShirts.add(shirt);
  const pants = pick(PANTS_POOL, r);
  const skin = pick(SKIN_POOL, r);
  const hair = isOld ? pick(HAIR_OLD, r) : pick(HAIR_YOUNG, r);
  const stylePool = isOld ? (isFem ? STYLE_ELDER_F : STYLE_ELDER_M) : (isFem ? STYLE_FEMALE : STYLE_MALE);

  let style = pick(stylePool, r);
  // Avoid identical (skin + hair + style) combinations across cast members
  for (let i = 0; i < 6 && usedFaces.has(`${skin}|${hair}|${style}`); i++) {
    style = pick(stylePool, r);
  }
  usedFaces.add(`${skin}|${hair}|${style}`);

  const dna = {
    skin,
    hair,
    style,
    shirt,
    pants,
    faceSeed: Math.floor(r() * 999999),
  };
  if (r() < 0.28) dna.krama = pick(KRAMA_POOL, r);
  if (look === 'teacher' || (!isOld && r() < 0.14)) dna.glasses = 1;
  if (look === 'sporty' || look === 'sportyf') dna.band = pick(['#c8343a', '#f3c94b', '#2f78b7', '#2f9a94'], r);
  return dna;
}

// ---------- Non-Destructive Runtime Overlay (try/finally safe) ----------
const activeSnapshots = new WeakMap();
export function applyDnaToLook(lookKey, dna) {
  const L = LOOK[lookKey];
  if (!L || !dna || L._customSprite) return null;
  const snap = {};
  for (const k of DNA_KEYS) {
    if (dna[k] === undefined) continue;
    snap[k] = Object.hasOwn(L, k) ? L[k] : undefined;
    L[k] = dna[k];
  }
  return snap;
}
export function restoreLookSnap(lookKey, snap) {
  const L = LOOK[lookKey];
  if (!L || !snap) return;
  for (const [k, v] of Object.entries(snap)) {
    if (v === undefined) delete L[k]; else L[k] = v;
  }
}
export function withCharacterDna(lookKey, dna, fn) {
  const snap = applyDnaToLook(lookKey, dna);
  try { return fn(); }
  finally { restoreLookSnap(lookKey, snap); }
}

// ---------- Enforce Series Lock or Randomize New Story Cast ----------
export function lockSeriesCast(story, locked = true) {
  if (!story?.cast) return null;
  const sid = seriesKeyFor(story);
  story.seriesId = sid;
  story.castLocked = locked;
  const snapCast = {};
  for (const [role, c] of Object.entries(story.cast)) {
    snapCast[role] = {
      name: { km: c.name?.km || '', en: c.name?.en || '' },
      gender: c.gender || 'm',
      look: c.look || 'boy',
      dna: c.dna ? { ...c.dna } : null,
      autoSpec: c.autoSpec || null,
      autoProfile: c.autoProfile || null,
      locked: c.locked !== false,
    };
  }
  const entry = {
    id: sid,
    titleKm: story.title?.km || '',
    titleEn: story.title?.en || '',
    locked,
    cast: snapCast,
    updatedAt: Date.now(),
  };
  registry[sid] = entry;
  saveLocalRegistry();
  pushLockToServer(entry);
  return entry;
}

export function deleteLockedSeries(id) {
  delete registry[id];
  saveLocalRegistry();
  if (typeof fetch === 'function') fetch('/api/series-locks/' + encodeURIComponent(id), { method: 'DELETE' }).catch(() => {});
}

// Ensures every character in `story` has unique random face DNA on new stories,
// OR inherits the exact locked cast (face, hair, outfit, look, name) across series episodes!
export function ensureStoryCharacterDna(story, { forceRandom = false, onlyUnlocked = false } = {}) {
  if (!story?.cast) return story;
  const sid = seriesKeyFor(story);
  story.seriesId = sid;

  const isSeries = (story.chapters?.some(c => (c.ep || 1) > 1)) || Boolean(story.castLocked) || Boolean(getLockedSeries(story));
  const lockedEntry = !forceRandom ? getLockedSeries(story) : null;

  const usedShirts = new Set();
  const usedFaces = new Set();
  // First honor all locked characters so new/unlocked side characters never collide with them!
  for (const [role, c] of Object.entries(story.cast)) {
    const rec = lockedEntry?.cast?.[role];
    if (rec && !forceRandom) {
      c.look = rec.look || c.look;
      c.gender = rec.gender || c.gender;
      if (rec.autoSpec) { c.autoSpec = rec.autoSpec; registerAutoLook(rec.autoSpec); }
      if (rec.autoProfile) c.autoProfile = { ...rec.autoProfile };
      if (rec.dna) c.dna = { ...rec.dna };
      c.locked = true;
    }
    // Auto-repair unmistakable Khmer name gender & age mismatches (e.g. ពិសី, តាប៊ុនធី, យាយមុំ, ម៉ាក់សុភា, កុមារាមករា!)
    const ni = analyzeKhmerName(c.name?.km || '', c.name?.en || '');
    const MALE_LOOKS = ['delivery', 'worker', 'boy', 'kid', 'man', 'man2', 'sporty', 'office', 'doctor', 'father', 'grandpa', 'grandpa2'];
    const FEMALE_LOOKS = ['girl', 'girl2', 'kidf', 'woman', 'woman2', 'sportyf', 'officef', 'doctorf', 'mother', 'grandma', 'grandma2'];
    if (ni.gender && c.gender !== ni.gender) {
      c.gender = ni.gender;
      if (c.autoSpec && c.autoSpec.gender !== ni.gender) { c.autoSpec = null; c.dna = null; }
      else {
        const fixedLook = alignLookWithGender(c.look, ni.gender);
        if (fixedLook !== c.look) { c.look = fixedLook; c.dna = null; }
      }
    } else if (ni.gender === 'f' && MALE_LOOKS.includes(c.look)) {
      c.look = alignLookWithGender(c.look, 'f');
      c.dna = null;
    } else if (ni.gender === 'm' && FEMALE_LOOKS.includes(c.look)) {
      c.look = alignLookWithGender(c.look, 'm');
      c.dna = null;
    }
    // Symmetric age-tier repair when title is unambiguous
    if (ni.isElderF && !['grandma', 'grandma2'].includes(c.look)) {
      c.gender = 'f'; c.look = 'grandma'; if (c.autoSpec?.ageTier !== 'elder') c.autoSpec = null; c.dna = null;
    } else if (ni.isElderM && !['grandpa', 'grandpa2'].includes(c.look)) {
      c.gender = 'm'; c.look = 'grandpa'; if (c.autoSpec?.ageTier !== 'elder') c.autoSpec = null; c.dna = null;
    } else if (ni.isChild && ['grandma', 'grandma2', 'grandpa', 'grandpa2', 'mother', 'father', 'woman', 'man'].includes(c.look)) {
      c.look = (c.gender === 'f') ? 'kidf' : 'kid';
      if (c.autoSpec && c.autoSpec.ageTier !== 'child') c.autoSpec = null;
      c.dna = null;
    } else if (ni.isYoung && !ni.isChild && ['grandma', 'grandma2', 'grandpa', 'grandpa2'].includes(c.look)) {
      c.look = (c.gender === 'f') ? 'girl' : 'boy';
      if (c.autoSpec && c.autoSpec.ageTier === 'elder') c.autoSpec = null;
      c.dna = null;
    } else if (ni.isAdult && ['kid', 'kidf', 'grandma', 'grandma2', 'grandpa', 'grandpa2'].includes(c.look)) {
      c.look = (c.gender === 'f') ? (['ម៉ាក់', 'ម៉ែ', 'ម្តាយ', 'ម្ដាយ', 'អ្នកម្តាយ', 'អ្នកម្ដាយ', 'អ្នកម៉ាក់'].includes(ni.title) ? 'mother' : 'woman')
        : (['ប៉ា', 'ពុក', 'ឪពុក', 'លោកប៉ា', 'លោកឪពុក'].includes(ni.title) ? 'father' : 'man');
      if (c.autoSpec && (c.autoSpec.ageTier === 'child' || c.autoSpec.ageTier === 'elder')) c.autoSpec = null;
      c.dna = null;
    }
    if (c.dna?.shirt) usedShirts.add(c.dna.shirt);
    if (c.dna?.skin && c.dna?.hair && c.dna?.style) usedFaces.add(`${c.dna.skin}|${c.dna.hair}|${c.dna.style}`);
  }

  const baseSeed = forceRandom ? Math.floor(Math.random() * 1e9) : hashStr(`${sid}:${story.seed || 1}`);
  let idx = 0;
  for (const [role, c] of Object.entries(story.cast)) {
    idx++;
    if (onlyUnlocked && c.locked && c.dna) continue;
    if (!forceRandom && c.dna) continue;
    c.dna = generateFaceDna(c.look, {
      seed: baseSeed + idx * 9973 + (forceRandom ? Math.floor(Math.random() * 77777) : 0),
      usedShirts,
      usedFaces,
      role,
      gender: c.gender,
    });
  }

  // Built-In Automatic AI Character Artist: draws bespoke looks for any new character name / mismatch
  // recognizing female/male, child/young/adult/elder, and story occupation — ZERO manual clicks!
  if (!forceRandom) {
    try { ensureAutoCharactersForStory(story, { forceRedraw: false, save: true }); } catch (e) { console.warn('[auto-cast-ai]', e?.message || e); }
  }

  // Auto-lock multi-episode series so future episodes keep exact characters!
  if (isSeries && !story.castLocked && !forceRandom) {
    lockSeriesCast(story, true);
  }
  return story;
}

export function randomizeOneCharacter(story, role) {
  const c = story?.cast?.[role];
  if (!c) return null;
  const usedShirts = new Set();
  const usedFaces = new Set();
  for (const [r, other] of Object.entries(story.cast)) {
    if (r === role) continue;
    if (other.dna?.shirt) usedShirts.add(other.dna.shirt);
    if (other.dna?.skin) usedFaces.add(`${other.dna.skin}|${other.dna.hair}|${other.dna.style}`);
  }
  c.dna = generateFaceDna(c.look, {
    seed: Math.floor(Math.random() * 1e9) + Date.now(),
    usedShirts,
    usedFaces,
    role,
    gender: c.gender,
  });
  if (story.castLocked) lockSeriesCast(story, true);
  return c.dna;
}

// ---------- Stage Hook Installation (Chains Safely with scene-realism-plus) ----------
let installed = false;
export function installCharLockStageHook() {
  if (installed) return;
  installed = true;

  const prevBefore = Stage.prototype._beforeActor;
  const prevAfter = Stage.prototype._afterActor;
  let pendingLook = null;
  let pendingSnap = null;

  Stage.prototype._beforeActor = function (c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
    const castChar = ctxInfo?.tl?.story?.cast?.[actor?.role];
    if (look?.startsWith('auto_') && !LOOK[look] && castChar?.autoSpec) {
      registerAutoLook(castChar.autoSpec);
    }
    const dna = castChar?.dna;
    pendingLook = null;
    pendingSnap = null;
    if (dna && look) {
      pendingSnap = applyDnaToLook(look, dna);
      pendingLook = look;
    }
    if (prevBefore) prevBefore.call(this, c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
  };

  Stage.prototype._afterActor = function (c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
    if (prevAfter) prevAfter.call(this, c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
    if (pendingLook && pendingSnap) {
      restoreLookSnap(pendingLook, pendingSnap);
      pendingLook = null;
      pendingSnap = null;
    }
  };
}
