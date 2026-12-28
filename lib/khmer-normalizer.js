// Unified Khmer + English Text Normalizer for VoxCPM2-Khmer (JS port of khmer_normalizer.py).
// Rules order:
//   1. Unicode cleanup (remove ZWSP/ZWNJ/ZWJ/FEFF, preserve ៍ ័ ៏ ៌, convert ០-៩ -> 0-9)
//   2. Phone numbers (9/10-digit Khmer 'ខ្ទង់រយ' style +855 support; skips currency)
//   3. Currency (៛, $), %, time, decimals ('ក្បៀស')
//   4. Plain numbers (រយ/ពាន់/ម៉ឺន/សែន/លាន)
//   5. English lexicon + acronyms (A-Z Khmer pronunciation)
//   6. Repetition mark ៗ (with repeat exceptions like នីមួយ, ដដែល, ស្រស់)
//   7. Cleanup whitespace & punctuation (preserves ។ ៕ ? ! , ៖ … « »)
// Also supports prefix/inline/trailing `[tune]` tags while stripping empty `[]` and preventing bare `។` chunks.
import { TUNE_ALIAS_MAP, resolveTune } from './voxcpm-tunes.js';

const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\u2060\uFEFF\u00AD\u200E\u200F]/g;
const KM_DIGIT_MAP = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
const ONES = ['សូន', 'មួយ', 'ពីរ', 'បី', 'បួន', 'ប្រាំ', 'ប្រាំមួយ', 'ប្រាំពីរ', 'ប្រាំបី', 'ប្រាំបួន'];
const TENS = ['', 'ដប់', 'ម្ភៃ', 'សាមសិប', 'សែសិប', 'ហាសិប', 'ហុកសិប', 'ចិតសិប', 'ប៉ែតសិប', 'កៅសិប'];

// Broken Khmer compound vowels & accidental duplicates synced from local-khmer-voice-clone
const KHMER_COMPOUND_FIXES = [
  ['\u17C1\u17B6', '\u17C4'], // េ + ា -> ោ
  ['\u17C1\u17B8', '\u17BE'], // េ + ី -> ើ
  ['\u17B6\u17C1', '\u17C4'], // reversed ា + េ -> ោ
  ['\u17B8\u17C1', '\u17BE'], // reversed ី + េ -> ើ
  ['\u17C1\u17C1', '\u17C2'], // double េ -> ែ
  ['\u17D2\u17D2', '\u17D2'], // double coeng
  ['\u17C9\u17C9', '\u17C9'],
  ['\u17CA\u17CA', '\u17CA'],
  ['\u17CB\u17CB', '\u17CB'],
  ['\u17CC\u17CC', '\u17CC'],
  ['\u17CD\u17CD', '\u17CD'],
];

