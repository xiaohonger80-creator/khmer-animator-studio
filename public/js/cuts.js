// Decides where one scene ends and the next begins, from what the narrator says: a new place, a new time, a change of weather.
// The picture changes on the words that name the change, even in the middle of a sentence.
import { WORLD_PLACES_LIST } from './world-pack-data.js';
import { SCARY_INDOOR_PLACES } from './scary-horror-pack.js';

export const PLACE = [
  [/(?:មុខ|ក្រៅ|ក្រោម|ជុំវិញ|ក្រោយ)ផ្ទះ|ទីធ្លា(?:ផ្ទះ|ភូមិ)|outside the house|front yard/i, 'village'], [/(?:លើ|ឆ្លង(?:កាត់)?)ស្ពាន|(?:on|across|cross\w*) the bridge/i, 'bridge'],
  [/ទីស្មសាន|ផ្នូរ|កន្លែងកប់សព|\bcemetery\b|\bgraveyard\b/i, 'cemetery'],
  [/ដើមពោធិ៍|\bbanyan\b/i, 'banyan'],
  [/ដើមចេក|ចម្ការចេក|banana grove|\bbananatree\b/i, 'bananatree'],
  [/រោងសព|ផ្នូរបុរាណ|បន្ទប់សព|\bcrypt\b|\btomb\b/i, 'crypt'],
  [/មន្ទីរពេទ្យវិកលចរិត|ពេទ្យឆ្កួត|\basylum\b/i, 'asylum'],
  [/អណ្តូងទឹក|អណ្ដូងបុរាណ|well yard|haunted well/i, 'well_yard'],
  [/ឡៅតឿ|បន្ទប់ដំបូល|\battic\b/i, 'attic'],
  [/សមរភូមិ|វាលចម្បាំង|\bbattlefield\b|war zone/i, 'battlefield'],
  [/ពីរ៉ាមីត|អេហ្ស៊ីប|\bpyramid\b|\begypt\b/i, 'egypt_pyramid'],
  [/ភ្នំភ្លើង|ឡាវ៉ា|\bvolcano\b|\blava\b/i, 'volcano'],
  [/ទីក្រុងបាក់បែក|ទីក្រុងយក្ស|\bkaiju\b|ruined city/i, 'kaiju_city'],
  [/កោះពេជ្រ|\bkoh pich\b|diamond island/i, 'koh_pich'],
  [/ជ្រោះប៊ូស្រា|ទឹកជ្រោះប៊ូស្រា|\bbousra\b/i, 'bousra'],
  [/ឆ្នេរសីហនុ|កំពង់សោម|\bsihanoukville\b/i, 'sihanoukville'],
  [/រោងការ|មង្គលការ|ពិធីរៀបការ|\bkhmer wedding\b|\bwedding\b/i, 'khmer_wedding'],
  [/សង្វៀន|កន្លែងប្រដាល់|គុនខ្មែរ|\barena\b|boxing ring/i, 'arena'],
  [/មន្ទីរពេទ្យ|(?<!គ្រូ)ពេទ្យ(?!ប្រុស|ស្រី)|hospital|clinic/i, 'hospital'], [/រូងភ្នំ|គុហា|\bcave/i, 'cave'],
  [/ហាងកាហ្វេ|កាហ្វេ|\bcafe\b|\bcoffee shop\b/i, 'cafe'], [/ការិយាល័យ|ក្រុមហ៊ុន|\boffice\b|company/i, 'office'],
  [/ផ្សារទំនើប|មជ្ឈមណ្ឌលពាណិជ្ជកម្ម|\bmall\b|supermarket/i, 'mall'], [/ភោជនីយដ្ឋាន|ហាងអាហារ|\brestaurant\b/i, 'restaurant'],
  [/ស្ថានីយ៍|ចំណតឡាន|\bstation\b|bus stop/i, 'station'], [/ផ្សាររាត្រី|night ?market/i, 'nightmarket'],
  [/សួនកម្សាន្ត|សួនកុមារ|playground/i, 'playground'], [/ការដ្ឋាន|កន្លែងសំណង់|construction/i, 'construction'],
  [/ក្នុងថ្នាក់រៀន|ថ្នាក់រៀន|ក្នុងសាលា|បន្ទប់រៀន|\bclassroom\b|inside (?:the )?school/i, 'classroom'],
  [/បន្ទប់គេង|ក្នុងបន្ទប់គេង|\bbedroom\b/i, 'bedroom'],
  [/ខុនដូ|អាផាតមិន|ក្នុងអគារ|ជាន់លើ|បន្ទប់ទទួលភ្ញៀវ|\bapartment\b|\bcondo\b|inside (?:the )?building/i, 'apartment'],
  [/បណ្ណាល័យ|បន្ទប់អាន|\blibrary\b/i, 'library'],
  [/ក្នុងរាជវាំង|សាលបល្ល័ង្ក|បល្ល័ង្ក|throne room|inside (?:the )?palace/i, 'palace_hall'],
  [/ព្រះបរមរាជវាំង|រាជវាំង|វិមានទេវតា|ស្ថានសួគ៌|\bpalace\b|\bheaven\b/i, 'palace'], [/ទីក្រុងទំនើប|អគារខ្ពស់|មហាវិថី|skyscraper|downtown|\bcity\b/i, 'city'],
  [/ទីក្រុង|រាជធានី|ភ្នំពេញ|ផ្លូវធំ|\btown\b|street/i, 'town'],
  [/ប្រាសាទ|វត្តអារាម|(?<=ទៅ|នៅ|ក្នុង|ដល់|ចូល)វត្ត|temple|ruins|pagoda/i, 'ruins'], [/សាលារៀន|(?<!ក្រុម)សាលា(?!ក|ឃុំ)|school/i, 'school'], [/ផ្ទះបាយ|ចង្ក្រាន|kitchen/i, 'kitchen'],
  [/ផ្សារ|តូបលក់|market/i, 'market'], [/ផ្ទះចាស់|ផ្ទះខ្មោច|haunted/i, 'haunted'], [/កណ្ដាលបឹង|កណ្តាលបឹង|លើទឹក|ផ្ទៃទឹក|\blake\b|\blagoon\b/i, 'lake'], [/ទន្លេ|ស្ទឹង|បឹង|ត្រពាំង|មាត់ទឹក|សមុទ្រ|ឆ្នេរ|river|\bbeach\b/i, 'river'],
  [/ភ្នំ(?!ពេញ)|mountain|\bhill\b/i, 'mountain'], [/ព្រៃ(?!វែង)|forest|jungle|woods/i, 'forest'], [/សួនច្បារ|\bpark\b/i, 'park'], [/សួន|ចម្ការ|ចំការ|garden|orchard/i, 'garden'],
  [/វាលស្រែ|ស្រែ(?!ក)|rice field|\bfields?\b/i, 'field'], [/ពិធីបុណ្យ|បុណ្យ|festival/i, 'festival'], [/មន្ទីរពិសោធន៍|បន្ទប់បង្កើត|\blab\b/i, 'lab'], [/ភពផ្កាយ|ភពចម្លែក|ទីអវកាស|\bplanet\b|outer space/i, 'planet'],
  [/បន្ទប់|ផ្ទះ|\bhome\b|\bhouse\b|bedroom/i, 'home'], [/(?<!បាត់|វង្វេង)ផ្លូវ|\broad\b|\bpath\b/i, 'road'], [/(?<!អ្នក|មេ)ភូមិ|village/i, 'village'],
];
// What people do tells the place when nobody has named one.
const HINT = [[/ស្ពាន[^\s។]{0,10}បាក់|bridge (?:broke|collapsed|fell)/i, 'river'], [/ចម្អិន|ដាំបាយ|ស្លសម្ល|\bcook/i, 'kitchen'], [/ភ្ញាក់ពីគេង|គេងលក់|ចូលគេង|លើគ្រែ|\bbed\b|woke up/i, 'home'], [/នេសាទ|ស្ទូចត្រី|សំណាញ់|ហែលទឹក|អុំទូក|\bfishing\b|\bswim/i, 'river'], [/ច្រូត|ដកស្ទូង|ស្ទូងស្រូវ|ភ្ជួរ|ធ្វើស្រែ|harvest/i, 'field'], [/ស្រោចទឹក|ដាំបន្លែ|ដាំផ្កា|ដាំដើម|ជីកដី/i, 'garden'], [/រៀនសូត្រ|ក្នុងថ្នាក់|\blesson\b/i, 'school'], [/លក់បន្លែ|លក់ត្រី|ទិញបន្លែ|ទិញម្ហូប/i, 'market']];
export const TIME = [
  [/យប់(?!មិញ)(?:ជ្រៅ|ស្ងាត់|ជ្រុល|ម៉ោង)?|រាត្រី|អធ្រាត្រ|កណ្តាលយប់|កណ្ដាលយប់|ពាក់កណ្តាលយប់|ពាក់កណ្ដាលយប់|ចូលយប់|ដល់យប់|មេឃងងឹត|មេឃងងឺត|ភាពងងឹត|ពេលងងឹត|ងងឹតឈឹង|ងងឹតឈ្លប់|ងងឹតសូន្យ|(?<!សក់|ពណ៌|សម្បុរ|ភ្នែក|កែវ)ងងឹត(?!មុខ|ភ្នែក|ងុល|ស្រអាប់)|(?<!សក់|ពណ៌|សម្បុរ|ភ្នែក|កែវ)ងងឺត(?!មុខ|ភ្នែក|ងុល|ស្រអាប់)|ព្រះចន្ទ|ខែភ្លឺ|ផ្កាយពេញមេឃ|\b(?:mid)?night\b(?!mare)|\bdark(?:ness)?\b(?! hair| skin| blue| green| red| color)/i, 'night'],
  [/ព្រលឹម(?:ស្រាងៗ)?|ព្រឹក(?!មិញ|ល្ងាច)|ព្រឺក(?!មិញ|ល្ងាច)|ទៀបភ្លឺ|ជិតភ្លឺ|ភ្លឺស្រាងៗ|ភ្លឺឡើង|រហូតដល់ភ្លឺ|ដល់ភ្លឺ|អរុណ(?:ោទ័យ|រះ)?|ថ្ងៃរះ|អាទិត្យរះ|ព្រះអាទិត្យរះ|មាន់រងាវ|\bdawn\b|\bmorning\b|sunrise|daybreak/i, 'dawn'],
  [/ល្ងាច(?!មិញ)|ពេលរសៀលជ្រេ|រសៀលជ្រេ|ថ្ងៃជ្រេ|ពេលរសៀលទន់|រសៀលទន់|ថ្ងៃទន់|ថ្ងៃទាប|ថ្ងៃលិច|អាទិត្យលិច|ព្រះអាទិត្យលិច|ថ្ងៃអស្តង្គត|ថ្ងៃអស្ដង្គត|ព្រលប់(?:ៗ)?|សាយ័ណ្ហ|មេឃក្រហម|\bdusk\b|\bevening\b|sunset|twilight|late afternoon/i, 'dusk'],
  [/ថ្ងៃត្រង់|កណ្តាលថ្ងៃ|កណ្ដាលថ្ងៃ|ថ្ងៃក្តៅ|ថ្ងៃក្ដៅ|ថ្ងៃចែស|ពេលថ្ងៃ|ពេលរសៀល(?!ជ្រេ|ទន់)|រសៀល(?!ជ្រេ|ទន់)|ថ្ងៃភ្លឺ|មេឃភ្លឺ|ពេលភ្លឺ|ភ្លឺស្វាង|ភ្លឺច្បាស់|ព្រះអាទិត្យចាំង|ថ្ងៃខ្ពស់|ថ្ងៃរះខ្ពស់|\bday(?:time|light)?\b(?=[\s.,!?]|$)(?<!one day|next day|every day|that day|another day)|\bnoon\b|\bmidday\b|\bafternoon\b/i, 'day'],
  [/ម៉ោងមាស|ពន្លឺមាស|\bgolden hour\b/i, 'golden_hour'],
  [/ចន្ទក្រហម|ព្រះចន្ទក្រហម|រាត្រីឈាម|\bblood moon\b/i, 'blood_moon'],
];
const USUAL = /(?:រាល់|រៀងរាល់|ជារៀងរាល់|តែងតែ|បាយ|អាហារ|ម្ហូប|អាហារពេល|បាយពេល|every |each |តាំងពី|ចាប់ពី|ពី)(?:ពេល|ថ្ងៃ)?\s*$/i;
const TO_TIME = /(?:រហូតដល់|លុះដល់|ចូលដល់|ដល់ពេល|ដល់|កាន់តែ|ចាប់ផ្តើម|ចាប់ផ្ដើម|ឈានចូល|ប្រែក្លាយជា)\s*$/i;
const STOPS = /(?:ភ្លៀង|ព្យុះ)[^\s។]{0,8}(?:ឈប់|រាំង|ស្ងប់)|រាំងភ្លៀង|ឈប់ភ្លៀង|មេឃស្រឡះ|ថ្ងៃបើក|ភ្លឺស្រឡះ|(?:rain|storm) (?:stopped|ended)/i;
const SKY = [
  [/ឥន្ទធនូ|\brainbow\b/i, 'rainbow'],
  [/ព្រិលដុំ|\bhail(?:storm)?\b/i, 'hail'],
  [/ព្រិល(?:ធ្លាក់)?|\bsnow(?:ing|fall)?\b/i, 'snow'],
  [/ព្យុះខ្សាច់|\bsandstorm\b/i, 'sandstorm'],
  [/ផេះភ្នំភ្លើង|\bashfall\b/i, 'ashfall'],
  [/ផ្កាសាគូរ៉ា|សាគូរ៉ា|\bsakura\b|cherry blossom/i, 'sakura'],
  [/ផ្កាយដុះកន្ទុយ|ផ្កាយធ្លាក់|\bmeteor/i, 'meteor'],
  [/ពន្លឺអូរ៉ូរ៉ា|អូរ៉ូរ៉ា|\baurora\b/i, 'aurora'],
  [/(?<!គ្មាន|មុន)ព្យុះ|ផ្គរ(?:លាន់)?|រន្ទះ|ផ្លេកបន្ទោរ|ខ្យល់ព្យុះ|\bstorm\b|thunder/i, 'storm'],
  [/(?<!គ្មាន|មុន)ភ្លៀង[^\s។]{0,14}(?:ធ្លាក់|បង្អុរ|រលឹម|ខ្លាំង)|(?:ធ្លាក់|មេឃ|ត្រូវទឹក)ភ្លៀង|ពពកខ្មៅ|\brain(?:s|ed|ing)?\b/i, 'rain'],
  [/អ័ព្ទ(?:ក្រាស់)?|ចុះអ័ព្ទ|\bfog/i, 'fog'],
  [/ខ្យល់(?:បក់|ខ្លាំង|បោក)|\bwind(?:y| blew)/i, 'wind'],
];
export const skyOf = s => STOPS.test(s) ? 'clear' : SKY.find(([re]) => re.test(s))?.[1] || null;
// "the next morning", "three years later"
const SKIP = /(?:ថ្ងៃ|ព្រឹក|ព្រឺក|យប់|រាត្រី|ល្ងាច|ព្រលប់|សប្តាហ៍|សប្ដាហ៍|ខែ|ឆ្នាំ|រដូវ)(?:បន្ទាប់|ក្រោយ)|ស្អែក(?:ឡើង|ព្រឹក|ព្រឺក)?|ថ្ងៃស្អែក|ព្រឹកឡើង|ព្រឺកឡើង|លុះដល់(?:យប់|ព្រឹក|ព្រឺក|ល្ងាច|រសៀល|ភ្លឺ|ងងឹត)|(?:ថ្ងៃ|សប្តាហ៍|សប្ដាហ៍|ខែ|ឆ្នាំ|យូរ)[^\s។]{0,10}ក្រោយ|កន្លងផុត|\bthe next (?:day|morning|week|year)|\b(?:days?|weeks?|months?|years?) later/i;
const ONE_DAY = /^(?:នៅ)?(?:ថ្ងៃ|ព្រឹក|ព្រឺក|ល្ងាច|យប់|រាត្រី|ព្រលប់|រសៀល|ទៀបភ្លឺ)(?:មួយ|នោះ)|^លុះ|^one (?:day|morning|evening|night)|^that (?:night|evening|morning|afternoon)/i;
const MEANWHILE = /^(?:ទន្ទឹម(?:នឹង|គ្នា)|ក្នុងពេល(?:ជាមួយគ្នា|នោះដែរ)|ឯ(?:នៅ|ឯ)|ចំណែក(?:ឯ|នៅ)|meanwhile|at the same time|back at)/i;

