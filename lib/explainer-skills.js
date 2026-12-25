// Additive backend for Short Explainer Video Skills:
//   1. `midnight`    -> .agents/skills/khmer-midnight-explainer-video/SKILL.md
//   2. `cartoon_web` -> .agents/skills/khmer-cartoon-explainer-web/SKILL.md
// Reuses existing 2D Animation characters (`LOOKS`), locations (`PLACES`), rigs, Gemini AI Studio voices,
// captions, and MP4 export — only changing story structure & visual presentation overlay!
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOOKS, PLACES } from '../public/js/catalog.js';
import { dbGetKv, dbSetKv } from './shared-db.js';
import { generateFreeAiStory, normalizeStoryJson } from './free-ai-story.js';
import { storyGate } from './perf-scale.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SKILLS_ROOT = path.join(ROOT, '.agents', 'skills');

const KV_HIST = {
  midnight: 'explainer_history:midnight',
  cartoon_web: 'explainer_history:cartoon_web',
};

const SKILL_DEFS = {
  midnight: {
    id: 'midnight',
    folder: 'khmer-midnight-explainer-video',
    name: '🌙 Midnight Explainer',
    subtitle: 'ទម្លាប់ · ដំណេក · ចិត្តវិទ្យា (ពន្លឺត្រជាក់ ↔ ក្តៅ)',
    defaultPlace: 'bedroom',
    defaultLook: 'boy',
    defaultFriendLook: 'girl',
  },
  cartoon_web: {
    id: 'cartoon_web',
    folder: 'khmer-cartoon-explainer-web',
    name: '📐 Cartoon Web Explainer',
    subtitle: 'Grid ពណ៌ខៀវ · កាតអណ្តែត · Smartphone & ជញ្ជីងប្រៀបធៀប',
    defaultPlace: 'office',
    defaultLook: 'office',
    defaultFriendLook: 'officef',
  },
};

