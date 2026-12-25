// Single-Voice Technical & Foreign Term Trainer for Khmer TTS.
// Keeps ONE unified character voice (zero jarring two-voice switching!) by:
//   1. `normalizeTechTermsForTts()` — cleans glued Khmer+English tokens & shorthand (for Gemini's native bilingual voice)
//   2. `transliterateTechToKhmerPhonetics()` — converts technical English words, brands, apps, units & unknown acronyms
//      into crisp, natural Cambodian Khmer phonetic spellings read smoothly by Microsoft km-KH-SreymomNeural / PisethNeural
//      and Google tl=km in the exact same single character voice!
import { numberToKhmerWords } from './khmer-tts-normalizer.js';

const TECH_REPLACEMENTS = [
  [/\bQR\s*-?\s*codes?\b/gi, 'QR Code'],
  [/\bQR\s*-?\s*pay\b/gi, 'QR Pay'],
  [/\bWi\s*-?\s*Fi\b/gi, 'Wi-Fi'],
  [/\be-?\s*mails?\b/gi, 'Email'],
  [/\be-?\s*commerce\b/gi, 'E-commerce'],
  [/\bi\s*phones?\b/gi, 'iPhone'],
  [/\bi\s*pads?\b/gi, 'iPad'],
  [/\byou\s*tube\b/gi, 'YouTube'],
  [/\btik\s*tok\b/gi, 'TikTok'],
  [/\bface\s*book\b/gi, 'Facebook'],
  [/\bchat\s*gpt\b/gi, 'ChatGPT'],
  [/\bopen\s*ai\b/gi, 'OpenAI'],
  [/\bpower\s*point\b/gi, 'PowerPoint'],
  [/\bcap\s*cut\b/gi, 'CapCut'],
  [/\bjava\s*script\b/gi, 'JavaScript'],
  [/\bnode\.?js\b/gi, 'Node JS'],
  [/\bFB\b/g, 'Facebook'],
  [/\bIG\b/g, 'Instagram'],
  [/\bYT\b/g, 'YouTube'],
  [/\bTG\b/g, 'Telegram'],
];

// Multi-word technical phrases first (longest-first match!) -> natural Cambodian Khmer pronunciation
const PHRASE_PHONETICS = [
  ['qr code', 'ឃ្យូអរកូដ'],
  ['qr pay', 'ឃ្យូអរផេ'],
  ['full hd', 'ហ្វូលអេចឌី'],
  ['power bank', 'ផៅវ័រប៊ែង'],
  ['node js', 'ណូតជេអេស'],
  ['social media', 'សូសលមីឌៀ'],
  ['online shop', 'អនឡាញសប'],
  ['live stream', 'ឡាយស្រ្តីម'],
  ['credit card', 'ក្រេឌីតកាត'],
  ['smart phone', 'ស្មាតហ្វូន'],
  ['smartphone', 'ស្មាតហ្វូន'],
  ['google map', 'ហ្គូហ្គលម៉េប'],
  ['google maps', 'ហ្គូហ្គលម៉េប'],
  ['digital marketing', 'ឌីជីថលម៉ាឃីតធីង'],
  ['machine learning', 'ម៉ាស៊ីនលឺននីង'],
  ['call to action', 'ខលធូអែកសិន'],
  ['cash back', 'ខាសប៊ែក'],
  ['wi-fi', 'វ៉ាយហ្វាយ'],
  ['e-commerce', 'អ៊ីខមមើស'],
  ['e-mail', 'អ៊ីមែល'],
];

