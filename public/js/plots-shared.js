// Building blocks every kind of story shares: names, villages, character flaws, meetings, trials, doubts, turns and endings.
// Scene:  # place | weather | mood | khmer title | english title | props      Line:  who | khmer | english | role:action!emotion ...
// {h} {f} {e} {x} names, {ep} how the elder is addressed, {yh} {yf} polite yes, {v} village, {g} what the hero is trying to do.

export const NAMES = {
  m: 'ដារ៉ា=Dara,សុខា=Sokha,វិសាល=Visal,រតនា=Ratana,ពិសិដ្ឋ=Piseth,វុទ្ធី=Vuthy,សំណាង=Samnang,បូរ៉ា=Bora,ចាន់ណា=Channa,មករា=Makara,កុសល=Kosal,រិទ្ធី=Rithy,សុវណ្ណ=Sovann,ណារិទ្ធ=Narith,ភារុណ=Phearun,ធារ៉ា=Theara,វណ្ណៈ=Vannak,សីហា=Seiha,មុនី=Mony,ឧត្តម=Oudom,ចេស្តា=Chesda,វីរៈ=Virak',
  f: 'បុប្ផា=Bopha,សុភា=Sophea,ចន្ថា=Chantha,ម៉ាលី=Maly,ស្រីនាង=Sreyneang,ចិន្តា=Chenda,កល្យាណ=Kalyan,រស្មី=Raksmey,ដាវី=Davy,សុជាតា=Socheata,ពេជ្រ=Pich,មាលា=Mealea,ណារី=Nary,សោភ័ណ=Sophorn,វត្តី=Vattey,ទេវី=Tevy,ផល្លា=Phalla,លីដា=Lida,សុខុម=Sokhom,ច័ន្ទថន=Chanthon,សុម៉ាលី=Somaly,ស្រីមុំ=Sreymom',
  om: 'តាមាស=Ta Meas,តាសុខ=Ta Sok,តាហេង=Ta Heng,តាជា=Ta Chea,តាប៉ុក=Ta Pok,តាម៉ៅ=Ta Mao,តានួន=Ta Nuon,តាឡុង=Ta Long', of: 'យាយនួន=Yeay Nuon,យាយម៉ុម=Yeay Mom,យាយសុខ=Yeay Sok,យាយពៅ=Yeay Pov,យាយចាន់=Yeay Chan,យាយលាភ=Yeay Leap,យាយម៉ៅ=Yeay Mao,យាយធី=Yeay Thy',
};
export const VILLAGES = 'អូរស្វាយ=O Svay,ព្រែកឫស្សី=Prek Russey,ត្រពាំងឈូក=Trapeang Chhouk,ដូនមាស=Daun Meas,កោះត្នោត=Koh Thnot,ព្រែកដូង=Prek Daung,អូរតាគាំ=O Ta Kam,ត្រពាំងក្រសាំង=Trapeang Krasang,ស្វាយរៀល=Svay Riel,ជើងភ្នំ=Cheung Phnom,ព្រៃខ្លា=Prey Khla,អូរចំបក់=O Chambak,កំពង់ត្របែក=Kampong Trabek,ដូងទឹក=Daung Toek,ត្នោតមួយដើម=Thnot Muoy Daem,វាលស្បូវ=Veal Sbov,បឹងត្រា=Boeng Tra,អូរក្រូច=O Krouch,ស្ទឹងសែន=Stueng Saen,ស្រែថ្មី=Srae Thmey,ព្រែកតាមាស=Prek Ta Meas,ក្រាំងចេក=Krang Chek,ដំណាក់កកោះ=Damnak Kakoh,ត្រពាំងស្នោ=Trapeang Snao';