export const MIDNIGHT_TOPICS = [
  {
    id: 'insomnia_phone',
    topic: 'ហេតុអ្វីងងុយគេងពេញមួយថ្ងៃ តែបិទភ្នែកយប់វិញភ្លឺស្វាង?',
    hook: 'ងងុយពេញថ្ងៃ តែយប់វិញភ្ញាក់?',
    r1: ['ទី ១៖ ខួរក្បាលគិតថាមិនទាន់មានសុវត្ថិភាព', 'ពេលថ្ងៃយើងរវល់ តែពេលយប់ស្ងាត់ គំនិត និង Cortisol កើនឡើងភ្លាមៗ។'],
    r2: ['ទី ២៖ ពន្លឺខៀវពីអេក្រង់ទូរស័ព្ទ', 'វាបោកខួរក្បាលថាជាពេលថ្ងៃ ធ្វើឲ្យរាងកាយបញ្ឈប់ការផលិត Melatonin។'],
    r3: ['ទី ៣៖ ទម្លាប់គិតរឿងថ្ងៃស្អែកលើគ្រែ', 'ខួរក្បាលចាប់ផ្តើមភ្ជាប់គ្រែគេងជាមួយការព្រួយបារម្ភ មិនមែនការសម្រាកទេ។'],
    fix1: 'ដាក់ទូរស័ព្ទទុកឆ្ងាយពីគ្រែ ៣០ នាទីមុនពេលគេង។',
    fix2: 'កត់រឿងដែលបារម្ភដាក់សៀវភៅលើតុ ដើម្បីឲ្យខួរក្បាលស្ងប់ចិត្ត។',
    place: 'bedroom',
  },
  {
    id: 'procrastination',
    topic: 'ហេតុអ្វីយើងដឹងថាការងារសំខាន់ តែនៅតែពន្យារពេល?',
    hook: 'ដឹងថាសំខាន់ តែនៅតែពន្យារ?',
    r1: ['ទី ១៖ ខួរក្បាលមិនខ្ជិលទេ តែខ្លាចពិបាក', 'ការងារធំពេកធ្វើឲ្យខួរក្បាលមានអារម្មណ៍តានតឹង និងចង់រត់គេច។'],
    r2: ['ទី ២៖ ទូរស័ព្ទផ្តល់ Dopamine លឿនជាង', 'ការអូសវីដេអូខ្លីៗផ្តល់ភាពរីករាយភ្លាមៗ ទើបយើងពិបាកចាប់ផ្តើមការងារ។'],
    r3: ['ទី ៣៖ រង់ចាំអារម្មណ៍ «ចង់ធ្វើ»', 'តាមពិត សកម្មភាពតូចៗទេ ដែលបង្កើតកម្លាំងចិត្ត មិនមែនរង់ចាំទេ។'],
    fix1: 'បំបែកការងារធំឲ្យតូច ហើយចាប់ផ្តើមធ្វើត្រឹម ២ នាទីដំបូងសិន។',
    fix2: 'បិទ Notification លើទូរស័ព្ទ និងដាក់ឆ្ងាយពីដៃពេលធ្វើការ។',
    place: 'home',
  },
  {
    id: 'overthinking',
    topic: 'ហេតុអ្វីម៉ោង ២ យប់ ខួរក្បាលចូលចិត្តរំលឹកកំហុសចាស់ៗ?',
    hook: 'ម៉ោង ២ យប់ នឹកឃើញកំហុសចាស់?',
    r1: ['ទី ១៖ គ្មានសំឡេងរំខានពីជុំវិញ', 'ពេលយប់ស្ងាត់ អ្វីដែលយើងមិនទាន់ដោះស្រាយពេលថ្ងៃ ក៏ផុសឡើងទាំងអស់។'],
    r2: ['ទី ២៖ កម្រិត Cortisol និងភាពហត់នឿយ', 'ពេលរាងកាយអស់កម្លាំង ការវិភាគហេតុផលធ្លាក់ចុះ តែការភ័យព្រួយកើនឡើង។'],
    r3: ['ទី ៣៖ Negativity Bias របស់ខួរក្បាល', 'វាព្យាយាមរំលឹកកំហុសចាស់ៗ ព្រោះគិតថាជាវិធីការពារយើងថ្ងៃក្រោយ។'],
    fix1: 'ប្រាប់ខ្លួនឯងថា «កំហុសនោះកន្លងផុតហើយ យើងអាចរៀនពីវាបាន»។',
    fix2: 'ដកដង្ហើមវែងៗ ៤ វិនាទី ទប់ ៤ វិនាទី រួចបញ្ចេញយឺតៗ ៦ វិនាទី។',
    place: 'bedroom',
  },
  {
    id: 'morning_tired',
    topic: 'ហេតុអ្វីគេងគ្រប់ ៨ ម៉ោងហើយ ភ្ញាក់មកនៅតែហត់?',
    hook: 'គេង ៨ ម៉ោង តែនៅតែហត់?',
    r1: ['ទី ១៖ ភ្ញាក់ចំវគ្គគេងជ្រៅ (Sleep Cycle)', 'បើនាឡិការោទ៍ចំពេលគេងជ្រៅ ខួរក្បាលនឹងងងុយវិលមុខពេញព្រឹក។'],
    r2: ['ទី ២៖ ខ្វះពន្លឺព្រះអាទិត្យពេលព្រឹក', 'បន្ទប់ងងឹតពេកធ្វើឲ្យរាងកាយមិនទាន់ដឹងថាដល់ពេលភ្ញាក់នៅឡើយ។'],
    r3: ['ទី ៣៖ បើកទូរស័ព្ទភ្លាមពេលភ្ញាក់', 'ខួរក្បាលទទួលព័ត៌មានច្រើនពេកមុនពេលរាងកាយបានផឹកទឹក និងដកដង្ហើមស្រួល។'],
    fix1: 'ផឹកទឹកស្អាត ១ កែវភ្លាមក្រោយភ្ញាក់ពីគេង។',
    fix2: 'បើកវាំងននទទួលពន្លឺព្រឹក ៥–១០ នាទី ដើម្បីកំណត់នាឡិកាជីវសាស្ត្រ។',
    place: 'bedroom',
  },
  {
    id: 'short_focus',
    topic: 'ហេតុអ្វីមើលសៀវភៅបាន ៥ នាទី ចង់ចាប់ទូរស័ព្ទភ្លាម?',
    hook: 'អានបាន ៥ នាទី ចង់មើលទូរស័ព្ទ?',
    r1: ['ទី ១៖ ខួរក្បាលទម្លាប់នឹងល្បឿនលឿន', 'វីដេអូខ្លីៗផ្លាស់ប្តូររូបរាល់ ២ វិនាទី ធ្វើឲ្យការអានមានអារម្មណ៍យឺត។'],
    r2: ['ទី ២៖ ការជូនដំណឹង (Notification) លួចការផ្តោត', 'គ្រាន់តែឮសំឡេង «ទីង» ម្តង ខួរក្បាលត្រូវការពេលយូរដើម្បីផ្តោតវិញ។'],
    r3: ['ទី ៣៖ ភ្នែក និងខួរក្បាលហត់ដោយមិនដឹងខ្លួន', 'ការអានព័ត៌មានពេញមួយថ្ងៃធ្វើឲ្យថាមពលផ្តោតថយចុះ។'],
    fix1: 'ប្រើ Pomodoro ផ្តោត ២៥ នាទី សម្រាក ៥ នាទី ដោយទុកទូរស័ព្ទក្រៅភ្នែក។',
    fix2: 'ចាប់ផ្តើមអានត្រឹម ៣ ទំព័ររាល់ថ្ងៃ ដើម្បីហាត់ខួរក្បាលឲ្យស្ងប់ឡើងវិញ។',
    place: 'library',
  },
];

