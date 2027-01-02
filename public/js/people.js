import { INFO, TALKING, findThings, wordEdges } from './names.js';
import { LOOKS } from './catalog.js';
import { isRealKhmerTitle, extractKhmerTitle, analyzeKhmerName, NON_ELDER_TA_NAMES, NON_CHILD_CHAO_WORDS } from './khmer-identity.js';
// Finds the people of a pasted story: names, "grandpa", "a man", "the children", also in plain prose without any dialogue.
const seg = new Intl.Segmenter('km', { granularity: 'word' });
const KH = /[ក-៿]/;

// Words for people -> the look that plays them. Several looks = several people.
const WORDS = {
  grandpa: 'លោកតា|ជីតា|តាចាស់|តាអ៊ុំ|បុរសចំណាស់|បុរសចាស់|មនុស្សចាស់|លោកព្រឹទ្ធាចារ្យ|តា|grandfather|grandpa|old man',
  grandma: 'លោកយាយ|ជីដូន|យាយចាស់|ស្ត្រីចំណាស់|ស្ត្រីចាស់|យាយ|grandmother|grandma|old woman',
  father: 'ឪពុក|ឳពុក|ពុក|ប៉ា|father|dad',
  mother: 'អ្នកម្តាយ|អ្នកម្ដាយ|ម្តាយ|ម្ដាយ|ម៉ាក់|ម៉ែ|mother|mom',
  kid: 'ក្មេងប្រុស|កុមារា|កូនប្រុស|ចៅប្រុស|ប្អូនប្រុស|សិស្សប្រុស|ទារក|ចៅ|កុមារ|សិស្ស|ក្មេង|little boy|boy|grandson|son|child',
  kidf: 'ក្មេងស្រី|កុមារី|កូនស្រី|ចៅស្រី|ប្អូនស្រី|សិស្សស្រី|little girl|girl|granddaughter|daughter',
  boy: 'បងប្រុស|យុវជន|កំលោះ|បុរសវ័យក្មេង|young man',
  girl: 'បងស្រី|យុវតី|ក្រមុំ|នារីវ័យក្មេង|ស្ត្រីវ័យក្មេង|young woman',
  man: 'បុរស|មនុស្សប្រុស|លោកពូ|ពូ|ស្វាមី|ប្តី|ប្ដី|លោកគ្រូ|គ្រូបង្រៀន|មេភូមិ|លោកមេភូមិ|អ្នកបើកឡាន|អ្នកដំណើរ|man|uncle|husband|teacher',
  woman: 'ស្ត្រី|ស្រ្តី|មនុស្សស្រី|អ្នកមីង|មីង|ភរិយា|ប្រពន្ធ|អ្នកគ្រូ|នារី|អ្នកលក់|អ្នកលក់បន្លែ|មេម៉ាយ|woman|aunt|wife|seller',
  farmer: 'កសិករ|អ្នកស្រែ|អ្នកនេសាទ|farmer|fisherman',
  monk: 'ព្រះសង្ឃ|លោកសង្ឃ|ព្រះតេជគុណ|monk', doctor: 'គ្រូពេទ្យ|វេជ្ជបណ្ឌិត|លោកគ្រូពេទ្យ|ពេទ្យប្រុស|doctor', doctorf: 'គិលានុបដ្ឋាយិកា|គិលានុប្បដ្ឋាយិកា|ពេទ្យស្រី|nurse',
  police: 'ប៉ូលិស|ប៉ូលីស|នគរបាល|ទាហាន|police officer|policeman|soldier', king: 'ស្តេច|ស្ដេច|ព្រះរាជា|ព្រះមហាក្សត្រ|king',
  office: 'បុគ្គលិកក្រុមហ៊ុន|បុគ្គលិកការិយាល័យ|នាយក|office worker|manager|boss', officef: 'បុគ្គលិកស្រី|លេខា|secretary|businesswoman',
  chef: 'ចុងភៅ|មេចុងភៅ|chef|cook', worker: 'កម្មករសំណង់|ជាងសំណង់|កម្មករ|worker|builder|engineer',
  delivery: 'អ្នកដឹកជញ្ជូន|អ្នករត់ការ|delivery|courier|rider', singer: 'តារាចម្រៀង|អ្នកចម្រៀង|singer|idol|pop star',
  teacher: 'គ្រូបង្រៀនស្រី|អ្នកគ្រូ|teacher', prince: 'ព្រះអង្គម្ចាស់|រាជបុត្រ|prince', princess: 'ព្រះនាង|រាជធីតា|princess',
  angel: 'ទេវតា|ទេវបុត្រ|ឥន្ទ្រ|angel|deva|devada', angelf: 'ទេពអប្សរ|អប្សរា|ទេពធីតា|នាងទេពធីតា|apsara|goddess|fairy',
  yak: 'យក្សប្រុស|យក្សធំ|យក្ស|ក្រុងរាពណ៍|giant|yaksha|ogre', yakf: 'យក្ខិនី|យក្សស្រី|នាងយក្ស|yakshini|ogress',
  robot_mech: 'មនុស្សយន្តយក្ស|មេកា|mech robot|giant robot', robot_nano: 'មនុស្សយន្តតូច|ណាណូ|nano robot|mini robot',
  robot_cyber: 'មនុស្សយន្តអនាគត|សាយប័រ|cyber robot|android', robot_gold: 'មនុស្សយន្តមាស|golden robot',
  ghost: 'ខ្មោច|វិញ្ញាណ|ghost', robot: 'រ៉ូបូត|មនុស្សយន្ត|robot',
  khmer_naga: 'នាគរាជ|ព្រះនាគ|នាគ|naga',
  asian_dragon: 'នាគអាស៊ី|នាគបៃតង|dragon',
  euro_dragon: 'នាគភ្លើង|fire dragon',
  ice_dragon: 'នាគទឹកកក|ice dragon|frost dragon',
  phoenix_myth: 'ហង្សភ្លើង|គ្រុឌភ្លើង|ហង្ស|phoenix',
  unicorn_myth: 'សេះស្នែងទិព្វ|unicorn',
  griffin_myth: 'សិង្ហឥន្ទ្រី|griffin',
  kitsune_myth: 'កញ្ជ្រោងកន្ទុយប្រាំបួន|kitsune',
  kingkong: 'គីងកុង|ស្វាយក្ស|king ?kong',
  godzilla: 'ហ្កតស៊ីឡា|godzilla',
  ap: 'ខ្មោចអាប|អាប|កាសូ|krasue',
  preta: 'ខ្មោចប្រេត|ប្រេត|preta',
  prey: 'ខ្មោចព្រាយ|ព្រាយ|prey',
  mummy: 'ស្តេចម៉ាំមី|ម៉ាំមី|mummy',
  mummy_queen: 'ព្រះនាងម៉ាំមី|mummy queen',
  zombie: 'ហ្សុំប៊ី|zombie',
  vampire: 'វ៉ាំផាយអឺ|បិសាចជញ្ជក់ឈាម|vampire',
  skeleton: 'គ្រោងឆ្អឹង|skeleton',
  tapos: 'តាបស|ឥសី|hermit|sage|ascetic',
  tapos_elder: 'ឥសីព្រឹទ្ធាចារ្យ|តាបសចាស់|elder sage',
  sil_man: 'អ្នកកាន់សីលប្រុស|ឧបាសក|male layman|precept man',
  sil_woman: 'អ្នកកាន់សីលស្រី|អ្នកកាន់សីល|ឧបាសិកា|laywoman',
  don_chee: 'ដូនជី|យាយជី|buddhist nun|don chee',
  meanop: 'មាណព|noble youth|meanop',
  meanop_scholar: 'មាណពបណ្ឌិត|young scholar',
  neang_kanya: 'នាងកញ្ញាបុរាណ|ancient maiden',
  acha_wat: 'លោកអាចារ្យ|អាចារ្យវត្ត|អាចារ្យ|temple elder',
  kru_khmer: 'គ្រូខ្មែរបុរាណ|គ្រូខ្មែរ|គ្រូថ្នាំបុរាណ|traditional healer',
  brahmin: 'ព្រាហ្មណ៍បាគូ|ព្រាហ្មណ៍|បាគូ|brahmin|baku',
  angkor_warrior: 'ទាហានអង្គរ|ទ័ពអង្គរ|angkor warrior',
  angkor_general: 'មេទ័ពអង្គរ|angkor general',
  apsara_dancer: 'អ្នករាំអប្សរា|apsara dancer',
  angkor_queen: 'ព្រះមហេសីអង្គរ|ព្រះមហេសី|មហេសី|queen',
  angkor_scholar: 'អ្នកនិពន្ធសាស្ត្រា|scribe',
};
// Work and rank: "the village chief" is somebody else than a named man, unless the story says the man is the chief.
const JOB = /^(?:លោក)?មេភូមិ$|^(?:លោកគ្រូ|គ្រូបង្រៀន|អ្នកគ្រូ|អ្នកបើកឡាន|អ្នកដំណើរ|អ្នកលក់|អ្នកលក់បន្លែ|អ្នកនេសាទ|teacher|seller|fisherman)$/i;
const JOB_ONE = { 'លោកមេភូមិ': 'មេភូមិ', 'គ្រូបង្រៀន': 'លោកគ្រូ', 'អ្នកលក់បន្លែ': 'អ្នកលក់' };
const GROUPS = {
  'ឪពុកម្តាយ|ឪពុកម្ដាយ|ឳពុកម្តាយ|ម៉ែឪ|parents': ['father', 'mother'], 'ជីដូនជីតា|តាយាយ|យាយតា|លោកតាលោកយាយ|grandparents': ['grandma', 'grandpa'],
  'ក្មេងៗ|កុមារៗ|កូនៗ|ចៅៗ|សិស្សៗ|ក្មេងប្រុសស្រី|children|kids|students': ['kid', 'kidf'], 'អ្នកភូមិ|ប្រជាជន|អ្នកជិតខាង|ពលរដ្ឋ|បងប្អូនអ្នកភូមិ|villagers|neighbou?rs': ['man2', 'woman2'], 'ប្តីប្រពន្ធ|ប្ដីប្រពន្ធ|គូស្វាមីភរិយា': ['man', 'woman'],
};
const LABEL = { father: 'ឪពុក', mother: 'ម្តាយ', grandma: 'លោកយាយ', grandpa: 'លោកតា', man: 'ប្តី', woman: 'ប្រពន្ធ' };
// Who could be the same person: "the boy" and a named boy, but never "the boy" and a named grandmother.
const KIND = { grandpa: 'oldm', grandpa2: 'oldm', grandma: 'oldf', grandma2: 'oldf', father: 'm', man: 'm', man2: 'm', farmer: 'm', sporty: 'ym', office: 'm', chef: 'm', worker: 'm', delivery: 'ym', prince: 'ym', angel: 'm', yak: 'm', mother: 'f', woman: 'f', woman2: 'f', officef: 'f', teacher: 'f', princess: 'yf', singer: 'yf', angelf: 'f', yakf: 'f', kid: 'ym', boy: 'ym', kidf: 'yf', girl: 'yf', girl2: 'yf', sportyf: 'yf', tapos: 'oldm', tapos_elder: 'oldm', sil_man: 'm', sil_woman: 'f', don_chee: 'oldf', meanop: 'ym', meanop_scholar: 'ym', neang_kanya: 'yf', acha_wat: 'oldm', kru_khmer: 'oldm', brahmin: 'm', angkor_warrior: 'm', angkor_general: 'm', apsara_dancer: 'yf', angkor_queen: 'f', angkor_scholar: 'm' };
export const kind = look => KIND[look] || look;
const CUSTOM_GIRL = new Set();
export const isGirl = look => ['oldf', 'f', 'yf', 'doctorf', 'officef', 'teacher', 'princess', 'singer', 'angelf', 'yakf', 'sil_woman', 'don_chee', 'neang_kanya', 'apsara_dancer', 'angkor_queen'].includes(kind(look)) || CUSTOM_GIRL.has(look);

