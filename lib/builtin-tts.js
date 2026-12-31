// Unlimited Built-In Khmer Neural TTS Engine (Turbo 10x+ Persistent Pool, Zero API Key, Studio Quality!)
// Architecture:
//   1. Persistent async Python `edge-tts-daemon.py` (edge-tts 7.4.2 + reusable aiohttp TCPConnector + 8x parallel + 8.5s timeout).
//      Eliminates Python spawn overhead (~700ms/beat), TLS handshakes (~200ms/beat), and global serial lock stalls!
//      Retries sleep OUTSIDE the concurrency semaphore so one slow beat never blocks the other 49 sentences.
//   2. Narrator (`isNarrator === true`): 100% LOCKED pure `km-KH-SreymomNeural` / `km-KH-PisethNeural` (1.00x / 1.00x),
//      skips redundant FFmpeg re-encode (browser `masterHumanVoice()` applies silky 48kHz broadcast warmth in <1ms!).
//   3. Characters (`isNarrator === false`): ALL 30/30 archetypes shaped locally via bounded FFmpeg `rubberband`
//      (`formant=preserved`) for natural age/gender/role timbre separation + gentle acting inflection.
//   4. Layer-2 Google Translate fallback is ALWAYS `cacheable: false` so it NEVER poisons disk cache!
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transliterateTechToKhmerPhonetics } from './tech-lang-tts.js';
import { normalizeKhmerForTts } from './khmer-tts-normalizer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DAEMON_SCRIPT = path.join(__dirname, 'edge-tts-daemon.py');

const FEMALE_GEMINI = new Set([
  'Aoede', 'Kore', 'Leda', 'Zephyr', 'Vindemiatrix', 'Gacrux',
  'Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Laomedeia',
  'Achernar', 'Sulafat', 'Pulcherrima',
]);