// Single-word technical lexicon -> crisp Cambodian Khmer phonetic spelling
const WORD_PHONETICS = {
  // Core acronyms & tech terms
  ai: 'អេអាយ', qr: 'ឃ្យូអរ', wifi: 'វ៉ាយហ្វាយ', api: 'អេភីអាយ', gps: 'ជីភីអេស',
  pdf: 'ភីឌីអេហ្វ', usb: 'យូអេសប៊ី', url: 'យូអរអិល', otp: 'អូធីភី', sms: 'អេសអិមអេស',
  atm: 'អេធីអិម', cctv: 'ស៊ីស៊ីធីវី', led: 'អិលអ៊ីឌី', lcd: 'អិលស៊ីឌី', hdmi: 'អេចឌីអិមអាយ',
  vpn: 'វីភីអិន', cpu: 'ស៊ីភីយូ', gpu: 'ជីភីយូ', ram: 'រ៉េម', ssd: 'អេសអេសឌី',
  hdd: 'អេចឌីឌី', pc: 'ភីស៊ី', it: 'អាយធី', hr: 'អេចអរ', ceo: 'ស៊ីអ៊ីអូ',
  cfo: 'ស៊ីអេហ្វអូ', vip: 'វីអាយភី', kpi: 'ខេភីអាយ', roi: 'អរអូអាយ', seo: 'អេសអ៊ីអូ',
  pos: 'ភីអូអេស', crm: 'ស៊ីអរអិម', id: 'អាយឌី', pin: 'ភីន', ui: 'យូអាយ',
  ux: 'យូអិច', html: 'អេចធីអិមអិល', css: 'ស៊ីអេសអេស', sql: 'អេសឃ្យូអិល', js: 'ជេអេស',
  '2d': 'ធូឌី', '3d': 'ស្រ៊ីឌី', '4g': 'ហ្វ័រជី', '5g': 'ហ្វាយជី', '4k': 'ហ្វ័រខេ',
  '8k': 'អេតខេ', hd: 'អេចឌី', mp3: 'អិមភីស្រ៊ី', mp4: 'អិមភីហ្វ័រ', png: 'ភីអិនជី',
  jpg: 'ជេភីជី', jpeg: 'ជេភីជី', gif: 'ជីហ្វ', svg: 'អេសវីជី', gb: 'ជីហ្គាបៃ',
  mb: 'មេហ្គាបៃ', tb: 'តេរ៉ាបៃ', kb: 'គីឡូបៃ', aba: 'អេប៊ីអេ', acleda: 'អេស៊ីលីដា',
  faq: 'អេហ្វអេឃ្យូ', cta: 'ស៊ីធីអេ', diy: 'ឌីអាយវ៉ាយ', kol: 'ខេអូអិល', mc: 'អិមស៊ី',
  dj: 'ឌីជេ', tv: 'ធីវី', fm: 'អេហ្វអិម', am: 'អេអិម', ok: 'អូខេ', okay: 'អូខេ', vs: 'វីអេស',
  // Platforms, apps, brands
  facebook: 'ហ្វេសប៊ុក', tiktok: 'ទីកតុក', youtube: 'យូធូប', instagram: 'អ៊ីនស្តាក្រាម',
  telegram: 'តេឡេក្រាម', messenger: 'មេសេនជើ', whatsapp: 'វ៉ាត់ស៍អាប់', wechat: 'វីឆាត',
  google: 'ហ្គូហ្គល', chrome: 'ក្រូម', chatgpt: 'ឆាតជីភីធី', openai: 'អូផិនអេអាយ',
  gemini: 'ជេមីនី', claude: 'ក្លូដ', iphone: 'អាយហ្វូន', ipad: 'អាយផែដ', macbook: 'ម៉ាក់ប៊ុក',
  android: 'អេនដ្រយ', windows: 'វីនដូ', samsung: 'សាមសុង', bluetooth: 'ប្ល៊ូធូស',
  canva: 'ខេនវ៉ា', capcut: 'ខេបខាត់', photoshop: 'ហ្វូតូសប', excel: 'អិចសែល',
  word: 'វើដ', powerpoint: 'ផៅវ័រផញ', python: 'ផាយថុន', javascript: 'ចាវ៉ាស្គ្រីប',
  twenty4: 'ធ្វិនធីហ្វ័រ',
  // Everyday tech & social-media loanwords
  internet: 'អ៊ីនធឺណិត', online: 'អនឡាញ', offline: 'អហ្វឡាញ', email: 'អ៊ីមែល', gmail: 'ជីមែល',
  website: 'វេបសាយ', web: 'វេប', app: 'អែប', application: 'អែបភ្លីខេសិន', link: 'លីង',
  login: 'ឡុកអ៊ីន', logout: 'ឡុកអៅ', password: 'ផាសវើដ', account: 'អាខោន', profile: 'ប្រូហ្វាល',
  download: 'ដោនឡូត', upload: 'អាប់ឡូត', update: 'អាប់ដេត', upgrade: 'អាប់ហ្គ្រេត',
  live: 'ឡាយ', video: 'វីដេអូ', videos: 'វីដេអូ', audio: 'អូឌីអូ', photo: 'ហ្វូតូ',
  camera: 'កាមេរ៉ា', zoom: 'ហ្ស៊ូម', scan: 'ស្កេន', code: 'កូដ', share: 'ស៊ែរ',
  like: 'ឡាច', comment: 'ខមិន', follow: 'ហ្វូឡូ', subscribe: 'សាប់ស្ក្រាយ', post: 'ផុស',
  page: 'ផេក', reel: 'រីល', reels: 'រីល', story: 'ស្តូរី', trend: 'ត្រេន', trending: 'ត្រេនឌីង',
  viral: 'វ៉ាយរ៉ល', content: 'ខុនថិន', hashtag: 'ហាសថែក', caption: 'ខេបសិន', thumbnail: 'ថាំនេល',
  script: 'ស្គ្រីប', export: 'អិចស្ពត', import: 'អ៊ីមផត', server: 'សឺវើ', cloud: 'ក្លោដ',
  database: 'ដាតាបេស', backup: 'ប៊ែកអាប់', cache: 'ខេស', token: 'ថូខិន', quota: 'កូតា',
  pro: 'ប្រូ', plus: 'ផ្លាស', max: 'ម៉ាក់', mini: 'មីនី', ultra: 'អ៊ុលត្រា', air: 'អ៊ែរ',
  smart: 'ស្មាត', startup: 'ស្តាតអាប់', marketing: 'ម៉ាឃីតធីង', digital: 'ឌីជីថល',
  brand: 'ប្រេន', logo: 'ឡូហ្គោ', banner: 'ប៊ែនណឺ', sponsor: 'ស្ប៉ុនស័រ', poster: 'ផូស្ទ័រ',
  design: 'ឌីហ្សាញ', budget: 'បាត់ជេត', deadline: 'ដេតឡាញ', checklist: 'ឆែកលីស',
  review: 'រីវ្យូ', tip: 'ធីប', tips: 'ធីប', skill: 'ស្គីល', goal: 'ហ្គោល', plan: 'ផ្លែន',
  team: 'ធីម', shop: 'សប', store: 'ស្ត័រ', delivery: 'ដេលីវើរី', service: 'សឺវីស',
  system: 'ស៊ីស្ទឹម', data: 'ដាតា', file: 'ហ្វាល', folder: 'ហ្វូលដឺ', setting: 'សេតធីង',
  settings: 'សេតធីង', menu: 'ម៉ឺនុយ', button: 'ប៊ូតុង', click: 'ឃ្លីក', error: 'អឺរ៉័រ',
  bug: 'បាក់', fix: 'ហ្វិក', free: 'ហ្វ្រី', discount: 'ឌីសខោន', cashback: 'ខាសប៊ែក',
  hook: 'ហ៊ុក', series: 'ស៊េរី', episode: 'អេភីសូត', studio: 'ស្ទូឌីយោ', animator: 'អានីមេទ័រ',
  khmer: 'ខ្មែរ', english: 'អង់គ្លេស', crypto: 'គ្រីបតូ', blockchain: 'ប្លុកឆេន',
  auto: 'អូតូ', robot: 'រ៉ូបូត', drone: 'ដ្រូន', game: 'ហ្គេម', gaming: 'ហ្គេមមីង',
  laptop: 'ឡេបថប', notebook: 'ណូតប៊ុក', microphone: 'ម៉ៃក្រូហ្វូន', mic: 'ម៉ៃ',
  headset: 'ហេតសេត', headphone: 'ហេតហ្វូន', charger: 'ឆាចជឺ', battery: 'បាត់តឺរី',
  podcast: 'ផតខាស', blog: 'ប្លុក', vlog: 'វ្លុក', quiz: 'ឃ្វីស', focus: 'ហ្វូខាស',
  habit: 'ហាប៊ីត', mindset: 'ម៉ាញសេត', stress: 'ស្ត្រេស', energy: 'អេនើជី',
  dopamine: 'ដូប៉ាមីន', cortisol: 'ករទីសូល', melatonin: 'មេឡាតូនីន',
  vitamin: 'វីតាមីន', protein: 'ប្រូតេអ៊ីន', cafe: 'កាហ្វេ', coffee: 'កាហ្វេ',
  pay: 'ផេ', bank: 'ប៊ែង', card: 'កាត', bot: 'បត', chat: 'ឆាត',
  // Common Khmer story character names written in Latin
  pisey: 'ពិសី', piseth: 'ពិសិដ្ឋ', virak: 'វីរៈ', dara: 'ដារ៉ា', bopha: 'បុប្ផា',
  sophea: 'សុភា', socheata: 'សុជាតា', thida: 'ធីតា', maly: 'ម៉ាលី', lina: 'លីណា',
  chantha: 'ចន្ថា', visal: 'វិសាល', sokha: 'សុខា', samnang: 'សំណាង',
};

