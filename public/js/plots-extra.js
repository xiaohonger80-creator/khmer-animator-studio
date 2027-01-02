// Multi-plot pools for the 12 previously 3-scene Khmer & TikTok genres.
// Plugs into newstory.js using the exact same format as plots.js (opening, problem, attempts, crisis, resolution).
// Batch 1 (for Khmer text review): pchum_ben, water_festival, khmer_new_year.
export const EXTRA_PLOTS = {
  pchum_ben: `
@ansom_dawn!early|ធ្វើ{a}ឱ្យទាន់ទៅវត្ត|prepare {a} for the pagoda
T ភ្ជុំបិណ្ឌ និង{a}នៅភូមិ{v}|Pchum Ben and the {a} of {v}
T {h} {t} និង{a}ទៀបភ្លឺ|{h} {t} and the Dawn {a}
T {a}កតញ្ញូនៅវត្ត{v}|{a} of Gratitude in {v}
A នំអន្សម=Ansom Cakes,បាយបិណ្ឌ=Bay Ben Rice Balls,ចង្ហាន់ព្រឹក=Morning Offering,ទានធូបផ្កា=Candles and Flowers,នំគម=Kom Cakes,បបរស្លឹកត្នោត=Palm-Leaf Porridge
B អុសសើមភ្លៀង|rain-soaked firewood|ប្រើអង្កាមស្ងួត និងខ្យល់បក់ថ្នមៗឱ្យឆេះស្មើ|use dry rice husks and fan the flame gently
B ស្លឹកចេកដាច់|torn banana leaves|សុំខ្ចីស្លឹកចេកស្រស់ពីអ្នកជិតខាងមកត្បាញជួស|borrow fresh leaves from neighbours and patch them
B ភ្លេងជួងជិតរោទ៍|the bell nearly ringing|ចែកការងារគ្នាធ្វើម្តងម្នាក់កុំឱ្យរញ៉េរញ៉ៃ|divide every task calmly between each pair of hands
B ឆ្នាំងចំហុយប្រេះ|a cracked steamer pot|យកដីឥដ្ឋប៉ះមាត់ឆ្នាំង ហើយដាំទឹកភ្លើងតូច|seal the rim with clay and steam over a gentle fire
B ផ្លូវភូមិរអិលភក់|a muddy village path|ដើរយឺតៗកាន់ចង្កៀង និងជួយទ្រ{e}ជាមួយគ្នា|walk slowly with a lantern and steady {e} together
# kitchen@dawn|clear|calm|រៀបចំ{a}មុនមាន់រងាវ|Preparing {a} Before Dawn|pot:.85
n|ថ្ងៃភ្ជុំបិណ្ឌមកដល់ មេឃនៅទៀបភ្លឺត្រជាក់ស្រួល។|Pchum Ben arrived under a cool pre-dawn sky.|h:cook
n|{h} ភ្ញាក់ឡើងចំហុយ{a} តែស្រាប់តែជួប{b}។|{h} woke to prepare {a}, but ran into {b}.|h:shock!scared
h|អុញ! ជួងវត្តជិតរោទ៍ហើយ បើយឺត{e}នឹងខកខានកុសល!|Oh no! The bell rings soon and {e} may miss the offering!|h:think!scared
C កុំភ័យចៅ! បុណ្យកុសលចេញពីចិត្តស្ងប់៖ {r}។|Do not panic, child. Merit begins calmly: {r}.
J តែនៅផ្ទះខ្វះរបស់សំខាន់ ត្រូវដើរសួរអ្នកភូមិនៅចុងព្រែក។|We still lack key items, so ask the families by the creek.|
K អ្នកជិតខាងចិត្តល្អជួយផ្តល់របស់បន្ថែមទាំងស្នាមញញឹម។|Kind neighbours shared extra supplies with warm smiles.|
D ភ្លៀងរលឹមចុះមក ហើយផ្សែងចង្ក្រានហុយពេញផ្ទះបាយ។|Drizzle began falling and smoke filled the kitchen.|
# home@dusk|rain|funny|សាកធ្វើម្តងទៀត|Trying Again|basket:.8
n|{h} និង {f} ប្រញាប់ចង{a} តែខ្សែដាច់រមៀលពេញកន្ទេល។|{h} and {f} rushed to tie {a}, and the string snapped everywhere.|f:trip_fall!shy h:shock
f|ហាហា! នំខ្ញុំរូបរាងដូចបាល់ទាត់ទៅហើយ!|Haha! My cake looks more like a football now!|f:laugh!happy
h|មិនអីទេ! យើងចងយឺតៗ ធ្វើដោយចិត្តគោរពដូនតា។|That is fine! Let us tie slowly with respect for our elders.|h:nod
# ruins@dawn|clear|happy|ឧទ្ទិសកុសលនៅវត្ត|Offering at the Pagoda|flowers:.7 candle:-.2
n|សំឡេងជួងវត្តបន្លឺឡើង អ្នកភូមិជួបជុំគ្នាដោយក្តីកតញ្ញូ។|The pagoda bell rang as villagers gathered in gratitude.|h:sampeah f:sampeah
CHANGE
h|យើងធ្វើបានហើយ! យើង{r}!|We did it! Now we {r}!|h:give!happy
n|ក្លិនធូប និងសំឡេងធម៌ នាំសេចក្តីស្ងប់សុខមកពេញបរិវេណវត្ត។|Incense and soft chanting brought peace to the whole pagoda.|h:bow_respect!relieved f:clap!happy
R គ្រួសារ និងអ្នកភូមិចែក{a}គ្នាញ៉ាំ ដោយស្នាមញញឹម និងមេត្តា។|Family and neighbours shared the {a} with warm smiles.|

@temple_offering!late|ជូន{ep}ទៅបោះបាយបិណ្ឌ|take {ep} to offer rice at the pagoda
T ដំណើរទៅវត្តជាមួយ{e} និង{a}|To the Pagoda with {e} and {a}
T សំឡេងជួងភ្ជុំបិណ្ឌភូមិ{v}|The Pchum Ben Bell of {v}
T កតញ្ញូចៅ និង{a}|Filial Gratitude and {a}
A ថាសចង្ហាន់=Offering Tray,បាយបិណ្ឌផ្កាឈូក=Lotus Rice Balls,កញ្ជើនំអន្សម=Ansom Basket,ទៀនភ្លើងថ្លា=Clear Candles,ផ្កាម្លិះស=White Jasmine
B ភ្លៀងធ្លាក់ខ្លាំងមុនថ្ងៃរះ|heavy rain before sunrise|ជ្រកបន្តិចហើយចងឆ័ត្រជូន{e}ដើរដោយប្រយ័ត្ន|shelter briefly and share an umbrella with {e} safely
B ជើង{e}ឈឺដើរមិនរួច|Grandparent's aching knee|ប្តូរវេនគ្នាគ្រាហ៍ និងកាន់{a}ជូន{e}|take turns supporting {e} and carrying the {a}
B ផ្លូវកាត់ងងឹតគ្មានភ្លើង|a dark shortcut path|បំភ្លឺផ្លូវដោយចង្កៀងប្រេងកាតម្តងមួយជំហាន|light the way step by step with a steady lantern
B ចង្ហាន់ស្ទើរក្រឡាប់|a nearly spilled tray|ជួយទ្រថាសពីរនាក់ ហើយដើរឱ្យស្មើជំហាន|steady the tray with two hands and walk in rhythm
B ភ្លេចកញ្ជើផ្កាម្លិះ|forgotten jasmine flowers|រត់ត្រឡប់ទៅយកផ្កា ហើយជួបអ្នកភូមិជួយឌុប|run back for the flowers and catch a kind lift
# village@dawn|fog|calm|ព្រឹកភ្ជុំបិណ្ឌដ៏ស្ងប់|A Quiet Pchum Ben Morning|lamp:.7
n|ព្រលឹមស្រាងៗ {h} រៀបចំ{a} ដើម្បីនាំ {e} ទៅវត្ត។|At first light {h} prepared {a} to bring {e} to the pagoda.|h:carry e:sit
e|ចៅអើយ ថ្ងៃនេះខ្ញុំចង់ទៅបោះបាយបិណ្ឌជូនដូនតាខ្លាំងណាស់។|Child, I truly want to offer rice for our ancestors today.|e:talk!sad
n|តែមិនទាន់ចេញផុតរបងផង ក៏កើតបញ្ហា៖ {b}។|Yet before they left the gate, trouble struck: {b}.|h:shock!scared
C ក្តីកតញ្ញូមិនវាស់នឹងល្បឿនទេ ចៅត្រូវ{r}។|Gratitude is not measured by speed. Simply {r}.
J ជួបអ្នកភូមិនៅមុខវត្ត គេអាចជួយចែកកម្លាំងបាន។|Meet neighbours near the pagoda gate who can lend a hand.|
K អ្នកភូមិស្ម័គ្រចិត្តជួយទ្រថាស និងជួយបំភ្លឺផ្លូវជូន{e}។|Kind villagers helped steady the tray and light the road.|
D អ័ព្ទកាន់តែក្រាស់ ហើយពេលវត្តជិតចាប់ផ្តើមសូត្រធម៌។|The fog thickened as the chanting hour drew near.|
# road@dawn|rain|tense|ឧបសគ្គតាមផ្លូវទៅវត្ត|Trouble on the Pagoda Road|umbrella:.8
n|ទោះផ្លូវលំបាកយ៉ាងណា {h} និង {f} មិនព្រមបោះបង់ {e} ឡើយ។|No matter how tough the road, {h} and {f} stood by {e}.|h:comfort_pat f:carry
f|តោះយើងដើរយឺតៗ កាន់ដៃគ្នាទៅដល់វត្តឱ្យបាន។|Let us walk slowly, hand in hand, until we reach the pagoda.|f:nod!happy
# ruins@day|clear|happy|ក្តីកតញ្ញូដល់ដូនតា|Merit for the Ancestors|plate:.4 flowers:-.4
CHANGE
h|យើងធ្វើតាមបណ្តាំហើយ! យើង{r}!|We followed the wisdom! We {r}!|h:bow_respect!happy
n|សំឡេងសាធុលាន់ពេញវត្ត ទឹកភ្នែក {e} ស្រក់ដោយសប្បាយចិត្ត។|Chants of joy filled the pagoda as {e} smiled in tears.|e:hug!relieved h:sampeah!happy
R ពិធីភ្ជុំបិណ្ឌចប់ដោយសុខសាន្ត ចៅៗយល់ពីតម្លៃគ្រួសារ។|Pchum Ben ended in peace, teaching the value of family.|
`,

  water_festival: `
@dragon_boat!early|ដឹកនាំ{a}ឱ្យឈ្នះ|lead {a} to victory
T ទូកង{a}នៅភូមិ{v}|The {a} Boat of {v}
T {h} {t} និងការប្រណាំងទូកង|{h} {t} and the Dragon Boat Race
T ចង្វាក់ចែវ{a}លើទន្លេ|Paddle Rhythm of {a}
A ទូកងនាគមាស=Golden Naga Boat,ទូកងចក្រពត្តិ=Royal Racing Boat,ទូកងយុវជន=Youth Racing Boat,ទូកងផ្កាឈូក=Lotus Racing Boat,ទូកងភូមិយើង=Village Dragon Boat
B ច្រវាប្រេះកណ្តាលទន្លេ|a cracked paddle mid-river|ប្តូរច្រវាបម្រុង ហើយចែវឱ្យត្រូវស្គរ|swap in the spare paddle and stay with the drum
B ចង្វាក់អុំមិនត្រូវគ្នា|an out-of-sync crew|ស្តាប់ស្គរ {e} ហើយស្រែករាប់មួយពីរព្រមគ្នា|listen to {e}'s drum and count one-two together
B ទឹកហូរបុកខ្លាំងខុសធម្មតា|a strong rushing current|បង្វែរក្បាលទូកឱ្យចំខ្សែទឹកហើយទាញស្មើៗ|steer straight along the current and pull evenly
B អ្នកចែវជួរមុខអស់កម្លាំង|an exhausted front rower|ឱ្យក្រុមផ្លាស់ប្តូរកម្លាំង និងលើកទឹកចិត្តគ្នា|shift the pace smoothly and cheer one another on
B ខ្សែរណារចំណងទូកធូរ|loose bamboo bow ties|ចងខ្សែថ្មីឱ្យណែន មុនពេលចុះប្រកួត|retie the rattan bindings tightly before launch
# river@dawn|clear|epic|ហាត់អុំ{a}ព្រលឹម|Training {a} at Dawn|boat:0
n|មុនបុណ្យអុំទូក អ្នកភូមិប្រមូលផ្តុំហាត់{a}តាំងពីព្រលឹម។|Before the Water Festival, villagers trained {a} at dawn.|h:row f:cheer
n|តែពេលអុំកាត់ទឹក ស្រាប់តែជួបឧបសគ្គ៖ {b}។|Midway across the river, trouble hit: {b}.|h:shock!scared
h|អើយ! បើដោះស្រាយមិនទាន់ យើងច្បាស់ជាចាញ់!|Oh no! If we do not fix this soon, we will lose!|h:think!scared
C ឈ្នះទូកងមិនមែនដោយម្នាក់ខ្លាំងទេ គឺ{r}។|A dragon boat wins not by one star, so {r}.
J ទៅសុំដំបូន្មានចង្វាក់ចែវពីតាចាស់អ្នកកាន់កន្សៃ។|Ask the veteran steersman for his rhythm secrets.|
K ក្រុមរៀនស្តាប់ស្គរ និងចែវស្មើដៃជាងមុនទ្វេដង។|The crew learned to lock their strokes to the drum.|
D គូប្រកួតជិតដល់បន្ទាត់បញ្ចប់ ហើយទូកយើងនៅពីក្រោយ។|The rival boat neared the finish while ours trailed behind.|
# river@day|wind|tense|សាកល្បងល្បឿនលើទឹករលក|Testing Speed in Rough Water|drum:.6
n|{h} និង {f} ប្រឹងអុំញាប់ដៃ តែទូកនៅតែរេឆ្វេងស្តាំ។|{h} and {f} pulled fast, yet the boat kept swaying sideways.|h:row f:row
f|ហត់ណាស់ {h}! ដៃខ្ញុំដូចចង់ដាច់ទៅហើយ!|So tired, {h}! My arms feel ready to drop!|f:cry!sad
h|ដកដង្ហើមវែងៗ! ចង្វាក់សំខាន់ជាងល្បឿនឆ្កួតៗ!|Breathe deeply! Rhythm beats frantic speed every time!|h:nod
# festival@night|clear|happy|ឆ្លងខ្សែបញ្ចប់ក្រោមពន្លឺភ្លើង|Crossing the Finish Under Lights|trophy:.4 lamp:.8
CHANGE
h|មួយ ពីរ បី ហេ! យើង{r}!|One, two, three, pull! We {r}!|h:cheer!proud f:cheer!happy
n|កាំជ្រួចភ្លឺពេញមេឃ អ្នកភូមិហ៊ោអបអរទូកង{a}!|Fireworks lit the sky as villagers cheered the {a}!|h:hug!happy f:clap!happy
R សាមគ្គីភាពបាននាំជ័យជម្នះ និងមោទកភាពមកភូមិយើង។|Teamwork carried home victory and pride for the village.|

@lantern_night!late|រៀបចំ{a}លើទន្លេ|prepare {a} on the river
T រាត្រីបណ្តែតប្រទីប និង{a}|Lantern Night and the {a}
T {h} {t} ក្រោមព្រះចន្ទពេញបូណ៌មី|{h} {t} Under the Full Moon
T {a}ភ្លឺចែងចាំងលើទន្លេ|{a} Shining on the River
A ប្រទីបផ្កាឈូក=Lotus Lantern Boat,អំបុកដូងខ្ចី=Flat Rice with Coconut,ទៀនក្រមួនឃ្មុំ=Beeswax Candles,ក្បូនប្រទីបភូមិ=Village Lantern Raft,កែវចេកអំបុក=Banana-Leaf Ambok
B ខ្យល់ទន្លេបក់រលត់ទៀន|gusty river wind blowing candles out|ធ្វើរនាំងក្រដាសស្តើងបាំងខ្យល់ជុំវិញភ្លើង|shield each candle with a neat paper windguard
B ស៊ុមឫស្សីក្បូនបាក់|a snapped bamboo float frame|ចងឫស្សីខ្វែងគ្នាពីរជាន់ឱ្យអណ្តែតនឹង|cross-tie double bamboo poles so the raft stays level
B អង្ករអំបុកសើមភ្លៀង|damp flat rice grains|លីងលើខ្ទះក្តៅថ្នមៗឱ្យឈ្ងុយឡើងវិញ|toast the grains gently in a warm wok till fragrant
B ទឹកឡើងហូររំកិលក្បូន|rising tide drifting the raft|ប្រើខ្សែវែងចងទប់នឹងបង្គោលឈើក្បែរច្រាំង|tether the raft with a long line to the pier post
B ខ្វះអ្នកជួយតុបតែង|too few hands to decorate|បបួលក្មេងៗភូមិមកបត់ផ្កាឈូកជុំគ្នា|invite village children to fold lotus petals together
# village@dusk|clear|calm|រៀបចំ{a}ក្បែរច្រាំង|Crafting {a} by the Bank|lamp:.7
n|ថ្ងៃបុណ្យអុំទូកឈានមកដល់ ភូមិកំពុងរៀបចំ{a}។|The Water Festival neared as villagers prepared {a}.|h:hammer f:carry
n|ប៉ុន្តែពេលយប់ជិតមកដល់ ស្រាប់តែមានបញ្ហា៖ {b}។|Just as evening fell, trouble struck: {b}.|f:shock!scared
f|{h}! បើប្រទីបរលត់ អ្នកភូមិច្បាស់ជាខកចិត្តមិនខាន!|{h}! If the lights go out, everyone will be so sad!|f:cry!sad
C កុំបោះបង់ចៅ! ភ្លើងតូចរួមគ្នាភ្លឺដូចព្រះចន្ទ៖ {r}។|Do not quit! Small lights shine together, so {r}.
J ជួបតាជាងចម្លាក់នៅចុងភូមិ គាត់ចេះធ្វើប្រទីបជាប់ធន់។|Visit the old craftsman down the lane for sturdy tricks.|
K ពួកគេរៀនវិធីបាំងខ្យល់ និងតុបតែង{a}បានស្អាតអស្ចារ្យ។|They mastered windguards and shaped a stunning {a}.|
D ខ្យល់ទន្លេបក់មកមួយឈុត ធ្វើឱ្យក្រដាសប្រទីបញ័រទទ្រើត។|A sudden river gust shook the delicate lantern frame.|
# bridge@dusk|wind|tense|ការពារប្រទីបពីខ្យល់|Guarding the Lanterns from Wind|lamp:.4
n|{h} និង {f} ប្រញាប់បាំងដៃការពារភ្លើងទៀនលើក្បូន។|{h} and {f} rushed to shield the candle flames on the raft.|h:pour_water f:hide_behind
h|កាន់ឱ្យជាប់ណា {f}! កុំឱ្យខ្យល់បោកដល់ទៀន!|Hold steady, {f}! Keep the wind away from the flames!|h:point!scared
# river@night|clear|happy|សំពះព្រះខែ និងបណ្តែតប្រទីប|Saluting the Moon and Lights|boat:0 lamp:.9
CHANGE
h|ដាក់បណ្តែតចុះ! យើង{r}!|Float it gently! We {r}!|h:cheer!happy f:sampeah!happy
n|ប្រទីបរាប់រយភ្លឺចិញ្ចាចលើផ្ទៃទឹក ដូចផ្កាយធ្លាក់ពីមេឃ។|Hundreds of glowing lanterns drifted like fallen stars.|h:handshake!happy e:clap!happy
R អ្នកភូមិជុំគ្នាអកអំបុកសំពះព្រះខែដោយសុភមង្គល។|Villagers gathered for ambok and moon prayers in pure joy.|
`,

  khmer_new_year: `
@chhaiyam_drum!early|រៀបចំ{a}ភូមិ{v}|stage the {a} of {v}
T ឆៃយ៉ាំ{a}ភូមិ{v}|The {a} of {v}
T {h} {t} និងសំឡេងស្គរចូលឆ្នាំ|{h} {t} and the New Year Drums
T ក្បួន{a}ដ៏សប្បាយ|{a} Parade of Laughter
A ក្បួនឆៃយ៉ាំ=Chhaiyam Parade,របាំត្រុដិ=Trot Dance,ក្រុមភ្លេងចូលឆ្នាំ=New Year Band,វេទិការាំវង់=Romvong Stage,ក្បួនទេវតាសង្ក្រាន្ត=New Year Procession
B ស្បែកស្គរដាច់មុនថ្ងៃបុណ្យ|a torn drumhead before New Year|យកស្បែកស្គរបម្រុងមករឹតខ្សែថ្មីឱ្យតឹង|stretch the spare drumhead tightly with fresh rope
B អ្នករាំអៀនមិនហ៊ានឡើងឆាក|a shy dancer afraid of the stage|ហាត់រាំជាមួយគ្នាក្នុងក្រុមតូច ឱ្យស៊ាំចង្វាក់|practice warmly in a small circle to build courage
B ភ្លៀងល្បះលិចទីធ្លា|a sudden shower soaking the yard|រំកិលវេទិកាចូលក្រោមដំបូលសាលាឆទាន|shift the dance ring beneath the pagoda pavilion
B ចង្វាក់ស្គរមិនស្មើអ្នករាំ|a drumbeat out of step|វាយយឺតៗតាមជំហានរាំរបស់ {e}|slow the tempo to match {e}'s graceful footsteps
B ឈុតសំលៀកបំពាក់ខ្វះកន្សែង|missing traditional scarves|ខ្ចីក្រមាស្អាតៗពីម្តាយមីងក្នុងភូមិ|borrow woven krama scarves from village aunties
# village@dawn|clear|happy|ហាត់សម{a}|Rehearsing the {a}|drum:.2
n|ឆ្នាំថ្មីជិតចូលមកដល់ ភូមិ{v}រៀបចំ{a}យ៉ាងអ៊ូអរ។|New Year approached and {v} buzzed for the {a}.|h:drum f:dance
n|តែហាត់មិនទាន់បានមួយជុំផង ក៏កើតរឿង៖ {b}។|Before the first rehearsal finished, trouble hit: {b}.|h:shock!confused
h|យ៉ាប់ហើយ! គ្មាន{a} តើបុណ្យចូលឆ្នាំសប្បាយម៉េចកើត?|Oh dear! How can New Year shine without the {a}?|h:think!sad
C ស្គរខ្មែរមានព្រលឹងពេលចិត្តយើងរួមគ្នា៖ {r}។|Khmer drums sing when hearts unite: {r}.
J ទៅរកតាចាស់នៅរោងភ្លេង គាត់ដឹងវិធីកែស្គរ និងក្បាច់។|Visit the village elder who knows old drums and dances.|
K ក្រុមចូលឆ្នាំបានដឹងគន្លឹះចង្វាក់ស្គរ និងក្បាច់រាំថ្មី។|The troupe learned crisp drum timing and lively steps.|
D មេឃល្ងាចងងឹតបន្តិច ហើយភ្ញៀវភូមិជិតខាងមកដល់ហើយ។|Evening clouds gathered just as neighbouring guests arrived.|
# garden@day|wind|funny|ហាត់ខុសចង្វាក់ដួលសើច|Funny Rehearsal Tumble|flowers:.4
n|{h} វាយស្គរញាប់ពេក ធ្វើឱ្យ {f} រាំរអិលដួលផ្ងារ!|{h} drummed so fast that {f} slipped and tumbled laughing!|f:trip_fall!shy h:drum
f|ហាហា! ឯងវាយស្គរឱ្យខ្ញុំរាំ ឬឱ្យខ្ញុំរត់គេចភ្លៀង?|Haha! Are you playing a dance beat or a storm alarm?|f:laugh!happy
h|សុំទោសៗ! លើកនេះខ្ញុំវាយស្គរស្មើៗណា!|Sorry, sorry! This time I will keep a steady beat!|h:laugh!happy
# festival@dusk|clear|happy|រាំវង់ក្រោមពន្លឺល្ងាច|Sunset Romvong Dance|lamp:.7 drum:-.2
CHANGE
h|សួស្តីឆ្នាំថ្មី! យើង{r}!|Happy New Year! Let us {r}!|h:cheer!happy f:dance!love
n|សំឡេងស្គរឆៃយ៉ាំ និងសំណើចលាន់ខ្ទរពេញភូមិរហូតយប់ជ្រៅ។|Chhaiyam drums and laughter echoed deep into the evening.|h:dance!happy e:clap!happy
R ក្បួន{a}ក្លាយជាអនុស្សាវរីយ៍ចូលឆ្នាំដ៏ផ្អែមល្ហែម។|The {a} became a New Year memory nobody would forget.|

@angkunh_game!late|រៀបចំល្បែង{a}|host the {a}
T ល្បែងប្រជាប្រិយ{a}ភូមិ{v}|Traditional {a} of {v}
T {h} {t} និងល្បែង{a}|{h} {t} and the {a}
T សំណើចចូលឆ្នាំ៖ {a}|New Year Laughter: {a}
A បោះអង្គញ់=Angkunh Game,ចោលឈូង=Chol Chhoung,ទាញព្រ័ត្រ=Tug of War,លាក់កន្សែង=Leak Kanseng,ដណ្តើមស្លឹកឈើ=Leaf Grab
B ក្រុមទាំងពីរឈ្លោះប្រកែករឿងពិន្ទុ|both teams arguing over the score|ឱ្យ {e} ធ្វើអាជ្ញាកណ្តាល ហើយផ្តោតលើសំណើច|ask {e} to referee and keep the match joyful
B ខ្សែព្រ័ត្រប្រេះកណ្តាលទីធ្លា|a fraying tug-of-war rope|យកខ្សែធំថ្មីមកចងមាំ ហើយឈប់លេងសិន|swap in a sturdy new rope before pulling again
B ធូលីហុយពេញវាលលេង|dust swirling across the yard|ជួយគ្នាស្រោចទឹកស្រាលៗឱ្យដីត្រជាក់|sprinkle light water to settle the dusty ground
B មិត្តថ្មីគ្មានអ្នកហៅលេង|a shy newcomer left out|ហៅគេមកចូលក្រុម និងបង្ហាត់ក្បាច់ថ្នមៗ|welcome them into the team and teach them gently
B ដៃរអិលបោះខុសគោលដៅ|slippery hands missing the target|ដាក់ម្សៅដីស្ងួត និងហាត់តម្រង់ស្មើៗ|dust off hands and aim calmly together
# festival@day|clear|happy|បើកវេទិកា{a}|Opening the {a}|flowers:.5
n|ថ្ងៃចូលឆ្នាំខ្មែរ កំលោះក្រមុំជួបជុំលេង{a}យ៉ាងរីករាយ។|On Khmer New Year, youths gathered happily for {a}.|h:wave f:laugh
n|តែលេងបានមួយជុំ ស្រាប់តែមានបញ្ហា៖ {b}។|After one round, an unexpected snag struck: {b}.|h:shock!confused
f|អើយ! កុំឱ្យថ្ងៃសប្បាយប្រែជាថ្ងៃខឹងគ្នាឱ្យសោះ!|Oh! Do not let our joyful festival turn into anger!|f:angry!angry
C ល្បែងប្រជាប្រិយខ្មែរកើតមកដើម្បីមិត្តភាព៖ {r}។|Traditional games were made for friendship: {r}.
J និយាយសុំទោសគ្នាដោយស្មោះ នៅមុខមិត្តភក្តិទាំងអស់។|Offer honest apologies together in front of both teams.|
K គ្រប់គ្នាញញឹមឡើងវិញ ហើយយល់ពីអត្ថន័យបុណ្យចូលឆ្នាំ។|Everyone smiled again and remembered the spirit of New Year.|
D កម្លាំងទាំងពីរក្រុមស្មើគ្នា គ្មានអ្នកណាព្រមដកថយ។|Both teams pulled evenly, with neither willing to yield.|
# village@golden_hour|clear|funny|ប្រកួតឡើងវិញដោយស្នាមញញឹម|Rematch with Smiles|drum:.6
n|ក្រុមទាំងពីរចាប់ផ្តើម{a}ឡើងវិញ លើកនេះពេញដោយសំណើច។|Both sides restarted {a}, this time bursting with laughter.|h:handshake f:clap
e|ហាហា! ឈ្នះក៏សប្បាយ ចាញ់ក៏សប្បាយ សំខាន់បានជួបគ្នា!|Hahaha! Win or lose, being together is the real prize!|e:laugh!happy
# festival@dusk|clear|happy|សាមគ្គីភាពចូលឆ្នាំខ្មែរ|New Year Togetherness|lamp:.8
CHANGE
h|លើកនេះពិតជាសប្បាយ! យើង{r}!|This time is pure joy! We {r}!|h:cheer!happy f:hug!love
n|មនុស្សចាស់ក្មេងចាប់ដៃរាំវង់ជុំវិញទីធ្លាវត្ត។|Young and old joined hands to dance Romvong together.|h:dance!happy f:dance!happy
R ល្បែង{a}ចងភ្ជាប់មិត្តភាពភូមិ{v}ឱ្យកាន់តែជិតស្និទ្ធ។|The {a} tied the friendship of {v} even tighter.|
`,

  school_drama: `
@missing_notebook!early|រក{a}ឱ្យឃើញមុនប្រឡង|find the {a} before the exam
T {a}ដែលបាត់នៅសាលា{v}|The Missing {a} at {v} School
T {h} {t} និងអាថ៌កំបាំង{a}|{h} {t} and the Secret of {a}
T សាមគ្គីថ្នាក់រៀន និង{a}|Class Teamwork and the {a}
A សៀវភៅកត់ត្រា=Study Notebook,កិច្ចការក្រុម=Group Project,សោបន្ទប់រៀន=Classroom Key,ផែនទីមេរៀន=Study Chart,សៀវភៅបណ្ណាល័យ=Library Book
B ទ្វារបណ្ណាល័យជិតបិទ|the library nearly closing|បែងចែកគ្នារកតាមធ្នើមួយម្តងៗដោយស្ងាត់ស្ងៀម|search every shelf row calmly together
B ភ្លៀងធ្លាក់លិចទីធ្លាសាលា|rain flooding the courtyard|ជ្រកតាមរបៀងហើយពិនិត្យតុគ្រូម្តងមួយៗ|check each desk along the sheltered hallway
B មិត្តភក្តិច្រឡំសង្ស័យគ្នា|friends doubting one another|ផ្ទៀងការពិតឱ្យច្បាស់មុននិយាយចោទអ្នកណា|verify every fact before blaming anyone
B ទឹកថ្នាំប្រឡាក់ទំព័រដំបូង|ink spilled on page one|សហការសរសេរច្បាប់ចម្លងថ្មីឱ្យស្អាតឡើងវិញ|rewrite a neat shared copy together
B កាបូបច្រឡំជាមួយសិស្សផ្សេង|a swapped school bag|សួរថ្នាក់ផ្សេងដោយគួរសម ហើយប្តូរយកវិញ|politely ask the next class and swap back
# classroom@day|clear|tense|បាត់{a}មុនម៉ោងប្រឡង|Missing {a} Before the Exam|books:.2
n|មុនថ្ងៃប្រឡងធំ ថ្នាក់រៀនភូមិ{v}ពោរពេញដោយការភ្ញាក់ផ្អើល។|Before the big exam, {v} school buzzed with sudden worry.|h:think f:cry
f|{h}! {a}បាត់ទៅណាហើយ? ស្អែកប្រឡងធំហើយ!|{h}! Where did the {a} go? The exam is tomorrow!|f:scared!scared
n|ស្រាប់តែកើតបញ្ហាបន្ថែម៖ {b}។|Then another problem struck: {b}.|h:shock!confused
C កុំប្រញាប់បន្ទោសអ្នកណា ចៅត្រូវ{r}។|Never rush to blame anyone. First {r}.
J ទៅសួរគ្រូនៅបណ្ណាល័យ គាត់ប្រហែលឃើញវានៅទីនោះ។|Ask the teacher at the library who may have seen it.|
K ពួកគេរកឃើញតម្រុយសំខាន់នៅក្រោមតុអានសៀវភៅ។|They spotted an important clue under the reading desk.|
D សំឡេងជួងជិតរោទ៍ ហើយគ្មានអ្នកណារកឃើញនៅឡើយ។|The bell drew near and nothing had turned up yet.|
# library@golden_hour|clear|tense|លួចមើលរកតម្រុយ|Searching the Library|books:.6
n|{h} និង {f} រកតាមជួរសៀវភៅយ៉ាងស្ងៀមស្ងាត់។|{h} and {f} searched quietly down every shelf.|h:door_peek f:hide_behind
h|ឈប់សិន {f}! មានក្រដាសតូចមួយធ្លាក់នៅកន្លែងនេះ!|Wait, {f}! A tiny note slipped behind this desk!|h:point!happy
# school@day|clear|happy|រកឃើញ និងប្រឡងជាប់|Found and Passed|trophy:.4
CHANGE
h|យើងដោះស្រាយបានហើយ! យើង{r}!|We solved it together! We {r}!|h:handshake!relieved f:hug!happy
n|ស្នាមញញឹមត្រឡប់មកថ្នាក់រៀន គ្រប់គ្នាត្រៀមប្រឡងដោយទំនុកចិត្ត។|Smiles returned as the whole class studied with confidence.|h:cheer!happy e:clap!happy
R {a}ត្រឡប់មកវិញ ហើយមិត្តភាពថ្នាក់រៀនកាន់តែរឹងមាំ។|The {a} came back, and their friendship grew stronger.|

@exam_team!late|ដឹកនាំ{a}ក្នុងសាលា|lead the {a} at school
T {a}ដ៏អស្ចារ្យនៅសាលា{v}|The Great {a} at {v}
T {h} {t} និងក្តីស្រមៃ{a}|{h} {t} and the {a} Dream
T ជ័យជម្នះ{a}របស់ថ្នាក់យើង|Our Class {a} Victory
A ក្រុមសិក្សា=Study Group,កម្មវិធីអានសៀវភៅ=Reading Day,ពិព័រណ៍វិទ្យាសាស្ត្រ=Science Fair,ក្រុមវប្បធម៌=Culture Club,ការប្រឡងសាកល្បង=Mock Exam
B មិត្តម្នាក់អស់ទំនុកចិត្ត|a friend losing confidence|ហាត់បង្ហាត់គ្នាថ្នមៗ និងលើកទឹកចិត្តជារៀងរាល់ថ្ងៃ|coach one another gently every afternoon
B តុតាំងពិព័រណ៍ខូចជើង|a wobbly display table|ជួយគ្នាទ្របន្ទះឈើ និងដំដែកគោលឱ្យមាំ|brace the wooden legs tightly with careful nails
B គំនិតច្រើនមិនត្រូវគ្នា|too many clashing ideas|ស្តាប់គំនិតគ្រប់គ្នា រួចផ្សំយកចំណុចល្អបំផុត|listen to everyone and combine the strongest ideas
B សន្លឹកពន្យល់ជ្រុះហោះ|notes scattering in the wind|ប្រើថ្មតូចៗសង្កត់ក្រដាស ហើយរៀបជាលំដាប់|weigh down the charts and sort them neatly
B មេរៀនលំបាកគ្មានអ្នកយល់|a tough lesson nobody grasps|ពន្យល់ដោយគូររូបងាយៗលើក្តារខៀន|explain it with clear drawings on the board
# school@dawn|clear|happy|ចាប់ផ្តើម{a}|Starting the {a}|books:.4
n|សាលារៀនភូមិ{v}ប្រកាសរៀបចំ{a}ប្រចាំឆ្នាំ។|{v} school announced its annual {a}.|h:wave f:nod
h|យើងរៀបចំឱ្យល្អបំផុត ដើម្បីមោទកភាពសាលាយើង!|Let us give our best for the pride of our school!|h:cheer!proud
n|ប៉ុន្តែពេលចាប់ផ្តើមភ្លាម ក៏ជួបបញ្ហា៖ {b}។|Right as they started, trouble arose: {b}.|f:think!sad
C ជោគជ័យមិនកើតពីម្នាក់ពូកែទេ គឺត្រូវ{r}។|Success grows from teamwork, so {r}.
J សុំជួបគ្រូចាស់នៅបណ្ណាល័យ ដើម្បីស្តាប់វិធីបែងចែកការងារ។|Ask the teacher how to divide every role fairly.|
K ក្រុមយល់ពីតួនាទីរៀងៗខ្លួន និងជួយគ្នាកាន់តែរលូន។|Every classmate found a role and worked smoothly.|
D ម៉ោងដាក់បង្ហាញជិតមកដល់ តែផ្ទាំងពន្យល់មិនទាន់ស្ងួត។|Showcase hour neared before the poster dried.|
# classroom@golden_hour|wind|funny|ក្រដាសហោះពេញថ្នាក់|Flying Papers in Class|books:.5
n|ខ្យល់បក់ចូលបង្អួច ធ្វើឱ្យក្រដាសហោះវិលជុំវិញតុ!|Wind swept through the window, swirling papers everywhere!|h:run f:trip_fall!shy
f|អុញ! ក្រដាសមេរៀនធ្លាក់លើក្បាលខ្ញុំដូចមួកហើយ!|Oops! A lesson sheet landed right on my head like a hat!|f:laugh!happy
# park@day|clear|happy|មោទកភាពថ្ងៃបង្ហាញស្នាដៃ|Showcase Pride|trophy:.5 flowers:-.4
CHANGE
h|ដល់វេនយើងហើយ! យើង{r}!|It is our turn! We {r}!|h:point!proud f:cheer!happy
n|ស្នូរទះដៃលាន់ពេញទីធ្លាសាលា មោទកភាពភូមិ{v}!|Applause filled the courtyard with pride for {v}!|e:clap!happy h:bow_respect!happy
R {a}ទទួលបានជ័យជម្នះ និងមិត្តភាពដែលមិនអាចបំភ្លេច។|The {a} brought both victory and lasting friendship.|
`,

  market_comedy: `
@bargain_chaos!early|ទិញ{a}ឱ្យបានថោកសមរម្យ|bargain fairly for {a}
T តថ្លៃ{a}ពេញផ្សារ{v}|Bargaining for {a} in {v}
T {h} {t} និងរឿងកំប្លែង{a}|{h} {t} and the {a} Chaos
T សំណើចផ្សារ៖ {a}|Market Laughs: {a}
A ត្រីទន្លេ=River Fish,ស្វាយទុំ=Ripe Mangoes,នំបញ្ចុក=Khmer Noodles,បន្លែស្រស់=Fresh Greens,មាន់ស្រែ=Farm Chickens
B តថ្លៃថោកពេកដល់អ្នកលក់ញ័រ|bargaining way too low|និយាយលេងសើច ហើយបង់តម្លៃសមរម្យទាំងស្នាមញញឹម|laugh it off and pay a fair price warmly
B កញ្ច្រែងបន្លែរអិលដួល|a slipping vegetable basket|ជួយរើសបន្លែដាក់កញ្ច្រែងវិញទាំងអស់គ្នា|help gather every single vegetable back up
B ភ្នាក់ងារលក់និយាយច្រឡំលេខ|a hilarious price mix-up|រាប់ប្រាក់យឺតៗម្តងទៀតឱ្យច្បាស់ទាំងពីរនាក់|count the riels slowly together with laughter
B ស្បែកជើងដាច់កណ្តាលផ្សារ|a snapped sandal mid-market|អង្គុយជួសជុលបន្តិចហើយដើរទិញបន្ត|patch the strap briefly before shopping on
B គូប្រជែងចង់ទិញកញ្ច្រែងចុងក្រោយ|a rival eyeing the last basket|ចែកគ្នាពាក់កណ្តាលម្នាក់ ដើម្បីសប្បាយទាំងពីរ|split the basket half and half cheerfully
# market@dawn|clear|funny|ចាប់ផ្តើមតថ្លៃ{a}|Starting the {a} Bargain|basket:.2
n|ព្រឹកឡើងផ្សារភូមិ{v}អ៊ូអរពេញដោយសម្លេងស្រែកលក់។|At dawn, {v} market buzzed with lively chatter.|h:walk f:wave
h|មីង! {a}នេះបើលក់ថោក ខ្ញុំទិញឱ្យអស់តូប!|Auntie! If these are cheap, I will buy the whole stall!|h:point!happy
n|តែមិនទាន់បានគិតលុយផង ក៏កើតរឿង៖ {b}។|Before paying a single riel, trouble struck: {b}.|f:shock!confused
C អ្នកទិញសប្បាយ អ្នកលក់រីករាយ ត្រូវ{r}។|Fair laughs make happy markets, so {r}.
J សួរយាយលក់ចំណាស់នៅជ្រុងផ្សារ គាត់ដឹងតម្លៃពិត។|Ask the wise elder vendor at the corner stall.|
K គ្រប់គ្នាយល់ថាតម្លៃល្អ គឺតម្លៃដែលញញឹមទាំងពីរ។|Everyone saw a fair price leaves both sides smiling.|
D មនុស្សជុំវិញឈរមើលហើយសើចគឹលពេញច្រកផ្សារ។|Crowd shoppers paused and laughed down the whole aisle.|
# village@day|wind|funny|ជំពប់ដួលកញ្ច្រែងកំប្លែង|Tumbling Basket Chaos|basket:.5
n|{h} រត់គេចពីការអៀន ជំពប់ជើងដួលកញ្ច្រែង{a}!|{h} tried to dodge in shyness and tripped on the {a}!|h:trip_fall!shy f:laugh!happy
f|ហាហា! ថ្ងៃនេះពូមិនទិញ{a}ទេ ពូមកដេកជាមួយ{a}!|Haha! Today you are not buying {a}, you are napping on them!|f:laugh!happy
# market@golden_hour|clear|happy|មិត្តភាពពេញផ្សារ|Friends Across the Market|sack:.4
CHANGE
h|សុំទោសមីង! លើកនេះខ្ញុំ{r}!|Sorry Auntie! Now I will {r}!|h:handshake!happy f:nod!happy
n|អ្នកលក់ និងអ្នកទិញសើចសប្បាយ ចងមិត្តភាពពេញផ្សារ។|Buyer and seller laughed warmly into new friends.|e:clap!happy h:bow_respect!happy
R តម្លៃពិតនៃ{a} មិនមែនលុយទេ គឺសំណើចអ្នកភូមិ។|The real value of {a} was village laughter.|

@lost_stall!late|ស្វែងរក{a}ដែលច្រឡំ|find the mixed-up {a}
T រឿងច្រឡំ{a}នៅផ្សារ{v}|The Mixed-Up {a} of {v}
T {h} {t} និងកំប្លែង{a}|{h} {t} and the Funny {a}
T ថ្ងៃវង្វេង{a}|The Day of the Lost {a}
A ជញ្ជីងមាស=Brass Scale,កាបូបលុយតូច=Small Money Pouch,កន្ត្រកបន្លែ=Vegetable Basket,កន្ទេលលក់=Market Mat,ខ្សែចងអន្សម=Cake String
B ថង់ដូចគ្នាច្រឡំជាមួយអ្នកជិតខាង|matching bags swapped by mistake|ផ្ទៀងសញ្ញាក្រមាជាប់ថង់ដោយសន្តិវិធី|check the knotted krama tag calmly together
B តុតូបមានគេខ្ចីខុសកន្លែង|a borrowed table moved away|ដើរសួរអ្នកលក់ម្តងមួយជួរដោយស្នាមញញឹម|ask row by row across the market warmly
B មេឃរលឹមធ្វើឱ្យអ្នកលក់ប្រមូលឥវ៉ាន់|drizzle rushing every vendor|ជួយគ្នារៀបតង់ដំបូលហើយរកជាមួយគ្នា|help pull the tarp tight and search together
B អ៊ំម្នាក់ស្មានថារបស់ខ្លួនឯង|an elder mistaking it for theirs|សើចសប្បាយ ហើយពិនិត្យស្លាកឈ្មោះជាមួយគ្នា|laugh warmly and compare the name tags
B កូនមាន់រត់កាត់តូបធ្វើឱ្យផ្អើល|a runaway hen startling stalls|ដើរយឺតៗចាប់មាន់សិន មុនរក{a}|calmly catch the hen before searching for {a}
# road@day|clear|funny|ព្រឹករៀបចំតូបយឺត|Late Morning Market Rush|cart:.3
n|ថ្ងៃមួយ {h} ប្រញាប់យក{a}ទៅផ្សារ តែជួបរឿងចម្លែក។|One morning {h} rushed {a} to market and hit a snag.|h:carry f:run
n|ពេលដល់កន្លែងលក់ ស្រាប់តែកើតបញ្ហា៖ {b}។|Right at the stall, a funny snag appeared: {b}.|h:shock!confused
h|អុញ! បើបាត់{a} តើខ្ញុំលក់អ្វីឱ្យគេ?|Oops! Without the {a}, how can I run my stall?|h:think!scared
C កុំស្លន់ស្លោ! អ្នកភូមិជិតគ្នាជួយគ្នា៖ {r}។|Stay calm! Neighbours help neighbours, so {r}.
J សួរតាមតូបបន្លែ និងតូបនំ ប្រាកដជាមានគេឃើញ។|Ask the noodle and greens stalls who surely spotted it.|
K អ្នកលក់ម្នាក់ប្រាប់ពីស្នាមចំណាំតូចមួយលើ{a}។|A vendor remembered a tiny ribbon mark on the {a}.|
D ពេលថ្ងៃត្រង់ មនុស្សកាន់តែច្រើន រកកាន់តែពិបាក។|Noon crowds thickened, making the search trickier.|
# market@dusk|rain|funny|ចាប់មាន់ និងរក{a}|Chasing Hens and Finding {a}|basket:.5
n|{h} និង {f} រត់ជុំវិញតូបបន្លែ ទាំងភ្លៀងរលឹម។|{h} and {f} zig-zagged past stalls in light rain.|h:run f:laugh!happy
f|ហាហា! នោះមើល! {a}នៅក្រោមក្រមារបស់ពូជុំទេតើ!|Haha! Look! The {a} was under the krama all along!|f:point!happy
# village@dawn|clear|happy|ផ្សារភូមិសប្បាយ|Morning Village Harmony|flowers:.5
CHANGE
h|រកឃើញហើយ! លើកនេះខ្ញុំ{r}!|Found it! Next time I will {r}!|h:cheer!happy f:clap!happy
n|សំណើចលាន់ខ្ទរពីមាត់ផ្សារដល់ចុងភូមិ។|Laughter echoed from the market to the village lane.|e:laugh!happy h:hug!happy
R ផ្សារភូមិ{v}មិនត្រឹមលក់ទំនិញទេ តែលក់ស្នាមញញឹមផង។|{v} market sold more than goods — it shared smiles.|
`,

  live_selling: `
@first_live!early|ឡាយលក់{a}ឱ្យដាច់|launch a successful live sale for {a}
T ឡាយលក់{a}នៅភូមិ{v}|Live Selling {a} in {v}
T {h} {t} និងឡាយ{a}|{h} {t} and the {a} Live Stream
T ក្តីស្រមៃអនឡាញ៖ {a}|Online Dream: {a}
A ក្រមាសូត្រ=Silk Krama,ស្ករត្នោតកំពត=Kampot Palm Sugar,កាបូបត្បាញដៃ=Handwoven Bags,នំអន្សមផ្ទះ=Home Ansom Cakes,ទឹកឃ្មុំព្រៃ=Wild Honey
B អ្នកមើលតិចគ្មានអ្នកកម្ម៉ង់|almost zero viewers at first|បង្ហាញគុណភាពពិតដោយស្នាមញញឹម និងចិត្តស្មោះ|show honest quality with a warm genuine smile
B ភ្លើងឡាយរលត់កណ្តាលអត្ថាធិប្បាយ|the light cutting out mid-stream|បើកបង្អួចទទួលពន្លឺថ្ងៃធម្មជាតិភ្លឺស្រទន់|open the window for warm natural daylight
B អ៊ីនធឺណិតយឺតរអាក់រអួល|spotty signal pausing the video|ចេញទៅមុខផ្ទះកន្លែងសេវាច្បាស់ រួចបន្តដោយស្ងប់|move out to the porch where signal stays crisp
B មេម៉ៃអៀននិយាយរដាក់រដុប|nervous tongue-twisters on camera|សើចទទួលកំហុស ហើយនិយាយបែបធម្មជាតិ|laugh at the slip and chat naturally like friends
B សួរតម្លៃដដែលៗច្រើនដង|dozens of repeated price questions|សរសេរផ្លាកតម្លៃធំច្បាស់ដាក់ក្បែរផលិតផល|hold up a clear neat price card beside each item
# home@day|clear|funny|ថ្ងៃឡាយដំបូង|First Day Going Live|books:.2
n|{h} រៀបចំតុតូចមួយ ដើម្បីឡាយលក់{a}លើកដំបូង។|{h} set up a small desk to live-sell {a} for the first time.|h:phone f:wave
f|អូយ! អ្នកមើលមានតែពីរនាក់ គឺខ្ញុំ និង {e}!|Whoa! There are only two viewers — me and {e}!|f:laugh!confused
n|មិនយូរប៉ុន្មាន ក៏ជួបបញ្ហា៖ {b}។|Soon a tricky bump appeared: {b}.|h:shock!shy
C កុំខ្វល់ពីចំនួនមើល! ភាពស្មោះត្រង់ឈ្នះអ្វីៗ៖ {r}។|Ignore view counts. Honest heart wins, so {r}.
J សាកទៅផ្សារសួរអ្នកលក់ចាស់ អំពីវិធីនិយាយឱ្យគេជឿ។|Ask veteran market sellers how to earn real trust.|
K ពួកគេរៀនថតបង្ហាញប្រភពខ្មែរពិត និងគុណភាពច្បាស់។|They learned to show real Khmer craft and clear detail.|
D ល្ងាចមកដល់ហើយ ការកម្ម៉ង់ដំបូងនៅតែមិនទាន់ចូល។|Evening neared, and the very first order stayed quiet.|
# market@dusk|clear|tense|បង្ហាញប្រភព{a}ពិត|Showing Real {a} Craft|basket:.4
n|{h} នាំកាមេរ៉ាមកបង្ហាញដល់កន្លែងផលិត{a}ពិតៗ។|{h} brought the phone right to where {a} was crafted.|h:phone f:point
h|បងប្អូនមើលចុះ! ផលិតផលខ្មែរយើងស្អាត និងស្អាតបរិសុទ្ធ!|Look everyone! Genuine Khmer craft made with care!|h:point!proud
# mall@day|clear|happy|ការកម្ម៉ង់ផ្ទុះឡើង|Orders Pouring In|trophy:.5
CHANGE
h|យើងលក់ដាច់ហើយ! យើង{r}!|We sold out! Now we {r}!|h:cheer!happy f:clap!happy
n|ស្នាមញញឹម និងការកម្ម៉ង់ហូរចូលឥតឈប់ ជួយអ្នកភូមិទាំងមូល។|Orders poured in, lifting the whole village craft.|e:hug!proud h:bow_respect!happy
R ការឡាយ{a}បង្ហាញថា ភាពស្មោះត្រង់ក្លាយជាម៉ាកល្បី។|Selling {a} proved honest work builds lasting trust.|

@big_order!late|វេចខ្ចប់{a}ឱ្យទាន់ភ្ញៀវ|pack the big {a} order on time
T កម្ម៉ង់ធំ{a}ភូមិ{v}|The Big {a} Order of {v}
T {h} {t} និងកញ្ចប់{a}|{h} {t} and the {a} Rush
T សន្យាអនឡាញ៖ {a}|Online Promise: {a}
A ប្រអប់កាដូខ្មែរ=Khmer Gift Boxes,កន្ត្រកស្ករត្នោត=Palm Sugar Baskets,ឈុតក្រមាសូត្រ=Silk Krama Sets,កញ្ចប់នំស្រុក=Village Snack Packs,កាបូបកំប្លោក=Hyacinth Bags
B ប្រអប់វេចខ្ចប់អស់កណ្តាលយប់|running out of boxes mid-packing|ខ្ចីកន្ត្រកត្បាញពីភូមិមកតុបតែងកាន់តែស្អាត|pack them gracefully in woven village baskets
B ស្លាកឈ្មោះភ្ញៀវច្រឡំគ្នា|mixed-up customer address labels|ផ្ទៀងលេខទូរស័ព្ទម្តងមួយកញ្ចប់ឱ្យត្រឹមត្រូវ|double-check every phone tag one by one
B ភ្លៀងធ្លាក់ខ្លាំងម៉ូតូដឹកមិនចេញ|heavy rain delaying delivery|រុំប្លាស្ទិកការពារទឹក ហើយផ្ញើសារប្រាប់ភ្ញៀវដោយស្មោះ|seal against rain and update buyers honestly
B កាដូមួយឈុតខូចគុណភាព|one flawed box caught in review|ប្តូរឈុតថ្មីភ្លាម មិនឱ្យភ្ញៀវខកចិត្ត|swap it for a fresh set right away
B ហត់នឿយជិតងងុយគេង|exhausted crew near bedtime|ផឹកទឹកក្តៅ សើចលេង និងចែកវេនគ្នាវេចខ្ចប់|share warm tea and pack in cheerful shifts
# home@dusk|clear|epic|ការកម្ម៉ង់ធំមកដល់|The Big Order Arrives|sack:.4
n|ទូរស័ព្ទលាន់ញ័រ! មានភ្ញៀវកម្ម៉ង់{a}មួយរយឈុត!|The phone buzzed nonstop: one hundred sets of {a}!|h:phone!happy f:jump!happy
h|ល្អណាស់! យើងត្រូវវេចខ្ចប់ឱ្យស្អាតទាន់ព្រឹកស្អែក!|Amazing! Let us pack every single set by morning!|h:nod!proud
n|ប៉ុន្តែពាក់កណ្តាលផ្លូវ ស្រាប់តែជួបបញ្ហា៖ {b}។|Halfway through, a snag hit: {b}.|f:shock!scared
C ម៉ាកល្បីរក្សាដោយពាក្យសន្យា៖ {r}។|Great brands protect their promise, so {r}.
J ទាក់ទងអ្នកដេរ និងអ្នកត្បាញភូមិមកជួយគ្នា។|Call local weavers and aunties to lend a hand.|
K អ្នកភូមិទាំងអស់សប្បាយចិត្តចូលរួមវេចខ្ចប់ជាមួយ។|Whole families happily pitched in to pack neatly.|
D មេឃយប់ជ្រៅ ភ្លៀងរលឹម ហើយនៅសល់ដប់ឈុតទៀត។|Late night rain fell with ten boxes still to finish.|
# office@day|rain|tense|ប្រណាំងនឹងម៉ោងផ្ញើឥវ៉ាន់|Racing the Delivery Clock|books:.4
n|{h} និង {f} ពិនិត្យស្លាក និងគុណភាព{a}យ៉ាងប្រុងប្រយ័ត្ន។|{h} and {f} checked every label on the {a} carefully.|h:write f:carry
f|ដប់ឈុតចុងក្រោយរួចហើយ! មិនខ្វះសូម្បីមួយទេ!|The final ten sets are ready! Not a single flaw!|f:cheer!relieved
# village@dawn|clear|happy|សារអរគុណពីភ្ញៀវ|Happy Buyer Reviews|flowers:.5
CHANGE
h|ភ្ញៀវសរសើរហើយ! យើង{r}!|Buyers loved it! We {r}!|h:cheer!happy f:handshake!happy
n|សារអរគុណលោតពេញអេក្រង់ នាំក្តីសង្ឃឹមដល់អ្នកភូមិ។|Glowing buyer messages filled the screen with hope.|e:clap!happy h:hug!happy
R ការបំពេញ{a}ជួយលើកស្ទួយផលិតផលខ្មែរឱ្យល្បីឆ្ងាយ។|Delivering {a} lifted local Khmer craft far and wide.|
`,

  detective: `
@missing_relic!early|រក{a}ដែលបាត់មកវិញ|recover the missing {a}
T អាថ៌កំបាំង{a}នៅភូមិ{v}|Mystery of the {a} in {v}
T {h} {t} និងករណី{a}|{h} {t} and the {a} Case
T ភស្តុតាងលាក់កំបាំង៖ {a}|Hidden Clue: {a}
A ខ្សែកមាសបុរាណ=Golden Necklace,កូនសោប្រាសាទ=Temple Key,ក្រវិលត្បូង=Jade Earring,សៀវភៅកំណត់ត្រា=Village Ledger,កែវត្បូងទឹក=Blue Gem
B ស្នាមជើងភក់បាត់នៅមាត់ទ្វារ|muddy prints fading at the gate|ផ្ទៀងស្នាមជើង និងទិសដៅខ្យល់ដោយស្ងប់ស្ងាត់|trace every footprint and clue calmly
B អ្នកភូមិសង្ស័យអ្នកជិតខាងខុស|villagers blaming the wrong neighbour|ស្តាប់សាក្សីទាំងអស់សិន មុនសម្រេចការពិត|listen to every witness before judging
B ចង្កៀងរលត់កណ្តាលការស៊ើប|the lantern fading mid-search|យកចង្កៀងបម្រុងមកបំភ្លឺកន្លែងលាក់តម្រុយ|bring a spare lantern to inspect the dark corner
B សំបុត្រតម្រុយរហែកជាបំណែក|a torn clue note in pieces|ផ្គុំក្រដាសម្តងមួយបំណែក រហូតអានដឹងការពិត|piece the torn note together carefully
B កូនស្វាព្រៃលួចលាក់វត្ថុ|a cheeky monkey hiding the relic|តាមសំឡេងរោទិ៍លើដើមឈើ ហើយលួងដោយផ្លែឈើ|follow the chatter up the tree with gentle fruit
# palace_hall@night|clear|tense|បាត់{a}កណ្តាលយប់|The {a} Vanished at Midnight|gem:.2 lamp:.7
n|យប់មួយ {a}បាត់ពីបន្ទប់រក្សាទុកក្នុងភូមិ{v}។|One night the {a} vanished from its safe room in {v}.|e:shock!panic h:think
e|{h}! អ្នកណាហ៊ានចូលមកយក{a}ទៅបាត់ហើយ!|{h}! Someone sneaked in and took the {a}!|e:angry!scared
n|ពេលចាប់ផ្តើមស៊ើប ស្រាប់តែជួបឧបសគ្គ៖ {b}។|As the search began, a puzzle appeared: {b}.|h:door_peek!confused
C កុំចោទអ្នកណាផ្តេសផ្តាស ត្រូវ{r}។|Never accuse blindly. Simply {r}.
J ទៅសួរសាក្សីចំណាស់នៅផ្ទះក្បែរផ្លូវដើម្បីដឹងម៉ោងពិត។|Ask the elder witness near the lane for the exact hour.|
K ពួកគេរកឃើញស្នាមជើងតូចចម្លែកនាំទៅសួនក្រោយ។|They spotted tiny unusual tracks leading toward the garden.|
D មេឃព្រលប់ងងឹត ហើយគ្មានអ្នកណាហ៊ាននិយាយការពិត។|Night deepened as neighbours stayed nervous and silent.|
# bridge@dawn|fog|tense|តាមរកស្នាមជើងអាថ៌កំបាំង|Tracking the Clues|lamp:.4
n|{h} និង {f} លួចមើលក្រោយគុម្ពឈើតាមស្នាមជើង។|{h} and {f} peeked behind the bushes following the trail.|h:door_peek f:hide_behind
h|ឈប់មើល {f}! នោះជាស្នាមកូនសោធ្លាក់នៅលើស្ពាន!|Look, {f}! A tiny key dropped right by the bridge!|h:point!happy
# village@day|clear|happy|ការពិតត្រូវបានបើកបង្ហាញ|Truth Revealed|flowers:.4
CHANGE
h|ការពិតច្បាស់ហើយ! យើង{r}!|The truth is clear! We {r}!|h:point!proud f:shock!relieved
n|គ្រប់គ្នាញញឹមធូរទ្រូង គ្មានអ្នកជិតខាងណាមានទោសឡើយ។|Everyone sighed in relief — no innocent neighbour was blamed.|e:clap!happy h:handshake!happy
R ការស៊ើបដោយភស្តុតាងបាននាំ{a} និងសន្តិភាពមកវិញ។|Honest proof restored both the {a} and village peace.|

@secret_letter!late|ដោះស្រាយរឿង{a}|solve the mystery of the {a}
T សំបុត្រសម្ងាត់ និង{a}|Secret Letter and the {a}
T {h} {t} និងល្បែង{a}|{h} {t} and the {a} Puzzle
T អ្នកស៊ើបឆ្លាត៖ {a}|Clever Detective: {a}
A ផែនទីបុរាណ=Ancient Map,កំណត់ត្រាវត្ត=Pagoda Record,កូនសោហិប=Chest Key,តម្រុយទូកចាស់=Old Boat Clue,លេខកូដសម្ងាត់=Secret Note
B អក្សរចាស់រលុបពិបាកអាន|faded ink hard to read|ដុតភ្លើងចង្កៀងបញ្ចាំងពីក្រោយក្រដាសថ្នមៗ|hold a soft lantern behind the paper to read it
B អ្នកកុហកលាក់ព័ត៌មាន|a nervous witness hiding facts|និយាយលួងលោមដោយស្លូតបូតឱ្យគេហ៊ានប្រាប់ពិត|speak kindly until the witness feels safe to share
B ទ្វារឃ្លាំងចាក់សោតឹង|a stuck storeroom latch|រកកូនសោបម្រុងនៅក្រោមផើងផ្កាមុខផ្ទះ|find the spare key tucked beneath the porch jar
B ព្យុះខ្យល់បោកបិទស្នាម|gusts sweeping away marks|សាកសួរមនុស្សជុំវិញជំនួសឱ្យការរកដីទទេ|interview nearby shoppers instead of empty dust
B ភស្តុតាងពីរច្រឡំគ្នា|two look-alike clues mixed up|តម្រៀបតាមពេលវេលាម្តងមួយជំហានយ៉ាងម៉ត់ចត់|sort both clues by exact time order calmly
# library@day|clear|tense|រកឃើញ{a}ចម្លែក|Finding the Strange {a}|books:.4
n|{h} បើកសៀវភៅចាស់ ហើយឃើញ{a}បិទភ្ជាប់នៅខាងក្នុង។|{h} opened an old book and spotted a strange {a} inside.|h:read f:think
f|តើអ្នកណាសរសេររឿងនេះទុកតាំងពីយូរហើយ?|Who tucked this secret clue away so long ago?|f:shock!confused
n|ពេលចាប់ផ្តើមបកស្រាយ ស្រាប់តែជួបបញ្ហា៖ {b}។|Right as they dug deeper, trouble hit: {b}.|h:think!scared
C បញ្ញាស្ងប់ស្ងាត់បើកទ្វារគ្រប់អាថ៌កំបាំង៖ {r}។|A calm mind unlocks every secret: {r}.
J ជួបតាចាស់នៅប្រាសាទ គាត់ចាំរឿងរ៉ាវកាលពីដើម។|Ask the elder at the temple who remembers old times.|
K តម្រុយចាស់បានភ្ជាប់ទៅកន្លែងលាក់ពិតក្នុងភូមិ។|The old clue pointed straight to the real hiding spot.|
D ភ្លៀងរលឹមធ្លាក់ ធ្វើឱ្យផ្លូវស្វែងរកកាន់តែងងឹត។|Rain drizzled down, dimming the dusty trail.|
# ruins@dusk|rain|tense|បកស្រាយល្បែង{a}|Cracking the {a}|chest:.4
n|{h} ដាក់តម្រុយតម្រៀបគ្នា ហើយញញឹមភ្លាម។|{h} lined up every clue and suddenly smiled.|h:point!happy f:nod
h|យល់ហើយ! ចំណុចសំខាន់លាក់នៅទីនេះឯង!|Aha! The hidden answer was right here all along!|h:cheer!proud
# village@dawn|clear|happy|ភូមិស្ងប់សុខឡើងវិញ|Peace Returns to the Village|flowers:.5
CHANGE
h|យើងដោះស្រាយបានហើយ! យើង{r}!|Case closed! We {r}!|h:nod!proud f:clap!happy
n|អ្នកភូមិសរសើរប្រាជ្ញា និងចិត្តយុត្តិធម៌របស់ {h}។|Villagers praised {h}'s wisdom and fair heart.|e:handshake!happy h:bow_respect!happy
R {a}ក្លាយជាមេរៀនឱ្យគ្រប់គ្នារកការពិតមុនជឿពាក្យគេ។|The {a} taught everyone to seek truth before rumours.|
`,

  karma_tale: `
@seed_kindness!early|ជួយ{a}ដោយចិត្តបរិសុទ្ធ|help {a} with a pure heart
T រឿងកម្មផល និង{a}|Karma Tale and the {a}
T {h} {t} និងផ្លែបុណ្យ{a}|{h} {t} and the Harvest of {a}
T ចិត្តមេត្តា៖ {a}|Kind Heart: {a}
A ឃ្លាំងស្រូវភូមិ=Village Rice Store,អណ្តូងទឹករួម=Shared Well,គ្រួសារអ្នកក្រ=Poor Neighbour,កូនដើមឈើ=Young Orchard,ស្ពានឈើចាស់=Old Footbridge
B អ្នកមានមើលងាយអ្នកក្រ|a rich neighbour mocking the poor|ញញឹមអត់ធ្មត់ ហើយបន្តធ្វើល្អដោយស្មោះ|stay patient and keep doing good honestly
B ព្យុះលិចដំបូលផ្ទះមិត្ត|a storm flooding a rival's home|រត់ទៅជួយសង្គ្រោះទ្រព្យសម្បត្តិដោយមិនចងគំនុំ|rush to help save their home without grudge
B ពាក្យបំភ្លៃបំបែកមិត្ត|unfair gossip splitting friends|ឆ្លើយតបដោយទង្វើស្មោះត្រង់ មិនឈ្លោះតបត|answer with honest deeds instead of anger
B គ្រោះរាំងស្ងួតខ្វះទឹក|a dry season emptying jars|ចែកទឹកពីអណ្តូងផ្ទាល់ខ្លួនឱ្យអ្នកជិតខាងប្រើ|share cool well water freely with neighbours
B ខ្ចីអង្ករហើយភ្លេចសង|a forgotten debt of rice|ជូនដំណឹងថ្នមៗដោយក្តីមេត្តា និងយល់ចិត្ត|speak gently with patience and compassion
# road@day|clear|tense|ការសាកល្បងចិត្តល្អ|A Test of Kindness|sack:.4
n|នៅតាមផ្លូវភូមិ{v} មានអ្នកខ្លះអំនួត ខ្លះចិត្តមេត្តា។|On the lane of {v}, pride met humble kindness.|h:carry f:angry
f|ហឹស! អ្នកក្រដូចឯង កុំមកប្រៀបធៀបនឹងខ្ញុំ!|Hmph! Someone poor like you cannot stand beside me!|f:point!jealous
n|ក្រៅពីសម្តីមើលងាយ នៅមានបញ្ហា៖ {b}។|Beyond harsh words, a greater test arrived: {b}.|h:bow_respect!sad
C ដាំដើមអ្វីបានផលនោះ ចៅត្រូវ{r}។|You reap what you sow, so {r}.
J ទៅស្តាប់ធម៌ពីតាចាស់នៅវត្ត ដើម្បីឱ្យចិត្តត្រជាក់។|Listen to the elder at the temple to calm the heart.|
K ចិត្តអត់ធ្មត់ធ្វើឱ្យ {h} មិនធ្លាក់ក្នុងកំហឹងឡើយ។|Patience kept {h} calm and free of resentment.|
D ពេលយប់ព្យុះបក់បោក ហើយអ្នកធ្លាប់អំនួតស្រែករកជំនួយ។|Night storms raged and the proud rival cried for help.|
# village@night|storm|tense|ព្យុះសាកល្បងកម្មផល|The Storm Tests All|lamp:.5
n|{h} មិនគិតរឿងចាស់ទេ រត់ទៅជួយ {f} ទាំងភ្លៀង!|{h} forgot past insults and rushed to help {f}!|h:pour_water f:cry!panic
f|ឯង... ហេតុអ្វីឯងនៅតែជួយខ្ញុំ ទាំងខ្ញុំធ្លាប់ខឹងឯង?|You... why help me after I was so cruel to you?|f:shock!shy
# ruins@golden_hour|clear|happy|ផ្លែល្អចេញពីចិត្តល្អ|Good Deeds Return|flowers:.4
CHANGE
h|ព្រោះយើងជាអ្នកភូមិដូចគ្នា! ខ្ញុំ{r}!|Because we are neighbours! I {r}!|h:handshake!relieved f:sampeah!shy
n|ពន្លឺថ្ងៃមាសចាំងលើភូមិ មិត្តភាពរឹងមាំជាងមាស។|Golden light shone as kindness turned rivals to friends.|e:nod!happy h:hug!happy
R កម្មផលមិនដែលភ្លេចឡើយ ការជួយ{a}នាំសុខមកគ្រប់គ្នា។|Karma never forgets — helping {a} blessed everyone.|

@honest_gold!late|រក្សា{a}ដោយស្មោះត្រង់|keep the {a} honestly
T កញ្ចប់{a} និងមេរៀនកម្មផល|The {a} and Karma's Lesson
T {h} {t} និងការសាកល្បង{a}|{h} {t} and the {a} Test
T ផ្លែនៃភាពស្មោះត្រង់៖ {a}|Reward of Honesty: {a}
A ថង់មាសដែលជ្រុះ=Dropped Gold Pouch,កាក់ប្រាក់ចាស់=Old Silver Coins,ខ្សែដៃត្បូង=Jade Bracelet,សៀវភៅដីធ្លី=Land Deed,បណ្តាំមត៌ក=Heirloom Ring
B ចង់លាក់ទុកជារបស់ខ្លួន|temptation to keep it secret|នឹកដល់ទុក្ខម្ចាស់ ហើយប្រញាប់រកប្រគល់វិញ|remember the owner's grief and return it right away
B អ្នកលោភចង់បែងចែកពាក់កណ្តាល|a greedy peer urging to split it|បដិសេធដោយសុភាព និងរក្សាភាពស្អាតស្អំ|decline gently and guard an honest conscience
B ម្ចាស់រកមិនឃើញទីលំនៅ|trouble locating the true owner|ផ្ញើដំណឹងតាមមេភូមិ និងផ្សារភូមិឱ្យច្បាស់|post honest word with the elder and village market
B មិត្តចំអកថាជាមនុស្សល្ងង់|friends teasing honesty as foolish|ញញឹមស្ងប់ ព្រោះដឹងថាចិត្តស្ងប់ថ្លៃជាងមាស|smile calmly knowing peace outweighs gold
B ភ្លៀងធ្លាក់ជ្រុះបិទស្នាមផ្លូវ|rain erasing tracks back home|រង់ចាំព្រឹកភ្លឺ រួចដើរទៅប្រគល់ដល់ដៃម្ចាស់|wait till dawn and place it safely in their hands
# field@dawn|clear|calm|រើសបាន{a}តាមផ្លូវ|Finding the {a}|basket:.4
n|ពេលដើរទៅវាលស្រែ {h} ប្រទះឃើញ{a}ជ្រុះលើស្មៅ។|Walking past the field, {h} found a {a} in the grass.|h:walk f:shock
f|អូហូ! យើងយកទុកចាយបានពេញមួយឆ្នាំហើយ!|Whoa! We could spend that for a whole year!|f:laugh!jealous
n|ភ្លាមៗនោះ ចិត្ត{h}ត្រូវសាកល្បងដោយ៖ {b}។|Right then, {h}'s heart faced a test: {b}.|h:think!confused
C ទ្រព្យមិនស្មោះដុតដៃ ទ្រព្យស្មោះឱ្យសុខ៖ {r}។|Unfair gain burns; honest deeds bring peace: {r}.
J សុំដំបូន្មានលោកតា ដើម្បីរកវិធីប្រគល់ដល់ម្ចាស់។|Ask the elder how to trace the rightful owner.|
K ដំណឹងរាលដាលពេញភូមិ ហើយម្ចាស់មកដល់ទាំងទឹកភ្នែក។|Word spread and the tearful owner arrived soon.|
D មេឃងងឹត ចិត្តមិត្តនៅតែស្ទាក់ស្ទើរមិនទាន់យល់។|Night fell while the friend still wavered in doubt.|
# home@dusk|clear|calm|ប្រគល់{a}ដោយស្នាមញញឹម|Returning the {a}|lamp:.5
n|{h} ហុច{a}ជូនម្ចាស់វិញទាំងគោរព។|{h} handed the {a} back with quiet respect.|h:give e:sampeah!happy
e|បើគ្មានចិត្តស្មោះរបស់ចៅ ខ្ញុំគ្មានថ្ងៃរកឃើញវិញទេ!|Without your honest heart, I would have lost everything!|e:hug!relieved
# village@day|clear|happy|ពរជ័យពីចិត្តស្មោះ|Blessing of Honesty|flowers:.5
CHANGE
h|ខ្ញុំគ្រាន់តែ{r}!|I simply chose to {r}!|h:bow_respect!happy f:nod!happy
n|ស្នាមញញឹម និងការគោរពពីអ្នកភូមិ ក្លាយជាទ្រព្យថ្លៃបំផុត។|Respect from every neighbour became the richest gift.|e:clap!happy h:cheer!happy
R រឿង{a}បញ្ជាក់ថា អំពើល្អតែងវិលត្រឡប់មកវិញ។|The {a} proved good deeds always return home.|
`,

  cooking_battle: `
@khmer_stew!early|ចម្អិន{a}ឈ្នះការប្រកួត|cook winning {a} in the contest
T ប្រកួតធ្វើ{a}ភូមិ{v}|The {a} Cook-Off of {v}
T {h} {t} និងរសជាតិ{a}|{h} {t} and the {a} Flavor
T ស្នាដៃមេចុងភៅ៖ {a}|Chef's Pride: {a}
A សម្លកកូរ=Samlor Korko,នំបញ្ចុកសម្លខ្មែរ=Khmer Noodles,អាម៉ុកត្រី=Fish Amok,សម្លម្ជូរគ្រឿង=Sour Herb Stew,សម្លការីខ្មែរ=Khmer Curry
B ភ្លើងចង្ក្រានរលត់កណ្តាលការចម្អិន|the stove fire dying mid-cook|រៀបអុសស្ងួត និងបក់ខ្យល់ថ្នមៗឱ្យឆេះស្មើ|rebuild dry firewood and fan a steady flame
B អំបិលច្រឡំដាក់លើសបន្តិច|too much salt slipping in|បន្ថែមបន្លែស្រស់ និងទឹកដូងស្រទន់ឱ្យមានតុល្យភាព|balance it gently with fresh greens and coconut
B ខ្វះគ្រឿងផ្សំស្លឹកម្រុំស្រស់|running low on fresh herbs|សុំខ្ចីពីសួនអ្នកជិតខាង ហើយចែករសជាតិវិញ|pick fresh herbs from neighbours and share a bowl
B ចានបម្រុងបែកមុនលើកជូន|a serving bowl cracking early|រៀបដាក់ចានស្លឹកចេកខ្មែរស្អាតបាតគួរឱ្យចាប់អារម្មណ៍|serve warmly in neat handmade banana-leaf bowls
B ភ្លេចកំណត់ម៉ោងជិតផុត|the timer running down fast|បែងចែកការងារគ្នាហាន់ និងភ្លក្សឱ្យត្រូវចង្វាក់|split chopping and tasting calmly in rhythm
# kitchen@dawn|clear|epic|បើកការប្រកួត{a}|Starting the {a} Battle|pot:.2
n|ក្លិនស្លឹកគ្រៃ និងរមៀតឈ្ងុយពេញភូមិ{v}ក្នុងថ្ងៃប្រកួត។|Lemongrass and turmeric filled {v} as the cook-off began.|h:cook f:cook
f|សម្លខ្ញុំឈ្ងុយជាងឯងដប់ដង! ត្រៀមចាញ់ទៅ!|My stew smells ten times better! Get ready to lose!|f:point!jealous
n|ស្រាប់តែកណ្តាលការប្រកួត កើតបញ្ហា៖ {b}។|Right mid-simmer, a kitchen snag struck: {b}.|h:shock!scared
C មុខម្ហូបឆ្ងាញ់ចេញពីចិត្តស្ងប់៖ {r}។|Great cooking comes from calm hearts, so {r}.
J សាកទៅសួនសួរយាយចាស់អំពីគន្លឹះរសជាតិបុរាណ។|Ask the grandmother in the garden for old spice secrets.|
K ពួកគេរៀនសមាមាត្រគ្រឿងខ្មែរ និងកំដៅភ្លើងស្មើ។|They learned true herb balance and gentle heat.|
D ពេលលើកជូនគណៈកម្មការជិតដល់ តែឆ្នាំងនៅមិនទាន់ឆ្អិន។|Tasting time neared while the pot still simmered.|
# restaurant@day|clear|funny|ភ្លក្សរសជាតិភ្ញាក់ផ្អើល|The Surprising Taste Test|plate:.2
n|គណៈកម្មការដួសភ្លក្ស{a}មួយស្លាបព្រា ហើយឈរស្ងៀម។|The judge tasted a spoonful of {a} and froze.|e:eat h:think
e|អូហូ! ផ្អែម ជូរ ប្រៃ... ឆ្ងាញ់ដល់ស្រក់ទឹកភ្នែក!|Oh! Balanced Khmer flavor — delicious beyond words!|e:cheer!happy f:shock!surprised
# festival@golden_hour|clear|happy|រសជាតិសាមគ្គីភូមិ|Taste of Village Unity|trophy:.4
CHANGE
h|យើងឈ្នះព្រោះ{r}!|We won because we {r}!|h:handshake!happy f:nod!relieved
n|មនុស្សគ្រប់គ្នាចែក{a}គ្នាញ៉ាំដោយក្តីស្រឡាញ់។|Everyone shared bowls of {a} with warm smiles.|e:hug!happy h:clap!happy
R រសជាតិ{a}ខ្មែរឆ្ងាញ់បំផុត ពេលចម្អិនដោយចិត្តរួមគ្នា។|{a} tastes richest when cooked with shared love.|

@street_chef!late|រៀបចំតូប{a}ប្រចាំភូមិ|open a hit {a} food stall
T តូប{a}ដ៏ល្បីនៅភូមិ{v}|The Famous {a} Stall of {v}
T {h} {t} និងក្លិនឈ្ងុយ{a}|{h} {t} and the {a} Aroma
T ម្ហូបភូមិ៖ {a}|Village Dish: {a}
A នំប៉័ងប៉ាតេខ្មែរ=Khmer Baguette,គុយទាវភូមិ=Village Noodle Soup,ចេកចៀន=Crispy Banana Fritters,លតឆាភូមិ=Wok Rice Noodles,បបរមាន់ក្តៅ=Warm Chicken Porridge
B ភ្លៀងល្បះធ្វើឱ្យភ្ញៀវមិនហ៊ានចេញ|a quick shower keeping diners away|ដាក់តង់ស្អាត និងបញ្ចេញក្លិនឈ្ងុយហៅអ្នកដំណើរ|set up a cozy tarp and let warm aroma invite guests
B ចង្រ្កានហុយផ្សែងចូលភ្នែក|smoke stinging the chef's eyes|រៀបចង្ក្រានតាមទិសខ្យល់ឱ្យចំហស្រួលដកដង្ហើម|reposition the stove downwind for clean cooking
B គ្រឿងបន្លែអស់លឿនពេក|fresh toppings selling out early|រត់ទៅទិញបន្លែស្រស់ពីសួនភូមិមកបន្ថែម|restock crisp herbs straight from the village garden
B ភ្ញៀវតម្រង់ជួរវែងចាំយូរ|a long line growing impatient|ចាក់តែក្តៅចែកភ្ញៀវញ៉ាំបណ្តើរ និងញញឹមគួរសម|serve warm tea with smiles while plates sizzle
B មិត្តលាយទឹកជ្រលក់ខុសរសជាតិ|a dipping sauce mixed too sour|បន្ថែមស្ករត្នោតបន្តិច និងភ្លក្សរួមគ្នាម្តងទៀត|soften it with palm sugar and taste together
# market@dawn|clear|happy|បើកតូប{a}ដំបូង|Opening the {a} Stall|pot:.3
n|ព្រឹកឡើង {h} រៀបចំតូប{a}ថ្មីនៅកាច់ជ្រុងផ្សារ។|At dawn {h} opened a fresh {a} stall at the market corner.|h:cook f:carry
h|មកភ្លក្ស{a}ក្តៅៗ ធ្វើថ្មីៗរាល់ព្រឹកណាបងប្អូន!|Come taste fresh {a}, cooked warm every morning!|h:wave!happy
n|តែមិនទាន់អស់ម៉ោងដំបូងផង ក៏មានបញ្ហា៖ {b}។|Before the first hour passed, trouble hit: {b}.|f:shock!confused
C រសជាតិល្អផ្សំពីសេវាល្អ និងចិត្តស្មោះ៖ {r}។|Great flavor meets warm care, so {r}.
J សាកសួរតាជាងម្ហូបនៅភូមិខាងលើអំពីរបៀបទទួលភ្ញៀវ។|Ask the veteran village cook how to delight diners.|
K ពួកគេចេះរៀបចំតូបស្អាត និងទាក់ទាញភ្ញៀវដោយស្នាមញញឹម។|They learned tidy charm that drew guests right in.|
D មេឃល្ងាចចុះខ្យល់ ហើយភ្ញៀវកាន់តែច្រើនតម្រង់ជួរ។|Evening breeze blew as the crowd line grew even longer.|
# garden@dusk|wind|funny|ក្រុមចុងភៅប្រញាប់ដៃ|Kitchen Team Rush|basket:.4
n|{h} និង {f} ហុចចានញាប់ដៃ រហូត {f} សើចគឹល!|{h} and {f} passed bowls so fast that {f} burst laughing!|h:give f:laugh!happy
f|ប្រយ័ត្នទឹកសម្លហៀរដាក់ជើងខ្ញុំអស់ហើយ!|Watch out or warm soup will season my sandals too!|f:trip_fall!shy
# village@day|clear|happy|តូប{a}ក្លាយជាមោទកភាព|Pride of the {a} Stall|plate:.4
CHANGE
h|យើងធ្វើបានហើយ! យើង{r}!|We pulled it off! We {r}!|h:cheer!proud f:clap!happy
n|អ្នកភូមិមកជុំគ្នាញ៉ាំ{a}ដោយស្នាមញញឹមគ្រប់ផ្ទះ។|Neighbours gathered for warm {a} and joyful chatter.|e:eat!happy h:bow_respect!happy
R តូប{a}បង្ហាញថា ការខិតខំដោយស្នាមញញឹមមិនដែលខកបំណង។|The {a} stall showed cheerful effort never fails.|
`,

  time_travel: `
@angkor_portal!early|រក្សា{a}ឆ្លងពេលវេលា|protect the {a} across time
T ឆ្លងពេលវេលា និង{a}|Time Travel and the {a}
T {h} {t} និងសម័យអង្គរ៖ {a}|{h} {t} and Angkor: {a}
T គ្រីស្តាល់ពេលវេលា៖ {a}|Time Crystal: {a}
A គ្រីស្តាល់បុរាណ=Ancient Crystal,សៀវភៅប្រវត្តិសាស្ត្រ=History Scroll,នាឡិកាពន្លឺ=Light Dial,មកុដមាសតូច=Small Crown,កូនសោប្រាសាទ=Temple Key
B ច្រកពេលវេលាចាប់ផ្តើមបិទ|the time gate beginning to close|តាំងចិត្តស្ងប់ ហើយប្រើពន្លឺ{a}បើកផ្លូវត្រឡប់|stay calm and align the {a} light safely
B មនុស្សសម័យអង្គរភ្ញាក់ផ្អើលសម្លៀកបំពាក់|ancient villagers startled by modern clothes|សំពះគោរព និងនិយាយពាក្យសុភាពឱ្យគេជឿជាក់|greet respectfully with a warm sampeah first
B អ័ព្ទពេលវេលាបាំងផ្លូវប្រាសាទ|time mist hiding the temple gate|តាមសំឡេងស្គរ និងពន្លឺផ្កាយដុះកន្ទុយលើមេឃ|follow the distant drums and glowing starlight
B ព្យុះថាមពលរង្គោះរង្គើប្រាសាទ|an energy storm shaking the stones|ដាក់{a}ចំកណ្តាលថ្មបុរាណឱ្យថាមពលស្ងប់|set the {a} firmly on the carved altar stone
B ចង់នាំវត្ថុបុរាណមកអនាគត|temptation to take a relic home|គោរពប្រវត្តិសាស្ត្រ ហើយរក្សារបស់ទុកកន្លែងដើម|honor history and leave every relic untouched
# ruins@night|aurora|epic|ពន្លឺឆ្លងពេលវេលា|The Glowing Time Portal|crystal:.2
n|ពន្លឺអូរ៉ូរ៉ាចាំងលើប្រាសាទបុរាណ នៅយប់ស្ងាត់។|Aurora glowed over ancient temple stones at night.|h:cast_spell!surprised f:shock
h|អូហូ! {a}កំពុងភ្លឺឡើង ដូចទាញយើងឆ្លងសម័យ!|Whoa! The {a} is glowing like a gate through time!|h:point!happy
n|ពេលឈានចូលភ្លាម ស្រាប់តែជួបឧបសគ្គ៖ {b}។|Right as they stepped through, trouble struck: {b}.|f:scared!scared
C កុំភ័យចៅ! ចិត្តគោរពដូនតានាំផ្លូវ៖ {r}។|Do not fear. Respect for ancestors guides you: {r}.
J ជួបតាឥសីនៅមាត់ទ្វារប្រាសាទ គាត់យល់ពីអាថ៌កំបាំងពេល។|Meet the temple sage who understands shifting time.|
K ពួកគេរៀនអានសញ្ញាផ្កាយ និងសញ្ញាថ្មបុរាណបានច្បាស់។|They learned to read both starlight and carved stone.|
D ផ្កាយដុះកន្ទុយធ្លាក់កាត់មេឃ ហើយពន្លឺច្រកជិតរលត់។|Meteors crossed the sky as the time gate dimmed.|
# palace@golden_hour|clear|epic|ជួបព្រះនាងអង្គរ|Meeting the Angkor Court|flowers:.4
n|{h} និង {f} ឃើញភាពរុងរឿងរបស់មហានគរអង្គរ។|{h} and {f} gazed upon the splendor of mighty Angkor.|h:bow_respect!love f:sampeah!proud
f|ស្អាតដូចសុបិន! មរតកដូនតាយើងពិតជាអស្ចារ្យ!|Like a dream! Our ancestors built true wonders!|f:cheer!happy
# ruins@dawn|meteor|happy|ត្រឡប់មករក្សាមរតក|Return to Protect Heritage|crystal:.1
CHANGE
h|យើងត្រឡប់បានហើយ! យើង{r}!|We made it back! We {r}!|h:cheer!relieved f:clap!happy
n|ពួកគេយល់ច្បាស់ថា មរតកខ្មែរមានតម្លៃមិនអាចកាត់ថ្លៃ។|They returned knowing Khmer heritage is priceless.|e:comfort_pat!happy h:nod!proud
R ដំណើរឆ្លងពេលជាមួយ{a} ដាស់ក្តីស្រឡាញ់វប្បធម៌។|Traveling with the {a} awakened deep cultural pride.|

@future_echo!late|កែប្រែ{a}ឱ្យអនាគតភ្លឺ|restore the {a} for the future
T សំឡេងពីអនាគត និង{a}|Echo of the Future and {a}
T {h} {t} និងកូនសោពេល៖ {a}|{h} {t} and Time's Key: {a}
T រក្សា{a}ឱ្យគង់វង្ស|Keeping the {a} Alive
A កំណត់ហេតុដូនតា=Ancestor Journal,ផែនទីវប្បធម៌=Heritage Map,ភ្លេងពិណពាទ្យ=Pinpeat Song,ត្បូងពន្លឺ=Light Gem,ស្លឹករឹតបុរាណ=Palm Manuscript
B ទំព័រស្លឹករឹតរលុបបាត់|faded manuscript lines vanishing|សហការកត់ត្រាពាក្យពិតពីតាចាស់ឡើងវិញ|write down every true word from the elder calmly
B ក្មេងជំនាន់ថ្មីភ្លេចរឿងបុរាណ|youths forgetting old traditions|រៀបចំរឿងនិទានសប្បាយៗឱ្យគ្រប់គ្នាចង់ស្តាប់|share the old lore as lively joyful stories
B ខ្យល់ព្យុះបោកច្រកពេលវេលា|a storm tossing the time portal|ចាប់ដៃគ្នាឱ្យជាប់ ហើយតាំងចិត្តរក្សា{a}|hold hands tightly and shield the {a} together
B នាឡិកាពេលរត់លឿនពេក|the time dial spinning too fast|រាប់ចង្វាក់ស្គរបុរាណយឺតៗដើម្បីបញ្ឈប់វា|slow it down with steady ancient drum rhythm
B ច្រឡំសម័យកាលបាត់ផ្លូវ|landing in the wrong era|សួរមនុស្សជុំវិញដោយសុភាពរកសញ្ញាប្រាសាទ|politely ask locals for the ancient temple spire
# village@dawn|fog|tense|រកឃើញសញ្ញា{a}|Discovering the {a} Signal|lamp:.4
n|ព្រលឹមមួយ {h} រកឃើញ{a}ចែងចាំងពន្លឺចម្លែកនៅក្បែរផ្ទះ។|One dawn {h} found the {a} humming with strange light.|h:think f:shock
h|វាដូចជាសំឡេងហៅពីដូនតាយើងកាលពីពាន់ឆ្នាំមុន!|It sounds like a call from a thousand years ago!|h:point!surprised
n|ភ្លាមៗនោះ ក៏កើតបញ្ហា៖ {b}។|Right then a sudden hurdle hit: {b}.|h:scared!confused
C អនាគតភ្លឺច្បាស់ពេលយើងស្គាល់ឫសគល់៖ {r}។|The future shines when roots hold firm: {r}.
J ជួបតាចាស់អ្នកចេះចាំប្រវត្តិសាស្ត្រនៅសាលាឆទាន។|Visit the old storyteller beneath the pavilion.|
K ពួកគេយល់អត្ថន័យពិតនៃ{a} និងរក្សាវាបានល្អ។|They grasped the true gift of the {a} clearly.|
D ភ្លៀងធ្លាក់ខ្លាំង ហើយពន្លឺ{a}ចាប់ផ្តើមព្រិលបាត់។|Heavy rain fell and the {a}'s glow began fading.|
# palace_hall@dusk|wind|tense|រក្សា{a}មុនពេលរលត់|Saving the {a} Before It Fades|drum:.4
n|{h} និង {f} ការពារ{a}ពីខ្យល់ព្យុះដោយសាមគ្គី។|{h} and {f} guarded the {a} together in the gust.|h:cast_spell f:nod
f|យើងមិនបណ្តោយឱ្យរឿងរ៉ាវដូនតារលុបបាត់ឡើយ!|We will never let our ancestors' story vanish!|f:cheer!proud
# ruins@day|clear|happy|ស្ពានភ្ជាប់អតីត និងអនាគត|Bridge of Past and Future|flowers:.5
CHANGE
h|យើងរក្សាបានហើយ! យើង{r}!|We preserved it! We {r}!|h:bow_respect!happy f:clap!happy
n|កូនចៅគ្រប់ជំនាន់រីករាយនឹងរៀនសូត្រពី{a}។|Generations smiled as the {a} shone once more.|e:hug!happy h:cheer!happy
R ការរក្សា{a}បានភ្ជាប់អតីតកាលទៅអនាគតដ៏ភ្លឺ។|Guarding the {a} joined past pride with future hope.|
`,

  zombie_survival: `
@red_moon!early|ការពារ{a}ពីហ្សុំប៊ី|defend {a} from the zombies|zombie|ហ្សុំប៊ី|Zombie|m
T រាត្រីចន្ទក្រហមនៅ{a}|Red Moon Night at {a}
T {h} {t} និងការតស៊ូនៅ{a}|{h} {t} and the Stand at {a}
T រស់រានពីយប់ងងឹត៖ {a}|Surviving the Night: {a}
A ខ្លោងទ្វារភូមិ=Village Gate,ស្ពានឈើ=Wooden Bridge,ទីធ្លាវត្ត=Pagoda Yard,បន្ទាយថ្ម=Stone Wall,ច្រកភូមិ{v}={v} Gate
B របងឈើចាប់ផ្តើមប្រេះ|the wooden fence starting to crack|រួមគ្នាទ្របង្គោល និងដាក់របាំងខែលការពារ|brace the fence together behind sturdy shields
B ចង្កៀងភ្លើងជិតអស់ប្រេង|lantern oil running dangerously low|ប្រមូលចន្លុះបម្រុង ហើយឈរជិតគ្នាការពារ|gather spare torches and keep the circle tight
B ហ្សុំប៊ីដើរមកពីទិសផ្សេងៗ|zombies approaching from both sides|ឱ្យ {f} ការពារខាងក្រោយ ហើយ {h} ការពារមុខ|guard front and back together without panic
B ផេះភ្នំភ្លើងបាំងភ្នែកមើលមិនច្បាស់|drifting ash obscuring the lane|ស្តាប់សំឡេងជំហាន និងបំភ្លឺផ្លូវដោយភ្លើងគោម|listen closely and sweep bright lantern beams
B មិត្តម្នាក់ភ័យញ័រជើងដើរមិនរួច|a friend frozen in sudden fear|លួងលោមឱ្យដកដង្ហើមវែងៗ ហើយដើរជាមួយគ្នា|calm them gently and move forward side by side
# cemetery@blood_moon|ashfall|tense|ចន្ទក្រហមរះលើ{a}|Blood Moon Over {a}|lamp:.2
n|ចន្ទក្រហមរះឡើង ផេះហោះពេញមេឃ ហើយ {x} លេចមុខ!|Under a blood moon and drifting ash, {x} appeared!|x:walk h:scared!panic f:hide_behind
f|{h}! ពួកវាមកដល់{a}ហើយ យើងគួរធ្វើម៉េច?|{h}! They are nearing {a}! What do we do?|f:cry!scared
n|ភ្លាមៗនោះ កើតបញ្ហាធំ៖ {b}។|Then another sudden danger hit: {b}.|h:shock!scared
C ក្លាហាន និងសាមគ្គីជួយយើងរស់រាន៖ {r}។|Courage and unity save us all: {r}.
J ប្រមូលឧបករណ៍ និងអ្នកជួយនៅសាលាកណ្តាលភូមិ។|Gather sturdy gear and friends at the village center.|
K គ្រប់គ្នារួមគ្នារៀបចំរបាំងការពារបានរឹងមាំ។|Everyone linked together to reinforce the barricade.|
D សំឡេងជំហាន {x} កាន់តែជិតនៅខាងក្រៅរបង។|{x}'s footsteps crept closer just beyond the gate.|
# battlefield@night|sandstorm|epic|តស៊ូការពារ{a}|Holding the Line at {a}|flag:.3
n|{h} លើកដាវ និងខែលឈរមុខគេការពារអ្នកភូមិ។|{h} stood boldly forward with blade and shield.|h:sword!angry f:bow!panic x:angry
h|កុំរត់ឱ្យសោះ! យើងត្រូវទប់ទល់រហូតដល់ព្រឹក!|Do not run! Hold steady until sunrise breaks!|h:shield!proud
# village@dawn|rainbow|happy|ពន្លឺព្រឹកជ័យជម្នះ|Saved by Sunrise|flowers:.4
CHANGE
h|ព្រះអាទិត្យរះហើយ! យើង{r}!|Sunrise is here! We {r}!|h:cheer!relieved f:hug!happy
n|ឥន្ទធនូផុសឡើងលើមេឃ ហើយ {x} ថយចូលស្រមោលបាត់។|A bright rainbow rose as {x} faded back into shadow.|e:clap!happy h:nod!proud
R ការការពារ{a}បង្ហាញថា មិត្តភាពឈ្នះរាល់ភាពភ័យខ្លាច។|Defending {a} proved friendship conquers fear.|

@night_escape!late|នាំអ្នកភូមិគេចពី{a}|guide everyone safely from {a}|zombie|ហ្សុំប៊ីយប់|Night Zombie|m
T ផ្លូវរត់គេចពី{a}|Escape From {a}
T {h} {t} និងយប់រន្ធត់នៅ{a}|{h} {t} and the Night at {a}
T រួចជីវិតនៅ{a}|Alive Past {a}
A ផ្ទះចាស់ចុងភូមិ=Old Village House,ផ្លូវស្ពានងងឹត=Dark Bridge Road,សាលារៀនស្ងាត់=Quiet Schoolyard,មាត់ព្រៃធំ=Forest Edge,ប្រាសាទអាថ៌កំបាំង=Ancient Ruins
B ទ្វារច្រកចេញជាប់សោ|the exit gate latched shut|រកកូនសោបម្រុង ហើយបើកថ្នមៗកុំឱ្យឮសូរ|find the spare key and unlock it silently
B កង់រទេះជាប់ភក់កណ្តាលផ្លូវ|the supply cart stuck in mud|រួមគ្នាទាញរទេះឡើងយ៉ាងស្ងាត់ស្ងៀម|lift and free the stuck cart quietly together
B ព្យុះខ្យល់ផ្តួលដើមឈើបាំងផ្លូវ|a storm knocking a branch across the path|នាំគ្នាចុះរកផ្លូវវាងតាមច្រាំងស្ងប់ស្ងាត់|guide everyone along the safe side path
B សំឡេងរំខានហៅ {x} មកជិត|a loud clatter drawing {x} closer|ដកដង្ហើមស្ងប់ រួចលាក់ខ្លួនក្រោយជញ្ជាំង|stay silent and duck neatly behind the wall
B ក្មេងតូចបាត់ស្បែកជើងរត់យឺត|a slow runner losing a sandal|ចែកវេនគ្នាជួយទ្រ និងមិនទុកអ្នកណាចោល|take turns helping them — leave nobody behind
# home@night|fog|tense|យប់ងងឹតនៅ{a}|Dark Night at {a}|lamp:.3
n|ក្រោមអ័ព្ទក្រាស់ អ្នកភូមិលបចេញពី{a}យ៉ាងស្ងាត់។|Under thick fog, villagers slipped quietly past {a}.|h:door_peek f:hide_behind x:walk
h|ស៊ឺត! ស្ងាត់សិន {x} កំពុងដើរកាត់មុខផ្ទះ!|Shh! Hold still — {x} is walking right outside!|h:point!scared
n|ពេលរត់ចេញ ក៏ជួបឧបសគ្គ៖ {b}។|Right along the escape route, trouble hit: {b}.|f:scared!panic
C កុំបែកគ្នាឱ្យសោះ ចូរ{r}។|Stay together no matter what: {r}.
J ជួបតាចាស់នៅមាត់ស្ពាន គាត់ស្គាល់ផ្លូវកាត់សុវត្ថិភាព។|Meet the elder by the bridge who knows the safe shortcut.|
K ក្រុមដឹងផ្លូវស្ងាត់ឆ្ពោះទៅទីខ្ពស់មានពន្លឺ។|They learned a quiet trail leading to safe bright ground.|
D ភ្លៀងធ្លាក់ ហើយ {x} ស្រែករោទិ៍កណ្តាលអ័ព្ទ។|Rain fell as {x} groaned sharply through the fog.|
# bridge@dusk|storm|tense|ឆ្លងស្ពានរត់គេច|Crossing the Bridge to Safety|lamp:.5
n|{h} និង {f} នាំគ្នារត់ឆ្លងស្ពានក្រោមផ្គរលាន់។|{h} and {f} crossed the bridge beneath rolling thunder.|h:run f:run x:angry
f|ឃើញពន្លឺភ្លើងភូមិនៅខាងមុខហើយ! ជិតដល់ហើយ!|I see village lights ahead! Almost safe!|f:cheer!relieved
# village@dawn|clear|happy|រួចផុតដល់ព្រឹកថ្មី|Safe in the Morning Light|flowers:.5
CHANGE
h|យើងរួចហើយ! យើង{r}!|We survived! We {r}!|h:handshake!relieved f:clap!happy
n|ស្នាមញញឹម និងភាពកក់ក្តៅត្រឡប់មកភូមិវិញ។|Warm relief and laughter returned across the village.|e:hug!happy h:bow_respect!happy
R ការរួមគ្នាគេចពី{a} បង្ហាញតម្លៃនៃការមិនបោះបង់គ្នា។|Escaping {a} proved nobody gets left behind.|
`,

  wedding_drama: `
@wedding_trust!early|ដោះស្រាយការយល់ច្រឡំមុន{a}|clear up the misunderstanding before {a}
T រោងការខ្មែរ និង{a}|Khmer Wedding and the {a}
T {h} {t} និងស្នេហ៍ស្មោះ៖ {a}|{h} {t} and True Love: {a}
T ចងដៃស្នេហ៍៖ {a}|Tied in Love: {a}
A ពិធីហែកូនកំលោះ=Groom Procession,ពិធីចងដៃ=Knot-Tying Ceremony,ភ្លេងការបុរាណ=Wedding Music,ថាសផ្លែឈើ=Fruit Tray,រោងការភូមិ=Village Wedding Hall
B ពាក្យចចាមអារ៉ាមធ្វើឱ្យគ្រួសារយល់ច្រឡំ|rumours causing a family mix-up|និយាយពាក្យពិតដោយសុភាព ឱ្យគ្រប់គ្នាយល់ចិត្ត|speak the gentle truth openly before both families
B ភ្លៀងល្បះមុនម៉ោងហែជំនូន|a quick shower before the procession|ជួយគ្នាចងតង់ និងបន្តពិធីដោយស្នាមញញឹម|raise the awning together and celebrate smiling
B ថាសជំនូនផ្លែឈើខ្វះផ្កាស្លា|missing betel flowers on the tray|រត់ទៅសួនជិតខាងបេះផ្កាស្រស់មកតុបតែង|gather fresh blossoms from the neighbour's garden
B ខ្សែអំបោះចងដៃច្រឡំទុក|misplaced cotton blessing strings|ឱ្យ {e} រៀបចំអំបោះថ្មី និងប្រសិទ្ធពរដោយចិត្តស្មោះ|ask {e} to bring fresh blessing threads warmly
B សំឡេងភ្លេងការមិនទាន់ត្រូវគ្នា|wedding musicians starting out of time|ស្តាប់ចង្វាក់ {e} ហើយលេងថ្នមៗឱ្យពីរោះ|sync softly to the elder's traditional beat
# khmer_wedding@day|clear|tense|ការយល់ច្រឡំក្នុងរោងការ|Dispute at the Wedding Hall|flowers:.2
n|មុនម៉ោង{a} ស្រាប់តែមានការយល់ច្រឡំក្នុងរោងការខ្មែរ។|Before the {a}, a tense misunderstanding broke out.|f:cry!sad h:shock!confused
h|ឈប់សិន! ខ្ញុំមិនដែលក្បត់ចិត្ត {f} ឡើយ!|Wait! I have never broken faith with {f}!|h:kneel!love f:door_peek!shy
n|លើសពីនេះទៀត នៅមានបញ្ហា៖ {b}។|On top of that, a wedding hurdle struck: {b}.|e:angry!angry
C ស្នេហាពិត និងគ្រួសារត្រូវ{r}។|True love and family trust require you to {r}.
J ជួប{ep} និងចាស់ទុំ ដើម្បីបកស្រាយរឿងរ៉ាវឱ្យច្បាស់។|Speak honestly with the elders to clear the air.|
K ការពិតលាតត្រដាង ហើយចិត្តគ្រប់គ្នាចាប់ផ្តើមទន់។|The truth shone clearly and tense hearts softened.|
D មេឃល្ងាចបក់ខ្យល់ ហើយភ្ញៀវរង់ចាំមើលចម្លើយ។|Evening breeze stirred as guests waited quietly.|
# khmer_wedding@golden_hour|sakura|happy|ភ្លេងការបន្លឺការអភ័យទោស|Music of Forgiveness|flowers:.4
n|ក្រោមពន្លឺល្ងាច គ្រប់គ្នាញញឹមទទួលក្តីស្មោះត្រង់។|In golden light, both families welcomed honest love.|e:comfort_pat!relieved h:hug!love
e|បើស្រឡាញ់ដោយស្មោះ {ep}ជូនពរឱ្យសុខចម្រើន!|With pure hearts, I give you both my blessing!|e:clap!happy f:hug!love
# festival@dusk|clear|happy|រាំវង់អបអរគូស្វាមី|Celebrating the Happy Couple|lamp:.5 drum:.2
CHANGE
h|យើងឆ្លងផុតហើយ! យើង{r}!|We made it through! We {r}!|h:handshake!happy f:sampeah!love
n|ភ្លេងការបុរាណបន្លឺឡើង ជូនពរគូស្វាមីសុខសាន្ត។|Wedding music played on, wishing them lasting joy.|h:dance!happy f:dance!happy
R ពិធី{a}បញ្ជាក់ថា ភាពស្មោះត្រង់រក្សាស្នេហាឱ្យយូរ។|The {a} proved honesty keeps love strong forever.|

@blessing_ring!late|រៀបចំ{a}ជូនគូស្វាមី|prepare the {a} for the couple
T ក្តីស្រឡាញ់ និង{a}|Love and the {a}
T {h} {t} និងរោងការ{a}|{h} {t} and the {a} Wedding
T ពរជ័យគ្រួសារ៖ {a}|Family Blessing: {a}
A ចិញ្ចៀនមត៌ក=Heirloom Ring,កម្រងផ្កាម្លិះ=Jasmine Garland,ក្រមាសូត្រគូ=Pair of Silk Krama,ថាសនំអន្សម=Ansom Gift Tray,ខ្សែចងដៃមាស=Gold Blessing Thread
B ចិញ្ចៀនមត៌កភ្លេចនៅផ្ទះចាស់|the heirloom ring left at home|រត់ទៅយកដោយប្រញាប់ ហើយប្រគល់ដោយគោរព|hurry back for it and deliver it with respect
B ភ្ញៀវចំណាស់ដើរមកយឺត|an elder guest running late|រង់ចាំបន្តិចដោយគោរព ហើយទទួលរាក់ទាក់|wait patiently and welcome them warmly inside
B ផ្កាម្លិះជ្រុះតាមផ្លូវ|jasmine garlands slipping on the road|បត់ក្រងផ្កាថ្មីពីសួនភូមិទាំងស្នាមញញឹម|weave fresh garlands cheerfully from village blooms
B ក្រមាសូត្រប្រឡាក់ទឹកតែ|tea spilling on the gift silk|ប្តូរក្រមាសូត្រថ្មីពីអ្នកជិតខាងជួយទាន់ពេល|swap in clean heirloom silk lent by a neighbour
B ក្មេងៗចាក់ភ្លេងច្រឡំបទ|kids queuing up the wrong song|សើចសប្បាយ ហើយចាក់ភ្លេងការបុរាណឡើងវិញ|laugh together and switch to the classic wedding tune
# home@dawn|clear|happy|រៀបចំ{a}មុនថ្ងៃរះ|Preparing {a} at Dawn|plate:.3
n|ព្រឹកថ្ងៃរៀបការ គ្រួសារជុំគ្នារៀបចំ{a}យ៉ាងសប្បាយ។|On wedding morning, family gathered happily for the {a}.|h:carry f:nod
f|ថ្ងៃនេះជាថ្ងៃសំខាន់បំផុត ត្រូវរៀបចំឱ្យល្អឥតខ្ចោះ!|Today matters so much — let us make every detail shine!|f:cheer!happy
n|តែពេលជិតចេញដំណើរ ស្រាប់តែជួបរឿង៖ {b}។|Right before leaving, a sudden hiccup struck: {b}.|h:shock!confused
C រោងការល្អមិនមែនល្អតែគ្រឿងទេ គឺចិត្ត៖ {r}។|A blessed wedding shines from warm hearts: {r}.
J ទាក់ទងអ្នកជិតខាង និងចាស់ទុំភូមិមកជួយគ្នា។|Invite caring neighbours and elders to lend a hand.|
K អ្នកភូមិទាំងអស់សប្បាយចិត្តជួយតុបតែងឡើងវិញ។|Whole families pitched in joyfully to make it shine.|
D ព្រះអាទិត្យឡើងខ្ពស់ ហើយក្បួនហែជិតចាប់ផ្តើម។|The sun rose high as the procession hour arrived.|
# garden@day|wind|funny|ប្រញាប់តុបតែងផ្កាសើច|Rushing the Floral Garland|flowers:.5
n|{h} និង {f} ប្រញាប់រត់ចេញ ជំពប់ដួលក្បែរកញ្ជើផ្កា!|{h} and {f} hurried past and tumbled by the flowers!|h:trip_fall!shy f:laugh!happy
f|ហាហា! ថ្ងៃការក៏នៅតែកំប្លែងដូចកាលនៅតូច!|Haha! Even on wedding day we tumble like kids!|f:laugh!happy
# khmer_wedding@dusk|clear|happy|ពិធីចងដៃដ៏កក់ក្តៅ|The Warm Blessing Ceremony|lamp:.6 drum:.3
CHANGE
h|គ្រប់យ៉ាងរួចរាល់! យើង{r}!|Everything is ready! We {r}!|h:bow_respect!happy f:hug!love
n|គ្រប់គ្នាចងដៃជូនពរ និងទះដៃសប្បាយពេញរោងការ។|Everyone tied blessing threads and clapped with joy.|e:clap!happy h:dance!happy
R ពិធី{a}បានចងភ្ជាប់គ្រួសារទាំងពីរឱ្យសុខចម្រើន។|The {a} united both families in warmth and blessing.|
`,
};
