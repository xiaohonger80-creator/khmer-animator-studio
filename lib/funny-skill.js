// Server-side integration of the installed `2d-funny-khmer-cartoon` skill.
// Loads skill references & examples, converts skill `project.json` files into playable Studio stories,
// and generates 60-second vertical 2D Khmer comedy stories following `story-beats.md` & `sound-design.md`.
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ROLES, PROPS } from '../public/js/catalog.js';
import { findThings } from '../public/js/names.js';
import { analyzeKhmerName, analyzeDialogueForCharacter } from '../public/js/khmer-identity.js';
import { loadConfig } from './ai-draw.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILL_DIR = path.join(ROOT, '.agents', 'skills', '2d-funny-khmer-cartoon');

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};
async function readBody(req, limit = 4e6) {
  const chunks = [];
  let n = 0;
  for await (const c of req) { n += c.length; if (n > limit) throw new Error('ឯកសារធំពេក'); chunks.push(c); }
  const s = Buffer.concat(chunks).toString('utf8').trim();
  return s ? JSON.parse(s) : {};
}

// 10 comedy ideas matching SKILL.md Step 0 categories
export const COMEDY_IDEAS = [
  { id: 'grandma_live', cat: 'យាយ និងចៅ · លក់អនឡាញ', title_km: 'យាយចង់លក់បន្លែតាមឡាយ', example: 'grandma-grandson-comedy.json' },
  { id: 'rooster', cat: 'ជីវិតភូមិ', title_km: 'មាន់រងាវត្រង់ម៉ោង', example: 'cambodian-village-comedy.json' },
  { id: 'wifi', cat: 'បច្ចេកវិទ្យាថ្មី', title_km: 'តាស្មានថា Wi-Fi ជាថ្នាំបាញ់មូស' },
  { id: 'market_discount', cat: 'ផ្សារ', title_km: 'មីងលក់នំបញ្ចុក បញ្ចុះតម្លៃច្រឡំសូន្យ' },
  { id: 'school_homework', cat: 'សាលារៀន', title_km: 'កិច្ចការផ្ទះដែលឆ្កែមិនព្រមស៊ី' },
  { id: 'food_stall', cat: 'តូបអាហារ', title_km: 'គុយទាវហឹរកម្រិតភ្លើងនាគ' },
  { id: 'neighbor_mango', cat: 'អ្នកជិតខាង', title_km: 'ផ្លែស្វាយឆ្លងរបង អ្នកណាជាម្ចាស់' },
  { id: 'farm_scarecrow', cat: 'ស្រែចម្ការ', title_km: 'ទីងមោងសង្ហាពេក ចាបនាំគ្នាមកថតរូប' },
  { id: 'family_diet', cat: 'គ្រួសារ', title_km: 'ពុកតមអាហារពេលយប់ តែទូទឹកកកបើកឯង' },
  { id: 'online_order', cat: 'លក់អនឡាញ', title_km: 'កុម្ម៉ង់ឆ្នាំងបាយតាមអនឡាញ បានឆ្នាំងតុក្កតា' },
];

// ---------- Map skill project.json -> Studio story shape ----------
function parseAge(raw) {
  const s = String(raw || '').replace(/[០-៩]/g, d => String(d.charCodeAt(0) - 0x17e0));
  const nums = [...s.matchAll(/\d{1,3}/g)].map(m => Number(m[0])).filter(n => n > 0 && n <= 120);
  if (!nums.length) return null;
  if (nums.length >= 2) return Math.round((nums[0] + nums[1]) / 2);
  return nums[0];
}

// Strip comparative/relational phrases (e.g. "taller than Grandma", "next to Grandpa") so they never hijack identity!
function ownIdentityText(ch) {
  const nameTxt = `${ch.name_km || ''} ${ch.name_en || ''}`.trim();
  const extraRaw = `${ch.clothing || ''} ${ch.hairstyle || ''} ${ch.lock || ''}`;
  const cleanedExtra = extraRaw
    .replace(/\b(?:taller|shorter|older|younger|smaller|bigger|next|beside|behind|near|with|of|than|like|from)\s+(?:the\s+)?(?:grandma|grandmother|grandpa|grandfather|mother|mom|father|dad|aunt|uncle|boy|girl|kid|child|man|woman|grandson|granddaughter)\b/gi, ' ')
    .replace(/(?:ជាមួយ|ក្បែរ|របស់|នៃ|ជាង)\s*(?:លោក)?(?:យាយ|តា|ពុក|ម៉ែ|មីង|ពូ|ចៅ|កូន)/g, ' ');
  return { nameTxt: nameTxt.toLowerCase(), extraTxt: cleanedExtra.toLowerCase() };
}

function inferGender(ch) {
  // Priority 1: Explicit top-level gender, then voice.gender
  const explicit = String(ch.gender || ch.voice?.gender || '').toLowerCase();
  if (/\b(?:female|woman|girl|lady|she|her)\b|ស្រី/.test(explicit)) return 'f';
  if (/\b(?:male|man|boy|he|his)\b|ប្រុស/.test(explicit)) return 'm';
  // Priority 2: Word-boundary Khmer name analysis (never turns "សុជាតា", "ធីតា", "នីតា" into male!)
  const info = analyzeKhmerName(ch.name_km || '', ch.name_en || '');
  if (info.gender) return info.gender;
  // Priority 3: Gendered politeness/description fallback
  const { extraTxt } = ownIdentityText(ch);
  if (/\b(?:female|cambodian woman|young woman|old woman|girl)\b/.test(extraTxt)) return 'f';
  if (/\b(?:male|cambodian man|young man|old man|boy)\b/.test(extraTxt)) return 'm';
  return 'm';
}