// Complete 30/30 Gemini voice -> Natural formant-preserved studio character profiles
export const VOICE_PROFILES = {
  // --- Narrators (pure warm broadcast voice, zero distortion, zero FFmpeg re-encode!) ---
  Aoede:         { voice: 'km-KH-SreymomNeural', pitch: 1.00, tempo: 1.00, eqLow: 0, eqAir: 0 },
  Charon:        { voice: 'km-KH-PisethNeural',  pitch: 1.00, tempo: 1.00, eqLow: 0, eqAir: 0 },
  Rasalgethi:    { voice: 'km-KH-PisethNeural',  pitch: 0.97, tempo: 0.97, eqLow: 1.5, eqAir: 0.7 },

  // --- Children & Youth (clear, lively, NOT chipmunk!) ---
  Leda:          { voice: 'km-KH-SreymomNeural', pitch: 1.10, tempo: 1.04, eqLow: -0.6, eqAir: 1.1 },
  Achird:        { voice: 'km-KH-PisethNeural',  pitch: 1.12, tempo: 1.04, eqLow: -0.8, eqAir: 1.1 },
  Zephyr:        { voice: 'km-KH-SreymomNeural', pitch: 1.05, tempo: 1.03, eqLow: 0.2,  eqAir: 1.0 },
  Autonoe:       { voice: 'km-KH-SreymomNeural', pitch: 1.04, tempo: 1.02, eqLow: 0.4,  eqAir: 0.9 },
  Laomedeia:     { voice: 'km-KH-SreymomNeural', pitch: 1.06, tempo: 1.05, eqLow: 0.2,  eqAir: 1.0 },
  Callirrhoe:    { voice: 'km-KH-SreymomNeural', pitch: 1.03, tempo: 1.00, eqLow: 0.6,  eqAir: 0.8 },
  Puck:          { voice: 'km-KH-PisethNeural',  pitch: 1.05, tempo: 1.04, eqLow: 0.0,  eqAir: 1.0 },
  Fenrir:        { voice: 'km-KH-PisethNeural',  pitch: 1.03, tempo: 1.05, eqLow: 0.8,  eqAir: 1.1 },
  Sadachbia:     { voice: 'km-KH-PisethNeural',  pitch: 1.04, tempo: 1.03, eqLow: 0.4,  eqAir: 0.9 },
  Zubenelgenubi: { voice: 'km-KH-PisethNeural',  pitch: 1.02, tempo: 1.01, eqLow: 0.6,  eqAir: 0.7 },

  // --- Adult Female (distinct natural warmth & clarity) ---
  Kore:          { voice: 'km-KH-SreymomNeural', pitch: 0.98, tempo: 1.00, eqLow: 0.9,  eqAir: 1.0 },
  Sulafat:       { voice: 'km-KH-SreymomNeural', pitch: 0.96, tempo: 0.97, eqLow: 1.8,  eqAir: 0.5 },
  Despina:       { voice: 'km-KH-SreymomNeural', pitch: 1.01, tempo: 0.99, eqLow: 0.8,  eqAir: 0.9 },
  Erinome:       { voice: 'km-KH-SreymomNeural', pitch: 0.99, tempo: 0.98, eqLow: 1.0,  eqAir: 1.1 },
  Achernar:      { voice: 'km-KH-SreymomNeural', pitch: 1.04, tempo: 0.96, eqLow: 0.5,  eqAir: 1.2 },

  // --- Adult Male (distinct warm body & pacing) ---
  Orus:          { voice: 'km-KH-PisethNeural',  pitch: 0.95, tempo: 0.99, eqLow: 1.8,  eqAir: 0.8 },
  Iapetus:       { voice: 'km-KH-PisethNeural',  pitch: 0.97, tempo: 0.98, eqLow: 1.2,  eqAir: 1.1 },
  Algieba:       { voice: 'km-KH-PisethNeural',  pitch: 0.98, tempo: 1.00, eqLow: 1.0,  eqAir: 0.9 },
  Umbriel:       { voice: 'km-KH-PisethNeural',  pitch: 0.96, tempo: 0.97, eqLow: 1.4,  eqAir: 0.5 },
  Sadaltager:    { voice: 'km-KH-PisethNeural',  pitch: 0.94, tempo: 0.95, eqLow: 1.6,  eqAir: 0.7 },

  // --- Elders, Monk & Giants ---
  Vindemiatrix:  { voice: 'km-KH-SreymomNeural', pitch: 0.90, tempo: 0.93, eqLow: 2.0,  eqAir: -0.6 },
  Gacrux:        { voice: 'km-KH-SreymomNeural', pitch: 0.92, tempo: 0.95, eqLow: 1.7,  eqAir: -0.3 },
  Algenib:       { voice: 'km-KH-PisethNeural',  pitch: 0.88, tempo: 0.92, eqLow: 2.2,  eqAir: -0.6 },
  Enceladus:     { voice: 'km-KH-PisethNeural',  pitch: 0.86, tempo: 0.91, eqLow: 2.4,  eqAir: -0.8 },
  Schedar:       { voice: 'km-KH-PisethNeural',  pitch: 0.94, tempo: 0.90, eqLow: 1.8,  eqAir: 0.2 },
  Alnilam:       { voice: 'km-KH-PisethNeural',  pitch: 0.80, tempo: 0.92, eqLow: 3.0,  eqAir: -0.5 },
  Pulcherrima:   { voice: 'km-KH-SreymomNeural', pitch: 0.88, tempo: 0.96, eqLow: 2.4,  eqAir: 0.0 },
};

// Natural, realistic 20-emotion acoustic shaping (applied ONLY to characters, NEVER to narrator!)
// Tuple: [regex, pitchMult, tempoMult, dLowDb, dAirDb, volMult]
const EMO_SHAPE = [
  [/laugh|chuckle/i,           1.048, 1.045,  0.0,  1.4, 1.03],
  [/excited|enthusias/i,       1.042, 1.055, -0.4,  1.5, 1.05],
  [/happy|joyful|smil/i,       1.028, 1.035, -0.2,  1.1, 1.02],
  [/whisper/i,                 0.985, 0.930, -1.5,  1.6, 0.72],
  [/cry|tear|sobbing/i,        0.968, 0.895,  1.2, -1.1, 0.88],
  [/sad|heavy-hearted/i,       0.972, 0.915,  1.0, -0.9, 0.90],
  [/sigh|weary/i,              0.965, 0.905,  1.1, -0.6, 0.89],
  [/plead|earnest/i,           1.018, 0.935,  0.4, -0.3, 0.92],
  [/reliev|exhal/i,            0.995, 0.965,  0.9,  0.5, 0.97],
  [/surpris|shock|amaz/i,      1.052, 1.040, -0.3,  1.5, 1.05],
  [/scared|trembl|fear/i,      1.046, 1.060, -0.8,  1.0, 0.96],
  [/urgent|hurried/i,          1.028, 1.085, -0.3,  1.0, 1.06],
  [/angry|furious|stern/i,     0.976, 1.055,  1.6,  1.2, 1.08],
  [/proud|confident/i,         0.992, 0.985,  1.4,  1.0, 1.04],
  [/tender|warm|love|affect/i, 0.992, 0.945,  1.3,  0.3, 0.93],
  [/curious|question/i,        1.022, 0.985,  0.0,  0.6, 0.99],
  [/confus|hesitant/i,         1.018, 0.975,  0.0,  0.3, 0.97],
  [/smug|playful|comedy|light/i, 1.024, 1.030, 0.4, 0.9, 1.02],
  [/exhaust|dizzy|tired|breath/i, 0.962, 0.895, 0.8, -1.0, 0.89],
];

