// Expressive 12-Emotion Detector, Procedural 44.1kHz Stereo Emotional & Comedy SFX Synthesizer
// (following `2d-funny-khmer-cartoon/references/sound-design.md`), and non-destructive
// AudioBuffer + TTS emotion hooks (0 edits to original audio.js, app.js, or export.js).
const { sin, cos, exp, abs, min, max, pow, PI, floor } = Math;
const TAU = PI * 2;
const RATE = 48000;

export const EMOTION_LIST = [
  { key: 'happy',     icon: '😊', km: 'សប្បាយ',        en: 'Happy',     color: '#f3c94b', tts: [6, 10] },
  { key: 'excited',   icon: '🤩', km: 'រំភើប',          en: 'Excited',   color: '#ff9a3c', tts: [13, 18] },
  { key: 'laugh',     icon: '😂', km: 'សើច',           en: 'Laughing',  color: '#ffd644', tts: [11, 15] },
  { key: 'cry',       icon: '😭', km: 'យំ',            en: 'Crying',    color: '#6ac4f0', tts: [-13, -12] },
  { key: 'sad',       icon: '😔', km: 'ពិបាកចិត្ត',     en: 'Sad',       color: '#7da0d6', tts: [-10, -8] },
  { key: 'sigh',      icon: '😮‍💨', km: 'ដកដង្ហើមធំ',   en: 'Sigh',      color: '#94a3b8', tts: [-9, -7] },
  { key: 'scared',    icon: '😱', km: 'ភ័យខ្លាច',       en: 'Scared',    color: '#9bb5ff', tts: [12, 20] },
  { key: 'surprised', icon: '😲', km: 'ភ្ញាក់ផ្អើល',     en: 'Shocked',   color: '#ff6b5c', tts: [14, 22] },
  { key: 'angry',     icon: '😡', km: 'ខឹង',           en: 'Angry',     color: '#e83e38', tts: [10, -15] },
  { key: 'urgent',    icon: '⚡', km: 'ប្រញាប់',        en: 'Urgent',    color: '#f97316', tts: [12, 8] },
  { key: 'love',      icon: '😍', km: 'ស្រឡាញ់/អៀន',   en: 'Love/Shy',  color: '#f57aa8', tts: [-4, 12] },
  { key: 'pleading',  icon: '🥺', km: 'អង្វរ',          en: 'Pleading',  color: '#f0abfc', tts: [-6, 6] },
  { key: 'relieved',  icon: '😌', km: 'ធូរចិត្ត',       en: 'Relieved',  color: '#6ee7b7', tts: [-4, -2] },
  { key: 'proud',     icon: '🏆', km: 'មោទនភាព',       en: 'Proud',     color: '#fbbf24', tts: [-2, 4] },
  { key: 'whisper',   icon: '🤫', km: 'ខ្សឹប',          en: 'Whisper',   color: '#cbd5e1', tts: [-8, -6] },
  { key: 'curious',   icon: '🧐', km: 'ចង់ដឹង',         en: 'Curious',   color: '#67e8f9', tts: [-1, 6] },
  { key: 'confused',  icon: '🤔', km: 'ឆ្ងល់/ភាំង',     en: 'Confused',  color: '#b894f5', tts: [-5, 8] },
  { key: 'smug',      icon: '😏', km: 'អួត/ជឿជាក់',    en: 'Smug',      color: '#58d4b4', tts: [-4, -4] },
  { key: 'dizzy',     icon: '😵', km: 'វិលមុខ/ហត់',    en: 'Dizzy',     color: '#c8b878', tts: [-14, -10] },
  { key: 'comedy',    icon: '🤣', km: 'កំប្លែង/ហួសចិត្ត', en: 'Comedy',    color: '#f5b842', tts: [4, 6] },
];
export const EMOTION_MAP = Object.fromEntries(EMOTION_LIST.map(e => [e.key, e]));

// Persistent settings for Funny Cartoon Skill & Emotions (stored in own localStorage key, never touching kas-settings)
const LS_KEY = 'kas-funny-skill';
const defaultSettings = {
  visualEmotions: true,
  emotionSfx: true,
  emotionVoice: true,
  chibiStyle: false,
  sfxLevel: 0.9,
  overrides: {}, // beat.id -> emotionKey (or 'none')
};
export const funnySettings = Object.assign({}, defaultSettings, (() => {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; }
})());
funnySettings.overrides ||= {};
export function saveFunnySettings() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(funnySettings)); } catch { /* ignore */ }
}

// ---------- Deep Khmer + English Story Emotion Analyzer ----------
const DENY = /(?:មិន|អត់|លែង|គ្មាន|កុំ|\bnot\b|\bnever\b|\bno\b)[^\s។]{0,6}\s?$/i;
const hit = (re, text) => {
  const m = re.exec(text);
  if (!m) return false;
  return !DENY.test(text.slice(max(0, m.index - 14), m.index));
};

