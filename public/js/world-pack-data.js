// Expanded World Asset Catalog: EXACTLY 10,000 NEW procedurally drawn 2D assets (10,419 across the whole studio!)
//   - 1,200 Places (300 Underground, 300 Cambodia Land, 300 Foreign/World Land, 300 Sky/Heaven/Space)
//   - 4,200 Characters (1,120 Humans, 1,060 Demons/Ghosts/Monsters, 1,020 Angels/Devas/Spirits, 1,000 Robots/Mechs)
//   - 1,800 Animals & Mythical Creatures
//   - 2,800 Objects, Magic Artifacts, Khmer/World Foods, Sci-Fi Props, Vehicles & Weapons
// Pure data (zero DOM/Canvas imports) so both Node.js server/tests and Browser share the exact same 10,000+ keys.
import { buildMegaAssets } from './world-pack-mega.js';

export const WORLD_COUNTS = {
  places: 1200,
  chars: 4200,
  animals: 1800,
  objects: 2800,
  totalNew: 10000,
};

// Shared rich color palettes (Khmer + fantasy + sci-fi + natural)
export const PALETTES = [
  { id: 'crimson', km: 'ក្រហម', en: 'Crimson', main: '#d8383a', dark: '#7c1e26', light: '#ff8a8a', accent: '#ffd166', glow: 'rgba(255,90,90,.48)' },
  { id: 'cobalt', km: 'ខៀវ', en: 'Cobalt', main: '#2d72d2', dark: '#1a3a70', light: '#8fc5ff', accent: '#ffe16a', glow: 'rgba(90,175,255,.48)' },
  { id: 'emerald', km: 'បៃតង', en: 'Emerald', main: '#2a9d68', dark: '#18543a', light: '#82ebb4', accent: '#f6d55c', glow: 'rgba(85,235,160,.48)' },
  { id: 'gold', km: 'មាស', en: 'Gold', main: '#e6b234', dark: '#8c6216', light: '#fff0a0', accent: '#fff6d6', glow: 'rgba(255,220,95,.54)' },
  { id: 'violet', km: 'ស្វាយ', en: 'Violet', main: '#7e48c8', dark: '#412070', light: '#cfacff', accent: '#5ff0ff', glow: 'rgba(175,115,255,.48)' },
  { id: 'sakura', km: 'ផ្កាឈូក', en: 'Sakura', main: '#e86fa2', dark: '#88345a', light: '#ffd0e6', accent: '#fff4d2', glow: 'rgba(255,150,200,.48)' },
  { id: 'cyan', km: 'ផ្ទៃមេឃ', en: 'Cyan', main: '#20b6c9', dark: '#105c6a', light: '#9ff4ff', accent: '#f8e16c', glow: 'rgba(70,240,255,.52)' },
  { id: 'amber', km: 'ទឹកក្រូច', en: 'Amber', main: '#e67e28', dark: '#864010', light: '#ffc886', accent: '#fff1a8', glow: 'rgba(255,160,65,.48)' },
  { id: 'obsidian', km: 'ខ្មៅ', en: 'Obsidian', main: '#2c2f3f', dark: '#141622', light: '#707898', accent: '#ff5268', glow: 'rgba(255,80,120,.42)' },
  { id: 'pearl', km: 'ស', en: 'Pearl', main: '#eef2f6', dark: '#8c9cb0', light: '#ffffff', accent: '#f0c23c', glow: 'rgba(220,240,255,.52)' },
  { id: 'teal', km: 'ត្បូងទឹក', en: 'Teal', main: '#1e8c84', dark: '#114d48', light: '#8ae8df', accent: '#ffd978', glow: 'rgba(70,225,210,.48)' },
  { id: 'bronze', km: 'សំរឹទ្ធ', en: 'Bronze', main: '#a86b3a', dark: '#5e3818', light: '#e8b98a', accent: '#f3d26b', glow: 'rgba(235,170,95,.42)' },
  { id: 'jade', km: 'មរកត', en: 'Jade', main: '#3bb284', dark: '#1a5c44', light: '#9af5ce', accent: '#ffe680', glow: 'rgba(100,240,180,.50)' },
  { id: 'indigo', km: 'ខៀវចាស់', en: 'Indigo', main: '#38469a', dark: '#1b2254', light: '#98a8ff', accent: '#ff85d0', glow: 'rgba(120,145,255,.48)' },
  { id: 'rose', km: 'ក្រហមផ្កា', en: 'Rose', main: '#cf3c6e', dark: '#6d1c3a', light: '#ff9ec0', accent: '#ffe69a', glow: 'rgba(255,105,160,.48)' },
  { id: 'silver', km: 'ប្រាក់', en: 'Silver', main: '#b8c4d0', dark: '#5d6875', light: '#f4f8fc', accent: '#58d5ff', glow: 'rgba(180,220,255,.48)' },
  { id: 'lime', km: 'បៃតងខ្ចី', en: 'Neon Lime', main: '#5ec93c', dark: '#2d6c18', light: '#befa96', accent: '#fff26a', glow: 'rgba(145,255,95,.48)' },
  { id: 'copper', km: 'ទង់ដែង', en: 'Copper', main: '#c86a42', dark: '#6e341e', light: '#f7b290', accent: '#78e6ff', glow: 'rgba(245,140,95,.44)' },
  { id: 'ice', km: 'ទឹកកក', en: 'Frost', main: '#8ed8f2', dark: '#367498', light: '#e8faff', accent: '#ffffff', glow: 'rgba(160,235,255,.56)' },
  { id: 'lava', km: 'ភ្លើងឡាវ៉ា', en: 'Lava', main: '#e84422', dark: '#5a160c', light: '#ffb84a', accent: '#fff080', glow: 'rgba(255,105,40,.58)' },
];

// =========================================================================
// 1. 400 NEW PLACES (100 Underground + 100 Cambodia + 100 Foreign + 100 Sky)
// =========================================================================
const UNDERGROUND_BASES = [
  ['crystal', 'ល្អាងគ្រីស្តាល់', 'Crystal Cavern', 'crystal_cave', true],
  ['lava', 'រូងភ្លើងនរក', 'Lava Underworld', 'lava_cave', true],
  ['dwarven', 'រោងជាងក្រោមដី', 'Underground Forge', 'forge_cave', true],
  ['mushroom', 'រូងផ្សិតភ្លឺ', 'Glow Mushroom Cave', 'mushroom_cave', true],
  ['subway', 'ស្ថានីយរថភ្លើងក្រោមដី', 'Subway Station', 'subway', true],
  ['bunker', 'បន្ទប់សម្ងាត់ក្រោមដី', 'Secret Bunker', 'bunker', true],
  ['tomb', 'ផ្នូរបុរាណកប់ដី', 'Ancient Tomb', 'tomb', true],
  ['mine', 'អណ្តូងរ៉ែ', 'Deep Mine Shaft', 'mine', true],
  ['dungeon', 'គុកក្រោមដី', 'Shadow Dungeon', 'dungeon', true],
  ['atlantis', 'នគរបាតសមុទ្រ', 'Sunken Kingdom', 'underwater', true],
  ['coral', 'បាតសមុទ្រផ្កាថ្ម', 'Coral Reef Floor', 'underwater', true],
  ['ice_cave', 'រូងទឹកកក', 'Frozen Ice Cavern', 'ice_cave', true],
  ['naga_hall', 'វិមាននាគរាជបាតទន្លេ', 'Naga River Palace', 'underwater', true],
  ['treasury', 'បន្ទប់កំណប់មាស', 'Treasure Vault', 'treasury', true],
  ['catacomb', 'ល្អាងឆ្អឹងបុរាណ', 'Ancient Catacombs', 'catacomb', true],
  ['bio_lab', 'មន្ទីរពិសោធន៍ក្រោមដី', 'Underground Bio-Lab', 'bunker', true],
  ['root_hall', 'សាលឫសឈើធំ', 'Giant Root Hollow', 'mushroom_cave', true],
  ['aquifer', 'បឹងក្រោមដី', 'Subterranean Lake', 'crystal_cave', true],
  ['temple_buried', 'ប្រាសាទកប់ក្រោមដី', 'Buried Temple', 'tomb', true],
  ['ninja_hide', 'រូងលាក់ខ្លួននីនចា', 'Hidden Cave Base', 'dungeon', true],
];

const LAND_KH_BASES = [
  ['angkor', 'ប្រាសាទអង្គរវត្ត', 'Angkor Wat', 'kh_angkor', false],
  ['bayon', 'ប្រាសាទបាយ័ន', 'Bayon Temple', 'kh_bayon', false],
  ['taprohm', 'ប្រាសាទតាព្រហ្ម', 'Ta Prohm Roots', 'kh_taprohm', false],
  ['preahvihear', 'ប្រាសាទព្រះវិហារ', 'Preah Vihear Cliff', 'kh_cliff_temple', false],
  ['kohrong', 'ឆ្នេរកោះរ៉ុង', 'Koh Rong Beach', 'beach', false],
  ['tonlesap', 'ភូមិបណ្តែតទឹកទន្លេសាប', 'Tonle Sap Floating Village', 'floating_village', false],
  ['bokor', 'ភ្នំបូកគោ', 'Bokor Misty Mountain', 'mist_mountain', false],
  ['kulen', 'ទឹកធ្លាក់ភ្នំគូលែន', 'Kulen Waterfall', 'waterfall', false],
  ['indep', 'វិមានឯករាជ្យភ្នំពេញ', 'Independence Monument', 'kh_monument', false],
  ['watphnom', 'វត្តភ្នំ', 'Wat Phnom', 'kh_pagoda', false],
  ['kep', 'ឆ្នេរកែប', 'Kep Seaside', 'beach', false],
  ['kampot', 'ចម្ការម្រេចកំពត', 'Kampot Pepper Farm', 'farm_hills', false],
  ['kratie', 'ទន្លេផ្សោតក្រចេះ', 'Kratie Dolphin River', 'floating_village', false],
  ['yeaklaom', 'បឹងយក្សឡោមរតនគិរី', 'Yeak Laom Lake', 'waterfall', false],
  ['pubstreet', 'ផាប់ស្ទ្រីតសៀមរាប', 'Siem Reap Night Street', 'night_street', false],
  ['battambang', 'ឡូរីបាត់ដំបង', 'Battambang Bamboo Rail', 'kh_rail', false],
  ['cardamom', 'ជួរភ្នំក្រវាញ', 'Cardamom Jungle', 'jungle_deep', false],
  ['chaktomuk', 'កំពង់ផែចតុមុខ', 'Chaktomuk Riverfront', 'kh_monument', false],
  ['kohdach', 'កោះដាច់តម្បាញសូត្រ', 'Koh Dach Silk Island', 'kh_pagoda', false],
  ['mondulkiri', 'ភ្នំមណ្ឌលគិរី', 'Mondulkiri Highlands', 'farm_hills', false],
];