// Context-aware Khmer + English semantic emotion detector (used for both Edge TTS native prosody & Gemini TTS cueing)
const EMO_NEGATE = /(?:មិន|អត់|លែង|គ្មាន|កុំ|\bnot\b|\bnever\b|\bno\b)[^\s។]{0,6}\s?$/i;
const hasPos = (re, text) => {
  const m = re.exec(text);
  return Boolean(m && !EMO_NEGATE.test(text.slice(Math.max(0, m.index - 14), m.index)));
};

const SEMANTIC_EMO_RULES = [
  ['scared',    /ភ័យ|ខ្លាច|ញ័រ|ញាប់ញ័រ|ជួយផង|ព្រឺសម្បុរ|ខ្មោច|រន្ធត់|គ្រោះថ្នាក់|\bscared|afraid|fear|panic|terrif|trembl|help!/i],
  ['urgent',    /ប្រញាប់|ឆាប់ឡើង|រហ័សឡើង|ប្រយ័ត្ន|កុំយឺត|អាសន្ន|រត់ទៅ|\bhurry|urgent|quick!|watch out|run!/i],
  ['angry',     /ខឹង|មួម៉ៅ|ក្តៅក្រហាយ|ក្ដៅក្រហាយ|ស្អប់|ច្រឡោត|ឈ្លោះ|ឈប់ភ្លាម|ឆ្កួត|\bangry|furious|mad\b|annoy|rage|stop!/i],
  ['cry',       /ហ៊ឺៗ|យំ|ទឹកភ្នែក|សោកស្តាយ|សោកស្ដាយ|ស្រក់ទឹកភ្នែក|ទ្រហោយំ|\bcry|crying|sob|tears?|weep/i],
  ['laugh',     /ហាៗ|ហិៗ|ហាសៗ|ហា\s*ហា|ហិ\s*ហិ|ហាស\s*ហាស|សើច|អស់សំណើច|\blaugh|giggle|chuckle|haha|hehe/i],
  ['whisper',   /ខ្សឹប|ស្ងាត់ៗ|កុំនិយាយឮ|និយាយតិចៗ|\bwhisper|hush|keep quiet/i],
  ['pleading',  /អង្វរ|សុំអង្វរ|មេត្តា|អាណិតផង|ជួយខ្ញុំផងណា|\bplease help|beg(?:ging)?|plead/i],
  ['sad',       /ពិបាកចិត្ត|កើតទុក្ខ|អស់សង្ឃឹម|ហត់ចិត្ត|តូចចិត្ត|ឯកា|ក្រៀមក្រំ|ទុក្ខព្រួយ|អន់ចិត្ត|កម្សត់|អាណិត|ខូចចិត្ត|\bsad\b|unhappy|heartbroken|lonely|upset/i],
  ['relieved',  /ធូរចិត្ត|ធូរទ្រូង|ផុតទុក្ខ|ស្រួលចិត្ត|សំណាងហើយ|ល្អហើយ|\breliev|thank goodness|phew/i],
  ['sigh',      /ហ៊ើយ|ដកដង្ហើមធំ|ធុញថប់|ណាយចិត្ត|\bsigh|whew|exhausted/i],
  ['surprised', /អុញ|អូហូ|អ៊ូហ៊ូ|ហា៎|ភ្ញាក់ផ្អើល|ភ្ញាក់|មិនគួរឱ្យជឿ|ស្រឡាំងកាំង|ហួសហេតុ|ពុទ្ធោ|ម៉ែអើយ|\bshock|surpris|gasp|whoa|oh my/i],
  ['excited',   /រំភើប|វ៉ាវ|អស្ចារ្យ|ជោគជ័យ|ឈ្នះហើយ|អបអរ|លក់ដាច់|យេ៎|\bexcit|thrill|awesome|victory|yay|celebrat/i],
  ['proud',     /មោទនភាព|ធ្វើបានហើយ|សម្រេចហើយ|ជោគជ័យហើយ|\bproud|we did it|made it!/i],
  ['love',      /ស្រឡាញ់|អៀន|បេះដូង|នឹករលឹក|កក់ក្តៅ|សង្សារ|\blove\b|blush|shy|sweetheart/i],
  ['confused',  /ឆ្ងល់|ភាំង|ច្រឡំ|ម៉េចក៏|ម៉េចអ៊ីចឹង|អេ៎|សង្ស័យ|មិនយល់|\bconfus|huh\?|what\?|puzzle/i],
  ['dizzy',     /វិលមុខ|អស់កម្លាំង|ហត់|សន្លប់|ងងុយ|ឈឺក្បាល|\bdizzy|exhaust|tired|faint/i],
  ['happy',     /សប្បាយ|រីករាយ|ញញឹម|អរគុណ|សំណាងល្អ|សុភមង្គល|\bhappy|glad|smile|joy|thank/i],
];