// Full Khmer phonetic lexicon synced from local-khmer-voice-clone/studio/khmer_text.py
const ENGLISH_LEXICON = {
  // Acronyms & formats
  AI: 'អេអាយ', TTS: 'ធីធីអេស', STT: 'អេសធីធី', SRT: 'អេសអរធី', VTT: 'វីធីធី',
  PDF: 'ភីឌីអេហ្វ', PNG: 'ភីអិនជី', JPG: 'ជេភីជី', JPEG: 'ជេផេក', SVG: 'អេសវីជី',
  MP4: 'អឹមភីហ្វ័រ', MP3: 'អឹមភីស្រ៊ី', WAV: 'វេវ', GPU: 'ជីភីយូ', CPU: 'ស៊ីភីយូ',
  RAM: 'រ៉ែម', VRAM: 'វីរ៉ែម', API: 'អេភីអាយ', URL: 'យូអរអិល', FPS: 'អេហ្វភីអេស',
  HD: 'អេចឌី', FHD: 'ហ្វូលអេចឌី', '4K': 'ហ្វ័រខេ', '2K': 'ធូខេ', HQ: 'អេចឃ្យូ',
  UI: 'យូអាយ', UX: 'យូអ៊ិច', DM: 'ឌីអឹម', CTA: 'ស៊ីធីអេ', FAQ: 'អេហ្វអេឃ្យូ',
  ID: 'អាយឌី', OTP: 'អូធីភី', PIN: 'ភីន', QR: 'ឃ្យូអរ', KHQR: 'ខេអេចឃ្យូអរ',
  ABA: 'អេប៊ីអេ', USD: 'ដុល្លារ', KHR: 'រៀល', SMS: 'អេសអឹមអេស', USB: 'យូអេសប៊ី',
  VIP: 'វីអាយភី', SEO: 'អេសអ៊ីអូ', BGM: 'ប៊ីជីអឹម', SFX: 'អេសអេហ្វអ៊ិច', EQ: 'អ៊ីឃ្យូ',
  OK: 'អូខេ', LoRA: 'ឡូរ៉ា', CFG: 'ស៊ីអេហ្វជី',
  // Brands & platforms
  ChatGPT: 'ឆាតជីភីធី', Facebook: 'ហ្វេសប៊ុក', YouTube: 'យូធូប', TikTok: 'ធីកតុក',
  Telegram: 'តេឡេក្រាម', Instagram: 'អ៊ីនស្តាក្រាម', Google: 'ហ្គូហ្គល',
  Messenger: 'មេសិនជឺ', Windows: 'វីនដូ', iPhone: 'អាយហ្វូន', Android: 'អ៊ែនដ្រយ',
  'Wi-Fi': 'វ៉ាយហ្វាយ', Khmer: 'ខ្មែរ', Cambodia: 'កម្ពុជា',
  // Common creator / story / app English loanwords
  Animator: 'អានីមេទ័រ', Studio: 'ស្ទូឌីយោ', Pro: 'ប្រូ', Plus: 'ផ្លាស', App: 'អែប',
  Video: 'វីដេអូ', Audio: 'អូឌីយ៉ូ', Voiceover: 'វ៉យស៍អូវើ', Voice: 'វ៉យស៍',
  Email: 'អ៊ីមែល', Online: 'អនឡាញ', Offline: 'អហ្វឡាញ', Cloud: 'ក្លោដ',
  Generate: 'ជេនណឺរេត', Export: 'អ៊ិចស្ពត', Import: 'អ៊ីមផត',
  Download: 'ដោនឡូត', Upload: 'អាប់ឡូត', Update: 'អាប់ដេត', Inbox: 'អ៊ីនបក',
  Live: 'ឡាយ', Like: 'ឡាយ', Share: 'ស៊ែរ', Follow: 'ហ្វូឡូ', Comment: 'ខមិន',
  Subscribe: 'សាប់ស្ក្រាយ', Page: 'ផេក', Link: 'លីង', Free: 'ហ្វ្រី', Sale: 'សែល',
  Promo: 'ប្រូម៉ូ', Discount: 'បញ្ចុះតម្លៃ', Order: 'អ័រឌើ', Account: 'អាខោន',
  Login: 'ឡុកអ៊ីន', Password: 'ផាស់វើដ', Profile: 'ប្រូហ្វាល់', Click: 'ឃ្លីក',
  Button: 'ប៊ូតុង', Tool: 'ធូល', File: 'ហ្វាល់', Folder: 'ហ្វូលឌើ', Save: 'សេវ',
  Copy: 'កូពី', Paste: 'ផេស', Delete: 'ឌីលីត', Edit: 'អេឌីត', Start: 'ស្តាត',
  Stop: 'ស្តុប', Play: 'ផ្លេ', Open: 'អូផឹន', Close: 'ឃ្លូស', Test: 'តេស្ត',
  Train: 'ត្រេន', Clone: 'ក្លូន', Model: 'ម៉ូដែល', Settings: 'សេតធីង',
  Script: 'ស្គ្រីប', Style: 'ស្តាយ', Text: 'តិច', Auto: 'អូតូ', Fast: 'ហ្វាស',
  Clear: 'ឃ្លៀ', New: 'ញូវ', Best: 'បេស', Easy: 'អ៊ីស៊ី', System: 'ស៊ីស្ទឹម',
  Smart: 'ស្មាត', Content: 'ខន់ថិន', Creator: 'គ្រីអេទ័រ', Channel: 'ឆានែល',
  Chat: 'ឆាត', Group: 'គ្រុប', Admin: 'អែដមីន', Support: 'សាប់ផត', Service: 'សឺវីស',
  Shop: 'សប', Store: 'ស្ត័រ', Price: 'ប្រាយ', Cash: 'ខែស', Bank: 'ប៊ែង',
  Transfer: 'ត្រានស្វ័រ', Version: 'វើសិន', Quality: 'ឃ្វាលីធី', Music: 'ម្យូហ្សិក',
  Sound: 'សោន', Effect: 'អ៊ីហ្វិច', Cartoon: 'កាទូន', Scene: 'ស៊ីន', Story: 'ស្តូរី',
  Image: 'អ៊ីមេច', Photo: 'ហ្វូតូ', Subtitle: 'សាប់ថៃថល', Caption: 'ខែបសិន',
  // Common tech/explainer loanwords appearing in stories
  Smartphone: 'ស្មាតហ្វូន', Internet: 'អ៊ីនធឺណិត', Website: 'វេបសាយ', Router: 'រ៉ោតទ័រ',
  Battery: 'ថ្ម', Bluetooth: 'ប្លូធូស', Sensor: 'សេនស័រ', Solar: 'សូឡា',
  Plastic: 'ប្លាស្ទិក', Energy: 'ថាមពល', Robot: 'រ៉ូបូត', Camera: 'កាមេរ៉ា',
  Screen: 'ស្ក្រីន', Speaker: 'ស្ពីគ័រ', Backup: 'ប៊ែកអាប់', Server: 'សឺវើ',
};