const LAND_WORLD_BASES = [
  ['tokyo', 'ទីក្រុងតូក្យូ ជប៉ុន', 'Tokyo Neon Japan', 'w_japan_city', false, 'JP'],
  ['kyoto', 'វត្តក្យូតូ សាគូរ៉ា', 'Kyoto Sakura Shrine', 'w_japan_shrine', false, 'JP'],
  ['fuji', 'ភ្នំហ្វូជី ជប៉ុន', 'Mount Fuji Japan', 'w_fuji', false, 'JP'],
  ['seoul', 'វាំងសេអ៊ូល កូរ៉េ', 'Seoul Palace Korea', 'w_korea', false, 'KR'],
  ['greatwall', 'មហាកំផែងចិន', 'Great Wall China', 'w_china_wall', false, 'CN'],
  ['china_bamboo', 'ភូមិឫស្សីចិន', 'China Bamboo Village', 'w_china_bamboo', false, 'CN'],
  ['paris', 'ប៉មអេហ្វែល ប៉ារីស', 'Paris Eiffel Tower', 'w_paris', false, 'FR'],
  ['london', 'ប៊ីកបេន ឡុងដ៍', 'London Big Ben', 'w_london', false, 'GB'],
  ['venice', 'ព្រែកវេនីស អ៊ីតាលី', 'Venice Canal Italy', 'w_venice', false, 'IT'],
  ['rome', 'កូឡូសេអូម រ៉ូម', 'Rome Colosseum', 'w_rome', false, 'IT'],
  ['nyc', 'ញូវយ៉ក អាមេរិក', 'New York Skyline', 'w_nyc', false, 'US'],
  ['egypt', 'ពីរ៉ាមីត អេហ្ស៊ីប', 'Egypt Pyramids', 'w_egypt', false, 'EG'],
  ['santorini', 'សាន់តូរីនី ក្រិក', 'Santorini Greece', 'w_greece', false, 'GR'],
  ['alps', 'ភ្នំទឹកកកស្វីស', 'Swiss Snowy Alps', 'w_snow', false, 'CH'],
  ['aurora', 'ពន្លឺអូរ៉ូរ៉ា អ៊ីស្លង់', 'Iceland Aurora', 'w_aurora', false, 'IS'],
  ['amazon', 'ព្រៃអាម៉ាហ្សូន ប្រេស៊ីល', 'Amazon Rainforest', 'jungle_deep', false, 'BR'],
  ['savanna', 'វាលស្មៅអាហ្វ្រិក', 'African Savanna', 'w_savanna', false, 'KE'],
  ['desert', 'អូអាស៊ីសវាលខ្សាច់', 'Desert Oasis', 'w_egypt', false, 'AE'],
  ['castle', 'ប្រាសាទអឺរ៉ុបបុរាណ', 'Medieval Castle', 'w_castle', false, 'DE'],
  ['cyber', 'ទីក្រុងអនាគតសាយប័រ', 'Cyberpunk Metropolis', 'w_cyber', false, 'SG'],
];

const SKY_BASES = [
  ['heaven', 'ស្ថានសួគ៌មាស', 'Golden Heaven', 's_heaven', false],
  ['indra', 'វិមានព្រះឥន្ទ្រ', 'Indra Sky Palace', 's_heaven', false],
  ['rainbow', 'ស្ពានឥន្ទធនូ', 'Rainbow Sky Bridge', 's_rainbow', false],
  ['cloud_city', 'ទីក្រុងលើពពក', 'Cloud City', 's_cloud_city', false],
  ['float_isl', 'កោះហោះលើមេឃ', 'Floating Sky Island', 's_floating_island', false],
  ['meru', 'ភ្នំព្រះសុមេរុ', 'Mount Meru Peak', 's_meru', false],
  ['lotus_sky', 'សួនផ្កាឈូកទិព្វ', 'Celestial Lotus Garden', 's_heaven', false],
  ['sky_gate', 'ទ្វារមាសស្ថានសួគ៌', 'Heavenly Gate', 's_gate', false],
  ['star_temple', 'ប្រាសាទផ្កាយ', 'Starlight Temple', 's_star_temple', false],
  ['airship_deck', 'នាវាហោះលើមេឃ', 'Sky Airship Deck', 's_airship', false],
  ['space_stn', 'ស្ថានីយអវកាស', 'Space Station', 's_space_stn', true],
  ['spaceship', 'ក្នុងយានអវកាស', 'Starship Bridge', 's_space_stn', true],
  ['moon', 'ផ្ទៃព្រះចន្ទ', 'Lunar Surface', 's_moon', false],
  ['mars', 'ភពអង្គារ', 'Mars Red Canyon', 's_mars', false],
  ['crystal_pl', 'ភពគ្រីស្តាល់', 'Crystal Planet', 's_alien', false],
  ['ice_pl', 'ភពទឹកកក', 'Frozen Exoplanet', 's_alien', false],
  ['candy_pl', 'ភពស្ករគ្រាប់', 'Candy Sky World', 's_candy', false],
  ['fire_pl', 'ភពភ្លើង', 'Solar Flare World', 's_mars', false],
  ['galaxy', 'គន្លងកាឡាក់ស៊ី', 'Galaxy Nebula', 's_galaxy', false],
  ['sky_forest', 'ព្រៃពពកទេពអប្សរ', 'Apsara Cloud Forest', 's_floating_island', false],
];

const PLACE_VARIANTS = [
  ['dawn', 'ព្រលឹម', 'Dawn', 'dawn', 0],
  ['golden', 'មាស', 'Golden', 'day', 3],
  ['mystic', 'អាថ៌កំបាំង', 'Mystic', 'dusk', 4],
  ['neon', 'រាត្រី', 'Night', 'night', 6],
  ['stormy', 'រដូវផ្គរ', 'Tempest', 'dusk', 1],
];

function buildPlaces() {
  const out = [];
  const addRealm = (bases, realm, prefix) => {
    for (let bi = 0; bi < bases.length; bi++) {
      const [id, km, en, motif, indoor, country] = bases[bi];
      for (let vi = 0; vi < 5; vi++) {
        const [vid, vkm, ven, timeHint, palOffset] = PLACE_VARIANTS[vi];
        const pal = PALETTES[(bi * 3 + palOffset + vi * 2) % PALETTES.length];
        out.push({
          key: `${prefix}_${id}_${vid}`,
          km: vi === 0 ? km : `${km} (${vkm})`,
          en: vi === 0 ? en : `${en} (${ven})`,
          realm,
          motif,
          indoor: Boolean(indoor),
          timeHint,
          country: country || (realm === 'land_kh' ? 'KH' : ''),
          main: pal.main,
          dark: pal.dark,
          light: pal.light,
          accent: pal.accent,
          glow: pal.glow,
          variant: vi,
          seed: bi * 17 + vi * 7 + (prefix.charCodeAt(1) || 0),
        });
      }
    }
  };
  addRealm(UNDERGROUND_BASES, 'underground', 'wp_u');
  addRealm(LAND_KH_BASES, 'land_kh', 'wp_kh');
  addRealm(LAND_WORLD_BASES, 'land_world', 'wp_w');
  addRealm(SKY_BASES, 'sky', 'wp_s');
  return out;
}

