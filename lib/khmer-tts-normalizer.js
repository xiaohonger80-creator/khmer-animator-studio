// Comprehensive Khmer Grammar, Pronunciation & Text Normalization Pre-Processor for AI TTS.
// Solves the major real-world Khmer TTS failures across Microsoft Neural (Sreymom/Piseth), Instant Fallback, and Gemini:
//   1. Broken zero-width characters inside Khmer consonant+coeng/vowel clusters
//   2. Repetition sign ៗ (Lek Too) skipped or under-read (e.g. បន្តិចម្តងៗ -> បន្តិច ម្តង ម្តង, តិចៗ -> តិច តិច)
//   3. Khmer & Arabic numerals, decimals, %, currency ($/៛/€/¥), dates, times, and units -> full spoken Khmer words
//      (strictly preserves English tech tokens like 5G, 4K, 3D, 2D, 1080p, iPhone 16 Pro, MP3, MP4!)
//   4. Khmer abbreviations (។ល។, គ.ម, គ.ក្រ, ម.ម, ស.ម, គ.ស, ព.ស, ឯ.ឧ, ល.ជ, ស.រ.អ, អ.ស.ប, ល.រ, ទូ.ស)
//   5. User-teachable Custom Pronunciation Dictionary ("train" any word once -> spoken accurately forever!)

const segKm = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('km', { granularity: 'word' })
  : null;

const KH_DIGITS = '០១២៣៤៥៦៧៨៩';
const toAsciiDigits = s => String(s ?? '').replace(/[០-៩]/g, ch => String(KH_DIGITS.indexOf(ch)));

const ONES = ['សូន្យ', 'មួយ', 'ពីរ', 'បី', 'បួន', 'ប្រាំ', 'ប្រាំមួយ', 'ប្រាំពីរ', 'ប្រាំបី', 'ប្រាំបួន'];
const TENS = ['', 'ដប់', 'ម្ភៃ', 'សាមសិប', 'សែសិប', 'ហាសិប', 'ហុកសិប', 'ចិតសិប', 'ប៉ែតសិប', 'កៅសិប'];

// Convert non-negative integer into natural spoken Cambodian Khmer words
export function numberToKhmerWords(input) {
  const digits = toAsciiDigits(input).replace(/[,_\s]/g, '');
  if (!/^\d+$/.test(digits)) return String(input || '');
  const n = Number(digits);
  if (!Number.isSafeInteger(n) || n > 999_999_999_999) {
    return [...digits].map(d => ONES[Number(d)]).join(' ');
  }
  if (n === 0) return ONES[0];

  const under100 = x => {
    if (x < 10) return ONES[x];
    const t = Math.floor(x / 10), o = x % 10;
    return TENS[t] + (o ? ONES[o] : '');
  };
  const under1000 = x => {
    const h = Math.floor(x / 100), r = x % 100;
    return (h ? ONES[h] + 'រយ' : '') + (r ? under100(r) : '');
  };
  const under1000000 = x => {
    let out = '';
    const s = Math.floor(x / 100000); x %= 100000;
    const m = Math.floor(x / 10000);  x %= 10000;
    const p = Math.floor(x / 1000);   x %= 1000;
    if (s) out += ONES[s] + 'សែន';
    if (m) out += ONES[m] + 'ម៉ឺន';
    if (p) out += ONES[p] + 'ពាន់';
    if (x) out += under1000(x);
    return out;
  };

  let rem = n;
  let out = '';
  const bil = Math.floor(rem / 1_000_000_000); rem %= 1_000_000_000;
  const mil = Math.floor(rem / 1_000_000);     rem %= 1_000_000;
  if (bil) out += under1000(bil) + 'ប៊ីលាន';
  if (mil) out += under1000(mil) + 'លាន';
  if (rem) out += under1000000(rem);
  return out;
}