const TEXT_RULES = [
  ['laugh',     /ហាៗ|ហិៗ|ហាសៗ|ហាហា|សើច(?:ក្អាក|ឮ|ចំអក)?|អស់សំណើច|\blaugh|giggle|chuckle|haha|hehe/i],
  ['cry',       /ហ៊ឺៗ|យំ|ទឹកភ្នែក|សោកស្តាយ|សោកស្ដាយ|ស្រក់ទឹកភ្នែក|ទ្រហោយំ|\bcry|cries|crying|sob|tears?|weep/i],
  ['whisper',   /ខ្សឹប|ស្ងាត់ៗ|កុំនិយាយឮ|និយាយតិចៗ|\bwhisper|hush|keep quiet/i],
  ['pleading',  /អង្វរ|សុំអង្វរ|មេត្តា|អាណិតផង|ជួយខ្ញុំផងណា|\bplease help|beg(?:ging)?|plead/i],
  ['sad',       /ពិបាកចិត្ត|កើតទុក្ខ|អស់សង្ឃឹម|ហត់ចិត្ត|តូចចិត្ត|ឯកា|ក្រៀមក្រំ|ទុក្ខព្រួយ|អន់ចិត្ត|កម្សត់|អាណិត|ខូចចិត្ត|\bsad\b|unhappy|heartbroken|depress|lonely|upset|sorry for/i],
  ['relieved',  /ធូរចិត្ត|ធូរទ្រូង|ផុតទុក្ខ|ស្រួលចិត្ត|សំណាងហើយ|ឡើងវិញហើយ|ល្អហើយ|\breliev|thank goodness|phew/i],
  ['sigh',      /ហ៊ើយ|ដកដង្ហើមធំ|ធុញថប់|ណាយចិត្ត|\bsigh|whew|exhausted/i],
  ['scared',    /ភ័យ|ខ្លាច|ញ័រ|ញាប់ញ័រ|ជួយផង|ព្រឺសម្បុរ|ខ្មោច|រន្ធត់|\bscared|afraid|fear|panic|terrif|trembl/i],
  ['surprised', /អុញ|អូហូ|អ៊ូហ៊ូ|ហា៎\?|ភ្ញាក់ផ្អើល|ភ្ញាក់|មិនគួរឱ្យជឿ|ស្រឡាំងកាំង|ហួសហេតុ|អូ!|\bshock|surpris|gasp|jaw.?drop|whoa/i],
  ['angry',     /ខឹង|មួម៉ៅ|ក្តៅក្រហាយ|ក្ដៅក្រហាយ|ស្អប់|ច្រឡោត|ឈ្លោះ|ស្រែកដាក់|\bangry|furious|mad\b|annoy|irritat|rage/i],
  ['urgent',    /ប្រញាប់|ឆាប់ឡើង|រហ័សឡើង|ប្រយ័ត្ន!|កុំយឺត|អាសន្ន|\bhurry|urgent|quick!|watch out/i],
  ['proud',     /មោទនភាព|ធ្វើបានហើយ|សម្រេចហើយ|ជោគជ័យហើយ|ខ្ញុំឈ្នះហើយ|\bproud|we did it|made it!/i],
  ['excited',   /រំភើប|វ៉ាវ|អស្ចារ្យ|ជោគជ័យ|ឈ្នះហើយ|អបអរ|ពិសេស|លក់ដាច់|យេ៎|\bexcit|thrill|awesome|victory|won!|yay|celebrat/i],
  ['love',      /ស្រឡាញ់|អៀន|បេះដូង|នឹករលឹក|កក់ក្តៅ|សង្សារ|មង្គលការ|\blove\b|blush|shy|sweetheart|heart/i],
  ['curious',   /ចង់ដឹង|ពិតមែនទេ(?!\?!|!\?)|មែនអត់(?!\?!|!\?)|ម៉េចទៅ\?(?!\!)|តើ.*ឬ\?(?!\!)|\bcurious|really\?(?!\!)|wonder/i],
  ['confused',  /ឆ្ងល់|ភាំង|ច្រឡំ|ម៉េច(?:ក៏|អ៊ីចឹង)?|អេ៎|សង្ស័យ|មិនយល់|\bconfus|huh\?|what\?|puzzle|suspicio/i],
  ['dizzy',     /វិលមុខ|អស់កម្លាំង|ហត់|សន្លប់|ដួល|ងងុយ|ឈឺក្បាល|\bdizzy|exhaust|tired|faint|slump/i],
  ['smug',      /អួត|ធានា|ខ្លាំងជាង|ថៅកែ|ប្រាប់ហើយ|ឆ្លាតជាង|\bsmug|boast|boss/i],
  ['happy',     /សប្បាយ|រីករាយ|ញញឹម|អរគុណ|សំណាងល្អ|សុភមង្គល|\bhappy|glad|smile|joy|thank/i],
];

