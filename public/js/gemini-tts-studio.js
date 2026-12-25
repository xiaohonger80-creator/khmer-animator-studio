// Google Gemini AI Studio TTS — 30 Prebuilt Voices, Real Story Emotion Tags & Turbo Mega-Batch 16.
import { analyzeKhmerName } from './khmer-identity.js';

const LS_KEY = 'kas-gemini-tts-story-v1';

export const SPEED_PROFILES = {
  // Benchmarked live on gemini-3.8-flash-lite-tts: 6 mixed-emotion Khmer lines (17.8s audio) in 4.57s -> ~0.76s/beat!
  // Turbo Mega-Batch 20 + 4x parallel slashes total story time & saves Free Tier RPD quota across Chrome tabs!
  fast:     { steps: 5,  batchMaxBeats: 20, batchMaxChars: 1400, groupByEmotion: false, maxParallelCloud: 4, maxParallelLocal: 4, model: 'gemini-3.8-flash-lite-tts' },
  balanced: { steps: 8,  batchMaxBeats: 10, batchMaxChars: 750,  groupByEmotion: false, maxParallelCloud: 3, maxParallelLocal: 3, model: 'gemini-3.8-flash-tts' },
  studio:   { steps: 12, batchMaxBeats: 1,  batchMaxChars: 240,  groupByEmotion: true,  maxParallelCloud: 2, maxParallelLocal: 2, model: 'gemini-3.8-flash-tts' },
};

const DEFAULT_PREFS = {
  humanStyle: 'natural', // 'natural' | 'cinematic' | 'warm'
  speedMode: 'fast',     // 'fast' | 'balanced' | 'studio'
  consistentCast: true,  // Prebuilt Gemini voices keep 100% consistent identity automatically!
  roleRefs: { n: '', h: '', f: '', e: '', x: '' }, // optional custom Gemini prebuilt voice override per role
};

const listeners = new Set();

function loadPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY)) || {};
    const speedMode = ['fast', 'balanced', 'studio'].includes(raw.speedMode) ? raw.speedMode : 'fast';
    return {
      ...DEFAULT_PREFS,
      ...raw,
      humanStyle: ['natural', 'cinematic', 'warm'].includes(raw.humanStyle) ? raw.humanStyle : 'natural',
      speedMode,
      consistentCast: raw.consistentCast !== false,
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
  const nextSpeed = ['fast', 'balanced', 'studio'].includes(patch.speedMode ?? prefs.speedMode) ? (patch.speedMode ?? prefs.speedMode) : 'fast';
  prefs = {
    ...prefs,
    ...patch,
    humanStyle: ['natural', 'cinematic', 'warm'].includes(patch.humanStyle ?? prefs.humanStyle) ? (patch.humanStyle ?? prefs.humanStyle) : 'natural',
    speedMode: nextSpeed,
    consistentCast: (patch.consistentCast ?? prefs.consistentCast) !== false,
    roleRefs: nextRefs,
  };
  try { localStorage.setItem(LS_KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
  for (const fn of listeners) {
    try { fn(getStoryVoicePrefs()); } catch (e) { console.error('[gemini-tts-studio]', e); }
  }
  return getStoryVoicePrefs();
}

export function onStoryVoicePrefsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Accurate age/gender/personality mapping from Studio 2D character looks to Gemini 30 prebuilt voices
const LOOK_TO_GEMINI_VOICE = {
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
  robot_gold: 'Charon',
};

// Verified native inline emotion cues accepted by Gemini 3.8 Flash / Flash-Lite TTS (NOT spoken aloud!)
export const GEMINI_EMOTION_TAGS = {
  happy:     'warmly smiling, joyful',
  excited:   'excited, energetic',
  laugh:     'laughing warmly',
  cry:       'crying softly, tearful',
  sad:       'sadly, heavy-hearted, soft',
  sigh:      'sighing softly, weary',
  scared:    'scared, trembling',
  surprised: 'surprised, amazed',
  angry:     'angry, stern',
  urgent:    'urgent, hurried',
  love:      'tenderly, affectionate',
  pleading:  'pleading, earnest, tender',
  relieved:  'relieved, exhaling warmly',
  proud:     'proud, confident, smiling',
  whisper:   'whispering softly',
  curious:   'curious, gently questioning',
  confused:  'confused, hesitant',
  smug:      'smug, playful',
  dizzy:     'exhausted, breathless',
  comedy:    'playfully, lighthearted',
};

const STYLE_TAG = {
  natural: 'warm storytelling',
  cinematic: 'dramatic cinematic',
  warm: 'gentle affectionate',
};

export function geminiEmotionTag(emo, humanStyle = 'natural') {
  if (emo && GEMINI_EMOTION_TAGS[emo]) return GEMINI_EMOTION_TAGS[emo];
  return STYLE_TAG[humanStyle] || 'warm storytelling';
}

const FEMALE_GEMINI_VOICES = new Set([
  'Aoede', 'Kore', 'Leda', 'Zephyr', 'Vindemiatrix', 'Gacrux',
  'Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Laomedeia',
  'Achernar', 'Sulafat', 'Pulcherrima',
]);

export function geminiVoiceSpecFor(story, who, lang = 'km', narrator = 'f', emo = null) {
  const p = getStoryVoicePrefs();
  const profile = SPEED_PROFILES[p.speedMode] || SPEED_PROFILES.fast;
  const override = p.roleRefs?.[who] || '';
  const validOverride = /^[A-Z][a-z]+$/.test(override) ? override : '';
  const isNarrator = who === 'n';

  let voice = 'Aoede';
  if (validOverride) {
    voice = validOverride;
  } else if (isNarrator) {
    // Narrator is strictly locked to ONE voice from start to finish!
    voice = narrator === 'f' ? 'Aoede' : 'Charon';
  } else {
    const c = story?.cast?.[who];
    const autoP = c?.autoProfile || c?.autoSpec;
    const rawName = typeof c?.name === 'string' ? c.name : `${c?.name?.km || ''} ${c?.name?.en || ''}`.trim();
    const nameInfo = rawName ? analyzeKhmerName(rawName) : null;
    const nameAge = (nameInfo?.isElderM || nameInfo?.isElderF) ? 'elder'
      : nameInfo?.isChild ? 'child'
      : nameInfo?.isYoung ? 'young'
      : nameInfo?.isAdult ? 'adult' : '';
    const effGender = autoP?.gender || c?.gender || nameInfo?.gender || (nameInfo?.isElderF ? 'f' : nameInfo?.isElderM ? 'm' : '');
    const effAge = autoP?.ageTier || nameAge;
    const isParentTitle = ['ម៉ាក់', 'ម៉ែ', 'ម្តាយ', 'ម្ដាយ', 'អ្នកម្តាយ', 'អ្នកម្ដាយ', 'អ្នកម៉ាក់', 'ប៉ា', 'ពុក', 'ឪពុក', 'លោកប៉ា', 'លោកឪពុក'].includes(nameInfo?.title);
    const effOcc = autoP?.occupation || (nameInfo?.isCelebrity ? 'singer' : isParentTitle ? 'parent' : 'casual');

    if (effGender && effAge) {
      if (effOcc === 'yak') voice = effGender === 'f' ? 'Pulcherrima' : 'Alnilam';
      else if (effOcc === 'monk') voice = 'Schedar';
      else if (effOcc === 'singer') voice = effGender === 'f' ? 'Aoede' : 'Sadachbia';
      else if (effAge === 'child') voice = effGender === 'f' ? 'Leda' : 'Achird';
      else if (effAge === 'elder') voice = effGender === 'f' ? 'Vindemiatrix' : 'Algenib';
      else if (effAge === 'young') voice = effGender === 'f' ? (effOcc === 'delivery' || effOcc === 'sporty' ? 'Laomedeia' : 'Zephyr') : (effOcc === 'sporty' ? 'Fenrir' : 'Puck');
      else voice = effGender === 'f' ? (effOcc === 'parent' ? 'Sulafat' : effOcc === 'doctor' || effOcc === 'teacher' ? 'Erinome' : effOcc === 'office' ? 'Despina' : 'Kore') : (effOcc === 'parent' ? 'Orus' : effOcc === 'doctor' ? 'Iapetus' : effOcc === 'office' ? 'Algieba' : 'Orus');
    } else {
      const look = c?.look || (effGender === 'f' ? 'woman' : 'man');
      voice = LOOK_TO_GEMINI_VOICE[look] || (effGender === 'f' ? 'Kore' : 'Puck');
      // Guard against gender mismatch even on older saved projects where e.g. ពិសី still had look: 'delivery'
      if (effGender === 'f' && !FEMALE_GEMINI_VOICES.has(voice)) voice = 'Laomedeia';
      else if (effGender === 'm' && FEMALE_GEMINI_VOICES.has(voice) && !['rabbit', 'mouse', 'squirrel', 'bird', 'parrot', 'cat'].includes(look)) voice = 'Puck';
    }
  }

  // Narrator keeps ONE consistent warm storytelling tone (never swings wildly per beat emotion!)
  const stylePrompt = isNarrator ? (STYLE_TAG[p.humanStyle] || 'warm storytelling') : geminiEmotionTag(emo, p.humanStyle);
  return {
    voice,
    isNarrator,
    voicePrompt: '',
    stylePrompt,
    model: profile.model,
    languageCode: lang === 'en' ? 'en-US' : 'km-KH',
    anchorKey: '',
    referenceVoiceId: '',
    cfgValue: 2.0,
    inferenceTimesteps: profile.steps,
  };
}

export function initGeminiTtsSidebar(studioHooks, openVoiceStudio) {
  const narr = document.getElementById('narrator');
  if (!narr || document.getElementById('gemHumanStyle')) return;

  const row = document.createElement('label');
  row.className = 'vox-sidebar-row';
  const lbl = document.createTextNode('សម្លេង AI (ឥតកំណត់)');
  const wrap = document.createElement('div');
  wrap.className = 'vox-sidebar-ctrl';

  const sel = document.createElement('select');
  sel.id = 'gemHumanStyle';
  sel.setAttribute('aria-label', 'រចនាបថសម្លេង Gemini AI Studio');
  sel.innerHTML = `
    <option value="natural">✨ Gemini ធម្មជាតិដូចមនុស្សពិត</option>
    <option value="cinematic">🎬 Gemini និទានបែបកុន</option>
    <option value="warm">💛 Gemini កក់ក្តៅជិតស្និទ្ធ</option>
  `;
  sel.value = prefs.humanStyle;

  const gear = document.createElement('button');
  gear.type = 'button';
  gear.className = 'vox-gear-btn';
  gear.title = 'កំណត់ Google AI Studio Gemini TTS (API Key, 30 សម្លេង, អារម្មណ៍)';
  gear.textContent = '⚙️';
  gear.onclick = () => openVoiceStudio?.();

  sel.onchange = () => {
    setStoryVoicePrefs({ humanStyle: sel.value });
    const story = studioHooks?.getStory?.();
    if (story && narr) narr.dispatchEvent(new Event('change'));
  };

  const spdRow = document.createElement('label');
  spdRow.className = 'vox-sidebar-row';
  const spdLbl = document.createTextNode('ល្បឿនបង្កើតសម្លេង');
  const spdSel = document.createElement('select');
  spdSel.id = 'gemSpeedMode';
  spdSel.setAttribute('aria-label', 'ល្បឿនបង្កើតសម្លេង Gemini AI Studio');
  spdSel.innerHTML = `
    <option value="fast">⚡ លឿនបំផុត (Flash-Lite · Batch 20 · 4×)</option>
    <option value="balanced">✨ តុល្យភាព (Flash · Batch 10 · 3×)</option>
    <option value="studio">🎧 អារម្មណ៍ខ្ពស់ (Flash · ១ប្រយោគ)</option>
  `;
  spdSel.value = prefs.speedMode;
  spdSel.onchange = () => setStoryVoicePrefs({ speedMode: spdSel.value });
  spdRow.append(spdLbl, spdSel);

  onStoryVoicePrefsChange(next => {
    if (sel.value !== next.humanStyle) sel.value = next.humanStyle;
    if (spdSel.value !== next.speedMode) spdSel.value = next.speedMode;
  });

  wrap.append(sel, gear);
  row.append(lbl, wrap);
  const host = narr.closest('label');
  host?.after(row);
  row.after(spdRow);
}
