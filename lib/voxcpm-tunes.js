// 16 Reading Tune / Emotion Modes for VoxCPM2-Khmer (Global & Per-Line `[tag]` switching).
// Shared single source of truth across Web UI, Desktop App, normalizer, and FFmpeg mastering.

export const TUNE_PRESETS = [
  {
    id: 'normal',
    icon: '🎙',
    label_km: 'ធម្មតា',
    label_en: 'Normal',
    aliases: ['normal', 'default', 'neutral', 'ធម្មតា', 'សំឡេងធម្មតា'],
    style_tag: '',
    tempo: 1.00,
    pitch_st: 0.0,
    gap_sec: 0.16,
    cfg_suggest: 2.0,
    eq_fx: '',
    ensure_punct: '',
  },
  {
    id: 'news',
    icon: '📰',
    label_km: 'សារព័ត៌មាន',
    label_en: 'News',
    aliases: ['news', 'anchor', 'broadcast', 'សារព័ត៌មាន', 'ព័ត៌មាន'],
    style_tag: 'clear serious news anchor broadcast tone',
    tempo: 1.06,
    pitch_st: -0.3,
    gap_sec: 0.16,
    cfg_suggest: 2.3,
    eq_fx: 'equalizer=f=3000:t=q:w=1.2:g=2.0',
    ensure_punct: '',
  },
  {
    id: 'formal',
    icon: '🏛',
    label_km: 'សន្ទនាផ្លូវការ',
    label_en: 'Formal',
    aliases: ['formal', 'polite', 'official', 'ផ្លូវការ', 'សន្ទនាផ្លូវការ'],
    style_tag: 'polite, calm, formal official tone',
    tempo: 0.96,
    pitch_st: -0.1,
    gap_sec: 0.24,
    cfg_suggest: 2.2,
    eq_fx: 'equalizer=f=220:t=q:w=1.1:g=1.0',
    ensure_punct: '',
  },
  {
    id: 'podcast',
    icon: '🎧',
    label_km: 'ផតខេស',
    label_en: 'Podcast',
    aliases: ['podcast', 'talk', 'chat', 'ផតខេស', 'សន្ទនា'],
    style_tag: 'warm, relaxed conversational podcast host',
    tempo: 0.99,
    pitch_st: -0.3,
    gap_sec: 0.20,
    cfg_suggest: 2.0,
    eq_fx: 'equalizer=f=160:t=q:w=1.1:g=2.2',
    ensure_punct: '',
  },
  {
    id: 'storytelling',
    icon: '📖',
    label_km: 'និទានរឿង',
    label_en: 'Storytelling',
    aliases: ['story', 'storytelling', 'narrate', 'និទានរឿង', 'និទាន', 'warm'],
    style_tag: 'expressive warm gentle storyteller',
    tempo: 0.91,
    pitch_st: -0.3,
    gap_sec: 0.34,
    cfg_suggest: 2.0,
    eq_fx: 'equalizer=f=180:t=q:w=1.1:g=1.5',
    ensure_punct: '',
  },
  {
    id: 'friendly',
    icon: '😊',
    label_km: 'រួសរាយ',
    label_en: 'Friendly',
    aliases: ['friendly', 'casual', 'happy', 'smile', 'រួសរាយ', 'កក់ក្ដៅ', 'ញញឹម', 'សប្បាយ'],
    style_tag: 'bright smiling friendly cheerful tone',
    tempo: 1.04,
    pitch_st: 0.4,
    gap_sec: 0.16,
    cfg_suggest: 2.0,
    eq_fx: 'equalizer=f=3400:t=q:w=1.2:g=1.2',
    ensure_punct: '',
  },
  {
    id: 'comedy',
    icon: '😂',
    label_km: 'កំប្លែង',
    label_en: 'Comedy',
    aliases: ['comedy', 'funny', 'playful', 'smug', 'កំប្លែង', 'លេងសើច'],
    style_tag: 'funny playful joking amused voice',
    tempo: 1.07,
    pitch_st: 0.4,
    gap_sec: 0.14,
    cfg_suggest: 1.85,
    eq_fx: 'equalizer=f=3400:t=q:w=1.2:g=1.4',
    ensure_punct: '',
  },
  {
    id: 'laugh',
    icon: '🤣',
    label_km: 'សើច',
    label_en: 'Laughing',
    aliases: ['laugh', 'laughing', 'chuckle', 'joy', 'សើច'],
    style_tag: 'laughing happily, giggling joyful voice',
    tempo: 1.06,
    pitch_st: 0.5,
    gap_sec: 0.14,
    cfg_suggest: 1.85,
    eq_fx: 'equalizer=f=3600:t=q:w=1.2:g=1.4',
    ensure_punct: '',
  },
  {
    id: 'excited',
    icon: '🤩',
    label_km: 'រំភើប / ផ្សព្វផ្សាយ',
    label_en: 'Excited',
    aliases: ['excited', 'promo', 'hype', 'proud', 'រំភើប', 'ស្វាហាប់', 'ផ្សព្វផ្សាយ'],
    style_tag: 'excited enthusiastic high energy upbeat voice',
    tempo: 1.10,
    pitch_st: 0.5,
    gap_sec: 0.12,
    cfg_suggest: 1.85,
    eq_fx: 'equalizer=f=3300:t=q:w=1.2:g=1.6,volume=1.0dB',
    ensure_punct: '!',
  },
  {
    id: 'question',
    icon: '❓',
    label_km: 'សំណួរ',
    label_en: 'Question',
    aliases: ['question', 'ask', 'curious', 'confused', 'សំណួរ', 'សួរ'],
    style_tag: 'curious questioning rising tone',
    tempo: 1.00,
    pitch_st: 0.4,
    gap_sec: 0.22,
    cfg_suggest: 2.0,
    eq_fx: 'equalizer=f=3400:t=q:w=1.2:g=0.9',
    ensure_punct: '?',
  },
  {
    id: 'surprised',
    icon: '😲',
    label_km: 'ភ្ញាក់ផ្អើល',
    label_en: 'Surprised',
    aliases: ['surprised', 'surprise', 'shock', 'wow', 'scared', 'ភ្ញាក់ផ្អើល', 'ភ្ញាក់'],
    style_tag: 'shocked surprised amazed high energy gasp',
    tempo: 1.07,
    pitch_st: 0.5,
    gap_sec: 0.16,
    cfg_suggest: 1.85,
    eq_fx: 'equalizer=f=3600:t=q:w=1.2:g=1.4,volume=0.8dB',
    ensure_punct: '!',
  },
  {
    id: 'angry',
    icon: '😠',
    label_km: 'ខឹង',
    label_en: 'Angry',
    aliases: ['angry', 'mad', 'stern', 'furious', 'ខឹង', 'តឹងរ៉ឹង'],
    style_tag: 'angry shouting loud stern tense voice',
    tempo: 1.08,
    pitch_st: -0.4,
    gap_sec: 0.12,
    cfg_suggest: 2.15,
    eq_fx: 'equalizer=f=180:t=q:w=1.2:g=1.8,equalizer=f=2400:t=q:w=1.2:g=2.0,volume=1.2dB',
    ensure_punct: '!',
  },
  {
    id: 'sad',
    icon: '😢',
    label_km: 'សោកសៅ',
    label_en: 'Sad',
    aliases: ['sad', 'sorrow', 'cry', 'emotional', 'sigh', 'pleading', 'dizzy', 'សោកសៅ', 'ក្រៀមក្រំ', 'ឈឺចាប់', 'យំ'],
    style_tag: 'sad crying trembling soft slow emotional voice',
    tempo: 0.89,
    pitch_st: -0.4,
    gap_sec: 0.34,
    cfg_suggest: 2.1,
    eq_fx: 'lowpass=f=8500:poles=1,volume=-1.2dB',
    ensure_punct: '',
  },
  {
    id: 'calm',
    icon: '🌿',
    label_km: 'ស្ងប់ស្ងាត់',
    label_en: 'Calm',
    aliases: ['calm', 'soft', 'relax', 'soothing', 'relieved', 'love', 'tender', 'ស្ងប់ស្ងាត់', 'ស្រទន់'],
    style_tag: 'calm soothing gentle relaxed slow voice',
    tempo: 0.92,
    pitch_st: -0.2,
    gap_sec: 0.30,
    cfg_suggest: 2.1,
    eq_fx: 'lowpass=f=11000:poles=1',
    ensure_punct: '',
  },
  {
    id: 'urgent',
    icon: '🚨',
    label_km: 'បន្ទាន់ / ដ្រាម៉ា',
    label_en: 'Urgent',
    aliases: ['urgent', 'dramatic', 'serious', 'cinematic', 'បន្ទាន់', 'ដ្រាម៉ា', 'ធ្ងន់ធ្ងរ'],
    style_tag: 'urgent dramatic intense fast breaking news voice',
    tempo: 1.12,
    pitch_st: -0.3,
    gap_sec: 0.12,
    cfg_suggest: 2.15,
    eq_fx: 'equalizer=f=2600:t=q:w=1.2:g=1.8,volume=1.0dB',
    ensure_punct: '!',
  },
  {
    id: 'whisper',
    icon: '🤫',
    label_km: 'ខ្សឹប',
    label_en: 'Whisper',
    aliases: ['whisper', 'secret', 'hush', 'ខ្សឹប', 'សម្ងាត់'],
    style_tag: 'whispering softly quiet hushed breathy secret voice',
    tempo: 0.93,
    pitch_st: 0.0,
    gap_sec: 0.24,
    cfg_suggest: 2.0,
    eq_fx: 'highpass=f=260:poles=2,lowpass=f=8500:poles=1,volume=-3.5dB',
    ensure_punct: '',
  },
];