// Native Edge TTS neural prosody targets per emotion: [ratePct, pitchHz, volPct]
// Tuned conservatively so Microsoft Neural km-KH-PisethNeural & km-KH-SreymomNeural stay 100% natural!
const NATIVE_EMO_PROSODY = {
  scared:    [10,  14,  4],
  urgent:    [13,   9,  7],
  angry:     [ 7,  -9,  9],
  cry:       [-10, -10, -6],
  sad:       [-8,  -7, -5],
  sigh:      [-9,  -6, -5],
  pleading:  [-5,   5, -3],
  whisper:   [-7,  -4, -18],
  relieved:  [-3,  -2, -1],
  laugh:     [ 6,  10,  4],
  excited:   [ 8,  11,  5],
  surprised: [ 6,  13,  5],
  proud:     [ 0,   4,  4],
  love:      [-4,   3, -3],
  curious:   [-1,   8,  0],
  confused:  [-2,   6,  0],
  dizzy:     [-10, -8, -5],
  happy:     [ 4,   6,  2],
  smug:      [-2,  -2,  2],
  comedy:    [ 5,   7,  3],
};

export function inferEmotionFromText(rawText = '', explicitTag = '') {
  const txt = String(rawText || '');
  const tag = String(explicitTag || '').trim();
  if (tag) {
    for (const [key] of Object.entries(NATIVE_EMO_PROSODY)) {
      if (new RegExp(key, 'i').test(tag)) return key;
    }
    if (/shock|amaz/i.test(tag)) return 'surprised';
    if (/fear|trembl/i.test(tag)) return 'scared';
    if (/tear|sob/i.test(tag)) return 'cry';
    if (/joy|smil/i.test(tag)) return 'happy';
    if (/question/i.test(tag)) return 'curious';
    if (/tender|warm|affect/i.test(tag)) return 'love';
    if (/hurried/i.test(tag)) return 'urgent';
    if (/stern|furious/i.test(tag)) return 'angry';
    if (/weary|exhaust|tired/i.test(tag)) return 'sigh';
  }
  for (const [key, re] of SEMANTIC_EMO_RULES) {
    if (hasPos(re, txt)) return key;
  }
  if (/\?!|!\?/.test(txt)) return 'surprised';
  if (/!!+/.test(txt)) return 'surprised';
  if (/!/.test(txt)) return 'excited';
  if (/\?/.test(txt)) return 'curious';
  if (/…|\.{3,}/.test(txt)) return 'sigh';
  return '';
}

const fmtSigned = (n, unit) => {
  const v = Math.round(Number(n) || 0);
  return `${v >= 0 ? '+' : ''}${v}${unit}`;
};

