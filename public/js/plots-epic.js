// Multi-Plot Generators for Battle, Khmer Horror (`ap_horror`), Egyptian Horror (`egypt_horror`),
// Dragon Legends (`dragon_legend`), Kaiju Titans (`kaiju_city`), and Superhero Team (`hero_team`).
// Plugs straight into `newstory.js` so every genre produces 100+ unique non-repeating stories!
export const EPIC_PLOTS = {
  battle: `
@siege!early|ការពារ{a}ពី{b}|defend {a} against {b}|yak|មេទ័ពយក្ស|Yaksha General|m
T សមរភូមិ{a}|Battle for {a}
T {h} និងទ័ពដំរីសឹកទល់{b}|{h} and the War Elephants vs {b}
T ជ័យជម្នះភ្លើងព្រួញនៅ{a}|Fire Arrow Victory at {a}
A បន្ទាយអង្គរ=the Angkor Fortress,ព្រំដែនភូមិ{v}=the {v} Border,ច្រកភ្នំមាស=the Golden Pass,កំពង់ទន្លេ=the River Gate
B កងទ័ពយក្ស|the Yaksha Army|ប្រើទ័ពដំរីសឹកវាយបំបែកជួរមុខ|break the front line with war elephants
B ទ័ពសេះងងឹត|the Dark Cavalry|ដាក់របាំងខែល និងបាញ់ព្រួញភ្លើង|raise shield walls and fire flaming arrows
B កងទ័ពខ្មោច|the Shadow Legion|ដេញវាយដោយពន្លឺភ្លើង និងស្គរចម្បាំង|drive them back with torches and war drums
B ចោរសមុទ្របុរាណ|the Ancient Raiders|រួមទ័ពសេះចម្បាំងបើកការវាយឡោមព័ទ្ធ|flank them together with war horses
# palace@dawn|clear|epic|បញ្ជាចម្បាំង|Call to Battle|flag:.8 drum:.2
n|ស្គរចម្បាំងលាន់កងរំពង។ {b} កំពុងវាយលុក{a}!|War drums roared. {b} was marching on {a}!|e:point h:sampeah f:nod
h|ទូលបង្គំសុខចិត្តដឹកនាំទ័ពសេះចម្បាំងទៅការពារ{a}!|I will lead our cavalry to defend {a}!|h:sword f:bow
C ដើម្បីឈ្នះ{b} អ្នកត្រូវ{r}។|To defeat {b}, you must {r}.
J តែកម្លាំងយើងនៅខ្វះ។ ទៅប្រមូលទ័ពជំនួយនៅតាមព្រំដែនសិន។|Our force is not yet enough. Gather allies along the frontier first.
K ពួកគេបានទទួលជំនួយទ័ពដំរីសឹក និងធ្នូភ្លើងបន្ថែម!|They gained extra war elephants and fire archers!
D ពេលយប់មកដល់ ភ្លើងជំរំរបស់{b}ឆេះក្រហមពេញជ្រលងភ្នំ។|By nightfall, the campfires of {b} glowed red across the valley.
# road@day|wind|tense|ក្បួនទ័ពដំរីសឹក|March of War Elephants|flag:.8
n|{h} ជិះសេះចម្បាំង ហើយ {e} ជិះដំរីសឹក នាំកងទ័ពឆ្ពោះទៅសមរភូមិ។|{h} rode a war horse while {e} led the war elephants forward.|h:warhorse f:ride e:warelephant
f|មើលទង់ជ័យសត្រូវនៅមុខ! ពួកវាមកដល់ហើយ!|Look at their banners ahead! They are here!|f:point!scared
# battlefield@dusk|wind|epic|ការប្រយុទ្ធកណ្តាលព្រួញភ្លើង|Clash Under Fire Arrows|flag:.8
n|ព្រួញភ្លើងហោះកាត់មេឃ! {h} និង {f} ចូលប្រយុទ្ធយ៉ាងអង់អាច!|Flaming arrows crossed the sky as {h} and {f} charged bravely!|h:sword f:bow x:angry
CHANGE
h|យើងត្រូវ{r}! វាយសម្រុក!|Now we {r}! Charge!|h:warhorse f:spear x:shock
R {b} បាក់ទ័ពដកថយ! សមរភូមិ{a}ទទួលបានសន្តិភាពឡើងវិញ។|{b} retreated! Peace returned to {a}.
@bridgewar!late|ដណ្តើម{a}មកវិញពី{b}|retake {a} from {b}|yak|មេទ័ពក្រុងយក្ស|Yaksha Commander|m
T សង្គ្រាមរំដោះ{a}|War to Free {a}
T ដាវក្លាហានរបស់ {h} នៅ{a}|{h}'s Brave Blade at {a}
T {h} និងជ័យជម្នះលើ{b}|{h} and Victory over {b}
A ប្រាសាទបុរាណ=the Old Temple,វាំងមាស=the Golden Hall,ទ្វារនគរ=the Kingdom Gate,វាលភ្នំ=the Highlands
B មេទ័ពយក្ស|the Yaksha Commander|បាញ់ព្រួញភ្លើងផ្តាច់ទង់ជ័យមេទ័ព|cut down the enemy banner with fire arrows
B កងទ័ពដែក|the Iron Guard|លើកខែលការពាររួចរុញទៅមុខព្រមគ្នា|advance together behind a shield wall
B ពួកឈ្លានពាន|the Invaders|ប្រើសេះចម្បាំងរត់កាត់ផ្សែងចូលវាយបក|charge through the smoke on war horses
B កងកម្លាំងងងឹត|the Dark Host|បន្លឺស្គរជ័យលើកទឹកចិត្តកងទ័ព|sound victory drums to rally every soldier
# battlefield@dusk|clear|tense|ការបាត់បង់{a}|{a} Fallen|drum:.2
n|{b} បានដណ្តើមយក{a}។ ប្រជារាស្ត្រសង្ឃឹមលើ {h} តែម្នាក់គត់!|{b} seized {a}. The people counted on {h}!|h:shield f:spear x:angry
C មេទ័ពខ្លាំងមិនឈ្នះដោយកំហឹងទេ គឺត្រូវ{r}។|True commanders win with strategy: {r}.
J ទៅរៀនក្បាច់ទ័ពដំរីសឹកពីព្រះរាជាជាមុនសិន។|First learn elephant-line tactics from the elder king.
K ពួកគេស្គាល់ចំណុចខ្សោយរបស់{b}ហើយ!|Now they knew the weakness of {b}!
D ទ័ពខ្មែរហត់នឿយ ហើយខែលជាច្រើនបានបែក។|The soldiers were weary and many shields were cracked.
# road@dawn|fog|tense|ពន្លឺក្លាហាន|Light of Courage|flag:.2
n|ក្រោមអ័ព្ទព្រលឹម {h} និង {f} រៀបជួរទ័ពឡើងវិញ។|In dawn fog, {h} and {f} formed ranks once more.|h:warhorse f:ride
# battlefield@dawn|clear|happy|ជ័យជម្នះភ្លឺចិញ្ចាច|Bright Victory|flag:.5
CHANGE
h|ដើម្បីមាតុភូមិ! យើង{r}!|For our homeland! We {r}!|h:sword f:bow x:kneel!sad
R {a} ត្រូវបានរំដោះ! អ្នកភូមិលើកទង់ជ័យអបអរ {h} ពេញនគរ។|{a} was freed! Villagers raised banners celebrating {h}.
`,

  ap_horror: `
@banana_ap!early|បណ្តេញ{b}ចេញពី{a}|banish {b} from {a}|ap|អាបយប់|Ap Spirit|f
T យប់រន្ធត់នៅ{a}|Horror Night at {a}
T {h} និង{b}កណ្តាលអាធ្រាត្រ|{h} and {b} at Midnight
T បណ្តាសា{b}នៅភូមិ{v}|Curse of {b} in {v}
A ចម្ការចេក=the Banana Grove,ដើមជ្រៃចាស់=the Old Banyan,វាលផ្នូរ=the Cemetery,អណ្តូងបុរាណ=the Haunted Well
B អាបយប់|the Ap Spirit|កាន់ចង្កៀងភ្លើងតាំងចិត្តស្ងប់មិនរត់|hold the lamp steady without panic
B ខ្មោចព្រាយ|the Prey Ghost|សំពះអ្នកតា និងចងក្រមាការពារ|pray to the guardian shrine with a krama
B ប្រេតស្រែកយំ|the Weeping Preta|ឧទ្ទិសបុណ្យ និងជួងវត្ត|offer kindness and ring the temple bell
B វិញ្ញាណតៃហោង|the Tai Hong Spirit|អុជទៀនបំភ្លឺផ្លូវឱ្យវិញ្ញាណស្ងប់|light candles to guide the spirit to peace
# village@dusk|fog|calm|ការព្រមានរបស់{ep}|{ep}'s Warning|lamp:.8
n|ល្ងាចនោះ {a} ស្ងាត់ជ្រងំ។ {e} ព្រមានថា {b} កំពុងចេញរកស៊ី!|{a} fell silent at dusk. {e} warned that {b} was roaming!|e:point!sad h:think f:scared
C កុំភ័យរត់! វិធីដោះស្រាយពិតគឺ{r}។|Do not flee in panic! Instead, {r}.
J ទៅសុំចង្កៀង និងក្រមាសំណាងពីផ្ទះចាស់នៅចុងភូមិសិន។|Fetch the blessed lamp and krama from the elder's house first.
K ពួកគេទទួលបានចង្កៀងភ្លឺច្បាស់ និងចិត្តក្លាហាន!|They received a bright oil lamp and steady courage!
D ស្រាប់តែខ្យល់បក់រលត់ភ្លើងស្ទើរអស់!|Suddenly a cold gust nearly snuffed the flame!
# bananatree@night|fog|tense|ពន្លឺក្រហមហោះ|The Floating Red Glow|lamp:.2
n|{h} និង {f} ឃើញ{b}ហោះឆ្លងកាត់{a}!|{h} and {f} spotted {b} gliding across {a}!|x:float h:lantern f:scared!scared
f|បង {h}! មើលលើអាកាសនោះ!|{h}! Look up in the dark!|f:scared!scared
# cemetery@night|fog|epic|តតាំង{b}|Facing {b}|candle:.3
CHANGE
h|ខ្ញុំមិនខ្លាចទេ! ពួកយើង{r}!|I am not afraid! We {r}!|h:lantern f:sampeah x:scared
R ពេលព្រលឹម {b} រលាយបាត់។ ភូមិ{v} ស្ងប់សុខឡើងវិញ!|At dawn {b} vanished, and {v} grew peaceful once more!
@banyan_curse!late|បំបែកអាគមនៅ{a}|break the curse at {a}|banyanghost|ខ្មោចដើមជ្រៃ|Banyan Ghost|f
T អាថ៌កំបាំង{a}|Secret of {a}
T {h} និង{b}|{h} and {b}
T យប់ដ៏វែងនៅ{a}|The Long Night at {a}
A ដើមជ្រៃខ្មោច=the Haunted Banyan,ផ្ទះចាស់=the Old House,ផ្លូវចេញចូលភូមិ=the Village Gate,វាលផ្នូរ=the Graveyard
B ខ្មោចដើមជ្រៃ|the Banyan Ghost|ប្រគល់កាដូគោរព និងសំពះសុំខមាទោស|bow respectfully and ask forgiveness
B មេធ្មប់|the Dark Sorcerer|បំភ្លឺចង្កៀងរួមគ្នាជាក្រុម|shine lamps together as one team
B ខ្មោចអណ្តូង|the Well Ghost|បិទគម្របអណ្តូងដោយផ្កាឈូក|seal the well with lotus blossoms
B បិសាចស្បៃខ្មៅ|the Dark Shadow|និយាយពាក្យពិតដោយស្មោះត្រង់|speak the honest truth without fear
# banyan@night|wind|tense|សំឡេងយំក្រោមដើមឈើ|Weeping Under the Tree|lamp:.7
n|អ្នកភូមិឮសំឡេងយំពី{a}។ {b} កំពុងខឹង!|Villagers heard weeping from {a}. {b} was angry!|x:float h:scared f:scared
C វិញ្ញាណមិនចង់បៀតបៀនទេ។ ត្រូវ{r}។|The spirit seeks peace. You must {r}.
J ទៅរកផ្កា និងទៀននៅផ្ទះសិន មុនត្រឡប់មក{a}។|Gather flowers and candles first before returning to {a}.
K ពួកគេយល់ពីប្រវត្តិពិតរបស់{b}ហើយ។|They learned the sad truth behind {b}.
D ផ្សែងអ័ព្ទគ្របដណ្តប់ផ្លូវមើលមិនឃើញមុខគ្នា។|Thick fog swallowed the path.
# home@night|clear|tense|ភ្លើងទៀនញ័រ|Flickering Candlelight|candle:.2
n|{h} និង {f} រៀបចំគ្រឿងសក្ការៈដោយដៃញ័រ។|{h} and {f} prepared offerings with trembling hands.|h:talk f:sampeah
# banyan@night|clear|happy|ភាពស្ងប់ស្ងាត់ត្រឡប់មកវិញ|Peace Returns|flowers:.7
CHANGE
n|ពួកគេ{r} ហើយពន្លឺកក់ក្តៅបានលេចឡើង!|They chose to {r}, and a warm glow appeared!|h:sampeah f:sampeah x:kneel!sad
R {b} លែងខឹងទៀតហើយ! អ្នកភូមិរស់នៅយ៉ាងសុខសាន្ត។|{b} forgave them, and the village lived in peace.
`,

  egypt_horror: `
@mummy_tomb!early|បំបែកបណ្តាសា{a}|break the curse of {a}|mummy|ស្តេចម៉ាំមី|Mummy King|m
T បណ្តាសា{b}នៅ{a}|Curse of {b} at {a}
T {h} និងផ្នូរ{a}|{h} and the Tomb of {a}
T យប់ភ្ញាក់ឡើងរបស់{b}|Night {b} Awakens
A ពីរ៉ាមីតមាស=the Golden Pyramid,ផ្នូរស្តេច=the Royal Crypt,បន្ទប់អាថ៌កំបាំង=the Secret Chamber,ប្រាសាទខ្សាច់=the Sand Temple
B ស្តេចម៉ាំមី|the Mummy King|ប្រគល់មកុដមាសត្រឡប់ទៅកន្លែងដើម|return the golden crown to its resting place
B មហេសីម៉ាំមី|the Mummy Queen|ដាក់ត្បូងពេជ្រចូលហិបស្តេចវិញ|place the royal gem back in the chest
B បណ្តាសាខ្សាច់|the Sand Curse|សំពះគោរពវិញ្ញាណបុព្វបុរស|bow in respect to the ancient ancestors
B អ្នកយាមផ្នូរ|the Tomb Guardian|អុជទៀនបួនទិសបិទទ្វារផ្នូរ|light candles to seal the ancient gate
# egypt_pyramid@dusk|wind|tense|មុខពីរ៉ាមីត|Before the Pyramids|lamp:.8
n|ពន្លឺថ្ងៃលិចចាំងលើ{a}។ {e} ប្រាប់ថា {b} កំពុងយាមកំណប់!|Sunset painted {a} gold. {e} warned that {b} guarded the tomb!|e:point h:lantern f:think
C កុំលោភលន់! ដើម្បីរួចខ្លួន ត្រូវ{r}។|Never be greedy! To escape, you must {r}.
J ស្វែងរកសញ្ញាបុរាណនៅជញ្ជាំងផ្នូរជាមុនសិន។|First read the ancient carvings along the entrance.
K ពួកគេយល់ពីអត្ថន័យនៃបណ្តាសា{b}ហើយ!|They understood the meaning of {b}'s curse!
D ទ្វារថ្មធំបិទជិត ហើយខ្យល់ខ្សាច់បក់ចូលពេញផ្នូរ!|The stone gate slammed shut as desert dust swirled inside!
# crypt@night|fog|tense|សំឡេងក្រោកពីផ្នូរ|Rising from the Tomb|chest:.5 crown:.4
n|ស្រាប់តែ{b}បើកភ្នែកពណ៌បៃតង!|Suddenly {b}'s eerie green eyes opened!|x:float h:shock f:scared!scared
# egypt_pyramid@dawn|clear|happy|រួចផុតពីបណ្តាសា|Free from the Curse|flowers:.7
CHANGE
h|យើងសូមគោរព ហើយ{r}!|With respect, we {r}!|h:give f:sampeah x:kneel!sad
R បណ្តាសារលាយបាត់! {h} និង {f} ចេញមកក្រៅចំពេលព្រះអាទិត្យរះ។|The curse lifted, and {h} and {f} stepped out into sunrise.
@scarab_gate!late|បិទទ្វារ{a}មុន{b}ចេញមក|seal {a} before {b} escapes|mummy_queen|មហេសីម៉ាំមី|Mummy Queen|f
T អាថ៌កំបាំងពីរ៉ាមីត{a}|Secret of {a}
T {h} ទល់នឹង{b}|{h} vs {b}
T ផ្លូវរត់ចេញពី{a}|Escape from {a}
A ច្រកផ្នូរបុរាណ=the Ancient Gate,ទីលានស្វីង=the Sphinx Yard,ឃ្លាំងមាស=the Gold Vault,ប្រាសាទក្រោមដី=the Deep Crypt
B មហេសីម៉ាំមី|the Mummy Queen|ដាក់ត្បូងទិព្វចូលទីសក្ការៈវិញ|restore the sacred jewel to the altar
B ខ្មោចខ្សាច់|the Sand Ghost|បញ្ចេញពន្លឺចង្កៀងបណ្តេញស្រមោល|shine the lantern to scatter the shadows
B បណ្តាសាអេហ្ស៊ីប|the Pharaoh's Curse|គោរពពាក្យសច្ចា និងមិនយករបស់បុរាណ|honor the vow and leave relics untouched
B មេទ័ពម៉ាំមី|the Mummy General|សហការគ្នាបិទគម្របហិបបុរាណ|work together to shut the royal chest
# crypt@night|clear|tense|ការបើកហិប|Opening the Chest|chest:.5 gem:.4
n|{b} ភ្ញាក់ឡើងការពារ{a}!|{b} awakened to guard {a}!|x:angry h:scared f:shock
C វត្ថុបុរាណជាកេរ្តិ៍ដូនតា។ ត្រូវ{r}។|Ancient relics belong to history. You must {r}.
J ប្រញាប់ដើររកស្នាមជើងដើមក្នុងផ្នូរ។|Quickly trace the marks back through the crypt.
K ពួកគេរកឃើញកន្លែងដើមរបស់ត្បូងហើយ!|They found the jewel's rightful place!
D ស្រមោល{b}កាន់តែចូលមកជិតជារៀងរាល់វិនាទី!|{b}'s shadow drew closer every second!
# crypt@night|fog|tense|រត់ក្នុងភាពងងឹត|Run in the Dark|candle:.2
n|{h} និង {f} រត់គេចកាត់ពន្លឺភ្លើងទៀនញ័រទទ្រើត!|{h} and {f} raced past flickering tomb candles!|h:run f:run x:walk
# egypt_pyramid@dawn|clear|happy|ថ្ងៃថ្មីលើវាលខ្សាច់|New Dawn over the Sands|crown:.5
CHANGE
h|យើងធ្វើបានហើយ! យើង{r}!|We did it! We chose to {r}!|h:give f:cheer x:idle
R ទ្វារ{a}បិទស្ងាត់។ ព្រះអាទិត្យរះចាំងពីរ៉ាមីតយ៉ាងស្អាត។|{a} sealed quietly as sunrise lit the pyramids.
`,

  dragon_legend: `
@volcano_dragon!early|ការពារ{a}ពី{b}|save {a} from {b}|euro_dragon|នាគភ្លើង|Fire Dragon|m
T ទេវកថានាគនៅ{a}|Dragon Legend of {a}
T {h} និង{b}|{h} and {b}
T ភ្នំភ្លើងនាគ និងជ្រោះ{a}|Dragon Volcano and {a}
A ជ្រោះប៊ូស្រា=Bousra Waterfall,ព្រៃអាថ៌កំបាំង=the Mystic Jungle,កំពូលភ្នំ=the Mountain Peak,ភូមិ{v}={v} Village
B នាគភ្លើង|the Fire Dragon|ហៅនាគទឹកកកមកពន្លត់ភ្លើង|summon the frost dragon to cool the flames
B ព្យុះកម្អែលភ្នំភ្លើង|the Lava Storm|សំពះសុំព្រះនាគរាជជួយការពារ|pray to the sacred Naga to shield the land
B កងទ័ពភ្លើង|the Flame Beast|បាញ់ធ្នូពន្លឺកាត់អាកាស|fire glowing arrows into the ash sky
B ផ្សែងខ្មៅ|the Ash Cloud|នាំអ្នកភូមិទៅជ្រកក្រោមជ្រោះត្រជាក់|lead villagers to the cool waterfall mist
# volcano@dusk|wind|epic|នាគភ្លើងក្រោកឡើង|The Fire Dragon Rises|flag:.8
n|ភ្នំភ្លើងផ្ទុះ! {b} ព្រួសភ្លើងក្តៅគគ្រឹគឆ្ពោះមក{a}!|The volcano erupted! {b} breathed fire toward {a}!|x:angry h:shock f:scared
C កម្លាំងភ្លើងទល់ភ្លើងមិនឈ្នះទេ។ ត្រូវ{r}។|Fire cannot beat fire. You must {r}.
J ឡើងទៅជ្រោះប៊ូស្រាសួររកគុជនាគជាមុនសិន។|Climb to Bousra Waterfall to find the dragon pearl first.
K ពួកគេទទួលបានគុជទឹកកកដ៏ត្រជាក់!|They obtained the cool frost pearl!
D ផ្សែងភ្លើងឡើងខ្ពស់បាំងព្រះចន្ទអស់!|Ash plumes climbed high, blotting out the moon!
# bousra@day|clear|calm|គុជនាគនៅជ្រោះ|Pearl at the Waterfall|gem:.5
n|{h} និង {f} រកឃើញពន្លឺចាំងក្រោមជ្រោះប៊ូស្រា!|{h} and {f} found a shining glow beneath Bousra Waterfall!|h:point!happy f:cheer
# volcano@dawn|clear|happy|សន្តិភាពលើកំពូលភ្នំ|Peace on the Peak|gem:.5
CHANGE
h|សូមឱ្យទឹក និងភ្លើងរស់នៅសុខសាន្ត! យើង{r}!|May water and fire live in harmony! We {r}!|h:cheer f:sampeah x:idle
R {b} ស្ងប់អារម្មណ៍វិញ។ ជ្រោះ{a} នៅតែខៀវស្រងាត់។|{b} calmed down, and {a} stayed lush and green.
`,

  kaiju_city: `
@titan_clash!early|ជួយសង្គ្រោះ{a}ពី{b}|save {a} from {b}|godzilla|ហ្កតស៊ីឡា|Godzilla|m
T យក្សវាយលុក{a}|Titan Clash at {a}
T {h} និងរលកពន្លឺ{b}|{h} and the Beam of {b}
T យប់រញ្ជួយនៅ{a}|Shaking Night in {a}
A កោះពេជ្រ=Koh Pich,ទីក្រុងបាក់បែក=the Ruined City,ស្ពានទន្លេ=the River Bridge,ឆ្នេរសីហនុ=Sihanoukville Beach
B ហ្កតស៊ីឡា|Godzilla|បង្វែរពន្លឺសញ្ញាហៅគីងកុងមកជួយ|signal King Kong with bright lights
B រលកអាតូមិក|the Atomic Beam|នាំមនុស្សជម្លៀសទៅកំពង់ផែសុវត្ថិភាព|guide everyone safely toward the harbor
B កងទ័ពយក្ស|the Giant Beast|ប្រើសំឡេងរនាតបន្លឺឱ្យយក្សស្ងប់|calm the titan with gentle harmony
B គ្រោះរញ្ជួយក្រុង|the City Quake|រួមគ្នាពន្លត់ភ្លើង និងជួយកុមារ|team up to help every villager escape
# koh_pich@night|clear|tense|យក្សចេញពីទន្លេ|Titan from the River|lamp:.8
n|កង់វិលកោះពេជ្រភ្លឺចិញ្ចាច ស្រាប់តែទឹករញ្ជួយ! {b} លេចមុខឡើង!|Koh Pich sparkled, then the river shook as {b} rose!|x:angry h:shock f:scared
C កម្លាំងតូចក៏ជួយបានដែរ។ ត្រូវ{r}។|Even small heroes matter: {r}.
J រត់ទៅទីខ្ពស់ដើម្បីមើលផ្លូវសុវត្ថិភាពឱ្យគ្រប់គ្នា។|Reach high ground to spot a safe path for everyone.
K ពួកគេរកឃើញវិធីទាក់ទងជំនួយបានហើយ!|They found a way to call for help!
D អគារខ្ពស់ៗញ័ររញ្ជួយ ហើយផ្សែងហុយពេញផ្លូវ!|Towers trembled and smoke rolled down the streets!
# kaiju_city@night|wind|epic|ពន្លឺប្រយុទ្ធយក្ស|Beams Over the City|flag:.3
n|{b} បាញ់ពន្លឺពណ៌ខៀវកាត់អាកាសងងឹត!|{b} fired a glowing cyan beam into the dark sky!|x:angry h:run f:run
# koh_pich@dawn|clear|happy|ព្រឹកសុវត្ថិភាព|Safe Morning Light|flowers:.7
CHANGE
h|យើងធ្វើបានហើយ! យើង{r}!|We saved everyone! We {r}!|h:cheer f:clap x:idle
R យក្សត្រឡប់ចូលសមុទ្រវិញ។ {a} ត្រឡប់មកភ្លឺស្អាតដូចដើម។|The titan returned to the sea, and {a} shone bright again.
`,

  hero_team: `
@assemble!early|សង្គ្រោះ{a}ពី{b}|rescue {a} from {b}|hero_iron|វីរបុរសដែក|Iron Tech|m
T ក្រុមវីរបុរសការពារ{a}|Hero Team Defends {a}
T {h} និងថាមពល{b}|{h} and the Power of {b}
T វីរបុរសសម័យថ្មីនៅ{a}|New Heroes at {a}
A ទីក្រុងបាក់បែក=the Ruined City,កោះពេជ្រ=Koh Pich,ពីរ៉ាមីតមាស=the Pyramids,ភ្នំភ្លើងនាគ=Dragon Volcano
B មនុស្សយន្តអាក្រក់|the Rogue Mech|រួមកម្លាំងបើកវិមាត្រវេទមន្តទប់ស្កាត់|open a mystic portal to stop the blast
B ព្យុះរន្ទះខ្មៅ|the Dark Storm|បាញ់ពន្លឺការពារដំបូលក្រុង|raise an energy shield over the city
B កងទ័ពភពផ្សេង|the Alien Squad|ហៅមិត្តវីរបុរសមកប្រយុទ្ធជាក្រុម|unite the heroes to fight as one team
B គ្រោះភ្នំភ្លើង|the Magma Surge|ប្រើថាមពលខៀវទាញកម្អែលចេញ|redirect the energy surge skyward
# kaiju_city@dusk|wind|epic|ប្រកាសអាសន្នក្រុង|City Alert|flag:.2
n|សំឡេងរោទិ៍បន្លឺឡើង! {b} កំពុងវាយលុក{a}!|Sirens wailed as {b} threatened {a}!|h:point f:cheer x:angry
C វីរបុរសពិតមិនឈ្នះតែម្នាក់ឯងទេ។ ត្រូវ{r}។|Real heroes never fight alone: {r}.
J ស្វែងរកសញ្ញារបស់មិត្តវីរបុរសនៅកណ្តាលទីក្រុង។|Locate the hero beacon in the heart of the city.
K ក្រុមវីរបុរសប្រមូលផ្តុំគ្នាពេញកម្លាំងហើយ!|The hero team stood united at full power!
D ថាមពលរបស់{b}ខ្លាំងឡើងទ្វេដង!|{b}'s power doubled across the skyline!
# koh_pich@night|clear|epic|ពន្លឺក្រុមវីរបុរស|Hero Lights Unite|gem:.5
n|ពន្លឺមាស និងរន្ទះផ្ទុះឡើងលើមេឃ{a}!|Golden beams and lightning flashed over {a}!|h:cheer f:point x:point
# koh_pich@dawn|clear|happy|ក្រុងសុខសាន្ត|City Restored|trophy:.6
CHANGE
h|ក្រុមយើងរួមគ្នា! យើង{r}!|Together as one! We {r}!|h:cheer f:laugh x:nod
R គ្រប់គ្នាអបអរក្រុមវីរបុរសដែលការពារ{a}!|Everyone cheered the heroes who saved {a}!
`,
};