function inferLook(ch, dlgLines = [], allBeats = []) {
  const { nameTxt, extraTxt } = ownIdentityText(ch);
  const full = `${nameTxt} ${extraTxt}`;
  const nameInfo = analyzeKhmerName(ch.name_km || '', ch.name_en || '');
  // STEP 1: Analyze dialogue sentences FIRST before casting!
  const dlgBeats = allBeats.length
    ? allBeats
    : dlgLines.map(text => ({ who: ch.id, name: ch.name_km || '', text, isDialogue: true }));
  const dlg = analyzeDialogueForCharacter({ name: ch.name_km || '', role: ch.id, beats: dlgBeats });

  let fem = inferGender(ch) === 'f';
  if (!ch.gender && !ch.voice?.gender && dlg.gender) fem = dlg.gender === 'f';
  const age = parseAge(ch.age) ?? parseAge(ch.voice?.age);

  // Explicit dialogue role claim
  if (dlg.roleHint === 'singer' || nameInfo.isCelebrity) return 'singer';
  if (dlg.roleHint === 'doctor') return fem ? 'doctorf' : 'doctor';
  if (dlg.roleHint === 'teacher') return fem ? 'teacher' : 'man';
  if (dlg.roleHint === 'police') return 'police';
  if (nameInfo.isBossOrOfficial) return fem ? 'officef' : 'office';

  // 1. Check explicit role in the character's OWN name first (strict word-boundary Khmer matching!)
  if (/monk|ព្រះសង្ឃ|លោកសង្ឃ/.test(nameTxt)) return 'monk';
  if (/doctor|nurse|គ្រូពេទ្យ|ពេទ្យ/.test(nameTxt)) return fem ? 'doctorf' : 'doctor';
  if (/police|soldier|ប៉ូលិស|ប៉ូលីស|នគរបាល/.test(nameTxt)) return 'police';
  if (/teacher|លោកគ្រូ|អ្នកគ្រូ/.test(nameTxt)) return fem ? 'teacher' : 'man';
  if (/princess|ព្រះនាង/.test(nameTxt)) return 'princess';
  if (/prince|ព្រះអង្គម្ចាស់/.test(nameTxt)) return 'prince';
  if (/king|ស្តេច|ស្ដេច|ព្រះរាជា/.test(nameTxt)) return 'king';
  if (/yakshini|យក្ខិនី/.test(nameTxt)) return 'yakf';
  if (/yaksha|yak|ogre|យក្ស/.test(nameTxt)) return fem ? 'yakf' : 'yak';
  if (/apsara|goddess|ទេពអប្សរ|ទេពធីតា/.test(nameTxt)) return 'angelf';
  if (/angel|deva|ទេវតា/.test(nameTxt)) return fem ? 'angelf' : 'angel';
  if (/robot|រ៉ូបូត|មនុស្សយន្ត/.test(nameTxt)) return 'robot';
  if (nameInfo.isElderF) return 'grandma';
  if (nameInfo.isElderM && dlg.ageHint !== 'young' && dlg.ageHint !== 'child') return 'grandpa';
  if (dlg.ageHint === 'elder') return fem ? 'grandma' : 'grandpa';
  if (dlg.ageHint === 'child') return fem ? 'kidf' : 'kid';
  if (dlg.ageHint === 'young') return (age && age <= 12) ? (fem ? 'kidf' : 'kid') : (fem ? 'girl' : 'boy');
  if (nameInfo.isYoung) return (age && age >= 13) ? (fem ? 'girl' : 'boy') : (fem ? 'kidf' : 'kid');
  if (/granddaughter|ចៅស្រី/.test(nameTxt)) return (age && age >= 13) ? 'girl' : 'kidf';
  if (/grandson|ចៅប្រុស/.test(nameTxt)) return (age && age >= 13) ? 'boy' : 'kid';
  if (/mother|mom|ម្តាយ|ម្ដាយ|ម៉ែ|ម៉ាក់/.test(nameTxt)) return (age && age >= 55) ? 'grandma' : 'mother';
  if (/father|dad|ឪពុក|ពុក|ប៉ា/.test(nameTxt)) return (age && age >= 55) ? 'grandpa' : 'father';
  if (/aunt|មីង/.test(nameTxt) && nameInfo.title === 'មីង') return (age && age >= 55) ? 'grandma' : 'woman';
  if (/uncle|ពូ/.test(nameTxt) && nameInfo.title === 'ពូ') return (age && age >= 55) ? 'grandpa' : 'man';
  if (/farmer|កសិករ/.test(nameTxt)) return fem ? 'woman2' : 'farmer';
  if (/chef|cook|ចុងភៅ/.test(nameTxt)) return 'chef';

  // 2. Check explicit numeric age bracket (never overridden by comparative lock text!)
  if (age !== null) {
    if (age >= 55) return fem ? 'grandma' : 'grandpa';
    if (age <= 12) return fem ? 'kidf' : 'kid';
    if (age <= 24) return fem ? 'girl' : 'boy';
    return fem ? 'woman' : 'man';
  }

  // 3. Fallback to cleaned role/occupation words in description
  if (/doctor|nurse|ពេទ្យ/.test(full)) return fem ? 'doctorf' : 'doctor';
  if (/police|ប៉ូលិស/.test(full)) return 'police';
  if (/farmer|កសិករ/.test(full)) return fem ? 'woman2' : 'farmer';
  if (/student|សិស្ស|child|kid|little boy|little girl|ក្មេង/.test(full)) return fem ? 'kidf' : 'kid';
  if (/young woman|young man|teen/.test(full)) return fem ? 'girl' : 'boy';
  if (/elderly|old woman|old man|senior/.test(full)) return fem ? 'grandma' : 'grandpa';
  return fem ? 'woman' : 'man';
}