export const CARTOON_WEB_TOPICS = [
  {
    id: 'borrow_money',
    topic: 'រឿងលុយ $50 និង $500៖ ហេតុអ្វីខ្ចីលុយច្រើនធ្វើឲ្យបាត់មិត្តភាព?',
    hook: '$50 vs $500៖ កុំឲ្យលុយបំបែកមិត្ត!',
    cards: [
      { label: '$50 ✓', sub: 'ងាយសង · រក្សាមិត្ត', color: 'green' },
      { label: '$500 បន្ទាន់!', sub: 'ហានិភ័យខ្ពស់', color: 'red' },
      { label: '$20 សុំខ្ចីដែរ!', sub: 'ម្នាក់ៗមកជុំគ្នា', color: 'yellow' },
    ],
    phone: { title: 'សារជជែក', lines: ['បងអើយ! មាន $500 អត់?', 'ខ្ចី ១ អាទិត្យសង!'], stamp: 'SENT_50' },
    scale: { left: 'ទុកចិត្ត', leftWeight: 0.7, right: 'សន្យាមាត់', rightWeight: 0.35 },
    p1: ['ថ្ងៃនេះមិត្តម្នាក់ឆាតមកសុំខ្ចី $50 ព្រោះខ្វះលុយបន្ទាន់។', 'អ្នកក៏ជួយដោយចិត្តស្មោះ ហើយផ្ញើ -$50 SENT!'],
    p2: ['តែមួយសប្តាហ៍ក្រោយ មិត្តម្នាក់ទៀតមកសុំ $500 បន្ទាន់!', 'បើជួយមិនបាន អ្នកខឹង! បើជួយហើយមិនសង អ្នកខាតទាំងលុយទាំងមិត្ត!'],
    p3: ['គន្លឹះឆ្លាត៖ ឲ្យខ្ចីត្រឹមចំនួនដែលអ្នកអាចទទួលយកបានបើគេមិនសង។', 'បើលើសសមត្ថភាព ចូរនិយាយពាក្យ «ទេ» ដោយសុភាព និងរក្សាមិត្តភាពបានយូរ!'],
    place: 'cafe',
  },
  {
    id: 'impulse_buy',
    topic: 'ទិញរបស់តម្លៃ $20 តែប្រើបាន ១ ដង vs សន្សំ $20 រាល់សប្តាហ៍',
    hook: 'ទិញតាមចិត្ត vs សន្សំឆ្លាតវៃ!',
    cards: [
      { label: '-$20 ឥឡូវ!', sub: 'សប្បាយ ១០ នាទី', color: 'red' },
      { label: '+$1,040 / ឆ្នាំ', sub: 'សន្សំ $20/សប្តាហ៍', color: 'green' },
      { label: 'ច្បាប់ 48 ម៉ោង', sub: 'គិតសិនមុនទិញ!', color: 'cyan' },
    ],
    phone: { title: 'Flash Sale 70%', lines: ['បញ្ចុះតម្លៃថ្ងៃនេះតែប៉ុណ្ណោះ!', 'ទិញភ្លាម?'], stamp: 'NO_X' },
    scale: { left: 'ចង់បាន', leftWeight: 0.35, right: 'ចាំបាច់', rightWeight: 0.78 },
    p1: ['ឃើញ Flash Sale ៧០% នៅលើទូរស័ព្ទ ភ្លាមៗដៃចង់ចុចទិញហើយ!', 'តែ $20 ទេ... ម្តងៗមើលទៅតូចណាស់!'],
    p2: ['សាកគណនាទៅ៖ $20 ក្នុងមួយសប្តាហ៍ ស្មើ $1,040 ក្នុងមួយឆ្នាំ!', 'របស់ដែលទិញតាមអារម្មណ៍ ភាគច្រើនដេកចោលក្នុងទូ!'],
    p3: ['ប្រើច្បាប់ 48 ម៉ោង៖ រង់ចាំ ២ ថ្ងៃមុនចុចទិញ។', 'បើនៅតែចាំបាច់ សឹមទិញ! បើអត់ទេ រក្សាទុកចូលគណនីសន្សំ!'],
    place: 'office',
  },
  {
    id: 'wifi_focus',
    topic: 'ហេតុអ្វីអ៊ីនធឺណិតយឺតធ្វើឲ្យខឹង តែពេលលឿនបែរជាខាតពេល ៣ ម៉ោង?',
    hook: 'Wi-Fi ដាច់ ៥ នាទី vs អូស ៣ ម៉ោង!',
    cards: [
      { label: 'NO WI-FI!', sub: 'ភ័យ ៥ នាទី', color: 'red' },
      { label: '-3 ម៉ោង/ថ្ងៃ', sub: 'អូសអត់ដឹងខ្លួន', color: 'yellow' },
      { label: '✅ Deep Work', sub: 'ផ្តោត ៤៥ នាទី', color: 'green' },
    ],
    phone: { title: 'Screen Time', lines: ['ថ្ងៃនេះអ្នកប្រើ 5h 42m!', 'កើន 38% ពីម្សិលមិញ'], stamp: 'NO_X' },
    scale: { left: 'ព័ត៌មានឥតប្រយោជន៍', leftWeight: 0.4, right: 'ជំនាញថ្មី', rightWeight: 0.8 },
    p1: ['ពេល Wi-Fi ដាច់តែ ៥ នាទី យើងមានអារម្មណ៍ដូចជីវិតគាំងអ៊ីចឹង!', 'តែពេល Wi-Fi លឿនវិញ យើងអូសទូរស័ព្ទបាត់ពេល ៣ ម៉ោង!'],
    p2: ['Screen Time ប្រាប់ថា ៥ ម៉ោង ៤២ នាទីក្នុងមួយថ្ងៃ!', 'នោះស្មើនឹងជាង ២ ខែពេញក្នុងមួយឆ្នាំ!'],
    p3: ['សាកបិទ Wi-Fi លើទូរស័ព្ទ ៤៥ នាទីរាល់ថ្ងៃ ដើម្បីរៀនជំនាញថ្មី។', 'ពេលវេលារបស់អ្នកមានតម្លៃជាង Notification ទាំងអស់!'],
    place: 'office',
  },
  {
    id: 'time_vs_price',
    topic: 'គិតតម្លៃជា «ម៉ោងធ្វើការ» មុនពេលចំណាយប្រាក់',
    hook: 'គិតជាម៉ោងការងារ មុនចំណាយ!',
    cards: [
      { label: '$100 ទំនិញ', sub: 'មើលទៅឡូយ', color: 'yellow' },
      { label: '= 40 ម៉ោងធ្វើការ', sub: 'ញើសឈាម ១ សប្តាហ៍', color: 'red' },
      { label: 'ទិញដោយឆ្លាត', sub: 'សល់លុយ + ស្ងប់ចិត្ត', color: 'green' },
    ],
    phone: { title: 'សារការងារ', lines: ['កាហ្វេ/សម្លៀកបំពាក់ថ្មី $100', 'សួរខ្លួនឯង៖ សមនឹង ៤០ ម៉ោងទេ?'], stamp: 'SENT_50' },
    scale: { left: 'ម៉ោងធ្វើការ', leftWeight: 0.78, right: 'របស់ឡូយ', rightWeight: 0.32 },
    p1: ['ឃើញរបស់ថ្មីតម្លៃ $100 យើងគិតថា «មិនថ្លៃប៉ុន្មានទេ!»', 'តែបើគិតជាម៉ោងធ្វើការវិញ តើវាប៉ុន្មានថ្ងៃ?'],
    p2: ['បើរកបាន $2.50/ម៉ោង របស់នោះស្មើនឹង ៤០ ម៉ោងនៃជីវិតអ្នក!', 'ពោលគឺធ្វើការ ១ សប្តាហ៍ពេញ ដើម្បីទិញរបស់មួយមុខ!'],
    p3: ['លើកក្រោយមុនចំណាយ សួរខ្លួនឯងថា៖ តើវាសមនឹងម៉ោងការងារខ្ញុំទេ?', 'បើសម ចូរទិញដោយរីករាយ! បើមិនសម ចូរទុកឲ្យអនាគតអ្នក!'],
    place: 'city',
  },
];

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};
async function readBody(req, limit = 500_000) {
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > limit) throw new Error('Payload too large'); chunks.push(c); }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}
const hashKey = s => createHash('sha1').update(String(s || '').toLowerCase().replace(/\s+/g, '')).digest('hex').slice(0, 12);
const loadArr = k => { const v = dbGetKv(k); return Array.isArray(v) ? v : []; };
const hasFreeAiConfigured = () => {
  const c = dbGetKv('free_ai_story_config') || {};
  const d = dbGetKv('ai_assets_config') || {};
  return Boolean(
    c.geminiKey || d.geminiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY ||
    c.openrouterKey || process.env.OPENROUTER_API_KEY ||
    c.groqKey || process.env.GROQ_API_KEY ||
    c.githubKey || process.env.GITHUB_TOKEN ||
    (c.customModel && c.customBaseUrl)
  );
};