// key | epithet km | epithet en | intro km | intro en | change km | change en | lesson km | lesson en   then the scene where the flaw costs something
export const TRAITS = `
@haste|អ្នកប្រញាប់|the Hasty|តែ {h} មានទម្លាប់អាក្រក់មួយ គឺធ្វើអ្វីៗប្រញាប់ពេក មិនដែលចាំបានឡើយ។|But {h} had one bad habit: always rushing and never waiting.|លើកនេះ {h} ដកដង្ហើមវែងៗ ហើយធ្វើម្តងមួយជំហាន ដោយមិនប្រញាប់។|This time {h} took a deep breath and went one step at a time.|ការងារដែលប្រញាប់ពេក តែងត្រូវធ្វើពីរដង។ ការអត់ធ្មត់នាំយើងទៅដល់មុន។|Rushed work is done twice. Patience arrives first.
# road|clear|funny|លឿនពេក|Too Fast|rock:.8
n|{h} មិនស្តាប់អ្នកណាឡើយ ហើយរត់ចេញទៅភ្លាមៗ ដើម្បី{g}។|{h} listened to no one and ran off at once to {g}.|h:run
n|តែរត់បានមិនទាន់ឆ្ងាយផង {h} ជំពប់ជើងដួល ហើយឥវ៉ាន់ខ្ចាត់ខ្ចាយពេញផ្លូវ។|Before getting far, {h} tripped and everything scattered across the road.|h:shock!surprised
h|អូយ! ខ្ញុំភ្លេចយករបស់សំខាន់បំផុតមកទៀត។ ត្រូវត្រឡប់ទៅវិញហើយ។|Ouch! And I forgot the most important thing. Now I have to go back.|h:sit!sad
n|ព្រោះតែចង់លឿន {h} ខាតពេលអស់មួយព្រឹក។|Trying to be quick cost {h} the whole morning.|h:walk!sad
@shy|អ្នកអៀន|the Shy|តែ {h} ជាមនុស្សអៀនណាស់ ហើយមិនហ៊ានសុំជំនួយពីអ្នកណាទេ។|But {h} was very shy and never dared to ask anyone for help.|{h} ងើបមុខឡើង ហើយនិយាយឮៗ ជាលើកដំបូង។ គ្រប់គ្នាឈប់ស្តាប់។|{h} looked up and spoke out loud for the first time. Everyone stopped to listen.|ការសុំជំនួយមិនមែនជាភាពទន់ខ្សោយទេ។ វាជាភាពក្លាហានម្យ៉ាង។|Asking for help is not weakness. It is a kind of courage.
# market|clear|sad|ពាក្យដែលនិយាយមិនចេញ|Words That Would Not Come|basket:.8
n|{h} ទៅផ្សារ ដើម្បីសួរគេអំពីរបៀប{g}។|{h} went to the market to ask how to {g}.|h:walk
h|អឺ... លោកពូ... អឺ... មិនអីទេ ខ្ញុំសួរលេងទេ។|Um... Uncle... um... never mind, it was nothing.|h:scared!scared
n|មនុស្សដើរកាត់ម្នាក់ហើយម្នាក់ទៀត តែ {h} មិនហ៊ាននិយាយសូម្បីមួយម៉ាត់។|People passed one after another, but {h} could not say a single word.|h:think!sad
n|ពេលផ្សាររាយ {h} ដើរមកវិញដៃទទេ ហើយខឹងនឹងខ្លួនឯង។|When the market closed, {h} walked home with nothing, angry at no one else.|h:walk!sad
@proud|អ្នកអួត|the Boastful|តែ {h} ចូលចិត្តអួត ហើយគិតថាខ្លួនចេះគ្រប់យ៉ាង។|But {h} loved to boast and believed there was nothing left to learn.|{h} ឱនក្បាលសុំទោស ហើយនិយាយថា «ខ្ញុំមិនចេះទេ សូមបង្រៀនខ្ញុំផង»។|{h} bowed and said, "I do not know how. Please teach me."|អ្នកដែលហ៊ានថា «ខ្ញុំមិនទាន់ចេះ» ទើបជាអ្នកដែលរៀនបានឆ្ងាយបំផុត។|Those who dare to say "I do not know yet" learn the most.
# village|clear|funny|អ្នកចេះគ្រប់យ៉ាង|The One Who Knew Everything|well:.8
h|មិនបាច់ឱ្យអ្នកណាជួយទេ! រឿង{g} ងាយដូចញ៉ាំចេក!|I need no help! To {g} is as easy as eating a banana!|h:cheer!happy
n|អ្នកភូមិឈរមើល ខណៈដែល {h} ធ្វើតាមតែចិត្តខ្លួនឯង។|The villagers watched while {h} did it all the wrong way.|h:push
n|មួយសន្ទុះក្រោយមក អ្វីៗរលំរលាយអស់ ហើយគេសើចពេញភូមិ។|A moment later everything fell apart, and the whole village laughed.|h:shock!surprised
h|ខ្ញុំ... ខ្ញុំគ្រាន់តែសាកលេងទេ!|I... I was only testing it!|h:angry!angry
@forget|អ្នកភ្លេច|the Forgetful|តែ {h} ភ្លេចភ្លាំងណាស់ សូម្បីតែស្បែកជើងក៏ពាក់ខុសគ្នាដែរ។|But {h} was so forgetful that even the sandals never matched.|{h} បើកសៀវភៅកំណត់ត្រា ហើយលើកនេះ មិនភ្លេចសូម្បីមួយចំណុច។|{h} opened the notebook and this time forgot nothing at all.|ទឹកខ្មៅស្រាលៗមួយបន្ទាត់ ចាំបានយូរជាងខួរក្បាលដ៏ឆ្លាត។|One faint line of ink remembers longer than a clever mind.
# home|clear|funny|ភ្លេចទៀតហើយ|Forgotten Again|table:.75
n|{h} រៀបចំឥវ៉ាន់ពេញមួយយប់ ដើម្បី{g}។|{h} spent all night packing in order to {g}.|h:carry
h|ចាំមើល៍... ខ្ញុំទុកវានៅឯណាហើយ? លើតុ? ក្រោមគ្រែ?|Let me see... where did I put it? On the table? Under the bed?|h:think
n|{h} រកពេញផ្ទះ ទីបំផុតរកឃើញវានៅក្នុងដៃខ្លួនឯង។|{h} searched the whole house and at last found it in one hand.|h:shock!surprised
h|អូហូ! ចាប់ពីថ្ងៃនេះ ខ្ញុំត្រូវកត់ត្រាទុកទាំងអស់!|Oh no! From today I must write everything down!|h:write
@fear|អ្នកខ្លាច|the Timid|តែ {h} ខ្លាចស្ទើរគ្រប់យ៉ាង សូម្បីតែស្រមោលខ្លួនឯង។|But {h} was afraid of almost everything, even of shadows.|ជើង {h} នៅញ័រដដែល តែលើកនេះ វាដើរទៅមុខ មិនថយក្រោយទេ។|{h}'s legs still shook, but this time they walked forward, not back.|ក្លាហានមិនមែនមានន័យថាមិនខ្លាចទេ។ វាមានន័យថា ខ្លាចក៏នៅតែដើរទៅមុខ។|Courage does not mean feeling no fear. It means walking on anyway.
# forest|wind|tense|ស្រមោលក្រោយគុម្ពោត|The Shadow in the Bushes|tree:.8
n|{h} ដើរចេញទៅតែម្នាក់ឯង ទាំងបេះដូងលោតញាប់។|{h} set out alone with a pounding heart.|h:sneak!scared
h|នរណាហ្នឹង? កុំ... កុំចូលមកជិតណា!|Who is there? Do not... do not come any closer!|h:scared!scared
n|គុម្ពោតកម្រើកម្តងទៀត ហើយ {h} រត់ត្រឡប់មកវិញភ្លាម។|The bushes moved again, and {h} ran straight back.|h:run!scared
n|ការពិត វាគ្រាន់តែជាមាន់មួយក្បាលប៉ុណ្ណោះ។ {h} អៀនខ្លួនជាខ្លាំង។|It had only been a chicken. {h} was deeply ashamed.|h:cry!sad
@stubborn|អ្នករឹងរូស|the Stubborn|តែ {h} រឹងរូសណាស់ បើសម្រេចអ្វីហើយ មិនព្រមស្តាប់អ្នកណាទេ។|But {h} was stubborn and, once decided, would listen to nobody.|{h} លែងប្រកែកទៀតហើយ។ {h} នឹកចាំពាក្យរបស់ {e} គ្រប់ម៉ាត់។|{h} no longer argued, but remembered every word {e} had said.|ដើមឫស្សីដែលចេះទោរតាមខ្យល់ មិនដែលបាក់ឡើយ។|Bamboo that bends with the wind never breaks.
# road|clear|tense|ផ្លូវខុស|The Wrong Way|sign:.8
n|មនុស្សបីនាក់ប្រាប់ {h} ថាផ្លូវនេះខុស តែ {h} នៅតែដើរទៅមុខ។|Three people told {h} this was the wrong road, but {h} walked on.|h:walk
h|ខ្ញុំដឹងហើយ! ផ្លូវនេះទេដែលត្រូវ ដើម្បី{g}!|I know! This is the right road to {g}!|h:point!angry
n|ព្រះអាទិត្យឡើងត្រង់ក្បាល ផ្លូវកាន់តែតូច ហើយទីបំផុតក៏ដាច់។|The sun climbed, the road grew narrow, and at last it simply ended.|h:think!surprised
h|មែនទែនហើយ... ផ្លូវនេះគ្មានទៅណាសោះ។|They were right... this road goes nowhere.|h:sit!sad
@lazy|អ្នកខ្ជិល|the Lazy|តែ {h} ខ្ជិលណាស់ ហើយតែងនិយាយថា «ចាំស្អែកសិន»។|But {h} was lazy and always said, "Let us do it tomorrow."|{h} ក្រោកមុនមាន់រងាវ ហើយចាប់ផ្តើមធ្វើការមុនគេបង្អស់។|{h} got up before the rooster and was the first to start working.|ថ្ងៃស្អែកមិនដែលមកដល់ទេ។ អ្វីដែលល្អ ត្រូវចាប់ផ្តើមថ្ងៃនេះ។|Tomorrow never comes. Good things have to begin today.
# home|clear|funny|ចាំស្អែកសិន|Tomorrow, Maybe|bed:.1
h|ថ្ងៃនេះក្តៅណាស់។ រឿង{g} ចាំស្អែកសិនក៏បាន។|It is too hot today. To {g} can wait until tomorrow.|h:stretch
n|{h} ដាក់ខ្លួនគេងលក់ស្កប់ស្កល់ រហូតដល់ថ្ងៃរសៀល។|{h} lay down and slept soundly until the afternoon.|h:sleep
n|ពេលភ្ញាក់ឡើង ឱកាសល្អមួយបានកន្លងផុតទៅហើយ។|On waking, a good chance had already gone by.|h:shock!surprised
h|ហេតុអ្វីគ្មានអ្នកណាដាស់ខ្ញុំ? អូ៎... ខ្ញុំខ្លួនឯងទេដែលខុស។|Why did nobody wake me? Oh... this one is my own fault.|h:think!sad
@giveup|អ្នកងាយចុះចាញ់|the Easily Beaten|តែ {h} ងាយអស់សង្ឃឹមណាស់ ជួបការលំបាកបន្តិច ក៏ចង់ឈប់។|But {h} lost hope easily and wanted to quit at the first difficulty.|{h} ដួលម្តងទៀត តែលើកនេះ ក្រោកឡើងវិញភ្លាម ដោយស្នាមញញឹម។|{h} fell once more, but this time stood up at once with a smile.|ដួលប្រាំពីរដង ក្រោកប្រាំបីដង។ អ្នកឈ្នះគឺអ្នកដែលមិនឈប់។|Fall seven times, rise eight. The winner is the one who does not stop.
# field|clear|sad|សាកម្តងក៏ឈប់|One Try and Done|rock:.75
n|{h} សាកល្បងរកវិធី{g} តែវាមិនបានផលទេ។|{h} tried to find a way to {g}, but it did not work.|h:push
h|ឃើញទេ? ខ្ញុំដឹងតាំងពីដើមហើយ ថាខ្ញុំធ្វើមិនកើត។|You see? I knew from the start that I could not do it.|h:cry!sad
n|{h} គប់ឧបករណ៍ចោល ហើយអង្គុយស្ងៀមនៅកណ្តាលវាល។|{h} threw down the tools and sat still in the middle of the field.|h:sit!sad
n|នៅមុខ {h} ស្រមោចតូចមួយដឹកគ្រាប់បាយធំជាងខ្លួន ដួលហើយក្រោក ដួលហើយក្រោក។|In front of {h}, a tiny ant carried a grain bigger than itself, falling and rising, again and again.|h:think!surprised
@stingy|អ្នកកំណាញ់|the Stingy|តែ {h} កំណាញ់ណាស់ មានអ្វីក៏លាក់ទុក មិនដែលចែកឱ្យអ្នកណាទេ។|But {h} was stingy, hid everything and never shared.|{h} បើកថង់របស់ខ្លួន ហើយចែករបស់ទាំងអស់ឱ្យគ្រប់គ្នា ជាលើកដំបូង។|For the first time {h} opened the bag and shared everything in it.|ដៃដែលក្តាប់ ទទួលអ្វីមិនបានទេ។ មានតែដៃដែលលា ទើបមានអ្នកហុចឱ្យ។|A closed fist can receive nothing. Only an open hand is given more.
# village|clear|funny|នំមួយកញ្ចប់|One Packet of Cakes|basket:.8
n|{h} លួចញ៉ាំនំតែម្នាក់ឯង នៅក្រោយដើមឈើ ខណៈដែលក្មេងៗអង្គុយមើល។|{h} ate cakes alone behind a tree while the children sat watching.|h:eat
h|គ្មាននំទេ! នេះ... នេះជាថ្នាំ! ល្វីងណាស់!|There are no cakes! This is... medicine! Very bitter!|h:shock!scared
n|ពេល {h} ត្រូវការគេជួយ{g} គ្មាននរណាក្រោកឡើងសូម្បីម្នាក់។|When {h} needed help to {g}, not one person stood up.|h:wave!sad
h|ម្តេចក៏គ្មានអ្នកណាជួយខ្ញុំ? អូ៎... ខ្ញុំក៏មិនដែលជួយអ្នកណាដែរ។|Why will nobody help me? Oh... I have never helped anyone either.|h:think!sad
@temper|អ្នកឆាប់ខឹង|the Hot-Tempered|តែ {h} ឆាប់ខឹងណាស់ រឿងតូចប៉ុនគ្រាប់ល្ង ក៏ផ្ទុះដូចផ្គរ។|But {h} had a hot temper and thundered over things as small as a sesame seed.|{h} រាប់ក្នុងចិត្តពីមួយដល់ដប់ ហើយកំហឹងក៏រលាយទៅតាមខ្យល់។|{h} counted silently to ten, and the anger drifted away on the wind.|កំហឹងដូចរងើកភ្លើងក្នុងដៃ។ អ្នកដែលកាន់វា ឈឺមុនគេ។|Anger is a burning coal in the hand. It hurts the holder first.
# market|clear|tense|ផ្ទុះដូចផ្គរ|Like Thunder|jar:.8
n|នៅផ្សារ មានគេជាន់ជើង {h} បន្តិច ហើយ {h} ស្រែកឮពេញផ្សារ។|At the market someone stepped on {h}'s foot, and {h} shouted for the whole market to hear.|h:angry!angry
h|អ្នកណាជាន់ជើងខ្ញុំ? ចេញមកនេះ!|Who stepped on my foot? Come out here!|h:point!angry
n|អ្នកដែលជាន់ជើង គឺជាមនុស្សតែម្នាក់ ដែលដឹងវិធី{g}។ គាត់ដើរចេញទៅបាត់។|It was the one person who knew how to {g}, and that person simply walked away.|h:shock!surprised
h|ខ្ញុំទើបតែស្រែកដេញជំនួយរបស់ខ្លួនឯង។|I have just shouted away my own help.|h:sit!sad`;