function inferPlace(loc = '') {
  const s = String(loc).toLowerCase();
  if (/kitchen|stove|ផ្ទះបាយ/.test(s)) return 'kitchen';
  if (/market|stall|shop|ផ្សារ|តូប/.test(s)) return 'market';
  if (/school|class|សាលា/.test(s)) return 'school';
  if (/field|rice|farm|ស្រែ/.test(s)) return 'field';
  if (/garden|orchard|សួន/.test(s)) return 'garden';
  if (/river|lake|pond|ទន្លេ/.test(s)) return 'river';
  if (/road|street|ផ្លូវ/.test(s)) return 'road';
  if (/town|city|ទីក្រុង/.test(s)) return 'town';
  if (/hospital|ពេទ្យ/.test(s)) return 'hospital';
  if (/forest|ព្រៃ/.test(s)) return 'forest';
  if (/festival|បុណ្យ/.test(s)) return 'festival';
  if (/bedroom|inside|living room|home|room|ក្នុងផ្ទះ|បន្ទប់/.test(s)) return 'home';
  return 'village';
}

function inferTime(loc = '', desc = '') {
  const s = `${loc} ${desc}`.toLowerCase();
  if (/midnight|night|dark(?! hair| skin)|យប់(?!មិញ)|រាត្រី|អធ្រាត្រ|កណ្តាលយប់|កណ្ដាលយប់|(?<!សក់|ពណ៌)ងងឹត(?!មុខ|ភ្នែក)|ងងឺត(?!មុខ|ភ្នែក)|ព្រះចន្ទ/.test(s)) return 'night';
  if (/evening|sunset|dusk|twilight|late afternoon|ល្ងាច(?!មិញ)|ព្រលប់|រសៀលជ្រេ|ថ្ងៃជ្រេ|ថ្ងៃលិច|អាទិត្យលិច/.test(s)) return 'dusk';
  if (/morning|dawn|sunrise|daybreak|ព្រឹក(?!មិញ|ល្ងាច)|ព្រឺក(?!មិញ|ល្ងាច)|ព្រលឹម|ទៀបភ្លឺ|ជិតភ្លឺ|ភ្លឺស្រាង|ភ្លឺឡើង|ដល់ភ្លឺ|ថ្ងៃរះ|មាន់រងាវ/.test(s)) return 'dawn';
  if (/noon|midday|afternoon|daytime|ពេលថ្ងៃ|ថ្ងៃត្រង់|រសៀល|ថ្ងៃភ្លឺ|មេឃភ្លឺ|ភ្លឺស្វាង|ភ្លឺច្បាស់/.test(s)) return 'day';
  return 'day';
}

function inferAction(text = '', isSpeaker = false) {
  const s = String(text).toLowerCase();
  if (/motorbike|scooter|ម៉ូតូ/.test(s)) return 'motorbike';
  if (/bicycle|bike|កង់/.test(s)) return 'bicycle';
  if (/phone|live|ឡាយ|ទូរសព្ទ|ទូរស័ព្ទ/.test(s)) return 'phone';
  if (/sleep|nap|bed|ដេក|គេង/.test(s)) return 'sleep';
  if (/sit|lounge|hammock|អង្គុយ|អង្រឹង/.test(s)) return 'sit';
  if (/run|dash|sprint|រត់/.test(s)) return 'run';
  if (/walk|step|ដើរ/.test(s)) return 'walk';
  if (/jump|hop|លោត/.test(s)) return 'jump';
  if (/dance|រាំ/.test(s)) return 'dance';
  if (/cheer|celebrat|victorious|អបអរ/.test(s)) return 'cheer';
  if (/laugh|grin|សើច/.test(s)) return 'laugh';
  if (/cry|sob|tear|យំ/.test(s)) return 'cry';
  if (/shock|jaw drop|gasp|ភ្ញាក់/.test(s)) return 'shock';
  if (/scared|fear|trembl|ភ័យ|ខ្លាច/.test(s)) return 'scared';
  if (/angry|furious|shout|yell|ខឹង|ស្រែក/.test(s)) return 'angry';
  if (/point|ចង្អុល/.test(s)) return 'point';
  if (/nod|ងក់/.test(s)) return 'nod';
  if (/wave|បក់/.test(s)) return 'wave';
  if (/carry|lift|basket|លី|កន្ត្រក|លើក/.test(s)) return 'carry';
  if (/cook|ចម្អិន|ស្ល/.test(s)) return 'cook';
  if (/eat|ញ៉ាំ/.test(s)) return 'eat';
  if (/think|confus|squint|ឆ្ងល់|គិត/.test(s)) return 'think';
  return isSpeaker ? 'talk' : 'idle';
}