async function readSkillSummary(folder) {
  try {
    const raw = await readFile(path.join(SKILLS_ROOT, folder, 'SKILL.md'), 'utf8');
    const desc = (/^description:\s*(.+)$/m.exec(raw) || [])[1]?.trim() || '';
    return { installed: true, description: desc, bytes: Buffer.byteLength(raw, 'utf8') };
  } catch {
    return { installed: false, description: '', bytes: 0 };
  }
}

function recordHistory(skill, titleKm, topicKey) {
  const k = KV_HIST[skill] || KV_HIST.midnight;
  const list = loadArr(k);
  const sig = hashKey(topicKey || titleKm);
  if (!list.some(x => x.sig === sig)) {
    list.unshift({ sig, title_km: String(titleKm || '').slice(0, 90), at: Date.now() });
    if (list.length > 300) list.length = 300;
    dbSetKv(k, list);
  }
  return list.length;
}

function pickSafeLook(look, fallback) {
  return LOOKS.includes(look) ? look : fallback;
}
function pickSafePlace(place, fallback) {
  return Object.prototype.hasOwnProperty.call(PLACES, place) ? place : fallback;
}
const isFemaleLook = look => ['girl', 'girl2', 'kidf', 'woman', 'woman2', 'mother', 'grandma', 'grandma2', 'officef', 'doctorf', 'teacher', 'princess', 'singer', 'angelf', 'yakf', 'sportyf'].includes(look);

