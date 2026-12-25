// Dedicated Custom Genre Backend for:
//   1. ជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ (Organic compost brand storytelling + pasted product notes/ideas)
//   2. Page Twenty4 Series (Build Facebook Page: Story / Educational / Knowledge + Live Public Trends + Non-Repeating History)
// Uses Free AI (Gemini/OpenRouter/Groq/GitHub/Custom) when configured, with a rich infinite non-repeating procedural Khmer fallback!
import { createHash } from 'node:crypto';
import { dbGetKv, dbSetKv } from './shared-db.js';
import { generateFreeAiStory, normalizeStoryJson } from './free-ai-story.js';
import { storyGate } from './perf-scale.js';

const KV_COMPOST_NOTES = 'genre_notes:compost';
const KV_COMPOST_HIST = 'genre_history:compost';
const KV_T24_HIST = 'genre_history:twenty4';
const KV_T24_TRENDS = 'genre_trends:twenty4';
const KV_T24_TRENDS_AT = 'genre_trends_at:twenty4';

const MAX_HISTORY = 500;
const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};
async function readBody(req, limit = 1_000_000) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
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

function recordHistory(genre, { title_km, topicKey, premise = '', pillar = '' }) {
  const kv = genre === 'compost' ? KV_COMPOST_HIST : KV_T24_HIST;
  const list = loadArr(kv);
  const sig = hashKey(topicKey || title_km);
  if (!list.some(x => x.sig === sig)) {
    list.unshift({ sig, title_km: String(title_km || '').slice(0, 90), premise: String(premise || '').slice(0, 160), pillar, at: Date.now() });
    if (list.length > MAX_HISTORY) list.length = MAX_HISTORY;
    dbSetKv(kv, list);
  }
  return list.length;
}

// ---------- Real Public Live Trend Research (Google Trends RSS + Google News Viral RSS) ----------
// Note: Facebook, TikTok & Instagram do not expose free unauthenticated scraping APIs,
// so we fetch real public RSS trend feeds + support pasting spotted FB/TikTok/YT/IG trends directly!
function decodeXml(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ').trim();
}

function parseRssItems(xml, sourceLabel, platformHint = 'Trend') {
  const items = [];
  for (const m of String(xml || '').matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const block = m[1];
    const title = decodeXml((/<title>([\s\S]*?)<\/title>/i.exec(block) || [])[1] || '');
    if (!title || title.length < 3) continue;
    const link = decodeXml((/<link>([\s\S]*?)<\/link>/i.exec(block) || [])[1] || '');
    const pubDate = decodeXml((/<pubDate>([\s\S]*?)<\/pubDate>/i.exec(block) || [])[1] || '');
    const traffic = decodeXml((/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/i.exec(block) || [])[1] || '');
    // Clean Google News trailing " - Source Name"
    const cleanTitle = title.replace(/\s+-\s+[^-]{2,40}$/, '').trim();
    if (!cleanTitle || cleanTitle.length < 4 || /[\u0E00-\u0E7F]/.test(cleanTitle)) continue;
    const platform = /tiktok/i.test(title) ? 'TikTok'
      : /youtube/i.test(title) ? 'YouTube'
      : /instagram|\big\b|reels/i.test(title) ? 'IG'
      : /facebook|\bfb\b/i.test(title) ? 'FB'
      : platformHint;
    items.push({
      id: `tr_${hashKey(cleanTitle)}`,
      title: cleanTitle.slice(0, 140),
      source: sourceLabel,
      platform,
      traffic,
      link: /^https?:\/\//i.test(link) ? link : '',
      pubDate,
      manual: false,
      addedAt: Date.now(),
    });
  }
  return items;
}

const TREND_FEEDS = [
  { url: 'https://trends.google.com/trending/rss?geo=KH', source: 'Google Trends KH', hint: 'Search/Social' },
  { url: 'https://news.google.com/rss/search?q=Cambodia+TikTok+OR+Facebook+OR+YouTube+trending&hl=en-US&gl=KH&ceid=KH:en', source: 'Viral Social KH', hint: 'FB/TikTok' },
  { url: 'https://news.google.com/rss/search?q=viral+social+media+life+hack+OR+education+trend&hl=en-US&gl=US&ceid=US:en', source: 'Global Social Trends', hint: 'YT/IG' },
];