function inferEmotion(text = '') {
  const s = String(text).toLowerCase();
  if (/shock|jaw drop|wide eye|gasp|ភ្ញាក់|ហា៎|អុញ|អូហូ/.test(s)) return { base: 'surprised', fx: 'surprised' };
  if (/laugh|giggle|chuckle|សើច|ហាៗ|ហិៗ/.test(s)) return { base: 'happy', fx: 'laugh' };
  if (/cry|sob|tear|យំ|ហ៊ឺៗ|ទឹកភ្នែក/.test(s)) return { base: 'sad', fx: 'cry' };
  if (/scared|fear|panic|terror|ភ័យ|ខ្លាច|ញ័រ/.test(s)) return { base: 'scared', fx: 'scared' };
  if (/angry|furious|irritat|annoy|mad|ខឹង|មួម៉ៅ/.test(s)) return { base: 'angry', fx: 'angry' };
  if (/excit|thrill|yay|wow|រំភើប|វ៉ាវ|អស្ចារ្យ/.test(s)) return { base: 'happy', fx: 'excited' };
  if (/smug|proud|boast|អួត|មានមោទនភាព|ថៅកែ/.test(s)) return { base: 'happy', fx: 'smug' };
  if (/confus|suspicio|what|huh|ឆ្ងល់|សង្ស័យ|ម៉េច|អី/.test(s)) return { base: 'neutral', fx: 'confused' };
  if (/exhaust|tired|slump|dizzy|faint|collapse|អស់កម្លាំង|វិលមុខ|ហត់|សន្លប់/.test(s)) return { base: 'sad', fx: 'dizzy' };
  if (/love|blush|shy|heart|ស្រឡាញ់|អៀន/.test(s)) return { base: 'happy', fx: 'love' };
  if (/happy|smile|grin|celebrat|សប្បាយ|ញញឹម|អបអរ/.test(s)) return { base: 'happy', fx: 'happy' };
  if (/deadpan|punchline|twist|absurd|កំប្លែង|ហួសចិត្ត/.test(s)) return { base: 'neutral', fx: 'comedy' };
  return { base: 'neutral', fx: 'comedy' };
}

function inferView(camera = '') {
  const c = String(camera).toLowerCase();
  if (/close|zoom/.test(c)) return 'close';
  if (/wide|pan/.test(c)) return 'wide';
  if (/detail|insert/.test(c)) return 'detail';
  return 'mid';
}

export function convertSkillProject(project) {
  if (!project || !Array.isArray(project.scenes) || !Array.isArray(project.characters)) {
    throw new Error('ទម្រង់ឯកសារ Skill project.json មិនត្រឹមត្រូវ');
  }
  const roleMap = {};
  const cast = [];
  const visibleChars = project.characters.filter(c => !c.offscreen);
  const offChars = project.characters.filter(c => c.offscreen);
  const dlgByChar = new Map();
  const allSkillBeats = [];
  for (const s of project.scenes) {
    for (const [cid, line] of Array.isArray(s.dialogue) ? s.dialogue : []) {
      const txt = String(line || '');
      if (!dlgByChar.has(cid)) dlgByChar.set(cid, []);
      dlgByChar.get(cid).push(txt);
      allSkillBeats.push({ who: cid, name: project.characters.find(x => x.id === cid)?.name_km || '', text: txt, isDialogue: cid !== '__N__' });
    }
  }
  const usedLooks = new Set();
  const LOOK_ALT = { grandma: 'grandma2', grandpa: 'grandpa2', woman: 'woman2', man: 'man2', girl: 'girl2', boy: 'sporty' };
  [...visibleChars, ...offChars].slice(0, ROLES.length).forEach((ch, idx) => {
    const role = ROLES[idx];
    roleMap[ch.id] = { role, offscreen: Boolean(ch.offscreen) };
    let look = inferLook(ch, dlgByChar.get(ch.id) || [], allSkillBeats);
    if (usedLooks.has(look) && LOOK_ALT[look]) look = LOOK_ALT[look];
    usedLooks.add(look);
    const gender = (ch.gender || ch.voice?.gender)
      ? inferGender(ch)
      : (['grandma', 'grandma2', 'mother', 'woman', 'woman2', 'girl', 'girl2', 'kidf', 'doctorf', 'officef', 'teacher', 'princess', 'singer', 'angelf', 'yakf', 'sportyf'].includes(look) ? 'f' : 'm');
    cast.push({
      role,
      name_km: ch.name_km || ch.name_en || ch.id,
      name_en: ch.name_en || ch.name_km || ch.id,
      gender,
      look,
    });
  });

  const scenes = project.scenes.map((s, idx) => {
    const place = inferPlace(s.location);
    const time = inferTime(s.location, s.description);
    const fullMeta = `${s.description || ''} ${s.actions || ''} ${s.faces || ''} ${s.body || ''} ${s.comedy || ''} ${s.image || ''} ${s.motion || ''}`;
    const emo = inferEmotion(`${s.faces || ''} ${s.comedy || ''} ${s.description || ''}`);
    const sfxText = String(s.sfx || '').toLowerCase();
    const view = inferView(s.camera);

    const onStage = (s.characters || []).map(cid => roleMap[cid]).filter(x => x && !x.offscreen).map(x => x.role);
    const actors = (onStage.length ? onStage : [cast[0].role]).map((role, i, arr) => ({
      role,
      x: arr.length === 1 ? 0 : arr.length === 2 ? (i ? 0.42 : -0.42) : -0.65 + i * 0.65,
    }));

    const propHits = [...new Set(findThings(`${s.description || ''} ${s.image || ''} ${s.actions || ''} ${s.location || ''}`).map(h => h[1]))]
      .filter(k => PROPS.includes(k))
      .slice(0, 3);
    const props = propHits.map((name, i) => ({ name, x: [0.76, -0.76, 0.05][i] }));

    const dlg = Array.isArray(s.dialogue) && s.dialogue.length ? s.dialogue : [['__N__', s.description || '']];
    const beats = dlg.map(([cid, line], bi) => {
      const mapped = roleMap[cid];
      const who = mapped && !mapped.offscreen ? mapped.role : 'n';
      const lineEmo = inferEmotion(`${line} ${s.faces || ''} ${s.comedy || ''}`);
      const mainActor = who !== 'n' ? who : actors[0].role;
      const act = inferAction(`${s.actions || ''} ${s.motion || ''} ${s.body || ''} ${line}`, who !== 'n');
      const actions = [{ role: mainActor, action: act, move_to: null, emotion: lineEmo.base }];
      for (const other of actors) {
        if (other.role !== mainActor) {
          actions.push({ role: other.role, action: 'idle', move_to: null, emotion: emo.base });
        }
      }
      return {
        who,
        km: String(line || s.description || '').trim(),
        en: String(s.description || '').trim(),
        view: bi === 0 ? view : undefined,
        actions,
        _emoFx: lineEmo.fx,
        _sfxCue: bi === 0 ? sfxText : '',
      };
    });

    return {
      title_km: String(s.description || `ឈុតទី ${idx + 1}`).slice(0, 50),
      title_en: String(s.location || `Scene ${idx + 1}`).slice(0, 50),
      place,
      time,
      weather: 'clear',
      mood: emo.fx === 'scared' || emo.fx === 'angry' ? 'tense' : emo.fx === 'cry' ? 'sad' : emo.fx === 'excited' ? 'happy' : 'funny',
      cut: idx === 0 ? 'iris' : 'cut',
      actors,
      props,
      growth_start: 0.5,
      growth_end: 0.5,
      beats,
    };
  });

  return {
    title_km: project.title_km || project.title || 'រឿងកំប្លែងខ្មែរ',
    title_en: project.title || 'Khmer Funny Cartoon',
    cast,
    scenes,
  };
}