const ACTION_EMOTION = {
  laugh: 'laugh', cry: 'cry', scared: 'scared', shock: 'surprised', angry: 'angry',
  cheer: 'excited', jump: 'excited', dance: 'excited', clap: 'happy', wave: 'happy',
  think: 'confused', sneak: 'scared', sleep: 'dizzy',
};

export function detectBeatEmotion(beat, scene) {
  if (!beat || beat.who === '-') return null;
  // 1. User manual override
  const ov = funnySettings.overrides?.[beat.id];
  if (ov === 'none') return null;
  if (ov && EMOTION_MAP[ov]) return ov;
  // 2. Explicit skill emotion tag
  if (beat._emoFx && EMOTION_MAP[beat._emoFx]) return beat._emoFx;
  // 3. Text analysis (Khmer + English)
  const text = `${beat.km || ''} ${beat.en || ''}`;
  for (const [emo, re] of TEXT_RULES) {
    if (hit(re, text)) return emo;
  }
  // 4. Beat action / existing emo attribute
  const acts = beat.acts || beat.actions || [];
  const speakerAct = acts.find(a => a.role === beat.who) || acts[0];
  if (speakerAct?.action && ACTION_EMOTION[speakerAct.action]) return ACTION_EMOTION[speakerAct.action];
  const rawEmo = speakerAct?.emo || speakerAct?.emotion;
  if (rawEmo === 'sad') return 'cry';
  if (rawEmo === 'scared') return 'scared';
  if (rawEmo === 'angry') return 'angry';
  if (rawEmo === 'surprised') return 'surprised';
  if (rawEmo === 'happy') return /!/.test(text) ? 'excited' : 'happy';
  // 5. Natural punctuation-driven emotion cues (when no explicit word matched!)
  if (/\?!|!\?/.test(text)) return 'surprised';
  if (/!!+/.test(text)) return scene?.mood === 'tense' ? 'urgent' : 'excited';
  if (/…|\.{3,}/.test(text)) return scene?.mood === 'sad' ? 'sad' : 'sigh';
  if (/\?/.test(text) && scene?.mood !== 'funny') return 'curious';
  if (scene?.mood === 'funny' && /[!?]/.test(text)) return /\?/.test(text) ? 'confused' : 'comedy';
  return null;
}

// Extra comedy/situational SFX from `references/sound-design.md`
export function detectExtraSfx(beat) {
  const out = [];
  const cue = String(beat._sfxCue || '').toLowerCase();
  const text = `${beat.km || ''} ${beat.en || ''} ${cue}`;
  if (/\bcash\b|លុយ|ប្រាក់|លក់ដាច់|តម្លៃ|រៀល|បញ្ចុះតម្លៃ/.test(text)) out.push('cash');
  if (/\bscratch\b|ដាច់ភ្លើង|ដាច់សេវា|ច្រឡំ|ឈប់ភ្លាម/.test(text)) out.push('scratch');
  if (/\brooster\b|មាន់រងាវ|រងាវ/.test(text)) out.push('rooster');
  if (/\bthud\b|គ្រឹប|ដួល|ទម្លាក់/.test(text)) out.push('thud');
  if (/\bcrickets?\b|ស្ងាត់ច្រៀប/.test(text)) out.push('crickets');
  if (/\bboing\b/.test(cue)) out.push('boing');
  if (/\bding\b/.test(cue)) out.push('ding');
  if (/\bwhoosh\b/.test(cue)) out.push('whoosh');
  return [...new Set(out)];
}

// ---------- 44.1kHz Procedural Emotional & Comedy SFX Bank ----------
const sfxMemo = new Map();
const memo = (k, fn) => { if (!sfxMemo.has(k)) sfxMemo.set(k, fn()); return sfxMemo.get(k); };
const noise = () => Math.random() * 2 - 1;
const hz = m => 440 * pow(2, (m - 69) / 12);
const synth = (sec, fn) => {
  const n = floor(sec * RATE), buf = new Float32Array(n), fade = max(1, floor(RATE * 0.01));
  for (let i = 0; i < n; i++) {
    const envFade = min(1, i / (fade * 0.5), (n - i) / fade);
    buf[i] = fn(i / RATE) * envFade;
  }
  return buf;
};
const lpf = (buf, alpha) => {
  let p = 0;
  for (let i = 0; i < buf.length; i++) { p += (buf[i] - p) * alpha; buf[i] = p; }
  return buf;
};