// =========================================================================
// 2. 1,400 NEW CHARACTERS (420 Humans + 360 Demons + 320 Angels + 300 Robots)
// =========================================================================
const HUMAN_ARCHETYPES = [
  // Khmer traditional & modern
  ['apsara', 'របាំអប្សរា', 'Apsara Dancer', 'f', 'adult', 'apsara', 'long', 'sarong', 'none', 'none', 'none'],
  ['bokator', 'អ្នកក្បាច់គុនល្បុក្កតោ', 'Bokator Fighter', 'm', 'adult', 'krama_head', 'short', 'pants', 'none', 'none', 'none'],
  ['boxer', 'អ្នកប្រដាល់គុនខ្មែរ', 'Kun Khmer Boxer', 'm', 'young', 'band', 'spiky', 'shorts', 'none', 'none', 'none'],
  ['lakhon', 'តួល្ខោនបាសាក់', 'Bassac Actor', 'm', 'adult', 'mukot', 'short', 'sarong', 'none', 'none', 'royal_cape'],
  ['silk_weaver', 'អ្នកត្បាញសូត្រ', 'Silk Weaver', 'f', 'adult', 'none', 'bun', 'sarong', 'none', 'none', 'none'],
  ['lotus_girl', 'នារីលក់ផ្កាឈូក', 'Lotus Seller', 'f', 'young', 'palm', 'pony', 'sarong', 'none', 'none', 'none'],
  ['boat_racer', 'កីឡាករអុំទូកង', 'Boat Racer', 'm', 'young', 'band', 'short', 'shorts', 'none', 'none', 'none'],
  ['hermit', 'តាឥសី', 'Forest Hermit', 'm', 'elder', 'hermit_hat', 'bald', 'sarong', 'none', 'none', 'wizard_cloak'],
  ['queen_kh', 'ព្រះមហាក្សត្រិយានី', 'Khmer Queen', 'f', 'adult', 'mukot', 'bun', 'sarong', 'none', 'none', 'royal_cape'],
  ['kh_prince', 'រាជបុត្រខ្មែរ', 'Khmer Prince', 'm', 'young', 'mukot', 'short', 'sarong', 'none', 'none', 'royal_cape'],
  ['pilot', 'អ្នកបើកយន្តហោះ', 'Pilot', 'm', 'adult', 'pilot', 'short', 'pants', 'none', 'none', 'none'],
  ['astronaut', 'អវកាសយានិក', 'Astronaut', 'm', 'adult', 'astro', 'short', 'pants', 'none', 'none', 'jetpack'],
  ['astro_f', 'អវកាសយានិកស្រី', 'Astronaut Girl', 'f', 'adult', 'astro', 'pony', 'pants', 'none', 'none', 'jetpack'],
  ['firefighter', 'អ្នកពន្លត់អគ្គិភ័យ', 'Firefighter', 'm', 'adult', 'fire_helm', 'short', 'pants', 'none', 'none', 'none'],
  ['scientist', 'អ្នកវិទ្យាសាស្ត្រ', 'Scientist', 'f', 'adult', 'glasses', 'bun', 'skirt', 'none', 'none', 'none'],
  ['detective', 'អ្នកស៊ើបអង្កេត', 'Detective', 'm', 'adult', 'fedora', 'short', 'pants', 'none', 'none', 'coat_cape'],
  ['hacker', 'អ្នកសរសេរកូដ', 'Tech Hacker', 'm', 'young', 'hoodie', 'spiky', 'pants', 'none', 'none', 'none'],
  ['superhero', 'វីរបុរស', 'Superhero', 'm', 'adult', 'mask_hero', 'spiky', 'pants', 'none', 'none', 'hero_cape'],
  ['superhero_f', 'វីរនារី', 'Super Heroine', 'f', 'young', 'mask_hero', 'pony', 'skirt', 'none', 'none', 'hero_cape'],
  ['archer', 'អ្នកបាញ់ធ្នូ', 'Forest Archer', 'f', 'young', 'hoodie', 'long', 'pants', 'none', 'none', 'coat_cape'],
  ['knight', 'អស្សបុរសដាវ', 'Royal Knight', 'm', 'adult', 'knight', 'short', 'pants', 'none', 'none', 'royal_cape'],
  ['samurai', 'សាមូរ៉ៃជប៉ុន', 'Samurai', 'm', 'adult', 'kabuto', 'short', 'sarong', 'none', 'none', 'royal_cape'],
  ['ninja', 'នីនចា', 'Ninja', 'm', 'young', 'ninja', 'spiky', 'pants', 'none', 'none', 'hero_cape'],
  ['kunoichi', 'នីនចាស្រី', 'Kunoichi', 'f', 'young', 'ninja', 'pony', 'skirt', 'none', 'none', 'hero_cape'],
  ['geisha', 'នារីជប៉ុនគីម៉ូណូ', 'Kimono Lady', 'f', 'young', 'flower_pin', 'bun', 'sarong', 'none', 'none', 'none'],
  ['hanbok_f', 'នារីកូរ៉េហាន់បុក', 'Hanbok Princess', 'f', 'young', 'flower_pin', 'bun', 'sarong', 'none', 'none', 'none'],
  ['kungfu', 'គ្រូក្បាច់គុនចិន', 'Kung Fu Master', 'm', 'elder', 'band', 'bald', 'pants', 'none', 'none', 'coat_cape'],
  ['pharaoh', 'ស្តេចអេហ្ស៊ីប', 'Pharaoh', 'm', 'adult', 'pharaoh', 'short', 'sarong', 'none', 'none', 'royal_cape'],
  ['viking', 'អ្នកចម្បាំងវ៉ាឃីង', 'Viking Warrior', 'm', 'adult', 'viking', 'short', 'pants', 'none', 'none', 'royal_cape'],
  ['pirate', 'ចោរសមុទ្រ', 'Pirate Captain', 'm', 'adult', 'pirate', 'short', 'pants', 'none', 'none', 'coat_cape'],
  ['cowboy', 'អ្នកជិះសេះខៅប៊យ', 'Cowboy', 'm', 'adult', 'cowboy', 'short', 'pants', 'none', 'none', 'none'],
  ['wizard', 'គ្រូធ្មប់វេទមន្ត', 'Grand Wizard', 'm', 'elder', 'wizard', 'bald', 'sarong', 'none', 'none', 'wizard_cloak'],
  ['witch', 'មេធ្មប់ស្រី', 'Magic Witch', 'f', 'young', 'witch', 'long', 'skirt', 'none', 'none', 'wizard_cloak'],
  ['explorer', 'អ្នកស្រាវជ្រាវ', 'Explorer', 'm', 'young', 'safari', 'short', 'shorts', 'none', 'none', 'none'],
  ['miner', 'កម្មកររ៉ែក្រោមដី', 'Cave Miner', 'm', 'adult', 'miner', 'short', 'pants', 'none', 'none', 'none'],
  ['diver', 'អ្នកមុជទឹក', 'Deep Sea Diver', 'f', 'young', 'astro', 'pony', 'pants', 'none', 'none', 'none'],
  ['magician', 'គ្រូសិល្ប៍', 'Magician', 'm', 'adult', 'tophat', 'short', 'pants', 'none', 'none', 'coat_cape'],
  ['clown', 'តួកំប្លែងសៀក', 'Circus Clown', 'm', 'young', 'party', 'spiky', 'pants', 'none', 'none', 'none'],
  ['kid_scout', 'កុមារកាយរឹទ្ធិ', 'Boy Scout', 'm', 'child', 'safari', 'spiky', 'shorts', 'none', 'none', 'none'],
  ['kidf_fairy', 'ក្មេងស្រីឈុតផ្កា', 'Flower Girl', 'f', 'child', 'flower_pin', 'bob', 'skirt', 'none', 'none', 'none'],
  ['kpop', 'តារាប៉ុបកូរ៉េ', 'Pop Idol', 'f', 'young', 'headset', 'long', 'skirt', 'none', 'none', 'none'],
  ['eskimo', 'អ្នករស់នៅទឹកកក', 'Arctic Nomad', 'm', 'young', 'hoodie', 'short', 'pants', 'none', 'none', 'coat_cape'],
];

const DEMON_ARCHETYPES = [
  ['yak_king', 'ស្តេចយក្ស', 'Yaksha King', 'm', 'giant', 'yak_crown', 'demon_curve', 'bat_demon', 'devil_tail', 'royal_cape'],
  ['yak_queen', 'រាជិនីយក្ខិនី', 'Yakshini Queen', 'f', 'giant', 'yak_crown', 'demon_curve', 'bat_demon', 'devil_tail', 'royal_cape'],
  ['fire_demon', 'បិសាចភ្លើង', 'Fire Demon', 'm', 'adult', 'none', 'flame_horns', 'flame_wings', 'devil_tail', 'tattered'],
  ['ice_demon', 'បិសាចទឹកកក', 'Frost Demon', 'm', 'adult', 'none', 'crystal_horns', 'crystal_wings', 'devil_tail', 'tattered'],
  ['shadow_fiend', 'បិសាចស្រមោល', 'Shadow Fiend', 'm', 'adult', 'hoodie', 'demon_curve', 'shadow_wings', 'devil_tail', 'tattered'],
  ['imp', 'បិសាចតូច', 'Mischief Imp', 'm', 'child', 'none', 'small_horns', 'bat_demon', 'devil_tail', 'none'],
  ['imp_f', 'បិសាចស្រីតូច', 'Cute Imp Girl', 'f', 'child', 'none', 'small_horns', 'bat_demon', 'devil_tail', 'none'],
  ['vampire', 'បិសាចជញ្ជក់ឈាម', 'Vampire Lord', 'm', 'adult', 'none', 'none', 'bat_demon', 'none', 'royal_cape'],
  ['vampire_f', 'នារីវ៉ាំផាយអឺ', 'Vampire Lady', 'f', 'young', 'tiara', 'none', 'bat_demon', 'none', 'royal_cape'],
  ['oni', 'យក្សអូនី', 'Oni Warrior', 'm', 'giant', 'oni_mask', 'oni_spike', 'none', 'dragon_tail', 'tattered'],
  ['skull_knight', 'អស្សបុរសគ្រោងឆ្អឹង', 'Skeleton Knight', 'm', 'adult', 'skull_helm', 'ram_horns', 'bone_wings', 'none', 'tattered'],
  ['reaper', 'វិញ្ញាណកំណាច', 'Soul Reaper', 'm', 'adult', 'hoodie', 'none', 'shadow_wings', 'none', 'tattered'],
  ['ghost_kh', 'ខ្មោចព្រាយ', 'Khmer Spirit Ghost', 'f', 'adult', 'none', 'none', 'none', 'none', 'none'],
  ['ghost_banana', 'ខ្មោចដើមចេក', 'Banana Tree Ghost', 'f', 'young', 'flower_pin', 'none', 'none', 'none', 'none'],
  ['ghost_bride', 'ខ្មោចកូនក្រមុំ', 'Ghost Bride', 'f', 'young', 'tiara', 'none', 'shadow_wings', 'none', 'none'],
  ['goblin', 'កូនយក្សហ្គូប្លីន', 'Forest Goblin', 'm', 'child', 'none', 'small_horns', 'none', 'devil_tail', 'none'],
  ['orc', 'យក្សសង្គ្រាមអក', 'Orc Warlord', 'm', 'giant', 'none', 'oni_spike', 'none', 'none', 'tattered'],
  ['werewolf', 'បិសាចមនុស្សចចក', 'Werewolf', 'm', 'adult', 'none', 'wolf_ears', 'none', 'kitsune_tail', 'tattered'],
  ['mummy', 'សាកសពម៉ាំមី', 'Ancient Mummy', 'm', 'adult', 'pharaoh', 'none', 'none', 'none', 'tattered'],
  ['zombie', 'ខ្មោចហ្សុំប៊ី', 'Zombie', 'm', 'adult', 'none', 'none', 'none', 'none', 'tattered'],
  ['swamp_beast', 'បិសាចភក់', 'Swamp Monster', 'm', 'giant', 'none', 'antler_dark', 'none', 'dragon_tail', 'tattered'],
  ['lava_titan', 'យក្សថ្មភ្នំភ្លើង', 'Lava Titan', 'm', 'giant', 'none', 'flame_horns', 'flame_wings', 'dragon_tail', 'none'],
  ['dark_witch', 'មេធ្មប់ងងឹត', 'Dark Sorceress', 'f', 'adult', 'witch', 'demon_curve', 'shadow_wings', 'none', 'wizard_cloak'],
  ['tengu', 'បិសាចបក្សី', 'Tengu Demon', 'm', 'adult', 'oni_mask', 'small_horns', 'bat_demon', 'none', 'tattered'],
  ['sea_demon', 'បិសាចសមុទ្រ', 'Abyss Demon', 'm', 'giant', 'yak_crown', 'crystal_horns', 'crystal_wings', 'mermaid_tail', 'tattered'],
  ['thunder_ogre', 'យក្សរន្ទះ', 'Thunder Ogre', 'm', 'giant', 'yak_crown', 'ram_horns', 'flame_wings', 'devil_tail', 'royal_cape'],
  ['jiangshi', 'ខ្មោចលោត', 'Hopping Jiangshi', 'm', 'adult', 'jiangshi', 'none', 'none', 'none', 'royal_cape'],
  ['banshee', 'វិញ្ញាណស្រែកយំ', 'Wailing Banshee', 'f', 'adult', 'none', 'none', 'shadow_wings', 'none', 'tattered'],
  ['bone_king', 'ស្តេចគ្រោងឆ្អឹង', 'Bone Emperor', 'm', 'giant', 'yak_crown', 'demon_curve', 'bone_wings', 'devil_tail', 'royal_cape'],
  ['krong_reap', 'មហាយក្សក្រុងរាពណ៍', 'Ten-Crown Yaksha', 'm', 'giant', 'yak_crown', 'flame_horns', 'gold_angel', 'devil_tail', 'royal_cape'],
];

