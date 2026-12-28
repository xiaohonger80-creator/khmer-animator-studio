// VoxCPM2-Khmer Cloud GPU Story Voice Settings & Role Mapping (Web + Python Desktop App).
// 100% VoxCPM2-Khmer — Zero Gemini TTS / Edge TTS / Hugging Face ZeroGPU Demo.
import { WORLD_CHARS_MAP } from './world-pack-data.js';

const LS_KEY = 'kas-voxcpm-story-v1';

export const SPEED_PROFILES = {
  fast:     { steps: 10, batchMaxBeats: 1, batchMaxChars: 9999, groupByEmotion: false, maxParallelCloud: 2, maxParallelLocal: 2, model: 'sumnim/VoxCPM2-Khmer' },
  balanced: { steps: 12, batchMaxBeats: 1, batchMaxChars: 9999, groupByEmotion: false, maxParallelCloud: 2, maxParallelLocal: 2, model: 'sumnim/VoxCPM2-Khmer' },
  studio:   { steps: 20, batchMaxBeats: 1, batchMaxChars: 9999, groupByEmotion: false, maxParallelCloud: 1, maxParallelLocal: 1, model: 'sumnim/VoxCPM2-Khmer' },
};

const DEFAULT_PREFS = {
  humanStyle: 'normal',       // Tune preset id for narrator/default
  speedMode: 'balanced',      // 'fast' | 'balanced' | 'studio'
  cloneMode: 'reference',     // 'reference' | 'ultimate' | 'design'
  mastering: 'cinema',        // 'cinema' | 'studio_clean' | 'clarity' | 'broadcast' | 'trim'
  emotionStyleMode: 'strict', // 'strict' (100% locked character voice) | 'gentle' (safe tone cues) | 'expressive' (full style tags)
  useStyleTag: true,
  cleanRefNoise: true,
  consistentCast: true,
  singleVoiceAllRoles: false, // keep Narrator/Child/Elder/Male/Female distinct & locked by default!
  roleRefs: { n: '', h: '', f: '', e: '', x: '' }, // optional voice profile ID per role
};

const listeners = new Set();
const providerListeners = new Set();
let activeProvider = 'voxcpm';

export function getActiveTtsProvider() {
  return 'voxcpm';
}

export function setActiveTtsProvider() {
  activeProvider = 'voxcpm';
  for (const fn of providerListeners) {
    try { fn('voxcpm'); } catch (e) { console.error('[voxcpm-studio]', e); }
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
    const speedMode = ['fast', 'balanced', 'studio'].includes(raw.speedMode) ? raw.speedMode : 'balanced';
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
  return { ...prefs, roleRefs: { ...prefs.roleRefs }, speedProfile: SPEED_PROFILES[prefs.speedMode] || SPEED_PROFILES.balanced };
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
    try { fn(getStoryVoicePrefs()); } catch (e) { console.error('[voxcpm-studio]', e); }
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

// Only crystal-clear natural Cambodian human studio voices are assigned to speaking characters.
// Unclear stylized prompts (booming demon/giant, robotic, breathy ghost/angel) are intentionally excluded
// because VoxCPM2-Khmer produces muffled or unstable Khmer speech with them.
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

export function geminiVoiceSpecFor(story, who, lang = 'km', narrator = 'f', emo = null) {
  const p = getStoryVoicePrefs();
  const profile = SPEED_PROFILES[p.speedMode] || SPEED_PROFILES.balanced;
  const isNarrator = who === 'n';
  const persona = classifyRolePersona(story, who, narrator);
  // Only fall back to narrator's custom profile when user explicitly enables singleVoiceAllRoles!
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
  if (!narr || document.getElementById('voxTuneQuick')) return;

  const box = document.createElement('div');
  box.id = 'voxSidebarPanel';
  box.style.cssText = 'margin:6px 0 8px;display:flex;flex-direction:column;gap:6px;';

  const statusPill = document.createElement('div');
  statusPill.id = 'voxSidebarStatus';
  statusPill.style.cssText = 'padding:5px 8px;border-radius:8px;border:1px solid rgba(245,158,11,.45);background:rgba(15,23,42,.65);color:#fde68a;font-size:11px;line-height:1.4;cursor:pointer;';
  statusPill.textContent = '☁ VoxCPM2-Khmer: កំពុងពិនិត្យ Cloud GPU...';
  statusPill.title = 'ចុចដើម្បីបើកការកំណត់ Cloud GPU Pool & Voice Clone';
  statusPill.onclick = () => openVoiceStudio?.();

  const row = document.createElement('label');
  row.className = 'vox-sidebar-row';
  const lbl = document.createTextNode('ម៉ូដ Tune អាន');
  const wrap = document.createElement('div');
  wrap.className = 'vox-sidebar-ctrl';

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

  const gear = document.createElement('button');
  gear.type = 'button';
  gear.className = 'vox-gear-btn';
  gear.title = 'កំណត់ VoxCPM2-Khmer Cloud GPU Pool, Clone សម្លេង & Zero-Noise';
  gear.textContent = '⚙️';
  gear.onclick = () => openVoiceStudio?.();

  wrap.append(tuneSel, gear);
  row.append(lbl, wrap);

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

  const progBox = document.createElement('div');
  progBox.id = 'voxQueueBox';
  progBox.hidden = true;
  progBox.style.cssText = 'padding:6px 8px;border-radius:8px;border:1px solid #38bdf8;background:rgba(12,74,110,.45);color:#e0f2fe;font-size:11px;line-height:1.4;';
  window.addEventListener('kas:voxcpm-progress', e => {
    const d = e?.detail || {};
    progBox.hidden = !d.active;
    if (d.active) {
      const pct = Math.min(100, Math.round(((d.done || 0) / Math.max(1, d.total || 1)) * 100));
      progBox.textContent = `☁ VoxCPM2-Khmer: ${pct}% (${d.done}/${d.total} · ~${d.avgSec}s/ឃ្លា)`;
    }
  });

  onStoryVoicePrefsChange(next => {
    if (tuneSel.value !== next.humanStyle) tuneSel.value = next.humanStyle;
    if (mastSel.value !== next.mastering) mastSel.value = next.mastering;
  });

  box.append(statusPill, row, mastRow, progBox);
  narr.closest('label')?.after(box);

  fetch('/api/voxcpm/status', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(st => {
      if (!st) return;
      statusPill.textContent = st.online
        ? `✅ ${st.activeEndpoint?.name || 'Cloud GPU Ready'}`
        : `⚠ មិនទាន់ភ្ជាប់ Colab GPU — ចុច ⚙️ ដើម្បីដាក់ URL`;
      statusPill.style.color = st.online ? '#86efac' : '#fde68a';
      statusPill.style.borderColor = st.online ? 'rgba(16,185,129,.5)' : 'rgba(245,158,11,.5)';
    })
    .catch(() => {
      statusPill.textContent = '⚠ ចុច ⚙️ ដើម្បីកំណត់ Cloud GPU Pool';
    });
}
