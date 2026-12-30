// 1,000-Entry Procedural 48kHz Music & Ambience Sound Library
//   500 Music BGM tracks (horror, happy, battle, sad, mystery — 100 each)
//   500 Ambience soundscapes (nature, scary_amb, battle_amb, village_city, fantasy_sci — 100 each)
// Zero external dependencies, zero disk bloat, bounded LRU audio cache, 100% acyclic ESM.
// Automatically matched to scene mood, place, time, weather & Khmer/English dialogue cues.

export const LIB_RATE = 48000;
import { overlayHorrorStereo } from './horror-sfx-cinema.js';
const LS_PREFS = 'kas-sound-lib-v1';
const { sin, cos, exp, abs, min, max, floor, pow, PI, sqrt } = Math;
const TAU = PI * 2;

const SCALES = {
  khmer:          [0, 2, 4, 7, 9],
  major:          [0, 2, 4, 5, 7, 9, 11],
  minor:          [0, 2, 3, 5, 7, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  phrygian:       [0, 1, 3, 5, 7, 8, 10],
  dorian:         [0, 2, 3, 5, 7, 9, 10],
  lydian:         [0, 2, 4, 6, 7, 9, 11],
  hirajoshi:      [0, 2, 3, 7, 8],
  whole_tone:     [0, 2, 4, 6, 8, 10],
  pent_minor:     [0, 3, 5, 7, 10],
};

function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

const midiHz = m => 440 * pow(2, (m - 69) / 12);

export const SOUND_CATEGORIES = [
  { key: 'horror',       kind: 'music',    icon: '👻', km: 'ភ្លេងរន្ធត់ & ខ្មោច',     en: 'Horror BGM' },
  { key: 'happy',        kind: 'music',    icon: '😊', km: 'ភ្លេងសប្បាយ & កំប្លែង',    en: 'Happy & Comedy BGM' },
  { key: 'battle',       kind: 'music',    icon: '⚔️', km: 'ភ្លេងវរយុទ្ធ & សកម្មភាព', en: 'Battle & Epic BGM' },
  { key: 'sad',          kind: 'music',    icon: '😢', km: 'ភ្លេងសោកសៅ & មនោសញ្ចេតនា', en: 'Sad & Emotional BGM' },
  { key: 'mystery',      kind: 'music',    icon: '🔮', km: 'ភ្លេងអាថ៌កំបាំង & រឿងព្រេង', en: 'Mystery & Legend BGM' },
  { key: 'nature',       kind: 'ambience', icon: '🌿', km: 'បរិយាកាសធម្មជាតិ & ភ្លៀង', en: 'Nature & Weather' },
  { key: 'scary_amb',    kind: 'ambience', icon: '🕯️', km: 'បរិយាកាសរន្ធត់ & យប់ជ្រៅ', en: 'Scary Ambience' },
  { key: 'battle_amb',   kind: 'ambience', icon: '🛡️', km: 'បរិយាកាសសមរភូមិ & ភ្លើង',  en: 'Battle Ambience' },
  { key: 'village_city', kind: 'ambience', icon: '🏘️', km: 'បរិយាកាសភូមិ & ទីក្រុង',   en: 'Village & City' },
  { key: 'fantasy_sci',  kind: 'ambience', icon: '✨', km: 'បរិយាកាសវេទមន្ត & អវកាស',  en: 'Fantasy & Sci-Fi' },
];

export const CATEGORY_MAP = Object.fromEntries(SOUND_CATEGORIES.map(c => [c.key, c]));

const CAT_SPECS = {
  horror: {
    kind: 'music',
    roots: [45, 47, 48, 50, 52, 53, 55, 57, 58, 60],
    scales: ['phrygian', 'harmonic_minor', 'whole_tone', 'hirajoshi', 'pent_minor'],
    leads: ['tro', 'organ', 'bell', 'flute', 'sub'],
    bpms: [56, 62, 68, 74, 82, 90, 98, 108, 118, 128],
    moods: ['tense'],
    places: ['haunted', 'cemetery', 'banyan', 'bananatree', 'crypt', 'asylum', 'well_yard', 'attic', 'cave', 'egypt_pyramid'],
    times: ['night', 'dusk'],
    weathers: ['storm', 'fog', 'wind'],
    keywords: ['ខ្មោច', 'អាប', 'រន្ធត់', 'ភ័យ', 'ស្រមោល', 'ឈាម', 'យប់', 'ព្រៃខ្មោច', 'មាំមី', 'ផ្នូរ', 'សើច', 'ឆ្កែព្រុស', 'ឆ្កែលូ', 'ghost', 'horror', 'scary', 'haunted', 'demon', 'mummy', 'zombie', 'vampire', 'witch', 'scream', 'laugh', 'bark', 'howl'],
    themesKm: ['ខ្មោចសើចបែបឡងៗ', 'ឆ្កែព្រុសយប់ជ្រៅ', 'ឆ្កែលូរន្ធត់', 'ខ្មោចស្រីយំ', 'ទ្រសោកយប់ស្ងាត់', 'ផ្នូរបុរាណមាំមី', 'ដើមពោធិ៍រន្ធត់', 'ប្រាសាទខ្មោច', 'ទ្វារឈើខ្មោចលាន់', 'ខ្ទរភ្ញាក់ផ្អើល'],
    themesEn: ['Echoing Ghost Laugh', 'Midnight Dog Bark', 'Eerie Wolf Howl', 'Ghost Woman Wail', 'Haunted Tro', 'Ancient Mummy Tomb', 'Banyan Dread', 'Cursed Temple', 'Creaking Haunted Door', 'Horror Stinger'],
    modsKm: ['ជ្រៅ', 'ត្រជាក់', 'យឺត', 'ញ័រ', 'អាថ៌កំបាំង', 'ញាប់', 'ខ្សឹប', 'រញ្ជួយ', 'ងងឹត', 'ដេញតាម'],
    modsEn: ['Deep', 'Chilling', 'Slow', 'Trembling', 'Eerie', 'Urgent', 'Whispering', 'Low', 'Dark', 'Chase'],
  },
  happy: {
    kind: 'music',
    roots: [60, 62, 64, 65, 67, 69, 71, 72, 63, 66],
    scales: ['khmer', 'major', 'lydian'],
    leads: ['roneat', 'marimba', 'pluck', 'flute', 'bell'],
    bpms: [96, 102, 108, 114, 120, 126, 132, 138, 142, 148],
    moods: ['happy', 'funny'],
    places: ['village', 'market', 'school', 'beach', 'sihanoukville', 'khmer_wedding', 'farm', 'yard', 'cafe', 'shop', 'koh_pich'],
    times: ['morning', 'day', 'dawn'],
    weathers: ['clear'],
    keywords: ['សប្បាយ', 'សើច', 'កំប្លែង', 'រាំ', 'ចូលឆ្នាំ', 'ជោគជ័យ', 'អបអរ', 'រីករាយ', 'បុណ្យ', 'happy', 'funny', 'laugh', 'party', 'wedding', 'smile', 'joy', 'dance', 'festival', 'comedy'],
    themesKm: ['រនាតរីករាយ', 'ចូលឆ្នាំខ្មែរ', 'រាំវង់ភូមិ', 'ព្រឹកស្រស់ស្រាយ', 'កំប្លែងច្បារ', 'ផ្សារអ៊ូអរ', 'រោងការជ័យ', 'សំណើចកុមារ', 'បេះដូងសប្បាយ', 'ឆ្មាឆ្កែកំប្លែង'],
    themesEn: ['Joyful Roneat', 'Khmer New Year', 'Village Dance', 'Bright Morning', 'Playful Comedy', 'Sunny Market', 'Wedding Cheer', 'Kids Laughter', 'Happy Heart', 'Silly Chase'],
    modsKm: ['ភ្លឺ', 'រហ័ស', 'ស្រទន់', 'លោត', 'ផ្អែម', 'ខ្ទរ', 'ញញឹម', 'រស់រវើក', 'កក់ក្តៅ', 'ជោគជ័យ'],
    modsEn: ['Bright', 'Peppy', 'Light', 'Bouncy', 'Sweet', 'Crisp', 'Smiling', 'Lively', 'Warm', 'Victory'],
  },
  battle: {
    kind: 'music',
    roots: [45, 48, 50, 52, 53, 55, 57, 43, 46, 51],
    scales: ['minor', 'harmonic_minor', 'phrygian', 'dorian'],
    leads: ['brass', 'war_drum', 'tro', 'roneat', 'sub'],
    bpms: [100, 108, 114, 120, 126, 132, 138, 144, 150, 156],
    moods: ['epic'],
    places: ['battlefield', 'volcano', 'kaiju_city', 'palace', 'citadel', 'arena', 'mountain', 'fortress'],
    times: ['dusk', 'day', 'night', 'dawn'],
    weathers: ['storm', 'wind', 'clear'],
    keywords: ['ប្រយុទ្ធ', 'កងទ័ព', 'ដាវ', 'សេះ', 'ដំរី', 'នាគ', 'វីរបុរស', 'ឈ្នះ', 'សង្គ្រាម', 'ព្រួញ', 'battle', 'war', 'army', 'fight', 'dragon', 'hero', 'kaiju', 'godzilla', 'epic', 'sword', 'attack', 'titan'],
    themesKm: ['ស្គរចម្បាំងអង្គរ', 'កងទ័ពដំរីសឹក', 'ដាវប៉ះគ្នា', 'សេះរត់វាយឆ្មក់', 'នាគភ្លើងហោះ', 'យក្ស Kaiju', 'វីរបុរសការពារ', 'ការពារបន្ទាយ', 'ព្រួញភ្លើងមេឃ', 'ជ័យជម្នះមហា'],
    themesEn: ['Angkor War Drum', 'War Elephant Charge', 'Blade Clash', 'Cavalry Strike', 'Fire Dragon Flight', 'Kaiju Stomp', 'Hero Anthem', 'Siege Defense', 'Fire Arrow Rain', 'Grand Victory'],
    modsKm: ['ខ្លាំង', 'មហិមា', 'លឿន', 'រញ្ជួយ', 'ក្លាហាន', 'តានតឹង', 'កាច', 'ម៉ឺងម៉ាត់', 'ដេញប្រហារ', 'ចុងក្រោយ'],
    modsEn: ['Heavy', 'Mighty', 'Fast', 'Thundering', 'Brave', 'Intense', 'Fierce', 'Bold', 'Pursuit', 'Finale'],
  },
  sad: {
    kind: 'music',
    roots: [50, 52, 53, 55, 57, 58, 60, 62, 48, 54],
    scales: ['minor', 'pent_minor', 'dorian', 'hirajoshi'],
    leads: ['flute', 'tro', 'pin', 'pad', 'bell'],
    bpms: [54, 58, 62, 66, 70, 74, 78, 82, 86, 90],
    moods: ['sad', 'calm'],
    places: ['rain_street', 'river', 'lake', 'bedroom', 'hospital', 'grave', 'pier', 'home', 'balcony'],
    times: ['dusk', 'evening', 'night'],
    weathers: ['rain'],
    keywords: ['យំ', 'សោកសៅ', 'បែកគ្នា', 'ឈឺចាប់', 'នឹក', 'ទឹកភ្នែក', 'អស់សង្ឃឹម', 'លា', 'អាណិត', 'sad', 'cry', 'tear', 'miss', 'farewell', 'heartbreak', 'alone', 'sorry', 'grief', 'memory'],
    themesKm: ['ខ្លុយទឹកភ្នែក', 'លាគ្នាមាត់ទន្លេ', 'ភ្លៀងរំលឹកអតីត', 'នឹកម្តាយស្រុកស្រែ', 'បេះដូងឈឺ', 'យប់ឯកា', 'ពិណចិត្តស្ងប់', 'សន្យាដែលបាត់', 'ថ្ងៃលិចអាឡោះ', 'អធ្យាស្រ័យ'],
    themesEn: ['Weeping Flute', 'River Farewell', 'Rainy Memory', 'Missing Home', 'Aching Heart', 'Lonely Night', 'Soft Pin', 'Lost Promise', 'Sunset Sigh', 'Gentle Forgiveness'],
    modsKm: ['យឺត', 'ស្រទន់', 'ស្ងាត់', 'ខ្សោះ', 'កក់ក្តៅ', 'រំជួល', 'ឆ្ងាយ', 'ស្រាល', 'ទន់ភ្លន់', 'វែង'],
    modsEn: ['Slow', 'Tender', 'Quiet', 'Hollow', 'Warm', 'Moving', 'Distant', 'Soft', 'Gentle', 'Deep'],
  },
  mystery: {
    kind: 'music',
    roots: [52, 54, 55, 57, 59, 60, 62, 64, 49, 51],
    scales: ['dorian', 'hirajoshi', 'khmer', 'lydian', 'phrygian'],
    leads: ['pin', 'bell', 'flute', 'marimba', 'pad'],
    bpms: [68, 74, 80, 86, 92, 98, 104, 110, 116, 122],
    moods: ['calm', 'tense'],
    places: ['temple', 'pagoda', 'palace_hall', 'library', 'museum', 'lab', 'planet', 'forest', 'bousra', 'egypt_pyramid', 'jungle', 'cave'],
    times: ['dawn', 'dusk', 'night', 'day'],
    weathers: ['fog', 'clear', 'wind'],
    keywords: ['អាថ៌កំបាំង', 'រឿងព្រេង', 'ប្រាសាទ', 'វេទមន្ត', 'កំណប់', 'ទេវតា', 'សាកល', 'ស្វែងរក', 'សុបិន', 'mystery', 'legend', 'temple', 'magic', 'treasure', 'angel', 'secret', 'clue', 'ancient', 'space'],
    themesKm: ['អាថ៌កំបាំងអង្គរ', 'ពិណរឿងព្រេង', 'ទ្វារវេទមន្ត', 'ជួងវត្តដូនតា', 'ផែនទីកំណប់', 'វិមានទេវតា', 'ព្រៃអ័ព្ទបុរាណ', 'ពន្លឺផ្កាយឆ្ងាយ', 'ប្រាសាទពីរ៉ាមីត', 'ចិត្តសមាធិ'],
    themesEn: ['Angkor Secret', 'Legend Harp', 'Magic Portal', 'Pagoda Chime', 'Treasure Map', 'Celestial Hall', 'Misty Forest', 'Starlight Clue', 'Pyramid Code', 'Quiet Wisdom'],
    modsKm: ['ភ្លឺថ្លា', 'ជ្រៅ', 'អណ្តែត', 'ឆ្លងសម័យ', 'ស្ងប់', 'រវើរវាយ', 'លាក់កំបាំង', 'ដំណើរ', 'ផ្អែម', 'ពិសិដ្ឋ'],
    modsEn: ['Crystal', 'Deep', 'Floating', 'Timeless', 'Still', 'Dreamy', 'Hidden', 'Quest', 'Soft', 'Sacred'],
  },
  nature: {
    kind: 'ambience',
    roots: [48, 52, 55, 57, 60, 62, 64, 67, 69, 72],
    scales: ['khmer', 'major'],
    leads: ['nature'],
    bpms: [60, 68, 76, 84, 92, 100, 108, 116, 124, 132],
    moods: ['calm', 'happy', 'sad'],
    places: ['river', 'lake', 'mountain', 'forest', 'jungle', 'bousra', 'beach', 'sihanoukville', 'farm', 'ricefield', 'yard', 'village'],
    times: ['morning', 'day', 'dawn', 'dusk', 'night'],
    weathers: ['rain', 'storm', 'wind', 'clear', 'fog'],
    keywords: ['ភ្លៀង', 'ខ្យល់', 'ទន្លេ', 'ទឹកជ្រោះ', 'បក្សី', 'សមុទ្រ', 'ភ្នំ', 'ព្រៃ', 'ផ្គរ', 'រាត្រី', 'rain', 'wind', 'river', 'waterfall', 'bird', 'ocean', 'mountain', 'forest', 'thunder', 'cricket', 'frog'],
    themesKm: ['ភ្លៀងមូសុង', 'ខ្យល់ឫស្សី', 'ទឹកហូរទន្លេ', 'ជ្រោះប៊ូស្រា', 'រលកសមុទ្រ', 'ចាបព្រឹកព្រលឹម', 'កង្កែបយប់ភ្លៀង', 'ចង្រិតរាត្រី', 'ផ្គរលាន់ភ្នំ', 'អ័ព្ទព្រៃជ្រៅ'],
    themesEn: ['Monsoon Rain', 'Bamboo Breeze', 'River Current', 'Bousra Falls', 'Ocean Waves', 'Dawn Birds', 'Night Frogs', 'Evening Crickets', 'Valley Thunder', 'Forest Mist'],
    modsKm: ['ស្រាល', 'បង្អុរ', 'ជិត', 'ឆ្ងាយ', 'ត្រជាក់', 'ស្ងប់', 'រលូន', 'ធ្ងន់', 'ផ្ទាត់', 'ទន់'],
    modsEn: ['Light', 'Steady', 'Close', 'Distant', 'Cool', 'Calm', 'Flowing', 'Heavy', 'Crisp', 'Soft'],
  },
  scary_amb: {
    kind: 'ambience',
    roots: [36, 38, 40, 41, 43, 45, 46, 48, 50, 52],
    scales: ['phrygian', 'whole_tone'],
    leads: ['scary'],
    bpms: [50, 56, 62, 68, 74, 80, 86, 92, 98, 104],
    moods: ['tense'],
    places: ['haunted', 'cemetery', 'banyan', 'bananatree', 'crypt', 'asylum', 'well_yard', 'attic', 'cave', 'egypt_pyramid'],
    times: ['night', 'dusk'],
    weathers: ['storm', 'fog', 'wind'],
    keywords: ['ខ្មោច', 'រន្ធត់', 'ស្ងាត់', 'ដំណក់ទឹក', 'ខ្យល់យប់', 'អណ្តូង', 'រូង', 'ទីស្មសាន', 'ឆ្កែព្រុស', 'ឆ្កែលូ', 'សើច', 'ទីទុយ', 'ច្រវាក់', 'ក្អែក', 'creak', 'drip', 'howl', 'bark', 'laugh', 'owl', 'crow', 'chain', 'whisper', 'heartbeat', 'ghost', 'crypt', 'haunted', 'cemetery', 'cave'],
    themesKm: ['ឆ្កែព្រុសរាត្រី', 'ឆ្កែលូរន្ធត់', 'ខ្មោចសើចឡងៗ', 'ខ្មោចស្រីយំយប់', 'ទ្វារឈើខ្មោចលាន់', 'សត្វទីទុយយំ', 'ជើងដើរលើក្តារចាស់', 'ច្រវាក់ដែកអូស', 'ខ្សឹបជុំវិញត្រចៀក', 'ក្អែកយំទីស្មសាន'],
    themesEn: ['Midnight Dog Barking', 'Eerie Dog Howl', 'Echoing Ghost Laugh', 'Haunted Woman Wail', 'Creaking Wooden Door', 'Hollow Owl Hoot', 'Creaking Footsteps', 'Dragging Iron Chains', 'Swirling Whispers', 'Cemetery Crow Caw'],
    modsKm: ['ត្រជាក់', 'ជ្រៅ', 'យឺត', 'ញ័រ', 'ស្ងាត់', 'ខ្ទរ', 'ឆ្ងាយ', 'ញាប់', 'រវើរវាយ', 'ខ្មៅ'],
    modsEn: ['Cold', 'Deep', 'Slow', 'Shiver', 'Still', 'Echo', 'Far', 'Fast', 'Foggy', 'Black'],
  },
  battle_amb: {
    kind: 'ambience',
    roots: [38, 40, 41, 43, 45, 47, 48, 50, 52, 55],
    scales: ['minor', 'phrygian'],
    leads: ['battle'],
    bpms: [84, 92, 100, 108, 116, 124, 132, 140, 148, 156],
    moods: ['epic', 'tense'],
    places: ['battlefield', 'volcano', 'kaiju_city', 'fortress', 'citadel', 'arena'],
    times: ['dusk', 'night', 'day', 'dawn'],
    weathers: ['storm', 'wind', 'clear'],
    keywords: ['សមរភូមិ', 'ស្គរ', 'ភ្លើង', 'ព្រួញ', 'កងទ័ព', 'ភ្នំភ្លើង', 'រញ្ជួយ', 'battlefield', 'war', 'fire', 'campfire', 'march', 'volcano', 'rumble', 'kaiju', 'siege', 'armor'],
    themesKm: ['ស្គរទ័ពពីចម្ងាយ', 'ភ្លើងឆេះជំរុំ', 'ដីរញ្ជួយ Kaiju', 'ភ្នំភ្លើងពុះកញ្ជ្រោល', 'ជើងទ័ពដើរព្រមគ្នា', 'ខ្យល់បោកបន្ទាយ', 'ជើងសេះលាន់ឆ្ងាយ', 'ដាវដែករំលាយ', 'ភ្លៀងលើសមរភូមិ', 'ផ្សែងភ្លើងរលក'],
    themesEn: ['Distant War Drums', 'Siege Campfire', 'Kaiju Ground Tremor', 'Volcano Magma', 'Marching Boots', 'Fortress Gale', 'Distant Cavalry', 'Steel Forge Clatter', 'Battlefield Rain', 'Ash Storm Wind'],
    modsKm: ['ខ្លាំង', 'ធ្ងន់', 'ឆ្ងាយ', 'ជិត', 'ក្តៅ', 'រហ័ស', 'រញ្ជួយ', 'ខ្ទរ', 'គ្រហឹម', 'ជាប់'],
    modsEn: ['Loud', 'Heavy', 'Far', 'Near', 'Blazing', 'Swift', 'Quaking', 'Echoing', 'Roaring', 'Relentless'],
  },
  village_city: {
    kind: 'ambience',
    roots: [55, 57, 59, 60, 62, 64, 65, 67, 69, 71],
    scales: ['khmer', 'major'],
    leads: ['urban'],
    bpms: [76, 82, 88, 94, 100, 106, 112, 118, 124, 130],
    moods: ['happy', 'calm', 'funny'],
    places: ['village', 'market', 'nightmarket', 'city', 'street', 'town', 'school', 'classroom', 'cafe', 'shop', 'koh_pich', 'khmer_wedding', 'temple', 'pagoda'],
    times: ['morning', 'day', 'evening', 'night'],
    weathers: ['clear', 'rain'],
    keywords: ['ភូមិ', 'ផ្សារ', 'ទីក្រុង', 'សាលា', 'វត្ត', 'កាហ្វេ', 'កង់បី', 'រោងការ', 'កោះពេជ្រ', 'market', 'city', 'street', 'village', 'school', 'cafe', 'temple', 'traffic', 'crowd', 'wedding'],
    themesKm: ['ផ្សារអ៊ូអរពេលព្រឹក', 'ផ្លូវក្រុងភ្នំពេញ', 'វត្តអារាមស្ងប់', 'សាលារៀនម៉ោងសម្រាក', 'កោះពេជ្ររាត្រី', 'ហាងកាហ្វេកក់ក្តៅ', 'ភូមិព្រឹកស្រស់', 'រោងការខ្មែររីករាយ', 'ផ្សាររាត្រី', 'ស្ពានកាត់ទន្លេ'],
    themesEn: ['Morning Market', 'City Street Hum', 'Quiet Pagoda Yard', 'School Recess', 'Koh Pich Night', 'Warm Cafe Murmur', 'Village Morning', 'Wedding Courtyard', 'Night Market Buzz', 'Bridge Breeze'],
    modsKm: ['ស្រាល', 'រស់រវើក', 'ស្ងប់', 'កក់ក្តៅ', 'ធំទូលាយ', 'ទន់', 'ជិត', 'ឆ្ងាយ', 'ភ្លៀង', 'រាត្រី'],
    modsEn: ['Light', 'Bustling', 'Calm', 'Cozy', 'Wide', 'Soft', 'Close', 'Distant', 'Rainy', 'Night'],
  },
  fantasy_sci: {
    kind: 'ambience',
    roots: [50, 53, 55, 57, 60, 62, 65, 67, 69, 74],
    scales: ['lydian', 'whole_tone', 'hirajoshi'],
    leads: ['sci'],
    bpms: [60, 70, 80, 90, 100, 110, 120, 130, 140, 150],
    moods: ['epic', 'calm', 'tense'],
    places: ['planet', 'lab', 'sky', 'cloud', 'palace_hall', 'library', 'museum', 'underwater'],
    times: ['day', 'night', 'dawn', 'dusk'],
    weathers: ['clear', 'wind', 'fog'],
    keywords: ['វេទមន្ត', 'អវកាស', 'យាន', 'មន្ទីរពិសោធន៍', 'ពពក', 'មេឃ', 'ក្រោមទឹក', 'ទេវតា', 'space', 'sci-fi', 'portal', 'magic', 'lab', 'cyber', 'sky', 'cloud', 'underwater', 'neon', 'crystal'],
    themesKm: ['ច្រកទ្វារវេទមន្ត', 'ម៉ាស៊ីនយានអវកាស', 'ខ្យល់លើពពក', 'មន្ទីរពិសោធន៍ Sonar', 'ទីក្រុង Neon', 'បាតសមុទ្រពពុះទឹក', 'វាំងគ្រីស្តាល់', 'រលកខ្សាច់វាលខ្សាច់', 'ទឹកកកតំបន់ត្រជាក់', 'ពន្លឺទេវតា'],
    themesEn: ['Magic Portal Hum', 'Starship Engine', 'High Cloud Wind', 'Lab Sonar Room', 'Cyber Neon Hum', 'Underwater Bubbles', 'Crystal Hall', 'Desert Sandwind', 'Tundra Ice Breeze', 'Angel Sky Aura'],
    modsKm: ['ភ្លឺ', 'អណ្តែត', 'ជ្រៅ', 'ខ្ទរ', 'ញាប់', 'ស្ងប់', 'រលោង', 'ទន់', 'ធំ', 'អាថ៌កំបាំង'],
    modsEn: ['Shimmer', 'Floating', 'Deep', 'Resonant', 'Pulsing', 'Serene', 'Sleek', 'Soft', 'Vast', 'Mystic'],
  },
};

function buildCatalog() {
  const out = [];
  let idx = 0;
  for (const cat of SOUND_CATEGORIES) {
    const sp = CAT_SPECS[cat.key];
    for (let i = 0; i < 100; i++) {
      const a = Math.floor(i / 10);
      const b = i % 10;
      const prefix = cat.kind === 'music' ? 'mus' : 'amb';
      const num = String(i + 1).padStart(3, '0');
      const id = `${prefix}_${cat.key}_${num}`;
      const titleKm = `${sp.themesKm[a]} · ${sp.modsKm[b]}`;
      const titleEn = `${sp.modsEn[b]} ${sp.themesEn[a]}`;
      const seed = hashStr(id);
      const r = seededRng(seed);
      out.push({
        id,
        idx: idx++,
        kind: cat.kind,
        category: cat.key,
        catKm: cat.km,
        catIcon: cat.icon,
        titleKm,
        titleEn,
        moods: sp.moods,
        places: sp.places,
        times: sp.times,
        weathers: sp.weathers,
        keywords: sp.keywords,
        params: {
          root: sp.roots[(a + b) % sp.roots.length] + (b % 3 === 2 ? -1 : b % 3 === 1 ? 1 : 0),
          scale: sp.scales[(a * 3 + b) % sp.scales.length],
          lead: sp.leads[(a + Math.floor(b / 2)) % sp.leads.length],
          bpm: sp.bpms[(b + a) % sp.bpms.length],
          density: 0.35 + (b / 10) * 0.5,
          filterHz: 320 + ((a * 7 + b * 13) % 10) * 280,
          lfoHz: 0.12 + r() * 0.55,
          layer: b % 4,
          seed,
          brightness: 0.35 + r() * 0.65,
          echoMix: 0.12 + (a % 5) * 0.06,
        },
      });
    }
  }
  return out;
}

export const SOUND_LIBRARY = buildCatalog(); // Exactly 1,000 items (500 music + 500 ambience)
export const SOUND_LIBRARY_MAP = new Map(SOUND_LIBRARY.map(e => [e.id, e]));
export const MUSIC_LIBRARY = SOUND_LIBRARY.filter(e => e.kind === 'music');
export const AMBIENCE_LIBRARY = SOUND_LIBRARY.filter(e => e.kind === 'ambience');

export function getSoundById(id) {
  return SOUND_LIBRARY_MAP.get(id) || null;
}

export function searchSoundLibrary({ query = '', category = 'all', kind = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  return SOUND_LIBRARY.filter(e => {
    if (kind !== 'all' && e.kind !== kind) return false;
    if (category !== 'all' && e.category !== category) return false;
    if (!q) return true;
    return e.id.toLowerCase().includes(q)
      || e.titleKm.toLowerCase().includes(q)
      || e.titleEn.toLowerCase().includes(q)
      || e.catKm.toLowerCase().includes(q)
      || e.keywords.some(k => k.toLowerCase().includes(q));
  });
}

// ---------- Preferences (Safe localStorage) ----------
function defaultPrefs() {
  return {
    autoMatch: true,
    lockedMusicId: '',
    lockedAmbienceId: '',
    musicGain: 0.28,
    ambienceGain: 0.22,
    sceneOverrides: {}, // `${sceneIndex}` -> { musicId?, ambienceId? }
  };
}

let cachedPrefs = null;
export function getSoundLibraryPrefs() {
  if (cachedPrefs) return cachedPrefs;
  const base = defaultPrefs();
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = JSON.parse(localStorage.getItem(LS_PREFS) || '{}');
      if (raw && typeof raw === 'object') Object.assign(base, raw);
      if (!base.sceneOverrides || typeof base.sceneOverrides !== 'object') base.sceneOverrides = {};
    }
  } catch { /* ignore */ }
  cachedPrefs = base;
  return cachedPrefs;
}