const NEAR = /(?:ជាប់|ជិត|ក្បែរ|ឆ្ងាយពី|near|beside|next to|by)(?:មាត់|នឹង)?\s*(?:the |a )?$/i, FROM = /(?:ពី|from|left|leaves?|out of)(?:ក្នុង|លើ)?\s*(?:the |a |his |her |their )?$/i;
const GO = /(?:ដល់|ចូល|ទៅ|មក|ឡើង|ឆ្លង|ឆ្លងកាត់|\bto|into|reach(?:ed|es)?|enter(?:ed|s)?)[^\s។,]{0,9}\s?(?:the |a |his |her |their )?$|(?:went|go(?:es)?|came|comes?|returned|ran|walked|arrived|back) (?:back )?(?:at |in )?$/i, AT = /(?:នៅ|ក្នុង|លើ|តាម|ឯ|កណ្តាល|កណ្ដាល|\bin|\bat|\bon|inside|through|along)[^\s។,]{0,6}\s?(?:the |a |his |her |their )?$/i;
const HABIT = /រាល់(?:ថ្ងៃ|ព្រឹក|ព្រឺក|ល្ងាច|យប់)|តែងតែ|ជានិច្ច|\bevery (?:day|morning|evening|night)\b|\balways\b/i; // what usually happens does not move the story
const UNREAL = /ចង់|ប្រាថ្នា|ស្រមៃ|សុបិន|គ្រោង|កុំ|(?<!ជាមួយ|ទល់|ទន្ទឹម)នឹង|មិន(?!យូរ)|អំពី|ស្តីពី|\bwant|dream|\bplan|never|\bnot\b|about|\bwill\b|would/i;