function buildProceduralMidnight({ topic = '', hook = '', characterLook = '', place = '', history = [] }) {
  const used = new Set(history.map(x => x.sig));
  const cleanTopic = String(topic || '').trim().slice(0, 120);
  let chosen = MIDNIGHT_TOPICS.find(t => cleanTopic && (t.topic.includes(cleanTopic) || cleanTopic.includes(t.id)))
    || MIDNIGHT_TOPICS.find(t => !used.has(hashKey(t.topic)))
    || MIDNIGHT_TOPICS[history.length % MIDNIGHT_TOPICS.length];

  const mainLook = pickSafeLook(characterLook, SKILL_DEFS.midnight.defaultLook);
  const fem = isFemaleLook(mainLook);
  const mainPlace = pickSafePlace(place, chosen.place || 'bedroom');
  const solPlace = ['bedroom', 'home', 'office', 'library', 'cafe'].includes(mainPlace) ? mainPlace : 'home';
  const epNo = history.length + 1;
  const topicText = cleanTopic || chosen.topic;
  const hookTitle = String(hook || chosen.hook || topicText).trim().slice(0, 44);
  const isCustom = Boolean(cleanTopic && cleanTopic !== chosen.topic);

  const r1 = isCustom ? ['ទី ១៖ ទម្លាប់ និងបរិស្ថានប្រចាំថ្ងៃ', `បញ្ហា «${cleanTopic}» ច្រើនកើតពីទម្លាប់តូចៗដែលយើងមិនសូវចាប់អារម្មណ៍។`] : chosen.r1;
  const r2 = isCustom ? ['ទី ២៖ អ័រម៉ូន និងសញ្ញាខួរក្បាល', 'ភាពតានតឹង និងពន្លឺអេក្រង់ធ្វើឲ្យខួរក្បាលប្រែប្រួលលំនឹងយ៉ាងលឿន។'] : chosen.r2;
  const r3 = isCustom ? ['ទី ៣៖ ការព្រួយបារម្ភលើសកម្រិត', 'កាន់តែព្យាយាមបង្ខំខ្លួនឯង ខួរក្បាលកាន់តែតានតឹង។'] : chosen.r3;
  const fix1 = isCustom ? 'ចាប់ផ្តើមកែទម្លាប់តូចមួយ ៣០ នាទីមុនពេលសម្រាក ឬមុនធ្វើការ។' : chosen.fix1;
  const fix2 = isCustom ? 'កត់ត្រាអ្វីដែលកំពុងបារម្ភដាក់សៀវភៅ ហើយដកដង្ហើមវែងៗឲ្យស្ងប់ចិត្ត។' : chosen.fix2;

  const raw = {
    title_km: isCustom ? `${cleanTopic.slice(0, 36)} (${epNo})` : chosen.topic,
    title_en: `Midnight Explainer #${epNo}`,
    cast: [{ role: 'h', name_km: fem ? 'សុភា' : 'វិសាល', name_en: fem ? 'Sophea' : 'Visal', gender: fem ? 'f' : 'm', look: mainLook }],
    scenes: [
      {
        title_km: 'ទាក់ទាញ ១០ វិនាទីដំបូង', title_en: 'Hook',
        place: 'office', time: 'day', weather: 'clear', mood: 'calm', cut: 'iris',
        actors: [{ role: 'h', x: 0 }], props: [{ name: 'computer', x: 0.65 }], growth_start: 0.5, growth_end: 0.5,
        beats: [
          { who: 'n', km: topicText, en: 'Daily relatable hook.', actions: [{ role: 'h', action: 'think', move_to: null, emotion: 'sad' }] },
          { who: 'h', km: 'ពេលថ្ងៃហត់សឹងសន្លប់ ចង់តែត្រឡប់មកសម្រាកលឿនៗ!', en: 'Exhausted all day!', actions: [{ role: 'h', action: 'sit', move_to: null, emotion: 'sad' }] },
        ],
      },
      {
        title_km: 'ចំណុចភ្ញាក់ផ្អើល (Twist)', title_en: 'Twist',
        place: mainPlace, time: 'night', weather: 'clear', mood: 'tense', cut: 'cut',
        actors: [{ role: 'h', x: 0 }], props: mainPlace === 'bedroom' ? [{ name: 'bed', x: 0.1 }, { name: 'lamp', x: -0.7 }] : [{ name: 'lamp', x: -0.65 }], growth_start: 0.5, growth_end: 0.5,
        beats: [
          { who: 'n', km: 'តែដល់ពេលយប់ងងឹត ខួរក្បាលបែរជាភ្លឺស្វាងដូចទើបផឹកកាហ្វេ!', en: 'Wide awake at night!', actions: [{ role: 'h', action: 'shock', move_to: null, emotion: 'surprised' }] },
          { who: 'h', km: 'អូយ! ម៉េចក៏ខួរក្បាលខ្ញុំមិនព្រមសម្រាកអ៊ីចឹង?', en: 'Why will my brain not rest?', actions: [{ role: 'h', action: 'phone', move_to: null, emotion: 'scared' }] },
        ],
      },
      {
        title_km: 'មូលហេតុទាំង ៣', title_en: 'Three Reasons',
        place: mainPlace, time: 'night', weather: 'clear', mood: 'tense', cut: 'fade',
        actors: [{ role: 'h', x: -0.1 }], props: [{ name: 'lamp', x: 0.68 }], growth_start: 0.5, growth_end: 0.5,
        beats: [
          { who: 'n', km: `${r1[0]}។ ${r1[1]}`, en: 'Reason 1', actions: [{ role: 'h', action: 'think', move_to: null, emotion: 'surprised' }] },
          { who: 'n', km: `${r2[0]}។ ${r2[1]}`, en: 'Reason 2', actions: [{ role: 'h', action: 'phone', move_to: null, emotion: 'scared' }] },
          { who: 'n', km: `${r3[0]}។ ${r3[1]}`, en: 'Reason 3', actions: [{ role: 'h', action: 'sad', move_to: null, emotion: 'sad' }] },
        ],
      },
      {
        title_km: 'ដំណោះស្រាយងាយៗ', title_en: 'Solutions',
        place: solPlace, time: 'dusk', weather: 'clear', mood: 'calm', cut: 'wipe',
        actors: [{ role: 'h', x: 0 }], props: [{ name: 'books', x: 0.68 }, { name: 'lamp', x: -0.68 }], growth_start: 0.5, growth_end: 0.5,
        beats: [
          { who: 'n', km: `ដំណោះស្រាយងាយៗទី ១៖ ${fix1}`, en: 'Solution 1', actions: [{ role: 'h', action: 'nod', move_to: null, emotion: 'happy' }] },
          { who: 'n', km: `ដំណោះស្រាយទី ២៖ ${fix2}`, en: 'Solution 2', actions: [{ role: 'h', action: 'write', move_to: null, emotion: 'happy' }] },
        ],
      },
      {
        title_km: 'សន្និដ្ឋាន និង Follow', title_en: 'CTA Loop',
        place: solPlace, time: 'day', weather: 'clear', mood: 'happy', cut: 'fade',
        actors: [{ role: 'h', x: 0 }], props: [], growth_start: 0.5, growth_end: 0.5,
        beats: [
          { who: 'h', km: 'ធ្វើបានប៉ុណ្ណេះ យប់នេះនឹងស្រួលចិត្ត និងស្ងប់ជាងមុនច្រើនណាស់!', en: 'Much calmer tonight!', actions: [{ role: 'h', action: 'cheer', move_to: null, emotion: 'happy' }] },
          { who: 'n', km: 'កុំភ្លេចចុច Follow ដើម្បីទទួលបានចំណេះដឹងល្អៗបន្ថែមទៀត!', en: 'Follow for more!', actions: [{ role: 'h', action: 'wave', move_to: null, emotion: 'happy' }] },
        ],
      },
    ],
  };

  return {
    ...normalizeStoryJson(raw),
    topicKey: `${topicText}|${epNo}`,
    explainer: {
      mode: 'midnight',
      hookTitle,
      showProgressBar: true,
      points: [r1[0], r2[0], r3[0]],
    },
  };
}