export function setSoundLibraryPrefs(patch = {}) {
  const cur = getSoundLibraryPrefs();
  const next = { ...cur, ...patch };
  if (patch.sceneOverrides) next.sceneOverrides = { ...patch.sceneOverrides };
  cachedPrefs = next;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LS_PREFS, JSON.stringify(next));
  } catch { /* ignore */ }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('kas:sound-lib-changed', { detail: next }));
  }
  return next;
}

export function setSceneSoundOverride(sceneIdx, { musicId, ambienceId } = {}) {
  const prefs = getSoundLibraryPrefs();
  const ov = { ...(prefs.sceneOverrides || {}) };
  const key = String(sceneIdx);
  const nextEntry = { ...(ov[key] || {}) };
  if (musicId !== undefined) {
    if (musicId) nextEntry.musicId = musicId; else delete nextEntry.musicId;
  }
  if (ambienceId !== undefined) {
    if (ambienceId) nextEntry.ambienceId = ambienceId; else delete nextEntry.ambienceId;
  }
  if (!nextEntry.musicId && !nextEntry.ambienceId) delete ov[key];
  else ov[key] = nextEntry;
  return setSoundLibraryPrefs({ sceneOverrides: ov });
}

// ---------- Intelligent Story/Scene Matcher ----------
function scoreEntry(entry, { mood = 'calm', place = '', time = 'day', weather = 'clear', text = '', seed = 0 }) {
  let sc = 0;
  if (entry.moods.includes(mood)) sc += 5;
  if (place && entry.places.includes(place)) sc += 7;
  if (time && entry.times.includes(time)) sc += 2;
  if (weather && weather !== 'clear' && entry.weathers.includes(weather)) sc += 4;
  if (text) {
    const low = text.toLowerCase();
    for (const kw of entry.keywords) {
      if (low.includes(kw)) sc += 3;
    }
  }
  // Subtle deterministic spread so different scenes/stories rotate through all 1,000 tracks!
  sc += ((entry.params.seed ^ (seed * 2654435761)) >>> 0) % 100 / 100 * 1.9;
  return sc;
}