// How the friend comes into the story.
export const MEETINGS = `
# road|clear|happy|មិត្តតាមផ្លូវ|A Friend on the Road|tree:.85
n|នៅតាមផ្លូវ {h} ជួប {f} ដែលកំពុងជួសជុលរបង។|On the road {h} met {f}, who was mending a fence.|h:walk f:hammer
f|{h}! មុខឯងដូចមេឃជិតភ្លៀងអញ្ចឹង។ មានរឿងអី?|{h}! Your face looks like a rain cloud. What is wrong?|f:talk
h|ខ្ញុំត្រូវតែ{g} តែខ្ញុំមិនដឹងចាប់ផ្តើមពីណាទេ។|I have to {g}, but I do not know where to begin.|h:think!sad
f|ម្នាក់ឯងពិបាក ពីរនាក់ងាយ។ ទៅ! ខ្ញុំទៅជាមួយឯង!|Alone it is hard, together it is easy. Come on! I am going with you!|f:cheer!happy
# river|clear|calm|មិត្តនៅមាត់ទន្លេ|A Friend by the River|boat:.9
n|{f} កំពុងស្ទូចត្រីនៅមាត់ទឹក ពេល {h} ដើរមកទាំងស្រងូតស្រងាត់។|{f} was fishing at the water's edge when {h} came by looking lost.|f:fish h:walk
f|ស៊ឺត! ឯងធ្វើឱ្យត្រីខ្ញុំភ័យអស់ហើយ។ អង្គុយមក ប្រាប់ខ្ញុំមើល៍។|Shh! You are scaring my fish. Sit down and tell me about it.|f:fish h:sit
n|{h} រៀបរាប់គ្រប់យ៉ាង ហើយ {f} ស្តាប់ដោយមិនកាត់សម្តី។|{h} told the whole story, and {f} listened without a word.|h:talk!sad f:idle
f|{yf} ខ្ញុំជួយ! ត្រីចាំបាន តែមិត្តចាំមិនបានទេ។|Yes, I will help! Fish can wait, but a friend cannot.|f:point!happy
# market|clear|funny|ជួបគ្នានៅផ្សារ|Bumping Into Each Other|basket:.85
n|នៅក្នុងផ្សារ {h} ដើរបុកនរណាម្នាក់ ហើយផ្លែក្រូចរមៀលពេញដី។|In the market {h} bumped into someone and oranges rolled everywhere.|h:shock!surprised f:shock!surprised
f|ក្រូចខ្ញុំ! អូ៎ {h} សោះ! បុកមិត្តចាស់ឥឡូវ ត្រូវជួយរើសផងណា។|My oranges! Oh, it is you, {h}! You hit an old friend, so help me pick them up.|f:laugh!happy h:pick
h|សុំទោស {f}! ខ្ញុំកំពុងគិតពីរឿង{g}។|Sorry, {f}! My mind was on how to {g}.|h:sampeah f:pick
f|អញ្ចឹងជួយគ្នាទៅវិញទៅមក។ ឯងរើសក្រូច ខ្ញុំជួយឯង!|Then let us trade. You pick up oranges, and I will help you!|f:nod!happy
# school|clear|happy|មិត្តរួមថ្នាក់|An Old Classmate|books:.85
n|{f} កំពុងអានសៀវភៅក្បែរសាលា ពេលឃើញ {h} ដើរទៅដើរមក។|{f} was reading near the school and saw {h} pacing up and down.|f:read h:walk
f|ឯងដើរវិលដប់ជុំហើយ {h}។ ដីខូចអស់ហើយណា!|That is ten rounds already, {h}. You will wear out the ground!|f:laugh!happy h:idle
h|ខ្ញុំរកវិធី{g} មិនឃើញសោះ។|I cannot find any way to {g}.|h:think!sad
f|ក្នុងសៀវភៅមានរឿងច្រើនណាស់ តែគ្មានរឿងណាដែលតួឯកធ្វើតែម្នាក់ឯងទេ។ មក!|Books hold many stories, but in none of them does the hero act alone. Come!|f:point!happy h:nod
# garden|wind|happy|ខ្លែងដែលធ្លាក់|The Fallen Kite|flowers:.85
n|ខ្លែងមួយធ្លាក់ពីលើមេឃ មកចំមុខ {h}។|A kite dropped out of the sky right in front of {h}.|h:shock!surprised
f|សុំទោស! ខ្លែងខ្ញុំវាមិនស្តាប់បង្គាប់ទេ។ អូ៎ {h} មែនទេ?|Sorry! My kite never obeys. Oh, is that you, {h}?|f:run
h|{f}! ឯងមកចំពេលណាស់។ ខ្ញុំត្រូវការមនុស្សម្នាក់ជួយ{g}។|{f}! You came just in time. I need someone to help me {g}.|h:wave!happy
f|ខ្លែងនេះនាំខ្ញុំមករកឯង។ ប្រហែលជាវាឆ្លាតជាងខ្ញុំទៅទៀត!|So the kite led me to you. Perhaps it is smarter than I am!|f:laugh!happy`;