// Curated Khmer multi-syllable & compound reduplication expansions (ៗ = Lek Too).
// In Khmer grammar, ៗ repeats the ENTIRE compound/2+ syllable word (e.g. បន្តិចម្តងៗ -> បន្តិចម្តង បន្តិចម្តង, នីមួយៗ -> នីមួយ នីមួយ).
// Sorted longest-first so compound words always match BEFORE their final syllable!
const LEK_TOO_PHRASES = [
  ['បន្តិចបន្តួចៗ', 'បន្តិចបន្តួច បន្តិចបន្តួច'],
  ['បន្តបន្ទាប់ៗ', 'បន្តបន្ទាប់ បន្តបន្ទាប់'],
  ['ជាបន្តបន្ទាប់ៗ', 'ជា បន្តបន្ទាប់ បន្តបន្ទាប់'],
  ['បន្តិចម្តងៗ', 'បន្តិចម្តង បន្តិចម្តង'],
  ['បន្តិចម្ដងៗ', 'បន្តិចម្តង បន្តិចម្តង'],
  ['កាលពីដើមៗ', 'កាលពី ដើម ដើម'],
  ['ជាក់ស្តែងៗ', 'ជាក់ស្តែង ជាក់ស្តែង'],
  ['ត្រឹមត្រូវៗ', 'ត្រឹមត្រូវ ត្រឹមត្រូវ'],
  ['ចុងក្រោយៗ', 'ចុងក្រោយ ចុងក្រោយ'],
  ['មួយចំនួនៗ', 'មួយចំនួន មួយចំនួន'],
  ['ស៊ីជម្រៅៗ', 'ស៊ីជម្រៅ ស៊ីជម្រៅ'],
  ['ជាធម្មតាៗ', 'ជា ធម្មតា ធម្មតា'],
  ['ឧទាហរណ៍ៗ', 'ឧទាហរណ៍ ឧទាហរណ៍'],
  ['ទាំងអស់ៗ', 'ទាំងអស់ ទាំងអស់'],
  ['ទាំងឡាយៗ', 'ទាំងឡាយ ទាំងឡាយ'],
  ['ត្រជាក់ៗ', 'ត្រជាក់ ត្រជាក់'],
  ['អាក្រក់ៗ', 'អាក្រក់ អាក្រក់'],
  ['ប្រញាប់ៗ', 'ប្រញាប់ ប្រញាប់'],
  ['ជារឿយៗ', 'ជា រឿយ រឿយ'],
  ['បន្តិចៗ', 'បន្តិច បន្តិច'],
  ['ធម្មតាៗ', 'ធម្មតា ធម្មតា'],
  ['សំខាន់ៗ', 'សំខាន់ សំខាន់'],
  ['ពិសេសៗ', 'ពិសេស ពិសេស'],
  ['ចម្លែកៗ', 'ចម្លែក ចម្លែក'],
  ['ពិបាកៗ', 'ពិបាក ពិបាក'],
  ['ឆ្ងាយៗ', 'ឆ្ងាយ ឆ្ងាយ'],
  ['សប្បាយៗ', 'សប្បាយ សប្បាយ'],
  ['រីករាយៗ', 'រីករាយ រីករាយ'],
  ['កំប្លែងៗ', 'កំប្លែង កំប្លែង'],
  ['សាមញ្ញៗ', 'សាមញ្ញ សាមញ្ញ'],
  ['ជានិច្ចៗ', 'ជានិច្ច ជានិច្ច'],
  ['បែបបទៗ', 'បែបបទ បែបបទ'],
  ['ប្រភេទៗ', 'ប្រភេទ ប្រភេទ'],
  ['ជំហានៗ', 'ជំហាន ជំហាន'],
  ['កន្លែងៗ', 'កន្លែង កន្លែង'],
  ['ចំណុចៗ', 'ចំណុច ចំណុច'],
  ['សន្លឹកៗ', 'សន្លឹក សន្លឹក'],
  ['គ្រាប់ៗ', 'គ្រាប់ គ្រាប់'],
  ['នីមួយៗ', 'នីមួយ នីមួយ'],
  ['ជុំវិញៗ', 'ជុំវិញ ជុំវិញ'],
  ['ផ្ទាល់ៗ', 'ផ្ទាល់ ផ្ទាល់'],
  ['ផ្សេងៗ', 'ផ្សេង ផ្សេង'],
  ['ផ្អើលៗ', 'ផ្អើល ផ្អើល'],
  ['ផ្អែមៗ', 'ផ្អែម ផ្អែម'],
  ['ឆ្ងាញ់ៗ', 'ឆ្ងាញ់ ឆ្ងាញ់'],
  ['ស្រាលៗ', 'ស្រាល ស្រាល'],
  ['ស្រួលៗ', 'ស្រួល ស្រួល'],
  ['ច្បាស់ៗ', 'ច្បាស់ ច្បាស់'],
  ['ស្ងាត់ៗ', 'ស្ងាត់ ស្ងាត់'],
  ['ស្ងប់ៗ', 'ស្ងប់ ស្ងប់'],
  ['ខ្សឹបៗ', 'ខ្សឹប ខ្សឹប'],
  ['ងងុយៗ', 'ងងុយ ងងុយ'],
  ['ដំបូងៗ', 'ដំបូង ដំបូង'],
  ['ក្រោយៗ', 'ក្រោយ ក្រោយ'],
  ['ដដែលៗ', 'ដដែល ដដែល'],
  ['ប្លែកៗ', 'ប្លែក ប្លែក'],
  ['ទទឹងៗ', 'ទទឹង ទទឹង'],
  ['តម្រូវៗ', 'តម្រូវ តម្រូវ'],
  ['តំបន់ៗ', 'តំបន់ តំបន់'],
  ['ប្រុសៗ', 'ប្រុស ប្រុស'],
  ['ក្មេងៗ', 'ក្មេង ក្មេង'],
  ['ចាស់ៗ', 'ចាស់ ចាស់'],
  ['ច្រើនៗ', 'ច្រើន ច្រើន'],
  ['ខ្ពស់ៗ', 'ខ្ពស់ ខ្ពស់'],
  ['ធ្ងន់ៗ', 'ធ្ងន់ ធ្ងន់'],
  ['ភ្លាមៗ', 'ភ្លាម ភ្លាម'],
  ['ញាប់ៗ', 'ញាប់ ញាប់'],
  ['លឿនៗ', 'លឿន លឿន'],
  ['យឺតៗ', 'យឺត យឺត'],
  ['ស្អាតៗ', 'ស្អាត ស្អាត'],
  ['ស្រស់ៗ', 'ស្រស់ ស្រស់'],
  ['ស្របៗ', 'ស្រប ស្រប'],
  ['សុទ្ធៗ', 'សុទ្ធ សុទ្ធ'],
  ['ជាប់ៗ', 'ជាប់ ជាប់'],
  ['ដាច់ៗ', 'ដាច់ ដាច់'],
  ['ធ្លាក់ៗ', 'ធ្លាក់ ធ្លាក់'],
  ['ប្អូនៗ', 'ប្អូន ប្អូន'],
  ['មិត្តៗ', 'មិត្ត មិត្ត'],
  ['ក្រុមៗ', 'ក្រុម ក្រុម'],
  ['ជ្រុងៗ', 'ជ្រុង ជ្រុង'],
  ['ផ្នែកៗ', 'ផ្នែក ផ្នែក'],
  ['សម័យៗ', 'សម័យ សម័យ'],
  ['រឿងៗ', 'រឿង រឿង'],
  ['រៀងៗ', 'រៀង រៀង'],
  ['ឡើងៗ', 'ឡើង ឡើង'],
  ['គ្រប់ៗ', 'គ្រប់ គ្រប់'],
  ['រាល់ៗ', 'រាល់ រាល់'],
  ['ម្តងៗ', 'ម្តង ម្តង'],
  ['ម្ដងៗ', 'ម្តង ម្តង'],
  ['ម៉ោងៗ', 'ម៉ោង ម៉ោង'],
  ['នាទីៗ', 'នាទី នាទី'],
  ['ឆ្នាំៗ', 'ឆ្នាំ ឆ្នាំ'],
  ['ងាយៗ', 'ងាយ ងាយ'],
  ['វែងៗ', 'វែង វែង'],
  ['ខ្លីៗ', 'ខ្លី ខ្លី'],
  ['ទាបៗ', 'ទាប ទាប'],
  ['ជិតៗ', 'ជិត ជិត'],
  ['ជ្រៅៗ', 'ជ្រៅ ជ្រៅ'],
  ['រាក់ៗ', 'រាក់ រាក់'],
  ['ក្តៅៗ', 'ក្តៅ ក្តៅ'],
  ['ទទេៗ', 'ទទេ ទទេ'],
  ['ស្រីៗ', 'ស្រី ស្រី'],
  ['គ្នាៗ', 'គ្នា គ្នា'],
  ['យ៉ាងៗ', 'យ៉ាង យ៉ាង'],
  ['ជាន់ៗ', 'ជាន់ ជាន់'],
  ['ខ្សែៗ', 'ខ្សែ ខ្សែ'],
  ['ជើងៗ', 'ជើង ជើង'],
  ['តូចៗ', 'តូច តូច'],
  ['ថ្មីៗ', 'ថ្មី ថ្មី'],
  ['តិចៗ', 'តិច តិច'],
  ['មែនៗ', 'មែន មែន'],
  ['សុខៗ', 'សុខ សុខ'],
  ['បែកៗ', 'បែក បែក'],
  ['បាក់ៗ', 'បាក់ បាក់'],
  ['ដូចៗ', 'ដូច ដូច'],
  ['ពិតៗ', 'ពិត ពិត'],
  ['ហត់ៗ', 'ហត់ ហត់'],
  ['រួមៗ', 'រួម រួម'],
  ['មុនៗ', 'មុន មុន'],
  ['កូនៗ', 'កូន កូន'],
  ['លើកៗ', 'លើក លើក'],
  ['វគ្គៗ', 'វគ្គ វគ្គ'],
  ['ភាគៗ', 'ភាគ ភាគ'],
  ['ថ្ងៃៗ', 'ថ្ងៃ ថ្ងៃ'],
  ['ខែៗ', 'ខែ ខែ'],
  ['មុខៗ', 'មុខ មុខ'],
  ['ជួរៗ', 'ជួរ ជួរ'],
  ['យាយៗ', 'យាយ យាយ'],
  ['មីងៗ', 'មីង មីង'],
  ['មួយៗ', 'មួយ មួយ'],
  ['ពីរៗ', 'ពីរ ពីរ'],
  ['បីៗ', 'បី បី'],
  ['ធំៗ', 'ធំ ធំ'],
  ['ល្អៗ', 'ល្អ ល្អ'],
  ['ជូរៗ', 'ជូរ ជូរ'],
  ['ហឹរៗ', 'ហឹរ ហឹរ'],
  ['ចុះៗ', 'ចុះ ចុះ'],
  ['ឈឺៗ', 'ឈឺ ឈឺ'],
  ['បងៗ', 'បង បង'],
  ['ចៅៗ', 'ចៅ ចៅ'],
  ['តាៗ', 'តា តា'],
  ['ពូៗ', 'ពូ ពូ'],
  ['ដងៗ', 'ដង ដង'],
  ['ដុំៗ', 'ដុំ ដុំ'],
].sort((a, b) => b[0].length - a[0].length);