// Strip ALL inline Gemini emotion tags (`[excited]`, `[crying softly]`, etc.) so Built-In TTS NEVER speaks English tags aloud!
export function stripEmotionTagsAndExtractProsody(rawText, stylePrompt = '', voiceName = 'Aoede', customDict = null, isNarrator = false, tune = null) {
  const txt = String(rawText || '');
  let tagText = String(stylePrompt || '');
  const foundTags = txt.match(/\[[^\]]{2,42}\]/g);
  if (foundTags?.length && !tagText) tagText = foundTags[0];

  let clean = txt
    .replace(/\[[^\]]{2,42}\]\s*/g, '')
    .replace(/([។!?…])\s*\n{2,}/g, '$1 ')
    .replace(/\n{2,}/g, ' ។ ')
    .trim();

  const isEn = !/[\u1780-\u17FF]/.test(clean) && /[a-zA-Z]{3,}/.test(clean);
  if (!isEn) {
    clean = normalizeKhmerForTts(clean, customDict);
    clean = transliterateTechToKhmerPhonetics(clean);
  }
  clean = clean.replace(/[។\s]*។[។\s]*/g, '។ ').trim();

  const baseProfile = isEn
    ? { voice: FEMALE_GEMINI.has(voiceName) ? 'en-US-AriaNeural' : 'en-US-GuyNeural', pitch: 1.0, tempo: 1.0, eqLow: 0, eqAir: 0 }
    : (VOICE_PROFILES[voiceName] || {
        voice: FEMALE_GEMINI.has(voiceName) ? 'km-KH-SreymomNeural' : 'km-KH-PisethNeural',
        pitch: 1.0, tempo: 1.0, eqLow: 0, eqAir: 0,
      });

  // Base character archetype shaping stays gentle via FFmpeg; emotional tune is now generated NATIVELY by Edge Neural TTS!
  let pitch = isNarrator ? 1.00 : baseProfile.pitch;
  let tempo = isNarrator ? 1.00 : baseProfile.tempo;
  let eqLow = isNarrator ? 0 : baseProfile.eqLow;
  let eqAir = isNarrator ? 0 : baseProfile.eqAir;
  let vol = 1.00;

  let ratePct = 0;
  let pitchHz = 0;
  let volPct = 0;

  const detectedEmo = inferEmotionFromText(clean, tagText);
  const hasDoubleBang = /!!+/.test(txt);
  const hasShockQ = /\?!|!\?/.test(txt);
  const hasBang = /!/.test(txt);
  const hasQuestion = /\?/.test(txt);
  const hasEllipsis = /…|\.{3,}/.test(txt);

  if (isNarrator) {
    // Narrator stays warm & consistent (ONE voice!), with subtle natural storytelling tune on punctuation
    if (hasShockQ)         { pitchHz = 7;  ratePct = 3;  volPct = 2; }
    else if (hasDoubleBang){ pitchHz = 8;  ratePct = 4;  volPct = 3; }
    else if (hasBang)      { pitchHz = detectedEmo === 'scared' ? 7 : detectedEmo === 'angry' ? -5 : 5; ratePct = 3; volPct = 2; }
    else if (hasQuestion)  { pitchHz = 5;  ratePct = -1; }
    else if (hasEllipsis)  { pitchHz = -4; ratePct = -4; volPct = -2; }
  } else {
    // Expressive native prosody for characters from story meaning + tags
    const base = NATIVE_EMO_PROSODY[detectedEmo];
    if (base) {
      ratePct = base[0];
      pitchHz = base[1];
      volPct = base[2];
    }

    // Layer trailing punctuation intensity on top (so "ភ័យណាស់!" > "ភ័យ" and "ជួយផង?!" sounds truly startled!)
    if (hasShockQ) {
      pitchHz += 6; ratePct += 3; volPct += 3; eqAir += 0.6;
    } else if (hasDoubleBang) {
      pitchHz += (detectedEmo === 'angry' ? -4 : 6); ratePct += 5; volPct += 5; eqAir += 0.8;
    } else if (hasBang) {
      pitchHz += (detectedEmo === 'angry' ? -2 : 4); ratePct += 3; volPct += 3; eqAir += 0.4;
    } else if (hasQuestion) {
      if (detectedEmo !== 'curious' && detectedEmo !== 'confused') pitchHz += 5;
      ratePct -= 1;
    }
    if (hasEllipsis) {
      pitchHz -= 3; ratePct -= 4; volPct -= 3; eqAir -= 0.3;
    }

    // Keep native Edge Neural prosody strictly inside human-natural bounds (no robot/chipmunk artifacts!)
    ratePct = Math.max(-18, Math.min(20, ratePct));
    pitchHz = Math.max(-18, Math.min(22, pitchHz));
    volPct = Math.max(-22, Math.min(14, volPct));

    // Subtle EQ polish only (avoid double pitch-shifting in FFmpeg when Edge already applied native pitch!)
    for (const [re, _pm, _tm, dLow, dAir] of EMO_SHAPE) {
      if (re.test(tagText || detectedEmo)) {
        eqLow += dLow * 0.6;
        eqAir += dAir * 0.6;
        break;
      }
    }
  }

  if (tune && typeof tune === 'object') {
    const rOff = Number(tune.rateOffset) || 0;
    const pOff = Number(tune.pitchOffset) || 0;
    ratePct = Math.max(-25, Math.min(25, ratePct + rOff));
    pitchHz = Math.max(-22, Math.min(26, pitchHz + pOff));
  }

  // Turbo 10x zero-FFmpeg default path: fold archetype pitch/tempo directly into native Edge Neural prosody!
  // Eliminates ~300-600ms FFmpeg rubberband spawn per character line & double-MP3 re-encoding quality loss.
  // Set EDGE_USE_FFMPEG=1 to opt back into legacy FFmpeg rubberband + EQ shaping.
  const useFfmpeg = process.env.EDGE_USE_FFMPEG === '1';
  if (!useFfmpeg && !isNarrator) {
    const archPitchHz = Math.round((pitch - 1.0) * 145);
    const archRatePct = Math.round((tempo - 1.0) * 110);
    pitchHz = Math.max(-34, Math.min(34, pitchHz + archPitchHz));
    ratePct = Math.max(-26, Math.min(26, ratePct + archRatePct));
    pitch = 1.0;
    tempo = 1.0;
    eqLow = 0;
    eqAir = 0;
    vol = 1.0;
  }

  return {
    text: clean,
    isEn,
    isNarrator: Boolean(isNarrator),
    emotion: detectedEmo || 'neutral',
    voice: baseProfile.voice,
    rateStr: fmtSigned(ratePct, '%'),
    pitchStr: fmtSigned(pitchHz, 'Hz'),
    volStr: fmtSigned(volPct, '%'),
    shape: {
      pitch: Number(pitch.toFixed(3)),
      tempo: Number(tempo.toFixed(3)),
      eqLow: Number(eqLow.toFixed(1)),
      eqAir: Number(eqAir.toFixed(1)),
      vol: Number(vol.toFixed(2)),
    },
  };
}