// The elder's scene; the line marked CLUE is replaced by what the plot needs.
export const ELDERS = `
# village|clear|calm|ដំបូន្មានក្រោមដើមឈើ|Advice Under the Tree|tree:.9
n|{h} និង {f} ទៅរក {e} ដែលកំពុងអង្គុយលើកៅអីចាស់មួយ។|{h} and {f} went to see {e}, resting on an old chair.|h:walk f:walk e:sit
h|ជម្រាបសួរ{ep}! ពួកយើងចង់{g}។ តើត្រូវធ្វើយ៉ាងណា?|Hello, {ep}! We want to {g}. What should we do?|h:sampeah
CLUE
e|ចាំទុកណា ចៅៗ។ ចម្លើយល្អ តែងលាក់ខ្លួននៅក្បែរយើងជានិច្ច។|Remember, children. A good answer always hides close by.|e:nod
# home|rain|calm|ទឹកតែក្តៅមួយពែង|A Cup of Hot Tea|table:.8
n|ភ្លៀងធ្លាក់រលឹម {e} ហៅ {h} និង {f} ឱ្យចូលផឹកទឹកតែ។|A light rain fell, and {e} called {h} and {f} in for tea.|e:wave h:sit f:sit
e|ផឹកសិន រួចចាំគិត។ ក្បាលក្តៅ គិតអ្វីក៏មិនចេញដែរ។|Drink first, think later. A hot head finds no answers.|e:drink
h|{ep} ពួកយើងពិតជាត្រូវ{g} តែអស់វិធីហើយ។|{ep}, we really must {g}, but we have run out of ideas.|h:talk!sad
CLUE
f|អូ៎! ហេតុអ្វីពួកយើងមិនគិតដល់សោះ?|Oh! Why did we not think of that?|f:shock!surprised
# ruins|clear|calm|អ្នកបោសប្រាសាទ|The Temple Sweeper|rock:.85
n|នៅមុខប្រាសាទចាស់ {e} កំពុងបោសស្លឹកឈើយឺតៗ។|In front of the old temple {e} was slowly sweeping leaves.|e:sweep
f|{ep} ស្លឹកឈើជ្រុះរាល់ថ្ងៃ ម៉េចក៏{ep}នៅតែបោស?|{ep}, the leaves fall every day. Why do you keep sweeping?|f:talk h:walk
e|ព្រោះរាល់ថ្ងៃ មានអ្នកថ្មីដើរមកទីនេះ ដូចចៅឯងអញ្ចឹង។|Because every day someone new walks here, just like you.|e:laugh!happy
CLUE
h|អរគុណ{ep}! ខ្ញុំយល់ហើយ។|Thank you, {ep}! Now I understand.|h:sampeah!happy
# garden|clear|happy|ចម្លើយក្នុងសួន|An Answer in the Garden|basket:.85
n|{e} កំពុងបេះបន្លែ ហើយឱ្យកញ្ច្រែងមួយម្នាក់ទៅ {h} និង {f}។|{e} was picking vegetables and gave {h} and {f} a basket each.|e:pick h:carry f:carry
e|ជួយបេះសិន។ អ្នកដែលចង់បានចម្លើយ ត្រូវចេះប្រឡាក់ដៃ។|Help me pick first. Those who want answers must get their hands dirty.|e:talk
n|ធ្វើការរួច {e} អង្គុយចុះ ហើយនិយាយយឺតៗ។|When the work was done, {e} sat down and spoke slowly.|e:sit h:idle f:idle
CLUE
# river|wind|calm|រឿងចាស់នៅមាត់ទឹក|An Old Tale by the Water|boat:.9
n|{e} កំពុងជួសជុលទូកចាស់ ពេលអ្នកទាំងពីរមកដល់។|{e} was repairing an old boat when the two arrived.|e:hammer h:walk f:walk
e|កាល{ep}នៅក្មេង {ep}ក៏ធ្លាប់ជួបរឿងដូចចៅដែរ។|When I was young, I met the same kind of trouble as you.|e:talk
h|ចុះ{ep}ធ្វើម៉េច?|And what did you do, {ep}?|h:think
CLUE
e|ទៅចុះ។ ទឹកហូរមិនដែលចាំអ្នកណាទេ។|Go now. The river waits for nobody.|e:point`;