const ANGEL_ARCHETYPES = [
  ['indra_deva', 'ព្រះឥន្ទ្រ', 'Indra Deva', 'm', 'adult', 'mukot', 'gold_halo', 'gold_angel', 'none', 'royal_cape'],
  ['apsara_gold', 'ទេពអប្សរទិព្វ', 'Celestial Apsara', 'f', 'young', 'apsara', 'lotus_halo', 'angel_feather', 'none', 'royal_cape'],
  ['seraph', 'ទេវតាស្លាបប្រាំមួយ', 'Seraphim', 'm', 'adult', 'mukot', 'rainbow_halo', 'seraph_wings', 'none', 'royal_cape'],
  ['archangel', 'មហាទេវតា', 'Archangel', 'm', 'adult', 'tiara', 'gold_halo', 'gold_angel', 'none', 'hero_cape'],
  ['guardian', 'ទេវតាការពារ', 'Guardian Angel', 'f', 'young', 'tiara', 'star_halo', 'angel_feather', 'none', 'hero_cape'],
  ['cherub', 'កូនទេវតា', 'Baby Cherub', 'm', 'child', 'none', 'gold_halo', 'angel_feather', 'none', 'none'],
  ['cherub_f', 'កូនទេវតាស្រី', 'Little Angel', 'f', 'child', 'flower_pin', 'gold_halo', 'fairy_wings', 'none', 'none'],
  ['fairy', 'នាងទេពអក្សរព្រៃ', 'Forest Fairy', 'f', 'child', 'flower_pin', 'star_halo', 'fairy_wings', 'none', 'none'],
  ['pixie', 'ព្រាយទេពតូច', 'Sky Pixie', 'f', 'child', 'none', 'rainbow_halo', 'fairy_wings', 'none', 'none'],
  ['garuda', 'គ្រុឌទេព', 'Golden Garuda', 'm', 'giant', 'yak_crown', 'gold_halo', 'flame_wings', 'dragon_tail', 'royal_cape'],
  ['kinnara', 'កិន្នរ', 'Kinnara', 'm', 'young', 'mukot', 'lotus_halo', 'angel_feather', 'none', 'none'],
  ['kinnari', 'កិន្នរី', 'Kinnari', 'f', 'young', 'apsara', 'lotus_halo', 'angel_feather', 'none', 'none'],
  ['moon_goddess', 'ទេពធីតាព្រះចន្ទ', 'Moon Goddess', 'f', 'young', 'tiara', 'star_halo', 'crystal_wings', 'none', 'wizard_cloak'],
  ['sun_god', 'ទេវបុត្រព្រះអាទិត្យ', 'Sun God', 'm', 'adult', 'mukot', 'rainbow_halo', 'flame_wings', 'none', 'royal_cape'],
  ['rain_deva', 'ទេវតាភ្លៀង', 'Rain Deity', 'f', 'adult', 'apsara', 'lotus_halo', 'crystal_wings', 'none', 'royal_cape'],
  ['wind_spirit', 'ទេវតាខ្យល់', 'Wind Spirit', 'm', 'young', 'band', 'star_halo', 'aurora_wings', 'none', 'hero_cape'],
  ['forest_elf', 'អែលហ្វ៍ព្រៃ', 'Forest Elf', 'f', 'young', 'flower_pin', 'lotus_halo', 'fairy_wings', 'none', 'coat_cape'],
  ['mermaid', 'នាងមច្ឆា', 'Mermaid Princess', 'f', 'young', 'tiara', 'star_halo', 'crystal_wings', 'mermaid_tail', 'none'],
  ['star_guard', 'អ្នកការពារផ្កាយ', 'Star Guardian', 'f', 'young', 'tiara', 'star_halo', 'aurora_wings', 'none', 'hero_cape'],
  ['phoenix_sp', 'ទេវតាហង្សភ្លើង', 'Phoenix Spirit', 'f', 'adult', 'apsara', 'gold_halo', 'flame_wings', 'kitsune_tail', 'royal_cape'],
  ['dragon_deva', 'ទេវតានាគ', 'Celestial Naga', 'm', 'adult', 'mukot', 'lotus_halo', 'crystal_wings', 'dragon_tail', 'royal_cape'],
  ['ice_queen', 'រាជិនីទឹកកក', 'Ice Queen', 'f', 'adult', 'tiara', 'crystal_halo', 'crystal_wings', 'none', 'royal_cape'],
  ['cloud_deva', 'ទេវតាពពក', 'Cloud Spirit', 'm', 'young', 'none', 'rainbow_halo', 'aurora_wings', 'none', 'none'],
  ['rainbow_f', 'ទេពធីតាឥន្ទធនូ', 'Rainbow Goddess', 'f', 'young', 'apsara', 'rainbow_halo', 'aurora_wings', 'none', 'royal_cape'],
  ['valkyrie', 'វីរនារីស្ថានសួគ៌', 'Valkyrie', 'f', 'adult', 'knight', 'gold_halo', 'gold_angel', 'none', 'hero_cape'],
  ['sage_deva', 'មហាឥសីទេព', 'Celestial Sage', 'm', 'elder', 'hermit_hat', 'lotus_halo', 'gold_angel', 'none', 'wizard_cloak'],
  ['kitsune_sp', 'ទេវតាកញ្ជ្រោងកន្ទុយប្រាំបួន', 'Spirit Kitsune', 'f', 'young', 'flower_pin', 'star_halo', 'none', 'kitsune_tail', 'royal_cape'],
  ['jade_emperor', 'ព្រះចៅស្ថានសួគ៌', 'Jade Emperor', 'm', 'elder', 'mukot', 'gold_halo', 'seraph_wings', 'none', 'royal_cape'],
  ['lotus_child', 'កុមារផ្កាឈូកទិព្វ', 'Lotus Spirit Child', 'f', 'child', 'flower_pin', 'lotus_halo', 'fairy_wings', 'none', 'none'],
  ['thunder_deva', 'ទេវតារន្ទះ', 'Storm Deva', 'm', 'adult', 'mukot', 'crystal_halo', 'aurora_wings', 'none', 'royal_cape'],
  ['healing_ang', 'ទេវតាព្យាបាល', 'Healing Angel', 'f', 'adult', 'tiara', 'gold_halo', 'angel_feather', 'none', 'none'],
  ['time_deva', 'ទេវតាពេលវេលា', 'Chronos Angel', 'm', 'adult', 'mukot', 'star_halo', 'seraph_wings', 'none', 'wizard_cloak'],
];

const ROBOT_ARCHETYPES = [
  ['worker_bot', 'មនុស្សយន្តកម្មករ', 'Worker Bot', 'robot_box', 'bars', 'none', 'none', 1.0, 1.15],
  ['rescue_bot', 'មនុស្សយន្តសង្គ្រោះ', 'Rescue Bot', 'robot_mech', 'core', 'jetpack', 'none', 1.12, 1.22],
  ['medic_bot', 'មនុស្សយន្តពេទ្យ', 'Medic Bot', 'robot_nano', 'cross', 'none', 'none', 0.92, 1.08],
  ['police_bot', 'មនុស្សយន្តប៉ូលិស', 'Police Bot', 'robot_cyber', 'neon', 'jetpack', 'none', 1.06, 1.12],
  ['ninja_bot', 'មនុស្សយន្តនីនចា', 'Ninja Bot', 'robot_cyber', 'neon', 'blade_wings', 'none', 0.98, 1.02],
  ['samurai_bot', 'មនុស្សយន្តសាមូរ៉ៃ', 'Samurai Mech', 'robot_mech', 'gold', 'blade_wings', 'kabuto', 1.14, 1.2],
  ['knight_bot', 'មនុស្សយន្តអស្សបុរស', 'Knight Bot', 'robot_gold', 'gold', 'hero_cape', 'knight', 1.1, 1.18],
  ['dragon_mech', 'មនុស្សយន្តនាគយក្ស', 'Dragon Mech', 'robot_mech', 'core', 'flame_wings', 'dragon_horn', 1.32, 1.3],
  ['titan_mech', 'មនុស្សយន្តយក្សទីតាន', 'Titan Mech', 'robot_mech', 'core', 'jetpack', 'none', 1.45, 1.35],
  ['drone_bot', 'មនុស្សយន្តដ្រូន', 'Hover Drone Bot', 'robot_nano', 'cute', 'jetpack', 'none', 0.72, 1.1],
  ['nano_cute', 'មនុស្សយន្តតូចគួរឲ្យស្រឡាញ់', 'Cute Nano Bot', 'robot_nano', 'cute', 'none', 'none', 0.68, 1.15],
  ['maid_bot', 'មនុស្សយន្តជំនួយការ', 'Helper Bot', 'robot_nano', 'cute', 'none', 'flower_pin', 0.88, 1.04],
  ['chef_bot', 'មនុស្សយន្តចុងភៅ', 'Chef Bot', 'robot_box', 'bars', 'none', 'chef', 0.98, 1.1],
  ['farm_bot', 'មនុស្សយន្តកសិករ', 'Farm Bot', 'robot_box', 'bars', 'none', 'palm', 1.0, 1.12],
  ['space_bot', 'មនុស្សយន្តអវកាស', 'Space Bot', 'robot_cyber', 'core', 'jetpack', 'astro', 1.04, 1.12],
  ['sub_bot', 'មនុស្សយន្តបាតសមុទ្រ', 'Deep Sea Bot', 'robot_mech', 'core', 'jetpack', 'none', 1.08, 1.2],
  ['solar_bot', 'មនុស្សយន្តព្រះអាទិត្យ', 'Solar Bot', 'robot_gold', 'gold', 'aurora_wings', 'gold_halo', 1.08, 1.12],
  ['cryo_bot', 'មនុស្សយន្តទឹកកក', 'Cryo Bot', 'robot_cyber', 'neon', 'crystal_wings', 'none', 1.02, 1.1],
  ['lava_bot', 'មនុស្សយន្តភ្នំភ្លើង', 'Magma Mech', 'robot_mech', 'core', 'flame_wings', 'flame_horns', 1.2, 1.28],
  ['royal_bot', 'មនុស្សយន្តរាជវាំងមាស', 'Royal Gold Bot', 'robot_gold', 'gold', 'gold_angel', 'mukot', 1.12, 1.14],
  ['shadow_bot', 'មនុស្សយន្តស្រមោល', 'Stealth Bot', 'robot_cyber', 'neon', 'shadow_wings', 'ninja', 1.0, 1.05],
  ['dj_bot', 'មនុស្សយន្តតន្ត្រី', 'DJ Music Bot', 'robot_nano', 'bars', 'aurora_wings', 'headset', 0.92, 1.08],
  ['teacher_bot', 'មនុស្សយន្តគ្រូបង្រៀន', 'Tutor Bot', 'robot_box', 'bars', 'none', 'glasses', 0.95, 1.06],
  ['alien_bot', 'មនុស្សយន្តភពក្រៅ', 'Alien Cyborg', 'robot_cyber', 'neon', 'aurora_wings', 'antler_dark', 1.02, 1.02],
  ['holo_ai', 'មនុស្សយន្តហូឡូក្រាម', 'Hologram AI', 'robot_nano', 'neon', 'aurora_wings', 'star_halo', 0.96, 1.0],
  ['steampunk', 'មនុស្សយន្តម៉ាស៊ីនចំហាយ', 'Clockwork Bot', 'robot_box', 'gold', 'blade_wings', 'tophat', 1.02, 1.14],
  ['crystal_bot', 'មនុស្សយន្តគ្រីស្តាល់', 'Crystal Bot', 'robot_gold', 'neon', 'crystal_wings', 'none', 1.05, 1.1],
  ['tank_bot', 'មនុស្សយន្តរថក្រោះ', 'Armored Bot', 'robot_mech', 'core', 'jetpack', 'knight', 1.28, 1.32],
  ['angel_bot', 'មនុស្សយន្តទេវតា', 'Seraph Mech', 'robot_gold', 'gold', 'seraph_wings', 'gold_halo', 1.15, 1.16],
  ['demon_bot', 'មនុស្សយន្តបិសាច', 'Mecha Demon', 'robot_mech', 'core', 'bat_demon', 'demon_curve', 1.24, 1.26],
];