// ---------- Persistent Async Python edge-tts Daemon Client ----------
let daemon = null;
let daemonReqSeq = 1;
const daemonPending = new Map();

function rejectAllPending(reason) {
  for (const [id, p] of daemonPending) {
    clearTimeout(p.timer);
    daemonPending.delete(id);
    p.reject(new Error(reason));
  }
}

function ensureEdgeDaemon() {
  if (daemon && !daemon.killed && daemon.exitCode === null) return daemon;

  const child = spawn(process.env.PYTHON_BIN || 'python', ['-u', DAEMON_SCRIPT], {
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
    env: { ...process.env, EDGE_CONCURRENCY: process.env.EDGE_CONCURRENCY || '24' },
  });
  daemon = child;

  const rl = createInterface({ input: child.stdout, crlfDelay: Infinity });
  rl.on('line', line => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { return; }
    const pend = daemonPending.get(msg.id);
    if (!pend) return;
    clearTimeout(pend.timer);
    daemonPending.delete(msg.id);
    if (msg.ok && msg.b64) {
      const buf = Buffer.from(msg.b64, 'base64');
      if (buf.length > 200) return pend.resolve(pend.wantWords ? { buffer: buf, words: msg.words || [] } : buf);
      return pend.reject(new Error(`edge_daemon short audio ${buf.length}B`));
    }
    pend.reject(new Error(msg.err || 'edge_daemon failed'));
  });

  child.on('error', err => {
    if (daemon === child) daemon = null;
    rejectAllPending(`edge_daemon spawn error: ${err.message}`);
  });
  child.on('close', code => {
    if (daemon === child) daemon = null;
    rejectAllPending(`edge_daemon exited (${code})`);
  });
  child.stdin.on('error', () => {});
  return child;
}

export function shutdownEdgeDaemon() {
  if (!daemon) return;
  const child = daemon;
  daemon = null;
  try { child.stdin.end(); } catch {}
  setTimeout(() => { try { if (child.exitCode === null) child.kill(); } catch {} }, 400).unref?.();
}

export function prewarmEdgeDaemon() {
  if (process.env.NODE_ENV === 'test' || process.env.NODE_TEST_CONTEXT) return false;
  try { ensureEdgeDaemon(); return true; } catch { return false; }
}

process.once?.('exit', () => {
  try { daemon?.kill(); } catch {}
});

function synthViaEdgeDaemon({ text, voice, rate = '+0%', pitch = '+0Hz', volume = '+0%', wantWords = false, maxRetries = 3 }) {
  return new Promise((resolve, reject) => {
    let child;
    try { child = ensureEdgeDaemon(); } catch (e) { return reject(e); }
    const id = daemonReqSeq++;
    const reqTimeoutMs = Math.max(35_000, Math.min(95_000, 20_000 + String(text || '').length * 140));
    const timer = setTimeout(() => {
      daemonPending.delete(id);
      reject(new Error('edge_daemon request timeout'));
    }, reqTimeoutMs);
    daemonPending.set(id, { resolve, reject, timer, wantWords });
    try {
      child.stdin.write(JSON.stringify({ id, t: text, v: voice, rate, pitch, volume, wantWords, maxRetries }) + '\n');
    } catch (e) {
      clearTimeout(timer);
      daemonPending.delete(id);
      reject(e);
    }
  });
}

