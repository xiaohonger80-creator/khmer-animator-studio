// 12 New Popular Khmer & TikTok Story Genres (merged into GENRES in stories.js).
// Pure data (zero imports, zero DOM, strictly acyclic ESM).
// Every place, time, weather, mood, prop, look, action & emotion uses verified studio keys.

export const EXTRA_GENRES = {
  pchum_ben: {
    icon: '🕯️', km: 'ភ្ជុំបិណ្ឌ', en: 'Pchum Ben', title: ['បាយបិណ្ឌមុនថ្ងៃរះ', 'Bay Ben Before Dawn'],
    log: 'គ្រួសារខ្មែរទៅវត្តតាំងពីទៀបភ្លឺ ដើម្បីឧទ្ទិសកុសលដល់បុព្វបុរស',
    cast: { h: ['ដារ៉ា', 'Dara', 'm', 'boy'], f: ['ស្រីនាថ', 'Sreyneath', 'f', 'girl'], e: ['យាយសុខ', 'Yeay Sok', 'f', 'grandma'] },
    text: `
# dawn_walk|village|dawn|fog|calm|ដំណើរទៅវត្តទៀបភ្លឺ|Walking to the Pagoda|h:-.3 f:.25 e:.75|basket:.05
n|ថ្ងៃភ្ជុំបិណ្ឌមកដល់។ មេឃនៅទៀបភ្លឺ មានអ័ព្ទស្តើងៗគ្របភូមិ។|Pchum Ben arrived with gentle dawn mist over the village.|h:lantern f:carry e:walk
e|ចៅៗប្រញាប់ឡើង ជួងវត្តជិតរោទ៍ហើយ!|Hurry, children! The pagoda bell is about to ring!|e:point!happy h:nod f:nod
# temple_bell|ruins|dawn|clear|calm|សំឡេងជួងវត្តបុរាណ|The Pagoda Bell|h:-.4 f:.15 e:.65|flowers:.5 candle:-.2
n|សំឡេងជួងវត្តលាន់ខ្ទរកាត់អ័ព្ទព្រលឹម នាំចិត្តឱ្យស្ងប់ស្ងាត់។|The bronze temple bell rang softly through the morning mist.|h:sampeah f:sampeah e:sampeah
f|យាយ! តើបាយបិណ្ឌដែលយើងបោះនេះ ទៅដល់បុព្វបុរសមែនទេ?|Grandma, does our offering really reach our ancestors?|f:think
e|ក្តីកតញ្ញូ និងចិត្តបរិសុទ្ធ គឺជាស្ពានភ្ជាប់យើងទៅពួកគាត់។|Gratitude and a pure heart are the bridge to our ancestors.|e:comfort_pat h:bow_respect!relieved
# sharing|village|day|clear|happy|ចែករំលែកនំអន្សម|Sharing Ansom Cakes|h:-.35 f:.25 e:.8|plate:.05
h|មើលចុះ យើងចែកនំអន្សមឱ្យអ្នកភូមិបានគ្រប់គ្នា!|Look! Everyone in the village gets a share of ansom cakes!|h:give!happy f:clap e:laugh
n|បុណ្យភ្ជុំបិណ្ឌមិនមែនត្រឹមតែគោរពដូនតាទេ តែជាការស្រឡាញ់គ្រួសារ និងអ្នកជិតខាង។|Pchum Ben unites gratitude, family love, and community warmth.|h:hug f:hug e:nod!happy`,
  },
  water_festival: {
    icon: '🚣', km: 'បុណ្យអុំទូក', en: 'Water Festival', title: ['ទូកងភូមិយើង', 'Our Village Dragon Boat'],
    log: 'ក្រុមអុំទូកភូមិតូចហាត់ពេញមួយខែ ដើម្បីឈ្នះពានបុណ្យអុំទូក',
    cast: { h: ['វិសាល', 'Visal', 'm', 'sporty'], f: ['រចនា', 'Rachana', 'f', 'sportyf'], e: ['តាហេង', 'Ta Heng', 'm', 'grandpa'] },
    text: `
# practice|river|dawn|clear|epic|ហាត់អុំទូកព្រលឹម|Dawn Boat Practice|h:-.3 f:.3 e:.85|boat:0
n|មុនបុណ្យអុំទូក អ្នកភូមិចុះទន្លេហាត់ចែវតាំងពីព្រលឹម។|Before the Water Festival, villagers trained on the river at dawn.|h:row f:cheer e:point
e|អុំឱ្យត្រូវចង្វាក់! មួយ ពីរ បី ហេ!|Row in rhythm! One, two, three, pull!|e:drum h:row
# night_race|river|night|clear|epic|រាត្រីប្រណាំងទូក|Festival Night Race|h:-.4 f:.25 e:.8|boat:0 lamp:.9
n|កាំជ្រួច និងប្រទីបភ្លឺពេញមាត់ទន្លេ! សំឡេងហ៊ោបន្លឺឡើង។|Lanterns lit the river as crowds cheered along the bank.|h:row f:cheer!proud e:drum
f|លឿនឡើង {h}! នៅតែបន្តិចទៀតដល់ខ្សែបញ្ចប់ហើយ!|Faster, {h}! The finish line is right ahead!|f:point!happy h:row
# win|festival|night|clear|happy|ជ័យជម្នះភូមិយើង|Village Victory|h:-.3 f:.25 e:.75|trophy:.05
h|យើងឈ្នះហើយ! នេះជាកម្លាំងសាមគ្គីភូមិយើង!|We won! Teamwork carried our boat to victory!|h:cheer!proud f:hug e:clap!happy`,
  },
  khmer_new_year: {
    icon: '🎊', km: 'ចូលឆ្នាំខ្មែរ', en: 'Khmer New Year', title: ['ឆៃយ៉ាំភូមិរីករាយ', 'Chhaiyam New Year'],
    log: 'បុណ្យចូលឆ្នាំខ្មែរ ប្រកួតបោះអង្គញ់ និងរាំឆៃយ៉ាំសប្បាយៗ',
    cast: { h: ['សុភា', 'Sophea', 'm', 'boy'], f: ['ម៉ាលីស', 'Malis', 'f', 'girl2'], e: ['តាច័ន្ទ', 'Ta Chan', 'm', 'grandpa'] },
    text: `
# parade|festival|dawn|clear|happy|ក្បួនឆៃយ៉ាំ|Chhaiyam Parade|h:-.4 f:.2 e:.75|drum:0
n|សំឡេងស្គរឆៃយ៉ាំបន្លឺពេញភូមិ។ ថ្ងៃចូលឆ្នាំខ្មែរមកដល់ហើយ!|Chhaiyam drums echoed across the village for Khmer New Year!|h:dance!happy f:dance!happy e:drum
f|{h}! កុំបោះអង្គញ់ចាញ់ខ្ញុំដាច់សោះណា!|{h}! Do not lose to me at angkunh today!|f:laugh h:wave
# fun_game|village|golden_hour|clear|funny|លេងល្បែងប្រជាប្រិយ|Traditional Games|h:-.35 f:.3 e:.8|flowers:.5
h|អុញ! ខ្ញុំរអិលជើងដួលបាត់ហើយ ហាហា!|Whoa! I tripped and tumbled, haha!|h:trip_fall!shy f:laugh e:laugh
e|ហាហា! ចូលឆ្នាំសប្បាយណាស់ កូនចៅត្រូវចេះសាមគ្គីគ្នា។|Haha! New Year joy means sticking together!|e:nod!happy h:bow_respect
# sunset_dance|festival|dusk|sakura|happy|រាំវង់ក្រោមពន្លឺល្ងាច|Sunset Circle Dance|h:-.3 f:.25 e:.75|lamp:.6
n|សំណើច និងភ្លេងរាំវង់បានចងចាំអនុស្សាវរីយ៍ល្អបំផុត។|Laughter and Romvong made a New Year nobody would forget.|h:dance!love f:dance!love e:clap!happy`,
  },
  school_drama: {
    icon: '🎓', km: 'រឿងសាលារៀន', en: 'School Drama', title: ['សៀវភៅកត់ត្រាដែលបាត់', 'The Missing Notebook'],
    log: 'មិត្តភក្តិក្នុងថ្នាក់ជួយរកសៀវភៅមុនថ្ងៃប្រឡង',
    cast: { h: ['រតនា', 'Ratana', 'm', 'boy'], f: ['កញ្ញា', 'Kanya', 'f', 'girl'], e: ['គ្រូសំអាត', 'Teacher Samath', 'm', 'teacher'] },
    text: `
# class_shock|classroom|day|clear|tense|បាត់សៀវភៅប្រឡង|Missing Study Book|h:-.35 f:.25 e:.75|books:.1
f|{h}! សៀវភៅមេរៀនខ្ញុំបាត់ហើយ ស្អែកប្រឡងធំ!|{h}! My study notebook is gone before tomorrow's exam!|f:cry!panic h:shock
h|កុំភ័យ! យើងជួយរកទាំងអស់គ្នា មិនទុកឱ្យឯងធ្លាក់ទេ។|Do not panic! We will find it together!|h:comfort_pat f:nod!sad
# peek|library|day|clear|tense|លួចមើលក្នុងបណ្ណាល័យ|Peeking in the Library|h:-.3 f:.3 e:.75|books:.4
n|{h} លួចមើលក្រោយធ្នើសៀវភៅ ហើយឃើញកាបូបចម្លែកមួយ។|{h} peeked behind the shelves and spotted a forgotten bag.|h:door_peek!confused f:hide_behind
e|អរគុណកូនៗ! នេះសៀវភៅដែលភ្លេចនៅតុគ្រូ។|Found it! It was left right on the teacher's desk.|e:give h:handshake!relieved
# pass|school|golden_hour|rainbow|happy|ជាប់ប្រឡងទាំងអស់គ្នា|Passing Together|h:-.3 f:.25 e:.7|trophy:.1
f|យើងជាប់ប្រឡងហើយ! អរគុណមិត្តល្អរបស់ខ្ញុំ!|We passed! Thank you for being the best friend ever!|f:hug!proud h:cheer!happy e:clap`,
  },
  market_comedy: {
    icon: '😂', km: 'កំប្លែងផ្សារ', en: 'Market Comedy', title: ['តថ្លៃដល់ឆ្កែព្រុស', 'Bargaining Chaos'],
    log: 'អ្នកទិញតថ្លៃខ្លាំងពេក រហូតដល់កើតរឿងកំប្លែងពេញផ្សារ',
    cast: { h: ['ពូជុំ', 'Uncle Chum', 'm', 'man'], f: ['មីងឡៃ', 'Aunt Lai', 'f', 'woman'], e: ['យាយមុំ', 'Yeay Mom', 'f', 'grandma'] },
    text: `
# stall|market|dawn|clear|funny|តថ្លៃត្រីផ្សារ|Fish Market Bargain|h:-.35 f:.25|basket:.1
h|មីង! ត្រីនេះមួយគីឡូថ្លៃប៉ុន្មាន? បើថោកខ្ញុំទិញដប់គីឡូ!|Auntie! How much per kilo? If cheap I will buy ten!|h:point!happy f:talk
f|ហាហា! បើតថ្លៃទៀត ខ្ញុំឲ្យពូហែលទឹកទៅចាប់ខ្លួនឯង!|Haha! Bargain lower and you can swim to catch them yourself!|f:angry h:shock!confused
# chaos|market|day|clear|funny|ដួលកញ្ច្រែងបន្លែ|Tumbled Basket|h:-.3 f:.3 e:.8|vegetables:.05
n|ពូជុំភ្ញាក់ផ្អើល រត់ជំពប់កញ្ច្រែងដួលផ្ងារពេញផ្សារ។|Startled, Uncle Chum tripped right over the vegetable basket!|h:trip_fall!panic f:laugh e:laugh
# peace|market|golden_hour|clear|happy|សើចសប្បាយជាមួយគ្នា|Friends Over Laughs|h:-.3 f:.25 e:.75|money:.1
e|អ៊ំៗឈប់ឈ្លោះគ្នាទៅ! អ្នកលក់ក៏ចំណេញ អ្នកទិញក៏សប្បាយ។|Laugh it off! Both buyer and seller leave smiling.|e:nod!happy h:handshake f:laugh`,
  },
  live_selling: {
    icon: '📱', km: 'ឡាយលក់អនឡាញ', en: 'Live Selling', title: ['ឡាយលក់ដាច់ផ្ទុះ', 'Viral Live Sale'],
    log: 'ក្មេងភូមិចាប់ផ្តើមឡាយលក់ផលិតផលខ្មែររហូតដល់ល្បី',
    cast: { h: ['នីតា', 'Nita', 'f', 'girl2'], f: ['តារា', 'Tara', 'm', 'boy'], e: ['ម៉ែ', 'Mother', 'f', 'mother'] },
    text: `
# start|home|day|clear|funny|ឡាយថ្ងៃដំបូង|First Live Stream|h:-.3 f:.3|phone:.05 box:.6
h|សួស្តីបងប្អូន! ថ្ងៃនេះខ្ញុំលក់ស្បៃខ្មែរស្អាតៗ មើលចុះ!|Hello everyone! Live selling authentic Khmer scarves today!|h:phone!happy f:wave
f|អូយ! មានមនុស្សមើលតែ ២ នាក់ គឺម៉ែ និងខ្ញុំ!|Whoa! Only two viewers — Mom and me!|f:laugh!confused h:idle!shy
# boost|mall|day|clear|happy|កម្ម៉ង់ចូលដូចភ្លៀង|Orders Flooding In|h:-.35 f:.25 e:.8|box:.05 phone:.5
n|សុទ្ធតែស្មោះត្រង់ និងគុណភាពល្អ ធ្វើឱ្យមនុស្សចែករំលែករាប់ពាន់នាក់!|Honesty and quality sent orders soaring into the thousands!|h:cheer!proud f:phone!happy e:clap!happy
# pack|home|dusk|clear|happy|វេចខ្ចប់ជោគជ័យ|Packing Success|h:-.3 f:.25 e:.75|money:.1 box:.55
e|កូនម៉ែពូកែណាស់! តាំងចិត្តស្មោះ គង់តែជោគជ័យ។|Proud of you! Honest work always brings success.|e:hug!proud h:bow_respect!relieved f:nod`,
  },
  detective: {
    icon: '🕵️', km: 'ស៊ើបអង្កេត', en: 'Detective', title: ['អាថ៌កំបាំងខ្សែកមាស', 'The Golden Necklace'],
    log: 'អ្នកស៊ើបអង្កេតភូមិស្វែងរកការពិតដោយឆ្លាតវៃ',
    cast: { h: ['សំណាង', 'Samnang', 'm', 'man2'], f: ['ដាវី', 'Davy', 'f', 'woman'], e: ['មេភូមិ', 'Chief', 'm', 'grandpa2'] },
    text: `
# clue|palace_hall|night|clear|tense|ខ្សែកបាត់កណ្តាលយប់|Vanished at Midnight|h:-.35 f:.25 e:.75|gem:.1
e|ខ្សែកមាសបុរាណបាត់ពីបន្ទប់នេះហើយ! អ្នកណាចូលមក?|The golden necklace vanished from this room! Who came in?|e:shock!panic f:cry!scared h:think
h|ឈប់! មានស្នាមជើងភក់នៅមាត់ទ្វារ... ច្បាស់ជាមានអ្នកលួចមើល!|Wait! Muddy footprints by the door... someone was watching!|h:door_peek!confused f:hide_behind
# reveal|village|dawn|fog|epic|រកឃើញការពិត|The Clue Revealed|h:-.3 f:.3 e:.8|lamp:.1
h|នេះជាកូនសោដែលជ្រុះ! ការពិតគ្មានអ្នកណាលួចទេ មានតែសត្វស្វា!|Found the fallen key! A playful monkey hid the necklace!|h:point!proud f:shock!relieved e:laugh
# peace|village|day|clear|happy|ភូមិស្ងប់សុខ|Truth Restored|h:-.3 f:.25 e:.75|flowers:.2
n|ការស៊ើបដោយភស្តុតាង មិនចោទអ្នកណាផ្តេសផ្តាស បានរក្សាសន្តិភាព។|Checking real facts kept innocent neighbors safe.|h:handshake!happy f:nod e:clap`,
  },
  karma_tale: {
    icon: '☸️', km: 'រឿងកម្មផល', en: 'Karma Tale', title: ['ផ្លែល្អចេញពីចិត្តល្អ', 'Seeds of Kindness'],
    log: 'អ្នកមានអំនួត និងអ្នកក្រីក្រចិត្តបុណ្យ — កម្មផលមិនដែលភ្លេចទេ',
    cast: { h: ['សុវណ្ណ', 'Sovann', 'm', 'farmer'], f: ['ចិត្រា', 'Chitra', 'm', 'man'], e: ['ព្រះសង្ឃ', 'Monk', 'm', 'monk'] },
    text: `
# pride|road|day|clear|tense|ចិត្តអំនួត|Arrogant Pride|h:-.35 f:.25|ricesack:.4
f|ហឹស! អ្នកក្រដូចឯង កុំមកសុំអង្ករខ្ញុំ!|Hmph! Do not beg rice from someone rich like me!|f:angry!jealous h:idle!sad
h|មិនអីទេបង ខ្ញុំខំប្រឹងដោយដៃខ្លួនឯង។|It is alright, brother. I will work with my own hands.|h:bow_respect!sad
# storm_test|village|night|storm|tense|ព្យុះសាកល្បង|The Storm Test|h:-.3 f:.3 e:.8|lamp:.1
n|យប់មួយ ព្យុះបោកបក់។ ឃ្លាំងរបស់ចិត្រាលិចទឹក ហើយសុវណ្ណជួយសង្គ្រោះ!|A storm flooded Chitra's store, and Sovann rushed to help!|h:pour_water f:cry!panic e:sampeah
# lesson|ruins|golden_hour|clear|calm|ធម៌កម្មផល|Lesson of Karma|h:-.3 f:.25 e:.75|flowers:.2
e|ដាំអ្វី បានផលហ្នឹង។ ចិត្តមេត្តាមិនដែលចាញ់ឡើយ។|You reap what you sow. Kindness always wins.|e:talk!relieved f:sampeah!shy h:handshake!happy`,
  },
  cooking_battle: {
    icon: '🍲', km: 'ប្រកួតធ្វើម្ហូប', en: 'Cooking Battle', title: ['សម្លកកូរដ៏អស្ចារ្យ', 'Best Samlor Korko'],
    log: 'ការប្រកួតធ្វើម្ហូបប្រពៃណីខ្មែររវាងមេចុងភៅក្មេង និងចាស់',
    cast: { h: ['ចាន់ណា', 'Channa', 'f', 'chef'], f: ['ប៊ុនធឿន', 'Bunthoeun', 'm', 'chef'], e: ['យាយផាន', 'Yeay Phan', 'f', 'grandma'] },
    text: `
# cookoff|kitchen|day|clear|epic|បើកការប្រកួត|Cooking Showdown|h:-.35 f:.25 e:.8|pot:.05
n|ក្លិនប្រហុក និងស្លឹកម្រុំឈ្ងុយពេញផ្ទះបាយ! ការប្រកួតចាប់ផ្តើម!|Fresh Khmer herbs filled the kitchen as the cook-off began!|h:cook!proud f:cook!angry e:think
f|សម្លខ្ញុំប្រាកដជាឈ្ងុយជាងឯងដប់ដង!|My stew will smell ten times better than yours!|f:point!jealous h:pour_water
# judge|restaurant|day|clear|funny|ភ្លក្សសម្ល|The Taste Test|h:-.3 f:.3 e:.75|plate:.1
e|អូហូ! ផ្អែម ជូរ ប្រៃ ហឹរ... ឆ្ងាញ់ដល់ស្រក់ទឹកភ្នែក!|Oh! Balanced Khmer flavor — delicious beyond words!|e:eat!happy h:idle!shy f:shock
# share_win|festival|golden_hour|clear|happy|រសជាតិភូមិខ្មែរ|Winning Together|h:-.3 f:.25 e:.75|trophy:.1
h|ម្ហូបខ្មែរឆ្ងាញ់ ព្រោះយើងធ្វើដោយក្តីស្រឡាញ់!|Khmer food tastes best when cooked with love!|h:handshake!happy f:clap!relieved e:hug`,
  },
  time_travel: {
    icon: '⏳', km: 'ឆ្លងពេលវេលា', en: 'Time Travel', title: ['វិលទៅសម័យអង្គរ', 'Back to Angkor'],
    log: 'ក្មេងសម័យថ្មីរកឃើញគ្រីស្តាល់បុរាណ រួចឆ្លងទៅជួបមហានគរ',
    cast: { h: ['ភិរម្យ', 'Phirom', 'm', 'boy'], f: ['ទេវី', 'Tevy', 'f', 'princess'], e: ['ឥសី', 'Hermit', 'm', 'grandpa2'] },
    text: `
# portal|ruins|night|aurora|epic|ពន្លឺអាថ៌កំបាំង|The Ancient Portal|h:-.3|crystal:.2
n|ពន្លឺអូរ៉ូរ៉ាចែងចាំងលើប្រាសាទបុរាណ! {h} លោតចូលក្នុងចន្លោះពេល។|Aurora glowed over ancient stones as {h} stepped through time.|h:cast_spell!surprised
# angkor|palace|golden_hour|clear|epic|ជួបព្រះនាងអង្គរ|Meeting the Princess|h:-.4 f:.25 e:.8|flowers:.5
f|អ្នកមកពីអនាគតឬ? សូមស្វាគមន៍មកកាន់មហានគរអង្គរ!|A traveler from the future? Welcome to mighty Angkor!|f:sampeah!proud h:bow_respect!love e:nod
# return|ruins|dawn|meteor|happy|រក្សាមរតកដូនតា|Keep Our Heritage|h:-.3 f:.25 e:.75|crystal:.1
e|ត្រឡប់ទៅវិញ ចូររក្សាវប្បធម៌ និងសិល្បៈខ្មែរឱ្យគង់វង្ស។|Return and keep our Khmer heritage shining bright.|e:comfort_pat h:nod!proud f:wave`,
  },
  zombie_survival: {
    icon: '🧟', km: 'រស់រានពីហ្សុំប៊ី', en: 'Zombie Survival', title: ['រាត្រីចន្ទក្រហម', 'Red Moon Survival'],
    log: 'ក្រុមមិត្តភក្តិតស៊ូការពារភូមិក្រោមចន្ទក្រហមរន្ធត់',
    cast: { h: ['វុទ្ធី', 'Vuthy', 'm', 'sporty'], f: ['លីណា', 'Lina', 'f', 'sportyf'], x: ['ហ្សុំប៊ី', 'Zombie', 'm', 'zombie'] },
    text: `
# red_moon|cemetery|blood_moon|ashfall|tense|ចន្ទក្រហមរះ|Rise of the Blood Moon|h:-.4 f:.2 x:.8|lamp:.1
n|ចន្ទក្រហមរះឡើង! ផេះហោះពេញមេឃ ហើយហ្សុំប៊ីចេញមក!|Under the blood moon and drifting ash, zombies rose!|h:scared!panic f:hide_behind x:walk
# fight|battlefield|night|sandstorm|epic|តស៊ូការពារ|Defending the Gate|h:-.35 f:.25 x:.8|sword:.1
h|កុំរត់! លើកខែលការពារភូមិយើងទាំងអស់គ្នា!|Hold the line! Defend our village gate!|h:sword!angry f:bow!panic x:angry
# dawn_safe|village|dawn|rainbow|happy|ពន្លឺព្រឹកជ័យជម្នះ|Saved by Dawn|h:-.3 f:.25|flowers:.2
n|ពន្លឺព្រះអាទិត្យរះ ឥន្ទធនូផុសឡើង។ ពួកគេរស់រានបានហើយ!|Dawn broke with a bright rainbow. They survived the night!|h:hug!relieved f:cheer!happy`,
  },
  wedding_drama: {
    icon: '💒', km: 'រឿងរោងការខ្មែរ', en: 'Wedding Drama', title: ['ចងដៃស្នេហ៍ស្មោះ', 'A True Wedding'],
    log: 'រឿងស្នេហា និងការសុំខមាទោសក្នុងរោងការប្រពៃណីខ្មែរ',
    cast: { h: ['បញ្ញា', 'Panhya', 'm', 'prince'], f: ['ចរិយា', 'Chariya', 'f', 'princess'], e: ['ម៉ែ', 'Mother', 'f', 'mother'] },
    text: `
# clash|khmer_wedding|day|clear|tense|មានការយល់ច្រឡំ|A Wedding Dispute|h:-.35 f:.25 e:.8|flowers:.1
n|មុនពេលហែកូនកំលោះ ស្រាប់តែមានការយល់ច្រឡំក្នុងរោងការ!|Right before the procession, a misunderstanding broke out!|f:cry!sad h:shock!confused e:angry
h|ឈប់សិន! ខ្ញុំមិនដែលក្បត់ចិត្ត {f} សូម្បីតែម្តងឡើយ!|Wait! I have never betrayed {f} for even a moment!|h:kneel!love f:door_peek!shy
# forgive|khmer_wedding|golden_hour|sakura|happy|ភ្លេងការបន្លឺ|Music of Forgiveness|h:-.3 f:.25 e:.75|flowers:.2
e|បើស្រឡាញ់គ្នាដោយចិត្តស្មោះ ម៉ែសូមជូនពរឱ្យសុខចម្រើន!|With honest hearts, Mom gives you both her blessing!|e:comfort_pat!relieved h:hug!love f:hug!love
# celebrate|festival|dusk|clear|happy|សុភមង្គលគូស្វាមី|Happily Married|h:-.3 f:.25 e:.75|lamp:.5
n|ភ្លេងការបុរាណបន្លឺឡើង ជូនពរគូស្វាមីភរិយាថ្មីឱ្យរស់នៅជាមួយគ្នាជារៀងរហូត!|Traditional wedding music celebrated their love forever!|h:dance!happy f:dance!happy e:clap!happy`,
  },
};
