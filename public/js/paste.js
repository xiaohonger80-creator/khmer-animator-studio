// Turns story text pasted from any AI (or a person) into scenes. Works without AI: the writer's Khmer words are kept as they are.
// Understands scene and episode headings, "name: line" dialogue, (stage directions), place and time notes, and plain paragraphs.
import { stageScene } from './staging.js';
import { findThings, canHold, infoOf, TALKING, BEAST_KM, WEARABLE, SHOULDERABLE, HEADABLE } from './names.js';
import { ROLES } from './catalog.js';
import { cutScenes } from './cuts.js';
import { understandPeople, readStory, moodOf } from './reader.js';
import { findPeople, mentions, kind, isGirl, GROUP, SHE, HE } from './people.js';
// ជិះ/បើក/ដឹក + vehicle, close together in the sentence
const go = n => new RegExp(`(?:ជិះ|ឌុប|បើកបរ|បើក(?!ទ្វារ|បង្អួច)|ឡើង(?:លើ)?|បរ|ដឹក|ដឹង(?=របស់|អង្ករ|ស្រូវ|ផ្លែ|បន្លែ|ឈើ|អុស|ទំនិញ)|សណ្តោង|សណ្ដោង|ផ្ទុក|ធ្វើដំណើរ(?:តាម|ដោយ)|តាម|rid(?:e|es|ing)|rode|driv(?:e|es|ing)|drove|haul(?:s|ed|ing)?)[^។!?.]{0,22}(?:${n})`, 'i');
const RIDE = [[go('ត្រាក់ទ័រ|គោយន្ត|គោយន្ដ|tractor'), 'tractor'], [go('ម៉ូតូ|motorbike|motorcycle|scooter'), 'motorbike'], [go('កង់|bicycle|\\bbike'), 'bicycle'], [go('តុកតុក|រ៉ឺម៉ក|រុឺម៉ក|រឺម៉ក|tuk'), 'tuktuk'], [go('ឡានដឹក|ឡានធំ|រថយន្តដឹក|ឡានកូរ៉េ|truck|lorry'), 'truck'], [go('ឡាន|រថយន្ត|តាក់ស៊ី|\\bcar\\b|taxi'), 'car'], [go('រទេះគោ|រទេះ|ox-?cart'), 'oxcart'], [go('ដំរីសឹក|ដំរីចម្បាំង|war ?elephant'), 'warelephant'], [go('ដំរី|elephant'), 'elephant'], [go('សេះចម្បាំង|war ?horse|cavalry'), 'warhorse'], [go('សេះ|horse'), 'horse'], [go('អូដ្ឋ|camel'), 'camel'], [go('ក្របី|buffalo'), 'buffalo'], [go('គោ(?!រទេះ)|\\box\\b|\\bcow\\b'), 'ox'], [go('កាណូត|ទូកម៉ាស៊ីន|motorboat|speedboat'), 'motorboat'], [go('ទូក|boat|canoe'), 'row']];