function buildProceduralCartoonWeb({ topic = '', hook = '', characterLook = '', place = '', history = [] }) {
  const used = new Set(history.map(x => x.sig));
  const cleanTopic = String(topic || '').trim().slice(0, 120);
  let chosen = CARTOON_WEB_TOPICS.find(t => cleanTopic && (t.topic.includes(cleanTopic) || cleanTopic.includes(t.id)))
    || CARTOON_WEB_TOPICS.find(t => !used.has(hashKey(t.topic)))
    || CARTOON_WEB_TOPICS[history.length % CARTOON_WEB_TOPICS.length];

  const mainLook = pickSafeLook(characterLook, SKILL_DEFS.cartoon_web.defaultLook);
  const fem = isFemaleLook(mainLook);
  const friendLook = fem ? 'boy' : SKILL_DEFS.cartoon_web.defaultFriendLook;
  const mainPlace = pickSafePlace(place, chosen.place || 'office');
  const epNo = history.length + 1;
  const isCustom = Boolean(cleanTopic && cleanTopic !== chosen.topic);
  const hookTitle = String(hook || (isCustom ? cleanTopic : chosen.hook)).trim().slice(0, 44);

  const cards = isCustom
    ? [
        { label: 'ទី ១', sub: 'បញ្ហាជាក់ស្តែង', color: 'yellow' },
        { label: '⚠️ ប្រយ័ត្ន!', sub: cleanTopic.slice(0, 22), color: 'red' },
        { label: '✅ ដំណោះស្រាយ', sub: 'អនុវត្តភ្លាម!', color: 'green' },
      ]
    : chosen.cards;
  const phone = isCustom
    ? { title: 'សារ / Note', lines: [cleanTopic.slice(0, 26), 'ពិនិត្យមុនសម្រេចចិត្ត!'], stamp: 'SENT_50' }
    : chosen.phone;
  const scale = isCustom
    ? { left: 'អារម្មណ៍', leftWeight: 0.35, right: 'ហេតុផល', rightWeight: 0.78 }
    : chosen.scale;

  const p1 = isCustom ? [`តើអ្នកធ្លាប់ជួបរឿង «${cleanTopic}» ដែរទេ?`, 'មើលមួយភ្លែតដូចជារឿងតូច តែឥទ្ធិពលវាធំណាស់!'] : chosen.p1;
  const p2 = isCustom ? ['បើប្រើតែអារម្មណ៍ យើងងាយចំណាយពេល និងលុយខុសកន្លែង!', 'សាកមើលលើជញ្ជីងប្រៀបធៀបនេះឲ្យច្បាស់។'] : chosen.p2;
  const p3 = isCustom ? ['គន្លឹះសំខាន់៖ ឈប់គិត ៣០ វិនាទី រួចប្រៀបធៀបផលចំណេញ និងហានិភ័យ។', 'Follow ដើម្បីមើលវីដេអូ Explainer ខ្លីៗល្អៗរាល់ថ្ងៃ!'] : chosen.p3;

  const raw = {
    title_km: isCustom ? `${cleanTopic.slice(0, 36)} (${epNo})` : chosen.topic,
    title_en: `Cartoon Web Explainer #${epNo}`,
    cast: [
      { role: 'h', name_km: fem ? 'កល្យាណ' : 'បូរី', name_en: fem ? 'Kalyan' : 'Borey', gender: fem ? 'f' : 'm', look: mainLook },
      { role: 'f', name_km: fem ? 'ពិសិដ្ឋ' : 'ម៉ាលី', name_en: fem ? 'Piseth' : 'Maly', gender: fem ? 'm' : 'f', look: friendLook },
    ],
    scenes: [
      {
        title_km: 'កាតទាក់ទាញ + Smartphone', title_en: 'Hook & Card',
        place: mainPlace, time: 'day', weather: 'clear', mood: 'happy', cut: 'iris',
        actors: [{ role: 'h', x: -0.35 }, { role: 'f', x: 0.42 }], props: [{ name: 'table', x: 0.0 }], growth_start: 0.5, growth_end: 0.5,
        beats: [
          { who: 'n', km: p1[0], en: 'Hook line.', actions: [{ role: 'h', action: 'phone', move_to: null, emotion: 'surprised' }] },
          { who: 'h', km: p1[1], en: 'Relatable reaction.', actions: [{ role: 'h', action: 'talk', move_to: null, emotion: 'happy' }] },
        ],
      },
      {
        title_km: 'Blueprint Grid & ជញ្ជីងប្រៀបធៀប', title_en: 'Blueprint Comparison',
        place: mainPlace, time: 'day', weather: 'clear', mood: 'tense', cut: 'cut',
        actors: [{ role: 'h', x: -0.42 }, { role: 'f', x: 0.42 }], props: [], growth_start: 0.5, growth_end: 0.5,
        beats: [
          { who: 'n', km: p2[0], en: 'Tension point.', actions: [{ role: 'h', action: 'shock', move_to: null, emotion: 'surprised' }, { role: 'f', action: 'point', move_to: null, emotion: 'angry' }] },
          { who: 'f', km: p2[1], en: 'Scale metaphor.', actions: [{ role: 'f', action: 'think', move_to: null, emotion: 'neutral' }] },
        ],
      },
      {
        title_km: 'គន្លឹះឆ្លាត និង Follow CTA', title_en: 'Takeaway & CTA',
        place: mainPlace, time: 'dusk', weather: 'clear', mood: 'epic', cut: 'wipe',
        actors: [{ role: 'h', x: -0.32 }, { role: 'f', x: 0.35 }], props: [{ name: 'books', x: 0.72 }], growth_start: 0.5, growth_end: 0.5,
        beats: [
          { who: 'h', km: p3[0], en: 'Smart fix.', actions: [{ role: 'h', action: 'nod', move_to: null, emotion: 'happy' }] },
          { who: 'n', km: p3[1], en: 'Follow CTA.', actions: [{ role: 'h', action: 'cheer', move_to: null, emotion: 'happy' }, { role: 'f', action: 'wave', move_to: null, emotion: 'happy' }] },
        ],
      },
    ],
  };

  return {
    ...normalizeStoryJson(raw),
    topicKey: `${cleanTopic || chosen.topic}|${epNo}`,
    explainer: {
      mode: 'cartoon_web',
      hookTitle,
      showProgressBar: true,
      showBlueprint: true,
      cards,
      phone,
      scale,
    },
  };
}