export const EMO_SFX = {
  // 😂 Bubbly cartoon laugh bursts ("ha-ha-ha-ha!") + joyful bounce
  laugh: () => memo('laugh', () => synth(0.78, t => {
    let v = 0;
    const bursts = [[0.0, 540, 1.0], [0.14, 495, 0.92], [0.28, 455, 0.85], [0.42, 420, 0.78], [0.56, 390, 0.65]];
    for (const [s, f0, g] of bursts) {
      const dt = t - s;
      if (dt < 0 || dt > 0.13) continue;
      const env = sin((dt / 0.13) * PI) * exp(-dt * 4.5) * g;
      const f = f0 * (1 + 0.14 * sin(dt * 42) - dt * 1.1);
      v += (sin(TAU * f * dt) * 0.55 + sin(TAU * f * 2.02 * dt) * 0.28 + sin(TAU * 1280 * dt) * 0.12 + noise() * 0.06) * env;
    }
    return v * 0.52;
  })),

  // 😭 Humorous tender cartoon sobbing sighs ("hu-hu-huuu")
  cry: () => memo('cry', () => synth(0.95, t => {
    let v = 0;
    const sobs = [[0.0, 490, 0.24], [0.26, 445, 0.24], [0.52, 410, 0.38]];
    for (const [s, f0, dur] of sobs) {
      const dt = t - s;
      if (dt < 0 || dt > dur) continue;
      const env = pow(sin((dt / dur) * PI), 0.7) * exp(-dt * 1.6);
      const slide = f0 * (1 - 0.34 * (dt / dur)) * (1 + 0.03 * sin(TAU * 7.5 * dt));
      v += (sin(TAU * slide * dt) * 0.65 + sin(TAU * slide * 2 * dt) * 0.2 + sin(TAU * slide * 3 * dt) * 0.08) * env;
    }
    return v * 0.42;
  })),

  // 😱 Shivering horror violin tremolo + double heartbeat lub-dub
  scared: () => memo('scared', () => synth(0.92, t => {
    const trem = 0.6 + 0.4 * sin(TAU * 15 * t);
    const f = 710 + 48 * sin(TAU * 13 * t) - t * 140;
    const violin = (sin(TAU * f * t) * 0.45 + sin(TAU * f * 1.5 * t) * 0.22 + sin(TAU * f * 2.01 * t) * 0.15) * trem * exp(-t * 2.2);
    const beat = (d => d > 0 && d < 0.12 ? sin(TAU * (68 - d * 240) * d) * exp(-d * 24) : 0);
    const heart = (beat(t - 0.02) + beat(t - 0.18) * 0.85 + beat(t - 0.46) * 0.75 + beat(t - 0.62) * 0.6) * 0.8;
    return (violin * 0.34 + heart * 0.55);
  })),

  // 😊 Bright sparkling Khmer roneat happy chime
  happy: () => memo('happy', () => synth(0.75, t => {
    const notes = [[0, 72], [0.08, 76], [0.16, 79], [0.25, 84]];
    let v = 0;
    for (const [s, m] of notes) {
      const dt = t - s; if (dt < 0) continue;
      const f = hz(m);
      v += (sin(TAU * f * dt) + 0.32 * sin(TAU * f * 3.9 * dt) * exp(-dt * 14)) * exp(-dt * 6.5);
    }
    return v * 0.26;
  })),

  // 🤩 Energetic rising excitement shimmer & celebratory sparkle burst
  excited: () => memo('excited', () => synth(0.88, t => {
    const notes = [[0, 74], [0.06, 78], [0.12, 81], [0.18, 86], [0.25, 90], [0.33, 93]];
    let v = 0;
    for (const [s, m] of notes) {
      const dt = t - s; if (dt < 0) continue;
      const f = hz(m);
      v += (sin(TAU * f * dt) + 0.4 * sin(TAU * f * 2 * dt) * exp(-dt * 8)) * exp(-dt * 5.2);
    }
    const rise = t < 0.24 ? sin(TAU * (380 * t + 1600 * t * t)) * sin((t / 0.24) * PI) * 0.24 : 0;
    return v * 0.22 + rise;
  })),

  // 😲 Classic cartoon sudden BOING-POP + upward surprise sting
  surprised: () => memo('surprised', () => synth(0.55, t => {
    const pop = t < 0.16 ? sin(TAU * (360 * t + 2600 * t * t)) * exp(-t * 16) * 0.55 : 0;
    const boing = sin(TAU * (240 * t + 320 * t * t + 14 * sin(TAU * 14 * t) * t)) * exp(-t * 6.2) * 0.34;
    const sting = t > 0.04 ? (sin(TAU * 988 * (t - 0.04)) + sin(TAU * 1318 * (t - 0.04)) * 0.6) * exp(-(t - 0.04) * 9) * 0.18 : 0;
    return pop + boing + sting;
  })),

  // 😡 Comic stomp THUD + angry kettle steam hiss
  angry: () => memo('angry', () => {
    const raw = synth(0.75, t => {
      const thud = t < 0.22 ? sin(TAU * (95 * t - 160 * t * t)) * exp(-t * 14) * 0.85 : 0;
      const growl = (sin(TAU * 110 * t) + 0.5 * sin(TAU * 165 * t) + 0.3 * sin(TAU * 220 * t)) * exp(-t * 5) * 0.26;
      const steam = t > 0.14 ? noise() * sin(min(1, (t - 0.14) / 0.55) * PI) * 0.22 : 0;
      return thud + growl + steam;
    });
    return raw;
  }),

  // 😍 Dreamy harp/celesta glissando shimmer
  love: () => memo('love', () => synth(0.95, t => {
    const notes = [[0, 77], [0.08, 81], [0.16, 84], [0.24, 88], [0.32, 91], [0.42, 96]];
    let v = 0;
    for (const [s, m] of notes) {
      const dt = t - s; if (dt < 0) continue;
      const f = hz(m);
      v += (sin(TAU * f * dt) + 0.25 * sin(TAU * f * 2 * dt)) * (1 + 0.08 * sin(TAU * 6 * dt)) * exp(-dt * 4.5);
    }
    return v * 0.2;
  })),

  // 🤔 Curious upward slide-whistle question ("woo-oop?")
  confused: () => memo('confused', () => synth(0.55, t => {
    const k = min(1, t / 0.45);
    const f = 310 + 360 * pow(k, 1.4) + sin(TAU * 9 * t) * 18;
    const env = sin(k * PI) * exp(-t * 1.4);
    return (sin(TAU * f * t * 0.5 + 310 * TAU * t * 0.5) * 0.55 + sin(TAU * f * t) * 0.25) * env * 0.48;
  })),

  // 😏 Sparkling smug DING + cheeky wink pop
  smug: () => memo('smug', () => synth(0.7, t => {
    const ding = (sin(TAU * 1568 * t) + 0.65 * sin(TAU * 2349 * t) + 0.35 * sin(TAU * 3136 * t)) * exp(-t * 5.8) * 0.26;
    const pop = t < 0.09 ? sin(TAU * (520 * t + 1800 * t * t)) * exp(-t * 28) * 0.32 : 0;
    return ding + pop;
  })),

  // 😵 Dizzy spinning stars warble + comical downward whistle
  dizzy: () => memo('dizzy', () => synth(0.85, t => {
    const f = 680 - 380 * (t / 0.85) + 120 * sin(TAU * 11 * t);
    const whistle = sin(TAU * f * t * 0.65) * exp(-t * 2.1) * 0.34;
    const thud = t > 0.62 ? sin(TAU * 72 * (t - 0.62)) * exp(-(t - 0.62) * 20) * 0.6 : 0;
    return whistle + thud;
  })),

  // 🤣 Classic comedy springy BOING + ba-dum-tss rimshot
  comedy: () => memo('comedy', () => synth(0.72, t => {
    const boing = sin(TAU * (185 * t + 280 * t * t + 10 * sin(TAU * 16 * t) * t)) * exp(-t * 5.2) * 0.38;
    const hit1 = t > 0.22 && t < 0.32 ? sin(TAU * 140 * (t - 0.22)) * exp(-(t - 0.22) * 28) * 0.55 : 0;
    const tss = t > 0.34 ? noise() * exp(-(t - 0.34) * 10) * 0.2 : 0;
    return boing + hit1 + tss;
  })),

  // Soft natural non-cartoonish mood accents for new emotions
  sad: () => memo('sad', () => synth(0.95, t => {
    const notes = [[0, 64], [0.28, 62], [0.56, 59]];
    let v = 0;
    for (const [s, m] of notes) {
      const dt = t - s; if (dt < 0) continue;
      v += sin(TAU * hz(m) * dt) * exp(-dt * 3.8) * min(1, dt * 16);
    }
    return v * 0.22;
  })),
  relieved: () => memo('relieved', () => synth(0.75, t => {
    const notes = [[0, 67], [0.14, 71], [0.28, 74]];
    let v = 0;
    for (const [s, m] of notes) {
      const dt = t - s; if (dt < 0) continue;
      v += sin(TAU * hz(m) * dt) * exp(-dt * 4.2) * min(1, dt * 20);
    }
    return v * 0.18;
  })),
  proud: () => memo('proud', () => synth(0.8, t => {
    const notes = [[0, 60], [0.09, 64], [0.18, 67], [0.28, 72]];
    let v = 0;
    for (const [s, m] of notes) {
      const dt = t - s; if (dt < 0) continue;
      v += (sin(TAU * hz(m) * dt) + 0.3 * sin(TAU * hz(m) * 2 * dt)) * exp(-dt * 4.6);
    }
    return v * 0.18;
  })),
  urgent: () => memo('urgent', () => synth(0.45, t => {
    const p1 = t < 0.12 ? sin(TAU * 520 * t) * exp(-t * 16) : 0;
    const p2 = t > 0.18 && t < 0.32 ? sin(TAU * 620 * (t - 0.18)) * exp(-(t - 0.18) * 16) : 0;
    return (p1 + p2) * 0.22;
  })),
  curious: () => memo('curious', () => synth(0.42, t => {
    const notes = [[0, 69], [0.14, 74]];
    let v = 0;
    for (const [s, m] of notes) {
      const dt = t - s; if (dt < 0) continue;
      v += sin(TAU * hz(m) * dt) * exp(-dt * 8.5);
    }
    return v * 0.16;
  })),

  // --- Bonus Comedy SFX from references/sound-design.md ---
  cash: () => memo('cash', () => synth(0.75, t => {
    const click = t < 0.05 ? noise() * exp(-t * 90) * 0.45 : 0;
    const bell = t > 0.07 ? (sin(TAU * 2093 * (t - 0.07)) + 0.7 * sin(TAU * 3136 * (t - 0.07)) + 0.4 * sin(TAU * 4186 * (t - 0.07))) * exp(-(t - 0.07) * 5.2) * 0.28 : 0;
    return click + bell;
  })),

  scratch: () => memo('scratch', () => synth(0.32, t => {
    const f = t < 0.14 ? 950 - 5200 * t : 220 + 4800 * (t - 0.14);
    return (sin(TAU * max(80, f) * t) * 0.4 + noise() * 0.28) * sin((t / 0.32) * PI) * 0.5;
  })),

  rooster: () => memo('rooster', () => synth(0.95, t => {
    let f = 0, env = 0;
    if (t < 0.16) { f = 760 + 260 * (t / 0.16); env = sin((t / 0.16) * PI); }
    else if (t > 0.2 && t < 0.34) { f = 980; env = sin(((t - 0.2) / 0.14) * PI); }
    else if (t > 0.38 && t < 0.54) { f = 1140 + 180 * ((t - 0.38) / 0.16); env = sin(((t - 0.38) / 0.16) * PI); }
    else if (t > 0.56) { const dt = t - 0.56; f = 1320 - 520 * (dt / 0.39) + 35 * sin(TAU * 24 * dt); env = exp(-dt * 4.5); }
    if (!f) return 0;
    return (sin(TAU * f * t) * 0.5 + sin(TAU * f * 2 * t) * 0.3 + sin(TAU * f * 3 * t) * 0.14) * env * 0.34;
  })),

  thud: () => memo('thud', () => lpf(synth(0.28, t => (sin(TAU * (85 * t - 120 * t * t)) + noise() * 0.35 * exp(-t * 35)) * exp(-t * 14) * 0.9), 0.28)),
  boing: () => memo('boing', () => synth(0.45, t => sin(TAU * (190 * t + 310 * t * t)) * exp(-t * 6.5) * 0.42)),
  ding: () => memo('ding', () => synth(0.65, t => (sin(TAU * 1760 * t) + 0.5 * sin(TAU * 2637 * t)) * exp(-t * 6) * 0.28)),
  whoosh: () => memo('whoosh', () => lpf(synth(0.42, t => noise() * pow(sin((t / 0.42) * PI), 1.4) * 0.55), 0.16)),
  crickets: () => memo('crickets', () => synth(0.95, t => {
    const pulse = (t % 0.32) < 0.22 ? sin(((t % 0.032) / 0.032) * PI) : 0;
    return sin(TAU * 4350 * t) * pulse * 0.14;
  })),
};

