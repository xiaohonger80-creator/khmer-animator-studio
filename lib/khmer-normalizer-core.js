// Shared Canonical Khmer Normalization Core (Fix B2 / Roadmap #21).
// Single source of truth consumed by BOTH:
//   - lib/khmer-normalizer.js (engine: 'voxcpm' -> phonetic zero 'សូន', full Latin lexicon)
//   - lib/khmer-tts-normalizer.js (engine: 'edge' -> formal zero 'សូន្យ', preserves 5G/4K/1080p)
// Prevents rule drift across Unicode fixes, abbreviations, custom dicts, and ៗ (Lek Too) reduplication.

const segKm = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('km', { granularity: 'word' })
  : null;

export const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\u2060\uFEFF\u00AD\u200E\u200F]/g;
export const KM_DIGIT_MAP = {
  '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4',
  '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9',
};
export const toAsciiDigits = s => String(s ?? '').replace(/[០-៩]/g, ch => KM_DIGIT_MAP[ch] ?? ch);

export const TENS = ['', 'ដប់', 'ម្ភៃ', 'សាមសិប', 'សែសិប', 'ហាសិប', 'ហុកសិប', 'ចិតសិប', 'ប៉ែតសិប', 'កៅសិប'];
export const ONES_VOXCPM = ['សូន', 'មួយ', 'ពីរ', 'បី', 'បួន', 'ប្រាំ', 'ប្រាំមួយ', 'ប្រាំពីរ', 'ប្រាំបី', 'ប្រាំបួន'];
export const ONES_EDGE = ['សូន្យ', 'មួយ', 'ពីរ', 'បី', 'បួន', 'ប្រាំ', 'ប្រាំមួយ', 'ប្រាំពីរ', 'ប្រាំបី', 'ប្រាំបួន'];
export const getOnes = (engine = 'edge') => (engine === 'voxcpm' ? ONES_VOXCPM : ONES_EDGE);

