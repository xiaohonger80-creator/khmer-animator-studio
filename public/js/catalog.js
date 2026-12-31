import { INFO, BEAST_KM, HELD_TOO, WEARABLE, SHOULDERABLE, HEADABLE } from './names.js';
import { WORLD_PLACES_DICT, WORLD_PLACES_LIST, WORLD_LOOKS_KEYS, WORLD_PROP_KEYS } from './world-pack-data.js';
import { SCARY_LOOK_KEYS, SCARY_PLACE_DICT, SCARY_INDOOR_PLACES } from './scary-horror-pack.js';
import { LEGENDS_LOOK_KEYS } from './legends-heroes-pack.js';
import { KHMER_ANCIENT_LOOK_KEYS, KHMER_ANCIENT_OBJECT_KEYS, KHMER_ANCIENT_HAND_KEYS, KHMER_ANCIENT_OBJECT_INFO } from './khmer-ancient-pack.js';
import { BATTLE_PLACE_DICT } from './battle-pack.js';
import { EPIC_PLACE_DICT } from './epic-places-pack.js';
// Everything a story may refer to. Shared by the browser and the server (AI schema).
export const PLACES = {
  village: 'ភូមិ', field: 'វាលស្រែ', garden: 'សួនដំណាំ', home: 'ក្នុងផ្ទះ', kitchen: 'ផ្ទះបាយ', school: 'សាលារៀន',
  classroom: 'ក្នុងថ្នាក់រៀន', bedroom: 'បន្ទប់គេង', apartment: 'ក្នុងអគារ/ខុនដូ', library: 'បណ្ណាល័យ', palace_hall: 'ក្នុងរាជវាំង', lake: 'បឹង',
  market: 'ផ្សារ', forest: 'ព្រៃ', river: 'មាត់ទន្លេ', mountain: 'ភ្នំ', ruins: 'ប្រាសាទបុរាណ', road: 'ផ្លូវភូមិ',
  park: 'សួនច្បារ', haunted: 'ផ្ទះចាស់', cave: 'រូងភ្នំ', lab: 'បន្ទប់បង្កើត', town: 'ទីក្រុង', city: 'ទីក្រុងទំនើប',
  cafe: 'ហាងកាហ្វេ', office: 'ការិយាល័យ', mall: 'ផ្សារទំនើប', restaurant: 'ភោជនីយដ្ឋាន', station: 'ស្ថានីយ៍/ចំណត',
  nightmarket: 'ផ្សាររាត្រី', playground: 'សួនកម្សាន្ត', construction: 'ការដ្ឋានសំណង់', palace: 'ព្រះបរមរាជវាំង',
  bridge: 'លើស្ពាន', hospital: 'មន្ទីរពេទ្យ', planet: 'ភពចម្លែក', festival: 'ពិធីបុណ្យ',
  ...SCARY_PLACE_DICT,
  ...BATTLE_PLACE_DICT,
  ...EPIC_PLACE_DICT,
  ...WORLD_PLACES_DICT,
};
export const TIMES = { dawn: 'ព្រលឹម', day: 'ថ្ងៃ', golden_hour: 'ម៉ោងមាស', dusk: 'ល្ងាច', night: 'យប់', blood_moon: 'ចន្ទក្រហម' };
export const WEATHERS = {
  clear: 'មេឃស្រឡះ', wind: 'ខ្យល់', rain: 'ភ្លៀង', fog: 'អ័ព្ទ', storm: 'ព្យុះ',
  rainbow: 'ឥន្ទធនូ', snow: 'ព្រិលធ្លាក់', hail: 'ព្រិលដុំ', sandstorm: 'ព្យុះខ្សាច់',
  ashfall: 'ផេះភ្នំភ្លើង', sakura: 'ផ្កាសាគូរ៉ា', meteor: 'ផ្កាយដុះកន្ទុយ', aurora: 'ពន្លឺអូរ៉ូរ៉ា',
};
export const MOODS = { calm: 'ស្ងប់', happy: 'សប្បាយ', tense: 'តានតឹង', sad: 'សោក', funny: 'កំប្លែង', epic: 'អស្ចារ្យ' };
export const EMOTIONS = ['neutral', 'happy', 'sad', 'scared', 'angry', 'surprised', 'love', 'jealous', 'proud', 'shy', 'confused', 'panic', 'relieved'];
export const PROPS = [...new Set(['compost', 'chest', 'boat', 'fire', 'table', 'well', 'basket', 'sign', 'drum', 'mango', 'radio', 'ship',
  'cart', 'dog', 'ox', 'chicken', 'tent', 'crystal', 'flowers', 'trophy', 'lamp', 'sack', 'bridge', 'brokenbridge',
  'motorbike', 'bicycle', 'car', 'tuktuk', 'truck', 'tractor', 'oxcart', 'bus', 'plane', 'house', 'tree', 'rock', 'bed', 'chair', 'tv', 'computer', 'jar',
  'ball', 'ladder', 'books', 'money', 'birthday', ...KHMER_ANCIENT_OBJECT_KEYS, ...Object.keys(INFO), ...WORLD_PROP_KEYS])];