export function matchSoundPairForSegment(seg, storySeed = 1) {
  const prefs = getSoundLibraryPrefs();
  const scIdx = seg?.index ?? 0;
  const ov = prefs.sceneOverrides?.[String(scIdx)] || {};

  let music = ov.musicId ? getSoundById(ov.musicId) : null;
  if (!music && prefs.lockedMusicId) music = getSoundById(prefs.lockedMusicId);

  let ambience = ov.ambienceId ? getSoundById(ov.ambienceId) : null;
  if (!ambience && prefs.lockedAmbienceId) ambience = getSoundById(prefs.lockedAmbienceId);

  if (!prefs.autoMatch && (!music || !ambience)) {
    return { music, ambience };
  }

  const scene = seg?.scene || {};
  const mood = String(seg?.mood || scene.mood || 'calm').toLowerCase();
  const place = String(scene.place || '').toLowerCase();
  const time = String(scene.time || 'day').toLowerCase();
  const weather = String(scene.weather || 'clear').toLowerCase();
  const beatText = (seg?.beats || []).map(b => `${b.km || ''} ${b.en || ''}`).join(' ').slice(0, 600);
  const ctx = { mood, place, time, weather, text: `${scene.title?.km || ''} ${beatText}`, seed: (Number(storySeed) || 1) + scIdx * 17 };

  if (!music) {
    let best = MUSIC_LIBRARY[0], bestScore = -1;
    for (const e of MUSIC_LIBRARY) {
      const sc = scoreEntry(e, ctx);
      if (sc > bestScore) { bestScore = sc; best = e; }
    }
    music = best;
  }

  if (!ambience) {
    let best = AMBIENCE_LIBRARY[0], bestScore = -1;
    for (const e of AMBIENCE_LIBRARY) {
      const sc = scoreEntry(e, ctx);
      if (sc > bestScore) { bestScore = sc; best = e; }
    }
    ambience = best;
  }

  return { music, ambience };
}