// Obstacles on the way. `!old` = not for tales of long ago.
export const TRIALS = `
@bridge
# river|rain|tense|ស្ពានដែលបាក់|The Broken Bridge|brokenbridge:.75
n|ដើរមកដល់អូរ ស្ពានឈើបានបាក់ ហើយទឹកហូរយ៉ាងខ្លាំង។|At the stream the wooden bridge was broken and the water ran fast.|h:shock!surprised f:shock!surprised
f|ជ្រៅណាស់! តើយើងត្រូវត្រឡប់ទៅវិញទេ?|It is deep! Do we have to turn back?|f:scared!scared
h|នៅមានឫស្សីនៅក្បែរនេះ។ យើងចងវាធ្វើក្បូន!|There is bamboo close by. Let us tie it into a raft!|h:point
n|ពួកគេកាប់ឫស្សី ចងខ្សែ ហើយឆ្លងអូរដោយសុវត្ថិភាព។|They cut bamboo, tied the ropes and crossed safely.|h:hammer f:push
@storm
# cave|storm|tense|ជ្រកព្យុះ|Shelter from the Storm|fire:.1
n|ស្រាប់តែមេឃងងឹត ព្យុះបោកមក ពួកគេរត់ចូលជ្រកក្នុងរូងភ្នំ។|Suddenly the sky went dark, and they ran into a cave to escape the storm.|h:run f:run
f|ខ្ញុំរងាណាស់។ ចុះបើព្យុះមិនឈប់?|I am so cold. What if it never stops?|f:scared!scared
h|អង្គុយជិតភ្លើងមក។ ព្យុះណាក៏មានពេលចប់ដែរ។|Sit closer to the fire. Every storm comes to an end.|h:sit f:sit
n|ពួកគេចែកបាយមួយកញ្ចប់គ្នាញ៉ាំ ហើយវាឆ្ងាញ់ជាងបាយណាទាំងអស់។|They shared one packet of rice, and it tasted better than any other meal.|h:eat f:eat
@dog
# road|clear|calm|ឆ្កែជើងឈឺ|The Limping Dog|dog:.15
n|នៅកណ្តាលផ្លូវ មានឆ្កែមួយក្បាលដេកថ្ងូរ ព្រោះមុតបន្លា។|In the middle of the road lay a dog, whining with a thorn in its paw.|h:walk f:walk
f|យើងប្រញាប់ណាស់ {h}។ តែ... មើលភ្នែកវាទៅ។|We are in a hurry, {h}. But... look at those eyes.|f:kneel!sad
h|ឈប់មួយភ្លែតទៅ។ គ្មានអ្នកណាដើរទៅមុខបាន ទាំងឈឺជើងទេ។|Let us stop a moment. Nobody can walk on with a hurting foot.|h:kneel
n|ឆ្កែលិទ្ធដៃ {h} ហើយដើរតាមពួកគេ រហូតដល់ផុតផ្លូវព្រៃ។|The dog licked {h}'s hand and guarded them to the end of the forest road.|h:feed!happy f:clap!happy
@child
# market|clear|tense|ក្មេងវង្វេង|The Lost Child|basket:.85
n|ក្នុងផ្សារមានក្មេងម្នាក់យំរកម្តាយ តែគ្មានអ្នកណាឈប់សួរទេ។|In the market a child was crying for its mother, but nobody stopped.|h:walk f:walk
h|កុំយំអី។ យើងនឹងរកម៉ែឱ្យឃើញ។ ម៉ែពាក់អាវពណ៌អ្វី?|Do not cry. We will find your mother. What colour is her shirt?|h:kneel
n|{f} ស្រែកហៅពេញផ្សារ រហូតដល់ម្តាយរត់មកឱបកូន។|{f} called all over the market until the mother came running.|f:wave h:point
n|ម្តាយនោះអរគុណទាំងទឹកភ្នែក ហើយប្រាប់ផ្លូវកាត់មួយដល់ពួកគេ។|In tears of thanks, she showed them a shortcut.|h:sampeah!happy f:cheer!happy
@quarrel
# forest|wind|sad|ឈ្លោះគ្នា|A Quarrel|tree:.85
f|ខ្ញុំប្រាប់ហើយថាត្រូវទៅខាងឆ្វេង! ឯងមិនដែលស្តាប់ខ្ញុំសោះ!|I told you to go left! You never listen to me!|f:angry!angry h:idle
h|ចុះអ្នកណានាំខុសកាលពីម្សិល? អញ្ចឹងបែកគ្នាដើរទៅ!|And who led us wrong yesterday? Fine, let us go separately!|h:angry!angry
n|ម្នាក់ទៅឆ្វេង ម្នាក់ទៅស្តាំ តែគ្មានអ្នកណាសប្បាយចិត្តទេ។|One went left, one went right, and neither felt happy.|h:walk!sad f:walk!sad
h|{f}! ខ្ញុំសុំទោស។ គ្មានឯង ផ្លូវណាក៏វែងដែរ។|{f}! I am sorry. Without you every road is long.|h:run!sad f:idle
f|ខ្ញុំក៏សុំទោសដែរ។ មក យើងទៅផ្លូវកណ្តាល!|I am sorry too. Come, let us take the middle road!|f:laugh!happy
@bike!old
# road|clear|funny|ម៉ូតូរលត់ម៉ាស៊ីន|The Stalled Motorbike|
n|{h} ឌុប {f} ដោយម៉ូតូចាស់មួយ ឆ្លងកាត់វាលស្រែ។|{h} rode an old motorbike past the rice fields with {f} on the back.|h:motorbike f:ride
f|លឿនបន្តិចទៅ! អណ្តើកវ៉ាយើងហើយ!|Faster! A turtle is overtaking us!|f:talk!happy
h|វាកំពុងប្រឹងអស់ពីសមត្ថភាពហើយ! កុំប្រមាថវា!|It is doing its very best! Do not insult it!|h:talk
n|និយាយមិនទាន់ចប់ផង ម៉ូតូក៏រលត់ ហើយអ្នកទាំងពីររុញវាទាំងសើច។|Before the words were out, the engine died, and the two pushed it along, laughing.|h:push f:push
@night
# forest@night|clear|calm|ផ្លូវអំពិលអំពែក|The Firefly Path|lamp:-.9
n|យប់មកដល់ ហើយចង្កៀងអស់ប្រេង នៅកណ្តាលព្រៃ។|Night came, and deep in the forest the lamp ran out of oil.|h:lantern f:walk
f|ងងឹតឈឹង។ ខ្ញុំមើលមិនឃើញសូម្បីដៃខ្លួនឯង។|It is pitch dark. I cannot even see my own hand.|f:scared!scared
h|មើលណ៎! អំពិលអំពែករាប់រយកំពុងបំភ្លឺផ្លូវឱ្យយើង!|Look! Hundreds of fireflies are lighting the way for us!|h:point!surprised
n|ពួកគេដើរតាមពន្លឺតូចៗ រហូតចេញផុតព្រៃ។|They followed the tiny lights all the way out of the trees.|h:walk!happy f:walk!happy
@work
# field|clear|happy|ធ្វើការដូរបាយ|Work for a Meal|sack:.85
n|អស់ស្បៀងហើយ {h} និង {f} សុំធ្វើការដូរបាយមួយពេល។|With no food left, {h} and {f} asked to work in exchange for a meal.|h:sampeah f:sampeah
n|ពួកគេច្រូតស្រូវជួយម្ចាស់ស្រែ ក្រោមកំដៅថ្ងៃដ៏ខ្លាំង។|They harvested rice for the owner under the burning sun.|h:harvest f:harvest
f|ចង្កេះខ្ញុំ! ឥឡូវខ្ញុំដឹងហើយថាបាយមួយចានមានតម្លៃប៉ុនណា។|My back! Now I know what one plate of rice is worth.|f:stretch
n|ម្ចាស់ស្រែមិនត្រឹមតែឱ្យបាយទេ គាត់ថែមទាំងឱ្យដំបូន្មានល្អមួយទៀតផង។|The owner gave them not only a meal but a piece of good advice as well.|h:eat!happy f:eat!happy
@climb
# mountain|wind|epic|ផ្លូវឡើងភ្នំ|The Steep Path|rock:.8
n|ផ្លូវកាត់ភ្នំចោត ហើយថ្មរអិលរាល់ជំហាន។|The way led over a steep hill, and the stones slid at every step.|h:climb f:walk
f|ទៅមុនចុះ! ជើងខ្ញុំលែងស្តាប់បង្គាប់ហើយ។|You go ahead! My legs no longer obey me.|f:sit!sad
h|ទៅជាមួយគ្នា ឬមិនទៅទាំងអស់គ្នា។ ចាប់ដៃខ្ញុំមក!|We go together or not at all. Take my hand!|h:give f:idle
n|ពេលដល់កំពូល ខ្យល់បក់ត្រជាក់ ហើយពួកគេឃើញផ្លូវទាំងមូលនៅខាងក្រោម។|At the top a cool wind blew, and they could see the whole road below.|h:cheer!happy f:cheer!happy
@stranger
# bridge|fog|calm|មនុស្សចម្លែកលើស្ពាន|The Stranger on the Bridge|
n|ក្នុងអ័ព្ទ ពួកគេឮសំឡេងខ្លុយ លន្លង់លន្លោចពីលើស្ពាន។|Through the fog they heard a flute, soft and sad, from the bridge.|h:walk f:walk
h|ភ្លេងពីរោះណាស់ តែហេតុអ្វីស្តាប់ទៅដូចជាយំ?|Such beautiful music, but why does it sound like weeping?|h:think f:idle
n|អ្នកផ្លុំខ្លុយប្រាប់ថា គាត់ធ្លាប់ចុះចាញ់ម្តង ហើយស្តាយក្រោយរហូតមកដល់ថ្ងៃនេះ។|The player said he had once given up and had regretted it to this day.|h:idle!sad f:idle!sad
h|អញ្ចឹងពួកយើងនឹងមិនឈប់ទេ។ អរគុណដែលប្រាប់!|Then we will not stop. Thank you for telling us!|h:nod
@ferry
# river|clear|happy|ទូកចាស់មួយ|The Old Rowing Boat|
n|មានតែទូកចាស់មួយប៉ុណ្ណោះ ដែលអាចនាំពួកគេទៅត្រើយម្ខាង។|There was only one old boat to carry them to the other bank.|h:row f:ride
f|{h}! ទឹកចូលទូកហើយ! ខ្ញុំបាចចេញមិនទាន់ទេ!|{h}! Water is coming in! I cannot bail fast enough!|f:talk!scared
h|បាចតែម្តងទៅ! ខ្ញុំចែវឱ្យលឿន! មួយ ពីរ មួយ ពីរ!|Keep bailing! I will row faster! One, two, one, two!|h:talk
n|ទូកទៅដល់ត្រើយ ទើបលិចបន្តិចម្តងៗ ដូចជាវាបានធ្វើការងាររបស់វាចប់ហើយ។|The boat reached the bank and only then sank gently, as if its work was done.|h:row!happy f:ride!happy
@thief
# town|clear|tense|ថង់ដែលបាត់|The Missing Bag|sack:.85
f|{h}! ថង់យើងបាត់ហើយ! អាហារ លុយ អ្វីៗនៅក្នុងនោះទាំងអស់!|{h}! Our bag is gone! The food, the money, everything was in it!|f:shock!scared h:idle
n|ពួកគេរកពេញផ្លូវ ហើយឃើញក្មេងកំព្រាម្នាក់កំពុងញ៉ាំនំពីក្នុងថង់។|They searched the streets and found an orphan eating the cakes from the bag.|h:run f:run
h|កុំរត់អី។ បើឃ្លាន ញ៉ាំឱ្យឆ្អែតសិនចុះ។|Do not run. If you are hungry, eat until you are full.|h:kneel f:idle
n|ក្មេងនោះប្រគល់ថង់មកវិញ ហើយប្រាប់ព័ត៌មានសំខាន់មួយ ដែលគ្មានអ្នកណាដឹង។|The child gave the bag back, and with it a piece of news nobody else knew.|h:nod!happy f:nod!happy
@sleepless
# festival@night|clear|happy|យប់បុណ្យ|Festival Night|drum:.85
n|តាមផ្លូវ មានភូមិមួយកំពុងធ្វើបុណ្យ ហើយគេហៅពួកគេចូលរួម។|On the way a village was holding a festival and called them in.|h:walk f:walk
f|យើងគ្មានពេលទេ! តែ... មួយបទប៉ុណ្ណោះ មិនអីទេមើលទៅ!|We have no time! But... just one song cannot hurt!|f:dance!happy
n|{h} វាយស្គរ {f} រាំ ហើយទុក្ខព្រួយទាំងអស់ហាក់ដូចជាស្រាល។|{h} played the drum, {f} danced, and all their worries felt lighter.|h:drum f:dance
h|ឥឡូវខ្ញុំមានកម្លាំងឡើងវិញហើយ។ ទៅ! រឿង{g} កំពុងរង់ចាំយើង។|Now I have my strength back. Come! We still have to {g}.|h:cheer!happy`;