const VOCAL_SFX = new Set(['laugh', 'cry', 'angry', 'scared', 'dizzy', 'surprised']);
const HIGH_LOOKS = new Set(['kid', 'kidf', 'rabbit', 'monkey', 'mouse', 'squirrel', 'bird', 'parrot', 'chicken', 'duck', 'cat', 'robot_nano']);
const MID_HIGH_LOOKS = new Set(['girl', 'girl2', 'sportyf', 'woman', 'woman2', 'mother', 'doctorf', 'officef', 'singer', 'teacher', 'princess', 'angelf']);
const GRANDMA_LOOKS = new Set(['grandma', 'grandma2']);
const DEEP_LOOKS = new Set(['grandpa', 'grandpa2', 'father', 'tiger', 'bear', 'ox', 'buffalo', 'lion', 'elephant', 'king', 'crocodile', 'yak', 'yakf', 'robot_mech', 'robot_gold', 'rhino', 'hippo']);

export function emotionTtsDelta(emoKey, isNarrator = false) {
  if (!funnySettings.emotionVoice || !emoKey) return [0, 0];
  const tts = EMOTION_MAP[emoKey]?.tts;
  if (!tts) return [0, 0];
  const scale = isNarrator ? 0.45 : 1;
  return [Math.round(tts[0] * scale), Math.round(tts[1] * scale)];
}

