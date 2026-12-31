// Authentic Khmer Proverbs (សុភាសិតខ្មែរ), Cold-Open Hooks & End Cliffhangers
// Pure data + deterministic helpers (zero DOM, zero external deps, acyclic ESM).

export const KHMER_PROVERBS = [
  { mood: 'calm',  km: 'ចេះមកពីរៀន មានមកពីរក។',                                   en: 'Knowledge comes from learning; wealth comes from hard work.' },
  { mood: 'calm',  km: 'ដាំដើមណា បានផ្លែហ្នឹង។',                                    en: 'You reap the fruit of the tree you plant.' },
  { mood: 'calm',  km: 'តក់ៗពេញបំពង់។',                                           en: 'Drop by drop fills the bamboo vessel.' },
  { mood: 'happy', km: 'សាមគ្គីរស់ បែកបាក់ស្លាប់។',                                 en: 'Unity brings life; division brings defeat.' },
  { mood: 'happy', km: 'ទឹកត្រជាក់ត្រីកុំ។',                                        en: 'Cool water gathers the fish.' },
  { mood: 'happy', km: 'ស្នាមញញឹមជាទ្រព្យដែលមិនចេះអស់។',                            en: 'A warm smile is a treasure that never runs out.' },
  { mood: 'epic',  km: 'ទឹកហូរមិនដែលហត់ ចិត្តក្លាហានមិនដែលចុះចាញ់។',                 en: 'Flowing water never tires; a brave heart never yields.' },
  { mood: 'epic',  km: 'ដែកល្អទាល់តែដុតភ្លើង មនុស្សល្អទាល់តែឆ្លងឧបសគ្គ។',            en: 'Fine iron needs fire; fine people rise through trials.' },
  { mood: 'tense', km: 'ប្រហែសបាត់ ប្រយ័ត្នគង់។',                                   en: 'Carelessness loses; vigilance protects.' },
  { mood: 'tense', km: 'កុំឃើញដំរីជុះ កុំជុះតាមដំរី។',                              en: 'Do not imitate what exceeds your strength.' },
  { mood: 'tense', km: 'អណ្តាតជាអាទិ៍កន្លង បានសុខទុក្ខផង ពីព្រោះអណ្តាត។',           en: 'The tongue brings both joy and sorrow.' },
  { mood: 'sad',   km: 'ភ្លៀងរាំងគង់មេឃស្រឡះ ទុក្ខសោកគង់រលាយ។',                     en: 'After heavy rain the sky clears; after sorrow comes peace.' },
  { mood: 'sad',   km: 'មាតាបិតាជាព្រះនៅក្នុងផ្ទះ។',                               en: 'Parents are the living deities of the home.' },
  { mood: 'funny', km: 'ឆ្កែព្រុសមិនខាំ តែបើប្រហែសរត់មិនទាន់។',                      en: 'Barking dogs seldom bite—unless you run too slow!' },
  { mood: 'funny', km: 'ញ៉ាំអំបិលច្រើន រៀនស្គាល់រសជាតិជីវិត។',                     en: 'A pinch of salt teaches the flavor of life.' },
];

export const COLD_OPEN_HOOKS = [
  { genre: 'horror',    km: 'កណ្តាលយប់ស្ងាត់... ស្រាប់តែមានសំឡេងហៅឈ្មោះពីក្រោយផ្ទះ!',   en: 'In dead midnight, a voice called from behind the house!' },
  { genre: 'battle',    km: 'ព្រួញភ្លើងរាប់រយហោះកាត់មេឃ — តើកំពែងអង្គរអាចទប់បានទេ?',     en: 'Flaming arrows filled the sky — could Angkor hold?' },
  { genre: 'comedy',    km: 'តថ្លៃត្រីមួយគីឡូ តែបែរជាកើតរឿងផ្អើលពេញផ្សារ!',             en: 'One bargain turned the entire market upside down!' },
  { genre: 'detective', km: 'ខ្សែកមាសបាត់ក្នុងបន្ទប់ចាក់សោ — តើអ្នកណាជាជនសង្ស័យ?',       en: 'The golden necklace vanished from a locked room!' },
  { genre: 'karma',     km: 'អ្នកដែលធ្លាប់ត្រូវគេមើលងាយ... ថ្ងៃនេះក្លាយជាអ្នកជួយសង្គ្រោះ!', en: 'The one everyone looked down on became their savior!' },
  { genre: 'festival',  km: 'ស្នូរស្គរឆៃយ៉ាំបន្លឺឡើង — តើអ្នកណាឈ្នះពានប្រចាំឆ្នាំ?',       en: 'Drums roared across the river — who takes the crown?' },
];

export const END_CLIFFHANGERS = [
  { mood: 'tense', km: 'ប៉ុន្តែនៅចុងភូមិ... ពន្លឺចម្លែកមួយទើបតែចាប់ផ្តើមភ្លឺឡើង! (តភាគ)', en: 'Yet at the edge of the village, a strange light flickered on... (To be continued)' },
  { mood: 'epic',  km: 'នេះគ្រាន់តែជាការចាប់ផ្តើមនៃរឿងព្រេងធំជាងនេះប៉ុណ្ណោះ! ចុច Follow រង់ចាំភាគ ២!', en: 'This is only the start of a grander legend! Follow for Part 2!' },
  { mood: 'happy', km: 'បើជាអ្នក តើអ្នកជ្រើសផ្លូវណា? Comment ខាងក្រោម ហើយជួបគ្នាភាគបន្ទាប់!', en: 'What would you choose? Comment below and see you next episode!' },
  { mood: 'calm',  km: 'រឿងរ៉ាវបញ្ចប់ដោយស្នាមញញឹម តែដំណើរថ្មីកំពុងរង់ចាំនៅថ្ងៃស្អែក។', en: 'The chapter ends with smiles, while a new journey awaits tomorrow.' },
];

export function getProverbForMood(mood = 'calm', seed = 0) {
  const pool = KHMER_PROVERBS.filter(p => p.mood === mood);
  const src = pool.length ? pool : KHMER_PROVERBS;
  return src[Math.abs(Math.floor(Number(seed) || 0)) % src.length];
}

export function getColdOpenHook(genre = 'comedy', seed = 0) {
  const hit = COLD_OPEN_HOOKS.find(h => h.genre === genre);
  return hit || COLD_OPEN_HOOKS[Math.abs(Math.floor(Number(seed) || 0)) % COLD_OPEN_HOOKS.length];
}

export function getEndCliffhanger(mood = 'happy', seed = 0) {
  const hit = END_CLIFFHANGERS.find(c => c.mood === mood);
  return hit || END_CLIFFHANGERS[Math.abs(Math.floor(Number(seed) || 0)) % END_CLIFFHANGERS.length];
}