// Fetch real millisecond WordBoundary timings from edge-tts for exact karaoke/subtitle sync
export async function getEdgeWordTimings(payload = {}) {
  const isNarrator = Boolean(payload.isNarrator);
  const spec = stripEmotionTagsAndExtractProsody(payload.text, payload.stylePrompt, payload.voice, payload.customDict || null, isNarrator, {
    rateOffset: payload.rateOffset,
    pitchOffset: payload.pitchOffset,
  });
  if (!spec.text) return { words: [], voice: spec.voice, emotion: spec.emotion };
  const res = await synthViaEdgeDaemon({
    text: spec.text,
    voice: spec.voice,
    rate: spec.rateStr || '+0%',
    pitch: spec.pitchStr || '+0Hz',
    volume: spec.volStr || '+0%',
    wantWords: true,
    maxRetries: 2,
  });
  return { words: res?.words || [], voice: spec.voice, emotion: spec.emotion };
}

// Whole-sentence neural synthesizer:
//   - Always sends the ENTIRE sentence in one continuous Edge Neural TTS call (no word/midpoint breaking!).
//   - Passes native neural rate/pitch/volume prosody so intonation stays 100% natural!
async function synthNeuralWholeSentence(text, voice, prosody = {}, isNarrator = false) {
  const maxRetries = isNarrator ? 4 : 3;
  return await synthViaEdgeDaemon({
    text,
    voice,
    rate: prosody.rateStr || '+0%',
    pitch: prosody.pitchStr || '+0Hz',
    volume: prosody.volStr || '+0%',
    maxRetries,
  });
}

// Bounded FFmpeg concurrency pool (scales cleanly across CPU cores: 4..8 parallel jobs)
const MAX_FFMPEG_JOBS = Math.max(4, Math.min(8, os.cpus()?.length || 4));
let ffmpegActive = 0;
const ffmpegWaiters = [];
async function withFfmpegSlot(fn) {
  if (ffmpegActive >= MAX_FFMPEG_JOBS) await new Promise(r => ffmpegWaiters.push(r));
  ffmpegActive++;
  try { return await fn(); }
  finally {
    ffmpegActive--;
    const next = ffmpegWaiters.shift();
    if (next) next();
  }
}

// Fast-path: skips FFmpeg completely when pitch=1.00, tempo=1.00, no EQ (zero double-encode, 0ms CPU!)
export function shapeAudioWithFfmpeg(mp3Buf, shape = {}) {
  const pitch = Number(shape.pitch) || 1.0;
  const tempo = Number(shape.tempo) || 1.0;
  const eqLow = Number(shape.eqLow) || 0;
  const eqAir = Number(shape.eqAir) || 0;
  const vol = Number(shape.vol) || 1.0;
  const needsPitch = Math.abs(pitch - 1) > 0.008 || Math.abs(tempo - 1) > 0.008;
  const needsEq = Math.abs(eqLow) >= 0.2 || Math.abs(eqAir) >= 0.2;
  const needsVol = Math.abs(vol - 1) > 0.02;
  const loudnorm = Boolean(shape.loudnorm);
  if (!needsPitch && !needsEq && !needsVol && !loudnorm) return Promise.resolve(mp3Buf);

  const filters = [];
  if (needsPitch) {
    filters.push(`rubberband=pitch=${pitch.toFixed(3)}:tempo=${tempo.toFixed(3)}:formant=preserved:transients=smooth:phase=laminar`);
  }
  filters.push('highpass=f=68');
  if (Math.abs(eqLow) >= 0.2) filters.push(`equalizer=f=175:t=q:w=1.1:g=${eqLow.toFixed(1)}`);
  if (Math.abs(eqAir) >= 0.2) filters.push(`equalizer=f=3200:t=q:w=1.4:g=${eqAir.toFixed(1)}`);
  if (needsVol) filters.push(`volume=${vol.toFixed(2)}`);
  if (loudnorm) filters.push('loudnorm=I=-14:TP=-1.5:LRA=11');
  filters.push('alimiter=limit=0.92');

  return withFfmpegSlot(() => new Promise(resolve => {
    const args = [
      '-hide_banner', '-loglevel', 'error',
      '-i', 'pipe:0',
      '-af', filters.join(','),
      '-ar', '24000', '-ac', '1',
      '-c:a', 'libmp3lame', '-q:a', '4',
      '-f', 'mp3', 'pipe:1',
    ];
    let child;
    try {
      child = spawn(process.env.FFMPEG_BIN || 'ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    } catch {
      return resolve(mp3Buf);
    }
    const out = [];
    let settled = false;
    const finish = buf => { if (!settled) { settled = true; clearTimeout(timer); resolve(buf); } };
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch {} finish(mp3Buf); }, 10_000);
    child.stdout.on('data', d => out.push(d));
    child.on('error', () => finish(mp3Buf));
    child.on('close', code => {
      const shaped = Buffer.concat(out);
      finish(code === 0 && shaped.length > 200 ? shaped : mp3Buf);
    });
    child.stdin.on('error', () => {});
    child.stdin.end(mp3Buf);
  }));
}