// Dark hours before the end. DOUBT is spoken by the hero.
export const NIGHTS = `
# home@night|rain|sad|យប់ដែលវែងបំផុត|The Longest Night|lamp:.8
n|យប់នោះ {h} គេងមិនលក់ ហើយស្តាប់សំឡេងភ្លៀងលើដំបូល។|That night {h} could not sleep and listened to the rain on the roof.|h:sit!sad
h|បើខ្ញុំមិនអាច{g}ទេ តើអ្នកទាំងអស់គ្នានឹងទៅជាយ៉ាងណា?|If I cannot {g}, what will become of everyone?|h:think!sad
n|នៅក្រោមពន្លឺចង្កៀង {h} សរសេរពាក្យមួយឃ្លា៖ «ស្អែកសាកម្តងទៀត»។|By lamplight {h} wrote one line: "Tomorrow, try again."|h:write
# river@night|clear|sad|ព្រះច័ន្ទក្នុងទឹក|The Moon in the Water|rock:.85
n|{h} អង្គុយតែម្នាក់ឯងនៅមាត់ទឹក មើលស្រមោលព្រះច័ន្ទ។|{h} sat alone by the water, watching the moon's reflection.|h:sit!sad
f|ខ្ញុំដឹងថាឯងនៅទីនេះ។ ខ្ញុំយកចំណីមកឱ្យ។|I knew you would be here. I brought you something to eat.|f:walk
h|{f} បើខ្ញុំធ្វើមិនបាន ឯងនៅតែជាមិត្តខ្ញុំទេ?|{f}, if I fail, will you still be my friend?|h:talk!sad
f|ខ្ញុំជាមិត្តឯង មិនមែនជាមិត្តរបស់ជ័យជំនះទេ។|I am your friend, not the friend of your victories.|f:nod!happy
# field@night|wind|sad|ក្រោមផ្កាយ|Under the Stars|
n|ផ្កាយពេញមេឃ តែ {h} មើលឃើញតែដីនៅក្រោមជើង។|The sky was full of stars, but {h} saw only the ground.|h:walk!sad
e|ចៅឯងមើលខុសកន្លែងហើយ។ ងើបមុខឡើងមើល៍។|You are looking the wrong way, child. Lift your head.|e:walk
h|{ep} ខ្ញុំនឿយណាស់។ ខ្ញុំខ្លាចថាខ្ញុំ{g}មិនបាន។|{ep}, I am so tired. I am afraid I will never {g}.|h:cry!sad
e|ផ្កាយភ្លឺបំផុតនៅពេលមេឃងងឹតបំផុត។ សម្រាកសិន ស្អែកបន្តទៀត។|Stars shine brightest when the sky is darkest. Rest now and go on tomorrow.|e:point
# cave@night|clear|sad|ភ្លើងដែលជិតរលត់|The Dying Fire|fire:.1
n|ភ្លើងតូចមួយជិតរលត់ ហើយគ្មានអ្នកណានិយាយអ្វីទេ។|The little fire was almost out, and nobody spoke.|h:sit!sad f:sit!sad
f|ឯងចាំទេ កាលនៅតូច ឯងធ្លាប់ថា យើងនឹងមិនបោះបង់គ្នាឡើយ?|Do you remember? When we were small you said we would never give up on each other.|f:talk
h|ខ្ញុំចាំ។ ខ្ញុំគ្រាន់តែត្រូវការឮវាម្តងទៀត។|I remember. I only needed to hear it once more.|h:nod!happy
n|{h} ដាក់អុសថ្មីមួយដុំ ហើយភ្លើងក៏ឆេះភ្លឺឡើងវិញ។|{h} laid on a fresh log, and the fire blazed up again.|h:kneel f:clap!happy
# forest@night|clear|sad|ភ្លើងជំរំ|The Campfire|fire:.1
n|ពួកគេបោះជំរំក្នុងព្រៃ តែ {h} មិនញ៉ាំអ្វីសោះ។|They made camp in the forest, but {h} would not eat a thing.|h:sit!sad f:eat
f|ញ៉ាំបន្តិចទៅ។ តួឯកដែលឃ្លាន មិនដែលឈ្នះទេ។|Eat a little. A hungry hero never wins.|f:give
h|បើយើងត្រឡប់ទៅវិញឥឡូវ គ្មានអ្នកណាបន្ទោសយើងទេ មែនទេ?|If we turned back now, nobody would blame us, would they?|h:think!sad
f|គ្មានទេ។ តែឯងនឹងស្តាយក្រោយពេញមួយជីវិត។ ស្អែក យើងទៅបន្ត។|Nobody. But you would regret it all your life. Tomorrow we go on.|f:nod h:eat`;