const SKIN_HUMAN = ['#c88b62', '#d2976b', '#dc9f74', '#e6b288', '#f0c8a4', '#9e6b48', '#b8825a'];
const SKIN_DEMON = ['#4f8c44', '#b83232', '#6d448c', '#2e3858', '#8c3a24', '#386e68', '#52485c', '#c85028', '#3c4c78', '#882848', '#d2dde6', '#60783c'];
const SKIN_ANGEL = ['#f8dec4', '#fbe8d4', '#f2cfb0', '#e6f4ff', '#fff2d6', '#fae0ec'];
const HAIR_COLS = ['#1c1614', '#2c1e1a', '#4a3022', '#c89a4a', '#d8d4cc', '#b8323a', '#3068b8', '#7c48a8', '#e67aa2', '#26948a'];

function buildChars() {
  const out = [];
  // 420 Humans = 42 archetypes * 10 palette variations
  for (let ai = 0; ai < HUMAN_ARCHETYPES.length; ai++) {
    const [id, km, en, g, age, hat, style, bottom, wings, horns, cape] = HUMAN_ARCHETYPES[ai];
    for (let pi = 0; pi < 10; pi++) {
      const pal = PALETTES[(ai * 3 + pi * 2) % PALETTES.length];
      const pal2 = PALETTES[(ai * 5 + pi * 3 + 7) % PALETTES.length];
      const scale = age === 'child' ? 0.68 : age === 'young' ? 0.91 : age === 'elder' ? 0.93 : 1.0;
      out.push({
        key: `wc_h_${id}_${pal.id}${pi >= 10 ? pi : ''}`.replace(/[^a-z0-9_]/g, '_') + (pi < 10 ? `_${pi}` : ''),
        km: pi === 0 ? km : `${km} (${pal.km})`,
        en: pi === 0 ? en : `${en} (${pal.en})`,
        faction: 'human',
        archetype: id,
        gender: g,
        age,
        scale,
        wide: g === 'm' && age === 'adult' ? 1.05 : 1.0,
        big: age === 'child' ? 1.24 : 1.0,
        skin: SKIN_HUMAN[(ai + pi) % SKIN_HUMAN.length],
        hair: age === 'elder' ? '#e4dfd8' : HAIR_COLS[(ai + pi * 2) % HAIR_COLS.length],
        style,
        shirt: pal.main,
        pants: pal2.dark,
        accent: pal.accent,
        trim: pal.light,
        bottom,
        hat,
        wings,
        horns,
        halo: 'none',
        tail: 'none',
        cape,
        glow: false,
        glowCol: pal.glow,
      });
    }
  }
  // 360 Demons = 30 archetypes * 12 palette variations
  for (let ai = 0; ai < DEMON_ARCHETYPES.length; ai++) {
    const [id, km, en, g, age, hat, horns, wings, tail, cape] = DEMON_ARCHETYPES[ai];
    for (let pi = 0; pi < 12; pi++) {
      const pal = PALETTES[(ai * 2 + pi * 3 + 8) % PALETTES.length];
      const pal2 = PALETTES[(ai * 3 + pi * 5 + 1) % PALETTES.length];
      const scale = age === 'giant' ? 1.85 + (pi % 3) * 0.25 : age === 'child' ? 0.72 : 1.04;
      const isGhost = id.startsWith('ghost_') || id === 'banshee';
      out.push({
        key: `wc_d_${id}_${pi}`,
        km: pi === 0 ? km : `${km} (${pal.km})`,
        en: pi === 0 ? en : `${en} (${pal.en})`,
        faction: 'demon',
        archetype: id,
        gender: g,
        age: age === 'giant' ? 'adult' : age,
        scale,
        wide: age === 'giant' ? 1.22 : 1.06,
        big: age === 'child' ? 1.2 : 1.0,
        head: id.includes('skull') || id.includes('bone') ? 'skull' : isGhost ? 'ghost' : 'yak',
        skin: isGhost ? '#dfeef7' : (pi % 2 === 0 ? SKIN_DEMON[(ai + pi) % SKIN_DEMON.length] : pal.dark),
        hair: pi % 3 === 0 ? '#181020' : pal.light,
        style: g === 'f' ? 'long' : 'spiky',
        shirt: pal.dark,
        pants: isGhost ? pal.light : '#20182a',
        accent: pal.accent,
        trim: pal.main,
        eyeCol: pal.main === '#2c2f3f' ? '#ff4055' : pal.accent,
        bottom: isGhost ? 'fade' : g === 'f' ? 'sarong' : 'pants',
        hat,
        wings,
        horns,
        halo: id === 'bone_king' ? 'dark_halo' : 'none',
        tail,
        cape,
        tusks: !isGhost && !id.includes('vampire') && !id.includes('skull'),
        glow: true,
        glowCol: pal.glow,
      });
    }
  }
  // 320 Angels/Devas = 32 archetypes * 10 palette variations
  for (let ai = 0; ai < ANGEL_ARCHETYPES.length; ai++) {
    const [id, km, en, g, age, hat, halo, wings, tail, cape] = ANGEL_ARCHETYPES[ai];
    for (let pi = 0; pi < 10; pi++) {
      const pal = PALETTES[(ai * 3 + pi * 2 + 3) % PALETTES.length];
      const scale = age === 'giant' ? 1.38 : age === 'child' ? 0.72 : 1.04;
      out.push({
        key: `wc_a_${id}_${pi}`,
        km: pi === 0 ? km : `${km} (${pal.km})`,
        en: pi === 0 ? en : `${en} (${pal.en})`,
        faction: 'angel',
        archetype: id,
        gender: g,
        age: age === 'giant' ? 'adult' : age,
        scale,
        wide: age === 'giant' ? 1.18 : 1.0,
        big: age === 'child' ? 1.2 : 1.0,
        skin: SKIN_ANGEL[(ai + pi) % SKIN_ANGEL.length],
        hair: age === 'elder' ? '#f4f0e8' : pi % 4 === 0 ? '#f0c864' : '#24181e',
        style: g === 'f' ? 'long' : age === 'elder' ? 'bald' : 'short',
        shirt: pi % 2 === 0 ? pal.main : pal.light,
        pants: pal.dark,
        accent: '#ffe678',
        trim: pal.accent,
        bottom: tail === 'mermaid_tail' ? 'mermaid' : g === 'f' ? 'sarong' : 'sarong',
        hat,
        wings,
        horns: 'none',
        halo,
        tail,
        cape,
        glow: true,
        glowCol: pal.glow,
      });
    }
  }
  // 300 Robots/Mechs = 30 archetypes * 10 palette variations
  for (let ai = 0; ai < ROBOT_ARCHETYPES.length; ai++) {
    const [id, km, en, head, botBadge, wings, hat, scale, wide] = ROBOT_ARCHETYPES[ai];
    for (let pi = 0; pi < 10; pi++) {
      const pal = PALETTES[(ai * 2 + pi * 2 + 1) % PALETTES.length];
      const pal2 = PALETTES[(ai + pi * 3 + 6) % PALETTES.length];
      out.push({
        key: `wc_r_${id}_${pi}`,
        km: pi === 0 ? km : `${km} (${pal.km})`,
        en: pi === 0 ? en : `${en} (${pal.en})`,
        faction: 'robot',
        archetype: id,
        gender: id.includes('maid') ? 'f' : 'm',
        age: scale < 0.85 ? 'child' : 'adult',
        scale,
        wide,
        big: scale < 0.85 ? 1.2 : 1.0,
        head,
        skin: pal.main,
        hair: pal.dark,
        style: 'short',
        shirt: pal.dark,
        pants: '#28303e',
        accent: pal.light,
        trim: pal2.accent,
        botLed: pal2.light,
        botBadge,
        bottom: 'pants',
        hat,
        wings,
        horns: hat === 'flame_horns' || hat === 'demon_curve' || hat === 'dragon_horn' || hat === 'antler_dark' ? hat : 'none',
        halo: hat === 'gold_halo' || hat === 'star_halo' ? hat : 'none',
        tail: id.includes('dragon') ? 'dragon_tail' : id.includes('demon') ? 'devil_tail' : 'none',
        cape: wings === 'hero_cape' ? 'hero_cape' : 'none',
        glow: pi % 3 === 0 || id.includes('holo') || id.includes('solar'),
        glowCol: pal2.glow,
      });
    }
  }
  return out;
}