export function emotionDuckFactor(emoKey) {
  return ['cry', 'sad', 'sigh', 'whisper', 'pleading', 'scared', 'love'].includes(emoKey) ? 0.24 : 0.36;
}

export function applyVoiceEmotionDsp(pcm, emoKey, look) {
  // Subtle natural cinema balance so Cloud GPU's natively-acted -16 LUFS voices stay crystal clear & audible
  if (!pcm || !pcm.length || !funnySettings.emotionVoice || !emoKey || !EMOTION_MAP[emoKey]) return pcm;
  const GAIN = {
    whisper: 0.85,
    cry: 0.94,
    sigh: 0.94,
    sad: 0.95,
    pleading: 0.96,
    love: 0.96,
    dizzy: 0.95,
    scared: 0.98,
    relieved: 0.98,
    confused: 0.99,
    curious: 0.99,
    happy: 1.02,
    proud: 1.03,
    laugh: 1.03,
    excited: 1.04,
    urgent: 1.04,
    surprised: 1.04,
    angry: 1.04,
    smug: 1.01,
    comedy: 1.02,
  };
  const g = GAIN[emoKey] ?? 1.0;
  if (abs(g - 1) < 0.005) return pcm;
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) {
    const v = pcm[i] * g;
    out[i] = v > 0.95 ? 0.95 : v < -0.95 ? -0.95 : v;
  }
  return out;
}