// ---------- Deterministic 48kHz Seamless Loop Synthesizer (Bounded LRU Cache) ----------
const loopCache = new Map();
const MAX_CACHE = 12;

export function clearSoundLibraryCache() {
  loopCache.clear();
}

function synthVoiceSample(lead, hz, age, dur) {
  const env = min(1, age * 80) * max(0, 1 - age / max(0.05, dur));
  if (lead === 'roneat') return (sin(TAU * hz * age) * exp(-age * 5.2) + 0.34 * sin(TAU * hz * 3.92 * age) * exp(-age * 16)) * 0.55;
  if (lead === 'marimba') return (sin(TAU * hz * age) * exp(-age * 7.5) + 0.22 * sin(TAU * hz * 4 * age) * exp(-age * 20)) * 0.58;
  if (lead === 'pluck' || lead === 'pin') return (sin(TAU * hz * age) + 0.45 * sin(TAU * 2 * hz * age) * exp(-age * 5) + 0.18 * sin(TAU * 3 * hz * age) * exp(-age * 9)) * exp(-age * 3.6) * 0.45;
  if (lead === 'tro') {
    const vib = 1 + 0.012 * sin(TAU * 5.6 * age);
    return (sin(TAU * hz * vib * age) + 0.42 * sin(TAU * 2 * hz * vib * age) + 0.18 * sin(TAU * 3 * hz * vib * age)) * env * 0.32;
  }
  if (lead === 'flute') {
    const vib = 1 + 0.008 * sin(TAU * 4.8 * age);
    return (sin(TAU * hz * vib * age) + 0.18 * sin(TAU * 2 * hz * vib * age)) * min(1, age * 14) * max(0, min(1, (dur - age) * 7)) * 0.42;
  }
  if (lead === 'organ') return (sin(TAU * hz * age) * 0.55 + sin(TAU * hz * 2 * age) * 0.25 + sin(TAU * hz * 1.498 * age) * 0.2) * env * 0.36;
  if (lead === 'brass' || lead === 'war_drum') {
    const s = sin(TAU * hz * age) + 0.45 * sin(TAU * 2 * hz * age) + 0.25 * sin(TAU * 3 * hz * age);
    return s * min(1, age * 28) * exp(-age * 2.2) * 0.32;
  }
  if (lead === 'bell') return (sin(TAU * hz * age) + 0.6 * sin(TAU * hz * 2.756 * age) * exp(-age * 5) + 0.3 * sin(TAU * hz * 5.4 * age) * exp(-age * 9)) * exp(-age * 2.8) * 0.28;
  if (lead === 'sub') return (sin(TAU * hz * 0.5 * age) + 0.2 * sin(TAU * hz * age)) * env * 0.55;
  return sin(TAU * hz * age) * env * 0.38;
}