// =========================================================================
// 3. 500 NEW ANIMALS & MYTHICAL CREATURES (50 archetypes × 10 variants)
// =========================================================================
const ANIMAL_ARCHETYPES = [
  // Mythical & Fantasy
  ['unicorn', 'សេះមានស្នែងយូនីខន', 'Unicorn', 'equine_myth', 94, 155, 'out back roam'],
  ['pegasus', 'សេះស្លាបពេហ្គាស៊ូស', 'Pegasus', 'equine_wing', 105, 165, 'air out back'],
  ['phoenix', 'បក្សីភ្លើងហ្វីនិក', 'Phoenix', 'bird_myth', 92, 160, 'air out back'],
  ['griffin', 'សិង្ហស្លាបគ្រីហ្វីន', 'Griffin', 'lion_wing', 100, 150, 'out back roam'],
  ['hydra', 'នាគក្បាលបីហាយដ្រា', 'Hydra', 'dragon_myth', 110, 165, 'out back'],
  ['sky_dragon', 'នាគមេឃទេព', 'Sky Dragon', 'dragon_myth', 120, 175, 'air out back'],
  ['ice_dragon', 'នាគទឹកកក', 'Ice Dragon', 'dragon_myth', 118, 170, 'out back'],
  ['kraken', 'មឹកយក្សក្រាខិន', 'Kraken', 'sea_monster', 125, 145, 'sea back'],
  ['yeti', 'សត្វយេទីព្រិល', 'Yeti', 'beast_big', 92, 145, 'out back roam'],
  ['kitsune', 'កញ្ជ្រោងកន្ទុយប្រាំបួន', 'Nine-Tail Fox', 'fox_myth', 76, 98, 'out roam'],
  ['cerberus', 'ឆ្កែនរកក្បាលបី', 'Cerberus', 'dog_myth', 88, 108, 'out roam'],
  ['sea_serpent', 'នាគសមុទ្រ', 'Sea Serpent', 'serpent', 120, 105, 'sea back'],
  ['spirit_stag', 'ក្តាន់ទេព', 'Spirit Stag', 'deer_myth', 84, 155, 'out back roam'],
  ['thunder_bird', 'បក្សីរន្ទះ', 'Thunderbird', 'bird_myth', 96, 165, 'air out'],
  ['golem', 'សត្វថ្មហ្គោឡឹម', 'Stone Golem', 'beast_big', 96, 150, 'out back'],
  // Dinosaurs & Prehistoric
  ['trex', 'ដាយណូស័រធីរ៉ិច', 'T-Rex', 'dino_big', 120, 185, 'out back roam'],
  ['triceratops', 'ដាយណូស័រស្នែងបី', 'Triceratops', 'dino_quad', 125, 130, 'out back roam'],
  ['stego', 'ដាយណូស័រខ្នងបន្លា', 'Stegosaurus', 'dino_quad', 122, 128, 'out back roam'],
  ['ptero', 'ដាយណូស័រហោះ', 'Pterodactyl', 'bird_myth', 110, 160, 'air out'],
  ['mammoth', 'ដំរីរោមបុរាណ', 'Woolly Mammoth', 'beast_big', 128, 175, 'out back roam'],
  ['saber', 'ខ្លាចង្កូមដាវ', 'Sabertooth', 'cat_big', 96, 112, 'out roam'],
  // Arctic, Forest & World Animals
  ['polarbear', 'ខ្លាឃ្មុំប៉ូល', 'Polar Bear', 'beast_big', 90, 118, 'out roam'],
  ['seal', 'ឆ្កែសមុទ្រ', 'Seal', 'sea_small', 72, 62, 'sea roam'],
  ['walrus', 'សត្វវ៉ាល់រុស', 'Walrus', 'sea_small', 88, 78, 'sea roam'],
  ['reindeer', 'ក្តាន់រ៉េនឌៀ', 'Reindeer', 'deer_myth', 82, 145, 'out roam'],
  ['moose', 'ប្រើសយក្សមូស', 'Moose', 'deer_myth', 95, 160, 'out back roam'],
  ['llama', 'សត្វឡាម៉ា', 'Llama', 'equine_myth', 76, 138, 'out roam'],
  ['alpaca', 'អាល់ប៉ាកា', 'Alpaca', 'equine_myth', 72, 130, 'out roam'],
  ['koala', 'កូអាឡា', 'Koala', 'cute_small', 48, 72, 'out'],
  ['redpanda', 'ផេនដាក្រហម', 'Red Panda', 'fox_myth', 58, 72, 'out roam'],
  ['raccoon', 'រ៉ាក់គូន', 'Raccoon', 'fox_myth', 56, 68, 'out roam'],
  ['capybara', 'កាពីបារ៉ា', 'Capybara', 'cute_small', 64, 68, 'out roam'],
  ['husky', 'ឆ្កែហាស្គី', 'Husky Dog', 'dog_myth', 64, 80, 'roam'],
  ['shiba', 'ឆ្កែស៊ីបា', 'Shiba Inu', 'dog_myth', 60, 74, 'roam'],
  ['corgi', 'ឆ្កែខកហ្គី', 'Corgi', 'dog_myth', 56, 58, 'roam'],
  ['persian', 'ឆ្មាពែរ្ស', 'Persian Cat', 'cat_big', 52, 66, 'roam'],
  ['white_tiger', 'ខ្លាសទេព', 'Royal Tiger', 'cat_big', 94, 106, 'out roam'],
  // Birds & Sea & Insects
  ['flamingo', 'បក្សីហ្វ្លាមីងហ្គោ', 'Flamingo', 'bird_tall', 56, 140, 'out'],
  ['toucan', 'សេកទូខាន', 'Toucan', 'bird_myth', 48, 92, 'out'],
  ['falcon', 'ស្ទាវហ្វាលខុន', 'Falcon', 'bird_myth', 66, 145, 'air out'],
  ['manta', 'បបែលសមុទ្រ', 'Manta Ray', 'sea_small', 108, 66, 'sea'],
  ['jellyfish', 'មឹកថ្លា', 'Glow Jellyfish', 'jelly', 54, 105, 'sea'],
  ['narwhal', 'បាឡែនស្នែង', 'Narwhal', 'sea_monster', 120, 92, 'sea'],
  ['orca', 'បាឡែនអ័រកា', 'Orca Whale', 'sea_monster', 142, 100, 'sea back'],
  ['puffer', 'ត្រីប៉ោង', 'Pufferfish', 'sea_small', 48, 56, 'water'],
  ['koi', 'ត្រីខយ', 'Koi Fish', 'sea_small', 50, 52, 'water'],
  ['lobster', 'បង្កងយក្ស', 'Giant Lobster', 'bug', 62, 50, 'water'],
  ['beetle', 'អណ្តើកដែក', 'Horned Beetle', 'bug', 46, 42, 'roam'],
  ['mantis', 'កណ្តូបបង្គង', 'Praying Mantis', 'bug', 52, 74, 'out'],
  ['chameleon', 'បង្គួយប្តូរពណ៌', 'Chameleon', 'serpent', 64, 52, 'out'],
];

const VARIANT_MODS = [
  ['classic', '', ''],
  ['golden', 'មាស', 'Golden'],
  ['crystal', 'គ្រីស្តាល់', 'Crystal'],
  ['shadow', 'ស្រមោល', 'Shadow'],
  ['fire', 'ភ្លើង', 'Flame'],
  ['ice', 'ទឹកកក', 'Frost'],
  ['sakura', 'ផ្កាឈូក', 'Sakura'],
  ['emerald', 'មរកត', 'Emerald'],
  ['royal', 'រាជវាំង', 'Royal'],
  ['star', 'ផ្កាយ', 'Starlight'],
];

function buildAnimals() {
  const out = [];
  for (let ai = 0; ai < ANIMAL_ARCHETYPES.length; ai++) {
    const [id, km, en, arch, w, h, flags] = ANIMAL_ARCHETYPES[ai];
    for (let vi = 0; vi < 10; vi++) {
      const [vid, vkm, ven] = VARIANT_MODS[vi];
      const pal = PALETTES[(ai * 2 + vi * 2) % PALETTES.length];
      const flagSet = new Set(flags.split(' ').filter(Boolean));
      out.push({
        key: `wa_${id}_${vid}`,
        km: vi === 0 ? km : `${km}${vkm}`,
        en: vi === 0 ? en : `${ven} ${en}`,
        kind: 'animal',
        arch,
        body: vi === 0 ? pal.main : PALETTES[[0, 3, 6, 8, 19, 18, 5, 12, 4, 13][vi]].main,
        accent: PALETTES[[3, 9, 18, 14, 3, 9, 9, 3, 3, 6][vi]].accent,
        belly: pal.light,
        glow: vi === 2 || vi === 3 || vi === 4 || vi === 5 || vi === 9,
        glowCol: pal.glow,
        wings: arch.includes('wing') || arch.includes('bird') || vi === 9,
        horns: arch.includes('myth') || arch.includes('dino') || id === 'narwhal' || id === 'beetle',
        w, h,
        out: flagSet.has('out'),
        air: flagSet.has('air'),
        roam: flagSet.has('roam'),
        water: flagSet.has('water'),
        sea: flagSet.has('sea'),
        back: flagSet.has('back'),
      });
    }
  }
  return out;
}