const LEK_TOO_STOP = new Set([
  'ជា', 'ពី', 'នៅ', 'ទៅ', 'មក', 'និង', 'ឬ', 'ដែល', 'បាន', 'កំពុង', 'ត្រូវ', 'ចង់',
  'រៀន', 'ធ្វើ', 'ដើរ', 'រត់', 'និយាយ', 'ស្តាប់', 'មើល', 'យក', 'ដាក់', 'ឱ្យ', 'ឲ្យ',
  'អំពី', 'សម្រាប់', 'ជាមួយ', 'ក្នុង', 'លើ', 'ក្រោម', 'តាម', 'ដូច', 'មិន', 'អត់',
  'មាន', 'គ្មាន', 'គឺ', 'ប្រើ', 'បង្កើត', 'រក', 'ជួយ', 'ដឹង', 'ចេះ', 'ឃើញ', 'ឮ',
  'សួរ', 'ឆ្លើយ', 'ហៅ', 'គិត', 'កាលពី', 'ដើម្បី', 'ដោយ', 'តែ', 'ក៏', 'បើ', 'ពេល',
]);

// Indisputable Khmer abbreviations -> full spoken Khmer words
const KHMER_ABBRS = [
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

// Clean broken invisible chars inside Khmer clusters and standardize confusing spellings
export function normalizeKhmerUnicode(raw) {
  let s = String(raw || '');
  if (!s) return '';
  // Remove invisible joiners/ZWSP strictly INSIDE Khmer consonant + coeng/vowel clusters (preserves word-edge ZWSP!)
  s = s.replace(/([\u1780-\u17B3])[\u200B-\u200D\u2060\uFEFF]+([\u17B6-\u17D3\u17DD])/g, '$1$2');
  s = s.replace(/(\u17D2)[\u200B-\u200D\u2060\uFEFF]+([\u1780-\u17A2])/g, '$1$2');
  s = s.replace(/([\u17B6-\u17D3])[\u200B-\u200D\u2060\uFEFF]+([\u17B6-\u17D3\u17DD])/g, '$1$2');
  // Standardize legacy Khmer characters & alternate spellings to Chuon Nath standard
  s = s.replace(/\u17B3/g, 'ឪ'); // deprecated ឳ -> ឪ
  s = s.replace(/ឲ្យ/g, 'ឱ្យ');
  s = s.replace(/អ៊ុំ/g, 'អ៊ំ');
  s = s.replace(/ម្ដ/g, 'ម្ត');
  // Remove quotes/brackets that TTS occasionally pauses oddly on (leave [tags] handled upstream!)
  s = s.replace(/[«»“”]/g, ' ');
  // Normalize repeated Khmer punctuation
  s = s.replace(/។+/g, '។');
  s = s.replace(/ៗ+/g, 'ៗ');
  s = s.replace(/៖/g, ' ៖ ');
  s = s.replace(/…|\.{3,}/g, ', ');
  return s.replace(/[ \t]{2,}/g, ' ').trim();
}

// Expand Khmer repetition sign ៗ (Lek Too) reliably
export function expandLekToo(raw) {
  let s = String(raw || '');
  if (!s.includes('ៗ')) return s;
  for (const [pat, rep] of LEK_TOO_PHRASES) {
    if (s.includes(pat)) s = s.split(pat).join(` ${rep} `);
  }
  if (!s.includes('ៗ')) return s;

  // Dynamic fallback via Intl.Segmenter('km') for ANY remaining word followed by ៗ:
  // If a compound chunk ends with 2+ words without a stop/preposition/verb in between, keep the compound together!
  return s.replace(/([^\s។!?.,;៖]+)ៗ/g, (_m, chunk) => {
    if (segKm) {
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
        // Avoid splitting tiny 1-2 char Khmer prefix like "នី" + "មួយ" -> repeat "នីមួយ នីមួយ"!
        if (words.length >= 2 && words[words.length - 2].length <= 2 && !LEK_TOO_STOP.has(words[words.length - 2])) {
          const comp = words[words.length - 2] + last;
          const pre2 = words.slice(0, -2).join('');
          return `${pre2 ? pre2 + ' ' : ''}${comp} ${comp}`;
        }
        return `${prefix ? prefix + ' ' : ''}${last} ${last}`;
      }
    }
    return `${chunk} ${chunk}`;
  });
}