const LETTER_MAP = {
  A: 'អេ', B: 'ប៊ី', C: 'ស៊ី', D: 'ឌី', E: 'អ៊ី', F: 'អេហ្វ', G: 'ជី', H: 'អេច', I: 'អាយ',
  J: 'ជេ', K: 'ខេ', L: 'អិល', M: 'អឹម', N: 'អិន', O: 'អូ', P: 'ភី', Q: 'ឃ្យូ', R: 'អរ',
  S: 'អេស', T: 'ធី', U: 'យូ', V: 'វី', W: 'ដាប់ប៊លយូ', X: 'អ៊ិច', Y: 'វ៉ាយ', Z: 'ហ្សេដ',
};

const REPEAT_EXCEPTIONS = [
  'បន្តបន្ទាប់', 'ស្និទ្ធស្នាល', 'សាមញ្ញ', 'សប្បាយ', 'ត្រជាក់', 'ច្បាស់', 'ស្អាត',
  'ផ្សេង', 'ផ្ទាល់', 'ភ្លាម', 'ខ្ពស់', 'ខ្លាំង', 'ច្រើន', 'បន្តិច', 'អញ្ចឹង',
  'អ៊ីចឹង', 'ដដែល', 'ស្រួល', 'ឆ្លាត', 'ពិសេស', 'សំខាន់', 'ស្រស់', 'ល្អ', 'លឿន', 'យឺត',
  'ពិត', 'ថ្មី', 'តូច', 'ធំ', 'ងាយ', 'រាល់', 'ទាប', 'ជិត', 'ឆ្ងាយ', 'ស្រាល',
  'ធ្ងន់', 'ត្រង់', 'ក្តៅ', 'ក្ដៅ', 'មួយ', 'ពីរ', 'បី', 'ម្នាក់', 'រឿង', 'កន្លែង',
  'ថ្ងៃ', 'យប់', 'ឆ្នាំ', 'ខែ', 'ណា', 'អី', 'អ្វី', 'នេះ', 'នោះ', 'ដាច់', 'គាំង',
  'សុទ្ធ', 'ដូច', 'ម្តង', 'ម្ដង', 'រួម', 'ខ្លះ', 'គួរ', 'ពេញ', 'ទទេ', 'រៀង',
  'ស្ងាត់', 'លាក់', 'ឆាប់', 'បែប', 'ក្រុម', 'ថ្នាក់', 'ផ្នែក', 'វគ្គ', 'ម៉ោង',
  'នាទី', 'វិនាទី', 'ដង', 'ជុំ', 'ពាក្យ', 'ឃ្លា', 'ជួរ', 'ឈុត', 'ចំណុច', 'ប្រភេទ',
  'ក្មេង', 'ចាស់', 'ស្តើង', 'ក្រាស់', 'ខ្លី', 'វែង', 'មុន', 'ក្រោយ', 'ឆ្ងាញ់', 'ប្រៃ',
  'នីមួយ', 'ញញឹម', 'អាក្រក់', 'ពិបាក', 'ផ្អែម', 'ហឹរ', 'ស្អំ', 'មែន', 'គ្រប់',
].sort((a, b) => b.length - a.length);