// =========================================================================
// 4. 700 NEW OBJECTS, ARTIFACTS, FOODS, BUILDINGS, VEHICLES & WEAPONS
// =========================================================================
const OBJECT_ARCHETYPES = [
  // Magic & Folktale Artifacts (15)
  ['magic_orb', 'កែវវេទមន្ត', 'Magic Orb', 'orb', 'thing', 28, 72, 'hand'],
  ['crystal_spire', 'គ្រីស្តាល់ទិព្វ', 'Crystal Spire', 'crystal', 'thing', 46, 132, 'back'],
  ['spellbook', 'គម្ពីរវេទមន្ត', 'Spellbook', 'book', 'thing', 28, 52, 'hand'],
  ['potion', 'ដបថ្នាំទិព្វ', 'Magic Potion', 'potion', 'thing', 18, 48, 'hand'],
  ['scroll', 'រមូរគម្ពីរបុរាណ', 'Ancient Scroll', 'scroll', 'thing', 24, 42, 'hand'],
  ['portal', 'ទ្វារវិមាត្រ', 'Portal Gate', 'portal', 'thing', 76, 165, 'back'],
  ['carpet', 'កំរាលព្រំហោះ', 'Flying Carpet', 'carpet', 'thing', 78, 44, ''],
  ['sky_lantern', 'គោមហោះ', 'Floating Lantern', 'lantern', 'thing', 28, 128, 'air'],
  ['gold_lotus', 'ផ្កាឈូកមាសទិព្វ', 'Golden Lotus', 'lotus', 'thing', 42, 68, 'hand'],
  ['treasure_big', 'ហិបកំណប់រាជ', 'Royal Chest', 'chest', 'thing', 52, 74, ''],
  ['magic_mirror', 'កញ្ចក់ទិព្វ', 'Magic Mirror', 'mirror', 'thing', 38, 120, ''],
  ['conch', 'ស័ង្ខមាស', 'Sacred Conch', 'orb', 'thing', 26, 46, 'hand'],
  ['dragon_egg', 'ស៊ុតនាគ', 'Dragon Egg', 'egg', 'thing', 28, 54, 'hand'],
  ['spirit_bell', 'កណ្តឹងវិញ្ញាណ', 'Spirit Bell', 'lantern', 'thing', 24, 62, 'hand'],
  ['magic_tree', 'ដើមឈើទិព្វ', 'Sacred Tree', 'tree_fx', 'thing', 88, 225, 'out back'],
  // Khmer & World Culture & Foods (15)
  ['ansorm', 'នំអន្សម', 'Ansorm Cake', 'food_plate', 'thing', 34, 38, 'hand'],
  ['numbanhchok', 'នំបញ្ចុក', 'Num Banh Chok', 'food_bowl', 'thing', 34, 40, 'hand'],
  ['sushi', 'ស៊ូស៊ីជប៉ុន', 'Sushi Platter', 'food_plate', 'thing', 36, 36, 'hand'],
  ['ramen', 'មីរ៉ាមេន', 'Ramen Bowl', 'food_bowl', 'thing', 34, 44, 'hand'],
  ['croissant', 'នំក្រូសង់បារាំង', 'Croissant', 'food_plate', 'thing', 30, 32, 'hand'],
  ['taco', 'តាកូម៉ិកស៊ិក', 'Taco', 'food_plate', 'thing', 30, 32, 'hand'],
  ['sakura_tree', 'ដើមសាគូរ៉ា', 'Sakura Tree', 'tree_fx', 'thing', 92, 220, 'out back'],
  ['pine_xmas', 'ដើមណូអែល', 'Holiday Pine', 'tree_fx', 'thing', 76, 200, 'out back'],
  ['torii', 'ខ្លោងទ្វារតូរី', 'Torii Gate', 'arch', 'thing', 98, 195, 'out back'],
  ['pyramid_sm', 'ពីរ៉ាមីតតូច', 'Stone Pyramid', 'pyramid', 'thing', 84, 128, 'out back'],
  ['kh_gate', 'ក្លោងទ្វារប្រាសាទ', 'Prasat Arch', 'arch', 'thing', 100, 198, 'out back'],
  ['kh_drum', 'ស្គរធំ', 'Royal Drum', 'chest', 'thing', 46, 84, ''],
  ['krama_banner', 'បដាផ្សារ', 'Festival Banner', 'arch', 'thing', 52, 165, 'out back'],
  ['tea_set', 'ឈុតទឹកតែ', 'Tea Set', 'food_bowl', 'thing', 36, 38, 'hand'],
  ['crown_jewel', 'មកុដរាជវាំង', 'Imperial Crown', 'crown', 'thing', 30, 48, 'hand'],
  // Sci-Fi, Underground & Sky (15)
  ['holo_table', 'តុហូឡូក្រាម', 'Holo Table', 'scifi', 'thing', 68, 108, 'back'],
  ['reactor', 'ម៉ាស៊ីនថាមពល', 'Reactor Core', 'reactor', 'thing', 46, 138, 'back'],
  ['cryo_pod', 'បន្ទប់បង្កក', 'Cryo Pod', 'pod', 'thing', 44, 148, 'back'],
  ['teleporter', 'ម៉ាស៊ីនបញ្ជូនវិមាត្រ', 'Teleporter Pad', 'portal', 'thing', 68, 130, 'back'],
  ['mine_cart', 'រទេះរ៉ែ', 'Mine Cart', 'vehicle', 'thing', 68, 72, ''],
  ['glow_shroom', 'ផ្សិតភ្លឺ', 'Glow Mushroom', 'shroom', 'thing', 44, 92, ''],
  ['lava_rock', 'ថ្មភ្លើងឡាវ៉ា', 'Magma Boulder', 'rock_fx', 'thing', 62, 74, ''],
  ['coral_tree', 'ផ្កាថ្ម', 'Coral Reef', 'tree_fx', 'thing', 62, 118, ''],
  ['anchor', 'យុថ្កាកប៉ាល់', 'Sea Anchor', 'anchor', 'thing', 36, 86, ''],
  ['cloud_bed', 'គ្រែពពក', 'Cloud Bed', 'cloud', 'thing', 84, 72, ''],
  ['rainbow_arch', 'ស្ពានឥន្ទធនូតូច', 'Rainbow Arch', 'rainbow', 'thing', 110, 128, 'out back'],
  ['star_pillar', 'សសរផ្កាយ', 'Starlight Pillar', 'crystal', 'thing', 36, 165, 'back'],
  ['energy_cube', 'គូបថាមពល', 'Energy Cube', 'orb', 'thing', 24, 52, 'hand'],
  ['alien_plant', 'រុក្ខជាតិភពក្រៅ', 'Alien Flora', 'shroom', 'thing', 46, 110, 'out'],
  ['satellite', 'ផ្កាយរណប', 'Satellite', 'ufo', 'thing', 64, 135, 'air out'],
  // Vehicles (10)
  ['sport_car', 'ឡានស្ព័រ', 'Sports Car', 'vehicle', 'thing', 120, 82, 'out back'],
  ['flying_car', 'ឡានហោះអនាគត', 'Hover Car', 'ufo', 'thing', 120, 96, 'air out back'],
  ['ufo', 'ថាសហោះយូអេហ្វអូ', 'UFO Saucer', 'ufo', 'thing', 110, 155, 'air out back'],
  ['spaceship', 'យានអវកាស', 'Starship', 'spaceship', 'thing', 130, 165, 'air out back'],
  ['airship', 'នាវាហោះ', 'Sky Airship', 'airship', 'thing', 140, 185, 'air out back'],
  ['balloon_air', 'ប៉ោងប៉ោងខ្យល់ក្តៅ', 'Hot Air Balloon', 'balloon', 'thing', 82, 200, 'air out back'],
  ['submarine', 'នាវាមុជទឹក', 'Submarine', 'submarine', 'thing', 142, 92, 'sea back'],
  ['pirate_ship', 'កប៉ាល់ចោរសមុទ្រ', 'Pirate Ship', 'airship', 'thing', 150, 200, 'sea back'],
  ['bullet_train', 'រថភ្លើងល្បឿនលឿន', 'Bullet Train', 'vehicle', 'thing', 180, 102, 'out back'],
  ['snowmobile', 'រទេះទឹកកក', 'Snowmobile', 'vehicle', 'thing', 98, 72, 'out'],
  // Magic & Sci-Fi Weapons (15)
  ['flame_sword', 'ដាវភ្លើង', 'Energy Blade', 'sword', 'weapon', 16, 108, 'hand'],
  ['crystal_staff', 'ដំបងវេទមន្តគ្រីស្តាល់', 'Arcane Staff', 'staff', 'weapon', 16, 138, 'hand'],
  ['thunder_hammer', 'ញញួររន្ទះ', 'Storm Hammer', 'hammer', 'weapon', 28, 86, 'hand'],
  ['war_axe', 'ពូថៅសង្គ្រាម', 'Battle Axe', 'axe', 'weapon', 30, 112, 'hand'],
  ['divine_spear', 'លំពែងទិព្វ', 'Celestial Spear', 'spear', 'weapon', 16, 158, 'hand'],
  ['star_bow', 'ធ្នូផ្កាយ', 'Starlight Bow', 'bow', 'weapon', 36, 112, 'hand'],
  ['aegis_shield', 'ខែលការពារ', 'Energy Shield', 'shield', 'weapon', 36, 86, 'hand'],
  ['laser_blaster', 'កាំភ្លើងឡាស៊ែរ', 'Laser Blaster', 'blaster', 'weapon', 32, 48, 'hand'],
  ['trident_king', 'ត្រីសូល៍រាជ', 'Royal Trident', 'trident', 'weapon', 26, 156, 'hand'],
  ['katana', 'ដាវកាតាណា', 'Katana', 'sword', 'weapon', 12, 106, 'hand'],
  ['scythe', 'កណ្តៀវវិញ្ញាណ', 'Soul Scythe', 'axe', 'weapon', 38, 148, 'hand'],
  ['yak_mace', 'ដំបងយក្សទិព្វ', 'Titan Mace', 'hammer', 'weapon', 28, 132, 'hand'],
  ['magic_fan', 'ផ្លិតខ្យល់ទិព្វ', 'Spirit Fan', 'shield', 'weapon', 36, 62, 'hand'],
  ['chakram', 'កងចក្រមាស', 'Golden Chakram', 'orb', 'weapon', 28, 64, 'hand'],
  ['plasma_cannon', 'កាំភ្លើងធំប្លាស្មា', 'Plasma Cannon', 'blaster', 'weapon', 64, 72, 'out back'],
];

