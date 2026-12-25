// Shared Khmer Name vs Kinship Title & Dialogue-First Character Analyzer.
// Accurately distinguishes child / young / adult / elder and female / male across:
//   - AI story normalization (`lib/free-ai-story.js`)
//   - Pasted story parsing (`public/js/people.js`)
//   - Series locking & auto-repair (`public/js/char-lock.js`)
//   - Automatic 2D Character Artist (`public/js/auto-cast-ai.js`)
//   - Voice matching (`public/js/gemini-tts-studio.js`)
// Separates personal names/common words (e.g. តារា, តារ៉ា, សុជាតា, ធីតា, នីតា, តារាចម្រៀង, ចៅហ្វាយ)
// from genuine Khmer age/kinship titles (e.g. តា, តាសុខ, លោកតា, ជីតា, យាយមុំ, ចៅ, ចៅប្រុស, ចៅស្រី).
// Pure ESM, zero browser/Node-only dependencies.

const seg = new Intl.Segmenter('km', { granularity: 'word' });

// Words starting with or containing "តា" that are NAMES, occupations, places, or common nouns — NEVER grandpa!
export const NON_ELDER_TA_NAMES = new Set([
  'តារា', 'តារ៉ា', 'តារារ៉ា', 'តារាង', 'តារាចម្រៀង', 'តារាសម្តែង', 'តារាសម្ដែង',
  'តារាកំប្លែង', 'តារាបង្ហាញម៉ូដ', 'តារាភាពយន្ត', 'តារារះ', 'តាកែវ', 'តាប៉ែ',
  'តាម', 'តាន', 'តានតឹង', 'តាំង', 'តាក់', 'តាក់ស៊ី', 'តាឡុង', 'តាខ្មៅ', 'តាវ',
  'តារី', 'តាឡា', 'តាប៉េ', 'តាមដាន',
  'សុជាតា', 'ធីតា', 'នីតា', 'ដានីតា', 'សូនីតា', 'អានីតា', 'រីតា', 'ស៊ីតា', 'មាលតា', 'វ៉ាន់តា', 'កេតា',
]);

// Words starting with "ចៅ" that are adult ranks/titles — NEVER child/grandchild!
export const NON_CHILD_CHAO_WORDS = new Set([
  'ចៅហ្វាយ', 'ចៅហ្វាយខេត្ត', 'ចៅហ្វាយស្រុក', 'ចៅក្រម', 'ចៅសង្កាត់', 'ចៅអធិការ', 'ចៅមឿង', 'ចៅហ៊្វា',
]);

// Words that are NOT grandma/uncle/aunt/parent despite containing matching substrings
const NON_KIN_WORDS = new Set([
  'និយាយ', 'កំពូល', 'ពូច', 'កូនសោ', 'កូនបាល់', 'កូនភ្លោះ', 'បង្រៀន', 'បង្វិល', 'បង្កើត', 'បង្ហាញ', 'បង្គំ',
  'ម៉ាក', 'ម៉ាក់ឃីង', 'ប៉ាកា', 'ប៉ាណូ', 'ប៉ាស', 'ពុកមាត់', 'ពុកផុយ', 'មីឆា', 'មីកញ្ចប់',
]);

const TA_BLOCKED_PREFIXES = ['រា', 'រ៉ា', 'រាង', 'រី', 'កែវ', 'ប៉ែ', 'ប៉េ', 'នតឹង', 'ក់ស៊ី', 'ក់', 'ខ្មៅ', 'ង', 'មដាន'];

const ALL_TITLES = [
  'លោកតា', 'ជីតា', 'តាចាស់', 'ព្រឹទ្ធាចារ្យ', 'តា',
  'លោកយាយ', 'ជីដូន', 'យាយចាស់', 'យាយ',
  'លោកអ៊ុំ', 'លោកអ៊ំ', 'អ៊ុំប្រុស', 'អ៊ំប្រុស', 'អ៊ុំស្រី', 'អ៊ំស្រី', 'អ៊ុំ', 'អ៊ំ',
  'លោកឪពុក', 'អ្នកម្តាយ', 'អ្នកម្ដាយ', 'អ្នកម៉ាក់', 'លោកប៉ា', 'ឪពុក', 'ម្តាយ', 'ម្ដាយ', 'ម៉ាក់', 'ម៉ែ', 'ប៉ា', 'ពុក',
  'លោកពូ', 'ពូ',
  'អ្នកមីង', 'មីង',
  'លោកគ្រូ', 'អ្នកគ្រូ',
  'អ្នកស្រី', 'លោកស្រី',
  'នាង', 'កញ្ញា', 'លោក',
  'កុមារតូច', 'ក្មេងតូច', 'កូនតូច', 'ក្មេងប្រុស', 'ក្មេងស្រី', 'កូនប្រុស', 'កូនស្រី', 'សិស្សប្រុស', 'សិស្សស្រី',
  'កុមារា', 'កុមារី', 'កុមារ', 'យុវជន', 'យុវតី', 'និស្សិត',
  'បងប្រុស', 'បងស្រី', 'ប្អូនប្រុស', 'ប្អូនស្រី', 'ប្អូនតូច', 'អូនតូច',
  'ចៅប្រុស', 'ចៅស្រី', 'ចៅ',
  'បង', 'ប្អូន',
];