const kmWordSeg = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('km', { granularity: 'word' })
  : null;

function splitLongKhmerAtWordBoundary(part, maxLen) {
  const tokens = kmWordSeg ? [...kmWordSeg.segment(part)].map(x => x.segment) : part.split(/(\s+)/);
  const out = [];
  let cur = '';
  for (const tok of tokens) {
    if (!tok) continue;
    if (cur && cur.length + tok.length > maxLen) {
      out.push(cur.trim());
      cur = tok;
    } else {
      cur += tok;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.length ? out : [part];
}

function splitChunksForInstantTts(text, maxLen = 175) {
  const s = String(text || '').trim();
  if (s.length <= maxLen) return [s];
  const rawParts = s.split(/(?<=[។!?….,;])\s*|\n+/).map(x => x.trim()).filter(Boolean);
  const out = [];
  let cur = '';
  for (const part of rawParts) {
    if (part.length > maxLen) {
      if (cur) { out.push(cur); cur = ''; }
      out.push(...splitLongKhmerAtWordBoundary(part, maxLen));
    } else if (cur && cur.length + part.length + 1 > maxLen) {
      out.push(cur);
      cur = part;
    } else {
      cur = cur ? `${cur} ${part}` : part;
    }
  }
  if (cur) out.push(cur);
  return out;
}

async function synthInstantKhmerTts(text, lang = 'km') {
  const chunks = splitChunksForInstantTts(text, 175);
  const bufs = [];
  for (const part of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodeURIComponent(part)}`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) throw new Error(`Instant TTS HTTP ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length < 100) throw new Error('Instant TTS returned empty audio');
    bufs.push(b);
  }
  return Buffer.concat(bufs);
}

export async function speakBuiltinUnlimitedTts(payload = {}) {
  const isNarrator = Boolean(payload.isNarrator);
  const spec = stripEmotionTagsAndExtractProsody(payload.text, payload.stylePrompt, payload.voice, payload.customDict || null, isNarrator, {
    rateOffset: payload.rateOffset,
    pitchOffset: payload.pitchOffset,
  });
  if (!spec.text) {
    const e = new Error('អត្ថបទទទេ (Empty text)');
    e.statusCode = 400;
    throw e;
  }

  // Layer 1: Persistent 12x parallel Microsoft Neural Khmer daemon — whole sentence in one call (no word breaking!)
  try {
    const rawBuf = await synthNeuralWholeSentence(spec.text, spec.voice, spec, isNarrator);
    const buffer = await shapeAudioWithFfmpeg(rawBuf, spec.shape);
    return {
      buffer,
      contentType: 'audio/mpeg',
      ext: 'mp3',
      cacheable: true,
      engineUsed: `builtin-neural:${spec.voice}:${spec.emotion}`,
    };
  } catch (e) {
    console.warn(`[builtin-tts] Persistent daemon failed (${isNarrator ? 'NARRATOR' : 'cast'}): ${e?.message?.slice(0, 140)} — temporary instant fallback (not cached)`);
  }

  // Layer 2: Emergency transient fallback ONLY — marked `cacheable: false` so it NEVER poisons disk cache!
  const buffer = await synthInstantKhmerTts(spec.text, spec.isEn ? 'en' : 'km');
  return {
    buffer,
    contentType: 'audio/mpeg',
    ext: 'mp3',
    cacheable: false,
    engineUsed: `builtin-instant:${spec.isEn ? 'en' : 'km'}`,
  };
}