// The turn just before the solution.
export const TURNS = `
# village@dawn|clear|tense|ពាក្យចចាមអារ៉ាម|The Rumour|sign:.85
n|ព្រឹកឡើង ពាក្យចចាមអារ៉ាមរាលពេញភូមិថា {h} បានចុះចាញ់ហើយ។|By morning a rumour had spread that {h} had given up.|h:walk f:walk
f|គេនិយាយថាយើងនឹងបរាជ័យ! ខ្ញុំខឹងណាស់!|They say we are going to fail! I am so angry!|f:angry!angry
h|ទុកឱ្យគេនិយាយទៅ។ ដៃយើងនឹងឆ្លើយជំនួសមាត់។|Let them talk. Our hands will answer for us.|h:nod
# home|clear|tense|{e} ឈឺ|{e} Falls Ill|bed:.1
n|ដំណឹងមួយមកដល់ភ្លាមៗ៖ {e} ឈឺដេកលើគ្រែ។|Sudden news arrived: {e} was ill in bed.|e:sleep h:run f:run
h|{ep}! សូមសម្រាកឱ្យច្រើន។ ខ្ញុំនៅទីនេះហើយ។|{ep}! Please rest. I am here.|h:kneel!sad
e|កុំព្រួយពី{ep}។ ទៅបញ្ចប់អ្វីដែលចៅបានចាប់ផ្តើម។ ធ្វើបែបនោះ {ep}នឹងឆាប់ជា។|Do not worry about me. Go and finish what you started. That will make me well.|e:talk
n|{h} កាន់ដៃ {e} ហើយសន្យាថានឹង{g}ឱ្យបាន។|{h} held {e}'s hand and promised to {g}.|h:kneel f:idle!sad
# road|clear|tense|ពេលសល់តែមួយថ្ងៃ|One Day Left|
n|នៅសល់តែមួយថ្ងៃទៀតប៉ុណ្ណោះ តែអ្វីៗនៅសល់ច្រើនណាស់។|Only one day was left, and there was still so much to do.|h:run f:run
f|យើងមិនទាន់ទេ {h}! មិនអាចទាន់ទេ!|We will not make it, {h}! It is impossible!|f:scared!scared
h|បើយើងឈប់ ទើបមិនទាន់ពិតៗ។ មួយជំហានទៀត មួយជំហានទៀត!|It is only impossible if we stop. One more step, one more step!|h:run
# market|clear|epic|អ្នកភូមិមកជួយ|Everyone Comes to Help|cart:.9
n|ពេលដែល {h} ស្មានថានៅម្នាក់ឯង អ្នកភូមិម្នាក់ម្តងៗដើរចេញមក។|Just when {h} felt alone, the villagers came out one by one.|h:idle!sad
f|មើលណ៎! អ្នកដែលយើងធ្លាប់ជួយ ពួកគេមកទាំងអស់!|Look! Everyone we ever helped, they have all come!|f:run!happy
h|អរគុណ! អរគុណទាំងអស់គ្នា! ឥឡូវយើងធ្វើបានហើយ!|Thank you! Thank you all! Now we can do it!|h:sampeah!happy f:cheer!happy
# road|clear|happy|សំបុត្រពីផ្ទះ|A Letter from Home|tree:.85
n|អ្នកដំណើរម្នាក់ហុចសំបុត្រតូចមួយពី {e} មកឱ្យពួកគេ។|A traveller handed them a small letter from {e}.|h:read f:idle
h|{ep}សរសេរថា ផ្ទះនៅរង់ចាំយើងជានិច្ច តែកុំបោះបង់ពាក់កណ្តាលផ្លូវ។|It says that home is always waiting for us, but we must not give up halfway.|h:read!happy
f|ខ្ញុំធុំក្លិនសម្លម្ជូរ ចេញពីសំបុត្រនេះ!|I can smell sour soup on this letter!|f:laugh!happy
h|អញ្ចឹងធ្វើឱ្យចប់ ហើយយើងទៅញ៉ាំសម្លនោះជាមួយគ្នា!|Then let us finish this and go home to that soup together!|h:cheer!happy
# mountain|fog|tense|បាត់គ្នាក្នុងអ័ព្ទ|Lost in the Fog|rock:.85
n|អ័ព្ទធ្លាក់ក្រាស់ភ្លាមៗ ហើយ {h} រក {f} មិនឃើញ។|Thick fog fell all at once, and {h} could not find {f}.|h:walk!scared
h|{f}! ឯងនៅឯណា? ឆ្លើយខ្ញុំមក!|{f}! Where are you? Answer me!|h:wave!scared
f|ខ្ញុំនៅទីនេះ! ដើរតាមសំឡេងខ្ញុំមក!|I am here! Follow my voice!|f:wave
n|ពួកគេចាប់ដៃគ្នាយ៉ាងណែន ហើយដើរទៅមុខ រហូតអ័ព្ទរសាយ។|They held hands tightly and walked on until the fog cleared.|h:walk!happy f:walk!happy`;