function buildObjects() {
  const out = [];
  // 70 archetypes × 10 palette variations = 700 objects/weapons/vehicles
  for (let ai = 0; ai < OBJECT_ARCHETYPES.length; ai++) {
    const [id, km, en, arch, kind, w, h, flags] = OBJECT_ARCHETYPES[ai];
    for (let vi = 0; vi < 10; vi++) {
      const [vid, vkm, ven] = VARIANT_MODS[vi];
      const pal = PALETTES[(ai * 3 + vi * 2) % PALETTES.length];
      const flagSet = new Set(flags.split(' ').filter(Boolean));
      out.push({
        key: `wo_${id}_${vid}`,
        km: vi === 0 ? km : `${km}${vkm}`,
        en: vi === 0 ? en : `${ven} ${en}`,
        kind,
        arch,
        col: vi === 0 ? pal.main : PALETTES[[0, 3, 6, 8, 19, 18, 5, 12, 4, 13][vi]].main,
        accent: PALETTES[[3, 9, 18, 14, 3, 9, 9, 3, 3, 6][vi]].accent,
        glow: arch === 'orb' || arch === 'crystal' || arch === 'portal' || arch === 'reactor' || arch === 'shroom' || arch === 'blaster' || vi === 2 || vi === 4 || vi === 5 || vi === 9,
        glowCol: pal.glow,
        w, h,
        hand: flagSet.has('hand'),
        out: flagSet.has('out'),
        air: flagSet.has('air'),
        water: flagSet.has('water'),
        sea: flagSet.has('sea'),
        back: flagSet.has('back'),
      });
    }
  }
  return out;
}

const MEGA = buildMegaAssets(PALETTES);
export const WORLD_PLACES_LIST = [...buildPlaces(), ...MEGA.places];
export const WORLD_CHARS_LIST = [...buildChars(), ...MEGA.chars];
export const WORLD_ANIMALS_LIST = [...buildAnimals(), ...MEGA.animals];
export const WORLD_OBJECTS_LIST = [...buildObjects(), ...MEGA.objects];

export const WORLD_PLACES_MAP = Object.fromEntries(WORLD_PLACES_LIST.map(p => [p.key, p]));
export const WORLD_CHARS_MAP = Object.fromEntries(WORLD_CHARS_LIST.map(c => [c.key, c]));
export const WORLD_ANIMALS_MAP = Object.fromEntries(WORLD_ANIMALS_LIST.map(a => [a.key, a]));
export const WORLD_OBJECTS_MAP = Object.fromEntries(WORLD_OBJECTS_LIST.map(o => [o.key, o]));

// Plain dictionaries ready for catalog.js & names.js
export const WORLD_PLACES_DICT = Object.fromEntries(WORLD_PLACES_LIST.map(p => [p.key, p.km]));
export const WORLD_LOOKS_KEYS = WORLD_CHARS_LIST.map(c => c.key);
export const WORLD_LOOK_KM = Object.fromEntries(WORLD_CHARS_LIST.map(c => [c.key, c.km]));

const toInfo = item => ({
  kind: item.kind,
  km: [item.km],
  en: [item.en],
  w: item.w,
  h: item.h,
  ...(item.hand ? { hand: true } : {}),
  ...(item.out ? { out: true } : {}),
  ...(item.air ? { air: true } : {}),
  ...(item.roam ? { roam: true } : {}),
  ...(item.water ? { water: true } : {}),
  ...(item.sea ? { sea: true } : {}),
  ...(item.back ? { back: true } : {}),
});

export const WORLD_INFO = Object.fromEntries([
  ...WORLD_ANIMALS_LIST.map(a => [a.key, toInfo(a)]),
  ...WORLD_OBJECTS_LIST.map(o => [o.key, toInfo(o)]),
]);

export const WORLD_PROP_KEYS = Object.keys(WORLD_INFO);

// Curated compact highlight sets for AI prompt schemas (avoids blowing LLM token limits!)
export const AI_HIGHLIGHT_PLACES = [
  'wp_u_crystal_dawn', 'wp_u_lava_dawn', 'wp_u_subway_dawn', 'wp_u_atlantis_dawn', 'wp_u_ice_cave_dawn',
  'wp_u_mushroom_dawn', 'wp_u_naga_hall_dawn', 'wp_u_treasury_dawn', 'wp_u_dungeon_dawn', 'wp_u_tomb_dawn',
  'wp_kh_angkor_dawn', 'wp_kh_bayon_dawn', 'wp_kh_kohrong_dawn', 'wp_kh_tonlesap_dawn', 'wp_kh_bokor_dawn',
  'wp_kh_kulen_dawn', 'wp_kh_indep_dawn', 'wp_kh_pubstreet_neon', 'wp_kh_kep_dawn', 'wp_kh_kampot_dawn',
  'wp_w_tokyo_neon', 'wp_w_kyoto_dawn', 'wp_w_fuji_dawn', 'wp_w_seoul_dawn', 'wp_w_greatwall_dawn',
  'wp_w_paris_dawn', 'wp_w_london_dawn', 'wp_w_venice_dawn', 'wp_w_nyc_neon', 'wp_w_egypt_dawn',
  'wp_w_alps_dawn', 'wp_w_aurora_neon', 'wp_w_castle_dawn', 'wp_w_cyber_neon', 'wp_w_savanna_dawn',
  'wp_s_heaven_dawn', 'wp_s_indra_dawn', 'wp_s_rainbow_dawn', 'wp_s_cloud_city_dawn', 'wp_s_float_isl_dawn',
  'wp_s_space_stn_dawn', 'wp_s_moon_neon', 'wp_s_mars_dawn', 'wp_s_crystal_pl_dawn', 'wp_s_galaxy_neon',
];

export const AI_HIGHLIGHT_LOOKS = [
  'wc_h_apsara_crimson_0', 'wc_h_bokator_gold_0', 'wc_h_samurai_cobalt_0', 'wc_h_ninja_obsidian_0',
  'wc_h_astronaut_pearl_0', 'wc_h_wizard_violet_0', 'wc_h_knight_silver_0', 'wc_h_pirate_amber_0',
  'wc_h_pharaoh_gold_0', 'wc_h_superhero_crimson_0', 'wc_h_kpop_sakura_0', 'wc_h_hermit_emerald_0',
  'wc_d_yak_king_0', 'wc_d_yak_queen_0', 'wc_d_fire_demon_0', 'wc_d_ice_demon_0', 'wc_d_shadow_fiend_0',
  'wc_d_imp_0', 'wc_d_vampire_0', 'wc_d_oni_0', 'wc_d_skull_knight_0', 'wc_d_ghost_kh_0',
  'wc_d_lava_titan_0', 'wc_d_sea_demon_0', 'wc_d_bone_king_0', 'wc_d_krong_reap_0',
  'wc_a_indra_deva_0', 'wc_a_apsara_gold_0', 'wc_a_seraph_0', 'wc_a_archangel_0', 'wc_a_guardian_0',
  'wc_a_cherub_0', 'wc_a_fairy_0', 'wc_a_garuda_0', 'wc_a_moon_goddess_0', 'wc_a_sun_god_0',
  'wc_a_mermaid_0', 'wc_a_ice_queen_0', 'wc_a_phoenix_sp_0', 'wc_a_kitsune_sp_0', 'wc_a_dragon_deva_0',
  'wc_r_worker_bot_0', 'wc_r_rescue_bot_0', 'wc_r_ninja_bot_0', 'wc_r_samurai_bot_0', 'wc_r_dragon_mech_0',
  'wc_r_titan_mech_0', 'wc_r_nano_cute_0', 'wc_r_space_bot_0', 'wc_r_royal_bot_0', 'wc_r_angel_bot_0', 'wc_r_demon_bot_0',
];

export const AI_HIGHLIGHT_PROPS = [
  'wa_unicorn_classic', 'wa_pegasus_golden', 'wa_phoenix_fire', 'wa_sky_dragon_golden', 'wa_ice_dragon_ice',
  'wa_kraken_classic', 'wa_yeti_classic', 'wa_kitsune_golden', 'wa_trex_classic', 'wa_mammoth_classic',
  'wa_polarbear_classic', 'wa_flamingo_classic', 'wa_narwhal_crystal', 'wa_orca_classic', 'wa_koi_golden',
  'wo_magic_orb_crystal', 'wo_crystal_spire_crystal', 'wo_portal_star', 'wo_sky_lantern_golden',
  'wo_gold_lotus_golden', 'wo_treasure_big_golden', 'wo_magic_tree_sakura', 'wo_sakura_tree_classic',
  'wo_torii_classic', 'wo_ufo_classic', 'wo_spaceship_crystal', 'wo_airship_golden', 'wo_submarine_golden',
  'wo_flame_sword_fire', 'wo_crystal_staff_crystal', 'wo_thunder_hammer_golden', 'wo_laser_blaster_star',
];

// Pools for automatic fresh story casting & world location mixing in newstory.js
export const WORLD_STORY_CAST_POOLS = {
  human_m: WORLD_CHARS_LIST.filter(c => c.faction === 'human' && c.gender === 'm' && c.age !== 'elder' && c.age !== 'child').map(c => c.key),
  human_f: WORLD_CHARS_LIST.filter(c => c.faction === 'human' && c.gender === 'f' && c.age !== 'elder' && c.age !== 'child').map(c => c.key),
  elder_m: WORLD_CHARS_LIST.filter(c => c.faction === 'human' && c.gender === 'm' && c.age === 'elder').map(c => c.key),
  elder_f: WORLD_CHARS_LIST.filter(c => c.faction === 'human' && c.gender === 'f' && c.age === 'elder').map(c => c.key),
  demon: WORLD_CHARS_LIST.filter(c => c.faction === 'demon').map(c => c.key),
  angel: WORLD_CHARS_LIST.filter(c => c.faction === 'angel').map(c => c.key),
  robot: WORLD_CHARS_LIST.filter(c => c.faction === 'robot').map(c => c.key),
};

export const WORLD_STORY_PLACE_POOLS = {
  underground: WORLD_PLACES_LIST.filter(p => p.realm === 'underground').map(p => p.key),
  land_kh: WORLD_PLACES_LIST.filter(p => p.realm === 'land_kh').map(p => p.key),
  land_world: WORLD_PLACES_LIST.filter(p => p.realm === 'land_world').map(p => p.key),
  sky: WORLD_PLACES_LIST.filter(p => p.realm === 'sky').map(p => p.key),
};