export function expandKhmerAbbreviations(raw) {
  let s = String(raw || '');
  for (const [re, rep] of KHMER_ABBRS) s = s.replace(re, rep);
  return s.replace(/[ \t]{2,}/g, ' ').trim();
}

const decimalToKhmer = numStr => {
  const clean = toAsciiDigits(numStr).replace(/,/g, '');
  const parts = clean.split('.');
  if (parts.length === 1) return numberToKhmerWords(parts[0]);
  const intPart = numberToKhmerWords(parts[0] || '0');
  const fracDigits = parts[1].replace(/[^0-9]/g, '');
  if (!fracDigits) return intPart;
  const fracPart = fracDigits.startsWith('0')
    ? [...fracDigits].map(d => ONES[Number(d)]).join(' ')
    : numberToKhmerWords(fracDigits);
  return `${intPart} ចុច ${fracPart}`;
};

// Expand Khmer & Arabic numerals, currency, percentages, dates, times, and units
// while strictly preserving English tech tokens like 5G, 4K, 3D, 2D, 1080p, iPhone 16 Pro, MP3, MP4!
export function expandKhmerNumbersAndUnits(raw) {
  let s = String(raw || '');
  if (!/[\d០-៩]/.test(s)) return s;

  // Normalize Khmer digits only in numeric patterns (preserve tech tokens untouched!)
  const D = '[0-9០-៩]';
  const NUM = `${D}+(?:,${D}{3})*(?:\\.${D}+)?`;

  // 1. Dates: 21/12/2026 or ថ្ងៃទី 21/12/2026 (avoid doubling ថ្ងៃទី!)
  s = s.replace(new RegExp(`(ថ្ងៃទី\\s*)?(${D}{1,2})\\/(${D}{1,2})\\/(${D}{4})(?=$|[\\s).,!?។])`, 'g'),
    (_m, _label, d, mo, y) => `ថ្ងៃទី ${numberToKhmerWords(d)} ខែ ${numberToKhmerWords(mo)} ឆ្នាំ ${numberToKhmerWords(y)} `);

  // 2. Clock times with 2-digit minutes (avoid turning 9:16 ratio into a clock time unless preceded by ម៉ោង!)
  s = s.replace(new RegExp(`(ម៉ោង\\s*)?(${D}{1,2}):(${D}{2})(?![\\d០-៩])`, 'g'),
    (match, label, hh, mm) => {
      const h = Number(toAsciiDigits(hh)), m = Number(toAsciiDigits(mm));
      if (!label && (h === 9 && m === 16 || h === 16 && m === 9)) return match;
      if (h > 23 || m > 59) return match;
      const minTxt = m === 0 ? 'គត់' : `${numberToKhmerWords(m)} នាទី`;
      return `${label ? 'ម៉ោង ' : 'ម៉ោង '}${numberToKhmerWords(h)} ${minTxt} `;
    });

  // 3. Currency ($50, 50$, 5,000៛, €20, ¥100)
  s = s.replace(new RegExp(`\\$\\s*(${NUM})`, 'g'), (_m, n) => ` ${decimalToKhmer(n)} ដុល្លារ `);
  s = s.replace(new RegExp(`(${NUM})\\s*\\$`, 'g'), (_m, n) => ` ${decimalToKhmer(n)} ដុល្លារ `);
  s = s.replace(new RegExp(`(${NUM})\\s*៛`, 'g'), (_m, n) => ` ${decimalToKhmer(n)} រៀល `);
  s = s.replace(/៛/g, ' រៀល ');
  s = s.replace(new RegExp(`€\\s*(${NUM})`, 'g'), (_m, n) => ` ${decimalToKhmer(n)} អឺរ៉ូ `);
  s = s.replace(new RegExp(`¥\\s*(${NUM})`, 'g'), (_m, n) => ` ${decimalToKhmer(n)} យ៉េន `);

  // 4. Percentages (50%, ២០%)
  s = s.replace(new RegExp(`(${NUM})\\s*%`, 'g'), (_m, n) => ` ${decimalToKhmer(n)} ភាគរយ `);

  // 5. Temperature & measurement units (37°C, 10km, 5kg, 100cm, 2m) — skips 5G/4K/3D/1080p/MP3/MP4!
  s = s.replace(new RegExp(`(${NUM})\\s*°\\s*C`, 'gi'), (_m, n) => ` ${decimalToKhmer(n)} អង្សាសេ `);
  s = s.replace(new RegExp(`(${NUM})\\s*km\\b`, 'gi'), (_m, n) => ` ${decimalToKhmer(n)} គីឡូម៉ែត្រ `);
  s = s.replace(new RegExp(`(${NUM})\\s*kg\\b`, 'gi'), (_m, n) => ` ${decimalToKhmer(n)} គីឡូក្រាម `);
  s = s.replace(new RegExp(`(${NUM})\\s*cm\\b`, 'gi'), (_m, n) => ` ${decimalToKhmer(n)} សង់ទីម៉ែត្រ `);
  s = s.replace(new RegExp(`(${NUM})\\s*mm\\b`, 'gi'), (_m, n) => ` ${decimalToKhmer(n)} មីលីម៉ែត្រ `);

  // 6. Standalone Khmer numerals (or comma-formatted Arabic numbers in Khmer text, avoiding English tech tokens like iPhone 16 Pro / 5G / 4K / 1080p!)
  if (/[\u1780-\u17FF]/.test(s)) {
    s = s.replace(/(^|[\s(។,!?«])([0-9០-៩]+(?:,[0-9០-៩]{3})*(?:\.[0-9០-៩]+)?)(?=$|[\s).,!?។»])/g, (match, pre, num, off, full) => {
      // Skip numbers belonging to English phrases like "iPhone 16 Pro" or "Windows 11"
      const before = full.slice(Math.max(0, off - 12), off + pre.length);
      const after = full.slice(off + match.length, off + match.length + 10);
      if (/[A-Za-z]\s*$/.test(before) || /^\s*(?:Pro|Max|Plus|Mini|Ultra|Air|Lite|SE|GB|MB|TB|Hz|kHz|MHz|GHz|Mbps|Gbps)\b/i.test(after)) {
        return match;
      }
      return `${pre}${decimalToKhmer(num)}`;
    });
    // Also convert inline Khmer digits directly attached to Khmer words (e.g. "ថ្ងៃទី២១" -> "ថ្ងៃទី ម្ភៃមួយ")
    s = s.replace(/([\u1780-\u17FF])([០-៩]+(?:,[០-៩]{3})*(?:\.[០-៩]+)?)/g, (_m, ch, num) => `${ch} ${decimalToKhmer(num)}`);
    s = s.replace(/([០-៩]+(?:,[០-៩]{3})*(?:\.[០-៩]+)?)([\u1780-\u17FF])/g, (_m, num, ch) => `${decimalToKhmer(num)} ${ch}`);
  }

  return s.replace(/[ \t]{2,}/g, ' ').trim();
}