// Fast O(n) 2-char prefix index for all 1,200 WORLD_PLACES_LIST entries (deduped to 160 base km + 160 base en)
const WORLD_PLACE_BUCKETS = new Map();
const _seenPlaceTerm = new Set();
const _addPlace = (raw, key, isKh) => {
  const s = String(raw || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const norm = isKh ? s : s.toLowerCase();
  if (norm.length < (isKh ? 4 : 5) || _seenPlaceTerm.has(norm)) return;
  _seenPlaceTerm.add(norm);
  const p = norm.slice(0, 2);
  let arr = WORLD_PLACE_BUCKETS.get(p);
  if (!arr) { arr = []; WORLD_PLACE_BUCKETS.set(p, arr); }
  arr.push([norm, key]);
};
for (const wp of WORLD_PLACES_LIST) {
  if (!wp?.key) continue;
  _addPlace(wp.km, wp.key, true);
  _addPlace(wp.en, wp.key, false);
}
for (const arr of WORLD_PLACE_BUCKETS.values()) arr.sort((a, b) => b[0].length - a[0].length);

// Every place named in a piece of text, and what the sentence says about it.
export function placesIn(text) {
  const taken = new Uint8Array(text.length), out = [], low = text.toLowerCase();
  const pushHit = (place, a, b, matchText) => {
    taken.fill(1, a, b);
    const pre = text.slice(0, a), clause = pre.split(/[។!?,]\s*|\s(?=ហើយ|រួច|ទើប|ដើម្បី)/).at(-1), inner = /^(?:លើ|ឆ្លង|on|across|cross|មុខ|ក្រៅ|ក្រោម)/i.test(matchText);
    let how = NEAR.test(pre) ? 'near' : FROM.test(pre) ? 'from' : GO.test(pre) ? 'go' : AT.test(pre) || inner ? 'at' : ''; if (how && how !== 'from' && UNREAL.test(clause.slice(-40))) how = 'talk';
    out.push({ place, a, b, how });
  };
  for (const [re, place] of PLACE) for (const m of text.matchAll(new RegExp(re.source, 'gi'))) {
    const a = m.index, b = a + m[0].length; if (taken[a] || taken[b - 1]) continue;
    pushHit(place, a, b, m[0]);
  }
  for (let i = 0; i < text.length - 3; i++) {
    if (taken[i]) continue;
    const buckets = [WORLD_PLACE_BUCKETS.get(text.slice(i, i + 2)), WORLD_PLACE_BUCKETS.get(low.slice(i, i + 2))];
    for (const arr of buckets) {
      if (!arr) continue;
      let matched = false;
      for (const [w, place] of arr) {
        const b = i + w.length;
        if (b > text.length || taken[b - 1]) continue;
        const isKh = /[\u1780-\u17FF]/.test(w[0]);
        if (isKh ? text.startsWith(w, i) : (low.startsWith(w, i) && !/[a-z]/i.test(text[i - 1] || '') && !/[a-z]/i.test(text[b] || ''))) {
          pushHit(place, i, b, text.slice(i, b)); matched = true; break;
        }
      }
      if (matched) break;
    }
  }
  return out.sort((x, y) => x.a - y.a);
}
export const timeOf = text => {
  if (!text) return null;
  let best = null;
  for (const [re, time] of TIME) for (const m of text.matchAll(new RegExp(re.source, 'gi'))) {
    const pre = text.slice(0, m.index), post = text.slice(m.index + m[0].length);
    if (USUAL.test(pre) || /^\s*(?:ជិត|បន្តិចទៀត)/.test(post)) continue;
    const dest = TO_TIME.test(pre) || /^(?:រហូតដល់|លុះដល់|ដល់|ចូល)/.test(m[0]);
    if (!best || (dest && !best.dest) || (dest === best.dest && (dest ? m.index > best.a : m.index < best.a))) best = { time, a: m.index, dest };
  }
  return best?.time || null;
};
const SAID_TIME = /(?:យប់|ងងឹត|ងងឺត|ល្ងាច|ព្រលប់|ព្រឹក|ព្រឺក|ភ្លឺ|ថ្ងៃត្រង់|រសៀល|មេឃងងឹត|មេឃភ្លឺ|មេឃស្រឡះ)(?:ហើយ|ណាស់|មកដល់ហើយ|ទៅហើយ)|(?:ភ្លៀង|ព្យុះ)(?:ហើយ|ធ្លាក់ហើយ|មកហើយ|ខ្លាំងណាស់)/i;

// Sentences, then the places inside a sentence where the story can move on ("... ហើយដើរទៅផ្សារ").
const LINK = /\s+(?=(?:ហើយ|រួច|បន្ទាប់មក|ក្រោយមក|ទើប|ស្រាប់តែ|រហូតដល់|លុះ|ចំណែក|ឯ)|(?:and then|(?<!and )then|until|and (?:went|walked|ran|came|returned))\b)|(?<=[^\s]{12})(?=ហើយ(?:ក៏)?(?:ដើរ|ទៅ|ចូល|រត់|ត្រឡប់|ជិះ|បើក|ចេញ|មក|ឡើង|ធ្វើដំណើរ|នាំគ្នា))/;
const unitsOf = text => text.split(/(?<=[។!?៕])\s*|(?<=[a-z]\.)\s+/i).filter(x => /\p{L}/u.test(x)).flatMap(s => s.split(LINK).filter(Boolean).map((u, i, l) => ({ text: u, rest: l.slice(i + 1).join(' '), inside: i > 0 })));

export const ROOM = new Set([
  'home', 'kitchen', 'school', 'classroom', 'bedroom', 'apartment', 'library', 'palace_hall', 'lab', 'haunted', 'hospital', 'cave', 'cafe', 'office', 'mall', 'restaurant',
  'crypt', 'asylum', 'attic',
  ...SCARY_INDOOR_PLACES,
  ...WORLD_PLACES_LIST.filter(p => p.indoor).map(p => p.key),
]), NO_ROAD = new Set([...ROOM, 'river', 'lake', 'ruins', 'planet', 'festival', 'market', 'palace', 'playground', 'nightmarket', 'khmer_wedding', 'arena', 'cemetery', 'egypt_pyramid', 'volcano', 'kaiju_city']);
export const DOOR = {
  home: 'village', kitchen: 'village', bedroom: 'home', school: 'road', classroom: 'school', apartment: 'city', library: 'city', palace_hall: 'palace', hospital: 'town', haunted: 'forest', cave: 'mountain', lab: 'town', cafe: 'city', office: 'city', mall: 'city', restaurant: 'city',
  crypt: 'ruins', asylum: 'cemetery', attic: 'cemetery',
  ...Object.fromEntries(WORLD_PLACES_LIST.filter(p => p.indoor).map(p => [p.key, p.realm === 'underground' ? 'mountain' : p.realm === 'sky' ? 'planet' : 'village'])),
};
const NEXT = { dawn: 'day', day: 'dusk', dusk: 'night', night: 'dawn' }, SPARE = ['village', 'road', 'garden', 'river', 'market', 'field'];
const first = (table, text) => table.find(([re]) => re.test(text))?.[1] ?? null;

// scenes: [{ title, note, beats, auto }] as the writer divided them. tools.action(text) and tools.ride(text) give the action or vehicle in a text.
// Returns scenes with place, time, weather and `cut`: cut (same moment, new place), fade (time passes), wipe (meanwhile elsewhere), iris (a new day or part).
export function cutScenes(scenes, tools) {
  const out = []; const spares = tools.spares || SPARE; let now = { place: null, time: null, weather: 'clear', known: false }, dest = null, riding = false, spare = 0, sc = null, base = null;
  const open = (cut, set, extra = {}) => { now = { ...now, ...set }; out.push(sc = { title: '', note: '', ...extra, beats: [], cut: out.length ? cut : 'iris', place: now.place, time: now.time, weather: now.weather }); };
  const put = (b, u) => { const last = sc.beats.at(-1); if (u && last && last.src === b) {
      // two things happen in one line: each gets its own words and its own picture
      if (tools.action(u.text) && tools.action(last.text) && u.text.length > 13 && last.text.length > 13) { if (u.inside) last.join = true; } else { last.text += ' ' + u.text; return; } } sc.beats.push(u ? { ...b, text: u.text, src: b } : b); };
  for (const s of scenes) {
    const own = `${s.title} ${s.note}`.trim(), named = first(PLACE, own), clock = first(TIME, own), sky = first(SKY, own), start = s.beats.map(b => b.name ? '' : b.text).join(' ');
    const fresh = !s.auto, skip = SKIP.test(own) || SKIP.test(unitsOf(start)[0]?.text || ''), before = now; dest = null; riding = false; let guess = null;
    if (fresh || !sc) {
      if (named) now = { ...now, place: named, known: true };
      else { const cue = placesIn(unitsOf(start)[0]?.text || '').filter(p => p.how !== 'talk'); guess = cue.length ? null : (!sc && tools.lives) || first(HINT, start); if (guess && !before.known) now = { ...now, place: guess }; now = { ...now, known: false }; }
      const firstUnits = unitsOf(start);
      let time = clock || timeOf(firstUnits[0]?.text || '') || now.time || (s.beats[0]?.name && SAID_TIME.test(s.beats[0].text) ? timeOf(s.beats[0].text) : null) || 'day';
      open(skip ? 'iris' : 'fade', { time, weather: sky || 'clear' }, { title: s.title, note: s.note, head: !!s.title });
    }
    let moved = !!(named || clock || sky);
    for (const b of s.beats) {
      if (b.name) { // a line of speech moves the story when it says "we have arrived" or declares a new time/weather ("យប់ហើយ!")
        const p = placesIn(b.text).find(p => p.how === 'go' && /ដល់[^\s។]{0,10}$/.test(b.text.slice(0, p.a)) && /^[^។!?]{0,8}(?:ហើយ|វិញ)/.test(b.text.slice(p.b)));
        if (p && p.place !== now.place) { if (sc.beats.length) open('cut', { place: p.place, known: true }); else { now.place = sc.place = p.place; now.known = true; } dest = null; riding = false; }
        if (SAID_TIME.test(b.text)) {
          const tCue = timeOf(b.text), wCue = skyOf(b.text), set = {};
          if (tCue && tCue !== now.time) set.time = tCue;
          if (wCue && wCue !== now.weather) set.weather = wCue;
          if (Object.keys(set).length) { if (sc.beats.length) open('fade', set); else Object.assign(now, set), Object.assign(sc, set); }
        }
        put(b); continue;
      }
      const units = unitsOf(b.text); for (const [n, u] of units.entries()) {
        const begin = !sc.beats.length, usual = !begin && HABIT.test(u.text), cues = placesIn(u.text).map(p => usual ? { ...p, how: 'talk' } : p), solid = cues.filter(p => p.how && p.how !== 'talk'), act = tools.action(u.text), ride = tools.ride(u.text);
        const jump = SKIP.test(u.text), day = jump || ONE_DAY.test(u.text), also = MEANWHILE.test(u.text); let time = timeOf(u.text); if (jump && !time) time = now.time === 'dawn' ? 'day' : 'dawn';
        const turn = begin || day || also || (time && time !== now.time), leads = p => p.a < 14 || (p.a < 45 && /^(?:ពេល|លុះ|នៅពេល|បន្ទាប់|ក្រោយ|when|as|then)[^។]*\s[^\s]{0,10}$/i.test(u.text.slice(0, p.a)));
        let to = solid.filter(p => p.how === 'go').at(-1) || solid.find(p => p.how === 'at' && (turn || leads(p) || (act && p.place !== 'village'))) || (turn && solid.find(p => p.how === 'near')) || (begin && !now.known && solid[0]) || (begin && !now.known && out.length === 1 && cues.find(p => p.place === tools.lives)) || null, place = to?.place || null;
        const left = !place && solid.find(p => p.how === 'from'); if (left) { if (!now.known && begin) place = left.place; else if (ROOM.has(now.place) && !placesIn(u.rest).some(p => p.how === 'go')) place = DOOR[now.place]; }
        if (!place && ROOM.has(now.place) && /ចេញ(?:ទៅ|មក)?(?:ខាង)?ក្រៅ|went outside/i.test(u.text)) place = DOOR[now.place];
        // a new time opens where the same sentence (or the next one) says they are; after a long jump, back where the story lives
        if (!place && turn && !left) {
          const ahead = placesIn(u.rest).find(p => p.how === 'go' || p.how === 'at'), after = units[n + 1] && !u.rest ? placesIn(units[n + 1].text).find(p => p.how === 'at' || (!act && p.how === 'go')) : null;
          if (ahead && !begin) place = ahead.place; else if (!begin || !now.known) place = first(HINT, u.text) || ((jump || !now.known) && after?.place) || (jump && !begin ? base : null);
        }
        if (!place && !now.known) place = first(HINT, u.text);
        // travelling shows the road; the place they are going to comes when the ride is over
        if (ride) { const road = ['car', 'tuktuk'].includes(ride) ? 'town' : 'road', goal = place; if (ride === 'row') place = 'river'; else if (goal ? NO_ROAD.has(goal) : NO_ROAD.has(now.place)) { place = road; } dest = goal && goal !== place ? goal : null; riding = true; }
        else if (riding) { if (!place && dest && !/^(?:តាមផ្លូវ|នៅតាមផ្លូវ|on the way)/i.test(u.text)) place = dest; if (place) { riding = false; dest = null; } }
        const weather = skyOf(u.text) || (jump || (day && !begin) ? 'clear' : null);
        const set = {}; if (place) { set.place = place; set.known = true; } if (time) set.time = time; if (weather) set.weather = weather;
        const changed = (place && place !== now.place) || (time && time !== now.time) || (weather && weather !== now.weather);
        if (begin) { // still the opening words: they describe this scene
          now = { ...now, ...set }; Object.assign(sc, { place: now.place, time: now.time, weather: now.weather }); if (jump && out.length > 1) sc.cut = 'iris'; else if (also && out.length > 1) sc.cut = 'wipe'; if (Object.keys(set).length) moved = true;
        } else if (changed || day || also) {
          const prev = sc.beats.at(-1); if (u.inside && prev.src === b) prev.join = true;
          open(jump ? 'iris' : also ? 'wipe' : (time && time !== now.time) || day || !(place && place !== now.place) ? 'fade' : 'cut', set);
        }
        put(b, u); base ||= now.place;
      }
    }
    // the writer marked a new scene but says nothing about where or when: let some time pass
    if (fresh && !moved && out.length > 1 && sc.beats.length) { const i = out.indexOf(sc), prev = out[i - 1]; if (prev && prev.place === sc.place && prev.time === sc.time) { if (!before.known) sc.place = now.place = spares[++spare % spares.length]; sc.time = now.time = NEXT[sc.time]; } }
  }
  out.forEach((s, i) => { const p = out[i - 1]; s.stay = !!p && s.cut !== 'iris' && s.cut !== 'wipe' && s.place === p.place; }); // same people, same spot
  for (const s of out) { s.place ||= tools.home || 'village'; for (const b of s.beats) delete b.src; }
  return out.filter(s => s.beats.length);
}