export const LOOKS = ['farmer', 'boy', 'girl', 'girl2', 'sporty', 'sportyf', 'father', 'mother', 'grandpa', 'grandma', 'rabbit',
  'monkey', 'tiger', 'ghost', 'robot', 'robot_mech', 'robot_nano', 'robot_cyber', 'robot_gold',
  'kid', 'kidf', 'man', 'man2', 'woman', 'woman2', 'grandpa2', 'grandma2', 'monk', 'doctor', 'doctorf', 'police', 'king',
  'office', 'officef', 'chef', 'worker', 'delivery', 'singer', 'teacher', 'prince', 'princess',
  'angel', 'angelf', 'yak', 'yakf', ...SCARY_LOOK_KEYS, ...LEGENDS_LOOK_KEYS, ...KHMER_ANCIENT_LOOK_KEYS, ...Object.keys(BEAST_KM), ...WORLD_LOOKS_KEYS];
export const DOING = {
  idle: 'ឈរ', walk: 'ដើរ', run: 'រត់', sneak: 'លបដើរ', talk: 'និយាយ', wave: 'បក់ដៃ', sampeah: 'សំពះ', point: 'ចង្អុល',
  nod: 'ងក់ក្បាល', think: 'គិត', cheer: 'ស្រែកអបអរ', clap: 'ទះដៃ', jump: 'លោត', dance: 'រាំ', laugh: 'សើច', cry: 'យំ',
  scared: 'ភ័យ', shock: 'ភ្ញាក់ផ្អើល', angry: 'ខឹង', sit: 'អង្គុយ', kneel: 'លុតជង្គង់', sleep: 'គេង', meditate: 'ធ្វើសមាធិ',
  water: 'ស្រោចទឹក', dig: 'ជីកដី', plant: 'ដាំ', pick: 'បេះ/រើស', shovel: 'លាយជី', carry: 'កាន់កញ្ច្រែង', feed: 'ឱ្យចំណី',
  sweep: 'បោស', cook: 'ចម្អិន', eat: 'ញ៉ាំ', drink: 'ផឹកទឹក', wash: 'លាងដៃ', read: 'អាន', write: 'សរសេរ', phone: 'ទូរស័ព្ទ',
  paint: 'គូរ/លាបពណ៌', hammer: 'វាយញញួរ', push: 'រុញ/ទាញ', give: 'ឱ្យ', hold: 'កាន់វត្ថុ', lantern: 'កាន់ចង្កៀង',
  fish: 'ស្ទូចត្រី', row: 'អុំទូក', kite: 'បង្ហោះខ្លែង', flute: 'ផ្លុំខ្លុយ', drum: 'វាយស្គរ',
  jacks: 'លោតបើកដៃ', squat: 'អង្គុយងើប', stretch: 'ពត់ខ្លួន', lift: 'លើកវត្ថុ', float: 'អណ្តែត', fly: 'ហោះលើមេឃ',
  motorbike: 'ជិះម៉ូតូ', bicycle: 'ជិះកង់', car: 'បើកឡាន', tuktuk: 'បើកតុកតុក', truck: 'បើកឡានដឹកទំនិញ', tractor: 'បើកត្រាក់ទ័រ', oxcart: 'ជិះរទេះគោ', motorboat: 'បើកកាណូត/ទូកម៉ាស៊ីន',
  horse: 'ជិះសេះ', warhorse: 'ជិះសេះចម្បាំង', elephant: 'ជិះដំរី', warelephant: 'ជិះដំរីសឹក (កងទ័ព)', camel: 'ជិះអូដ្ឋ', buffalo: 'ជិះក្របី', ox: 'ជិះគោ', ride: 'ជិះជាមួយគេ',
  kick: 'ទាត់បាល់', swim: 'ហែលទឹក', climb: 'ឡើងជណ្តើរ', type: 'វាយកុំព្យូទ័រ', umbrella: 'បាំងឆ័ត្រ', harvest: 'ច្រូតស្រូវ', net: 'បង់សំណាញ់', bucket: 'យួរធុងទឹក',
  sword: 'កាប់ដាវ', spear: 'ចាក់លំពែង', bow: 'បាញ់ធ្នូ', axe: 'កាប់ពូថៅ', shield: 'លើកខែលការពារ', slingshot: 'បាញ់ចំពាម',
  hug: 'ឱប', handshake: 'ចាប់ដៃ', slap: 'ទះកំផ្លៀង', trip_fall: 'ដួលផ្ងារ', door_peek: 'លួចមើល',
  pour_water: 'ចាក់ទឹក', hide_behind: 'លាក់ខ្លួន', comfort_pat: 'លួងលោម', cast_spell: 'សូត្រមន្ត', bow_respect: 'ឱនគោរព',
};
// "hold:sword", "wear:backpack", "shoulder:ricesack", "head:basket": natural ways to carry or wear things
export const ACTIONS = {
  ...DOING,
  ...Object.fromEntries(Object.entries(WEARABLE).map(([k, km]) => ['wear:' + k, (['backpack', 'bag', 'guitar', 'chapei', 'bow', 'sword', 'shield'].includes(k) ? 'ស្ពាយ' : 'ពាក់') + km])),
  ...Object.fromEntries(Object.entries(SHOULDERABLE).map(([k, km]) => ['shoulder:' + k, 'លី' + km])),
  ...Object.fromEntries(Object.entries(HEADABLE).map(([k, km]) => ['head:' + k, 'ទូល' + km])),
  ...Object.fromEntries([...Object.entries(INFO).filter(([, o]) => o.hand).map(([k, o]) => [k, o.km[0]]), ...Object.entries(HELD_TOO)].map(([k, km]) => ['hold:' + k, 'កាន់' + km])),
  ...Object.fromEntries([...Object.entries(HELD_TOO), ...KHMER_ANCIENT_HAND_KEYS.map(k => [k, KHMER_ANCIENT_OBJECT_INFO[k].km[0]]), ['bag', 'កាបូប'], ['lantern', 'ចង្កៀង'], ['phone', 'ទូរស័ព្ទ'], ['letter', 'សំបុត្រ'], ['key', 'កូនសោ'], ['gift', 'កាដូ'], ['cup', 'ពែង'], ['bottle', 'ដប'], ['plate', 'ចាន'], ['medicine', 'ថ្នាំ'], ['umbrella', 'ឆ័ត្រ'], ['backpack', 'កាតាប'], ['suitcase', 'វ៉ាលី'], ['sword', 'ដាវ']].map(([k, km]) => ['give:' + k, 'ហុច/ឱ្យ' + km])),
};
export const ROLES = ['h', 'f', 'e', 'x', 'a', 'b', 'c', 'd', 'g', 'k']; // up to ten people in a story
// How a scene begins: at once, after time has passed, somewhere else at the same time, or as a new part.
export const VIEWS = {
  wide: 'ឆ្ងាយ ឃើញទាំងកន្លែង', full: 'ពេញខ្លួន', mid: 'ពាក់កណ្តាលខ្លួន', close: 'ជិតមុខ', detail: 'ជិតដៃ និងវត្ថុ',
  ots: 'ថតលើស្មា (OTS)', low_hero: 'មុំទាបវីរបុរស', high_vuln: 'មុំខ្ពស់សោក/ភ័យ', dutch: 'បង្វិលតានតឹង (Dutch)',
  two_shot: 'ឈុតពីរនាក់ (Two-Shot)', eyes_ecu: 'ជិតភ្នែករន្ធត់ (ECU)', silhouette: 'ស្រមោលភាពយន្ត',
  vertigo: 'ពង្រីករន្ធត់ (Vertigo)', whip_pan: 'រវាត់កាមេរ៉ា (Whip Pan)',
};
export const CUTS = { cut: 'កាត់ភ្លាមៗ', fade: 'រលាយចូលគ្នា', wipe: 'រំកិល (កន្លែងផ្សេង)', iris: 'រង្វង់បិទបើក' };
// Canonical single source of truth shared across browser staging & Node Free-AI Story generator (Fix B4 / #12).
export const INDOOR_PLACES = new Set([
  'home', 'kitchen', 'school', 'classroom', 'bedroom', 'apartment', 'library', 'palace_hall',
  'lab', 'haunted', 'hospital', 'cave', 'cafe', 'office', 'mall', 'restaurant', 'shop',
  ...SCARY_INDOOR_PLACES,
  ...WORLD_PLACES_LIST.filter(p => p.indoor).map(p => p.key),
]);
export const WATER_PROPS = new Set([
  'boat', 'bridge', 'brokenbridge', 'ship', 'kayak', 'canoe', 'raft', 'sailboat', 'yacht', 'ferry',
  ...Object.keys(INFO).filter(k => INFO[k]?.sea),
]);