// ---------- Instant Offline Funny Khmer Comedy Generator (follows SKILL.md 7-beat arc!) ----------
function buildOfflineComedy(ideaObj, customIdea = '') {
  const title = customIdea || ideaObj?.title_km || 'រឿងកំប្លែងភូមិខ្មែរ';
  const id = ideaObj?.id || 'custom';

  const templates = {
    wifi: {
      title_km: 'តាស្មានថា Wi-Fi ជាថ្នាំបាញ់មូស',
      title: 'Grandpa Thinks Wi-Fi Is Mosquito Spray',
      characters: [
        { id: 'C01', name_km: 'តាសុខ', name_en: 'Grandpa Sok', age: '68', gender: 'Male', lock: 'Grandpa' },
        { id: 'C02', name_km: 'ចៅដារ៉ា', name_en: 'Dara', age: '19', gender: 'Male', lock: 'Grandson' },
      ],
      scenes: [
        { duration: 5, camera: 'Quick Zoom', location: 'Village house yard, evening', characters: ['C01', 'C02'], description: 'តាសុខទះមូសខឹងខ្លាំង', actions: 'shout, slap', faces: 'angry', body: 'angry', comedy: 'absurd hook', dialogue: [['C01', 'ចៅអើយ! មូសខាំតាឡើងហើមមុខអស់ហើយ ទៅទិញវ៉ាយហ្វាយមកបាញ់តិចមើល!']], image: 'mosquito hammock village', sfx: 'thud, boing' },
        { duration: 6, camera: 'Static', location: 'Under the stilt house, evening', characters: ['C02', 'C01'], description: 'ចៅដារ៉ាឆ្ងល់ភាំង', actions: 'phone, think', faces: 'confused', body: 'confused', comedy: 'misunderstanding', dialogue: [['C02', 'ហា៎? វ៉ាយហ្វាយជាអ៊ីនធឺណិតណាតា មិនមែនថ្នាំបាញ់មូសទេ!']], image: 'phone chair', sfx: 'confused, pop' },
        { duration: 6, camera: 'Close', location: 'Village house yard, evening', characters: ['C01', 'C02'], description: 'តាអួតថាខ្លួនដឹងច្បាស់', actions: 'point', faces: 'smug', body: 'proud', comedy: 'confident wrong logic', dialogue: [['C01', 'អត់ទេ! ឮគេថាបើកវ៉ាយហ្វាយភ្លាម ក្មេងៗឈប់ចេញក្រៅផ្ទះ ប្រាកដជាមូសក៏ខ្លាចដែរ!']], image: 'chair', sfx: 'smug, ding' },
        { duration: 6, camera: 'Wide', location: 'Inside house, evening', characters: ['C01', 'C02'], description: 'តាយករ៉ោតទ័រមកបក់ដេញមូស', actions: 'wave, run', faces: 'excited', body: 'energetic', comedy: 'escalation', dialogue: [['C01', 'ទៅៗ! បាញ់វ៉ាយហ្វាយឱ្យពេញបន្ទប់មើល ម៉េចក៏អត់មានផ្សែងអ៊ីចឹង?']], image: 'table tv', sfx: 'whoosh, boing' },
        { duration: 6, camera: 'Close', location: 'Inside house, evening', characters: ['C02'], description: 'ចៅដារ៉ាភ័យពេលតារលាស់ខ្សែភ្លើង', actions: 'scared', faces: 'scared', body: 'tremble', comedy: 'chaos', dialogue: [['C02', 'អូយតា! កុំក្រឡុករ៉ោតទ័រអ៊ីចឹង ដាច់សេវាអស់ហើយ ខ្ញុំកំពុងលេងហ្គេម!']], image: 'phone', sfx: 'scared, scratch' },
        { duration: 6, camera: 'Close', location: 'Inside house, evening', characters: ['C01', 'C02'], description: 'ភ្លើងដាច់ មូសហើរមកវិញ', actions: 'shock', faces: 'shock', body: 'freeze', comedy: 'twist punchline', dialogue: [['C01', 'អុញ! វ៉ាយហ្វាយដាច់ភ្លាម មូសខាំតាថែមពីរដង!'], ['C02', 'ហ៊ឺៗ ហ្គេមចៅក៏ចាញ់ មូសក៏ខាំទៀត!']], image: 'mosquito candle', sfx: 'laugh, crickets' },
      ],
    },
    market_discount: {
      title_km: 'មីងលក់នំបញ្ចុក បញ្ចុះតម្លៃច្រឡំសូន្យ',
      title: 'Auntie Drops a Zero on Her Noodle Discount',
      characters: [
        { id: 'C01', name_km: 'មីងមាលា', name_en: 'Aunt Mealea', age: '42', gender: 'Female', lock: 'Auntie' },
        { id: 'C02', name_km: 'ពូសំណាង', name_en: 'Uncle Samnang', age: '45', gender: 'Male', lock: 'Uncle' },
      ],
      scenes: [
        { duration: 5, camera: 'Quick Zoom', location: 'Cambodian market stall, morning', characters: ['C01'], description: 'មីងមាលាសប្បាយសរសេរផ្លាកបញ្ចុះតម្លៃ', actions: 'write, cheer', faces: 'excited', body: 'happy', comedy: 'hook', dialogue: [['C01', 'ថ្ងៃនេះបញ្ចុះតម្លៃពិសេស! លក់ដាច់ពេញផ្សារហ្មងណា!']], image: 'stall plate vegetables', sfx: 'excited, ding' },
        { duration: 6, camera: 'Wide', location: 'Cambodian market stall, morning', characters: ['C02', 'C01'], description: 'ពូសំណាងរត់មកភ្ញាក់ផ្អើល', actions: 'run, shock', faces: 'shock', body: 'excited', comedy: 'discovery', dialogue: [['C02', 'អូហូមីង! នំបញ្ចុកមួយចានប្រាំរយរៀលមែនទេ? ឱ្យខ្ញុំម្ភៃចានភ្លាម!']], image: 'plate money', sfx: 'surprised, cash' },
        { duration: 6, camera: 'Close', location: 'Cambodian market stall, morning', characters: ['C01', 'C02'], description: 'មីងមាលាឆ្ងល់រួចភ្ញាក់ខ្លួន', actions: 'think, shock', faces: 'confused', body: 'shock', comedy: 'misunderstanding', dialogue: [['C01', 'អេ៎! ប្រាំពាន់រៀលតើពូ ម៉េចពូថាប្រាំរយ? អុញ! ខ្ញុំសរសេរបាត់លេខសូន្យមួយ!']], image: 'sign plate', sfx: 'confused, scratch' },
        { duration: 6, camera: 'Static', location: 'Cambodian market stall, morning', characters: ['C02', 'C01'], description: 'ពូសំណាងសើចអួត', actions: 'laugh, point', faces: 'laugh', body: 'smug', comedy: 'escalation', dialogue: [['C02', 'ហាៗៗ! ផ្លាកសរសេរម៉េច លក់តាមហ្នឹងណាមីង ប្រាំរយក៏ប្រាំរយ!']], image: 'plate', sfx: 'laugh, boing' },
        { duration: 6, camera: 'Close', location: 'Cambodian market stall, morning', characters: ['C01', 'C02'], description: 'មីងមាលាបញ្ចេញល្បិចតបវិញ', actions: 'cook', faces: 'smug', body: 'clever', comedy: 'twist punchline', dialogue: [['C01', 'បានតើពូ! នេះនំបញ្ចុកប្រាំរយរៀល មួយចានមាននំបីសរសៃ!']], image: 'plate spoon', sfx: 'smug, ding' },
        { duration: 5, camera: 'Close', location: 'Cambodian market stall, morning', characters: ['C02', 'C01'], description: 'ពូសំណាងយំហួសចិត្ត', actions: 'cry', faces: 'dizzy', body: 'slump', comedy: 'held reaction', dialogue: [['C02', 'ហ៊ឺៗ បីសរសៃនេះ ខ្ញុំសុំថែមទឹកសម្លមួយស្លាបព្រាផងមីង!']], image: 'plate', sfx: 'cry, crickets' },
      ],
    },
  };

  if (templates[id]) return convertSkillProject(templates[id]);

  // Dynamic 7-beat Khmer Comedy for any of the remaining titles or custom user idea!
  return convertSkillProject({
    title_km: title,
    title: 'Khmer Village Comedy',
    characters: [
      { id: 'C01', name_km: 'យាយសុខ', name_en: 'Grandma Sok', age: '66', gender: 'Female', lock: 'Grandma' },
      { id: 'C02', name_km: 'ចៅវិសាល', name_en: 'Visal', age: '20', gender: 'Male', lock: 'Grandson' },
    ],
    scenes: [
      { duration: 5, camera: 'Quick Zoom', location: 'Village house yard, morning', characters: ['C01'], description: `ចាប់ផ្តើមរឿង៖ ${title}`, actions: 'shock', faces: 'excited', body: 'energetic', comedy: 'absurd hook', dialogue: [['C01', `ចៅអើយ! ថ្ងៃនេះយាយមានរឿងធំអំពី «${title}» ណា! មកមើលភ្លាម!`]], image: 'basket chicken', sfx: 'rooster, excited' },
      { duration: 6, camera: 'Static', location: 'Village house yard, morning', characters: ['C02', 'C01'], description: 'ចៅវិសាលឆ្ងល់', actions: 'walk, think', faces: 'confused', body: 'curious', comedy: 'goal', dialogue: [['C02', 'មានរឿងអីហ្នឹងយាយ? មើលទៅយាយរំភើបម្ល៉េះ!']], image: 'phone', sfx: 'confused, pop' },
      { duration: 6, camera: 'Close', location: 'Village house yard, morning', characters: ['C01', 'C02'], description: 'យាយអួតពីផែនការពិសេស', actions: 'point', faces: 'smug', body: 'proud', comedy: 'misunderstanding', dialogue: [['C01', 'យាយគិតឃើញគំនិតអស្ចារ្យហើយ! ធានាថាអ្នកភូមិសរសើរពេញភូមិហ្មង!']], image: 'table', sfx: 'smug, ding' },
      { duration: 6, camera: 'Wide', location: 'Market, day', characters: ['C01', 'C02'], description: 'កាន់តែវឹកវរឡើង', actions: 'run, wave', faces: 'scared', body: 'panic', comedy: 'escalation', dialogue: [['C02', 'អូយយាយ! ឈប់សិន! ធ្វើអ៊ីចឹងប្រយ័ត្នច្រឡំធំណាយាយ!'], ['C01', 'អត់អីទេចៅ! ទុកឱ្យយាយចាត់ការ!']], image: 'stall basket', sfx: 'scared, whoosh' },
      { duration: 6, camera: 'Mid', location: 'Market, day', characters: ['C01', 'C02'], description: 'ជោគជ័យភ្លាមៗ សប្បាយខ្លាំង', actions: 'cheer, laugh', faces: 'laugh', body: 'celebrate', comedy: 'payoff', dialogue: [['C01', 'ហាៗៗ! ឃើញទេចៅ ជោគជ័យមែនទែន! យាយប្រាប់ហើយថាមិនខុសទេ!']], image: 'money flowers', sfx: 'laugh, cash' },
      { duration: 6, camera: 'Close', location: 'Village house yard, evening', characters: ['C02', 'C01'], description: 'បញ្ចប់បែបកំប្លែងហួសចិត្ត', actions: 'cry, sit', faces: 'dizzy', body: 'exhausted', comedy: 'twist punchline', dialogue: [['C01', 'អូហូ! តែយាយភ្លេចប្រាប់ លុយចំណេញយាយទុក ឯការងារសម្អាតចៅអ្នកធ្វើណា!'], ['C02', 'ហ៊ឺៗ! យាយអើយ លើកក្រោយចៅអត់ជឿយាយទៀតទេ!']], image: 'broom hammock', sfx: 'scratch, cry' },
    ],
  });
}