const TUNE_BRACKET_RE = /\[([^\[\]\n]{0,40})\]/g;
// Excludes Khmer punctuation U+17D4–U+17DC so bare `។`, `៕`, `៖`, `ៗ` are never treated as speakable text
const HAS_SPEAKABLE_RE = /[\u1780-\u17D3\u17E0-\u17E9A-Za-z0-9]/;

export function intToKhmerWords(n) {
  let num = Math.floor(Math.abs(Number(n) || 0));
  if (num === 0) return 'សូន';
  const parts = [];
  const units = [
    [1_000_000, 'លាន'],
    [100_000, 'សែន'],
    [10_000, 'ម៉ឺន'],
    [1_000, 'ពាន់'],
    [100, 'រយ'],
  ];
  for (const [val, lbl] of units) {
    if (num >= val) {
      const q = Math.floor(num / val);
      parts.push((val === 1_000_000 ? intToKhmerWords(q) : ONES[q]) + lbl);
      num %= val;
    }
  }
  if (num >= 10) {
    const t = Math.floor(num / 10);
    const r = num % 10;
    parts.push(TENS[t] + (r ? ONES[r] : ''));
  } else if (num > 0) {
    parts.push(ONES[num]);
  }
  return parts.join('');
}

function phoneGroupToKhmer(g) {
  if (!g) return '';
  if (/^0+$/.test(g)) return Array(g.length).fill('សូន').join('');
  let zeros = '';
  let i = 0;
  while (i < g.length && g[i] === '0') { zeros += 'សូន'; i++; }
  const rest = g.slice(i);
  if (!rest) return zeros;
  return zeros + intToKhmerWords(parseInt(rest, 10));
}

function formatPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('855') && (digits.length === 11 || digits.length === 12)) {
    digits = '0' + digits.slice(3);
  }
  if (digits.length === 9 && digits.startsWith('0')) {
    const groups = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)];
    return groups.map(phoneGroupToKhmer).join(' ');
  }
  if (digits.length === 10 && digits.startsWith('0')) {
    const groups = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 8), digits.slice(8, 10)];
    return groups.map(phoneGroupToKhmer).join(' ');
  }
  return raw;
}

function expandNumbers(text) {
  let t = text;
  // International +855 phone numbers
  t = t.replace(/\+855[\s\-.]?0?\d{2}[\s\-.]?\d{3}[\s\-.]?\d{2,4}(?![\d%$៛])/g, m => formatPhone(m));
  // Local Cambodian 9/10-digit phones (must NOT have ៛ or $ attached)
  t = t.replace(/(?<![\d.,$+\-៛])0[1-9]\d?(?:[\s\-.]?\d){6,8}(?![\d%$៛])/g, m => {
    const d = m.replace(/\D/g, '');
    return (d.length === 9 || d.length === 10) ? formatPhone(m) : m;
  });

  // Currency: ៛ before or after number, $ before or after number
  t = t.replace(/៛\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)/g, (_, n) => `${readDecimalOrInt(n.replace(/,/g, ''))}រៀល`);
  t = t.replace(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*៛/g, (_, n) => `${readDecimalOrInt(n.replace(/,/g, ''))}រៀល`);
  t = t.replace(/\$\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)/g, (_, n) => `${readDecimalOrInt(n.replace(/,/g, ''))}ដុល្លារ`);
  t = t.replace(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*\$/g, (_, n) => `${readDecimalOrInt(n.replace(/,/g, ''))}ដុល្លារ`);

  // Percent
  t = t.replace(/(\d+(?:\.\d+)?)\s*%/g, (_, n) => `${readDecimalOrInt(n)}ភាគរយ`);

  // Protect alphanumeric tech/format tokens BEFORE plain-number expansion eats their digits (MP4/MP3/4K/2K)
  t = t.replace(/(?<![A-Za-z0-9])MP4(?![A-Za-z0-9])/gi, ' អឹមភីហ្វ័រ ');
  t = t.replace(/(?<![A-Za-z0-9])MP3(?![A-Za-z0-9])/gi, ' អឹមភីស្រ៊ី ');
  t = t.replace(/(?<![A-Za-z0-9])4K(?![A-Za-z0-9])/gi, ' ហ្វ័រខេ ');
  t = t.replace(/(?<![A-Za-z0-9])2K(?![A-Za-z0-9])/gi, ' ធូខេ ');

  // Ratio / time tokens commonly used in scripts
  t = t.replace(/\b9:16\b/g, 'ប្រាំបួន ដប់ប្រាំមួយ');
  t = t.replace(/\b16:9\b/g, 'ដប់ប្រាំមួយ ប្រាំបួន');
  t = t.replace(/\b1:1\b/g, 'មួយ មួយ');
  t = t.replace(/\.srt\b/gi, ' អេសអរធី');

  // Comma-grouped integers, decimals, and plain numbers (no \b so Khmer digits attached to Khmer words work!)
  t = t.replace(/(?<!\d)(\d{1,3}(?:,\d{3})+)(?!\d)/g, m => intToKhmerWords(parseInt(m.replace(/,/g, ''), 10)));
  t = t.replace(/(?<!\d)(\d+\.\d+)(?!\d)/g, m => readDecimalOrInt(m));
  t = t.replace(/(?<!\d)(\d+)(?!\d)/g, m => intToKhmerWords(parseInt(m, 10)));
  return t;
}