// Apply user-taught custom pronunciation rules (longest-match first, safe literal matching)
export function applyCustomPronunciationDict(raw, customDict = null) {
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

// Full Khmer TTS Linguistic Pipeline (safe order — preserves inline [emotion] tags & English tech tokens!)
export function normalizeKhmerForTts(raw, customDict = null) {
  const input = String(raw || '');
  if (!input.trim()) return '';
  // Preserve leading [emotion] tag if present (e.g. Gemini AI Studio)
  const tagMatch = /^(\s*\[[^\]]{2,42}\]\s*)/.exec(input);
  const tag = tagMatch ? tagMatch[1] : '';
  let s = tagMatch ? input.slice(tag.length) : input;

  s = normalizeKhmerUnicode(s);
  s = applyCustomPronunciationDict(s, customDict);
  s = expandKhmerAbbreviations(s);
  s = expandKhmerNumbersAndUnits(s);
  s = expandLekToo(s);
  // Also avoid doubling ម៉ោង / ថ្ងៃទី / លេខរៀង after expansion
  s = s.replace(/ថ្ងៃទី\s+ថ្ងៃទី/g, 'ថ្ងៃទី');
  s = s.replace(/ម៉ោង\s+ម៉ោង/g, 'ម៉ោង');
  s = s.replace(/រៀល\s+រៀល/g, 'រៀល');
  s = s.replace(/\s+([។!?.,;])/g, '$1');
  s = s.replace(/([។!?…])\s*។+/g, '$1');
  s = s.replace(/[ \t]{2,}/g, ' ').trim();
  return tag + s;
}