const MULTI_SYLLABLE_TITLES = new Set([
  'លោកតា', 'ជីតា', 'តាចាស់', 'ព្រឹទ្ធាចារ្យ',
  'លោកយាយ', 'ជីដូន', 'យាយចាស់',
  'លោកអ៊ុំ', 'លោកអ៊ំ', 'អ៊ុំប្រុស', 'អ៊ំប្រុស', 'អ៊ុំស្រី', 'អ៊ំស្រី',
  'លោកឪពុក', 'អ្នកម្តាយ', 'អ្នកម្ដាយ', 'អ្នកម៉ាក់', 'លោកប៉ា', 'ឪពុក', 'ម្តាយ', 'ម្ដាយ', 'ម៉ាក់',
  'លោកពូ', 'អ្នកមីង', 'លោកគ្រូ', 'អ្នកគ្រូ', 'អ្នកស្រី', 'លោកស្រី',
  'កុមារតូច', 'ក្មេងតូច', 'កូនតូច', 'ក្មេងប្រុស', 'ក្មេងស្រី', 'កូនប្រុស', 'កូនស្រី', 'សិស្សប្រុស', 'សិស្សស្រី',
  'កុមារា', 'កុមារី', 'យុវជន', 'យុវតី', 'និស្សិត',
  'បងប្រុស', 'បងស្រី', 'ប្អូនប្រុស', 'ប្អូនស្រី', 'ប្អូនតូច', 'អូនតូច', 'ចៅប្រុស', 'ចៅស្រី',
]);

const FIRST_SEG = s => {
  for (const x of seg.segment(s)) {
    if (x.segment.trim()) return x.segment;
  }
  return '';
};

const esc = s => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const khNum = s => +String(s).replace(/[០-៩]/g, d => String(d.charCodeAt(0) - 0x17E0));

// Returns true ONLY when `title` is genuinely used as a standalone Khmer title or prefix of `fullName`.
export function isRealKhmerTitle(title, fullName) {
  const t = String(title || '').trim();
  const s = String(fullName || '').trim();
  if (!t || !s || !s.startsWith(t)) return false;

  const first = FIRST_SEG(s);
  if (NON_KIN_WORDS.has(s) || NON_KIN_WORDS.has(first)) return false;

  if (t === 'តា') {
    if (s === 'តា') return true;
    if (NON_ELDER_TA_NAMES.has(s) || NON_ELDER_TA_NAMES.has(first)) return false;
    const rest = s.slice(2).trim();
    if (!rest) return true;
    if (NON_ELDER_TA_NAMES.has('តា' + rest.split(/\s+/)[0])) return false;
    if (TA_BLOCKED_PREFIXES.some(px => rest.startsWith(px))) return false;
    if (!/^តា\s/.test(s) && /^[្ា-៑]/.test(rest)) return false;
    if (/^(?:ម|ន|វ|ង|ក|គ|ខ|ច)$/.test(rest)) return false;
    // Handle Chrome vs Node ICU differences (e.g. Chrome merges "តាប៊ុនធី" into one token!)
    if (/^តា\s/.test(s) || first === 'តា') return true;
    return rest.length >= 2 && /^[\u1780-\u17A2]/.test(rest);
  }

  if (t === 'ចៅ') {
    if (s === 'ចៅ' || s === 'ចៅប្រុស' || s === 'ចៅស្រី') return true;
    if (NON_CHILD_CHAO_WORDS.has(s) || NON_CHILD_CHAO_WORDS.has(first)) return false;
    const rest = s.slice(2);
    if (!/^\s/.test(rest) && first !== 'ចៅ') return false;
    return true;
  }

  if (s === t) return true;

  const rest = s.slice(t.length);
  if (MULTI_SYLLABLE_TITLES.has(t)) {
    return !rest || /^\s/.test(rest) || !/^[្ា-៑]/.test(rest);
  }

  if (/^\s/.test(rest)) return true;
  // Safe ICU-merge fallback for unambiguous short titles followed by a Khmer given name (e.g. "យាយមុំ", "ម៉ាក់សុភា", "ពូផល", "ប៉ាវិសាល")
  if (['យាយ', 'ម៉ាក់', 'ម៉ែ', 'ប៉ា', 'ពុក', 'ពូ', 'មីង', 'អ៊ំ', 'អ៊ុំ', 'នាង', 'បង', 'ប្អូន'].includes(t)
      && rest.length >= 2 && /^[\u1780-\u17A2]/.test(rest) && !/^[្ា-៑]/.test(rest)) {
    // Reject obvious non-kin words starting with these characters
    if (t === 'ពុក' && /^(?:មាត់|ផុយ|រលួយ)/.test(rest)) return false;
    if (t === 'ប៉ា' && /^(?:កា|ណូ|រីស|រ៉ា|ស)/.test(rest)) return false;
    if (t === 'មីង' && /^ក/.test(rest)) return false;
    if (t === 'បង' && /^(?:រៀន|្វិល|្កើត|្ហាញ|្គំ|ប្អូន|ស្រី|ប្រុស)/.test(rest)) return false;
    if (t === 'នាង' && /^(?:កណ្តៀង|រំចង់)/.test(rest)) return false;
    return true;
  }
  return first === t && !/^[្ា-៑]/.test(rest);
}