// Khmer phonetic letter names for any UNKNOWN all-caps acronym (e.g. NGO, USA, SDK, DNS, SSL, HTTP, CLI)
const LETTER_KM = {
  A: 'អេ', B: 'ប៊ី', C: 'ស៊ី', D: 'ឌី', E: 'អ៊ី', F: 'អេហ្វ', G: 'ជី', H: 'អេច',
  I: 'អាយ', J: 'ជេ', K: 'ខេ', L: 'អិល', M: 'អិម', N: 'អិន', O: 'អូ', P: 'ភី',
  Q: 'ឃ្យូ', R: 'អរ', S: 'អេស', T: 'ធី', U: 'យូ', V: 'វី', W: 'ដាប់ប៊លយូ',
  X: 'អិច', Y: 'វ៉ាយ', Z: 'ហ្សិត',
};

export function normalizeTechTermsForTts(raw) {
  let s = String(raw || '');
  if (!s) return '';
  s = s.replace(/([\u1780-\u17FF])([A-Za-z])/g, '$1 $2');
  s = s.replace(/([A-Za-z0-9])([\u1780-\u17FF])/g, '$1 $2');
  for (const [re, rep] of TECH_REPLACEMENTS) s = s.replace(re, rep);
  s = s.replace(/([\u1780-\u17FF])(\d+(?:[GgKkDdPp]|Mbps|Gbps|Hz|kHz|MHz|GHz|GB|MB|TB)\b)/g, '$1 $2');
  return s.replace(/[ \t]{2,}/g, ' ').trim();
}