async function generateWithAI(idea, cfg) {
  const [skillMd, beatsMd] = await Promise.all([
    readFile(path.join(SKILL_DIR, 'SKILL.md'), 'utf8').catch(() => ''),
    readFile(path.join(SKILL_DIR, 'references', 'story-beats.md'), 'utf8').catch(() => ''),
  ]);
  const prompt = `Follow this Khmer 2D Comedy Skill to write ONE 60-second funny Khmer cartoon JSON project.
${beatsMd}
Idea: ${idea}
Rules:
- Natural spoken Khmer with particles (ណា, ហ្នឹង, អី, ទៅ, ផង, អ៊ីចឹង, អត់, ម៉េច). Spell numbers in Khmer words.
- 6 to 8 scenes (duration 5-8s each), rich facial emotions (excited, confused, smug, scared, angry, laugh, cry, shock, dizzy) and comedy SFX (boing, pop, ding, cash, scratch, crickets, thud, rooster, laugh, cry, scared).
- Return ONLY JSON matching:
{
  "title": "English title",
  "title_km": "Khmer title",
  "category": "Comedy",
  "story_km": "short Khmer summary",
  "characters": [{ "id": "C01", "name_km": "...", "name_en": "...", "age": "65", "gender": "Female", "lock": "..." }],
  "scenes": [{ "duration": 6, "camera": "Quick Zoom|Static|Close|Wide", "location": "village yard, morning", "characters": ["C01"], "description": "Khmer scene title", "actions": "...", "faces": "excited|confused|smug|scared|angry|laugh|cry|shock|dizzy", "body": "...", "comedy": "...", "dialogue": [["C01", "Khmer line"]], "image": "props mentioned", "sfx": "boing, laugh" }]
}`;

  const extract = t => { const s = String(t || ''); const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('bad json'); return JSON.parse(s.slice(a, b + 1)); };
  const geminiKey = cfg.geminiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (geminiKey) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.geminiModel || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.85, responseMimeType: 'application/json' } }),
      signal: AbortSignal.timeout(40000),
    });
    const j = await r.json();
    if (r.ok) return extract((j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''));
  }
  const anthropicKey = cfg.anthropicKey || process.env.ANTHROPIC_API_KEY;
  if (anthropicKey) {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    const client = new Anthropic(cfg.anthropicKey ? { apiKey: cfg.anthropicKey } : {});
    const msg = await client.beta.messages.create({
      model: 'claude-opus-5-5', max_tokens: 4500, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }],
    });
    return extract(msg.content.filter(b => b.type === 'text').map(b => b.text).join(''));
  }
  // Try Ollama if running locally (prefer GPU-friendly <= 9.5GB model & safer num_ctx to avoid runner crash)
  const tags = await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(1200) }).then(r => r.json()).catch(() => null);
  const cands = (tags?.models || []).filter(m => !/embed/i.test(m.name)).sort((a, b) => ((b.size <= 9.5e9) - (a.size <= 9.5e9)) || (b.size - a.size));
  const model = cands[0]?.name;
  if (model) {
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      const r = await fetch('http://127.0.0.1:11434/api/chat', {
        method: 'POST',
        body: JSON.stringify({ model, stream: false, format: 'json', keep_alive: '2m', options: { num_ctx: 4096, num_predict: 2600 }, messages: [{ role: 'user', content: prompt }] }),
        signal: AbortSignal.timeout(90000),
      });
      if (r.ok) {
        const j = await r.json();
        if (!j.error) return extract(j.message?.content || '');
        if (tryNo === 0 && /wsarecv|forcibly closed|EOF/i.test(j.error)) { await new Promise(w => setTimeout(w, 1500)); continue; }
      }
      break;
    }
  }
  return null;
}