export async function generateExplainer({ skill = 'midnight', topic = '', hook = '', characterLook = '', place = '', useAi = true }) {
  const sk = skill === 'cartoon_web' ? 'cartoon_web' : 'midnight';
  const def = SKILL_DEFS[sk];
  const history = loadArr(KV_HIST[sk]);
  const mainLook = pickSafeLook(characterLook, def.defaultLook);
  const mainPlace = pickSafePlace(place, def.defaultPlace);

  if (useAi && hasFreeAiConfigured()) {
    try {
      const brief = sk === 'midnight'
        ? `FORMAT: 60-85s Vertical Khmer Explainer Video (khmer-midnight-explainer-video style).
Topic: ${topic || 'Relatable habit/sleep/psychology struggle in Cambodia'}
Use existing studio character look "${mainLook}" as role "h", and place "${mainPlace}" (switch time from "day" -> "night"/"tense" for Twist & 3 Reasons -> "dusk"/"day" warm calm for Solutions & CTA).
5-Act structure: 1) Hook, 2) Twist/Problem, 3) Numbered reasons ("ទី ១", "ទី ២", "ទី ៣"), 4) Practical low-effort solutions, 5) Peaceful loop + Follow CTA in natural Khmer.
Keep every Khmer line short (readable in 2-3 seconds).`
        : `FORMAT: 60s Vertical Khmer Cartoon Explainer Video (khmer-cartoon-explainer-web style).
Topic: ${topic || 'Everyday money/focus/life choice explained simply in Cambodia'}
Use existing studio character look "${mainLook}" as role "h" (plus friend "${def.defaultFriendLook}" as "f"), and place "${mainPlace}".
Include: 1) Catchy problem hook with floating card idea, 2) Sharp comparison/twist (two opposing weights), 3) Practical smart solution + Follow CTA in natural Khmer.
Keep every Khmer line short, punchy, and conversational.`;

      const out = await generateFreeAiStory({ idea: brief, scenes: sk === 'midnight' ? 5 : 4 });
      const total = recordHistory(sk, out.story.title_km, out.story.title_km);
      const fallbackMeta = sk === 'midnight'
        ? buildProceduralMidnight({ topic, hook, characterLook: mainLook, place: mainPlace, history }).explainer
        : buildProceduralCartoonWeb({ topic, hook, characterLook: mainLook, place: mainPlace, history }).explainer;
      return {
        ...out,
        engine: 'free-ai',
        historyCount: total,
        explainer: { ...fallbackMeta, hookTitle: String(hook || topic || out.story.title_km).trim().slice(0, 44) },
      };
    } catch (e) {
      console.warn(`[explainer:${sk}] Free AI failed, falling back to procedural:`, e.message || e);
    }
  }

  const fb = sk === 'midnight'
    ? buildProceduralMidnight({ topic, hook, characterLook: mainLook, place: mainPlace, history })
    : buildProceduralCartoonWeb({ topic, hook, characterLook: mainLook, place: mainPlace, history });
  const total = recordHistory(sk, fb.story.title_km, fb.topicKey);
  return {
    story: fb.story,
    engine: 'procedural-skill',
    historyCount: total,
    explainer: fb.explainer,
    repairedNotes: fb.repairedNotes,
  };
}