// Match the longest genuine Khmer title at the start of `name` (or null).
export function extractKhmerTitle(name) {
  const s = String(name || '').trim();
  if (!s) return null;
  for (const t of [...ALL_TITLES].sort((a, b) => b.length - a.length)) {
    if (s.length > t.length && isRealKhmerTitle(t, s)) {
      return { title: t, bare: s.slice(t.length).trim() };
    }
  }
  return null;
}

// Unambiguous Khmer given names (unisex names like សុខ, សុខា, រតនា, វណ្ណា, តុលា, បញ្ញា, សុធា, សុភា, ចាន់ណា are intentionally EXCLUDED so dialogue decides!)
const FEMALE_KM_NAME_RE = /^(?:ពិសី|ស្រី[ក-៿]*|សុជាតា|ធីតា|នីតា|ដានីតា|សូនីតា|អានីតា|រីតា|ស៊ីតា|មាលា|មាលី|មាលតា|បុប្ផា|ចន្ថា|ចាន់ថា|ចន្ទ្រា|កល្យាណ|រស្មី|លីណា|លីដា|លីសា|នីសា|រីណា|ម៉ាលី|ម៉ារី|ដាវី|រចនា|សោភា|សោភ័ណ|គន្ធា|ចរិយា|ចិន្តា|ចាន់នី|ចាន់រី|ចាន់ថន|ចាន់ដា|សុម៉ាលី|សុធារី|សុវណ្ណារី|វត្តី|ទេវី|ផល្លា|ផល្លី|ផានី|សុផានី|ធារី|ធានី|ណារី|ណាវី|នារី|កញ្ញា|វណ្ណី|រំដួល|ចំប៉ា|ម្លិះ|នាគរី|លក្ខិណា|មករី|ស៊ីណា|ស៊ីណាត|ម៉ានី|ដានី|ដាឡែន|សាវី|សារី|សំអូន|សុខលីន|សុខណា|សុខលី|នាថ)(?:$|\s)/;
const MALE_KM_NAME_RE = /^(?:តារា|តារ៉ា|ដារា|ដារ៉ា|វិសាល|ពិសិដ្ឋ|ពិសិទ្ធ|ពិសាល|វីរៈ|វីរ:|វីរ៉ា|វិរៈ|វិបុល|វិសុទ្ធ|វិជ្ជា|រិទ្ធី|សុវណ្ណ|សុវត្ថិ|កុសល|បូរ៉ា|បូរី|សំណាង|សំបូរ|សម្បត្តិ|សំបត្តិ|សំអាត|សុផល|សុផាត|សុភ័ក្រ|សុភក្តិ|ភក្តី|ភារុណ|ភារម្យ|ធារ៉ា|វណ្ណៈ|វឌ្ឍនា|វុទ្ធី|វុទ្ធា|ផានិត|ផារ៉ា|ណារិទ្ធ|ណារ៉ុង|ឧត្តម|ចេស្តា|ចំរើន|ចំរ៉ុង|ប៊ុនធឿន|ប៊ុនរ៉ុង|ប៊ុនធី|ប៊ុនថន|ប៊ុនហេង|ប៊ុនលី|វិចិត្រ|សារ៉ាត់|សារ៉េត|សារិន|សាវុធ|សាម៉េត|សាមុត|ដេវីដ|ដាវីត|ដាវីដ|ប្រុស|បុរស|គឹមហុង|លីហួរ|ម៉េង|សែន|កំសាន្ត)(?:$|\s)/;

const FEMALE_EN_NAME_RE = /\b(?:grandma|grandmother|old\s+woman|old\s+lady|granddaughter|daughter|mother|mom|mommy|aunt|auntie|sister|woman|lady|girl|princess|queen|goddess|apsara|wife|female|mrs|ms|miss|madam|pisey|bopha|chantha|sreymom|sreypov|sreyneang|sreynich|sreyroth|sreyoun|sreynit|sreyleak|malis|maly|lina|lida|lisa|nisa|davy|kanha|rachana|theary|sophy|socheata|thida|kalyan|nary|neary|vattey|tevy|phalla|chenda|raksmey|mealea|sophorn|somaly|chanthon|lakkhena|soklin|sophany|chanda|chandra|rina|dany|many|sina)\b/;
const MALE_EN_NAME_RE = /\b(?:grandpa|grandfather|old\s+man|grandson|son|father|dad|daddy|uncle|brother|man|gentleman|boy|prince|king|husband|male|mr|sir|piseth|virak|dara|visal|samnang|bora|borey|kosal|rithy|vuthy|sovann|narith|phearun|vannak|oudom|chesda|bunthoeun|bunthy|bunly|vichet|vibol|david|davith|chamroeun|narong|sareth|sarin|savuth|samnang|phanith|sambath)\b/;