export async function refreshSocialTrends() {
  const existing = loadArr(KV_T24_TRENDS);
  const manualItems = existing.filter(x => x?.manual);
  const fetched = [];
  let succeededFeeds = 0;

  await Promise.all(TREND_FEEDS.map(async feed => {
    try {
      const r = await fetch(feed.url, {
        headers: { 'User-Agent': 'KhmerAnimatorStudio/1.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (!r.ok) return;
      const xml = await r.text();
      const parsed = parseRssItems(xml, feed.source, feed.hint);
      if (parsed.length) { succeededFeeds++; fetched.push(...parsed.slice(0, 8)); }
    } catch { /* feed unreachable */ }
  }));

  const seen = new Set();
  const merged = [];
  for (const it of [...manualItems, ...fetched]) {
    const k = hashKey(it.title);
    if (seen.has(k)) continue;
    seen.add(k);
    merged.push(it);
    if (merged.length >= 40) break;
  }

  dbSetKv(KV_T24_TRENDS, merged);
  const updatedAt = Date.now();
  dbSetKv(KV_T24_TRENDS_AT, updatedAt);
  return { trends: merged, updatedAt, succeededFeeds, offline: succeededFeeds === 0 };
}

// ---------- Rich Non-Repeating Procedural Fallback Generators (work 100% offline with zero API key!) ----------
const pickFresh = (arr, salt) => arr[Math.abs(salt) % arr.length];

const COMPOST_CAST_POOL = [
  [{ role: 'h', name_km: 'សុខា', name_en: 'Sokha', gender: 'm', look: 'farmer' }, { role: 'f', name_km: 'បុប្ផា', name_en: 'Bopha', gender: 'f', look: 'girl' }, { role: 'e', name_km: 'តាមាស', name_en: 'Ta Meas', gender: 'm', look: 'grandpa' }],
  [{ role: 'h', name_km: 'ចន្ថា', name_en: 'Chantha', gender: 'f', look: 'woman2' }, { role: 'f', name_km: 'វិសាល', name_en: 'Visal', gender: 'm', look: 'farmer' }, { role: 'e', name_km: 'យាយមុំ', name_en: 'Yeay Mom', gender: 'f', look: 'grandma' }],
  [{ role: 'h', name_km: 'រតនា', name_en: 'Ratana', gender: 'm', look: 'boy' }, { role: 'f', name_km: 'សុភា', name_en: 'Sophea', gender: 'f', look: 'girl2' }, { role: 'e', name_km: 'ពូសុខ', name_en: 'Pu Sok', gender: 'm', look: 'father' }],
  [{ role: 'h', name_km: 'មាលា', name_en: 'Mealea', gender: 'f', look: 'girl' }, { role: 'f', name_km: 'ពិសិដ្ឋ', name_en: 'Piseth', gender: 'm', look: 'farmer' }, { role: 'e', name_km: 'តាហេង', name_en: 'Ta Heng', gender: 'm', look: 'grandpa2' }],
  [{ role: 'h', name_km: 'ដារ៉ា', name_en: 'Dara', gender: 'm', look: 'farmer' }, { role: 'f', name_km: 'នារី', name_en: 'Neary', gender: 'f', look: 'woman' }, { role: 'e', name_km: 'ម៉ែសាន', name_en: 'Me San', gender: 'f', look: 'mother' }],
  [{ role: 'h', name_km: 'សំណាង', name_en: 'Samnang', gender: 'm', look: 'sporty' }, { role: 'f', name_km: 'ធីតា', name_en: 'Thida', gender: 'f', look: 'girl' }, { role: 'e', name_km: 'តាសៅ', name_en: 'Ta Sao', gender: 'm', look: 'grandpa' }],
];
const COMPOST_CROPS = [
  ['ដំណាំត្រសក់', 'cucumbers'], ['ដើមស្វាយកែវរមៀត', 'mango trees'], ['បន្លែស្ពៃ និងត្រកួន', 'greens'],
  ['វាលស្រូវ', 'rice field'], ['ចម្ការប៉េងប៉ោះ', 'tomatoes'], ['សួនម្រេច', 'pepper garden'],
  ['ចម្ការចេក', 'banana orchard'], ['ដំណាំម្ទេស និងត្រប់', 'chili and eggplant'],
];
const COMPOST_ISSUES = [
  ['ដីរឹងស្ងួតប្រេះ ជីកមិនចុះ', 'hard cracked soil'],
  ['ស្លឹកដំណាំលឿង មិនសូវមានជីវជាតិ', 'yellow tired leaves'],
  ['ចំណាយថ្លៃជីគីមីច្រើនពេក តែដីកាន់តែខ្សោះ', 'high chemical fertilizer cost'],
  ['ក្រោយភ្លៀងធ្លាក់ ដីកកណែន ទឹកមិនងាយជ្រាប', 'compacted soil after rain'],
  ['ឫសដំណាំខ្លី មិនសូវធន់នឹងអាកាសធាតុក្តៅ', 'shallow roots in hot weather'],
  ['កូនដំណាំលូតលាស់យឺត មិនសូវរឹងមាំ', 'slow weak seedling growth'],
];
const COMPOST_PLACES = ['field', 'garden', 'village', 'market', 'road'];

const T24_CAST_POOL = [
  [{ role: 'h', name_km: 'ពិសិដ្ឋ', name_en: 'Piseth', gender: 'm', look: 'boy' }, { role: 'f', name_km: 'សុជាតា', name_en: 'Socheata', gender: 'f', look: 'girl' }, { role: 'e', name_km: 'លោកគ្រូ', name_en: 'Teacher', gender: 'm', look: 'man' }],
  [{ role: 'h', name_km: 'កល្យាណ', name_en: 'Kalyan', gender: 'f', look: 'officef' }, { role: 'f', name_km: 'បូរី', name_en: 'Borey', gender: 'm', look: 'office' }, { role: 'e', name_km: 'យាយចាន់', name_en: 'Yeay Chan', gender: 'f', look: 'grandma' }],
  [{ role: 'h', name_km: 'វីរៈ', name_en: 'Virak', gender: 'm', look: 'delivery' }, { role: 'f', name_km: 'ម៉ាលី', name_en: 'Maly', gender: 'f', look: 'girl2' }, { role: 'e', name_km: 'តាសំ', name_en: 'Ta Sam', gender: 'm', look: 'grandpa' }],
  [{ role: 'h', name_km: 'លីណា', name_en: 'Lina', gender: 'f', look: 'singer' }, { role: 'f', name_km: 'មករា', name_en: 'Makara', gender: 'm', look: 'sporty' }, { role: 'e', name_km: 'អ្នកគ្រូ', name_en: 'Ms. Teacher', gender: 'f', look: 'teacher' }],
  [{ role: 'h', name_km: 'សុវណ្ណ', name_en: 'Sovann', gender: 'm', look: 'man2' }, { role: 'f', name_km: 'រស្មី', name_en: 'Reaksmey', gender: 'f', look: 'woman' }, { role: 'e', name_km: 'លោកពូ', name_en: 'Uncle', gender: 'm', look: 'father' }],
  [{ role: 'h', name_km: 'នីតា', name_en: 'Nita', gender: 'f', look: 'girl' }, { role: 'f', name_km: 'កុសល', name_en: 'Kosal', gender: 'm', look: 'boy' }, { role: 'e', name_km: 'ម៉ែ', name_en: 'Mother', gender: 'f', look: 'mother' }],
];
const T24_TOPICS = {
  story: [
    ['មិត្តភាពពិតពេលមានអាសន្ន', 'True friendship in hard times', 'ការជួយគ្នាដោយចិត្តស្មោះ មានតម្លៃជាងពាក្យសន្យាផ្អែមល្ហែម។'],
    ['សម្លៀកបំពាក់ចាស់ តែចិត្តទូលាយ', 'Humility over appearances', 'កុំវាយតម្លៃមនុស្សពីសំបកក្រៅ ព្រោះគុណធម៌នៅខាងក្នុង។'],
    ['កំហុសតូចមួយ និងភាពស្មោះត្រង់', 'Honesty fixes mistakes', 'ការទទួលស្គាល់កំហុស និងកែលម្អខ្លួន គឺជាភាពក្លាហានពិតប្រាកដ។'],
    ['ពាក្យសម្តីមួយម៉ាត់ផ្លាស់ប្តូរថ្ងៃទាំងមូល', 'One kind sentence changes everything', 'ការលើកទឹកចិត្តបន្តិចបន្តួច អាចជួយអ្នកដទៃឲ្យក្រោកឈរឡើងវិញ។'],
    ['ការចែករំលែកក្តីសង្ឃឹម', 'Sharing hope in the city', 'ពេលយើងផ្តល់កម្លាំងចិត្តឲ្យអ្នកដទៃ យើងក៏រឹងមាំជាងមុនដែរ។'],
    ['ការវិលត្រឡប់មកស្តាប់ឪពុកម្តាយ', 'Listening to parents', 'ដំបូន្មានចាស់ទុំអាចស្តាប់ទៅសាមញ្ញ តែពោរពេញដោយបទពិសោធន៍ជីវិត។'],
  ],
  education: [
    ['ច្បាប់ ៥ វិនាទី មុនពេលខឹង', '5-second rule before anger', 'ឈប់ដកដង្ហើម ៥ វិនាទីមុនឆ្លើយតប ជួយកាត់បន្ថយការស្តាយក្រោយ។'],
    ['របៀបចែកពេលវេលា ២ ម៉ោងដំបូងពេលព្រឹក', 'Protect your first 2 morning hours', 'កុំប្រញាប់មើលទូរស័ព្ទពេលភ្ញាក់ ប្រើពេលរៀបចំផែនការថ្ងៃនេះឲ្យច្បាស់។'],
    ['បំណុលកើតពីការចង់បង្អួត', 'Avoid showing-off spending', 'ទិញអ្វីដែលចាំបាច់ពិតប្រាកដ ជួយឲ្យចិត្តស្ងប់ និងមានលុយសន្សំ។'],
    ['កុំប្រៀបធៀបជីវិតយើងនឹង Highlights គេ', 'Never compare life with highlights', 'លើបណ្តាញសង្គម គេបង្ហាញតែពេលជោគជ័យ តែមិនបង្ហាញការព្យាយាមក្រោយខ្នងទេ។'],
    ['ទម្លាប់អាន ១៥ នាទីរាល់ថ្ងៃ', '15 minutes daily learning habit', 'រៀនបន្តិចបន្តួចរាល់ថ្ងៃ ក្នុងមួយឆ្នាំនឹងផ្លាស់ប្តូរសមត្ថភាពយើងខ្លាំងណាស់។'],
    ['ការនិយាយពាក្យ «ទេ» ដោយសុភាព', 'Saying no politely', 'ការការពារពេលវេលា និងកម្លាំងចិត្តខ្លួនឯង គឺជារឿងចាំបាច់។'],
  ],
  knowledge: [
    ['ហេតុអ្វីយើងចងចាំរឿងអវិជ្ជមានជាងរឿងល្អ', 'Why brains remember bad news longer', 'ខួរក្បាលមានប្រព័ន្ធការពារហៅថា Negativity Bias ដូច្នេះត្រូវហាត់កត់ត្រារឿងល្អរាល់ថ្ងៃ។'],
    ['គន្លឹះរក្សាថាមពលភ្នែកពេលប្រើទូរស័ព្ទ', '20-20-20 eye rule', 'រាល់ ២០ នាទី សម្លឹងមើលចម្ងាយឆ្ងាយ ២០ វិនាទី ជួយកាត់បន្ថយភាពនឿយហត់ភ្នែក។'],
    ['ហេតុអ្វីការដេកគ្រប់ ៧–៨ ម៉ោងជួយការចងចាំ', 'Sleep strengthens memory', 'ពេលគេងលក់ ខួរក្បាលរៀបចំទិន្នន័យ និងដោះស្រាយបញ្ហាដែលយើងជួបពេញមួយថ្ងៃ។'],
    ['បច្ចេកទេស Pomodoro ២៥ នាទី', 'Pomodoro focus technique', 'ផ្តោតធ្វើការ ២៥ នាទី សម្រាក ៥ នាទី ជួយបញ្ចប់ការងារលឿន និងមិនធុញទ្រាន់។'],
    ['អាថ៌កំបាំងនៃការផឹកទឹកពេលព្រឹក', 'Morning hydration boost', 'ផឹកទឹកស្អាតមួយកែវក្រោយភ្ញាក់ពីគេង ជួយដាស់រាងកាយ និងការផ្តោតអារម្មណ៍។'],
    ['ហេតុអ្វីពាក្យសួរខ្លីៗជួយឲ្យគេចូលចិត្តនិយាយជាមួយយើង', 'Listening builds instant trust', 'ការស្តាប់ដោយយកចិត្តទុកដាក់ គឺជាជំនាញទំនាក់ទំនងដែលមានឥទ្ធិពលបំផុត។'],
  ],
};
const T24_PLACES = ['cafe', 'office', 'city', 'library', 'classroom', 'park', 'nightmarket', 'home'];

function buildProceduralCompost({ idea = '', notes = '', history = [] }) {
  const used = new Set(history.map(x => x.sig));
  const cleanIdea = String(idea || '').trim().slice(0, 90);
  const cleanNote = String(notes || '').trim().split(/[\n។]/)[0]?.trim().slice(0, 80) || '';
  for (let attempt = 0; attempt < 80; attempt++) {
    const seed = Date.now() + attempt * 131 + Math.floor(Math.random() * 9999);
    const cast = pickFresh(COMPOST_CAST_POOL, seed);
    const [cropKm, cropEn] = pickFresh(COMPOST_CROPS, seed + 3);
    const [issueKm, issueEn] = pickFresh(COMPOST_ISSUES, seed + 7);
    const placeA = pickFresh(COMPOST_PLACES, seed + 11);
    const epNo = history.length + 1;
    const titleKm = cleanIdea
      ? `${cleanIdea.slice(0, 38)} (ភាគ ${epNo})`
      : `ជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ៖ ${cropKm} (${epNo})`;
    const sig = hashKey(`${titleKm}|${cropKm}|${issueKm}`);
    if (used.has(sig) && attempt < 70) continue;
    const noteLine = cleanNote
      ? `ចំណុចពិសេសគឺ ${cleanNote}។`
      : 'ជីកំប៉ុសធម្មជាតិជួយបំប៉នដីឲ្យធូរ រក្សាសំណើម និងកាត់បន្ថយការប្រើគីមី។';
    const [h, f, e] = cast;
    const raw = {
      title_km: titleKm,
      title_en: `Phnom Meas Compost: ${cropEn} #${epNo}`,
      cast,
      scenes: [
        {
          title_km: `បញ្ហា${cropKm}`,
          title_en: 'Soil Problem',
          place: placeA === 'market' ? 'field' : placeA,
          time: 'dawn',
          weather: 'clear',
          mood: 'calm',
          cut: 'iris',
          actors: [{ role: 'h', x: -0.25 }],
          props: [{ name: 'basket', x: 0.65 }],
          growth_start: 0.1, growth_end: 0.15,
          beats: [
            { who: 'n', km: `ព្រឹកព្រលឹមនេះ ${h.name_km} ចុះពិនិត្យ${cropKm} ហើយព្រួយចិត្តព្រោះ${issueKm}។`, en: `Early morning, ${h.name_en} checked the ${cropEn} and worried about ${issueEn}.`, actions: [{ role: 'h', action: 'dig', move_to: null, emotion: 'sad' }] },
            { who: 'h', km: `អូយ! បើដីនៅតែអ៊ីចឹង តើ${cropKm}ខ្ញុំនឹងរឹងមាំបានយ៉ាងណា?`, en: `Oh, if the soil stays like this, how can the crops thrive?`, actions: [{ role: 'h', action: 'think', move_to: null, emotion: 'sad' }] },
            ...(cleanIdea ? [{ who: 'h', km: `ខ្ញុំចង់សាកល្បងគំនិតថ្មី៖ ${cleanIdea}។`, en: 'I want to try a new idea.', actions: [{ role: 'h', action: 'talk', move_to: null, emotion: 'surprised' }] }] : []),
          ],
        },
        {
          title_km: 'ស្គាល់ជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ',
          title_en: 'Discovering Organic Compost',
          place: 'village',
          time: 'day',
          weather: 'clear',
          mood: 'happy',
          cut: 'cut',
          actors: [{ role: 'h', x: -0.45 }, { role: 'e', x: 0.38 }, { role: 'f', x: 0.85 }],
          props: [{ name: 'compost', x: 0.05 }, { name: 'sack', x: -0.82 }],
          growth_start: 0.2, growth_end: 0.35,
          beats: [
            { who: 'e', km: `ចៅអើយ! សាកប្រើជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យទៅ វាជួយចិញ្ចឹមដីដោយធម្មជាតិ។`, en: 'Try Phnom Meas Phnom Troap compost—it nourishes soil naturally.', actions: [{ role: 'e', action: 'point', move_to: null, emotion: 'happy' }] },
            { who: 'f', km: noteLine, en: 'Organic compost loosens soil and holds moisture naturally.', actions: [{ role: 'f', action: 'talk', move_to: null, emotion: 'happy' }] },
            { who: 'h', km: 'ពិតមែនឬ? តោះខ្ញុំយកទៅសាកប្រើជាមួយដីខ្ញុំភ្លាម!', en: 'Really? Let me test it on my soil right away!', actions: [{ role: 'h', action: 'cheer', move_to: null, emotion: 'happy' }] },
          ],
        },
        {
          title_km: 'លាយដី និងស្រោចទឹកថែទាំ',
          title_en: 'Applying Compost',
          place: 'garden',
          time: 'day',
          weather: 'clear',
          mood: 'happy',
          cut: 'fade',
          actors: [{ role: 'h', x: -0.35 }, { role: 'f', x: 0.35 }],
          props: [{ name: 'compost', x: 0.02 }, { name: 'bucket', x: 0.72 }],
          growth_start: 0.35, growth_end: 0.65,
          beats: [
            { who: 'n', km: `${h.name_km} និង ${f.name_km} រួមគ្នាដាក់ជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ និងស្រោចទឹកល្មមៗ។`, en: 'They mixed in the compost and watered gently.', actions: [{ role: 'h', action: 'shovel', move_to: null, emotion: 'happy' }, { role: 'f', action: 'water', move_to: null, emotion: 'happy' }] },
            { who: 'f', km: 'ដាក់ល្មមៗ និងថែទាំទៀងទាត់ ដីនឹងកាន់តែមានជីវជាតិ។', en: 'Consistent care keeps the soil rich and healthy.', actions: [{ role: 'f', action: 'nod', move_to: null, emotion: 'happy' }] },
            { who: 'h', km: 'ឥឡូវយើងរង់ចាំមើលភាពផ្លាស់ប្តូរទាំងអស់គ្នា!', en: 'Now let us watch the change together!', actions: [{ role: 'h', action: 'clap', move_to: null, emotion: 'happy' }] },
          ],
        },
        {
          title_km: 'ដីធូរ ដំណាំស្រស់បំព្រង',
          title_en: 'Healthy Soil Outcome',
          place: 'garden',
          time: 'dusk',
          weather: 'clear',
          mood: 'epic',
          cut: 'fade',
          actors: [{ role: 'h', x: -0.4 }, { role: 'f', x: 0.25 }, { role: 'e', x: 0.78 }],
          props: [{ name: 'basket', x: 0.0 }],
          growth_start: 0.75, growth_end: 1.0,
          beats: [
            { who: 'n', km: `ប៉ុន្មានសប្តាហ៍ក្រោយមក ដីកាន់តែធូរ ហើយ${cropKm}មើលទៅបៃតងស្រស់ស្អាត។`, en: 'Weeks later, the soil felt softer and crops looked vibrant.', actions: [{ role: 'h', action: 'pick', move_to: null, emotion: 'happy' }] },
            { who: 'e', km: 'ឃើញទេ! ចិញ្ចឹមដីឲ្យល្អ ទើបដំណាំរឹងមាំបានយូរអង្វែង។', en: 'Feed the soil well so crops stay resilient long term.', actions: [{ role: 'e', action: 'clap', move_to: null, emotion: 'happy' }] },
            { who: 'h', km: 'អរគុណជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ! កសិករខ្មែររួមគ្នាថែរក្សាដីធម្មជាតិ។', en: 'Thank you Phnom Meas Phnom Troap compost! Let us care for living soil.', actions: [{ role: 'h', action: 'wave', move_to: null, emotion: 'happy' }] },
          ],
        },
      ],
    };
    return { ...normalizeStoryJson(raw), topicKey: sig, premise: `${cropKm} - ${issueKm}` };
  }
  throw new Error('Could not generate unique compost story');
}

function buildProceduralTwenty4({ pillar = 'all', idea = '', trendTitle = '', history = [] }) {
  const used = new Set(history.map(x => x.sig));
  const pillars = pillar && pillar !== 'all' && T24_TOPICS[pillar] ? [pillar] : ['story', 'education', 'knowledge'];
  const cleanIdea = String(idea || trendTitle || '').trim().slice(0, 90);
  for (let attempt = 0; attempt < 80; attempt++) {
    const seed = Date.now() + attempt * 173 + Math.floor(Math.random() * 9999);
    const chosenPillar = pickFresh(pillars, seed);
    const [topicKm, topicEn, lessonKm] = pickFresh(T24_TOPICS[chosenPillar], seed + 5);
    const cast = pickFresh(T24_CAST_POOL, seed + 11);
    const placeA = pickFresh(T24_PLACES, seed + 13);
    const placeB = pickFresh(T24_PLACES.filter(p => p !== placeA), seed + 17);
    const epNo = history.length + 1;
    const pLabel = { story: 'រឿងអប់រំ', education: 'គំនិតជីវិត', knowledge: 'ចំណេះដឹងថ្មី' }[chosenPillar];
    const titleKm = cleanIdea
      ? `Twenty4 ${pLabel}៖ ${cleanIdea.slice(0, 32)} (ភាគ ${epNo})`
      : `Twenty4 ភាគ ${epNo}៖ ${topicKm}`;
    const sig = hashKey(`${titleKm}|${chosenPillar}|${topicKm}`);
    if (used.has(sig) && attempt < 70) continue;
    const [h, f, e] = cast;
    const raw = {
      title_km: titleKm,
      title_en: `Twenty4 EP${epNo}: ${cleanIdea ? 'Trend Story' : topicEn}`,
      cast,
      scenes: [
        {
          title_km: 'ទាក់ទាញ ៣ វិនាទីដំបូង',
          title_en: '3-Second Hook',
          place: placeA,
          time: 'day',
          weather: 'clear',
          mood: chosenPillar === 'knowledge' ? 'happy' : 'tense',
          cut: 'iris',
          actors: [{ role: 'h', x: -0.32 }, { role: 'f', x: 0.42 }],
          props: [{ name: 'books', x: 0.72 }],
          growth_start: 0.5, growth_end: 0.5,
          beats: [
            { who: 'n', km: `តើអ្នកធ្លាប់ជួបរឿង «${cleanIdea || topicKm}» នេះដែរទេ?`, en: `Have you ever noticed "${cleanIdea || topicEn}"?`, actions: [{ role: 'h', action: 'shock', move_to: null, emotion: 'surprised' }] },
            { who: 'h', km: `មុនដំបូងខ្ញុំស្មានថាវាមិនសំខាន់ទេ តែថ្ងៃនេះខ្ញុំទើបយល់ច្បាស់!`, en: 'At first I thought it did not matter, until today!', actions: [{ role: 'h', action: 'talk', move_to: null, emotion: 'surprised' }] },
            { who: 'f', km: 'ពិតមែនឬ? ប្រាប់ខ្ញុំផង ខ្ញុំក៏កំពុងជួបរឿងស្រដៀងគ្នាដែរ!', en: 'Really? Tell me, I am facing the same thing!', actions: [{ role: 'f', action: 'think', move_to: null, emotion: 'neutral' }] },
          ],
        },
        {
          title_km: 'រឿងពិត និងមេរៀនសំខាន់',
          title_en: 'Core Story & Value',
          place: placeB,
          time: 'dusk',
          weather: 'clear',
          mood: 'calm',
          cut: 'fade',
          actors: [{ role: 'h', x: -0.45 }, { role: 'f', x: 0.05 }, { role: 'e', x: 0.65 }],
          props: [],
          growth_start: 0.5, growth_end: 0.5,
          beats: [
            { who: 'e', km: lessonKm, en: 'Practical wisdom transforms daily choices.', actions: [{ role: 'e', action: 'point', move_to: null, emotion: 'happy' }] },
            { who: 'h', km: `អូ៎! ពេលយើងយល់ពី «${cleanIdea || topicKm}» យើងអាចសម្រេចចិត្តបានឆ្លាតវៃជាងមុន!`, en: 'Once we understand this lesson, our choices get smarter!', actions: [{ role: 'h', action: 'nod', move_to: null, emotion: 'happy' }] },
            { who: 'f', km: 'ចំណេះដឹងនេះខ្លីតែមានប្រយោជន៍ខ្លាំងណាស់!', en: 'Short, clear, and genuinely useful!', actions: [{ role: 'f', action: 'clap', move_to: null, emotion: 'happy' }] },
          ],
        },
        {
          title_km: 'សារបញ្ចប់ Page Twenty4',
          title_en: 'Takeaway & Page CTA',
          place: placeB,
          time: 'night',
          weather: 'clear',
          mood: 'epic',
          cut: 'fade',
          actors: [{ role: 'h', x: -0.35 }, { role: 'f', x: 0.35 }],
          props: [],
          growth_start: 0.5, growth_end: 0.5,
          beats: [
            { who: 'h', km: `ចងចាំថា ការផ្លាស់ប្តូរធំៗតែងចាប់ផ្តើមពីគំនិតតូចៗថ្ងៃនេះ!`, en: 'Big changes always start with small habits today!', actions: [{ role: 'h', action: 'cheer', move_to: null, emotion: 'happy' }] },
            { who: 'f', km: 'បើអ្នកពេញចិត្តរឿងអប់រំ និងចំណេះដឹងថ្មីៗ សូម Follow Page Twenty4 ដើម្បីទស្សនាភាគបន្ត!', en: 'Follow Page Twenty4 for more inspiring stories and fresh knowledge!', actions: [{ role: 'f', action: 'wave', move_to: null, emotion: 'happy' }] },
          ],
        },
      ],
    };
    return { ...normalizeStoryJson(raw), topicKey: sig, premise: cleanIdea || topicKm, pillar: chosenPillar };
  }
  throw new Error('Could not generate unique Twenty4 story');
}

export async function generateCustomGenreStory({ genre, idea = '', pastedNotes = '', trendTitle = '', pillar = 'all', scenes = 6, previous = null, useAi = true }) {
  if (!['compost', 'twenty4'].includes(genre)) throw new Error('Unknown custom genre');

  const histKey = genre === 'compost' ? KV_COMPOST_HIST : KV_T24_HIST;
  const history = loadArr(histKey);
  if (genre === 'compost' && pastedNotes.trim()) {
    dbSetKv(KV_COMPOST_NOTES, pastedNotes.trim().slice(0, 8000));
  }
  const savedNotes = genre === 'compost' ? String(dbGetKv(KV_COMPOST_NOTES) || '') : '';
  const avoidTitles = history.slice(0, 28).map(x => `- ${x.title_km}`).join('\n');

  if (useAi && hasFreeAiConfigured()) {
    try {
      const brief = genre === 'compost'
        ? `Brand/Topic: ជីកំប៉ុសភ្នំមាសភ្នំទ្រព្យ (Phnom Meas Phnom Troap organic compost in Cambodia).
Write a warm, engaging, believable Khmer farming story teaching natural soil health, moisture retention, and organic composting (NO unrealistic miracle yield guarantees!).
${savedNotes ? `Brand/Product Notes pasted by user:\n${savedNotes.slice(0, 2000)}\n` : ''}
${idea ? `User Story Idea:\n${idea.slice(0, 1200)}\n` : ''}
${avoidTitles ? `Already created stories (DO NOT repeat title, plot, or crop problem):\n${avoidTitles}` : ''}`
        : `Facebook Page Series: Page Twenty4 (build loyal Cambodian FB/TikTok/YT/IG audience).
Content Pillar: ${pillar === 'all' ? 'mix of inspiring Story, Life Education, and Fresh Useful Knowledge' : pillar}.
Structure: Strong 3-second Hook -> Relatable Khmer situation -> Educational insight / practical new knowledge -> Memorable moral twist -> Friendly natural CTA inviting viewers to follow Page Twenty4 for the next episode.
${trendTitle ? `Current Social Trend Hook to adapt creatively into a Khmer lesson:\n${trendTitle}\n` : ''}
${idea ? `Extra User Idea:\n${idea.slice(0, 1200)}\n` : ''}
${avoidTitles ? `Already published Twenty4 episodes (MUST be 100% NEW and DIFFERENT):\n${avoidTitles}` : ''}`;

      const out = await generateFreeAiStory({ idea: brief, scenes: Math.max(4, Math.min(14, Number(scenes) || 6)), previous });
      const total = recordHistory(genre, { title_km: out.story.title_km, topicKey: out.story.title_km, premise: idea || trendTitle, pillar });
      return { ...out, engine: 'free-ai', historyCount: total };
    } catch (e) {
      console.warn(`[custom-genres:${genre}] Free AI failed, falling back to procedural:`, e.message || e);
    }
  }

  const fb = genre === 'compost'
    ? buildProceduralCompost({ idea, notes: pastedNotes || savedNotes, history })
    : buildProceduralTwenty4({ pillar, idea, trendTitle, history });
  const total = recordHistory(genre, { title_km: fb.story.title_km, topicKey: fb.topicKey, premise: fb.premise, pillar: fb.pillar || pillar });
  return { story: fb.story, engine: 'procedural-unique', repairedNotes: fb.repairedNotes, historyCount: total };
}

export async function handleCustomGenres(req, res, p) {
  if (!p.startsWith('/api/genres')) return false;
  try {
    if (req.method === 'GET' && p === '/api/genres/state') {
      const ch = loadArr(KV_COMPOST_HIST);
      const th = loadArr(KV_T24_HIST);
      return json(res, 200, {
        compostNotes: String(dbGetKv(KV_COMPOST_NOTES) || ''),
        compostHistoryCount: ch.length,
        compostRecent: ch.slice(0, 6),
        twenty4HistoryCount: th.length,
        twenty4Recent: th.slice(0, 6),
        trends: loadArr(KV_T24_TRENDS).filter(x => x && (x.manual || (!/\bTH\b|Thailand/i.test(x.source || '') && !/[\u0E00-\u0E7F]/.test(x.title || '')))),
        trendsUpdatedAt: Number(dbGetKv(KV_T24_TRENDS_AT) || 0),
        hasFreeAi: hasFreeAiConfigured(),
      }), true;
    }
    if (req.method === 'POST' && p === '/api/genres/compost/notes') {
      const b = await readBody(req);
      const notes = String(b.notes || '').trim().slice(0, 8000);
      dbSetKv(KV_COMPOST_NOTES, notes);
      return json(res, 200, { ok: true, compostNotes: notes }), true;
    }
    if (req.method === 'POST' && p === '/api/genres/twenty4/trends/refresh') {
      return json(res, 200, await refreshSocialTrends()), true;
    }
    if (req.method === 'POST' && p === '/api/genres/twenty4/trends/add') {
      const b = await readBody(req);
      const lines = String(b.text || '').split(/\r?\n/).map(s => s.trim()).filter(s => s.length >= 3).slice(0, 20);
      const platform = String(b.platform || 'FB/TikTok').slice(0, 20);
      if (!lines.length) return json(res, 400, { error: 'សូមបិទភ្ជាប់ Trend យ៉ាងតិច ១ បន្ទាត់' }), true;
      const list = loadArr(KV_T24_TRENDS);
      let added = 0;
      for (const t of lines) {
        const id = `tr_${hashKey(t)}`;
        if (list.some(x => x.id === id)) continue;
        list.unshift({ id, title: t.slice(0, 140), source: 'User Pasted', platform, manual: true, addedAt: Date.now() });
        added++;
      }
      if (list.length > 50) list.length = 50;
      dbSetKv(KV_T24_TRENDS, list);
      return json(res, 200, { ok: true, added, trends: list }), true;
    }
    if (req.method === 'DELETE' && p.startsWith('/api/genres/twenty4/trends/')) {
      const id = decodeURIComponent(p.slice('/api/genres/twenty4/trends/'.length));
      const next = loadArr(KV_T24_TRENDS).filter(x => x.id !== id);
      dbSetKv(KV_T24_TRENDS, next);
      return json(res, 200, { ok: true, trends: next }), true;
    }
    if (req.method === 'POST' && p === '/api/genres/generate') {
      const b = await readBody(req);
      const out = await storyGate.run(() => generateCustomGenreStory({
        genre: b.genre,
        idea: b.idea || '',
        pastedNotes: b.pastedNotes || '',
        trendTitle: b.trendTitle || '',
        pillar: b.pillar || 'all',
        scenes: b.scenes || 6,
        previous: b.previous || null,
        useAi: b.useAi !== false,
      }));
      return json(res, 200, out), true;
    }
    if (req.method === 'DELETE' && p.startsWith('/api/genres/history/')) {
      const g = p.slice('/api/genres/history/'.length);
      if (g === 'compost') dbSetKv(KV_COMPOST_HIST, []);
      else if (g === 'twenty4') dbSetKv(KV_T24_HIST, []);
      else return json(res, 400, { error: 'Unknown genre' }), true;
      return json(res, 200, { ok: true }), true;
    }
    return json(res, 405, { error: 'method' }), true;
  } catch (e) {
    console.error('[custom-genres]', e.message || e);
    return json(res, e.statusCode || 500, { error: e.message || 'custom-genres error' }), true;
  }
}