// After the solution. RESULT is told by the plot, LESSON by the elder.
export const ENDINGS = `
# village@day|clear|happy|ថ្ងៃដែលភូមិញញឹម|The Day the Village Smiled|flowers:.85
RESULT
f|ឃើញទេ {h}! ខ្ញុំប្រាប់ហើយថាយើងធ្វើបាន!|You see, {h}! I told you we could do it!|f:cheer!happy h:laugh!happy
LESSON
n|នៅយប់បុណ្យ ភូមិ{v}ភ្លឺដោយចង្កៀង និងសំឡេងសើច ហើយ {h} ញញឹមទៅរកផ្លូវថ្មីនៅខាងមុខ។|On the night of the feast {v} glowed with lamps and laughter, and {h} smiled at the new road ahead.|h:wave!happy f:dance!happy e:clap!happy
# festival|clear|happy|ពិធីអបអរ|The Celebration|drum:.85
RESULT
n|គេវាយស្គរ គេរាំ ហើយក្មេងៗស្រែកហៅឈ្មោះ {h}។|Drums were played, people danced, and the children called out {h}'s name.|h:drum!happy f:dance!happy e:clap!happy
h|កុំហៅតែឈ្មោះខ្ញុំ។ បើគ្មាន {f} និង {e} ខ្ញុំធ្វើមិនបានទេ។|Do not call only my name. Without {f} and {e} I could never have done it.|h:point!happy
LESSON
# field@dusk|clear|calm|ពេលថ្ងៃលិច|At Sunset|tree:.85
RESULT
h|{f} បើមានរឿងលំបាកទៀត ឯងនៅតែទៅជាមួយខ្ញុំទេ?|{f}, if trouble comes again, will you still come with me?|h:talk f:idle
f|{yf}! តែលើកក្រោយ កុំភ្លេចយកនំឱ្យច្រើនជាងនេះ!|Yes! But next time, bring more cakes!|f:laugh!happy h:laugh!happy
LESSON
# home@dusk|clear|calm|អាហារជុំគ្នា|A Meal Together|table:.1
RESULT
n|ល្ងាចមួយ គ្រប់គ្នាអង្គុយជុំគ្នា ញ៉ាំបាយក្តៅៗ និងសម្លម្ជូរមួយឆ្នាំងធំ។|One evening everyone sat together over hot rice and a big pot of sour soup.|h:eat!happy f:eat!happy e:eat!happy
LESSON
h|ខ្ញុំនឹងចាំទុកជានិច្ច {ep}។ ខ្ញុំនឹងប្រាប់រឿងនេះបន្តទៅអ្នកក្រោយៗទៀត។|I will remember, {ep}. And I will pass this story on to those who come after.|h:sampeah!happy`;