// ---------- HTTP Router (/api/funny-skill/*) ----------
export async function handleFunnySkill(req, res, p) {
  if (!p.startsWith('/api/funny-skill')) return false;

  if (req.method === 'GET' && p === '/api/funny-skill') {
    const [skillMd, beatsMd, visualMd, soundMd] = await Promise.all([
      readFile(path.join(SKILL_DIR, 'SKILL.md'), 'utf8').catch(() => ''),
      readFile(path.join(SKILL_DIR, 'references', 'story-beats.md'), 'utf8').catch(() => ''),
      readFile(path.join(SKILL_DIR, 'references', 'visual-style.md'), 'utf8').catch(() => ''),
      readFile(path.join(SKILL_DIR, 'references', 'sound-design.md'), 'utf8').catch(() => ''),
    ]);
    json(res, 200, {
      installed: Boolean(skillMd),
      skillPath: '.agents/skills/2d-funny-khmer-cartoon',
      ideas: COMEDY_IDEAS,
      docs: { skill: skillMd, beats: beatsMd, visual: visualMd, sound: soundMd },
    });
    return true;
  }

  if (req.method === 'POST' && p === '/api/funny-skill/example') {
    try {
      const b = await readBody(req);
      const name = path.basename(String(b.file || 'grandma-grandson-comedy.json'));
      if (!/^[a-z0-9_-]+\.json$/i.test(name)) throw new Error('ឈ្មោះឯកសារមិនត្រឹមត្រូវ');
      const raw = JSON.parse(await readFile(path.join(SKILL_DIR, 'examples', name), 'utf8'));
      json(res, 200, { story: convertSkillProject(raw), project: raw });
    } catch (e) {
      json(res, 400, { error: e.message || 'អានឧទាហរណ៍មិនបាន' });
    }
    return true;
  }

  if (req.method === 'POST' && p === '/api/funny-skill/convert') {
    try {
      const b = await readBody(req);
      const project = b.project || b;
      json(res, 200, { story: convertSkillProject(project) });
    } catch (e) {
      json(res, 400, { error: e.message || 'បំប្លែងឯកសារ Skill មិនបាន' });
    }
    return true;
  }

  if (req.method === 'POST' && p === '/api/funny-skill/generate') {
    try {
      const b = await readBody(req);
      const ideaObj = COMEDY_IDEAS.find(x => x.id === b.ideaId);
      const customIdea = String(b.idea || '').trim().slice(0, 300);
      // If user clicked one of the official skill examples directly and didn't request fresh AI overwrite
      if (ideaObj?.example && !customIdea && !b.useAi) {
        const raw = JSON.parse(await readFile(path.join(SKILL_DIR, 'examples', ideaObj.example), 'utf8'));
        json(res, 200, { story: convertSkillProject(raw), source: 'skill-example' });
        return true;
      }
      if (b.useAi) {
        try {
          const cfg = await loadConfig();
          const proj = await generateWithAI(customIdea || ideaObj?.title_km || 'រឿងកំប្លែងភូមិខ្មែរ', cfg);
          if (proj?.scenes?.length) {
            json(res, 200, { story: convertSkillProject(proj), source: 'ai' });
            return true;
          }
        } catch (e) { console.error('[funny-skill:ai]', e.message || e); }
      }
      json(res, 200, { story: buildOfflineComedy(ideaObj, customIdea), source: 'skill-instant' });
    } catch (e) {
      json(res, 400, { error: e.message || 'បង្កើតរឿងកំប្លែងមិនបាន' });
    }
    return true;
  }

  json(res, 405, { error: 'method' });
  return true;
}
