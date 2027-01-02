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
};