const FEMALE = 'បុប្ផា|ចន្ថា|ចាន់ថា|កល្យាណ|មាលា|រស្មី|ធីតា|សុជាតា|ចរិយា|ម៉ាលី|លីណា|លីដា|ស្រីមុំ|ស្រីនាង|ស្រីនិច|ស្រីពៅ|ស្រីលក្ខណ៍|ស្រីនីត|ស្រីរ័ត្ន|ស្រីអូន|ដាវី|សុភាព|សុភី|ម៉ារី|មាលី|ផល្លី|សុខលី|នារី|សុធារី|សុធារ៉ា|សុវណ្ណារី|ច័ន្ទបុប្ផា|ចាន់នី|ចាន់រី|ចាន់ណា|ធារី|កញ្ញា|វណ្ណី|សុម៉ាលី|រតនា|សោភា|គន្ធា|រំដួល|ចំប៉ា|ម្លិះ|នាគរី|ពិសី|មុន្នី|សំអូន|វាសនា|លក្ខិណា|សុខហេង|មករី|ស៊ីណា|ណារី|ណាវី|ម៉ានី|ដានី|នីតា|អូន|Pisey|Bopha|Chantha|Sreymom|Sreypov|Malis|Lina|Davy|Kanha|Rachana|Theary|Sophy'.split('|');
const MALE = 'ដារ៉ា|ដារា|វិសាល|ពិសិដ្ឋ|ពិសិទ្ធ|វិចិត្រ|វិច្ឆិកា|វីរៈ|វីរ:|វិបុល|រិទ្ធី|ធារ៉ា|តារា|សុវណ្ណ|វណ្ណៈ|សុផល|សុផាត|សំបូរ|សំណាង|រដ្ឋ|ភារុណ|ភារម្យ|មុន្នី|មុនី|ចាន់|ចន្ទ|កុសល|កែវ|កុម្ភៈ|បូរ៉ា|បូរី|រតនៈ|សារ៉ាត់|សារិន|សាវុធ|សម្បត្តិ|ឧត្តម|និមល|និរន្តរ៍|ប៊ុនធឿន|ប៊ុនរ៉ុង|ប៊ុនធី|ប៊ុនថន|ប៊ុនហេង|ប៊ុនលី|ហេង|ហុង|លីហួរ|វុទ្ធី|វុទ្ធា|ផានិត|ផារ៉ា|ពិសាល|សុភ័ក្រ|សុភក្តិ|ភក្តី|រ៉ា|ម៉េង|សុវណ្ណារ៉ា|មាស|សុខ|សៅ|ប៉ុក|នួន|ម៉ៅ|សោម|ទេព|មករា|សែន|ហ៊ុន|ចំរើន|ចំរ៉ុង|ណារ៉ុង|សារ៉េត|សាម៉េត|សាមុត|ដាវីត|ដេវីដ|Dara|Visal|Piseth|Vichet|Rithy|Bora|Samnang|Kosal|Vuthy|Bunthy|Chamroeun|David'.split('|');
// Also ordinary words, so only a name after a title ("តាសុខ") or after "ឈ្មោះ".
const VAGUE = new Set('សុខ|សំណាង|សំបូរ|បញ្ញា|មាស|ចាន់|ចន្ទ|កែវ|រក្សា|រ៉ា|មករា|សម្បត្តិ|ឧត្តម|រដ្ឋ|សែន|ទេព|សុភាព|តារា|ដារា|កុម្ភៈ|វិច្ឆិកា|នារី|កញ្ញា|វាសនា|រំដួល|ចំប៉ា|ម្លិះ|រស្មី|អូន|ហេង|ហុង|សៅ|ប៉ុក|នួន|ម៉ៅ|សោម|ភក្តី|កុសល|សុធា|ហ៊ុន'.split('|'));
const DICT = new Map([...FEMALE.map(n => [n, 'f']), ...MALE.filter(n => !FEMALE.includes(n)).map(n => [n, 'm'])]);
const TITLE = { 'លោកតា': 'grandpa', 'ជីតា': 'grandpa', 'តាចាស់': 'grandpa', 'ព្រឹទ្ធាចារ្យ': 'grandpa', 'តា': 'grandpa', 'លោកយាយ': 'grandma', 'ជីដូន': 'grandma', 'យាយចាស់': 'grandma', 'យាយ': 'grandma', 'លោកអ៊ុំ': 'father', 'លោកអ៊ំ': 'father', 'អ៊ុំប្រុស': 'father', 'អ៊ំប្រុស': 'father', 'អ៊ុំស្រី': 'mother', 'អ៊ំស្រី': 'mother', 'អ៊ុំ': 'mother', 'អ៊ំ': 'mother', 'លោកឪពុក': 'father', 'លោកប៉ា': 'father', 'ឪពុក': 'father', 'ប៉ា': 'father', 'ពុក': 'father', 'អ្នកម្តាយ': 'mother', 'អ្នកម្ដាយ': 'mother', 'អ្នកម៉ាក់': 'mother', 'ម្តាយ': 'mother', 'ម្ដាយ': 'mother', 'ម៉ាក់': 'mother', 'ម៉ែ': 'mother', 'លោកពូ': 'man', 'ពូ': 'man', 'អ្នកមីង': 'woman', 'មីង': 'woman', 'លោកគ្រូ': 'man', 'អ្នកគ្រូ': 'woman', 'អ្នកស្រី': 'woman', 'លោកស្រី': 'woman', 'នាង': 'girl', 'កញ្ញា': 'girl', 'លោក': 'man', 'កុមារតូច': 'kid', 'ក្មេងតូច': 'kid', 'កូនតូច': 'kid', 'ក្មេងប្រុស': 'kid', 'ក្មេងស្រី': 'kidf', 'កូនប្រុស': 'kid', 'កូនស្រី': 'kidf', 'សិស្សប្រុស': 'kid', 'សិស្សស្រី': 'kidf', 'កុមារា': 'kid', 'កុមារី': 'kidf', 'កុមារ': 'kid', 'យុវជន': 'boy', 'យុវតី': 'girl', 'បងប្រុស': 'boy', 'បងស្រី': 'girl', 'ប្អូនប្រុស': 'kid', 'ប្អូនស្រី': 'kidf', 'ចៅប្រុស': 'kid', 'ចៅស្រី': 'kidf', 'ចៅ': null, 'បង': null, 'ប្អូន': null };
const STOP = new Set('និង|ហើយ|ដែល|ជា|បាន|នៅ|មាន|រស់នៅ|រស់|កំពុង|ជាមួយ|ក្នុង|ទៅ|មក|ដើរ|រត់|ចង់|ចូលចិត្ត|ធ្វើ|ក៏|ត្រូវ|នឹង|គឺ|របស់|ពី|លើ|ដោយ|ម្នាក់|ពីរ|នាក់|ទាំង|អាយុ|តែងតែ|តែង|ឃើញ|ជួប|និយាយ|ថា|សួរ|ឆ្លើយ|ញញឹម|សើច|យំ|គិត|អង្គុយ|ឈរ|ឱប|ស្រឡាញ់|ជួយ|យក|ដាក់|ឱ្យ|ឲ្យ|មិន|អត់|រក|លឺ|ឮ|ដឹង|ប្រាប់|បន្ត|ចាប់|ចាប់ផ្តើម|ភ្ញាក់|ស្រែក|បើក|ជិះ|កាន់|មើល|ហៅ|គេង|ដេក|ខ្លាច|ភ័យ|ខឹង|សប្បាយ|អរ|ណាស់|នេះ|នោះ|ៗ|ចាស់|តូច|ក្រីក្រ|ស្លូត|ល្អ|ឆ្លាត|ទើប|រួច|ពេល|តើ|ចាំ|គាត់|នាង|វា|គេ|ពួកគេ|ខ្ញុំ|យើង|ចាស|បាទ|ម្តង|វិញ|អើយ|ឯង|កុំ|សូម|អាច|ព្រោះ|តែ|ប៉ុន្តែ|the|and|who|was|is|with|lived'.split('|'));
const HUMAN = /^\s*(?:បាន|ក៏|កំពុង)?\s*(?:និយាយ|សួរ|ឆ្លើយ|ញញឹម|សើច|យំ|ស្រែក|គិត|ឱប|សម្រេចចិត្ត|ងក់ក្បាល|ខ្សឹប|ប្រាប់|អង្គុយ|ដើរ|រត់|said|says|asked|smiled|walked|ran|laughed|cried|thought|replied|looked)/;
const NOT_PERSON = /(?:ភូមិ|ព្រៃ|ភ្នំ|ទន្លេ|ក្រុង|ទីក្រុង|រឿង|សាលា|ឆ្កែ|ឆ្មា|គោ|ក្របី|សេះ|ដំរី|មាន់|កន្លែង|ខេត្ត|ស្រុក|កោះ|បឹង|ហាង)[^។!?]{0,12}$/;
const LATIN_STOP = new Set('The A An And But When Then He She They It We I You One In On At As So If His Her Their My Your Our This That There After Before Scene Episode Chapter Part Suddenly Finally Meanwhile Later Once Next With For From To Of What Where Why How Who Yes No Grandma Grandpa Grandfather Grandmother Mother Father Mom Dad Khmer Cambodia Phnom Penh Angkor God Mr Mrs'.split(' '));