// Broken Khmer compound vowels & accidental duplicate coeng/shifters
export const KHMER_COMPOUND_FIXES = [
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

// Indisputable Khmer abbreviations -> full spoken Khmer words
export const KHMER_ABBRS = [
  [/។ល។/g, ' និង ផ្សេង ផ្សេង ទៀត '],
  [/ស\.រ\.អ\.?/g, ' សហរដ្ឋអាមេរិក '],
  [/អ\.ស\.ប\.?/g, ' អង្គការសហប្រជាជាតិ '],
  [/គ\.ក្រ\.?/g, ' គីឡូក្រាម '],
  [/គ\.ម\.?/g, ' គីឡូម៉ែត្រ '],
  [/ម\.ម\.?/g, ' មីលីម៉ែត្រ '],
  [/ស\.ម\.?/g, ' សង់ទីម៉ែត្រ '],
  [/គ\.ស\.?/g, ' គ្រិស្តសករាជ '],
  [/ព\.ស\.?/g, ' ពុទ្ធសករាជ '],
  [/ឯ\.ឧ\.?/g, ' ឯកឧត្តម '],
  [/ល\.ជ\.?/g, ' លោកជំទាវ '],
  [/ល\.រ\.?/g, ' លេខរៀង '],
  [/ទូ\.ស\.?/g, ' ទូរស័ព្ទ '],
];

// Canonical union of Khmer repetition exceptions & compound words (ៗ = Lek Too), longest-first
export const LEK_TOO_WORDS = [...new Set([
  'បន្តិចបន្តួច', 'ជាបន្តបន្ទាប់', 'បន្តបន្ទាប់', 'បន្តិចម្តង', 'បន្តិចម្ដង',
  'កាលពីដើម', 'ជាក់ស្តែង', 'ត្រឹមត្រូវ', 'ចុងក្រោយ', 'មួយចំនួន', 'ស៊ីជម្រៅ',
  'ជាធម្មតា', 'ឧទាហរណ៍', 'ទាំងអស់', 'ទាំងឡាយ', 'ស្និទ្ធស្នាល',
  'អញ្ចឹង', 'អ៊ីចឹង', 'ជារឿយ', 'ធម្មតា', 'សំខាន់', 'ពិសេស', 'ចម្លែក', 'ពិបាក',
  'ឆ្ងាយ', 'សប្បាយ', 'រីករាយ', 'កំប្លែង', 'សាមញ្ញ', 'ជានិច្ច', 'បែបបទ', 'ប្រភេទ',
  'ជំហាន', 'កន្លែង', 'ចំណុច', 'សន្លឹក', 'គ្រាប់', 'នីមួយ', 'ជុំវិញ', 'ផ្ទាល់',
  'ផ្សេង', 'ផ្អើល', 'ផ្អែម', 'ឆ្ងាញ់', 'ស្រាល', 'ស្រួល', 'ច្បាស់', 'ស្ងាត់', 'ស្ងប់',
  'ខ្សឹប', 'ងងុយ', 'ដំបូង', 'ក្រោយ', 'ដដែល', 'ប្លែក', 'ទទឹង', 'តម្រូវ', 'តំបន់',
  'ប្រុស', 'ក្មេង', 'ចាស់', 'ច្រើន', 'ខ្ពស់', 'ធ្ងន់', 'ភ្លាម', 'ញាប់', 'លឿន',
  'យឺត', 'ស្អាត', 'ស្រស់', 'ស្រប', 'សុទ្ធ', 'ជាប់', 'ដាច់', 'ធ្លាក់', 'ប្អូន',
  'មិត្ត', 'ក្រុម', 'ជ្រុង', 'ផ្នែក', 'សម័យ', 'រឿង', 'រៀង', 'ឡើង', 'គ្រប់',
  'រាល់', 'ម្តង', 'ម្ដង', 'ម៉ោង', 'នាទី', 'វិនាទី', 'ឆ្នាំ', 'ងាយ', 'វែង', 'ខ្លី',
  'ទាប', 'ជិត', 'ជ្រៅ', 'រាក់', 'ក្តៅ', 'ក្ដៅ', 'ទទេ', 'ស្រី', 'គ្នា', 'យ៉ាង',
  'ជាន់', 'ខ្សែ', 'ជើង', 'តូច', 'ថ្មី', 'តិច', 'មែន', 'សុខ', 'បែក', 'បាក់',
  'ដូច', 'ពិត', 'ហត់', 'រួម', 'មុន', 'កូន', 'លើក', 'វគ្គ', 'ភាគ', 'ថ្ងៃ', 'ខែ',
  'មុខ', 'ជួរ', 'យាយ', 'មីង', 'មួយ', 'ពីរ', 'បី', 'ធំ', 'ល្អ', 'ជូរ', 'ហឹរ',
  'ចុះ', 'ឈឺ', 'បង', 'ចៅ', 'តា', 'ពូ', 'ដង', 'ដុំ', 'បន្តិច', 'ត្រជាក់', 'អាក្រក់',
  'ប្រញាប់', 'ម្នាក់', 'យប់', 'ណា', 'អី', 'អ្វី', 'នេះ', 'នោះ', 'គាំង', 'ខ្លះ',
  'គួរ', 'ពេញ', 'លាក់', 'ឆាប់', 'បែប', 'ថ្នាក់', 'ជុំ', 'ពាក្យ', 'ឃ្លា', 'ឈុត',
  'ស្តើង', 'ក្រាស់', 'ប្រៃ', 'ញញឹម', 'ស្អំ', 'ត្រង់',
  'ឆ្លាត', 'ក្រុម', 'ផ្នែក', 'សម័យ',
])].sort((a, b) => b.length - a.length);

export const LEK_TOO_STOP = new Set([
  'ជា', 'ពី', 'នៅ', 'ទៅ', 'មក', 'និង', 'ឬ', 'ដែល', 'បាន', 'កំពុង', 'ត្រូវ', 'ចង់',
  'រៀន', 'ធ្វើ', 'ដើរ', 'រត់', 'និយាយ', 'ស្តាប់', 'មើល', 'យក', 'ដាក់', 'ឱ្យ', 'ឲ្យ',
  'អំពី', 'សម្រាប់', 'ជាមួយ', 'ក្នុង', 'លើ', 'ក្រោម', 'តាម', 'ដូច', 'មិន', 'អត់',
  'មាន', 'គ្មាន', 'គឺ', 'ប្រើ', 'បង្កើត', 'រក', 'ជួយ', 'ដឹង', 'ចេះ', 'ឃើញ', 'ឮ',
  'សួរ', 'ឆ្លើយ', 'ហៅ', 'គិត', 'កាលពី', 'ដើម្បី', 'ដោយ', 'តែ', 'ក៏', 'បើ', 'ពេល',
]);

// Unicode cleanup preserving Khmer ៍ ័ ៏ ៌ diacritics and optionally keeping word-edge ZWSP
export function fixKhmerUnicodeCore(raw, { stripAllZeroWidth = false, standardizeSpellings = true } = {}) {
  let s = String(raw || '').normalize('NFC');
  if (!s) return '';
  if (stripAllZeroWidth) {
    s = s.replace(ZERO_WIDTH_RE, '');
  } else {
    s = s.replace(/([\u1780-\u17B3])[\u200B-\u200D\u2060\uFEFF]+([\u17B6-\u17D3\u17DD])/g, '$1$2');
    s = s.replace(/(\u17D2)[\u200B-\u200D\u2060\uFEFF]+([\u1780-\u17A2])/g, '$1$2');
    s = s.replace(/([\u17B6-\u17D3])[\u200B-\u200D\u2060\uFEFF]+([\u17B6-\u17D3\u17DD])/g, '$1$2');
  }
  for (const [bad, good] of KHMER_COMPOUND_FIXES) {
    if (s.includes(bad)) s = s.split(bad).join(good);
  }
  s = s.replace(/([\u17B6-\u17C5])(\u17D2[\u1780-\u17A2])/g, '$2$1');
  s = s.replace(/([\u17B6-\u17C5])([\u17C9\u17CA])/g, '$2$1');
  s = s.replace(/([\u17B6-\u17C5])\1+/g, '$1');
  if (standardizeSpellings) {
    s = s.replace(/\u17B3/g, 'ឪ');
    s = s.replace(/ឲ្យ/g, 'ឱ្យ');
    s = s.replace(/អ៊ុំ/g, 'អ៊ំ');
  }
  return s;
}

export function applyCustomDictCore(raw, customDict = null) {
  let s = String(raw || '');
  if (!customDict || typeof customDict !== 'object') return s;
  const entries = Object.entries(customDict)
    .filter(([k, v]) => typeof k === 'string' && k.trim() && typeof v === 'string' && v.trim())
    .sort((a, b) => b[0].length - a[0].length);
  for (const [word, speakAs] of entries) {
    if (s.includes(word)) s = s.split(word).join(speakAs);
  }
  return s;
}

export function expandKhmerAbbreviationsCore(raw) {
  let s = String(raw || '');
  for (const [re, rep] of KHMER_ABBRS) s = s.replace(re, rep);
  return s.replace(/[ \t]{2,}/g, ' ').trim();
}

export function expandLekTooCore(raw, { useSegmenter = true, padSpaces = false } = {}) {
  let s = String(raw || '');
  if (!s.includes('ៗ')) return s;
  const wrap = padSpaces ? (w) => ` ${w} ${w} ` : (w) => `${w} ${w}`;
  for (const word of LEK_TOO_WORDS) {
    if (s.includes(word + 'ៗ') || s.includes(word + ' ៗ')) {
      const re = new RegExp(`${word}\\s*ៗ`, 'g');
      const canon = word.replace(/ម្ដ/g, 'ម្ត');
      s = s.replace(re, wrap(canon));
    }
  }
  if (!s.includes('ៗ')) return s.replace(/[ \t]{2,}/g, ' ').trim();

  if (useSegmenter && segKm) {
    s = s.replace(/([^\s។!?.,;៖]+)ៗ/g, (_m, chunk) => {
      const words = [...segKm.segment(chunk)].map(x => x.segment).filter(w => w.trim());
      if (words.length >= 1) {
        let stopIdx = -1;
        for (let i = words.length - 1; i >= 0; i--) {
          if (LEK_TOO_STOP.has(words[i])) { stopIdx = i; break; }
        }
        if (stopIdx >= 0 && stopIdx < words.length - 1) {
          const prefix = words.slice(0, stopIdx + 1).join('');
          const tail = words.slice(stopIdx + 1).join('');
          if (tail.length <= 14) return `${prefix} ${tail} ${tail}`;
        }
        const last = words[words.length - 1];
        const prefix = words.slice(0, -1).join('');
        if (words.length >= 2 && words[words.length - 2].length <= 2 && !LEK_TOO_STOP.has(words[words.length - 2])) {
          const comp = words[words.length - 2] + last;
          const pre2 = words.slice(0, -2).join('');
          return `${pre2 ? pre2 + ' ' : ''}${comp} ${comp}`;
        }
        return `${prefix ? prefix + ' ' : ''}${last} ${last}`;
      }
      return `${chunk} ${chunk}`;
    });
  } else {
    s = s.replace(/([\u1780-\u17A2](?:\u17D2[\u1780-\u17A2])?[\u17B6-\u17D1\u17D3]{0,3}[\u1780-\u17A2]?)\s*ៗ/g, '$1 $1');
  }
  return s.replace(/[ \t]{2,}/g, ' ').trim();
}