function readDecimalOrInt(numStr) {
  const s = String(numStr || '').replace(/,/g, '');
  if (!s.includes('.')) return intToKhmerWords(parseInt(s, 10));
  const [a, b] = s.split('.');
  const frac = b.split('').map(d => ONES[parseInt(d, 10)] ?? d).join('');
  return `${intToKhmerWords(parseInt(a || '0', 10))}ក្បៀស${frac}`;
}

function expandEnglish(text, customDict = null) {
  let t = text;
  if (customDict && typeof customDict === 'object') {
    const keys = Object.keys(customDict).filter(Boolean).sort((a, b) => b.length - a.length);
    for (const k of keys) {
      const v = String(customDict[k] || '').trim();
      if (!v) continue;
      t = t.split(k).join(v);
    }
  }
  const lexKeys = Object.keys(ENGLISH_LEXICON).sort((a, b) => b.length - a.length);
  for (const k of lexKeys) {
    const re = new RegExp(`(?<![A-Za-z])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`, 'gi');
    t = t.replace(re, ` ${ENGLISH_LEXICON[k]} `);
  }
  // Acronyms (2–6 uppercase letters like AI, API, USB, GPU)
  t = t.replace(/\b([A-Z]{2,6})\b/g, (_, ac) => ac.split('').map(ch => LETTER_MAP[ch] || ch).join(''));
  return t;
}

function expandRepetition(text) {
  let t = text;
  for (const word of REPEAT_EXCEPTIONS) {
    const re = new RegExp(`${word}\\s*ៗ`, 'g');
    t = t.replace(re, `${word} ${word}`);
  }
  // Fallback for unknown short Khmer word + ៗ (avoid duplicating full unspaced clauses)
  t = t.replace(/([\u1780-\u17A2](?:\u17D2[\u1780-\u17A2])?[\u17B6-\u17D1\u17D3]{0,3}[\u1780-\u17A2]?)\s*ៗ/g, '$1 $1');
  return t;
}