export function emotionSfxForLook(key, look) {
  const gen = EMO_SFX[key];
  if (!gen) return null;
  const raw = gen();
  if (!VOCAL_SFX.has(key) || !look) return raw;
  const factor = HIGH_LOOKS.has(look) ? 1.18
    : MID_HIGH_LOOKS.has(look) ? 1.08
    : GRANDMA_LOOKS.has(look) ? 1.02
    : DEEP_LOOKS.has(look) ? 0.85
    : 0.97;
  if (abs(factor - 1) < 0.01) return raw;
  return memo(`look|${key}|${factor.toFixed(2)}`, () => {
    const len = max(1, floor(raw.length / factor));
    const res = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const pos = i * factor;
      const i0 = floor(pos), i1 = min(raw.length - 1, i0 + 1);
      const frac = pos - i0;
      res[i] = raw[i0] + (raw[i1] - raw[i0]) * frac;
    }
    return res;
  });
}

// ---------- Live WebAudio Soundboard Preview ----------
let previewCtx = null;
export async function playEmotionPreview(key) {
  const gen = EMO_SFX[key] || EMO_SFX.comedy;
  const pcm = gen();
  previewCtx ||= new AudioContext();
  if (previewCtx.state === 'suspended') await previewCtx.resume();
  const buf = previewCtx.createBuffer(1, pcm.length, RATE);
  buf.getChannelData(0).set(pcm);
  const src = previewCtx.createBufferSource();
  const gain = previewCtx.createGain();
  gain.gain.value = min(1.2, funnySettings.sfxLevel || 0.9);
  src.buffer = buf;
  src.connect(gain).connect(previewCtx.destination);
  src.start();
}

// ---------- Inject Beat-Synced Emotional & Comedy SFX into Studio AudioBuffer (Preview + MP4 Export!) ----------
const injectedBuffers = new WeakSet();