const KH = /[ក-៿]/, num = '[០-៩\\d]+|[ivx]+(?![a-z])';
const SCENE = new RegExp(`^(?:ឈុតឆាក|ឈុត|ឆាក|scene)\\s*(?:ទី)?\\s*(${num})?\\s*[:៖.\\-–—|)]*\\s*(.*)$`, 'i');
const EPISODE = new RegExp(`^(?:វគ្គ|ភាគ|episode|ep|chapter|part)\\s*(?:ទី)?\\s*(${num})\\s*[:៖.\\-–—|)]*\\s*(.*)$`, 'i');
const TITLE = /^(?:ចំណងជើងរឿង|ចំណងជើង|ឈ្មោះរឿង|រឿង|title)\s*[:៖]\s*(.+)$/i;
const META = /^(?:ទីកន្លែង|ទីតាំង|កន្លែង|ពេលវេលា|ពេល|អាកាសធាតុ|បរិយាកាស|រូបភាព|សកម្មភាព|មុំកាមេរ៉ា|កាមេរ៉ា|ការថត|ភ្លេង|តន្ត្រី|សម្លេងបរិយាកាស|សំឡេងបរិយាកាស|setting|location|place|time|weather|visual|action|camera(?: angle)?|shot|music|sfx|sound)\s*[:៖]\s*(.*)$/i;
const CAST = /^(?:[០-៩\d]+[.)]\s*)?(?:បញ្ជី(?:ឈ្មោះ)?)?(?:តួអង្គ|តួសម្តែង|តួអង្គសំខាន់ៗ|characters?|cast)\s*(?:សំខាន់ៗ|ក្នុងរឿង|ទាំងអស់|ក្នុងសាច់រឿង)?\s*(?:\([^)]*\)\s*)?(?:[:៖]\s*(.*))?$/i;
const SKIP = /^(?:សាច់រឿង|រឿង|ចប់|the end|story|script|[-–—=_*•\s]+|```.*)\s*[:៖។.]?$/i;
const NARRATOR = /^(?:អ្នកនិទាន(?:រឿង)?|អ្នកពណ៌នា|អ្នកអត្ថាធិប្បាយ|ការនិទាន|និទាន|សម្លេងនិទាន|សំឡេងនិទាន|narrator|narration|voice ?over|vo)$/i;
const SAID = /\s*(?:បាន)?(?:និយាយ|សួរ|ឆ្លើយ|ស្រែក|តប|ខ្សឹប|ប្រាប់|គិត)(?:តប|ទៅកាន់[^\s]*|ប្រាប់[^\s]*)?(?:ថា)?\s*$/;

// a word that the sentence denies ("មិនខឹង", "did not cry") says nothing
const NOT = /(?:មិន|អត់|លែង|គ្មាន|កុំ|\bnot|\bnever|\bno|n't)[^\s។]{0,6}\s?$/i;
const says = (re, text) => { const m = re.exec(text); if (!m) return false; if (!NOT.test(text.slice(Math.max(0, m.index - 14), m.index))) return true; return says(re, text.slice(m.index + m[0].length)); };
const first = (table, text, d) => table.find(([re]) => says(re, text))?.[1] ?? d;
const ACTION = [...RIDE, [/ហោះលើមេឃ|ហោះហើរ|ហោះកាត់|ហោះទៅ|(?<!រទេះ)ហោះ|\b(?:fly|flies|flying|flew|soar|soars|soaring)\b/i, 'fly'], [/បាញ់(?:ធ្នូ|ព្រួញ|ស្នា)|យឹតធ្នូ|(?:shoots?|draws?|aims?)\b.{0,14}(?:arrow|\bbow\b)|archery/i, 'bow'], [/(?:បាញ់|យឹត)(?:ចំពាម|កៅស៊ូ)|ចំពាម\s*(?:ទៅ)?បាញ់|slingshot/i, 'slingshot'], [/(?:កាប់|វាយ|ប្រយុទ្ធ|ច្បាំង|ហាត់|គ្រវី|លើក)[^។]{0,16}ដាវ|ដាវ[^។]{0,14}(?:កាប់|ប្រយុទ្ធ|ច្បាំង)|(?:swings?|fights?|fought)\b.{0,20}sword/i, 'sword'], [/(?:ពួយ|ចាក់|គប់|គ្រវែង)[^។]{0,10}លំពែង|លំពែង[^។]{0,10}(?:ចាក់|ពួយ)|(?:throws?|thrusts?)\b.{0,14}spear/i, 'spear'], [/(?:លើក|យក|កាន់)[^។]{0,6}ខែល|raises?\b.{0,12}shield/i, 'shield'], [/កាប់(?:ឈើ|ដើម|អុស|ឫស្សី)|ពុះអុស|(?:ប្រើ|យក|លើក)ពូថៅ|\bchop/i, 'axe'], [/ហែលទឹក|swim/i, 'swim'], [/(?:ទាត់|លេង|ទះ)បាល់|football|kick/i, 'kick'], [/ឡើងជណ្តើរ|ឡើងជណ្ដើរ|ឡើងដើម|ladder|climbs? (?:a |the )?tree/i, 'climb'], [/ច្រូត|harvests? rice/i, 'harvest'], [/(?:បង់|បោះ)សំណាញ់|casts? .{0,8}net/i, 'net'], [/ឆ័ត្រ|umbrella/i, 'umbrella'], [/កុំព្យូទ័រ|computer|laptop/i, 'type'], [/ធុងទឹក|ដងទឹក|bucket/i, 'bucket'], [/ស្រោច|water(s|ing)/i, 'water'], [/ហាត់ប្រាណ|exercis/i, 'jacks'], [/ពត់ខ្លួន|stretch/i, 'stretch'], [/លើកទម្ងន់/, 'lift'], [/លាយជី|ជីកំប៉ុស/, 'shovel'], [/ជីក|\bdig/i, 'dig'], [/ចម្អិន|ដាំបាយ|ស្លសម្ល|ធ្វើម្ហូប|cook/i, 'cook'], [/ដាំ(?!ង)|ធ្វើស្រែ|ស្ទូង|plants /i, 'plant'], [/បេះ|រើស|picks/i, 'pick'], [/បោស|sweep/i, 'sweep'], [/ឱ្យចំណី|ឲ្យចំណី|feed/i, 'feed'], [/អុំ|ចែវ|\brow/i, 'row'], [/ស្ទូច|នេសាទ|fish/i, 'fish'], [/ជួសជុល|ដំដែកគោល|ញញួរ|សាងសង់|សង់(?=ស្ពាន|ផ្ទះ|រួម|ឡើង)|repair|hammer|\bbuil(?:d|t)/i, 'hammer'], [/លាងដៃ|wash/i, 'wash'], [/ខ្លែង|kite/i, 'kite'], [/ខ្លុយ|flute/i, 'flute'], [/ស្គរ|drum/i, 'drum'], [/អានសៀវភៅ|អាន(?!ុ)|reads/i, 'read'], [/សរសេរ|writes/i, 'write'], [/ទូរស័ព្ទ|phone/i, 'phone'], [/គូររូប|គូរ|លាបពណ៌|paint/i, 'paint'], [/ចង្កៀង|ពិល|lantern/i, 'lantern'], [/ញ៉ាំ|បរិភោគ|\b(?:eats|ate|eating)\b/i, 'eat'], [/ផឹក|drinks/i, 'drink'], [/រាំ(?!ង)|dance/i, 'dance'], [/យំ|ទឹកភ្នែក|cries|crying/i, 'cry'], [/សើច|ចំអក|laugh/i, 'laugh'], [/ភ្ញាក់ផ្អើល|ភ្ញាក់|shock/i, 'shock'], [/ភ័យ|ខ្លាច|scared/i, 'scared'], [/ខឹង|angry/i, 'angry'], [/គេងលក់|គេង|ដេក|sleep|slept/i, 'sleep'], [/សំពះ/, 'sampeah'], [/លុតជង្គង់|kneel/i, 'kneel'], [/អង្គុយ|\bsits/i, 'sit'], [/ទះដៃ|clap/i, 'clap'], [/លោត|jump/i, 'jump'], [/លបដើរ|លួច|sneak/i, 'sneak'], [/រុញ|ទាញ|push|pull/i, 'push'], [/យួរ|(?:^|[\s។])លី|លីសែង|កញ្ច្រែង|carr(y|ies)/i, 'carry'], [/រត់|\b(?:runs|running|ran)\b/i, 'run'], [/អបអរ|cheer/i, 'cheer'], [/ដើរ|ធ្វើដំណើរ|មកដល់|(?<!រមៀល|ធ្លាក់)ចូល(?=ព្រៃ|ភូមិ|ផ្ទះ|ទីក្រុង)|ត្រឡប់(?:ទៅ|មក)(?:ដល់|ផ្ទះ|ភូមិ)|walk|arrive|\b(?:went|goes|came|comes|returned|returns)\b/i, 'walk'], [/ចង្អុល|point/i, 'point'], [/គិត|think/i, 'think'], [/ប្រគល់|ឱ្យទៅ|\bgives/i, 'give'], [/បក់ដៃ|លាគ្នា|wave/i, 'wave']];
const EMOTION = [[/យំ|សោក|ទឹកភ្នែក|អាណិត|sad|cry/i, 'sad'], [/ភ័យ|ខ្លាច|ជួយផង|scared/i, 'scared'], [/ខឹង|angry/i, 'angry'], [/ភ្ញាក់|អូហូ|អ៊ូហ៊ូ|surpris|shock/i, 'surprised'], [/សប្បាយ|រីករាយ|សើច(?!ចំអក)|អរគុណ|ញញឹម|ជោគជ័យ|happy|smil/i, 'happy']];
const JOIN = /^[\s,]*(?:ទាំងពីរ)?\s*(?:និង|ព្រមទាំង|ជាមួយ(?:នឹង)?|,|and|with)?\s*$/i;
const PROP = [[/ត្រាក់ទ័រ|គោយន្ត|គោយន្ដ|tractor/i, 'tractor'], [/ម៉ូតូ|motorbike/i, 'motorbike'], [/(?:ជិះ|ជិះ​|ឌុប|លើ|ជួសជុល|ទិញ)កង់|កង់(?:ចាស់|ថ្មី|មួយ)|bicycle/i, 'bicycle'], [/តុកតុក|រ៉ឺម៉ក|រឺម៉ក/, 'tuktuk'], [/ឡានដឹក|រថយន្តដឹក|truck/i, 'truck'], [/ឡានក្រុង|រថយន្តក្រុង|\bbus\b/i, 'bus'], [/ឡាន|រថយន្ត|\bcar\b/i, 'car'], [/រទេះគោ/, 'oxcart'], [/យន្តហោះ|airplane/i, 'plane'], [/នំខួបកំណើត|ខួបកំណើត|birthday/i, 'birthday'], [/បាល់|\bball\b/i, 'ball'], [/ជណ្តើរ|ជណ្ដើរ|ladder/i, 'ladder'], [/ទូរទស្សន៍|\btv\b/i, 'tv'], [/កុំព្យូទ័រ|computer/i, 'computer'], [/គ្រែ|\bbed\b/i, 'bed'], [/កៅអី|chair/i, 'chair'], [/ពាង|ក្អម|\bjar\b/i, 'jar'], [/ថ្មធំ|ដុំថ្ម|\brock/i, 'rock'], [/សៀវភៅ|books/i, 'books'], [/លុយ|ប្រាក់|money/i, 'money'], [/ដើមឈើ|\btree/i, 'tree'], [/ហិប/, 'chest'], [/ទូក/, 'boat'], [/ភ្លើងឆេះ|គំនរភ្លើង|ដុតភ្លើង/, 'fire'], [/អណ្តូង|អណ្ដូង/, 'well'], [/កន្ត្រក|កញ្ច្រែង/, 'basket'], [/ស្គរ/, 'drum'], [/ដើមស្វាយ/, 'mango'], [/ផ្លែស្វាយ/, 'mangofruit'], [/វិទ្យុ/, 'radio'], [/រទេះ(?!គោ)/, 'cart'], [/ស្ពាន[^\s។]{0,10}បាក់/, 'brokenbridge'], [/ស្ពាន/, 'bridge'], [/ផ្កា(?!យ)/, 'flowers'], [/ពានរង្វាន់|រង្វាន់/, 'trophy'], [/ចង្កៀង/, 'lamp'], [/ជីកំប៉ុស/, 'compost']];
// Realistic carrying & wearing modes: wear (ស្ពាយ/ពាក់), head (ទូល), shoulder (លី), hold (កាន់/យួរ/លើក/បេះ)
const GIVE_VERB = /ហុច|ប្រគល់|ជូន(?:ដល់|ទៅ|មក)?|បោះ(?:ឲ្យ|ឱ្យ)|ឲ្យ(?:គ្នា|ទៅ|មក)|ឱ្យ(?:គ្នា|ទៅ|មក)|\b(?:hands?|passes?|gives?|gave|offers?)\b(?:\s+over)?/gi;
const WEAR_VERB = /ស្ពាយ|ពាក់(?!ព័ន្ធ)|បំពាក់|\b(?:wears?|wearing|wore|slings?|slinging|straps?|strapped|strapping)\b/gi;
const HEAD_VERB = /ទូល|\b(?:balanc(?:e|es|ing)|carr(?:y|ies|ying))\s+[^.!?]{0,18}\bon\s+(?:his|her|their|the)\s+head\b/gi;
const SHOULDER_VERB = /លីសែង|សែង|លើស្មា|(?<!ម៉ា|វ៉ា|ប៉ូ|ធូ|គូ|នា|លា|ផា|សា|កា|រ៉ា|ណា)លី(?!ង|ស)|\bshoulder(?:s|ing)?\b/gi;
const HOLD_VERB = /កាន់|យួរ|លើក(?!ទឹកចិត្ត|លែង)|ដក(?!ដង្ហើម)|រើស|បេះ|យក(?!ចិត្ត)|ឱប|\b(?:holds?|holding|held|carr(?:y|ies|ying)|picks? up|takes? out|grabs?)\b/gi;
const EXTRA_CARRY = [
  [/កាបូបធ្វើការ|briefcase/i, 'briefcase'], [/ថង់ទិញទំនិញ|កាបូបផ្សារ|shopping ?bag/i, 'shoppingbag'],
  [/កាតាប|កាបូបស្ពាយ|backpack/i, 'backpack'], [/វ៉ាលី|suitcase|luggage/i, 'suitcase'], [/កាបូប|bag|purse|handbag|wallet/i, 'bag'],
  [/ចង្កៀង|lantern/i, 'lantern'], [/ឆ័ត្រ|umbrella/i, 'umbrella'], [/ទូរស័ព្ទ|phone/i, 'phone'],
  [/សំបុត្រ|letter/i, 'letter'], [/កូនសោ|សោ|key/i, 'key'], [/កាមេរ៉ា|camera/i, 'camera'],
  [/ថ្នាំ|medicine/i, 'medicine'], [/កាដូ|អំណោយ|gift|present/i, 'gift'], [/ប្រអប់|box/i, 'box'],
  [/ពែង|កែវទឹក|cup|mug/i, 'cup'], [/ដប|bottle/i, 'bottle'], [/ចាន|plate|bowl/i, 'plate'], [/ថាស|tray/i, 'tray'],
  [/កន្ត្រក|កញ្ច្រែង/, 'basket'], [/បាវជី/, 'sack'], [/បាវ(?:អង្ករ|ស្រូវ)?/, 'ricesack'], [/ហិប/, 'chest'], [/ពាង|ក្អម/, 'jar'],
  [/ផ្លែស្វាយ|ស្វាយទុំ|ស្វាយខ្ចី|(?<!ដើម)ស្វាយ/, 'mangofruit'], [/ផ្កា(?!យ)/, 'flowers'], [/សៀវភៅ/, 'books'],
  [/លុយ|ប្រាក់/, 'money'], [/ពានរង្វាន់/, 'trophy'], [/នំខួបកំណើត/, 'birthday'], [/វិទ្យុ/, 'radio'], [/បាល់/, 'ball'], [/ផ្លែឈើ/, 'basket'],
  [/សាស្ត្រាស្លឹករឹត|សាស្ត្រា|palm-?leaf manuscript/i, 'sastra_leaf'],
  [/បាយសី|bay ?sei/i, 'bay_sei'],
  [/ក្អមទឹកបុរាណ|ក្អមទឹក|clay jar/i, 'krala_water'],
  [/ពពិល|popil/i, 'popil'],
  [/ជើងធូប|incense burner/i, 'khmer_incense'],
  [/ខ្សែផ្គាំ|ផ្គាំ|prayer beads|rosary/i, 'prayer_beads'],
  [/បាត្រ|alms bowl/i, 'alms_bowl'],
  [/ស័ង្ខរាជវាំង|ស័ង្ខ|conch/i, 'conch_shell'],
  [/កថា|យ័ន្ត|amulet|talisman/i, 'katha_amulet'],
  [/ឈើច្រត់ឥសី|ឈើច្រត់តាបស|hermit staff/i, 'hermit_staff'],
  [/ស្វេតច្ឆត្រ|royal umbrella/i, 'royal_umbrella'],
  [/ចាប៉ីដងវែង|ចាប៉ី|chapei/i, 'chapei_prop'],
  [/ផ្កាឈូកថ្វាយព្រះ|ផ្កាឈូក|sacred lotus/i, 'lotus_offering'],
  [/ចង្កៀងប្រេងដូង|oil lamp/i, 'oil_lamp_kh'],
];
const WEAK = new Set([null, 'walk', 'carry', 'pick', 'sneak', 'run', 'give']);
function findCarryItem(part, pred) {
  const hits = [...findThings(part), ...EXTRA_CARRY.map(([re, k]) => [part.search(re), k]).filter(h => h[0] >= 0)].sort((a, b) => a[0] - b[0]);
  return hits.find(([, k]) => pred(k))?.[1] || null;
}
function scanCarry(text, re, pred, fallback) {
  for (const m of text.matchAll(re)) {
    if (NOT.test(text.slice(Math.max(0, m.index - 14), m.index))) continue;
    const part = text.slice(m.index + m[0].length, m.index + m[0].length + (KH.test(m[0]) ? 18 : 28)).split(/[។!?,]|(?:ស្ពាយ|ទូល|លីសែង|កាន់|យួរ)/)[0];
    const hit = findCarryItem(part, pred);
    if (hit) return hit;
    if (fallback) {
      const fb = typeof fallback === 'function' ? fallback(m[0], text, m.index) : fallback;
      if (fb) return fb;
    }
  }
  return null;
}
function carryIn(text) {
  const gv = scanCarry(text, GIVE_VERB, k => canHold(k), null);
  if (gv) return 'give:' + gv;
  const w = scanCarry(text, WEAR_VERB, k => Object.hasOwn(WEARABLE, k), v => /ស្ពាយ/.test(v) ? 'backpack' : null);
  if (w) return 'wear:' + w;
  const hd = scanCarry(text, HEAD_VERB, k => Object.hasOwn(HEADABLE, k) || canHold(k), 'basket');
  if (hd) return 'head:' + hd;
  const sh = scanCarry(text, SHOULDER_VERB, k => Object.hasOwn(SHOULDERABLE, k) || canHold(k), (v, txt, idx) => (/លីសែង|សែង|លើស្មា|shoulder/i.test(v) || idx === 0 || /[\s។,;]/.test(txt[idx - 1])) ? 'ricesack' : null);
  if (sh) return 'shoulder:' + sh;
  const hl = scanCarry(text, HOLD_VERB, k => canHold(k), null);
  if (hl) return 'hold:' + hl;
  return null;
}
const acted = (x, d) => { const a = first(ACTION, x, null); return (WEAK.has(a) && carryIn(x)) || (a ?? d); };
// Everything the words speak about: living things first, then weapons, then the rest, in the order of the text.
function propsOf(text, cast = {}) {
  const on = new Set(Object.values(cast).map(c => c.look)), hits = [...findThings(text), ...PROP.map(([re, k]) => [text.search(re), k]).filter(h => h[0] >= 0)].filter(([i, k]) => !(TALKING.has(k) && on.has(k)) && !NOT.test(text.slice(Math.max(0, i - 14), i)) && !(k === 'mango' && /ម្រេច/.test(text))), rank = k => ({ animal: 0, weapon: 1 }[infoOf(k)?.kind] ?? 2);
  return [...new Set(hits.sort((a, b) => rank(a[1]) - rank(b[1]) || a[0] - b[0]).map(h => h[1]))];
}
export const LOOK_KM = { boy: 'ក្មេងប្រុស', girl: 'ក្មេងស្រី', girl2: 'ស្រី (ម៉ូដទី ២)', farmer: 'កសិករប្រុស', sporty: 'កីឡាករ', sportyf: 'កីឡាការិនី', father: 'បុរសពេញវ័យ', mother: 'ស្ត្រីពេញវ័យ', grandpa: 'តា', grandma: 'យាយ', rabbit: 'ទន្សាយ', monkey: 'ស្វា', tiger: 'ខ្លា', ghost: 'ខ្មោច', robot: 'រ៉ូបូត',
  robot_mech: 'មនុស្សយន្តយក្ស', robot_nano: 'មនុស្សយន្តតូច', robot_cyber: 'មនុស្សយន្តអនាគត', robot_gold: 'មនុស្សយន្តមាស',
  kid: 'កុមារតូច (ប្រុស)', kidf: 'កុមារតូច (ស្រី)', man: 'បុរស', man2: 'បុរស (ម៉ូដទី ២)', woman: 'ស្ត្រី', woman2: 'ស្ត្រី (ម៉ូដទី ២)', grandpa2: 'តា (ម៉ូដទី ២)', grandma2: 'យាយ (ម៉ូដទី ២)', monk: 'ព្រះសង្ឃ', doctor: 'គ្រូពេទ្យប្រុស', doctorf: 'គ្រូពេទ្យស្រី', police: 'ប៉ូលិស', king: 'ស្តេច',
  office: 'បុគ្គលិកប្រុស', officef: 'បុគ្គលិកស្រី', chef: 'ចុងភៅ', worker: 'កម្មករសំណង់', delivery: 'អ្នកដឹកជញ្ជូន', singer: 'តារាចម្រៀង', teacher: 'អ្នកគ្រូ', prince: 'ព្រះអង្គម្ចាស់', princess: 'ព្រះនាង',
  angel: 'ទេវតា', angelf: 'ទេពអប្សរ', yak: 'យក្ស', yakf: 'យក្ខិនី',
  ap: 'អាប / កាសូ', preta: 'ខ្មោចប្រេត', prey: 'ខ្មោចព្រាយ', bananaghost: 'នាងចេក (ខ្មោចដើមចេក)', kanto_kh: 'ខ្មោចកន្ទោងខៀវ', sorcerer: 'គ្រូមន្តអាគមខ្មៅ', taihong: 'ខ្មោចតៃហោង', banyanghost: 'វិញ្ញាណដើមជ្រៃ',
  mummy: 'សាកសពម៉ាំមី', mummy_queen: 'ព្រះនាងម៉ាំមី', zombie: 'ខ្មោចហ្សុំប៊ី', vampire: 'បិសាចជញ្ជក់ឈាម', skeleton: 'គ្រោងឆ្អឹងខ្មោច', franken: 'ហ្វ្រែងខិនស្តាញ', wellghost: 'ខ្មោចអណ្តូង (សាដាកូ)', clown_scary: 'ត្លុកខ្មោច', ugly_witch: 'មេធ្មប់មុខអាក្រក់', plague_doc: 'ពេទ្យមុខក្អែក',
  asian_dragon: 'នាគអាស៊ី (នាគបៃតង)', khmer_naga: 'នាគរាជខ្មែរ (៧ ក្បាល)', euro_dragon: 'នាគអឺរ៉ុប (នាគភ្លើង)', ice_dragon: 'នាគទឹកកក',
  phoenix_myth: 'ហង្សភ្លើងទេវកថា', unicorn_myth: 'សេះស្នែងទិព្វ', griffin_myth: 'សិង្ហឥន្ទ្រី', kitsune_myth: 'កញ្ជ្រោងកន្ទុយប្រាំបួន',
  kingkong: 'គីងកុង (ស្វាយក្ស)', godzilla: 'ហ្កតស៊ីឡា (នាគអាតូមិក)',
  hero_iron: 'វីរបុរសដែកក្រហម', hero_cap: 'វីរបុរសខែលផ្កាយ', hero_spider: 'វីរបុរសពីងពាង', hero_thor: 'វីរបុរសផ្គរលាន់', hero_hulk: 'យក្សបៃតង', hero_panther: 'វីរបុរសខ្លាខ្មៅ', hero_strange: 'គ្រូសិល្ប៍វេទមន្ត',
  hero_bat: 'វីរបុរសប្រចៀវ', hero_super: 'វីរបុរសអាកាស', hero_wonder: 'វីរនារីអាម៉ាហ្សូន', hero_flash: 'វីរបុរសរន្ទះលឿន', hero_aqua: 'ស្តេចសមុទ្រ',
  hero_saiyan: 'អ្នកប្រយុទ្ធផ្កាយ (Ki)', hero_ultra: 'វីរបុរសយក្សពន្លឺ',
  ...BEAST_KM };

// camera notes other writers leave in the script
const VIEW = [[/ថតជិត|ជិតមុខ|close[- ]?up|\bE?CU\b/i, 'close'], [/ថតឆ្ងាយ|ថតទូលាយ|ថតពីលើ|\bwide\b|establishing|aerial|drone/i, 'wide'], [/ថតដៃ|insert shot|detail shot/i, 'detail'], [/ថតពេញខ្លួន|full shot/i, 'full'], [/ថតកណ្តាល|ពាក់កណ្តាលខ្លួន|medium|mid shot/i, 'mid']];
const tidy = s => s.replace(/[​﻿]/g, '').replace(/\*\*|__|`/g, '').replace(/^\s*[>•*\-–]\s+/, '').replace(/^\s*\*|\*\s*$/g, '').replace(/\s+/g, ' ').trim();
const unquote = s => s.replace(/[\p{Extended_Pictographic}\ufe0f]/gu, '').replace(/^[\s«“"'‘]+|[\s»”"'’]+$/g, '').replace(/[«»“”"]/g, '').trim();
// Cuts a title between words, so no Khmer cluster is broken.
const seg = new Intl.Segmenter('km', { granularity: 'word' });
function shorten(s, n) { if (s.length <= n) return s; let o = ''; for (const { segment } of seg.segment(s)) { if ((o + segment).length > n) break; o += segment; } return o.trim(); }
// Long speech becomes several beats, cut only at the end of a sentence (or at a space when there is none).
function sentences(s, size = 110) {
  const out = []; let cur = '';
  for (const p of s.split(/(?<=[។!?៕]["”»]?)\s*|(?<=[a-z]\.)\s+/i)) { if (cur && (cur + p).length > size) { out.push(cur.trim()); cur = ''; } cur += (cur ? ' ' : '') + p; }
  if (cur.trim()) out.push(cur.trim());
  return out.flatMap(x => { const parts = []; while (x.length > 220) { let i = x.lastIndexOf(' ', 180); if (i < 60) i = 180; parts.push(x.slice(0, i)); x = x.slice(i).trim(); } return [...parts, x]; }).filter(x => /[\p{L}]/u.test(x));
}

const MAIN = /^(?:តួឯក(?:ប្រុស|ស្រី)?|តួរង|តួអាក្រក់|តួជំនួយ|main|hero|heroine|villain|supporting)(?: character)?$/i, QUOTE = /[«“"]([^»”"]{2,}?)[»”"]/g, SPOKE = /(?:និយាយ|សួរ|ឆ្លើយ|ស្រែក|តប|ខ្សឹប|ប្រាប់|គិត|បន្លឺ|លាន់មាត់|ថា|said|says|asked|asks|replied|shouted|whispered|cried|thought)/i;
const TAIL_SAID = new RegExp('(?:\\s*(?:ហើយ|រួច|ក៏|បាន|ដោយ|ទើប|and|then))*\\s*(?:' + 'និយាយ|សួរ|ឆ្លើយ|ស្រែក|តប|ខ្សឹប|ប្រាប់|គិត|បន្លឺ|លាន់មាត់|(?:សើច)?ចំអក|អង្វរ|លួងលោម|សន្យា|មានប្រសាសន៍|មានបន្ទូល|ដាស់តឿន|ឧទាន|ប្រកាស|said|says|asked|asks|replied|shouted|whispered|thought' + ')[^។!?]{0,24}?(?:ថា)?\\s*[៖:,]?\\s*$', 'i');
export function parseText(text, known = []) {
  let title = '', mode = '', hint = '', cam = null; const about = {}, count = new Map(), eps = [], ep = () => eps.at(-1) || (eps.push({ title: '', scenes: [] }), eps[0]);
  const scene = () => ep().scenes.at(-1) || (ep().scenes.push({ title: '', note: '', beats: [], auto: true }), ep().scenes[0]);
  const speak = (name, body, dir, phrase) => { for (const s of sentences(unquote(body), name ? 110 : 60)) { scene().beats.push({ name, text: s, hint: dir, phrase, view: first(VIEW, dir || '', cam) || undefined }); cam = null; } if (name && !phrase) count.set(name, (count.get(name) || 0) + 1); };
  // prose with quotes: the quoted words are spoken by whoever "said" them, the rest stays with the narrator
  const tell = (s, dir) => {
    let at = 0, who = ''; for (const m of s.matchAll(QUOTE)) {
      const before = s.slice(at, m.index), end = m.index + m[0].length, after = /^[,។\s]*([^«“"។!?]{2,40})/.exec(s.slice(end))?.[1] || '', head = before.split(/(?<=[។!?])/), last = head.at(-1) || '';
      if (TAIL_SAID.test(last)) { const lead = last.replace(TAIL_SAID, '').trim(), rest = head.slice(0, -1).join('').trim(); if (rest) speak('', rest, dir); who = lead || who; if (lead) scene().beats.push({ name: '', text: lead + '។', hint: dir, lead: true }); speak(who || 'គាត់', m[1], last, true); at = end; }
      else if (SPOKE.test(after) && !last.trim() && !/ថា\s*[៖:,]?\s*$/.test(after)) { if (before.trim()) speak('', before.trim(), dir); who = after; speak(after, m[1], after, true); at = end + s.slice(end).indexOf(after) + after.length; }
      else if (!last.trim() && who) { if (before.trim()) speak('', before.trim(), dir); speak(who, m[1], dir, true); at = end; }
    }
    const rest = s.slice(at).replace(/^[\s,។»”"]+/, ''); if (/\p{L}/u.test(rest)) speak('', rest, dir);
  };
  const named = s => [...count.keys(), ...Object.keys(about)].filter(n => s.includes(n)).sort((a, b) => b.length - a.length)[0];
  for (const raw of text.split(/\r?\n/)) {
    const head = /^\s*#{1,6}\s/.test(raw); let s = tidy(raw.replace(/^\s*#{1,6}\s+/, '')); if (!s) continue;
    const bare = s.replace(/^[\p{Extended_Pictographic}️\s\[(【]+/u, '').replace(/[\])】]+$/, ''); let m;
    if ((m = TITLE.exec(bare)) && !title && !eps.length) { title = unquote(m[1]); continue; }
    if ((m = EPISODE.exec(bare)) && bare.length < 110) { mode = ''; if (eps.length && !eps.at(-1).scenes.some(x => x.beats.length)) eps.at(-1).title ||= unquote(m[2]); else eps.push({ title: unquote(m[2]), scenes: [] }); continue; }
    if ((m = SCENE.exec(bare)) && (m[1] || head) && bare.length < 140) { mode = ''; ep().scenes.push({ title: unquote(m[2].replace(/\([^)]*\)?/g, '')), note: m[2], beats: [] }); continue; }
    if ((m = CAST.exec(bare)) && !scene_started()) { mode = 'cast'; if (m[1]) for (const n of m[1].split(/[,،;]|\s+និង\s+/)) { const k = /^([^(]+?)\s*(?:\((.*)\))?$/.exec(n.trim()); if (k && k[1].length < 30) about[k[1].trim()] = k[2] || ''; } continue; }
    if (SKIP.test(bare)) { if (!/^[-–—=_*•\s]+$/.test(bare)) mode = ''; continue; }
    if ((m = META.exec(bare))) { const v = first(VIEW, m[1], null); if (v) cam = v; else scene().note += ' ' + m[1]; continue; }
    if (mode === 'cast' && (m = /^(?:[០-៩\d]+[.)៖]\s*)?([^៖:(–—|]{1,28}?)\s*(?:[:៖(–—|]|\s-\s)\s*(.*)$/.exec(s)) && !/[«“"]/.test(m[2])) { let n = m[1].trim(), d = m[2].replace(/\)$/, '').trim(); if (MAIN.test(n)) { const k = /^([^,(–—\-៖:។|]{1,24})(.*)$/.exec(d); if (k) { n = k[1].replace(/^ឈ្មោះ\s*/, '').trim(); d = k[2]; } } about[n] = d; continue; }
    if (mode === 'cast' && s.length < 28 && !/[។!?]/.test(s)) { about[s] = ''; continue; }
    mode = '';
    if (head && !title && !eps.length) { title = unquote(s); continue; }
    if (!title && !eps.length && s.length < 60 && !/[។!?៖:]/.test(s)) { title = unquote(s); continue; }
    if (head) { ep().scenes.push({ title: unquote(s), note: s, beats: [] }); continue; }
    if (/^[(\[【].*[)\]】]$/.test(s)) { hint = s.slice(1, -1); scene().note += ' ' + hint; continue; }
    if ((m = /^(?:en|english)\s*[:៖]\s*(.+)$/i.exec(s))) { const b = ep().scenes.at(-1)?.beats.at(-1); if (b) b.en = unquote(m[1]); continue; }
    m = /^([^៖:។!?«“"]{1,60})\s*[៖:]\s*(.+)$/.exec(s);
    if (m && /\p{L}/u.test(m[1])) {
      const dir = [.../** @type {any} */(m[1] + ' ' + m[2]).matchAll(/[(\[]([^)\]]*)[)\]]/g)].map(x => x[1]).join(' ') || hint, body = m[2].replace(/[(\[][^)\]]*[)\]]/g, ' ').trim(), label = m[1].replace(/[(\[][^)\]]*[)\]]/g, '').trim();
      if (!NARRATOR.test(label) && TAIL_SAID.test(label) && SAID.test(label)) { tell(/^[«“"]/.test(body) ? s.replace(/[(\[][^)\]]*[)\]]/g, ' ') : `${label}៖ «${body}»`, dir); hint = ''; continue; }
      const name = m[1].replace(/[(\[][^)\]]*[)\]]/g, '').replace(SAID, '').trim(); hint = '';
      if (NARRATOR.test(name)) { tell(body, dir); continue; }
      const who = named(name) && name.length > 18 ? named(name) : name; if (body && who && who.length <= 24 && who.split(' ').length <= 4) { speak(who, body, dir); continue; }
    }
    tell(s.replace(/[(\[][^)\]]*[)\]]/g, ' '), hint); hint = '';
  }
  function scene_started() { return eps.some(e => e.scenes.some(x => x.beats.length)); }
  for (const e of eps) e.scenes = e.scenes.filter(x => x.beats.length);
  const good = eps.filter(e => e.scenes.length); if (!good.length) throw new Error('រកសាច់រឿងក្នុងអត្ថបទនេះមិនឃើញ');
  // who are the people, and who says each quoted line
  const beats = good.flatMap(e => e.scenes.flatMap(s => s.beats)), people = understandPeople(findPeople(beats, about, known), beats, title); let recent = [];
  const call = (p, b) => { recent = [p, ...recent.filter(x => x !== p)]; b.name = p.name; };
  for (const b of beats) {
    if (b.name) { const hit = mentions(b.name, people)[0], exact = people.find(p => p.name === b.name || (!b.phrase && p.alias.includes(b.name))), p = exact || (hit && people[hit.i]) || (b.phrase && SHE.test(b.name) ? recent.find(x => x.girl) : b.phrase ? (HE.test(b.name) ? recent.find(x => !x.girl) : null) || recent[0] : null); if (b.phrase) b.hint = (b.hint || '') + ' ' + b.name; if (p) call(p, b); else b.name = ''; }
    else { const m = mentions(b.text, people); for (const x of m.reverse()) recent = [people[x.i], ...recent.filter(y => y !== people[x.i])]; if (b.lead) { let rest = b.text; for (const x of m.sort((p, q) => q.a - p.a)) rest = rest.slice(0, x.a) + rest.slice(x.b); if (rest.replace(/គាត់|នាង|ក៏|បាន|ហើយ|[\s។]/g, '').length < 7) b.drop = true; } }
  }
  for (const e of good) for (const s of e.scenes) s.beats = s.beats.filter(b => !b.drop);
  const out = { title: title || good[0].title || '', episodes: good.filter(e => (e.scenes = e.scenes.filter(s => s.beats.length)).length), about, people, speakers: [...count.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]) };
  out.story = readStory(out); return out;
}

// Decides who plays which role. `base` is the cast of the story being continued.
const MORE = { oldm: ['grandpa', 'grandpa2'], oldf: ['grandma', 'grandma2'], m: ['man', 'father', 'man2', 'farmer'], f: ['woman', 'mother', 'woman2'], ym: ['boy', 'kid', 'sporty', 'farmer', 'man'], yf: ['girl', 'kidf', 'girl2', 'sportyf', 'woman'] };
export function castText(p, base) {
  const out = {}, rest = p.people.map(x => ({ name: x.name, look: x.look, girl: x.girl, genderUncertain: Boolean(x.genderUncertain && !x.explicitCast), alias: [...new Set(x.alias)], noun: x.noun }));
  if (base) for (const [r, c] of Object.entries(base)) {
    const km = c.name.km, n = rest.find(x => [x.name, ...x.alias].some(y => y === km || y === c.name.en)) || rest.find(x => x.name.length > 2 && (km.includes(x.name) || x.name.includes(km))) || rest.find(x => x.noun && kind(x.noun) === kind(c.look) && Object.values(base).filter(y => kind(y.look) === kind(c.look)).length === 1);
    if (n) rest.splice(rest.indexOf(n), 1); out[r] = { name: km, alias: n ? [n.name, ...n.alias] : [], look: c.look, girl: c.gender === 'f', genderUncertain: false, fixed: true };
  }
  const put = (r, c) => { if (!c || out[r]) return; rest.splice(rest.indexOf(c), 1); out[r] = c; };
  put('h', p.people[0]?.main && rest.find(c => c.name === p.people[0].name)); put('h', rest.find(c => !/^old/.test(kind(c.look)) && !c.noun) || rest[0]); put('e', rest.find(c => /^old|^[mf]$/.test(kind(c.look)))); for (const r of ['f', 'x', 'a', 'b', 'c', 'd', 'g', 'k', 'e']) put(r, rest[0]);
  if (!out.h) out.h = { name: 'តួឯក', look: 'boy', alias: [], girl: false, genderUncertain: true };
  const used = new Set(Object.values(out).filter(c => c.fixed).map(c => c.look)); // no two people look the same while there is a choice
  for (const c of Object.values(out).filter(c => !c.fixed).sort((a, b) => !a.look - !b.look)) {
    if (!c.look && (c.girl === null || c.girl === undefined)) c.genderUncertain = true;
    const want = c.look || (c.girl ? 'girl' : 'boy');
    c.look = !used.has(want) ? want : (MORE[kind(want)] || []).find(l => !used.has(l)) || want;
    used.add(c.look);
  }
  return { cast: Object.fromEntries(ROLES.filter(r => out[r]).map(r => [r, out[r]])), left: rest.map(c => c.name) };
}

// Produces one raw story per episode, in the shape importAi() accepts.
export function textToStories(p, cast, fallbackTitle = 'រឿងថ្មី') {
  cast = Object.fromEntries(Object.entries(cast).filter(([, c]) => c.look !== 'off')); if (!cast.h) { const [r, c] = Object.entries(cast)[0] || ['', { name: 'តួឯក', look: 'boy', alias: [] }]; cast = { h: c, ...cast }; delete cast[r]; }
  const roles = Object.keys(cast), folk = Object.values(cast), roleOf = Object.fromEntries(Object.entries(cast).flatMap(([r, c]) => [...(c.alias || []).map(a => [a, r]), [c.name, r]])), who = text => mentions(text, folk).map(m => ({ ...m, r: roles[m.i] })); let recent = [];
  for (const [r, c] of Object.entries(cast)) roleOf[c.name] = r;
  const story = p.story || readStory(p), feelings = {}; let told = 0, rider = null, mood = story.usual, carry = [], crew = [];
  return p.episodes.map((e, n) => {
    const parts = cutScenes(e.scenes, { action: x => acted(x, null), ride: x => first(RIDE, x, null), home: story.home, lives: n ? null : story.lives, spares: story.spares }).flatMap(s => { const a = []; for (let i = 0; i < s.beats.length; i += 30) a.push(i ? { ...s, cut: 'cut', beats: s.beats.slice(i, i + 30) } : { ...s, beats: s.beats.slice(0, 30) }); return a; });
    const scenes = parts.map((s, i) => {
      const own = s.title + ' ' + s.note, said = s.beats.map(b => b.text + ' ' + (b.hint || '')).join(' '), { place, time, weather, cut } = s, title = shorten(s.title || s.beats[0].text.split(/[។!?]/)[0], 42); mood = moodOf(own + ' ' + said, mood, story, (told += s.beats.length) / story.total); if (cut === 'iris') for (const r in feelings) delete feelings[r];
      const folkHere = [...new Set(s.beats.flatMap(b => b.name ? [roleOf[b.name]] : who(b.text).map(m => m.r)).filter(Boolean))], firstHere = folkHere[0], present = [];
      const lines = s.beats.map((b, bi) => {
        const by = b.name ? roleOf[b.name] || 'n' : 'n', cue = by === 'n' ? b.text + ' ' + (b.hint || '') : b.hint || '', khmer = KH.test(b.text), seen = by === 'n' ? who(b.text) : who(b.hint || '').filter(m => m.r !== by), crowd = by === 'n' ? GROUP.exec(b.text) : null, pro = by === 'n' ? b.text.search(/គាត់|(?:^|[\s។])នាង|\b(?:he|she)\b/i) : -1, owned = m => /(?:របស់|នៃ)\s*$/.test(b.text.slice(0, m.a));
        const girl = r => isGirl(cast[r].look) || cast[r].girl, they = by === 'n' && pro >= 0 && !(seen[0]?.a < pro && !owned(seen[0])) ? (SHE.test(b.text) ? recent.find(girl) : HE.test(b.text) ? recent.find(r => !girl(r)) : null) : null;
        const doers = they ? [] : seen.filter(m => !owned(m)), lead = crowd && !(doers[0]?.a < crowd.index);
        const riding = RIDE.some(([re]) => re.test(cue)), gang = crowd ? [...new Set([...present, ...folkHere.filter(r => recent.includes(r)), ...(/គ្រប់គ្នា|ទាំងអស់គ្នា|everyone|everybody/i.test(b.text) ? recent.slice(0, 3) : present.length < 2 ? recent.slice(0, 2) : [])])].filter(r => !seen.some(m => m.r === r)) : [], mates = by === 'n' && (s.beats[bi - 1]?.join || ((cut === 'cut' || s.stay) && !present.length)) && !doers.length && !they && !gang.length ? carry : [], actor = by !== 'n' ? by : mates[0] || (lead && (riding && gang.includes(rider) ? rider : gang[0])) || they || doers[0]?.r || (riding && rider) || present.at(-1) || firstHere || recent[0] || 'h'; if (by === 'n' && riding) rider = actor;
        const solo = by === 'n' && riding && !doers.slice(1).some((m, i) => JOIN.test(b.text.slice(doers[i].b, m.a))) && /មក(?:ជួប|ដល់|យក|ទទួល|រក|លេង)|ទៅ(?:យក|ទទួល|ជួប)|to meet|to pick|came|comes/i.test(b.text);
        // each person does what the words after their name say; people joined by "and" do the same thing
        const full = acted(cue, by === 'n' ? 'idle' : 'talk'), ACTIONED = x => acted(x, null), also = []; let action = full;
        const end = crowd && !lead ? crowd.index : b.text.length, from = i => ACTIONED(b.text.slice(doers[i].a, Math.min(doers[i + 1]?.a ?? b.text.length, doers[i].a < end ? end : b.text.length)));
        if (by === 'n' && lead && gang.length) { // "they met a man who was crying": the group does one thing, the man another
          const part = ACTIONED(b.text.slice(0, doers[0]?.a)); action = part || (doers.length ? 'idle' : full); for (const r of gang) if (r !== actor) also.push({ role: r, action });
          doers.forEach((m, i) => also.push({ role: m.r, action: from(i) || 'idle' }));
        } else if (by === 'n' && doers.length) {
          const cutD = i => b.text.slice(doers[i].b, doers[i + 1]?.a ?? b.text.length); let k = 1; while (k < doers.length && JOIN.test(cutD(k - 1))) k++;
          action = ACTIONED(b.text.slice(doers[0].a, Math.min(doers[k]?.a ?? b.text.length, end))) || (end < b.text.length ? 'idle' : full);
          doers.forEach((m, i) => { if (i) also.push({ role: m.r, action: i < k ? action : from(i) || 'idle', emotion: first(EMOTION, cutD(i), undefined) }); });
          if (crowd) for (const r of gang) if (r !== actor) also.push({ role: r, action: ACTIONED(b.text.slice(crowd.index)) || action });
        }
        for (const r of mates.slice(1)) also.push({ role: r, action }); // the same people go on in the next place
        // "the crocodile swims": the animal does it, not the people who stand there
        const beast = by === 'n' && !doers.length && !they && !gang.length && infoOf(findThings(b.text)[0]?.[1])?.kind === 'animal'; if (beast) { action = 'idle'; for (const x of also) x.action = 'idle'; }
        if (s.stay && !present.length) for (const r of crew) if (r !== actor && !also.some(x => x.role === r)) also.push({ role: r, action: 'idle' });
        if (by === 'n') carry = [actor, ...also.filter(x => x.action === action).map(x => x.role)];
        const here = [actor, ...(by !== 'n' ? [by] : []), ...also.map(x => x.role), ...seen.map(m => m.r)]; for (const r of here) if (!present.includes(r)) present.push(r); recent = [...new Set([...here, ...recent])];
        const scenic = by === 'n' && !doers.length && !they && !gang.length && !s.beats[bi - 1]?.join && !riding && (full === 'idle' || beast) && pro < 0;
        // what the narrator says somebody feels stays with them until it changes or the story moves to a new day
        let emotion = first(EMOTION, cue + ' ' + (by !== 'n' && /\?/.test(b.text) ? '' : b.text), 'neutral'); if (emotion !== 'neutral') feelings[actor] = emotion; else if (by !== 'n' && ['sad', 'scared', 'angry'].includes(feelings[by]) && mood !== 'happy' && mood !== 'epic') emotion = feelings[by];
        return { who: by, join: b.join, view: b.view, prop: propsOf(b.text, cast)[0], scenic, actor, solo, also, with: [...new Set(here)], km: khmer ? b.text : '', line: khmer ? b.en || '' : b.text, action, emotion };
      });
      crew = present.slice(0, 5); return stageScene({ title, stay: s.stay, place, time, weather, mood, cut, label: !s.title, props: propsOf(own + ' ' + s.beats.filter(b => !b.name).map(b => b.text).join(' ') + ' ' + s.beats.filter(b => b.name).map(b => b.text).join(' '), cast).slice(0, 6) }, lines, KH.test(title) ? title : '', i, parts.length, roles);
    });
    const title = e.title || (n ? `${p.title || fallbackTitle} ${n + 1}` : p.title || fallbackTitle);
    return { film: p.title, title_km: title, title_en: KH.test(title) ? '' : title, cast: roles.map(r => ({ role: r, name_km: cast[r].name, name_en: cast[r].name, gender: isGirl(cast[r].look) || ((TALKING.has(cast[r].look) || ['ghost', 'robot'].includes(cast[r].look)) && cast[r].girl) ? 'f' : 'm', look: cast[r].look })), scenes };
  });
}