export function normalizeKhmer(rawText, customDict = null) {
  let t = String(rawText || '').normalize('NFC');
  // 1. Unicode cleanup: strip zero-width/control chars, repair mistyped Khmer vowels/coeng/shifters,
  //    convert Khmer digits ០-៩ -> 0-9, strictly preserve ៍ ័ ៏ ៌
  t = t.replace(ZERO_WIDTH_RE, '');
  for (const [bad, good] of KHMER_COMPOUND_FIXES) {
    if (t.includes(bad)) t = t.split(bad).join(good);
  }
  t = t.replace(/([\u17B6-\u17C5])(\u17D2[\u1780-\u17A2])/g, '$2$1');
  t = t.replace(/([\u17B6-\u17C5])([\u17C9\u17CA])/g, '$2$1');
  t = t.replace(/([\u17B6-\u17C5])\1+/g, '$1');
  t = t.replace(/ឲ្យ/g, 'ឱ្យ');
  t = t.replace(/\u17B3/g, 'ឪ');
  t = t.replace(/[«»“”]/g, ' ');
  t = t.replace(/។ល។/g, ' ជាដើម ');
  t = t.replace(/៖/g, ', ');
  t = t.replace(/…|\.{3,}/g, ', ');
  t = t.replace(/[០-៩]/g, d => KM_DIGIT_MAP[d] ?? d);
  // Remove stray empty brackets
  t = t.replace(/\[\s*\]/g, ' ');
  // 2–4. Phone numbers, currency, %, decimals, plain numbers
  t = expandNumbers(t);
  // 5. English lexicon + custom dictionary + acronyms
  t = expandEnglish(t, customDict);
  // 5b. Add crisp boundary spacing between Khmer and remaining Latin/digits
  t = t.replace(/([\u1780-\u17FF])([A-Za-z0-9])/g, '$1 $2');
  t = t.replace(/([A-Za-z0-9])([\u1780-\u17FF])/g, '$1 $2');
  // 6. Khmer repetition ៗ
  t = expandRepetition(t);
  // 7. Tidy punctuation/spacing (collapse !!! to !, keep ?!)
  t = t.replace(/!{2,}/g, '!').replace(/\?{2,}/g, '?');
  t = t.replace(/[ \t]+/g, ' ').replace(/\s+([។!?.,])/g, '$1').trim();
  return t;
}

export function stripTuneTags(text) {
  let count = 0;
  const cleaned = String(text || '').replace(TUNE_BRACKET_RE, (full, innerRaw) => {
    const inner = String(innerRaw || '').trim();
    if (!inner) return ' ';
    if (TUNE_ALIAS_MAP[inner.toLowerCase()]) {
      count++;
      return ' ';
    }
    return full;
  });
  return { text: cleaned.replace(/[ \t]{2,}/g, ' ').trim(), count };
}

function applyEnsurePunct(text, punct) {
  const t = String(text || '').trim();
  if (!t || !punct) return t;
  if (t.endsWith(punct) || (punct === '?' && t.endsWith('?')) || (punct === '!' && t.endsWith('!'))) return t;
  if (t.endsWith('។') || t.endsWith('៕')) return t.slice(0, -1) + punct;
  if (t.endsWith('?') || t.endsWith('!')) return t;
  return t + punct;
}

export function splitSentencesForClarity(text, maxChars = 70) {
  const raw = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!raw) return [];
  const parts = raw.split(/(?<=[។៕!?])\s*|\n+/);
  const chunks = [];
  let buf = '';
  for (const p0 of parts) {
    const p = p0.trim();
    if (!p) continue;
    if (!buf) buf = p;
    else if (buf.length + 1 + p.length <= maxChars) buf = `${buf} ${p}`;
    else { chunks.push(buf); buf = p; }
  }
  if (buf) chunks.push(buf);
  return chunks.length ? chunks : [raw];
}