export const TUNE_MAP = Object.fromEntries(TUNE_PRESETS.map(t => [t.id, t]));
export const TUNE_ALIAS_MAP = {};
for (const t of TUNE_PRESETS) {
  TUNE_ALIAS_MAP[t.id.toLowerCase()] = t.id;
  for (const al of t.aliases || []) {
    TUNE_ALIAS_MAP[String(al).trim().toLowerCase()] = t.id;
  }
}

export function resolveTune(tagOrId, fallbackId = 'normal') {
  const key = String(tagOrId || '').trim().toLowerCase();
  const tid = TUNE_ALIAS_MAP[key];
  if (tid && TUNE_MAP[tid]) return TUNE_MAP[tid];
  return TUNE_MAP[fallbackId] || TUNE_MAP.normal;
}

const STORY_EMO_TO_TUNE = {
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
  cinematic: 'urgent',
  warm: 'storytelling',
  natural: 'normal',
};

export const STORY_EMOTION_PROMPTS = {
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
  cinematic: 'dramatic cinematic clear expressive storytelling tone',
  warm: 'warm gentle reassuring natural storytelling tone',
  natural: '',
};

// Safe prosody-only cues for Gentle Tone mode: NO speaker-swapping words
// (no shouting, screaming, whispering, breathy, sobbing, crying, loud, quiet, deep, high, voice).
export const STORY_EMOTION_PROMPTS_GENTLE = {
  happy: 'cheerful warm tone',
  excited: 'upbeat energetic tone',
  laugh: 'amused playful tone',
  cry: 'sorrowful tender tone',
  sad: 'melancholic gentle tone',
  sigh: 'weary thoughtful tone',
  scared: 'nervous worried tone',
  surprised: 'amazed startled tone',
  angry: 'firm stern tone',
  urgent: 'tense brisk tone',
  love: 'warm affectionate tone',
  pleading: 'earnest gentle tone',
  relieved: 'peaceful warm tone',
  proud: 'confident warm tone',
  whisper: 'calm gentle tone',
  curious: 'inquisitive rising tone',
  confused: 'hesitant questioning tone',
  smug: 'playful confident tone',
  dizzy: 'slow tired tone',
  comedy: 'witty amused tone',
  cinematic: 'expressive steady tone',
  warm: 'warm gentle tone',
  natural: '',
};