// Structural analysis of a character's name WITHOUT confusing "តារា" with "តា" or "ចៅហ្វាយ" with "ចៅ".
export function analyzeKhmerName(nameKm = '', nameEn = '') {
  const km = String(nameKm || '').trim();
  const en = String(nameEn || '').trim().toLowerCase();
  const first = FIRST_SEG(km);

  const isCelebrity = /^(?:តារាចម្រៀង|តារាសម្តែង|តារាសម្ដែង|តារាភាពយន្ត|តារាកំប្លែង|តារាបង្ហាញម៉ូដ|អ្នកចម្រៀង)/.test(km)
    || /\b(?:singer|idol|celebrity|pop star|actor|actress)\b/.test(en);
  const isBossOrOfficial = NON_CHILD_CHAO_WORDS.has(km) || NON_CHILD_CHAO_WORDS.has(first)
    || /\b(?:boss|manager|judge|chief|abbot|governor)\b/.test(en);

  const isNonElderTa = NON_ELDER_TA_NAMES.has(km) || NON_ELDER_TA_NAMES.has(first)
    || TA_BLOCKED_PREFIXES.some(px => km.startsWith('តា' + px));

  const titleHit = extractKhmerTitle(km);
  const t = titleHit?.title || (ALL_TITLES.includes(km) ? km : null);
  const cleanTitle = isNonElderTa && t === 'តា' ? null : (isBossOrOfficial && t === 'ចៅ' ? null : t);
  const bareName = (titleHit && !(isNonElderTa && titleHit.title === 'តា') && !(isBossOrOfficial && titleHit.title === 'ចៅ') ? titleHit.bare : km).trim();

  // Genuine elder titles only!
  const isElderF = (['លោកយាយ', 'ជីដូន', 'យាយចាស់', 'យាយ'].includes(cleanTitle) || /\b(?:grandma|grandmother|old\s+(?:woman|lady)|yeay(?:\s+[a-z]+)?)\b/.test(en))
    && !/\bgrand(?:son|daughter|child)\b/.test(en)
    && !isRealKhmerTitle('ចៅ', km);
  const isElderM = !isNonElderTa
    && !isCelebrity
    && (['លោកតា', 'ជីតា', 'តាចាស់', 'ព្រឹទ្ធាចារ្យ', 'តា'].includes(cleanTitle) || /\b(?:grandpa|grandfather|old\s+man|ta\s+[a-z]+)\b/.test(en))
    && !/\bgrand(?:son|daughter|child)\b/.test(en)
    && !isRealKhmerTitle('ចៅ', km);

  // Genuine child vs teen/young vs adult!
  const isChild = !isBossOrOfficial && !isElderF && !isElderM && (
    ['ចៅ', 'ចៅប្រុស', 'ចៅស្រី', 'កុមារា', 'កុមារី', 'កុមារ', 'កុមារតូច', 'ក្មេងតូច', 'កូនតូច', 'ក្មេងប្រុស', 'ក្មេងស្រី', 'ប្អូនតូច', 'អូនតូច'].includes(cleanTitle) ||
    /^(?:ក្មេង|កុមារ|កូនតូច|អាតូច|មីតូច)/.test(km) ||
    (km === 'កូន') ||
    /\b(?:grandson|granddaughter|grandchild|little boy|little girl|child|kid|baby|toddler)\b/.test(en)
  );
  const isYoung = !isBossOrOfficial && !isElderF && !isElderM && (
    isChild ||
    ['កូនប្រុស', 'កូនស្រី', 'សិស្សប្រុស', 'សិស្សស្រី', 'យុវជន', 'យុវតី', 'និស្សិត'].includes(cleanTitle) ||
    /^(?:កំលោះ|ក្រមុំ|សិស្ស|យុវជន|យុវតី|និស្សិត)/.test(km) ||
    /\b(?:teen|teenager|youth|student|college|young\s+(?:man|woman))\b/.test(en)
  );
  const isAdult = !isElderF && !isElderM && !isChild && !isYoung && (
    ['លោកឪពុក', 'អ្នកម្តាយ', 'អ្នកម្ដាយ', 'អ្នកម៉ាក់', 'លោកប៉ា', 'ឪពុក', 'ម្តាយ', 'ម្ដាយ', 'ម៉ាក់', 'ម៉ែ', 'ប៉ា', 'ពុក',
     'លោកពូ', 'ពូ', 'អ្នកមីង', 'មីង', 'លោកអ៊ុំ', 'លោកអ៊ំ', 'អ៊ុំប្រុស', 'អ៊ំប្រុស', 'អ៊ុំស្រី', 'អ៊ំស្រី', 'អ៊ុំ', 'អ៊ំ',
     'លោកគ្រូ', 'អ្នកគ្រូ', 'អ្នកស្រី', 'លោកស្រី', 'លោក'].includes(cleanTitle) ||
    /^(?:ប្តី|ប្រពន្ធ|ភរិយា|ស្វាមី|ស្ត្រី|ស្រ្តី|បុរស|អ្នកលក់|គ្រូពេទ្យ|វេជ្ជបណ្ឌិត|ប៉ូលិស|កសិករ)/.test(km) ||
    /\b(?:mother|mom|father|dad|uncle|aunt|auntie|husband|wife|mr\.?|mrs\.?|ms\.?|madam|teacher|doctor|police|farmer|adult)\b/.test(en) ||
    isBossOrOfficial
  );

  // Gender resolution: explicit title > English name/title > Khmer bareName (handles "បង ពិសី", "បង វិសាល", "កូន លីណា"!) > full km
  let gender = null;
  if (isElderF || ['អ្នកមីង', 'មីង', 'អ៊ុំស្រី', 'អ៊ំស្រី', 'អ្នកម្តាយ', 'អ្នកម្ដាយ', 'អ្នកម៉ាក់', 'ម្តាយ', 'ម្ដាយ', 'ម៉ាក់', 'ម៉ែ',
    'អ្នកគ្រូ', 'អ្នកស្រី', 'លោកស្រី', 'នាង', 'កញ្ញា', 'បងស្រី', 'ប្អូនស្រី', 'ចៅស្រី', 'កុមារី', 'ក្មេងស្រី', 'កូនស្រី', 'សិស្សស្រី', 'យុវតី'].includes(cleanTitle)
    || /^(?:ស្ត្រី|ស្រ្តី|ភរិយា|ប្រពន្ធ|ក្រមុំ|មីតូច)/.test(km)
    || FEMALE_EN_NAME_RE.test(en)) {
    gender = 'f';
  } else if (isElderM || ['លោកពូ', 'ពូ', 'អ៊ុំប្រុស', 'អ៊ំប្រុស', 'លោកឪពុក', 'លោកប៉ា', 'ឪពុក', 'ប៉ា', 'ពុក',
    'លោកគ្រូ', 'លោក', 'បងប្រុស', 'ប្អូនប្រុស', 'ចៅប្រុស', 'កុមារា', 'ក្មេងប្រុស', 'កូនប្រុស', 'សិស្សប្រុស', 'យុវជន'].includes(cleanTitle)
    || /^(?:បុរស|ស្វាមី|ប្តី|កំលោះ|អាតូច)/.test(km)
    || MALE_EN_NAME_RE.test(en)) {
    gender = 'm';
  } else if (FEMALE_KM_NAME_RE.test(bareName) || FEMALE_KM_NAME_RE.test(km)) {
    gender = 'f';
  } else if (MALE_KM_NAME_RE.test(bareName) || MALE_KM_NAME_RE.test(km)) {
    gender = 'm';
  }

  return {
    km,
    en,
    title: cleanTitle,
    bareName,
    isElderF,
    isElderM,
    isChild,
    isYoung,
    isAdult,
    isCelebrity,
    isBossOrOfficial,
    isNonElderTa,
    gender,
  };
}