export async function handleExplainer(req, res, p) {
  if (!p.startsWith('/api/explainer')) return false;
  try {
    if (req.method === 'GET' && p === '/api/explainer/state') {
      const [mMeta, wMeta] = await Promise.all([
        readSkillSummary(SKILL_DEFS.midnight.folder),
        readSkillSummary(SKILL_DEFS.cartoon_web.folder),
      ]);
      return json(res, 200, {
        skills: [
          { ...SKILL_DEFS.midnight, ...mMeta, historyCount: loadArr(KV_HIST.midnight).length },
          { ...SKILL_DEFS.cartoon_web, ...wMeta, historyCount: loadArr(KV_HIST.cartoon_web).length },
        ],
        topics: {
          midnight: MIDNIGHT_TOPICS.map(t => ({ id: t.id, topic: t.topic, hook: t.hook, place: t.place })),
          cartoon_web: CARTOON_WEB_TOPICS.map(t => ({ id: t.id, topic: t.topic, hook: t.hook, place: t.place })),
        },
        looks: LOOKS,
        places: PLACES,
        hasFreeAi: hasFreeAiConfigured(),
      }), true;
    }
    if (req.method === 'POST' && p === '/api/explainer/generate') {
      const b = await readBody(req);
      const out = await storyGate.run(() => generateExplainer({
        skill: b.skill,
        topic: b.topic || '',
        hook: b.hook || '',
        characterLook: b.characterLook || '',
        place: b.place || '',
        useAi: b.useAi !== false,
      }));
      return json(res, 200, out), true;
    }
    return json(res, 405, { error: 'method' }), true;
  } catch (e) {
    console.error('[explainer]', e.message || e);
    return json(res, e.statusCode || 500, { error: e.message || 'explainer error' }), true;
  }
}