export function resolveStoryEmotionPrompt(emoOrStyle = '', mode = 'expressive') {
  if (mode === 'strict') return '';
  const table = mode === 'gentle' ? STORY_EMOTION_PROMPTS_GENTLE : STORY_EMOTION_PROMPTS;
  const s = String(emoOrStyle || '').trim();
  if (!s) return '';
  const low = s.toLowerCase();
  if (Object.hasOwn(table, low)) return table[low];
  // Reverse-match full expressive prompt back to gentle prosody-only cue when gentle mode is active
  if (mode === 'gentle') {
    for (const [k, full] of Object.entries(STORY_EMOTION_PROMPTS)) {
      if (full && (low === full.toLowerCase() || low.includes(k))) return table[k] || '';
    }
    return '';
  }
  const tune = TUNE_MAP[TUNE_ALIAS_MAP[low]];
  if (tune?.style_tag) return tune.style_tag;
  if (s.split(/\s+/).length >= 3) return s.slice(0, 140);
  for (const [k, v] of Object.entries(table)) {
    if (v && low.includes(k)) return v;
  }
  return '';
}

export function storyEmotionToTuneId(emoOrStyle = '') {
  const s = String(emoOrStyle || '').trim().toLowerCase();
  if (!s) return 'normal';
  if (TUNE_ALIAS_MAP[s]) return TUNE_ALIAS_MAP[s];
  if (STORY_EMO_TO_TUNE[s]) return STORY_EMO_TO_TUNE[s];
  for (const [k, v] of Object.entries(STORY_EMO_TO_TUNE)) {
    if (s.includes(k)) return v;
  }
  return 'normal';
}

// Context-aware Khmer + English emotion detector (used when no explicit [tag] is supplied)
const EMO_NEGATE = /(?:មិន|អត់|លែង|គ្មាន|កុំ|\bnot\b|\bnever\b|\bno\b)[^\s។]{0,6}\s?$/i;
const hasPos = (re, text) => {
  const m = re.exec(text);
  return Boolean(m && !EMO_NEGATE.test(text.slice(Math.max(0, m.index - 14), m.index)));
};

