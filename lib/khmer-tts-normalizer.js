// Comprehensive Khmer Grammar, Pronunciation & Text Normalization Pre-Processor for AI TTS.
// Solves the major real-world Khmer TTS failures across Microsoft Neural (Sreymom/Piseth), Instant Fallback, and Gemini:
//   1. Broken zero-width characters inside Khmer consonant+coeng/vowel clusters
//   2. Repetition sign ៗ (Lek Too) skipped or under-read (e.g. បន្តិចម្តងៗ -> បន្តិច ម្តង ម្តង, តិចៗ -> តិច តិច)
//   3. Khmer & Arabic numerals, decimals, %, currency ($/៛/€/¥), dates, times, and units -> full spoken Khmer words
//      (strictly preserves English tech tokens like 5G, 4K, 3D, 2D, 1080p, iPhone 16 Pro, MP3, MP4!)
//   4. Khmer abbreviations (។ល។, គ.ម, គ.ក្រ, ម.ម, ស.ម, គ.ស, ព.ស, ឯ.ឧ, ល.ជ, ស.រ.អ, អ.ស.ប, ល.រ, ទូ.ស)
//   5. User-teachable Custom Pronunciation Dictionary ("train" any word once -> spoken accurately forever!)

import {
  TENS, getOnes, toAsciiDigits, fixKhmerUnicodeCore,
  applyCustomDictCore, expandKhmerAbbreviationsCore, expandLekTooCore,
} from './khmer-normalizer-core.js';

const ONES = getOnes('edge');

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

// Clean broken invisible chars inside Khmer clusters and standardize confusing spellings via shared core
export function normalizeKhmerUnicode(raw) {
  let s = fixKhmerUnicodeCore(raw, { stripAllZeroWidth: false, standardizeSpellings: true });
  if (!s) return '';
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

// Expand Khmer repetition sign ៗ (Lek Too) reliably via shared core
export function expandLekToo(raw) {
  return expandLekTooCore(raw, { useSegmenter: true, padSpaces: true });
}

export function expandKhmerAbbreviations(raw) {
  return expandKhmerAbbreviationsCore(raw);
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

// Apply user-taught custom pronunciation rules via shared core (longest-match first, safe literal matching)
export function applyCustomPronunciationDict(raw, customDict = null) {
  return applyCustomDictCore(raw, customDict);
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