// [start, end) pairs are only taken on word edges, so "តា" is not found inside "តាម" and "ខ្លា" not inside "ខ្លាច".
function edges(text) { const s = new Set([0, text.length]); for (const x of seg.segment(text)) s.add(x.index); return s; }
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isEdge = (text, E, a, b, word) => KH.test(word) ? (word.endsWith('ៗ') && word.length > 3) || E.starts(a) && E.ends(b) && !/[្ា-៑]/.test(text[b] || '') || ((word.length > 4 || (word.length > 3 && DICT.has(word)) || word === 'បុរស') && !VAGUE.has(word) && (E.starts(a) || E.ends(b)) && !/[្ា-៑]/.test(text[b] || '')) : !/[a-z]/i.test(text[a - 1] || '') && !/[a-z]/i.test(text[b] || '');
// words: [[word, value]]. Longest first; a found stretch is not searched again.
function scan(text, words) {
  const E = wordEdges(text), hits = [], taken = new Uint8Array(text.length);
  for (const [w, v] of [...words].sort((a, b) => b[0].length - a[0].length)) {
    const re = new RegExp(KH.test(w) ? esc(w) : w, 'gi'); let m;
    while ((m = re.exec(text))) { const a = m.index, b = a + m[0].length; if (b === a) break; if (taken[a] || taken[b - 1] || !isEdge(text, E, a, b, w)) { re.lastIndex = a + 1; continue; } taken.fill(1, a, b); hits.push({ a, b, v, w: m[0] }); }
  }
  return hits.sort((x, y) => x.a - y.a);
}
const HUMANS = [...Object.entries(WORDS).flatMap(([look, l]) => l.split('|').map(w => [w, [look]])), ...Object.entries(GROUPS).flatMap(([l, looks]) => l.split('|').map(w => [w, looks]))];