export const MALE_TO_FEMALE_LOOK = {
  boy: 'girl', kid: 'kidf', man: 'woman', man2: 'woman2', father: 'mother',
  grandpa: 'grandma', grandpa2: 'grandma2', sporty: 'sportyf', office: 'officef',
  doctor: 'doctorf', prince: 'princess', angel: 'angelf', yak: 'yakf',
  delivery: 'sportyf', worker: 'woman2', chef: 'woman', farmer: 'woman2',
  police: 'officef', king: 'princess',
};
export const FEMALE_TO_MALE_LOOK = {
  girl: 'boy', girl2: 'boy', kidf: 'kid', woman: 'man', woman2: 'man2',
  mother: 'father', grandma: 'grandpa', grandma2: 'grandpa2', sportyf: 'sporty',
  officef: 'office', doctorf: 'doctor', princess: 'prince', angelf: 'angel',
  yakf: 'yak', teacher: 'man', singer: 'boy',
};

// Reconciles a look key with a resolved gender ('f' | 'm') across all ages & roles.
export function alignLookWithGender(look, gender) {
  if (!look || !gender) return look;
  if (gender === 'f' && MALE_TO_FEMALE_LOOK[look]) return MALE_TO_FEMALE_LOOK[look];
  if (gender === 'm' && FEMALE_TO_MALE_LOOK[look]) return FEMALE_TO_MALE_LOOK[look];
  return look;
}

