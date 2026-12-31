// Unified Story Voice Settings: Microsoft Edge TTS (DEFAULT · Fast & Free) + Optional VoxCPM2-Khmer Cloud GPU Pool.
// Works identically on both Web App and Python Desktop App.
import { analyzeKhmerName } from './khmer-identity.js';
import { getRememberedVoice, rememberCharacterVoice } from './voice-continuity.js';
import { WORLD_CHARS_MAP } from './world-pack-data.js';

const LS_KEY = 'kas-voxcpm-story-v1';
const LS_PROVIDER_KEY = 'kas-tts-provider-v1';

export const SPEED_PROFILES = {
  fast:     { steps: 6,  batchMaxBeats: 1, batchMaxChars: 9999, groupByEmotion: false, maxParallelCloud: 2, maxParallelLocal: 12, model: 'sumnim/VoxCPM2-Khmer' },
  balanced: { steps: 8,  batchMaxBeats: 1, batchMaxChars: 9999, groupByEmotion: false, maxParallelCloud: 2, maxParallelLocal: 10, model: 'sumnim/VoxCPM2-Khmer' },
  studio:   { steps: 20, batchMaxBeats: 1, batchMaxChars: 9999, groupByEmotion: false, maxParallelCloud: 1, maxParallelLocal: 6,  model: 'sumnim/VoxCPM2-Khmer' },
};

const DEFAULT_PREFS = {
  humanStyle: 'normal',       // Tune preset id for narrator/default (VoxCPM2)
  speedMode: 'fast',          // 'fast' | 'balanced' | 'studio'
  cloneMode: 'reference',     // 'reference' | 'ultimate' | 'design'
  mastering: 'cinema',        // 'cinema' | 'studio_clean' | 'clarity' | 'broadcast' | 'trim'
  emotionStyleMode: 'strict', // 'strict' (100% locked character voice) | 'gentle' | 'expressive'
  useStyleTag: true,
  cleanRefNoise: true,
  consistentCast: true,
  singleVoiceAllRoles: false, // keep Narrator/Child/Elder/Male/Female distinct & locked by default!
  roleRefs: { n: '', h: '', f: '', e: '', x: '' }, // optional voice profile ID per role (VoxCPM2)
};

const listeners = new Set();
const providerListeners = new Set();

function loadProvider() {
  try {
    const saved = String(localStorage.getItem(LS_PROVIDER_KEY) || '').trim().toLowerCase();
    return ['hybrid', 'edge', 'voxcpm'].includes(saved) ? saved : 'hybrid';
  } catch {
    return 'hybrid';
  }
}

let activeProvider = loadProvider();

export function getActiveTtsProvider() {
  return ['hybrid', 'edge', 'voxcpm'].includes(activeProvider) ? activeProvider : 'hybrid';
}

export function setActiveTtsProvider(provider) {
  const raw = String(provider || '').trim().toLowerCase();
  const next = ['hybrid', 'edge', 'voxcpm'].includes(raw) ? raw : 'hybrid';
  activeProvider = next;
  try { localStorage.setItem(LS_PROVIDER_KEY, next); } catch { /* ignore */ }
  for (const fn of providerListeners) {
    try { fn(next); } catch (e) { console.error('[tts-studio]', e); }
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('kas:tts-provider-changed', { detail: { provider: next } }));
  }
  return activeProvider;
}

export function onTtsProviderChange(fn) {
  providerListeners.add(fn);
  return () => providerListeners.delete(fn);
}

function loadPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY)) || {};
    const speedMode = ['fast', 'balanced', 'studio'].includes(raw.speedMode) ? raw.speedMode : 'fast';
    return {
      ...DEFAULT_PREFS,
      ...raw,
      speedMode,
      cloneMode: ['ultimate', 'reference', 'design'].includes(raw.cloneMode) ? raw.cloneMode : 'reference',
      mastering: ['cinema', 'studio_clean', 'clarity', 'broadcast', 'trim', 'none'].includes(raw.mastering) ? raw.mastering : 'cinema',
      emotionStyleMode: ['strict', 'gentle', 'expressive'].includes(raw.emotionStyleMode) ? raw.emotionStyleMode : 'strict',
      useStyleTag: raw.useStyleTag !== false,
      cleanRefNoise: raw.cleanRefNoise !== false,
      singleVoiceAllRoles: Boolean(raw.singleVoiceAllRoles),
      roleRefs: { ...DEFAULT_PREFS.roleRefs, ...(raw.roleRefs || {}) },
    };
  } catch {
    return { ...DEFAULT_PREFS, roleRefs: { ...DEFAULT_PREFS.roleRefs } };
  }
}