export function parseTunedScriptLines(text, { defaultTune = 'normal', autoSplit = true, maxChars = 70, customDict = null } = {}) {
  const baseTune = resolveTune(defaultTune);
  const rawAll = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!rawAll) return [];

  const rawLines = rawAll.split('\n').map(l => l.trim()).filter(Boolean);
  const blocks = []; // [tuneObj, displayText, isExplicit]
  let curTune = baseTune;

  for (const ln of rawLines) {
    const lnClean = ln.replace(/\[\s*\]/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
    if (!lnClean) continue;

    const matches = [];
    TUNE_BRACKET_RE.lastIndex = 0;
    let m;
    while ((m = TUNE_BRACKET_RE.exec(lnClean)) !== null) {
      const tid = TUNE_ALIAS_MAP[m[1].trim().toLowerCase()];
      if (tid) matches.push({ start: m.index, end: m.index + m[0].length, tid });
    }

    if (!matches.length) {
      if (HAS_SPEAKABLE_RE.test(lnClean)) blocks.push([baseTune, lnClean, false]);
      else if (blocks.length) blocks[blocks.length - 1][1] = blocks[blocks.length - 1][1].trimEnd() + lnClean;
      continue;
    }

    const lineParts = [];
    let pos = 0;
    let lineTune = baseTune;
    let lineExplicit = false;
    let seenTagOnLine = false;

    for (const hit of matches) {
      const before = lnClean.slice(pos, hit.start).trim();
      if (before) {
        if (HAS_SPEAKABLE_RE.test(before)) {
          lineParts.push([seenTagOnLine ? lineTune : curTune, before, lineExplicit]);
        } else if (lineParts.length) {
          lineParts[lineParts.length - 1][1] = lineParts[lineParts.length - 1][1].trimEnd() + before;
        } else if (blocks.length) {
          blocks[blocks.length - 1][1] = blocks[blocks.length - 1][1].trimEnd() + before;
        }
      }
      const nextTune = resolveTune(hit.tid, baseTune.id);
      seenTagOnLine = true;
      lineTune = nextTune;
      curTune = nextTune;
      lineExplicit = true;
      pos = hit.end;
    }

    const tail = lnClean.slice(pos).trim();
    if (tail && HAS_SPEAKABLE_RE.test(tail)) {
      lineParts.push([lineTune, tail, true]);
    } else if (lineParts.length) {
      // Trailing tag (e.g. "ហូបបាយ[urgent]" or "ហូបបាយ [urgent] ។") applies to preceding phrase!
      lineParts[lineParts.length - 1][0] = lineTune;
      lineParts[lineParts.length - 1][2] = true;
      if (tail) lineParts[lineParts.length - 1][1] = lineParts[lineParts.length - 1][1].trimEnd() + tail;
    } else if (tail && blocks.length) {
      blocks[blocks.length - 1][1] = blocks[blocks.length - 1][1].trimEnd() + tail;
    }

    blocks.push(...lineParts);
  }

  const out = [];
  for (const [tuneObj, dispTxt, isExplicit] of blocks) {
    if (!HAS_SPEAKABLE_RE.test(dispTxt)) continue;
    const normTxt = normalizeKhmer(dispTxt, customDict);
    if (!normTxt || !HAS_SPEAKABLE_RE.test(normTxt)) continue;
    const subChunks = autoSplit ? splitSentencesForClarity(normTxt, maxChars) : [normTxt];
    for (const sc0 of subChunks) {
      const sc = sc0.trim();
      if (!HAS_SPEAKABLE_RE.test(sc)) {
        if (out.length && sc) out[out.length - 1].spoken += sc;
        continue;
      }
      out.push({
        display: subChunks.length === 1 ? dispTxt : sc,
        spoken: applyEnsurePunct(sc, tuneObj.ensure_punct || ''),
        tuneId: tuneObj.id,
        tune: tuneObj,
        hasExplicitTag: isExplicit,
      });
    }
  }

  // Merge tiny 1-word leading greetings (like "សួស្តី!") into next chunk with same tune
  const merged = [];
  for (let i = 0; i < out.length; i++) {
    const cur = out[i];
    if (
      i + 1 < out.length &&
      cur.tuneId === out[i + 1].tuneId &&
      cur.spoken.length <= 12 &&
      cur.spoken.length + 1 + out[i + 1].spoken.length <= maxChars + 25
    ) {
      const nxt = out[i + 1];
      nxt.spoken = `${cur.spoken} ${nxt.spoken}`;
      nxt.display = `${cur.display} ${nxt.display}`;
      nxt.hasExplicitTag = cur.hasExplicitTag || nxt.hasExplicitTag;
      merged.push(nxt);
      i++;
      continue;
    }
    merged.push(cur);
  }
  // Merge tiny trailing closer (like "សូមអរគុណ។") into previous chunk to avoid standalone-short hallucinations
  if (
    merged.length >= 2 &&
    merged[merged.length - 1].tuneId === merged[merged.length - 2].tuneId &&
    merged[merged.length - 1].spoken.length <= 12 &&
    merged[merged.length - 2].spoken.length <= 135
  ) {
    const last = merged.pop();
    const prev = merged[merged.length - 1];
    prev.spoken = `${prev.spoken} ${last.spoken}`;
    prev.display = `${prev.display} ${last.display}`;
    prev.hasExplicitTag = prev.hasExplicitTag || last.hasExplicitTag;
  }
  return merged;
}