// Convert ALL technical English words, brands, acronyms & model numbers inside a Khmer sentence
// into natural Khmer phonetic spellings so ONE single character voice speaks the entire sentence seamlessly!
export function transliterateTechToKhmerPhonetics(raw) {
  let s = normalizeTechTermsForTts(raw);
  if (!s || !/[A-Za-z]/.test(s)) return s;

  // 1. Multi-word technical phrases first ("QR Code" -> "ឃ្យូអរកូដ", "Power Bank" -> "ផៅវ័រប៊ែង")
  for (const [phrase, km] of PHRASE_PHONETICS) {
    const esc = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp(`(?<![A-Za-z])${esc}(?![A-Za-z])`, 'gi'), ` ${km} `);
  }

  // 2. Model/tech tokens (e.g. "2D", "3D", "4G", "5G", "4K", "8K", "MP3", "MP4", "1080p") + known tech words
  s = s.replace(/(?<![A-Za-z0-9])([A-Za-z0-9]+)(?![A-Za-z0-9])/g, (tok) => {
    const low = tok.toLowerCase();
    if (WORD_PHONETICS[low]) return WORD_PHONETICS[low];
    // Video resolution like "1080p", "720p"
    const resM = /^(\d{3,4})p$/i.exec(tok);
    if (resM) return `${numberToKhmerWords(resM[1])}ភី`;
    // Standalone pure digits left beside English brand (e.g. "iPhone 16 Pro" -> "អាយហ្វូន ដប់ប្រាំមួយ ប្រូ")
    if (/^\d+$/.test(tok)) return numberToKhmerWords(tok);
    // Unknown short ALL-CAPS acronyms (2-5 chars, e.g. NGO, USA, HTTP, SSL, DNS, CLI, SDK) -> letter-by-letter Khmer
    if (/^[A-Z]{2,5}$/.test(tok)) {
      return [...tok].map(ch => LETTER_KM[ch] || ch).join('');
    }
    return tok;
  });

  // Tidy spacing around Khmer words and punctuation
  s = s.replace(/\s+([។!?.,;])/g, '$1');
  return s.replace(/[ \t]{2,}/g, ' ').trim();
}
