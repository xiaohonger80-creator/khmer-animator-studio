// 60,000-Item Procedural Expansion Registry (10 Categories × 6,000 = EXACTLY 60,000 Unique Structured Items)
// Zero disk bloat, < 1ms startup, O(1) deterministic decode via getMega60kItem(id), live search & runnable studio specs!
// Acyclic ESM (zero DOM, zero external imports).

export const MEGA_60K_PER_CAT = 6000;
export const MEGA_60K_TOTAL = 60000;

export const MEGA_60K_CATEGORIES = [
  { code: 'CHR', km: 'តួអង្គ & សម្លៀកបំពាក់', en: 'Characters & Outfits',        icon: '🧙' },
  { code: 'OBJ', km: 'វត្ថុ & សម្ភារៈបុរាណ',   en: 'Props & Cultural Artifacts',  icon: '🏺' },
  { code: 'WPN', km: 'អាវុធបុរាណ & វេទមន្ត',   en: 'Weapons & Magic Gear',        icon: '⚔️' },
  { code: 'ANM', km: 'សត្វ & សត្វទេវកថា',       en: 'Animals & Mythical Beasts',   icon: '🐉' },
  { code: 'LOC', km: 'ទីតាំង & បរិស្ថាន',       en: 'Locations & Environments',    icon: '🏛️' },
  { code: 'ACT', km: 'កាយវិការ & ក្បាច់ប្រយុទ្ធ', en: 'Actions, Emotes & Combat',   icon: '🥋' },
  { code: 'CAM', km: 'មុំកាមេរ៉ា & Transition',  en: 'Camera Shots & Transitions',  icon: '🎬' },
  { code: 'VFX', km: 'ពន្លឺ វេទមន្ត & អាកាសធាតុ', en: 'VFX, Magic & Weather',      icon: '✨' },
  { code: 'SFX', km: 'សម្លេង ឧបករណ៍ & Foley',   en: 'Audio, Instruments & Foley',  icon: '🥁' },
  { code: 'STY', km: 'សាច់រឿង Hooks & សុភាសិត', en: 'Story Beats, Twists & Moral', icon: '📜' },
];