export function synthesizeLibraryLoop(entryOrId, seconds = 6) {
  const entry = typeof entryOrId === 'string' ? getSoundById(entryOrId) : entryOrId;
  if (!entry) return null;
  const durSec = max(2, min(12, Number(seconds) || 6));
  const key = `${entry.id}:${durSec}`;
  if (loopCache.has(key)) {
    const hit = loopCache.get(key);
    loopCache.delete(key);
    loopCache.set(key, hit);
    return hit;
  }

  const n = floor(durSec * LIB_RATE);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const p = entry.params;
  const r = seededRng(p.seed);
  const scale = SCALES[p.scale] || SCALES.khmer;
  const deg = k => p.root + 12 * floor(k / scale.length) + scale[((k % scale.length) + scale.length) % scale.length];

  if (entry.kind === 'music') {
    const beat = 60 / p.bpm;
    const step = beat * 0.5;
    const steps = max(4, floor(durSec / step));
    const padHz = midiHz(p.root - 12);
    const padHz2 = midiHz(p.root - 12 + (scale[2] ?? 4));
    const padHz3 = midiHz(p.root - 12 + 7);
    const lfo = max(0.08, p.lfoHz);

    // Warm/dark evolving harmonic pad bed
    for (let i = 0; i < n; i++) {
      const t = i / LIB_RATE;
      const swell = 0.65 + 0.35 * sin(TAU * lfo * t);
      const pv = (sin(TAU * padHz * t) * 0.48 + sin(TAU * padHz2 * t * 1.003) * 0.28 + sin(TAU * padHz3 * t * 0.997) * 0.22) * swell * 0.24;
      L[i] = pv;
      R[i] = pv * 0.94 + sin(TAU * padHz * 1.006 * t) * 0.05;
    }

    // Seeded melodic phrase + bass + rhythmic drums (distinct per entry ID!)
    let degIdx = floor(r() * 5);
    for (let s = 0; s < steps; s++) {
      const atSec = s * step;
      const s0 = floor(atSec * LIB_RATE);
      const isStrong = s % 4 === 0;
      const isMid = s % 2 === 0;

      if (isStrong || r() < p.density) {
        degIdx = max(0, min(9, degIdx + floor(r() * 5) - 2));
        const hz = midiHz(deg(degIdx));
        const noteDur = min(1.5, step * (isStrong ? 3.0 : 1.6));
        const noteN = min(n - s0, floor(noteDur * LIB_RATE));
        const pan = (r() - 0.5) * 0.7;
        const gl = 0.48 * min(1, 1 - pan), gr = 0.48 * min(1, 1 + pan);
        for (let j = 0; j < noteN; j++) {
          const val = synthVoiceSample(p.lead, hz, j / LIB_RATE, noteDur);
          L[s0 + j] += val * gl;
          R[s0 + j] += val * gr;
        }
      }

      if (isStrong || (entry.category === 'battle' && isMid)) {
        const bHz = midiHz(p.root - 24 + (isStrong ? 0 : 7));
        const bN = min(n - s0, floor(0.45 * LIB_RATE));
        for (let j = 0; j < bN; j++) {
          const t = j / LIB_RATE;
          const v = sin(TAU * (bHz * t + 0.12 * (1 - exp(-t * 28)))) * exp(-t * 6.5) * (entry.category === 'battle' ? 0.5 : 0.34);
          L[s0 + j] += v;
          R[s0 + j] += v;
        }
      }

      // Drum / percussion pulse matched by category
      if (entry.category === 'battle' || (entry.category === 'happy' && isMid) || (entry.category === 'horror' && s % 8 === 0)) {
        const dN = min(n - s0, floor(0.32 * LIB_RATE));
        const baseF = entry.category === 'battle' ? (isStrong ? 58 : 112) : entry.category === 'horror' ? 46 : 78;
        for (let j = 0; j < dN; j++) {
          const t = j / LIB_RATE;
          const v = sin(TAU * (baseF * t + 3.2 * (1 - exp(-t * 32)))) * exp(-t * (entry.category === 'horror' ? 6 : 11)) * (entry.category === 'battle' ? 0.48 : 0.25);
          L[s0 + j] += v;
          R[s0 + j] += v;
        }
      }
    }

    // Subtle stereo slap echo for cinematic width
    const delayN = floor(LIB_RATE * (0.14 + (p.echoMix * 0.4)));
    for (let i = delayN; i < n; i++) {
      L[i] += R[i - delayN] * p.echoMix;
      R[i] += L[i - delayN] * p.echoMix;
    }

    // Layer authentic movie horror accents into Horror BGM tracks!
    if (entry.category === 'horror') {
      const musHorrorPool = ['ghost_laugh', 'dog_bark', 'dog_howl', 'ghost_cry', 'heartbeat_deep', 'horror_sting', 'whisper_swirl', 'door_creak', 'owl_hoot', 'crow_caw'];
      const themeIdx = floor((entry.idx % 100) / 10);
      const primary = musHorrorPool[themeIdx % musHorrorPool.length];
      overlayHorrorStereo(L, R, primary, 0.35 + (r() * 0.6), 0.32, p.seed);
      if (durSec >= 4) {
        const secondary = musHorrorPool[(themeIdx + 3 + (p.layer % 3)) % musHorrorPool.length];
        overlayHorrorStereo(L, R, secondary, durSec * 0.48, 0.24, p.seed + 7);
      }
    }
  } else {
    // Ambience soundscape synthesis (filtered pink/brown noise + category environmental events)
    const cut = max(0.008, min(0.65, p.filterHz / 5000));
    let lp0 = 0, lp1 = 0, b0 = 0, b1 = 0;
    const baseGain = entry.category === 'battle_amb' ? 0.36 : entry.category === 'scary_amb' ? 0.28 : 0.3;
    const droneHz = midiHz(p.root - 12);

    for (let i = 0; i < n; i++) {
      const t = i / LIB_RATE;
      const n0 = r() * 2 - 1;
      const n1 = r() * 2 - 1;
      const mod = 0.65 + 0.35 * sin(TAU * p.lfoHz * t + p.layer);
      lp0 += (n0 - lp0) * (cut * mod + 0.004);
      b0 += (lp0 - b0) * 0.14;
      lp1 += (n1 - lp1) * (cut * mod + 0.004);
      b1 += (lp1 - b1) * 0.14;
      let vl = b0 * baseGain * 2.2;
      let vr = b1 * baseGain * 2.2;

      if (entry.category === 'scary_amb') {
        const sub = sin(TAU * droneHz * 0.5 * t) * 0.18 + sin(TAU * (droneHz * 0.53) * t) * 0.11;
        const hb = exp(-(((t * (p.bpm / 60)) % 1) * 18)) * 0.12 * (p.layer === 1 ? 1 : 0);
        vl += sub + hb; vr += sub * 0.92 + hb;
      } else if (entry.category === 'battle_amb') {
        const rum = sin(TAU * 42 * t) * (0.14 + 0.1 * sin(TAU * 0.8 * t));
        vl += rum; vr += rum;
      } else if (entry.category === 'fantasy_sci') {
        const shim = sin(TAU * droneHz * t) * 0.11 + sin(TAU * droneHz * 1.5 * t) * 0.08 * sin(TAU * p.lfoHz * 2 * t);
        vl += shim; vr += shim * 0.95 + cos(TAU * droneHz * 2 * t) * 0.05;
      } else if (entry.category === 'village_city') {
        const hum = sin(TAU * 68 * t) * 0.06 * (0.6 + 0.4 * sin(TAU * 0.4 * t));
        vl += hum; vr += hum;
      }

      L[i] = vl;
      R[i] = vr;
    }

    // Layer authentic cinema-realistic stereo horror SFX (dog bark, wolf howl, echoing ghost laugh, creaking door, owl, whispers, chains, crow!)
    if (entry.category === 'scary_amb') {
      const ambHorrorPool = ['dog_bark', 'dog_howl', 'ghost_laugh', 'ghost_cry', 'door_creak', 'owl_hoot', 'footsteps_creak', 'chain_rattle', 'whisper_swirl', 'crow_caw'];
      const themeIdx = floor((entry.idx % 100) / 10);
      const primary = ambHorrorPool[themeIdx % ambHorrorPool.length];
      overlayHorrorStereo(L, R, primary, 0.2 + r() * 0.45, 0.62, p.seed);
      const sec = ambHorrorPool[(themeIdx + 1 + p.layer) % ambHorrorPool.length];
      if (durSec >= 4) overlayHorrorStereo(L, R, sec, min(durSec - 1.2, 1.9 + r() * 1.1), 0.42, p.seed + 13);
      if (p.layer % 2 === 1) overlayHorrorStereo(L, R, 'heartbeat_deep', 0.4, 0.34, p.seed + 29);
    }

    // Add distinct environmental micro-events (drips, chimes, birds, crickets, crackles, distant drums)
    const eventCount = 4 + (p.layer * 3);
    for (let e = 0; e < eventCount; e++) {
      const s0 = floor(r() * max(1, n - floor(LIB_RATE * 0.6)));
      const pan = (r() - 0.5) * 1.2;
      const gl = min(1, 1 - pan), gr = min(1, 1 + pan);
      if (entry.category === 'nature') {
        // Bird chirp / frog / water drip
        const freq = p.layer === 0 ? 2200 + r() * 1400 : p.layer === 1 ? 900 + r() * 500 : 4200 + r() * 800;
        const len = floor(LIB_RATE * (0.09 + r() * 0.18));
        for (let j = 0; j < len && s0 + j < n; j++) {
          const t = j / LIB_RATE;
          const v = sin(TAU * (freq + 400 * sin(t * 18)) * t) * sin((j / len) * PI) * 0.14;
          L[s0 + j] += v * gl; R[s0 + j] += v * gr;
        }
      } else if (entry.category === 'scary_amb') {
        // Eerie drip / metallic scrape / distant groan
        const f0 = 320 + r() * 680;
        const len = floor(LIB_RATE * 0.25);
        for (let j = 0; j < len && s0 + j < n; j++) {
          const t = j / LIB_RATE;
          const v = sin(TAU * (f0 - f0 * 0.4 * (j / len)) * t) * exp(-t * 14) * 0.2;
          L[s0 + j] += v * gl; R[s0 + j] += v * gr;
        }
      } else if (entry.category === 'battle_amb') {
        // Distant drum / fire crackle
        const len = floor(LIB_RATE * 0.28);
        for (let j = 0; j < len && s0 + j < n; j++) {
          const t = j / LIB_RATE;
          const v = (sin(TAU * 54 * t) * exp(-t * 9) * 0.3 + (r() * 2 - 1) * exp(-t * 28) * 0.12);
          L[s0 + j] += v * gl; R[s0 + j] += v * gr;
        }
      } else {
        // Chime / sonar ping / bell murmur
        const f = midiHz(p.root + 12 + scale[e % scale.length]);
        const len = floor(LIB_RATE * 0.55);
        for (let j = 0; j < len && s0 + j < n; j++) {
          const t = j / LIB_RATE;
          const v = sin(TAU * f * t) * exp(-t * 5.2) * 0.12;
          L[s0 + j] += v * gl; R[s0 + j] += v * gr;
        }
      }
    }
  }

  // Seamless crossfade edges + safe ceiling normalization
  const fade = min(floor(LIB_RATE * 0.22), floor(n / 6));
  for (let i = 0; i < fade; i++) {
    const w = i / fade;
    L[i] = L[i] * w + L[n - fade + i] * (1 - w);
    R[i] = R[i] * w + R[n - fade + i] * (1 - w);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) peak = max(peak, abs(L[i]), abs(R[i]));
  const norm = peak > 0.02 ? min(2.2, 0.72 / peak) : 1;
  for (let i = 0; i < n; i++) {
    L[i] *= norm;
    R[i] *= norm;
  }

  const out = { L, R, sampleRate: LIB_RATE, length: n, duration: n / LIB_RATE };
  loopCache.set(key, out);
  if (loopCache.size > MAX_CACHE) {
    loopCache.delete(loopCache.keys().next().value);
  }
  return out;
}

// ---------- Live Audition Preview Player ----------
let previewCtx = null;
let previewSrc = null;
let previewId = '';

export function stopLibraryPreview() {
  if (previewSrc) {
    try { previewSrc.stop(); } catch { /* ignore */ }
    previewSrc = null;
  }
  previewId = '';
}

export async function playLibraryPreview(entryOrId, seconds = 6) {
  const entry = typeof entryOrId === 'string' ? getSoundById(entryOrId) : entryOrId;
  if (!entry || typeof AudioContext === 'undefined') return false;
  stopLibraryPreview();
  const loop = synthesizeLibraryLoop(entry, seconds);
  if (!loop) return false;
  previewCtx ||= new AudioContext();
  await previewCtx.resume();
  const buf = previewCtx.createBuffer(2, loop.length, loop.sampleRate);
  buf.getChannelData(0).set(loop.L);
  buf.getChannelData(1).set(loop.R);
  const src = previewCtx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.connect(previewCtx.destination);
  src.onended = () => { if (previewSrc === src) { previewSrc = null; previewId = ''; } };
  src.start();
  previewSrc = src;
  previewId = entry.id;
  return true;
}

export function getPreviewingSoundId() {
  return previewId;
}