let prefs = loadPrefs();

export function getStoryVoicePrefs() {
  return { ...prefs, roleRefs: { ...prefs.roleRefs }, speedProfile: SPEED_PROFILES[prefs.speedMode] || SPEED_PROFILES.fast };
}

export function setStoryVoicePrefs(patch = {}) {
  const nextRefs = patch.roleRefs ? { ...prefs.roleRefs, ...patch.roleRefs } : { ...prefs.roleRefs };
  const nextSpeed = ['fast', 'balanced', 'studio'].includes(patch.speedMode ?? prefs.speedMode) ? (patch.speedMode ?? prefs.speedMode) : 'balanced';
  prefs = {
    ...prefs,
    ...patch,
    speedMode: nextSpeed,
    cloneMode: ['ultimate', 'reference', 'design'].includes(patch.cloneMode ?? prefs.cloneMode) ? (patch.cloneMode ?? prefs.cloneMode) : prefs.cloneMode,
    mastering: ['cinema', 'studio_clean', 'clarity', 'broadcast', 'trim', 'none'].includes(patch.mastering ?? prefs.mastering) ? (patch.mastering ?? prefs.mastering) : prefs.mastering,
    emotionStyleMode: ['strict', 'gentle', 'expressive'].includes(patch.emotionStyleMode ?? prefs.emotionStyleMode) ? (patch.emotionStyleMode ?? prefs.emotionStyleMode) : prefs.emotionStyleMode,
    singleVoiceAllRoles: typeof patch.singleVoiceAllRoles === 'boolean' ? patch.singleVoiceAllRoles : prefs.singleVoiceAllRoles,
    roleRefs: nextRefs,
  };
  try { localStorage.setItem(LS_KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
  for (const fn of listeners) {
    try { fn(getStoryVoicePrefs()); } catch (e) { console.error('[tts-studio]', e); }
  }
  return getStoryVoicePrefs();
}

export function onStoryVoicePrefsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const GEMINI_EMOTION_TAGS = {
  happy: 'friendly',
  excited: 'excited',
  laugh: 'laugh',
  cry: 'sad',
  sad: 'sad',
  sigh: 'sad',
  scared: 'surprised',
  surprised: 'surprised',
  angry: 'angry',
  urgent: 'urgent',
  love: 'calm',
  pleading: 'sad',
  relieved: 'calm',
  proud: 'excited',
  whisper: 'whisper',
  curious: 'question',
  confused: 'question',
  smug: 'comedy',
  dizzy: 'sad',
  comedy: 'comedy',
};

const EDGE_EMOTION_TAGS = {
  happy: 'happy, cheerful, warm',
  excited: 'excited, energetic',
  laugh: 'laughing warmly',
  cry: 'crying softly, tearful',
  sad: 'sadly, heavy-hearted, soft',
  sigh: 'sighing softly, weary',
  scared: 'scared, trembling',
  surprised: 'surprised, amazed',
  angry: 'angry, stern',
  urgent: 'urgent, hurried',
  love: 'tenderly, affectionate',
  pleading: 'pleading, earnest, tender',
  relieved: 'relieved, exhaling warmly',
  proud: 'proud, confident, smiling',
  whisper: 'whispering softly',
  curious: 'curious, gently questioning',
  confused: 'confused, hesitant',
  smug: 'smug, playful',
  dizzy: 'exhausted, breathless',
  comedy: 'playfully, lighthearted',
};

export function geminiEmotionTag(emo, humanStyle = 'normal') {
  if (emo && GEMINI_EMOTION_TAGS[emo]) return GEMINI_EMOTION_TAGS[emo];
  return humanStyle || 'normal';
}

export const GEMINI_EMOTION_PROMPTS = {
  happy: 'bright smiling cheerful warm happy voice',
  excited: 'excited enthusiastic joyful upbeat energetic voice',
  laugh: 'laughing happily, giggling amused cheerful voice',
  cry: 'crying tearful trembling sobbing emotional soft voice',
  sad: 'sad sorrowful gentle quiet melancholic voice',
  sigh: 'tired sighing exhaling heavy weary soft voice',
  scared: 'scared frightened trembling panicked breathless anxious voice',
  surprised: 'shocked surprised amazed startled gasp voice',
  angry: 'angry stern intense firm frustrated shouting voice',
  urgent: 'urgent dramatic tense fast breaking serious voice',
  love: 'warm tender affectionate gentle loving soft voice',
  pleading: 'pleading begging earnest hopeful soft desperate voice',
  relieved: 'relieved warm exhaling peaceful comfortable gentle voice',
  proud: 'proud confident triumphant warm strong voice',
  whisper: 'whispering softly quiet hushed breathy secret voice',
  curious: 'curious inquisitive interested rising questioning tone',
  confused: 'confused puzzled hesitant questioning unsure tone',
  smug: 'smug confident teasing playful amused smirk voice',
  dizzy: 'dizzy exhausted weak slow tired breathless voice',
  comedy: 'funny playful joking witty amused voice',
};

const CHILD_LOOKS = new Set(['kid', 'kidf', 'robot_nano']);
const ELDER_M_LOOKS = new Set(['grandpa', 'grandpa2', 'king', 'monk']);
const ELDER_F_LOOKS = new Set(['grandma', 'grandma2']);
const YOUNG_M_LOOKS = new Set(['boy']);
const YOUNG_F_LOOKS = new Set(['girl', 'girl2', 'sportyf']);
const SMALL_ANIMALS = new Set(['rabbit', 'mouse', 'squirrel', 'bird', 'parrot', 'chicken', 'duck', 'cat', 'frog', 'turtle']);

// Accurate age/gender/role mapping from Studio 2D & World Pack characters -> Edge TTS formant-preserved profiles
const LOOK_TO_EDGE_VOICE = {
  boy: 'Achird',
  kid: 'Puck',
  girl: 'Leda',
  kidf: 'Leda',
  girl2: 'Zephyr',
  sporty: 'Fenrir',
  sportyf: 'Laomedeia',
  farmer: 'Umbriel',
  father: 'Orus',
  mother: 'Sulafat',
  grandpa: 'Algenib',
  grandpa2: 'Enceladus',
  grandma: 'Vindemiatrix',
  grandma2: 'Gacrux',
  man: 'Puck',
  man2: 'Sadachbia',
  woman: 'Kore',
  woman2: 'Autonoe',
  monk: 'Schedar',
  doctor: 'Iapetus',
  doctorf: 'Erinome',
  police: 'Orus',
  king: 'Alnilam',
  office: 'Algieba',
  officef: 'Despina',
  chef: 'Sadachbia',
  worker: 'Umbriel',
  delivery: 'Puck',
  singer: 'Aoede',
  teacher: 'Erinome',
  prince: 'Algieba',
  princess: 'Callirrhoe',
  angel: 'Charon',
  angelf: 'Achernar',
  yak: 'Alnilam',
  yakf: 'Pulcherrima',
  rabbit: 'Leda',
  monkey: 'Puck',
  tiger: 'Alnilam',
  lion: 'Alnilam',
  elephant: 'Enceladus',
  bear: 'Algenib',
  panda: 'Umbriel',
  wolf: 'Algenib',
  fox: 'Algieba',
  dog: 'Achird',
  cat: 'Callirrhoe',
  mouse: 'Leda',
  squirrel: 'Zephyr',
  bird: 'Aoede',
  parrot: 'Laomedeia',
  owl: 'Sadaltager',
  chicken: 'Sadachbia',
  duck: 'Puck',
  frog: 'Umbriel',
  crocodile: 'Algenib',
  turtle: 'Enceladus',
  ghost: 'Enceladus',
  robot: 'Iapetus',
  robot_mech: 'Alnilam',
  robot_nano: 'Leda',
  robot_cyber: 'Algieba',
  // Traditional & Ancient Khmer Roles
  tapos: 'Algenib',
  tapos_elder: 'Enceladus',
  sil_man: 'Schedar',
  sil_woman: 'Sulafat',
  don_chee: 'Vindemiatrix',
  meanop: 'Puck',
  meanop_scholar: 'Algieba',
  neang_kanya: 'Zephyr',
  acha_wat: 'Algenib',
  kru_khmer: 'Enceladus',
  brahmin: 'Schedar',
  angkor_warrior: 'Fenrir',
  angkor_general: 'Alnilam',
  apsara_dancer: 'Aoede',
  angkor_queen: 'Erinome',
  angkor_scholar: 'Sadaltager',
};

const FEMALE_EDGE_VOICES = new Set([
  'Aoede', 'Kore', 'Leda', 'Zephyr', 'Vindemiatrix', 'Gacrux',
  'Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Laomedeia',
  'Achernar', 'Sulafat', 'Pulcherrima',
]);

// Only crystal-clear natural Cambodian human studio voices are assigned to speaking characters on VoxCPM2-Khmer.
const CLEAR_STUDIO_PERSONAS = {
  narrator_m: { id: 'narrator_m', prompt: 'clear warm calm adult Cambodian male narrator storyteller voice, studio microphone' },
  narrator_f: { id: 'narrator_f', prompt: 'clear warm calm adult Cambodian female narrator storyteller voice, studio microphone' },
  child_m: { id: 'child_m', prompt: 'clear bright natural young Cambodian boy voice, studio microphone' },
  child_f: { id: 'child_f', prompt: 'clear bright natural young Cambodian girl voice, studio microphone' },
  young_m: { id: 'young_m', prompt: 'clear friendly natural young Cambodian man voice, studio microphone' },
  young_f: { id: 'young_f', prompt: 'clear bright warm natural young Cambodian woman voice, studio microphone' },
  adult_m: { id: 'adult_m', prompt: 'clear confident warm natural adult Cambodian male voice, studio microphone' },
  adult_f: { id: 'adult_f', prompt: 'clear warm natural adult Cambodian female voice, studio microphone' },
  elder_m: { id: 'elder_m', prompt: 'clear wise calm elderly Cambodian grandfather voice, studio microphone' },
  elder_f: { id: 'elder_f', prompt: 'clear gentle warm elderly Cambodian grandmother voice, studio microphone' },
};

export function classifyRolePersona(story, who, narrator = 'f') {
  if (who === 'n') {
    return narrator === 'm' ? CLEAR_STUDIO_PERSONAS.narrator_m : CLEAR_STUDIO_PERSONAS.narrator_f;
  }
  const member = story?.cast?.[who] || {};
  const look = String(member.look || '').toLowerCase();
  const wSpec = WORLD_CHARS_MAP[look];
  if (wSpec) {
    const isFemW = wSpec.gender === 'f';
    if (wSpec.age === 'child') return isFemW ? CLEAR_STUDIO_PERSONAS.child_f : CLEAR_STUDIO_PERSONAS.child_m;
    if (wSpec.age === 'elder') return isFemW ? CLEAR_STUDIO_PERSONAS.elder_f : CLEAR_STUDIO_PERSONAS.elder_m;
    if (wSpec.age === 'young') return isFemW ? CLEAR_STUDIO_PERSONAS.young_f : CLEAR_STUDIO_PERSONAS.young_m;
    return isFemW ? CLEAR_STUDIO_PERSONAS.adult_f : CLEAR_STUDIO_PERSONAS.adult_m;
  }
  const isFem = member.gender === 'f' || ['kidf', 'girl', 'girl2', 'sportyf', 'mother', 'woman', 'woman2', 'grandma', 'grandma2', 'doctorf', 'officef', 'singer', 'teacher', 'princess', 'angelf', 'yakf'].includes(look);

  if (CHILD_LOOKS.has(look)) return isFem ? CLEAR_STUDIO_PERSONAS.child_f : CLEAR_STUDIO_PERSONAS.child_m;
  if (ELDER_F_LOOKS.has(look)) return CLEAR_STUDIO_PERSONAS.elder_f;
  if (ELDER_M_LOOKS.has(look)) return CLEAR_STUDIO_PERSONAS.elder_m;
  if (SMALL_ANIMALS.has(look) || YOUNG_F_LOOKS.has(look) || YOUNG_M_LOOKS.has(look)) {
    return isFem ? CLEAR_STUDIO_PERSONAS.young_f : CLEAR_STUDIO_PERSONAS.young_m;
  }
  return isFem ? CLEAR_STUDIO_PERSONAS.adult_f : CLEAR_STUDIO_PERSONAS.adult_m;
}

function edgeVoiceForCast(story, who, narrator = 'f') {
  if (who === 'n') return narrator === 'f' ? 'Aoede' : 'Charon';
  const c = story?.cast?.[who];
  const look = String(c?.look || '').toLowerCase();
  const rawName = typeof c?.name === 'string' ? c.name : `${c?.name?.km || ''} ${c?.name?.en || ''}`.trim();
  const wSpec = WORLD_CHARS_MAP[look];
  const autoP = c?.autoProfile || c?.autoSpec;
  const nameInfo = rawName ? analyzeKhmerName(rawName) : null;
  const effGenderPre = autoP?.gender || c?.gender || wSpec?.gender || nameInfo?.gender || (nameInfo?.isElderF ? 'f' : nameInfo?.isElderM ? 'm' : '') || (['sil_woman', 'don_chee', 'neang_kanya', 'apsara_dancer', 'angkor_queen'].includes(look) ? 'f' : '');
  const remembered = getRememberedVoice(rawName, look, effGenderPre);
  if (remembered?.voice) return remembered.voice;
  if (wSpec) {
    const f = wSpec.gender === 'f';
    if (wSpec.age === 'child') return f ? 'Leda' : 'Achird';
    if (wSpec.age === 'elder') return f ? 'Vindemiatrix' : 'Algenib';
    if (wSpec.age === 'young') return f ? 'Zephyr' : 'Puck';
    return f ? 'Kore' : 'Orus';
  }
  const nameAge = (nameInfo?.isElderM || nameInfo?.isElderF) ? 'elder'
    : nameInfo?.isChild ? 'child'
    : nameInfo?.isYoung ? 'young'
    : nameInfo?.isAdult ? 'adult' : '';
  const effGender = autoP?.gender || c?.gender || nameInfo?.gender || (nameInfo?.isElderF ? 'f' : nameInfo?.isElderM ? 'm' : '');
  const effAge = autoP?.ageTier || nameAge;
  const isParentTitle = ['ម៉ាក់', 'ម៉ែ', 'ម្តាយ', 'ម្ដាយ', 'អ្នកម្តាយ', 'អ្នកម្ដាយ', 'អ្នកម៉ាក់', 'ប៉ា', 'ពុក', 'ឪពុក', 'លោកប៉ា', 'លោកឪពុក'].includes(nameInfo?.title);
  const effOcc = autoP?.occupation || (nameInfo?.isCelebrity ? 'singer' : isParentTitle ? 'parent' : 'casual');

  let voice = 'Aoede';
  if (effGender && effAge) {
    if (effOcc === 'yak') voice = effGender === 'f' ? 'Pulcherrima' : 'Alnilam';
    else if (effOcc === 'monk') voice = 'Schedar';
    else if (effOcc === 'singer') voice = effGender === 'f' ? 'Aoede' : 'Sadachbia';
    else if (effAge === 'child') voice = effGender === 'f' ? 'Leda' : 'Achird';
    else if (effAge === 'elder') voice = effGender === 'f' ? 'Vindemiatrix' : 'Algenib';
    else if (effAge === 'young') voice = effGender === 'f' ? (effOcc === 'delivery' || effOcc === 'sporty' ? 'Laomedeia' : 'Zephyr') : (effOcc === 'sporty' ? 'Fenrir' : 'Puck');
    else voice = effGender === 'f' ? (effOcc === 'parent' ? 'Sulafat' : effOcc === 'doctor' || effOcc === 'teacher' ? 'Erinome' : effOcc === 'office' ? 'Despina' : 'Kore') : (effOcc === 'parent' ? 'Orus' : effOcc === 'doctor' ? 'Iapetus' : effOcc === 'office' ? 'Algieba' : 'Orus');
  } else {
    voice = LOOK_TO_EDGE_VOICE[look] || (effGender === 'f' ? 'Kore' : 'Puck');
    if (effGender === 'f' && !FEMALE_EDGE_VOICES.has(voice)) voice = 'Laomedeia';
    else if (effGender === 'm' && FEMALE_EDGE_VOICES.has(voice) && !['rabbit', 'mouse', 'squirrel', 'bird', 'parrot', 'cat'].includes(look)) voice = 'Puck';
  }
  if (rawName || look) rememberCharacterVoice(rawName, { voice }, look, effGender);
  return voice;
}

export function geminiVoiceSpecFor(story, who, lang = 'km', narrator = 'f', emo = null, providerOverride = null) {
  const mode = ['hybrid', 'edge', 'voxcpm'].includes(providerOverride)
    ? providerOverride
    : getActiveTtsProvider();
  const isNarrator = who === 'n';
  const useVox = mode === 'voxcpm' || (mode === 'hybrid' && isNarrator);
  const edgeFallbackVoice = isNarrator ? (narrator === 'f' ? 'Aoede' : 'Charon') : edgeVoiceForCast(story, who, narrator);

  if (!useVox) {
    const voice = edgeFallbackVoice;
    const stylePrompt = isNarrator ? 'warm storytelling' : (emo && EDGE_EMOTION_TAGS[emo] ? EDGE_EMOTION_TAGS[emo] : '');
    return {
      provider: 'edge',
      voice,
      voiceId: voice,
      isNarrator,
      voicePrompt: '',
      personaPrompt: '',
      stylePrompt,
      emotionStyle: stylePrompt,
      languageCode: lang === 'en' ? 'en-US' : 'km-KH',
      model: 'edge-tts',
      anchorKey: '',
      referenceVoiceId: '',
      cfgValue: 2.0,
      inferenceTimesteps: 1,
    };
  }

  // VoxCPM2-Khmer Cloud GPU Pool (used for Narrator in Hybrid mode, or all roles in VoxCPM2 mode!)
  const p = getStoryVoicePrefs();
  const profile = SPEED_PROFILES[p.speedMode] || SPEED_PROFILES.balanced;
  const persona = classifyRolePersona(story, who, narrator);
  const roleVoice = p.singleVoiceAllRoles
    ? (String(p.roleRefs?.n || '__design__').trim() || '__design__')
    : (String(p.roleRefs?.[who] || '__design__').trim() || '__design__');
  const storyKey = String(story?.id || 'default').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 28) || 'default';
  const anchorKey = roleVoice === '__design__'
    ? `kas_${storyKey}_${who}_${persona.id}`
    : '';
  const tune = isNarrator ? (p.humanStyle || 'normal') : (emo && GEMINI_EMOTION_TAGS[emo] ? GEMINI_EMOTION_TAGS[emo] : 'normal');
  const emotionStyle = isNarrator ? '' : (emo && GEMINI_EMOTION_PROMPTS[emo] ? GEMINI_EMOTION_PROMPTS[emo] : '');
  return {
    provider: 'voxcpm',
    hybridFallback: mode === 'hybrid' && isNarrator,
    edgeFallbackVoice,
    voice: roleVoice,
    voiceId: roleVoice,
    cloneMode: roleVoice === '__design__' ? 'design' : p.cloneMode,
    mastering: p.mastering,
    emotionStyleMode: p.emotionStyleMode || 'strict',
    useStyleTag: p.useStyleTag,
    cleanRefNoise: p.cleanRefNoise,
    tune,
    isNarrator,
    voicePrompt: persona.prompt,
    personaPrompt: persona.prompt,
    emotionStyle,
    stylePrompt: isNarrator ? '' : (emotionStyle || String(emo || '')),
    model: profile.model,
    languageCode: lang === 'en' ? 'en-US' : 'km-KH',
    anchorKey,
    referenceVoiceId: roleVoice === '__design__' ? '' : roleVoice,
    cfgValue: 2.0,
    inferenceTimesteps: profile.steps,
  };
}

export function initGeminiTtsSidebar(studioHooks, openVoiceStudio) {
  const narr = document.getElementById('narrator');
  if (!narr || document.getElementById('kasTtsProviderQuick')) return;

  const box = document.createElement('div');
  box.id = 'voxSidebarPanel';
  box.style.cssText = 'margin:6px 0 8px;display:flex;flex-direction:column;gap:6px;';

  // Visible 1-click TTS engine switcher right under Narrator select
  const provRow = document.createElement('label');
  provRow.className = 'vox-sidebar-row';
  const provLbl = document.createTextNode('ម៉ាស៊ីនសំឡេង');
  const provWrap = document.createElement('div');
  provWrap.className = 'vox-sidebar-ctrl';

  const provSel = document.createElement('select');
  provSel.id = 'kasTtsProviderQuick';
  provSel.setAttribute('aria-label', 'ជ្រើសរើសម៉ាស៊ីនសំឡេង');
  provSel.innerHTML = `
    <option value="hybrid">🎭 Hybrid (Default · និទាន VoxCPM2 + តួ Edge)</option>
    <option value="edge">🎙 Edge TTS ទាំងអស់ (លឿន &amp; ឥតគិតថ្លៃ)</option>
    <option value="voxcpm">☁ VoxCPM2-Khmer ទាំងអស់ (Cloud GPU)</option>
  `;
  provSel.value = getActiveTtsProvider();
  provSel.onchange = () => {
    setActiveTtsProvider(provSel.value);
    const story = studioHooks?.getStory?.();
    if (story && narr) narr.dispatchEvent(new Event('change'));
  };

  const gear = document.createElement('button');
  gear.type = 'button';
  gear.className = 'vox-gear-btn';
  gear.title = 'បើកការកំណត់សំឡេង (Edge TTS & VoxCPM2-Khmer Cloud GPU)';
  gear.textContent = '⚙️';
  gear.onclick = () => openVoiceStudio?.();
  provWrap.append(provSel, gear);
  provRow.append(provLbl, provWrap);

  const statusPill = document.createElement('div');
  statusPill.id = 'voxSidebarStatus';
  statusPill.style.cssText = 'padding:5px 8px;border-radius:8px;border:1px solid rgba(16,185,129,.45);background:rgba(15,23,42,.65);color:#86efac;font-size:11px;line-height:1.4;cursor:pointer;';
  statusPill.textContent = '✅ Edge TTS រួចរាល់ (km-KH · លឿន & ឥតគិតថ្លៃ)';
  statusPill.title = 'ចុចដើម្បីបើកការកំណត់ Edge TTS / VoxCPM2-Khmer';
  statusPill.onclick = () => openVoiceStudio?.();

  const voxOpts = document.createElement('div');
  voxOpts.id = 'voxSidebarOpts';
  voxOpts.style.cssText = 'display:flex;flex-direction:column;gap:6px;';

  const row = document.createElement('label');
  row.className = 'vox-sidebar-row';
  const lbl = document.createTextNode('ម៉ូដ Tune អាន');
  const tuneSel = document.createElement('select');
  tuneSel.id = 'voxTuneQuick';
  tuneSel.setAttribute('aria-label', 'ម៉ូដ Tune អាន VoxCPM2-Khmer');
  tuneSel.innerHTML = `
    <option value="normal">🎙 ធម្មតា (Normal)</option>
    <option value="news">📰 សារព័ត៌មាន (News)</option>
    <option value="formal">🏛 សន្ទនាផ្លូវការ (Formal)</option>
    <option value="podcast">🎧 ផតខេស (Podcast)</option>
    <option value="storytelling">📖 និទានរឿង (Story)</option>
    <option value="friendly">😊 រួសរាយ (Friendly)</option>
    <option value="comedy">😂 កំប្លែង (Comedy)</option>
    <option value="laugh">🤣 សើច (Laughing)</option>
    <option value="excited">🤩 រំភើប (Excited)</option>
    <option value="question">❓ សំណួរ (Question)</option>
    <option value="surprised">😲 ភ្ញាក់ផ្អើល (Surprised)</option>
    <option value="angry">😠 ខឹង (Angry)</option>
    <option value="sad">😢 សោកសៅ (Sad)</option>
    <option value="calm">🌿 ស្ងប់ស្ងាត់ (Calm)</option>
    <option value="urgent">🚨 បន្ទាន់ (Urgent)</option>
    <option value="whisper">🤫 ខ្សឹប (Whisper)</option>
  `;
  tuneSel.value = prefs.humanStyle;
  tuneSel.onchange = () => {
    setStoryVoicePrefs({ humanStyle: tuneSel.value });
    const story = studioHooks?.getStory?.();
    if (story && narr) narr.dispatchEvent(new Event('change'));
  };
  row.append(lbl, tuneSel);

  const mastRow = document.createElement('label');
  mastRow.className = 'vox-sidebar-row';
  const mastLbl = document.createTextNode('Zero-Noise / Mastering');
  const mastSel = document.createElement('select');
  mastSel.id = 'voxMastQuick';
  mastSel.innerHTML = `
    <option value="cinema">🎬 Cinema 48 kHz (ភាពយន្ត)</option>
    <option value="studio_clean">🔇 Zero-Noise Studio (Max)</option>
    <option value="clarity">✨ Khmer+EN Clarity + Denoise</option>
    <option value="broadcast">📻 Broadcast + Denoise</option>
    <option value="trim">Clean Silence Trim</option>
  `;
  mastSel.value = prefs.mastering;
  mastSel.onchange = () => setStoryVoicePrefs({ mastering: mastSel.value });
  mastRow.append(mastLbl, mastSel);
  voxOpts.append(row, mastRow);

  const progBox = document.createElement('div');
  progBox.id = 'voxQueueBox';
  progBox.hidden = true;
  progBox.style.cssText = 'padding:6px 8px;border-radius:8px;border:1px solid #38bdf8;background:rgba(12,74,110,.45);color:#e0f2fe;font-size:11px;line-height:1.4;display:flex;flex-direction:column;gap:5px;';
  const progTxt = document.createElement('div');
  progTxt.id = 'voxQueueText';
  const switchBtn = document.createElement('button');
  switchBtn.type = 'button';
  switchBtn.textContent = '⚡ ប្តូរអ្នកនិទានទៅ Edge TTS';
  switchBtn.style.cssText = 'padding:4px 8px;border-radius:6px;border:1px solid #34d399;background:#064e3b;color:#d1fae5;font-size:11px;font-weight:700;cursor:pointer;';
  switchBtn.onclick = () => {
    window.dispatchEvent(new CustomEvent('kas:voxcpm-switch-edge'));
    switchBtn.textContent = '✅ កំពុងប្តូរទៅ Edge TTS...';
    switchBtn.disabled = true;
  };
  progBox.append(progTxt, switchBtn);

  window.addEventListener('kas:voxcpm-progress', e => {
    const d = e?.detail || {};
    progBox.hidden = !d.active;
    if (d.active) {
      const pct = Math.min(100, Math.round(((d.done || 0) / Math.max(1, d.total || 1)) * 100));
      const etaMin = d.etaSec >= 60 ? `~${Math.ceil(d.etaSec / 60)} នាទីទៀត` : `~${d.etaSec || 0}s ទៀត`;
      const label = d.label || 'VoxCPM2-Khmer';
      progTxt.textContent = `☁ ${label}: ${pct}% (${d.done}/${d.total} · ${etaMin})`;
      switchBtn.textContent = '⚡ ប្តូរអ្នកនិទានទៅ Edge TTS';
      switchBtn.disabled = false;
    }
  });

  const refreshSidebarStatus = () => {
    const cur = getActiveTtsProvider();
    if (provSel.value !== cur) provSel.value = cur;
    voxOpts.hidden = cur === 'edge';
    if (cur === 'edge') {
      statusPill.textContent = '⏳ Edge TTS: កំពុងពិនិត្យ...';
      fetch('/api/edge-tts/status', { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(st => {
          if (getActiveTtsProvider() !== 'edge') return;
          if (!st || st.edgeReady) {
            statusPill.textContent = '✅ Edge TTS ទាំងអស់ (km-KH · លឿន & ឥតគិតថ្លៃ)';
            statusPill.style.color = '#86efac';
            statusPill.style.borderColor = 'rgba(16,185,129,.5)';
          } else {
            statusPill.textContent = '⚠ edge-tts មិនឃើញ (ប្រើ fallback បណ្តោះអាសន្ន)';
            statusPill.style.color = '#fde68a';
            statusPill.style.borderColor = 'rgba(245,158,11,.5)';
          }
        })
        .catch(() => {
          if (getActiveTtsProvider() !== 'edge') return;
          statusPill.textContent = '✅ Edge TTS ទាំងអស់ (មិនចាំ Colab URL)';
          statusPill.style.color = '#86efac';
          statusPill.style.borderColor = 'rgba(16,185,129,.5)';
        });
    } else if (cur === 'hybrid') {
      statusPill.textContent = '🎭 Hybrid: កំពុងពិនិត្យ VoxCPM-Khmer Free & Edge TTS...';
      statusPill.style.color = '#fde68a';
      statusPill.style.borderColor = 'rgba(245,158,11,.45)';
      fetch('/api/voxcpm/status', { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(st => {
          if (getActiveTtsProvider() !== 'hybrid') return;
          if (st?.online) {
            statusPill.textContent = st.mode === 'hf-free'
              ? '✅ Hybrid: និទាន VoxCPM Free (No Token) · តួ Edge'
              : '✅ Hybrid: និទាន VoxCPM2 GPU · តួ Edge TTS';
            statusPill.style.color = '#86efac';
            statusPill.style.borderColor = 'rgba(16,185,129,.5)';
          } else {
            statusPill.textContent = '🎭 Hybrid: តួ Edge TTS · និទាន auto-fallback Edge';
            statusPill.style.color = '#fde68a';
            statusPill.style.borderColor = 'rgba(245,158,11,.5)';
          }
        })
        .catch(() => {
          if (getActiveTtsProvider() !== 'hybrid') return;
          statusPill.textContent = '🎭 Hybrid: តួ Edge TTS · និទាន auto-fallback Edge';
          statusPill.style.color = '#fde68a';
          statusPill.style.borderColor = 'rgba(245,158,11,.5)';
        });
    } else {
      statusPill.textContent = '☁ VoxCPM-Khmer: កំពុងពិនិត្យ (Free HF / Colab)...';
      statusPill.style.color = '#fde68a';
      statusPill.style.borderColor = 'rgba(245,158,11,.45)';
      fetch('/api/voxcpm/status', { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(st => {
          if (getActiveTtsProvider() !== 'voxcpm' || !st) return;
          statusPill.textContent = st.online
            ? `✅ ${st.activeEndpoint?.name || 'VoxCPM-Khmer Ready'}`
            : '⚠ VoxCPM-Khmer Free កំពុងរវល់ — ចុច ⚙️ ឬប្រើ Edge TTS';
          statusPill.style.color = st.online ? '#86efac' : '#fde68a';
          statusPill.style.borderColor = st.online ? 'rgba(16,185,129,.5)' : 'rgba(245,158,11,.5)';
        })
        .catch(() => {
          if (getActiveTtsProvider() !== 'voxcpm') return;
          statusPill.textContent = '⚠ VoxCPM-Khmer កំពុងរវល់ — ចុច ⚙️ ឬប្រើ Edge TTS';
        });
    }
  };

  onTtsProviderChange(refreshSidebarStatus);
  onStoryVoicePrefsChange(next => {
    if (tuneSel.value !== next.humanStyle) tuneSel.value = next.humanStyle;
    if (mastSel.value !== next.mastering) mastSel.value = next.mastering;
  });

  box.append(provRow, statusPill, voxOpts, progBox);
  narr.closest('label')?.after(box);
  refreshSidebarStatus();
}