const POOLS = {
  CHR: {
    a: ['តាបស', 'អ្នកកាន់សីល', 'ដូនជី', 'មាណព', 'នាងកញ្ញា', 'អាចារ្យ', 'គ្រូខ្មែរ', 'ព្រាហ្មណ៍', 'ទាហានអង្គរ', 'មេទ័ពអង្គរ', 'អប្សរា', 'ព្រះមហេសី', 'កសិករ', 'អ្នកនេសាទ', 'គ្រូបង្រៀន', 'ពេទ្យ', 'ប៉ូលិស', 'ចុងភៅ', 'សិស្ស', 'អ្នកឡាយលក់', 'អ្នកស៊ើបអង្កេត', 'វីរបុរស', 'ទេវតា', 'យក្ស', 'ខ្មោចអាប', 'ម៉ាំមី', 'រ៉ូបូត', 'អ្នកប្រដាល់គុនខ្មែរ', 'តន្ត្រីករចាប៉ី', 'ព្រះសង្ឃ'],
    b: ['អង្គរ', 'ភូមិ', 'រាជវាំង', 'វត្តអារាម', 'ព្រៃជ្រៅ', 'ភ្នំគូលែន', 'សមុទ្រ', 'ទំនើប', 'អនាគត', 'វេទមន្ត', 'រាត្រី', 'បុណ្យចូលឆ្នាំ', 'ភ្ជុំបិណ្ឌ', 'អុំទូក', 'រោងការ', 'ផ្សារ', 'សាលារៀន', 'សមរភូមិ', 'អេហ្ស៊ីប', 'អវកាស'],
    c: ['មាស', 'ក្រហម', 'ខៀវ', 'បៃតង', 'ស', 'ស្វាយ', 'សំរឹទ្ធ', 'មរកត', 'ប្រាក់', 'ខ្មៅ'],
    aEn: ['Hermit', 'Precept Layman', 'Nun', 'Meanop', 'Maiden', 'Temple Elder', 'Khmer Healer', 'Brahmin', 'Angkor Warrior', 'Angkor General', 'Apsara', 'Queen', 'Farmer', 'Fisher', 'Teacher', 'Doctor', 'Police', 'Chef', 'Student', 'Live Seller', 'Detective', 'Hero', 'Deva', 'Yaksha', 'Ap Spirit', 'Mummy', 'Robot', 'Kun Khmer Fighter', 'Chapei Player', 'Monk'],
    bEn: ['Angkor', 'Village', 'Palace', 'Pagoda', 'Jungle', 'Kulen', 'Sea', 'Modern', 'Future', 'Mystic', 'Night', 'New Year', 'Pchum Ben', 'Boat Fest', 'Wedding', 'Market', 'School', 'Battle', 'Egypt', 'Space'],
    cEn: ['Gold', 'Crimson', 'Cobalt', 'Emerald', 'White', 'Violet', 'Bronze', 'Jade', 'Silver', 'Obsidian'],
    ref: ['tapos', 'sil_man', 'don_chee', 'meanop', 'neang_kanya', 'acha_wat', 'kru_khmer', 'brahmin', 'angkor_warrior', 'angkor_general', 'apsara_dancer', 'angkor_queen', 'farmer', 'farmer', 'teacher', 'doctor', 'police', 'chef', 'boy', 'girl2', 'man2', 'hero_thor', 'angel', 'yak', 'ap', 'mummy', 'robot', 'sporty', 'man', 'monk'],
  },
  OBJ: {
    a: ['សាស្ត្រាស្លឹករឹត', 'បាយសី', 'ក្អមទឹក', 'ពពិល', 'ជើងធូប', 'ខ្សែផ្គាំ', 'បាត្រ', 'ស័ង្ខ', 'កថា', 'ឈើច្រត់ឥសី', 'ស្វេតច្ឆត្រ', 'ចាប៉ីដងវែង', 'រនាតឯក', 'សិលាចារឹក', 'ផ្កាឈូក', 'ចង្កៀងប្រេង', 'កញ្ច្រែង', 'ហិបមាស', 'បាវអង្ករ', 'ថាសប្រាក់', 'កាបូប', 'ទូរស័ព្ទ', 'សៀវភៅ', 'កូនសោ', 'កាដូ', 'ផ្កា', 'កែវទឹក', 'ឆ្នាំង', 'នំអន្សម', 'ក្រមា'],
    b: ['មាសសុទ្ធ', 'ប្រាក់', 'សំរឹទ្ធ', 'ថ្មភក់អង្គរ', 'ឈើក្រញូង', 'ឫស្សី', 'ដីឥដ្ឋ', 'សូត្រ', 'គ្រីស្តាល់', 'គុជខ្យង', 'ដែកថែប', 'កែវ', 'ថ្មខ្មៅ', 'ឈើចន្ទន៍', 'ស្ពាន់', 'ត្បូងទទឹម', 'ត្បូងមរកត', 'ក្រដាសសា', 'ស្លឹកត្នោត', 'ផ្កាម្លិះ'],
    c: ['បុរាណ', 'ថ្មីស្រឡាង', 'ពិសិដ្ឋ', 'ភ្លឺចែងចាំង', 'អាថ៌កំបាំង', 'រាជវាំង', 'ចាស់ជ្រុះ', 'ចម្លាក់ក្បាច់', 'ពរជ័យ', 'សាមញ្ញ'],
    aEn: ['Sastra', 'Bay Sei', 'Water Jar', 'Popil', 'Incense Burner', 'Prayer Beads', 'Alms Bowl', 'Conch', 'Amulet', 'Hermit Staff', 'Royal Umbrella', 'Chapei', 'Roneat', 'Stone Stele', 'Lotus', 'Oil Lamp', 'Basket', 'Gold Chest', 'Rice Sack', 'Silver Tray', 'Bag', 'Phone', 'Books', 'Key', 'Gift', 'Flowers', 'Cup', 'Pot', 'Ansom Cake', 'Krama'],
    bEn: ['Gold', 'Silver', 'Bronze', 'Sandstone', 'Rosewood', 'Bamboo', 'Terracotta', 'Silk', 'Crystal', 'Pearl', 'Steel', 'Glass', 'Obsidian', 'Sandalwood', 'Brass', 'Ruby', 'Emerald', 'Parchment', 'Palm Leaf', 'Jasmine'],
    cEn: ['Ancient', 'Pristine', 'Sacred', 'Glowing', 'Mystic', 'Royal', 'Weathered', 'Carved', 'Blessed', 'Rustic'],
    ref: ['sastra_leaf', 'bay_sei', 'krala_water', 'popil', 'khmer_incense', 'prayer_beads', 'alms_bowl', 'conch_shell', 'katha_amulet', 'hermit_staff', 'royal_umbrella', 'chapei_prop', 'roneat_prop', 'stele_stone', 'lotus_offering', 'oil_lamp_kh', 'basket', 'chest', 'ricesack', 'tray', 'bag', 'phone', 'books', 'key', 'gift', 'flowers', 'cup', 'pot', 'cake', 'krama'],
  },
  WPN: {
    a: ['ដាវ', 'លំពែង', 'ធ្នូ', 'ស្នា', 'ពូថៅ', 'កាំបិត', 'ផ្គាក់', 'ដំបង', 'ឈើច្រត់វេទមន្ត', 'ខែល', 'ត្រីសូល៍', 'ចំពាម', 'ញញួរ', 'រំពាត់', 'កាំបិតស្នៀត', 'ច្រវាក់ដែក', 'ដំបងយក្ស', 'កាំភ្លើងធំ', 'ដាវកោង', 'លំពែងនាគ'],
    b: ['ភ្លើង', 'ទឹកកក', 'រន្ទះ', 'ខ្យល់', 'ដី', 'មាសអង្គរ', 'ស្រមោល', 'ពន្លឺព្រះអាទិត្យ', 'ព្រះចន្ទ', 'មរកត', 'គ្រីស្តាល់', 'ដែកខ្មៅ', 'នាគរាជ', 'អប្សរា', 'យក្ស', 'ទេវតា', 'ផ្កាយ', 'ឡាវ៉ា', 'ពុល', 'ពិសិដ្ឋ', 'សំរឹទ្ធ', 'ប្រាក់', 'ឈាមចន្ទ', 'ផ្គរ', 'អូរ៉ូរ៉ា', 'មន្តអាគម', 'ព្យុះខ្សាច់', 'សាគូរ៉ា', 'ព្រៃ', 'ទឹក'],
    c: ['កម្រិត ១', 'កម្រិត ២', 'កម្រិត ៣', 'កម្រិត ៤', 'កម្រិត ៥', 'មហិទ្ធិឫទ្ធិ', 'រឿងព្រេង', 'កំពូល', 'បុរាណ', 'អមតៈ'],
    aEn: ['Sword', 'Spear', 'Bow', 'Crossbow', 'Axe', 'Knife', 'Machete', 'Club', 'Magic Staff', 'Shield', 'Trident', 'Slingshot', 'War Hammer', 'Whip', 'Dagger', 'Iron Chain', 'Yak Club', 'Cannon', 'Curved Blade', 'Naga Lance'],
    bEn: ['Fire', 'Ice', 'Thunder', 'Wind', 'Earth', 'Angkor Gold', 'Shadow', 'Sun', 'Moon', 'Jade', 'Crystal', 'Dark Iron', 'Naga', 'Apsara', 'Yaksha', 'Deva', 'Star', 'Lava', 'Venom', 'Sacred', 'Bronze', 'Silver', 'Blood Moon', 'Storm', 'Aurora', 'Arcane', 'Sandstorm', 'Sakura', 'Forest', 'Water'],
    cEn: ['Tier 1', 'Tier 2', 'Tier 3', 'Tier 4', 'Tier 5', 'Epic', 'Mythic', 'Supreme', 'Ancient', 'Immortal'],
    ref: ['sword', 'spear', 'bow', 'crossbow', 'axe', 'knife', 'machete', 'club', 'staff', 'shield', 'trident', 'slingshot', 'hammer', 'whip', 'knife', 'club', 'yakclub', 'cannon', 'sword', 'spear'],
  },
  ANM: {
    a: ['ដំរី', 'សេះ', 'នាគ', 'នាគរាជ', 'តោ', 'ខ្លា', 'ស្វា', 'ទន្សាយ', 'ក្រពើ', 'អណ្តើក', 'គោ', 'ក្របី', 'ឆ្កែ', 'ឆ្មា', 'មាន់', 'ទា', 'ក្ងោក', 'ឥន្ទ្រី', 'ទីទុយ', 'ក្អែក', 'ហង្ស', 'អូដ្ឋ', 'ចចក', 'កញ្ជ្រោង', 'ខ្លាឃ្មុំ', 'ក្តាន់', 'រមាស', 'ត្រីបាឡែន', 'ផ្សោត', 'ផេនដា'],
    b: ['ព្រៃអង្គរ', 'វាលស្រែ', 'ភ្នំភ្លើង', 'ទឹកកក', 'មេឃ', 'បាតសមុទ្រ', 'រាត្រី', 'មាស', 'មរកត', 'គ្រីស្តាល់', 'អគ្គិសនី', 'ផ្សែងអ័ព្ទ', 'វាលខ្សាច់', 'សាគូរ៉ា', 'ចន្ទក្រហម', 'អូរ៉ូរ៉ា', 'រាជវាំង', 'ព្រលឹម', 'ផ្គរលាន់', 'ភ្នំ'],
    c: ['កូន', 'ធម្មតា', 'ធំ', 'យក្ស', 'រាជ', 'បុរាណ', 'មានស្លាប', 'ភ្លឺ', 'លឿន', 'ក្លាហាន'],
    aEn: ['Elephant', 'Horse', 'Dragon', 'Khmer Naga', 'Lion', 'Tiger', 'Monkey', 'Rabbit', 'Crocodile', 'Turtle', 'Ox', 'Buffalo', 'Dog', 'Cat', 'Chicken', 'Duck', 'Peacock', 'Eagle', 'Owl', 'Crow', 'Swan', 'Camel', 'Wolf', 'Fox', 'Bear', 'Deer', 'Rhino', 'Whale', 'Dolphin', 'Panda'],
    bEn: ['Angkor Jungle', 'Paddy', 'Volcano', 'Frost', 'Sky', 'Deep Sea', 'Night', 'Golden', 'Jade', 'Crystal', 'Thunder', 'Mist', 'Desert', 'Sakura', 'Blood Moon', 'Aurora', 'Royal', 'Dawn', 'Tempest', 'Highland'],
    cEn: ['Baby', 'Classic', 'Large', 'Giant', 'Royal', 'Ancient', 'Winged', 'Radiant', 'Swift', 'Brave'],
    ref: ['elephant', 'horse', 'euro_dragon', 'khmer_naga', 'lion', 'tiger', 'monkey', 'rabbit', 'crocodile', 'turtle', 'ox', 'buffalo', 'dog', 'cat', 'chicken', 'duck', 'peacock', 'eagle', 'owl', 'crow', 'swan', 'camel', 'wolf', 'fox', 'bear', 'deer', 'rhino', 'whale', 'dolphin', 'panda'],
  },
  LOC: {
    a: ['អង្គរវត្ត', 'បាយ័ន', 'តាព្រហ្ម', 'បន្ទាយស្រី', 'រាជវាំង', 'វត្តអារាម', 'ភូមិខ្មែរ', 'វាលស្រែ', 'ផ្សារ', 'ផ្សាររាត្រី', 'មាត់ទន្លេ', 'បឹង', 'ជ្រោះប៊ូស្រា', 'ឆ្នេរសីហនុ', 'កោះពេជ្រ', 'រោងការ', 'សមរភូមិ', 'សង្វៀនគុនខ្មែរ', 'ទីស្មសាន', 'ដើមពោធិ៍', 'ផ្នូរម៉ាំមី', 'ពីរ៉ាមីត', 'ភ្នំភ្លើង', 'ទីក្រុងយក្ស', 'សាលារៀន', 'បណ្ណាល័យ', 'ការិយាល័យ', 'មន្ទីរពេទ្យ', 'រូងគ្រីស្តាល់', 'ភពចម្លែក'],
    b: ['សម័យអង្គរ', 'ព្រលឹម', 'ថ្ងៃត្រង់', 'ម៉ោងមាស', 'ល្ងាច', 'យប់ជ្រៅ', 'ចន្ទក្រហម', 'អនាគត', 'វេទមន្ត', 'ប្រពៃណី', 'ភ្លៀងរលឹម', 'ព្យុះផ្គរ', 'អ័ព្ទក្រាស់', 'ឥន្ទធនូ', 'ព្រិលធ្លាក់', 'សាគូរ៉ា', 'អូរ៉ូរ៉ា', 'ព្យុះខ្សាច់', 'ផេះភ្នំភ្លើង', 'ផ្កាយដុះកន្ទុយ'],
    c: ['ស្ងប់', 'សប្បាយ', 'តានតឹង', 'សោក', 'កំប្លែង', 'អស្ចារ្យ', 'រន្ធត់', 'រ៉ូមែនទិក', 'អាថ៌កំបាំង', 'រស់រវើក'],
    aEn: ['Angkor Wat', 'Bayon', 'Ta Prohm', 'Banteay Srei', 'Royal Palace', 'Pagoda', 'Village', 'Rice Field', 'Market', 'Night Market', 'River', 'Lake', 'Bousra Falls', 'Sihanoukville', 'Koh Pich', 'Khmer Wedding', 'Battlefield', 'Kun Khmer Arena', 'Cemetery', 'Banyan Tree', 'Mummy Crypt', 'Pyramid', 'Volcano', 'Kaiju City', 'School', 'Library', 'Office', 'Hospital', 'Crystal Cave', 'Alien Planet'],
    bEn: ['Angkor Era', 'Dawn', 'Noon', 'Golden Hour', 'Dusk', 'Midnight', 'Blood Moon', 'Future', 'Mystic', 'Traditional', 'Drizzle', 'Storm', 'Fog', 'Rainbow', 'Snow', 'Sakura', 'Aurora', 'Sandstorm', 'Ashfall', 'Meteor'],
    cEn: ['Calm', 'Happy', 'Tense', 'Sad', 'Funny', 'Epic', 'Horror', 'Romantic', 'Mystery', 'Vibrant'],
    ref: ['ruins', 'ruins', 'ruins', 'ruins', 'palace', 'temple', 'village', 'field', 'market', 'nightmarket', 'river', 'lake', 'bousra', 'sihanoukville', 'koh_pich', 'khmer_wedding', 'battlefield', 'arena', 'cemetery', 'banyan', 'crypt', 'egypt_pyramid', 'volcano', 'kaiju_city', 'school', 'library', 'office', 'hospital', 'cave', 'planet'],
  },
  ACT: {
    a: ['ដើរ', 'រត់', 'លោត', 'រាំ', 'សើច', 'យំ', 'ភ័យ', 'ខឹង', 'ភ្ញាក់ផ្អើល', 'សំពះ', 'លុតជង្គង់', 'ធ្វើសមាធិ', 'ឱប', 'ចាប់ដៃ', 'ទះកំផ្លៀង', 'ដួលផ្ងារ', 'លួចមើល', 'ចាក់ទឹក', 'លាក់ខ្លួន', 'លួងលោម', 'សូត្រមន្ត', 'ឱនគោរព', 'កាប់ដាវ', 'ចាក់លំពែង', 'បាញ់ធ្នូ', 'លើកខែល', 'ហោះលើមេឃ', 'ហែលទឹក', 'អុំទូក', 'វាយស្គរ'],
    b: ['ធម្មតា', 'សប្បាយ', 'សោក', 'ភ័យ', 'ខឹង', 'ភ្ញាក់', 'ស្រឡាញ់', 'ច្រណែន', 'មោទនភាព', 'អៀន', 'ឆ្ងល់', 'តក់ស្លុត', 'ធូរចិត្ត', 'យឺតៗ', 'លឿនៗ', 'ស្ងាត់ៗ', 'ក្លាហាន', 'ម៉ឺងម៉ាត់', 'ទន់ភ្លន់', 'កំប្លែង'],
    c: ['តិច', 'មធ្យម', 'ខ្លាំង', 'យ៉ាងលឿន', 'ជាចង្វាក់', 'ទ្រង់ទ្រាយធំ', 'សម្តែងជិត', 'ជាក្រុម', 'មានកម្លាំង', 'កម្រិតភាពយន្ត'],
    aEn: ['Walk', 'Run', 'Jump', 'Dance', 'Laugh', 'Cry', 'Scared', 'Angry', 'Shock', 'Sampeah', 'Kneel', 'Meditate', 'Hug', 'Handshake', 'Slap', 'Trip Fall', 'Door Peek', 'Pour Water', 'Hide', 'Comfort Pat', 'Cast Spell', 'Bow Respect', 'Sword Slash', 'Spear Thrust', 'Bow Shot', 'Shield Guard', 'Sky Fly', 'Swim', 'Row Boat', 'Play Drum'],
    bEn: ['Neutral', 'Happy', 'Sad', 'Scared', 'Angry', 'Surprised', 'Love', 'Jealous', 'Proud', 'Shy', 'Confused', 'Panic', 'Relieved', 'Slow', 'Fast', 'Stealth', 'Brave', 'Serious', 'Gentle', 'Funny'],
    cEn: ['Soft', 'Medium', 'Strong', 'Rapid', 'Rhythmic', 'Grand', 'Close-Up', 'Group', 'Powerful', 'Cinematic'],
    ref: ['walk', 'run', 'jump', 'dance', 'laugh', 'cry', 'scared', 'angry', 'shock', 'sampeah', 'kneel', 'meditate', 'hug', 'handshake', 'slap', 'trip_fall', 'door_peek', 'pour_water', 'hide_behind', 'comfort_pat', 'cast_spell', 'bow_respect', 'sword', 'spear', 'bow', 'shield', 'fly', 'swim', 'row', 'drum'],
  },
  CAM: {
    a: ['ឆ្ងាយ', 'ពេញខ្លួន', 'ពាក់កណ្តាល', 'ជិតមុខ', 'ជិតដៃ', 'លើស្មា OTS', 'មុំទាបវីរបុរស', 'មុំខ្ពស់', 'Dutch Tilt', 'ពីរនាក់', 'ជិតភ្នែក ECU', 'ស្រមោលភាពយន្ត', 'Vertigo Zoom', 'Whip Pan', 'Drone Reveal'],
    b: ['រុញចូលយឺត', 'ថយក្រោយ', 'រំកិលឆ្វេង', 'រំកិលស្តាំ', 'ហោះឡើង', 'ចុះទាប', 'រញ្ជួយស្រាល', 'រញ្ជួយខ្លាំង', 'បង្វិល', 'តាមតួរត់', 'ប្តូរ Focus', 'កាត់ភ្លាម', 'រលាយចូល', 'រំកិល Wipe', 'រង្វង់ Iris', 'ភ្នែករន្ធត់', 'Freeze Pop', 'Split Screen', 'Flashback', 'Match Cut'],
    c: ['ស្ងប់', 'រំភើប', 'តានតឹង', 'សោក', 'កំប្លែង', 'វីរភាព', 'រន្ធត់', 'អាថ៌កំបាំង', 'រ៉ូមែនទិក', 'ព្រឹក', 'ល្ងាច', 'យប់', 'ចន្ទក្រហម', 'ម៉ោងមាស', 'ភ្លៀង', 'ព្យុះ', 'អ័ព្ទ', 'សាគូរ៉ា', 'អូរ៉ូរ៉ា', 'ល្បឿនលឿន'],
    aEn: ['Wide', 'Full', 'Mid', 'Close', 'Detail', 'OTS', 'Low Hero', 'High Angle', 'Dutch Tilt', 'Two-Shot', 'Eyes ECU', 'Silhouette', 'Vertigo', 'Whip Pan', 'Drone Reveal'],
    bEn: ['Slow Push', 'Pull Back', 'Pan Left', 'Pan Right', 'Crane Up', 'Crane Down', 'Subtle Shake', 'Heavy Shake', 'Orbit', 'Track Run', 'Rack Focus', 'Hard Cut', 'Cross Fade', 'Wipe Slide', 'Iris Close', 'Stare Zoom', 'Freeze Pop', 'Split Screen', 'Flashback', 'Match Cut'],
    cEn: ['Calm', 'Exciting', 'Tense', 'Sad', 'Funny', 'Epic', 'Horror', 'Mystery', 'Romantic', 'Dawn', 'Dusk', 'Night', 'Blood Moon', 'Golden Hour', 'Rain', 'Storm', 'Fog', 'Sakura', 'Aurora', 'Fast Pace'],
    ref: ['wide', 'full', 'mid', 'close', 'detail', 'ots', 'low_hero', 'high_vuln', 'dutch', 'two_shot', 'eyes_ecu', 'silhouette', 'vertigo', 'whip_pan', 'wide'],
  },
  VFX: {
    a: ['ភ្លៀង', 'ព្យុះរន្ទះ', 'អ័ព្ទ', 'ខ្យល់', 'ឥន្ទធនូ', 'ព្រិលធ្លាក់', 'ព្រិលដុំ', 'ព្យុះខ្សាច់', 'ផេះភ្នំភ្លើង', 'ផ្កាសាគូរ៉ា', 'ផ្កាយដុះកន្ទុយ', 'អូរ៉ូរ៉ា', 'ពន្លឺព្រះអាទិត្យ', 'អំពិលអំពែក', 'ផ្កាឈូករសាត់', 'ផ្កាភ្លើង', 'ធូលីដី', 'ផ្សែងធូប', 'រង្វង់វេទមន្ត', 'ព្រួញភ្លើង'],
    b: ['ស្រាល', 'មធ្យម', 'ក្រាស់', 'វិល', 'ធ្លាក់ត្រង់', 'បក់ទទឹង', 'ខ្ទរ', 'ផ្ទុះ', 'រសាត់យឺត', 'ភ្លឹបភ្លែត', 'ជះពន្លឺ', 'ចែងចាំង', 'រត់កាត់', 'ឡើងលើ', 'រួមចូល', 'បំបែក', 'តាមដានតួ', 'ព័ទ្ធជុំវិញ', 'ស្រទាប់ក្រោយ', 'ស្រទាប់មុខ'],
    c: ['មាស', 'ស', 'ខៀវ', 'ផ្កាឈូក', 'ក្រហម', 'មរកត', 'ស្វាយ', 'ទឹកក្រូច', 'ប្រាក់', 'ឥន្ទធនូ', 'ភ្លើងឡាវ៉ា', 'ទឹកកក', 'ចន្ទក្រហម', 'បៃតងខ្ចី', 'សំរឹទ្ធ'],
    aEn: ['Rain', 'Thunderstorm', 'Fog', 'Wind', 'Rainbow', 'Snow', 'Hail', 'Sandstorm', 'Ashfall', 'Sakura', 'Meteor', 'Aurora', 'God Rays', 'Fireflies', 'Lotus Petals', 'Sparks', 'Dust Puff', 'Incense Smoke', 'Magic Circle', 'Fire Arrows'],
    bEn: ['Light', 'Medium', 'Dense', 'Swirl', 'Vertical', 'Crosswind', 'Pulse', 'Burst', 'Slow Drift', 'Flicker', 'Beam', 'Shimmer', 'Streak', 'Rising', 'Converge', 'Scatter', 'Follow Actor', 'Aura Ring', 'Back Layer', 'Front Layer'],
    cEn: ['Gold', 'White', 'Blue', 'Pink', 'Crimson', 'Jade', 'Violet', 'Amber', 'Silver', 'Rainbow', 'Lava', 'Frost', 'Blood Moon', 'Lime', 'Bronze'],
    ref: ['rain', 'storm', 'fog', 'wind', 'rainbow', 'snow', 'hail', 'sandstorm', 'ashfall', 'sakura', 'meteor', 'aurora', 'clear', 'clear', 'sakura', 'ashfall', 'wind', 'fog', 'aurora', 'storm'],
  },
  SFX: {
    a: ['រនាតឯក', 'រនាតធុង', 'រនាតដែក', 'គងវង់ធំ', 'គងវង់តូច', 'គងជ័យ', 'សម្ភោរ', 'ស្គរធំ', 'ស្គរឆៃយ៉ាំ', 'ស្គរអារក្ស', 'ស្គរដៃ', 'ឈឹង', 'ក្រាប', 'ចាប៉ីដងវែង', 'តាខេ', 'ពិណអង្គរ', 'ទ្រសោ', 'ទ្រអ៊ូ', 'ទ្រខ្មែរ', 'ខ្លុយ', 'ស្រឡៃ', 'ស័ង្ខ', 'ជួងវត្ត', 'ឆ្កែព្រុស', 'ខ្មោចសើច', 'ដាវប៉ះ', 'ព្រួញភ្លើង', 'ដំរីស្រែក', 'ទះកំផ្លៀង', 'សូត្រមន្ត'],
    b: ['ពិណពាទ្យ', 'មហោរី', 'ភ្លេងការ', 'ឆៃយ៉ាំ', 'រាំវង់', 'រាជវាំង', 'ចម្បាំង', 'អារក្ស', 'គុនខ្មែរ', 'វត្តអារាម', 'ភូមិ', 'រន្ធត់', 'កំប្លែង', 'សោកសៅ', 'វីរភាព', 'ព្រលឹម', 'យប់ជ្រៅ', 'ភ្លៀង', 'ទន្លេ', 'ទោល'],
    c: ['យឺត', 'មធ្យម', 'លឿន', 'ស្រទន់', 'ខ្លាំង', 'ខ្ទរឆ្ងាយ', 'ជិត', 'លាយStereo', 'ប្រពៃណី', 'ពិសិដ្ឋ'],
    aEn: ['Roneat Ek', 'Roneat Thung', 'Roneat Dek', 'Kong Vong Thom', 'Kong Vong Toch', 'Victory Gong', 'Sampho', 'Skor Thom', 'Skor Chhaiyam', 'Skor Arak', 'Skor Dai', 'Chhing', 'Krap', 'Chapei', 'Takhe', 'Angkor Pin', 'Tro Sau', 'Tro Ou', 'Tro Khmer', 'Khloy', 'Sralai', 'Conch', 'Temple Bell', 'Dog Bark', 'Ghost Laugh', 'Sword Clash', 'Fire Arrow', 'Elephant', 'Slap', 'Cast Spell'],
    bEn: ['Pinpeat', 'Mohaori', 'Wedding', 'Chhaiyam', 'Romvong', 'Royal', 'War', 'Arak', 'Kun Khmer', 'Pagoda', 'Village', 'Horror', 'Comedy', 'Sad', 'Epic', 'Dawn', 'Midnight', 'Rain', 'River', 'Solo'],
    cEn: ['Slow', 'Medium', 'Fast', 'Soft', 'Powerful', 'Echo Far', 'Close', 'Stereo Mix', 'Classic', 'Sacred'],
    ref: ['roneat_ek_hit', 'roneat_thung', 'roneat_dek', 'kong_vong_thom', 'kong_vong_toch', 'kong_chai_big', 'sampho_hit', 'skor_thom_war', 'skor_chhaiyam', 'skor_arak', 'skor_dai', 'chhing_pair', 'krap_clack', 'chapei_pluck', 'takhe_slide', 'pin_angkor_arp', 'tro_sau_phrase', 'tro_ou_low', 'tro_khmer_sad', 'khloy_call', 'sralai_fanfare', 'royal_conch_horn', 'temple_bell_deep', 'dog_bark', 'ghost_laugh', 'sword_clash', 'arrow_fire', 'elephant_roar', 'slap', 'cast_spell'],
  },
  STY: {
    a: ['កសិកម្ម', 'ព្រេងនិទាន', 'ផ្សងព្រេង', 'ខ្មោចរន្ធត់', 'កំប្លែង', 'សុខភាព', 'គ្រួសារ', 'ចម្បាំង', 'ខ្មោចអាប', 'ម៉ាំមីអេហ្ស៊ីប', 'នាគទេវកថា', 'យក្ស Kaiju', 'វីរបុរស', 'ភ្ជុំបិណ្ឌ', 'អុំទូក', 'ចូលឆ្នាំខ្មែរ', 'សាលារៀន', 'កំប្លែងផ្សារ', 'ឡាយលក់', 'ស៊ើបអង្កេត', 'កម្មផល', 'ប្រកួតម្ហូប', 'ឆ្លងពេលវេលា', 'ហ្សុំប៊ី', 'រោងការ'],
    b: ['បាត់វត្ថុពិសិដ្ឋ', 'យល់ច្រឡំ', 'សត្រូវវាយប្រហារ', 'ព្យុះកណ្តាលយប់', 'លួចបំបាត់', 'តថ្លៃហួសហេតុ', 'ជួយអ្នកជិតខាង', 'បញ្ចូលរូប', 'ប្រឡងធំ', 'ការប្រណាំង', 'ទ្រព្យកប់ដី', 'អាថ៌កំបាំងវាំង', 'ជំងឺចម្លែក', 'បាត់កូន', 'សន្យាចាស់', 'ក្បត់មិត្ត', 'លះបង់', 'ប្រកួតស្នាដៃ', 'ដំណើរឆ្ងាយ', 'អត់ធ្មត់', 'កំណើតថ្មី', 'សង្គ្រោះភូមិ', 'ដណ្តើមយុត្តិធម៌', 'ជួបវិញ្ញាណ'],
    c: ['ភ្ញាក់ផ្អើល', 'សាមគ្គីឈ្នះ', 'កម្មផលតាមទាន់', 'សុំខមាទោស', 'តម្រុយភាគ២', 'សើចសប្បាយ', 'ទឹកភ្នែកកក់ក្តៅ', 'ជ័យជម្នះ', 'សុភាសិតខ្មែរ', 'ប្តូរចិត្តល្អ'],
    aEn: ['Farm', 'Folk', 'Adventure', 'Ghost', 'Comedy', 'Health', 'Family', 'Battle', 'Ap Horror', 'Egypt Horror', 'Dragon', 'Kaiju', 'Hero Team', 'Pchum Ben', 'Water Fest', 'New Year', 'School', 'Market Comedy', 'Live Sale', 'Detective', 'Karma', 'Cook Battle', 'Time Travel', 'Zombie', 'Wedding'],
    bEn: ['Lost Relic', 'Misunderstanding', 'Enemy Attack', 'Midnight Storm', 'Theft', 'Wild Bargain', 'Help Neighbor', 'Possession', 'Big Exam', 'Race', 'Buried Gold', 'Palace Secret', 'Strange Illness', 'Missing Child', 'Old Promise', 'Betrayal', 'Sacrifice', 'Skill Contest', 'Long Journey', 'Patience', 'Rebirth', 'Save Village', 'Justice', 'Spirit Encounter'],
    cEn: ['Plot Twist', 'Unity Wins', 'Karma Hits', 'Forgiveness', 'Part 2 Hook', 'Big Laugh', 'Happy Tears', 'Victory', 'Khmer Proverb', 'Redemption'],
    ref: ['farm', 'folk', 'adventure', 'ghost', 'comedy', 'health', 'family', 'battle', 'ap_horror', 'egypt_horror', 'dragon_legend', 'kaiju_city', 'hero_team', 'pchum_ben', 'water_festival', 'khmer_new_year', 'school_drama', 'market_comedy', 'live_selling', 'detective', 'karma_tale', 'cooking_battle', 'time_travel', 'zombie_survival', 'wedding_drama'],
  },
};