const SEMANTIC_EMO_RULES = [
  ['scared', /ភ័យ|ខ្លាច|ញ័រ|ញាប់ញ័រ|ជួយផង|ព្រឺសម្បុរ|ខ្មោច|រន្ធត់|គ្រោះថ្នាក់|\bscared|afraid|fear|panic|terrif|trembl|help!/i],
  ['urgent', /ប្រញាប់|ឆាប់ឡើង|រហ័សឡើង|ប្រយ័ត្ន|កុំយឺត|អាសន្ន|រត់ទៅ|\bhurry|urgent|quick!|watch out|run!/i],
  ['angry', /ខឹង|មួម៉ៅ|ក្តៅក្រហាយ|ក្ដៅក្រហាយ|ស្អប់|ច្រឡោត|ឈ្លោះ|ឈប់ភ្លាម|ឆ្កួត|\bangry|furious|mad\b|annoy|rage|stop!/i],
  ['cry', /ហ៊ឺៗ|យំ|ទឹកភ្នែក|សោកស្តាយ|សោកស្ដាយ|ស្រក់ទឹកភ្នែក|ទ្រហោយំ|\bcry|crying|sob|tears?|weep/i],
  ['laugh', /ហាៗ|ហិៗ|ហាសៗ|ហា\s*ហា|ហិ\s*ហិ|ហាស\s*ហាស|សើច|អស់សំណើច|\blaugh|giggle|chuckle|haha|hehe/i],
  ['whisper', /ខ្សឹប|ស្ងាត់ៗ|កុំនិយាយឮ|និយាយតិចៗ|\bwhisper|hush|keep quiet/i],
  ['pleading', /អង្វរ|សុំអង្វរ|មេត្តា|អាណិតផង|ជួយខ្ញុំផងណា|\bplease help|beg(?:ging)?|plead/i],
  ['sad', /ពិបាកចិត្ត|កើតទុក្ខ|អស់សង្ឃឹម|ហត់ចិត្ត|តូចចិត្ត|ឯកា|ក្រៀមក្រំ|ទុក្ខព្រួយ|អន់ចិត្ត|កម្សត់|អាណិត|ខូចចិត្ត|\bsad\b|unhappy|heartbroken|lonely|upset/i],
  ['relieved', /ធូរចិត្ត|ធូរទ្រូង|ផុតទុក្ខ|ស្រួលចិត្ត|សំណាងហើយ|ល្អហើយ|\breliev|thank goodness|phew/i],
  ['sigh', /ហ៊ើយ|ដកដង្ហើមធំ|ធុញថប់|ណាយចិត្ត|\bsigh|whew|exhausted/i],
  ['surprised', /អុញ|អូហូ|អ៊ូហ៊ូ|ហា៎|ភ្ញាក់ផ្អើល|ភ្ញាក់|មិនគួរឱ្យជឿ|ស្រឡាំងកាំង|ហួសហេតុ|ពុទ្ធោ|ម៉ែអើយ|\bshock|surpris|gasp|whoa|oh my/i],
  ['excited', /រំភើប|វ៉ាវ|អស្ចារ្យ|ជោគជ័យ|ឈ្នះហើយ|អបអរ|លក់ដាច់|យេ៎|\bexcit|thrill|awesome|victory|yay|celebrat/i],
  ['proud', /មោទនភាព|ធ្វើបានហើយ|សម្រេចហើយ|ជោគជ័យហើយ|\bproud|we did it|made it!/i],
  ['love', /ស្រឡាញ់|អៀន|បេះដូង|នឹករលឹក|កក់ក្តៅ|សង្សារ|\blove\b|blush|shy|sweetheart/i],
  ['confused', /ឆ្ងល់|ភាំង|ច្រឡំ|ម៉េចក៏|ម៉េចអ៊ីចឹង|អេ៎|សង្ស័យ|មិនយល់|\bconfus|huh\?|what\?|puzzle/i],
  ['dizzy', /វិលមុខ|អស់កម្លាំង|ហត់|សន្លប់|ងងុយ|ឈឺក្បាល|\bdizzy|exhaust|tired|faint/i],
  ['happy', /សប្បាយ|រីករាយ|ញញឹម|អរគុណ|សំណាងល្អ|សុភមង្គល|\bhappy|glad|smile|joy|thank/i],
];

export function inferEmotionFromText(text = '', stylePrompt = '') {
  const s = `${stylePrompt} ${text}`.trim();
  if (!s) return '';
  for (const [emo, re] of SEMANTIC_EMO_RULES) {
    if (hasPos(re, s)) return emo;
  }
  if (/[?？]/.test(text)) return 'curious';
  if (/!{2,}/.test(text)) return 'excited';
  return '';
}