// ---------- Dialogue-First Context Analyzer ----------
const POLITE_F_RE = /(?:^|[\s។,!?«"])(?:(?:ចាស|ចា៎)(?:យាយ|តា|ពុក|ម៉ែ|ប៉ា|ម៉ាក់|បង|មីង|ពូ|លោក|អ្នក|អ៊ំ|អ៊ុំ|គ្រូ|(?![ក-៿]))|(?:នាងខ្ញុំ|ខ្ញុំស្រី|ប្អូនស្រី|ចៅស្រី|កូនស្រី)(?!របស់|ម្នាក់|គេ|គាត់|ឯង|(?:\s*(?:គាត់|គេ))))/;
const POLITE_M_RE = /(?:^|[\s។,!?«"])(?:(?:បាទ|ខ្ញុំបាទ)(?:យាយ|តា|ពុក|ម៉ែ|ប៉ា|ម៉ាក់|បង|មីង|ពូ|លោក|អ្នក|អ៊ំ|អ៊ុំ|គ្រូ|(?![ក-៿]))|(?:ប្អូនប្រុស|ចៅប្រុស|កូនប្រុស)(?!របស់|ម្នាក់|គេ|គាត់|ឯង|(?:\s*(?:គាត់|គេ))))/;

// Self-pronoun claims like "ម៉ាក់ថា..." / "ប៉ាប្រាប់..." / "មីងលក់..." / "ពូជួយ..."
const SELF_ROLE_F_RE = /(?:^|[\s។,!?])(?:ម៉ាក់|ម៉ែ|អ្នកម្តាយ|មីង|យាយ)(?:ថា|ប្រាប់|ចង់|នឹង|ទៅ|មក|សុំ|ធ្វើ|ជួយ|ឃើញ|អរគុណ|សូម|លក់|ទិញ|ស្រឡាញ់)/;
const SELF_ROLE_M_RE = /(?:^|[\s។,!?])(?:ប៉ា|ពុក|ឪពុក|ពូ|តា)(?!រា|រ៉ា|រាង|ចម្រៀង)(?:ថា|ប្រាប់|ចង់|នឹង|ទៅ|មក|សុំ|ធ្វើ|ជួយ|ឃើញ|អរគុណ|សូម|លក់|ទិញ|ស្រឡាញ់)/;

// Self-speech speaking TO an elder (strong signal speaker is younger / grandchild!)
const SPEAKS_TO_ELDER_RE = /(?:^|[\s។,!?])(?:ជំរាបសួរ|ជម្រាបសួរ|បាទ|ចាស|ចា៎|អរគុណ)\s*(?:លោក)?(?:តា|យាយ)(?!រា|រ៉ា|រាង|ចម្រៀង|សម្តែង|កែវ|ប៉ែ)(?:អើយ|ឯង|ផង|ទៅ|ណា|(?![ក-៿]))|(?:^|[\s។,!?])(?:លោកតា|លោកយាយ|តាអើយ|យាយអើយ|តាៗ|យាយៗ)|(?:^|[\s។,!?])ចៅ(?:នឹង|សូម|បាន|ចង់|ឃើញ|យល់|ជួយ|ទៅ|មក|អត់|មិន|សុំ|ខ្ញុំ)/;
// Self-speech speaking TO a parent (strong signal speaker is a child/young adult!)
const SPEAKS_TO_PARENT_RE = /(?:^|[\s។,!?])(?:បាទ|ចាស|ចា៎|ជំរាបសួរ|ជម្រាបសួរ|អរគុណ)\s*(?:ពុក|ម៉ែ|ប៉ា|ម៉ាក់|ឪពុក|ម្តាយ)|(?:^|[\s។,!?])(?:ម៉ាក់ៗ|ប៉ាៗ|ម៉ែអើយ|ពុកអើយ)|(?:^|[\s។,!?])កូន(?:ឃ្លាន|ចង់|ទៅ|មក|សុំ|សូម|អត់|មិន|នឹង|ជួយ|រៀន)/;
// Self-speech acting AS an elder (strong signal speaker IS grandpa/grandma!)
const SPEAKS_AS_ELDER_RE = /(?:^|[\s។,!?])ចៅ(?:អើយ|សម្លាញ់|តូច|ឯង|ប្រុស|ស្រី|ៗ|មក|ទៅ|ជួយ|កុំ|ស្តាប់)|(?:^|[\s។,!?])(?:តា|យាយ)(?!រា|រ៉ា|រាង)(?:ចាស់|អាយុ|ធ្លាប់|ថា|ប្រាប់|សូម|ចង់|ឃើញ|មិន|អត់|មាន|នឹង)|(?:មកជិត|ជួយ|ស្តាប់)(?:លោក)?(?:តា|យាយ)(?!រា|រ៉ា)(?:(?![ក-៿])|ផង|មក|ទៅ)/;
// Self-speech acting AS a parent (adult, not child)
const SPEAKS_AS_PARENT_RE = /(?:^|[\s។,!?])កូន(?:អើយ|សម្លាញ់|ឯង|តូច|ប្រុស|ស្រី|ៗ|កុំ|ទៅ|មក|ស្តាប់|ឈប់|ញ៉ាំ)|(?:^|[\s។,!?])(?:ពុក|ម៉ែ|ប៉ា|ម៉ាក់)(?:ថា|ប្រាប់|ចង់|នឹង|ទៅ|មក|សុំ|ធ្វើ)/;

const ROLE_CLAIM_MAP = [
  [/(?:ខ្ញុំ|ចៅ|កូន|ប្អូន|បង)(?:គឺ)?ជា\s*(?:តារាចម្រៀង|អ្នកចម្រៀង|តារា)/, 'singer'],
  [/(?:ខ្ញុំ|បង|លោក|អ្នក)(?:គឺ)?ជា\s*(?:គ្រូពេទ្យ|វេជ្ជបណ្ឌិត)/, 'doctor'],
  [/(?:ខ្ញុំ|បង)(?:គឺ)?ជា\s*(?:លោកគ្រូ|អ្នកគ្រូ|គ្រូបង្រៀន)/, 'teacher'],
  [/(?:ខ្ញុំ|បង|ពូ)(?:គឺ)?ជា\s*(?:កសិករ|អ្នកស្រែ)/, 'farmer'],
  [/(?:ខ្ញុំ|បង)(?:គឺ)?ជា\s*(?:ប៉ូលិស|នគរបាល)/, 'police'],
  [/(?:ខ្ញុំ|ចៅ|កូន)(?:គឺ)?ជា\s*(?:សិស្ស|កូនសិស្ស)/, 'student'],
];

// allBeats: [{ who, name, text, isDialogue }]
export function analyzeDialogueForCharacter({ name = '', role = null, beats = [] }) {
  const ownLines = [];
  const otherLines = [];
  const nameClean = String(name || '').trim();
  const isSelf = b => (role && b.who === role) || (nameClean && b.name === nameClean && b.isDialogue !== false);

  for (const b of beats) {
    const txt = String(b?.text || b?.km || '').trim();
    if (!txt) continue;
    if (isSelf(b)) ownLines.push(txt);
    else if (b.isDialogue !== false || (nameClean && txt.includes(nameClean))) otherLines.push(txt);
  }

  const ownText = ownLines.join(' ។ ');
  const otherText = otherLines.join(' ។ ');
  let gender = null;
  let ageHint = null;
  let roleHint = null;
  let explicitAge = 0;
  let elderScore = 0;
  let youngScore = 0;
  let childScore = 0;
  let adultScore = 0;
  const reasons = [];

  // 0. Explicit numeric age near character's name or in self-speech ("អាយុ ៧ ឆ្នាំ", "អាយុ ៧២ ឆ្នាំ", "age 8")
  if (nameClean && nameClean.length >= 2) {
    const mNum = new RegExp(`${esc(nameClean)}[^។!?]{0,28}?(?:អាយុ|age[d]?)\\D{0,6}([០-៩\\d]{1,3})`, 'i').exec(otherText);
    if (mNum) explicitAge = khNum(mNum[1]);
  }
  if (!explicitAge) {
    const mSelf = /(?:ខ្ញុំ|ចៅ|កូន|បង|ប្អូន)[^។!?]{0,16}?អាយុ\D{0,6}([០-៩\d]{1,3})/.exec(ownText);
    if (mSelf) explicitAge = khNum(mSelf[1]);
  }

  // 1. Gender from character's own Khmer dialogue (highest accuracy!)
  const fHits = (ownText.match(new RegExp(POLITE_F_RE.source, 'g')) || []).length;
  const mHits = (ownText.match(new RegExp(POLITE_M_RE.source, 'g')) || []).length;
  if (fHits > mHits) { gender = 'f'; reasons.push('polite_f'); }
  else if (mHits > fHits) { gender = 'm'; reasons.push('polite_m'); }
  else {
    const sf = (ownText.match(new RegExp(SELF_ROLE_F_RE.source, 'g')) || []).length;
    const sm = (ownText.match(new RegExp(SELF_ROLE_M_RE.source, 'g')) || []).length;
    if (sf > sm) { gender = 'f'; reasons.push('self_role_f'); }
    else if (sm > sf) { gender = 'm'; reasons.push('self_role_m'); }
  }

  // 2. Age/kinship evidence from character's OWN spoken sentences
  if (SPEAKS_AS_ELDER_RE.test(ownText)) { elderScore += 3; reasons.push('speaks_as_elder'); }
  if (SPEAKS_TO_ELDER_RE.test(ownText)) { youngScore += 3; if (/ចៅ(?:នឹង|សូម|បាន|ចង់|ឃើញ|យល់|ជួយ|ទៅ|មក|អត់|មិន|សុំ|ខ្ញុំ)/.test(ownText)) childScore += 2; reasons.push('speaks_to_elder'); }
  if (SPEAKS_TO_PARENT_RE.test(ownText)) { youngScore += 3; if (/ម៉ាក់ៗ|ប៉ាៗ|កូន(?:ឃ្លាន|រៀន)/.test(ownText)) childScore += 2; reasons.push('speaks_to_parent'); }
  if (SPEAKS_AS_PARENT_RE.test(ownText)) { adultScore += 3; reasons.push('speaks_as_parent'); }

  // 3. Explicit role claim in own dialogue
  for (const [re, r] of ROLE_CLAIM_MAP) {
    if (re.test(ownText)) {
      roleHint = r;
      if (r === 'student') { youngScore += 3; childScore += 2; }
      else if (r === 'singer') youngScore += 1;
      else if (['doctor', 'teacher', 'farmer', 'police'].includes(r)) adultScore += 2;
      reasons.push(`role_${r}`);
      break;
    }
  }

  // 4. How OTHER characters / narration describe or address this character by name
  if (nameClean && nameClean.length >= 2) {
    const en = esc(nameClean);
    // Gender from narration / direct address
    if (!gender) {
      if (new RegExp(`(?:លោកយាយ|ជីដូន|យាយ|អ្នកមីង|មីង|អ៊ុំស្រី|អ៊ំស្រី|អ្នកស្រី|លោកស្រី|អ្នកគ្រូ|កញ្ញា|នាង)\\s*${en}`).test(otherText)
          || new RegExp(`(?:ស្ត្រី|ស្រ្តី|នារី|ក្មេងស្រី|កូនស្រី|យុវតី)(?:ម្នាក់)?\\s*(?:ឈ្មោះ)?\\s*${en}`).test(otherText)
          || new RegExp(`${en}\\s*(?:គឺ)?ជា\\s*(?:ស្ត្រី|ស្រ្តី|នារី|ក្មេងស្រី|កូនស្រី|យុវតី|ម្តាយ|ម្ដាយ|ប្រពន្ធ|ភរិយា|ក្រមុំ)`).test(otherText)) {
        gender = 'f'; reasons.push('described_f');
      } else if (new RegExp(`(?:លោកតា|ជីតា|លោកពូ|ពូ|អ៊ុំប្រុស|អ៊ំប្រុស|លោកគ្រូ|លោក)\\s*${en}`).test(otherText)
          || new RegExp(`(?:បុរស|ក្មេងប្រុស|កូនប្រុស|យុវជន)(?:ម្នាក់)?\\s*(?:ឈ្មោះ)?\\s*${en}`).test(otherText)
          || new RegExp(`${en}\\s*(?:គឺ)?ជា\\s*(?:បុរស|ក្មេងប្រុស|កូនប្រុស|យុវជន|ឪពុក|ប្តី|ស្វាមី|កំលោះ)`).test(otherText)) {
        gender = 'm'; reasons.push('described_m');
      }
    }

    // Age cues from narration / direct address
    if (new RegExp(`(?:លោកតា|ជីតា)\\s*${en}|(?:^|[\\s។,!?])តា\\s*${en}(?![ក-៿])`).test(otherText) && isRealKhmerTitle('តា', 'តា' + nameClean)) {
      elderScore += 2; reasons.push('called_ta');
    }
    if (new RegExp(`(?:លោកយាយ|ជីដូន|យាយ)\\s*${en}`).test(otherText)) {
      elderScore += 2; gender ||= 'f'; reasons.push('called_yeay');
    }
    if (new RegExp(`(?:ចៅ|កូន|ប្អូន|អា)\\s*${en}`).test(otherText)) {
      youngScore += 2; reasons.push('called_young');
    }
    if (new RegExp(`(?:បង|ពូ|មីង|អ៊ុំ|អ៊ំ)\\s*${en}`).test(otherText)) {
      adultScore += 2; reasons.push('called_adult');
    }
    if (new RegExp(`${en}\\s*(?:គឺ)?ជា\\s*(?:តារាចម្រៀង|អ្នកចម្រៀង|តារា)`).test(otherText)) {
      roleHint ||= 'singer'; youngScore += 1; reasons.push('described_singer');
    }
    if (new RegExp(`${en}\\s*(?:គឺ)?ជា\\s*(?:ក្មេង|កុមារ|កូនតូច|សិស្ស|ចៅ)|(?:ក្មេង|កុមារ)(?:ប្រុស|ស្រី)?(?:តូច)?(?:ម្នាក់)?\\s*ឈ្មោះ\\s*${en}`).test(otherText)) {
      youngScore += 3; childScore += 3; reasons.push('described_child');
    }
    if (new RegExp(`${en}\\s*(?:គឺ)?ជា\\s*(?:យុវជន|យុវតី|និស្សិត|កំលោះ|ក្រមុំ)`).test(otherText)) {
      youngScore += 3; reasons.push('described_young');
    }
    if (new RegExp(`${en}\\s*(?:គឺ)?ជា\\s*(?:ម្តាយ|ម្ដាយ|ឪពុក|ប្តី|ប្រពន្ធ|មនុស្សធំ|បុរស(?!ចាស់|ចំណាស់)|ស្ត្រី(?!ចាស់|ចំណាស់)|ស្រ្តី(?!ចាស់|ចំណាស់)|នារី|គ្រូពេទ្យ|គ្រូបង្រៀន|ប៉ូលិស|អ្នកលក់|កសិករ)`).test(otherText)) {
      adultScore += 3; reasons.push('described_adult');
    }
    if (new RegExp(`${en}\\s*(?:គឺ)?ជា\\s*(?:លោកតា|លោកយាយ|មនុស្សចាស់|បុរសចាស់|ស្ត្រីចាស់|ព្រឹទ្ធាចារ្យ)|${en}[^។!?]{0,18}(?:សក់ស្កូវ|ឈើច្រត់|វ័យចំណាស់)`).test(otherText)) {
      elderScore += 3; reasons.push('described_elder');
    }
  }

  // Decide strongest age group (explicit numeric age wins first!)
  if (explicitAge > 0) {
    ageHint = explicitAge >= 55 ? 'elder' : explicitAge >= 25 ? 'adult' : explicitAge >= 13 ? 'young' : 'child';
    reasons.push(`explicit_age:${explicitAge}`);
  } else if (elderScore >= 2 && elderScore > youngScore && elderScore >= adultScore) {
    ageHint = 'elder';
  } else if (youngScore >= 2 && youngScore > elderScore && youngScore >= adultScore) {
    ageHint = childScore >= 2 || roleHint === 'student' || ownText.includes('ម៉ាក់ៗ') || ownText.includes('ប៉ាៗ') ? 'child' : 'young';
  } else if (adultScore >= 2 && adultScore > elderScore && adultScore > youngScore) {
    ageHint = 'adult';
  }

  return {
    gender,
    ageHint,
    roleHint,
    explicitAge,
    elderScore,
    youngScore,
    childScore,
    adultScore,
    reasons,
  };
}