function decodeAt(catCode, idx0) {
  const p = POOLS[catCode];
  if (!p || idx0 < 0 || idx0 >= MEGA_60K_PER_CAT) return null;
  const nB = p.b.length;
  const nC = p.c.length;
  const ai = Math.floor(idx0 / (nB * nC)) % p.a.length;
  const bi = Math.floor(idx0 / nC) % nB;
  const ci = idx0 % nC;
  const num = String(idx0 + 1).padStart(4, '0');
  return {
    id: `M60_${catCode}_${num}`,
    category: catCode,
    index: idx0,
    km: `${p.a[ai]} · ${p.b[bi]} (${p.c[ci]})`,
    en: `${p.cEn[ci]} ${p.bEn[bi]} ${p.aEn[ai]}`,
    studioRef: p.ref[ai % p.ref.length],
  };
}

export function getMega60kItem(id) {
  const m = /^M60_([A-Z]{3})_(\d{4})$/.exec(String(id || ''));
  if (!m) return null;
  const idx = parseInt(m[2], 10) - 1;
  return decodeAt(m[1], idx);
}

export function getMega60kCategoryItems(catCode, offset = 0, limit = 50) {
  const s = Math.max(0, Math.min(MEGA_60K_PER_CAT, Number(offset) || 0));
  const e = Math.min(MEGA_60K_PER_CAT, s + Math.max(1, Math.min(6000, Number(limit) || 50)));
  const out = [];
  for (let i = s; i < e; i++) {
    const it = decodeAt(catCode, i);
    if (it) out.push(it);
  }
  return out;
}

export function searchMega60k({ category = 'ALL', query = '', limit = 50 } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const maxN = Math.max(1, Math.min(500, Number(limit) || 50));
  const cats = category && category !== 'ALL' ? [category] : MEGA_60K_CATEGORIES.map(c => c.code);
  const out = [];
  for (const code of cats) {
    const p = POOLS[code];
    if (!p) continue;
    for (let i = 0; i < MEGA_60K_PER_CAT && out.length < maxN; i++) {
      const it = decodeAt(code, i);
      if (!q || it.km.toLowerCase().includes(q) || it.en.toLowerCase().includes(q) || it.id.toLowerCase().includes(q)) {
        out.push(it);
      }
    }
    if (out.length >= maxN) break;
  }
  return out;
}

export function getMega60kStats() {
  return {
    total: MEGA_60K_TOTAL,
    perCategory: MEGA_60K_PER_CAT,
    categories: MEGA_60K_CATEGORIES.map(c => ({ ...c, count: MEGA_60K_PER_CAT })),
  };
}