// Animals are people of the story only when they speak, or when the story is about animals. Otherwise they are drawn as real animals.
const BEASTS = [...TALKING].flatMap(look => [...INFO[look].km, ...INFO[look].en].map(w => [w, [look]])), ROYAL = ['king'];
function talkingBeasts(beats, about, story) {
  const spoken = new Set(); let human = false; const all = [...HUMANS, ...BEASTS], count = new Map();
  for (const n of [...Object.keys(about), ...beats.filter(b => b.name).map(b => b.name)]) { const h = scan(n, all); if (h[0] && TALKING.has(h[0].v[0])) spoken.add(h[0].v[0]); else human = true; }
  let folk = scan(story, [...DICT].filter(([n]) => !VAGUE.has(n))).length; for (const h of scan(story, all)) if (TALKING.has(h.v[0])) count.set(h.v[0], (count.get(h.v[0]) || 0) + 1); else if (!ROYAL.includes(h.v[0])) folk++;
  const n = [...count.values()].reduce((a, b) => a + b, 0); if (!human && n > 2 && n > folk * 2) for (const k of [...count].sort((a, b) => b[1] - a[1]).slice(0, 8)) spoken.add(k[0]);
  return BEASTS.filter(([, [l]]) => spoken.has(l));
}

const digits = s => +s.replace(/[០-៩]/g, d => d.charCodeAt(0) - 0x17e0);
// The look a description asks for: "អាយុ ៧០ ឆ្នាំ", "ក្មេងស្រីឆ្លាត", "an old farmer".
export function lookOf(desc, girl) {
  if (!desc) return null;
  const parts = String(desc).split(/[|,;]/).map(x => x.trim()).filter(Boolean);
  for (const tok of parts) if (LOOKS.includes(tok)) return tok;
  const n = scan(desc, [...HUMANS, ...BEASTS].filter(([, l]) => l.length === 1))[0]?.v[0] || null, fem = n ? isGirl(n) : /ស្រី|នាង|girl|female|woman/i.test(desc) || (girl && !/ប្រុស|\bmale|\bman\b/i.test(desc));
  const m = /(?:អាយុ|age[d]?)\D{0,8}([០-៩\d]{1,3})|([០-៩\d]{1,3})\s*(?:ឆ្នាំ|years?)|(?:^|[|,;\s])([០-៩\d]{1,3})(?:$|[|,;\s])/i.exec(desc), age = m ? digits(m[1] || m[2] || m[3]) : 0;
  if (age && (!n || ['ym', 'yf', 'm', 'f', 'oldm', 'oldf'].includes(kind(n)))) return age >= 55 ? (fem ? 'grandma' : 'grandpa') : age >= 25 ? (n && 'mf'.includes(kind(n)) ? n : fem ? 'woman' : 'man') : age >= 13 ? (fem ? 'girl' : 'boy') : fem ? 'kidf' : 'kid';
  return n || (/កសិករ|farmer/i.test(desc) ? 'farmer' : null);
}