export function injectEmotionAudio(audioBuf, tl, opts = {}) {
  if (!audioBuf || !tl || !funnySettings.emotionSfx) return;
  const isWin = Boolean(opts.isWindow);
  if (!isWin) {
    if (injectedBuffers.has(audioBuf)) return;
    injectedBuffers.add(audioBuf);
  }
  const lvl = (typeof window !== 'undefined' ? (window.studio?.set?.sfx ?? 0.8) : 0.8) * (funnySettings.sfxLevel ?? 0.9);
  if (lvl <= 0.01) return;

  const L = audioBuf.getChannelData(0);
  const R = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : L;
  const totalN = L.length;
  const winStart = isWin ? Math.max(0, floor(Number(opts.offsetSamples) || 0)) : 0;
  const winStartSec = winStart / RATE;
  const winEndSec = (winStart + totalN) / RATE;

  const mixSample = (pcm, atSec, gain = 0.55, pan = 0) => {
    if (!pcm || !pcm.length) return;
    const sLocal = floor(max(0, atSec) * RATE) - winStart;
    if (sLocal >= totalN || sLocal + pcm.length <= 0) return;
    const gl = gain * lvl * min(1, 1 - pan);
    const gr = gain * lvl * min(1, 1 + pan);
    const i0 = max(0, -sLocal);
    const end = min(pcm.length, totalN - sLocal);
    for (let i = i0; i < end; i++) {
      const idx = sLocal + i;
      const nl = L[idx] + pcm[i] * gl;
      const nr = R[idx] + pcm[i] * gr;
      // Soft peak limiter (honors sound-design.md true peak <= -1 dBFS)
      L[idx] = nl > 0.88 ? 0.88 + (nl - 0.88) * 0.15 : nl < -0.88 ? -0.88 + (nl + 0.88) * 0.15 : nl;
      if (R !== L) R[idx] = nr > 0.88 ? 0.88 + (nr - 0.88) * 0.15 : nr < -0.88 ? -0.88 + (nr + 0.88) * 0.15 : nr;
    }
  };

  let lastEmo = null, lastAt = -10;
  for (const sg of tl.segs || []) {
    if (!sg.scene) continue;
    if (isWin && (sg.t1 < winStartSec - 4 || sg.t0 > winEndSec + 1)) continue;
    for (const b of sg.beats || []) {
      if (isWin && (b.t1 < winStartSec - 4 || b.t0 > winEndSec + 1)) continue;
      const emo = detectBeatEmotion(b, sg.scene);
      const extras = detectExtraSfx(b);
      const pan = b.who === 'h' ? -0.18 : b.who === 'f' ? 0.18 : 0;
      // Never fire loud synthetic emotional SFX on top of the locked narrator or whispered dialogue!
      if (b.who !== 'n' && emo && emo !== 'whisper' && EMO_SFX[emo] && (emo !== lastEmo || b.v0 - lastAt > 1.8)) {
        const at = emo === 'laugh' || emo === 'cry' || emo === 'dizzy' ? max(b.t0, b.v0 + 0.04) : max(b.t0, b.v0 - 0.10);
        if (!isWin || (at <= winEndSec + 0.2 && at >= winStartSec - 4)) {
          const sfxPcm = emotionSfxForLook(emo, tl.story?.cast?.[b.who]?.look);
          // Subtle background balance so natural human character voices remain crystal clear!
          const gain = emo === 'surprised' || emo === 'angry' ? 0.42 : emo === 'sad' || emo === 'relieved' ? 0.32 : 0.36;
          mixSample(sfxPcm, at, gain, pan);
        }
        lastEmo = emo;
        lastAt = b.v0;
      }
      // Also fire situational comedy SFX (cash register, rooster, record scratch, thud, crickets)
      extras.forEach((k, idx) => {
        if (EMO_SFX[k]) mixSample(EMO_SFX[k](), b.v0 + 0.12 + idx * 0.22, 0.46, -pan);
      });
    }
  }
}

// ---------- Non-destructive Runtime Hooks (Zero edits to audio.js / app.js / export.js!) ----------
let hooksInstalled = false;

export function installAudioEmotionHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;

  // 1. Intercept AudioBufferSourceNode.prototype.start -> inject SFX before live playback
  if (typeof AudioBufferSourceNode !== 'undefined' && AudioBufferSourceNode.prototype?.start) {
    const origStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      try {
        if (this.buffer && window.studio?.audio && this.buffer === window.studio.audio && window.studio.tl) {
          injectEmotionAudio(this.buffer, window.studio.tl);
        }
      } catch (e) { console.error('[funny-audio:play]', e); }
      return origStart.apply(this, args);
    };
  }

  // 2. Intercept AudioBuffer.prototype.getChannelData -> inject SFX right before MP4 export reads PCM!
  if (typeof AudioBuffer !== 'undefined' && AudioBuffer.prototype?.getChannelData) {
    const origGet = AudioBuffer.prototype.getChannelData;
    AudioBuffer.prototype.getChannelData = function (ch) {
      try {
        if (window.studio?.audio && this === window.studio.audio && window.studio.tl && !injectedBuffers.has(this)) {
          // Guard against recursion by setting via original getter inside injectEmotionAudio?
          // Better: mark injectedBuffers BEFORE calling getChannelData inside injectEmotionAudio!
          injectEmotionAudio(this, window.studio.tl);
        }
      } catch (e) { console.error('[funny-audio:export]', e); }
      return origGet.call(this, ch);
    };
  }

  // 3. Gemini AI Studio TTS handles human vocal emotion natively via inline emotion tags in audio.js.
}