// beats: [{ name, phrase, text }] in story order. about: name -> description. known: extra names that must count as people.
export function findPeople(beats, about = {}, known = []) {
  const prose = beats.filter(b => !b.name || b.phrase).map(b => b.phrase ? b.name + ' ។ ' : b.text), story = prose.join(' ¶ '), all = beats.map(b => b.name + ' ' + b.text).join(' ¶ ');
  const people = new Map(), NOUNS = [...HUMANS, ...talkingBeasts(beats, about, story)]; // name -> person
  const add = (name, o = {}) => { name = name.trim(); let p = people.get(name); if (!p) people.set(name, p = { name, look: null, girl: null, alias: [], said: 0, n: 0 }); if (o.look && !p.look) p.look = o.look; if (o.girl !== undefined && p.girl === null) p.girl = o.girl; if (o.sure) p.sure = true; return p; };
  const titled = name => {
    const hit = extractKhmerTitle(name);
    if (!hit || !(hit.title in TITLE)) return null;
    return { look: TITLE[hit.title], bare: hit.bare };
  };
  const gender = name => {
    const t = titled(name);
    const n = DICT.get(name) || (t && DICT.get(t.bare));
    if (n) return n === 'f';
    const info = analyzeKhmerName(name);
    if (info.gender) return info.gender === 'f';
    return /ស្រី|^នាង/.test(name) ? true : undefined;
  };
  const own = name => {
    const t = name.trim();
    const info = analyzeKhmerName(t);
    // "តារា" / "តារ៉ា" / "សុជាតា" / "ធីតា" / "នីតា" are personal names, NOT grandpa!
    if (info.isCelebrity) return 'singer';
    if (info.isBossOrOfficial) return 'office';
    if (NON_ELDER_TA_NAMES.has(t) || NON_CHILD_CHAO_WORDS.has(t)) return null;
    // Ambiguous bare kinship words (e.g. "ចៅ", "កូន", "សិស្ស", "ក្មេង") defer gender/age to description & dialogue!
    if (/^(?:ចៅ|កូន|សិស្ស|ក្មេង|កុមារ|grandchild|child|student)$/i.test(t)) return null;
    if (/^(?:ចៅស្រី|កូនស្រី|ក្មេងស្រី|កុមារី|សិស្សស្រី|granddaughter)$/i.test(t)) return 'kidf';
    if (/^(?:ចៅប្រុស|កូនប្រុស|ក្មេងប្រុស|កុមារា|សិស្សប្រុស|grandson)$/i.test(t)) return 'kid';
    return scan(name, NOUNS.filter(([, l]) => l.length === 1)).find(h => h.a === 0 && !(h.w === 'តា' && !isRealKhmerTitle('តា', t)) && !(h.w === 'ចៅ' && !isRealKhmerTitle('ចៅ', t)))?.v[0];
  };

  for (const [n, d] of Object.entries(about)) {
    const descGender = /(?:^|[|,;\s(])(?:ស្រី|female|girl|woman|f)(?:$|[|,;\s)])/i.test(d) ? true : /(?:^|[|,;\s(])(?:ប្រុស|male|boy|man|m)(?:$|[|,;\s)])/i.test(d) ? false : undefined;
    const g = descGender ?? gender(n);
    const descLook = lookOf(d, g);
    const nameLook = own(n) || titled(n)?.look;
    const exactLookTok = String(d || '').split(/[|,;]/).map(x => x.trim()).find(tok => LOOKS.includes(tok));
    // Prefer explicit cast-block look, then description age/gender, then name/title look.
    const picked = exactLookTok || (nameLook && (!descLook || ['grandma', 'grandpa'].includes(nameLook)) ? nameLook : (descLook || nameLook));
    const p = add(n, { look: picked, girl: g ?? (picked ? isGirl(picked) : undefined), sure: true });
    if (descGender !== undefined || exactLookTok) p.explicitCast = true;
  }
  for (const k of known) add(k.name, { look: k.look, girl: gender(k.name), sure: true });
  for (const b of beats) if (b.name && !b.phrase) add(b.name, { look: titled(b.name)?.look || own(b.name), girl: gender(b.name), sure: true }).said++;

  // "ឈ្មោះ X", with what was said before it: "a boy named X"
  const nameAt = rest => {
    const lead = /^[\s:៖«"“]*/.exec(rest)[0].length; rest = rest.slice(lead); const t = Object.keys(TITLE).filter(t => rest.startsWith(t)).sort((a, b) => b.length - a.length)[0] || '', body = rest.slice(t.length);
    const d = [...DICT.keys()].filter(n => body.startsWith(n)).sort((a, b) => b.length - a.length)[0]; if (d && !(KH.test(d) && /[្ា-៑]/.test(body[d.length] || ''))) return [t + d, lead + t.length + d.length];
    let o = ''; const parts = []; for (const { segment } of seg.segment(body)) { if (!/[\p{L}\p{M}]/u.test(segment) || STOP.has(segment) || parts.length === 3 || (o + segment).length > 16) break; o += segment; parts.push(o); }
    if (!parts.length) return null; const again = [...parts].reverse().find(x => all.split(x).length > 2); const x = t + (again || parts[0]); return [x, lead + x.length];
  };
  for (const m of story.matchAll(/ឈ្មោះ(?:ថា)?|\b(?:named|called)\b/gi)) {
    const before = story.slice(Math.max(0, m.index - 40), m.index).split(/[។!?¶]/).at(-1); if (NOT_PERSON.test(before)) continue; let at = m.index + m[0].length; const nouns = scan(before, NOUNS).filter(h => h.v.length === 1 || /ប្រុសស្រី|ៗ/.test(h.w));
    for (let k = 0; k < 4; k++) { const r = nameAt(story.slice(at, at + 40)); if (!r || NOUNS.some(([w]) => w === r[0])) break; const [n, len] = r, t = titled(n), noun = nouns.at(-1)?.v, look = t?.look || (noun?.length === 1 ? noun[0] : null); add(n, { look, girl: gender(n) ?? (look ? isGirl(look) : undefined), sure: true }); at += len; const more = /^\s*(?:និង|,|and)\s*(?:ឈ្មោះ)?/.exec(story.slice(at)); if (!more) break; at += more[0].length; }
  }
  // "នារីជាយុវតី", "granddaughter Mealea": a name next to a word for people
  for (const m of story.matchAll(new RegExp(`(?<=^|[។!?¶\\s])(${[...DICT.keys()].sort((a, b) => b.length - a.length).map(esc).join('|')})\\s*(?:គឺ)?ជា\\s*([^។!?¶]{2,24})`, 'g'))) { const h = scan(m[2], NOUNS.filter(([, l]) => l.length === 1))[0]; if (h && h.a < 6) add(m[1], { look: h.v[0], girl: isGirl(h.v[0]), sure: true }); }
  for (const m of story.matchAll(/\b([a-z]+(?: [a-z]+)?),? ([A-Z][a-z]{2,14})(?![A-Za-z])/g)) { const h = scan(m[1], NOUNS.filter(([, l]) => l.length === 1)).at(-1); if (h && h.b === m[1].length && !LATIN_STOP.has(m[2])) add(m[2], { look: h.v[0], girl: isGirl(h.v[0]), sure: true }); }
  // names known from the dictionary, alone or after a title
  for (const h of scan(story, [...DICT].filter(([n]) => !VAGUE.has(n)))) add(h.w, { girl: h.v === 'f' });
  const T = Object.keys(TITLE).sort((a, b) => b.length - a.length).join('|'), loose = new Map();
  for (const m of story.matchAll(new RegExp(`(${T})\\s?(?=[ក-អ])`, 'g'))) {
    const E = edges(story.slice(Math.max(0, m.index - 30), m.index + 30)); if (!E.has(Math.min(30, m.index))) continue;
    const rest = story.slice(m.index + m[0].length, m.index + m[0].length + 24), d = [...DICT.keys()].filter(n => rest.startsWith(n)).sort((a, b) => b.length - a.length)[0];
    if (d && !/[្ា-៑]/.test(rest[d.length] || '') && isRealKhmerTitle(m[1], m[1] + d)) { add(m[1] + d, { look: TITLE[m[1]], girl: TITLE[m[1]] ? isGirl(TITLE[m[1]]) : DICT.get(d) === 'f' }); continue; }
    const w = [...seg.segment(rest)][0]?.segment || '';
    if (w.length > 1 && w.length < 10 && !STOP.has(w) && !scan(w, NOUNS).length && isRealKhmerTitle(m[1], m[0] + w) && HUMAN.test(story.slice(m.index + m[0].length + w.length))) loose.set(m[1] + w, (loose.get(m[1] + w) || 0) + 1);
  }
  for (const [n, k] of loose) if (k > 0 && all.split(n).length > 2) add(n, { look: titled(n)?.look, girl: gender(n) });
  // an unknown word that opens a sentence and speaks, smiles or walks, and comes back later
  for (const s of story.split(/[។!?¶«»"“”\n]/)) { const parts = [...seg.segment(s.trim())].map(x => x.segment); let o = ''; for (let i = 0; i < Math.min(3, parts.length - 1); i++) { if (STOP.has(parts[i]) || /\s/.test(parts[i])) break; o += parts[i]; if (o.length < 3 || o.length > 14) continue; if (HUMAN.test(parts.slice(i + 1).join('')) && KH.test(o) && !scan(o, NOUNS).length && !findThings(o).length && all.split(o).length > 2 && ![...people.keys()].some(n => n.includes(o) || o.includes(n))) { add(o, { girl: gender(o) }); break; } } }
  const latin = new Map(); for (const m of story.matchAll(/(?<![A-Za-z])([A-Z][a-z]{2,14})(?![A-Za-z])/g)) if (!LATIN_STOP.has(m[1]) && !findThings(m[1]).length) latin.set(m[1], (latin.get(m[1]) || 0) + (HUMAN.test(story.slice(m.index + m[0].length)) ? 2 : 1)); for (const [n, k] of latin) if (k > 2) add(n, { girl: gender(n) });

  // "សុខ" and "តាសុខ" are one person
  for (const a of [...people.values()].sort((x, y) => x.name.length - y.name.length)) {
    const b = [...people.values()].find(x => x !== a && x.name.length > a.name.length && a.name.length > 1 && x.name.endsWith(a.name) && (titled(x.name)?.bare === a.name)); if (!b) continue;
    b.alias.push(a.name, ...a.alias); b.said += a.said; b.look ||= a.look; b.girl ??= a.girl; b.sure ||= a.sure; people.delete(a.name);
  }
  const same = (a, b) => { const x = titled(a.name), y = titled(b.name), pure = NOUNS.some(([w]) => w === a.name); return x && y && x.bare === y.bare && kind(x.look) === kind(y.look) || (pure && y && a.look && b.look && kind(a.look) === kind(b.look) && [...people.values()].filter(p => p.look && kind(p.look) === kind(a.look)).length === 2 && !(a.said && b.said)); };
  for (const a of [...people.values()]) { const b = [...people.values()].find(x => x !== a && same(a, x) && !(a.name in about && x.name in about)); if (!b || !people.has(a.name)) continue; const [keep, drop] = a.said > b.said || a.name in about ? [a, b] : [b, a]; keep.alias.push(drop.name, ...drop.alias); keep.said += drop.said; keep.look ||= drop.look; people.delete(drop.name); }
  // "X ជា(ក្មេងប្រុស)" tells the look; "នាង" soon after the name tells the gender
  for (const p of people.values()) if (!p.look) for (const m of story.matchAll(new RegExp(esc(p.name), 'g'))) { const after = story.slice(m.index + p.name.length, m.index + p.name.length + 60).split(/[។!?¶]/), x = /^\s*(?:គឺ)?(?:ជា|is an?|was an?)\s*([\s\S]{2,30})/.exec(after[0]); if (x) { const h = scan(x[1], NOUNS.filter(([, l]) => l.length === 1))[0]; if (h && h.a < 8) { p.look = h.v[0]; break; } } if (p.girl === null && /^\s*(?:នាង|She)(?![ក-៿])/.test(after[1] || '')) p.girl = true; }
  for (const p of people.values()) {
    if (p.girl === null && p.look) p.girl = isGirl(p.look);
    else if (p.girl === null && !p.look) p.genderUncertain = true;
  }

  // plain words for people: the same person as a named one when that is clear, otherwise somebody new
  const lines = [...prose, ...beats.filter(b => b.hint && !b.phrase).map(b => b.hint)], named = [...people.values()], group = new Map();
  const nouns = new Map(); lines.forEach((l, i) => { for (const h of scan(l, [...named.flatMap(p => [p.name, ...p.alias].map(n => [n, 0])), ...NOUNS])) if (h.v) { const job = JOB.test(h.w) ? JOB_ONE[h.w] || h.w : '', k = job + h.v.join(); if (!nouns.has(k)) nouns.set(k, { looks: h.v, job, words: new Map(), at: new Set() }); const o = nouns.get(k); o.words.set(h.w, (o.words.get(h.w) || 0) + 1); o.at.add(i); } });
  const young = () => named.filter(p => p.look ? /^y/.test(kind(p.look)) : true);
  const fits = (p, look) => p.look ? kind(p.look) === kind(look) : /^(?:y?[mf])$/.test(kind(look)) && isGirl(look) === p.girl;
  for (const { looks, words, at, job } of [...nouns.values()].sort((a, b) => a.looks.length - b.looks.length)) {
    const list = [...words.keys()]; if (looks.length > 1 && looks[0] === 'kid' && young().length > 1) { for (const p of young()) p.alias.push(...list); continue; }
    looks.forEach((look, i) => {
      const same = !job && people.get([...people.keys()].find(n => people.get(n).noun === look && !people.get(n).job)); if (same) { same.alias.push(...list); same.n += at.size; return; }
      const cand = looks.length > 1 && ['man2', 'woman2', 'kid', 'kidf'].includes(look) ? [] : named.filter(p => fits(p, look) && (!job || list.some(w => new RegExp(`${esc(p.name)}[^។!?]{0,24}(?:ជា|គឺ|\\b(?:is|was)\\b)[^។!?]{0,10}${esc(w)}|${esc(w)}(?:ម្នាក់)?\\s*(?:ឈ្មោះ|named|called)?\\s*${esc(p.name)}`, 'i').test(story)))), apart = p => p.look !== look && [...at].some(i => scan(lines[i], [p.name, ...p.alias].map(n => [n, 1])).length && /ម្នាក់|មួយរូប|another|\ba\b/.test(lines[i]) && !new RegExp(`ឈ្មោះ\\s*${esc(p.name)}`).test(lines[i]));
      const one = cand.filter(p => !apart(p)); if (one.length === 1) { one[0].alias.push(...list); if (!one[0].look) one[0].look = look; return; } if (one.length > 1) return;
      const base = looks.length === 1 ? [...words].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0] : LABEL[look] || list[0] + (i ? ' (២)' : ''), p = add(base); p.look = look; p.girl = isGirl(look); p.noun = look; if (job) p.job = true; p.n += at.size; p.alias.push(...list.filter(w => w !== base)); group.set(look, p);
    });
  }
  for (const p of people.values()) { const words = [p.name, ...p.alias].map(n => [n, 1]); p.n = beats.filter(b => scan(!b.name || b.phrase ? b.name + ' ' + b.text : b.hint || '', words).length).length; if (!p.n && !p.said && p.sure) p.n = scan(all, words).length ? .5 : 0; }
  return [...people.values()].filter(p => p.said || p.n).sort((a, b) => b.said * 2 + b.n - a.said * 2 - a.n);
}

// Who is named in a line, in order. list: [{ name, alias }]. Several people can share a word ("the children").
export function mentions(text, list) {
  const words = new Map(); list.forEach((p, i) => { for (const w of [p.name, ...(p.alias || [])]) words.set(w, [...(words.get(w) || []), i]); });
  const out = []; for (const h of scan(text, [...words])) for (const i of h.v) if (!out.some(o => o.i === i)) out.push({ i, a: h.a, b: h.b }); return out;
}
export const GROUP = /ពួកគេ|ពួកយើង|ទាំងពីរ|ទាំងបី|ទាំងបួន|ទាំងអស់គ្នា|គ្រប់គ្នា|អ្នកទាំង|\bthey\b|\beveryone\b|\bboth\b/i;
export const SHE = /(?:^|[\s។])នាង(?![ក-៿]*ឈ្មោះ)|\bshe\b|\bher\b/i, HE = /គាត់|\bhe\b|\bhis\b/i;
export function syncCustomLook(key, words, girl = false) {
  if (!key || !key.startsWith('ai_')) return;
  for (let i = HUMANS.length - 1; i >= 0; i--) if (HUMANS[i][1]?.length === 1 && HUMANS[i][1][0] === key) HUMANS.splice(i, 1);
  CUSTOM_GIRL.delete(key);
  if (!words) return;
  if (girl) CUSTOM_GIRL.add(key);
  for (const w of words) { const s = String(w || '').trim(); if (s.length >= 2) HUMANS.push([s, [key]]); }
}
