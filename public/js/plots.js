// The heart of each kind of story. Every plot has its own opening, middle and solution, and two lists that change what happens:
//   @key|goal km|goal en[|guest look|name km|name en|m or f]
//   T title km|title en        A  km=en, ...  (what it is about)        B km|en|answer km|answer en  (the trouble, and what solves it)
//   # scene (see plots-shared.js): opening, middle, solution        C the elder's clue        R how it ended
//   J why they must travel (the elder says it)     K what the journey gave them     D why it still looks hopeless the night before
//   flags after @key: early = the middle scene comes before the elder, late = right before the solution, away = they are not at home
// {a} {b} from the lists, {r} the answer, {t} the hero's epithet. CHANGE marks where the hero overcomes the old habit.
export const PLOTS = {
  farm: `
@pest!early|សង្គ្រោះចម្ការ{a}ពី{b}|save the {a} from the {b}
T ចម្ការ{a}ភូមិ{v}|The {a} of {v}
T {h} {t} និងសង្គ្រាម{b}|{h} {t} and the War on the {b}
T {a}ចុងក្រោយ និង{b}|The Last {a} and the {b}
A ត្រសក់=Cucumbers,ម្ទេស=Chillies,ស្ពៃ=Greens,ត្រប់=Eggplants,ឪឡឹក=Watermelons,ប៉េងប៉ោះ=Tomatoes,ពោត=Corn,ល្ពៅ=Pumpkins,សណ្តែក=Beans,ម្រេច=Pepper Vines
B កណ្តូប|Grasshoppers|លែងទាឱ្យដើរស៊ីវាក្នុងចម្ការ|let ducks walk the rows and eat them up
B ចៃ|Aphids|បាញ់ទឹកខ្ទឹមសលាយសាប៊ូបន្តិចលើស្លឹក|spray the leaves with garlic water and a little soap
B កណ្តុរ|Rats|ធ្វើទ្រនំឱ្យសត្វមៀមមកទំយាមពេលយប់|build perches so owls will guard at night
B ខ្យង|Snails|រើសវាពេលព្រលឹម ហើយរោយផេះជុំវិញគល់|pick them at dawn and ring the stems with ash
B ដង្កូវ|Caterpillars|ដាំផ្កាជុំវិញ ដើម្បីហៅសត្វល្អិតដែលស៊ីដង្កូវ|plant flowers that bring the insects that eat them
B ចាប|Sparrows|ធ្វើទីងមោង និងចងកណ្តឹងឫស្សីឱ្យខ្យល់បក់|make scarecrows and bamboo bells for the wind to ring
# garden@dawn|clear|tense|ស្លឹកដែលប្រហោង|Holes in the Leaves|basket:.85
n|ព្រឹកមួយ {h} ចេញមើលចម្ការ{a} ហើយឃើញស្លឹកប្រហោងពេញ។|One morning {h} found the leaves in the field of {a} full of holes.|h:walk
h|{b}! វាមកពេញចម្ការហើយ!|{b}! They are everywhere!|h:shock!scared
n|បើទុកបែបនេះបីថ្ងៃទៀត {a}ទាំងអស់នឹងខូច ហើយគ្រួសារនឹងគ្មានអ្វីលក់។|Three more days like this and all the {a} would be lost, with nothing left to sell.|h:think!sad
C ចៅកុំប្រញាប់ប្រើថ្នាំពុល។ ធម្មជាតិមានចម្លើយរបស់វា៖ {r}។|Do not rush for poison. Nature has its own answer: {r}.
J តែគ្មានអ្នកណាក្នុងភូមិធ្លាប់ធ្វើវាទេ។ ទៅរកមិត្តចាស់របស់{ep} នៅម្ខាងភ្នំ គាត់នឹងបង្រៀនចៅ។|But nobody here has ever done it. Go to an old friend of mine beyond the hill, who will teach you.
K ទីបំផុត ពួកគេជួបមិត្តចាស់នោះ ដែលបង្ហាញវិធីធ្វើម្តងមួយជំហាន រហូតដល់ចេះ។|At last they found the old friend, who showed them every step until they knew it by heart.
D ពេលត្រឡប់មកដល់ {b}បានបំផ្លាញ{a}អស់ពាក់កណ្តាលទៅហើយ។|By the time they were back, the {b} had ruined half the {a}.
# garden@dusk|wind|funny|ផែនការដំបូងបរាជ័យ|The First Plan Fails|sack:.85
n|{h} និង {f} សាកដេញ{b}ដោយវាយឆ្នាំង ស្រែក និងរត់ជុំវិញចម្ការ។|{h} and {f} tried to chase the {b} off by banging pots and running in circles.|h:run f:drum
f|វាមិនភ័យទេ! ខ្ញុំគិតថាវាកំពុងរាំតាមចង្វាក់យើង!|They are not afraid! I think they are dancing to our beat!|f:laugh!happy
h|គ្រប់ហើយ។ យើងត្រូវរកអ្នកដែលចេះពិតប្រាកដ។|Enough. We have to find someone who really knows.|h:nod
# garden@day|clear|epic|ថ្ងៃប្រយុទ្ធក្នុងចម្ការ|The Day of the Garden|flowers:.85
n|ដំណឹងរាលដាល ហើយអ្នកជិតខាងនាំគ្នាមកជួយការពារ{a}។|Word spread, and the neighbours came to help protect the {a}.|h:plant f:plant
CHANGE
h|ឥឡូវ យើង{r}!|Now we {r}!|h:point!happy
n|មួយសប្តាហ៍ក្រោយមក {b}ថយអស់ ហើយស្លឹកខ្ចីចាប់ផ្តើមដុះឡើងវិញ។|A week later the {b} were gone, and new leaves began to open.|h:water!happy f:cheer!happy
R ចម្ការ{a}បានផលច្រើន ហើយអ្នកភូមិទាំងអស់មករៀនវិធីថ្មីពី {h}។|The {a} gave a fine crop, and the whole village came to learn the new way from {h}.
@water!early|រកទឹកស្រោច{a}|find water for the {a}
T ទឹកមួយដំណក់សម្រាប់{a}|One Drop for the {a}
T រដូវប្រាំងនៅភូមិ{v}|The Dry Season in {v}
T {h} {t} និង{b}|{h} {t} and {b}
A កូនស្រូវ=Rice Seedlings,ដើមស្វាយ=Mango Trees,ដើមទុរេន=Durian Trees,ដើមចេក=Banana Trees,បន្លែ=Vegetables,ដើមក្រូច=Orange Trees,ដើមដូង=Coconut Palms,ដើមខ្នុរ=Jackfruit Trees,ផ្កាឈូក=Lotus Flowers,ដំឡូង=Cassava Plants
B អណ្តូងរីង|the Dry Well|ជីកអណ្តូងចាស់ឱ្យជ្រៅជាងមុនបីម៉ែត្រ|dig the old well three metres deeper
B ប្រឡាយស្ទះ|the Blocked Canal|កាយដី និងឫសឈើចេញពីប្រឡាយទាំងអស់គ្នា|clear the mud and roots out of the canal together
B ពាងបែក|the Broken Jars|ប៉ះពាងដោយដីឥដ្ឋ ហើយត្រងទឹកសន្សើម|mend the jars with clay and gather the dew
B ម៉ាស៊ីនបូមខូច|the Broken Pump|ធ្វើរហាត់ទឹកឈើ បង្វិលដោយចរន្តទន្លេ|build a wooden water wheel turned by the river
B ទំនប់ធ្លាយ|the Leaking Dam|ដាក់បាវដីខ្សាច់ និងដាំឫស្សីទប់ទំនប់|stack sandbags and plant bamboo to hold the dam
B ត្រពាំងដែលស្ងួត|the Empty Pond|ជីកតាមរន្ធទឹកចាស់ ដែលលាក់ក្រោមដើមពោធិ៍|dig out the old spring hidden under the bodhi tree
# field@day|clear|sad|ដីប្រេះ|Cracked Earth|jar:.85
n|បីខែហើយ គ្មានភ្លៀងសូម្បីមួយដំណក់។ {a}កំពុងស្រពោន។|For three months not a drop of rain had fallen, and the {a} were wilting.|h:kneel!sad
h|សុំអត់ធ្មត់បន្តិចទៀតណា{a}។ ខ្ញុំនឹងរកទឹកមកឱ្យ។|Hold on a little longer. I will find water for you.|h:talk!sad
n|តែ{b} ធ្វើឱ្យភូមិទាំងមូលគ្មានទឹកប្រើ។|But because of {b}, the whole village had no water.|h:bucket
C ពីដើម ដូនតាយើងក៏ជួបគ្រោះរាំងដែរ។ ពួកគាត់{r}។|Long ago our people faced drought too. They had an answer: {r}.
J តែភូមិយើងខ្វះឧបករណ៍ និងកម្លាំង។ ទៅភូមិខាងលើទឹក ហើយសុំគេជួយ។|But we lack tools and hands. Go to the village upstream and ask for help.
K នៅចុងផ្លូវ ភូមិខាងលើទឹកឱ្យពួកគេខ្ចីឧបករណ៍ ហើយសន្យាថានឹងមកជួយ។|At the end of the road the village upstream lent them tools and promised to come and help.
D តែ{a}ចាប់ផ្តើមជ្រុះស្លឹក ហើយគ្រួសារខ្លះរៀបចំចាកចេញពីភូមិ។|But the {a} had begun to drop their leaves, and some families were packing to go.
# river@dawn|clear|tense|ធុងទឹកមួយរយ|A Hundred Buckets|jar:.8
n|{h} និង {f} យួរទឹកពីទន្លេឆ្ងាយ តាំងពីមិនទាន់ភ្លឺ។|{h} and {f} carried water from the far river before daybreak.|h:bucket f:bucket
f|មួយរយធុងហើយ តែដីស្រូបអស់ក្នុងមួយប៉ព្រិចភ្នែក!|A hundred buckets, and the ground drank it all in a blink!|f:sit!sad
h|កម្លាំងយើងពីរនាក់មិនគ្រប់ទេ។ ត្រូវដោះស្រាយពីឫសគល់។|Our strength alone is not enough. We must fix the cause.|h:think
# field@dusk|clear|epic|ទឹកមកហើយ|The Water Comes|well:.8
n|អ្នកភូមិចាស់ក្មេងកាន់ចបកាន់ប៉ែល មកជួបជុំគ្នា។|Young and old, the villagers gathered with hoes and spades.|h:dig f:dig
CHANGE
h|ទាំងអស់គ្នា! យើង{r}!|All together! Let us {r}!|h:dig
n|ស្រាប់តែមានសំឡេងគ្រឹកៗ ហើយទឹកថ្លាឆ្វង់ហូរចូលស្រែ!|Then came a gurgling sound, and clear water ran into the fields!|h:cheer!happy f:jump!happy
R {a}ងើបឡើងបៃតងវិញ ហើយគ្មានផ្ទះណាខ្វះទឹកទៀតទេ។|The {a} stood up green again, and no house lacked water any more.
@sell!early|លក់{a}ឱ្យបាន ដើម្បី{b}|sell the {a} to {b}
T រទេះ{a}ទៅផ្សារ{v}|The {a} Cart to {v} Market
T {h} {t} អ្នកលក់{a}|{h} {t}, Seller of {a}
T {a}មួយរទេះ|A Cartload of {a}
A ស្វាយ=Mangoes,មៀន=Longans,ក្រូច=Oranges,ត្រី=Fish,អង្ករ=Rice,ទឹកឃ្មុំ=Honey,ស្ករត្នោត=Palm Sugar,ផ្សិត=Mushrooms,នំអន្សម=Rice Cakes,ស៊ុតទា=Duck Eggs
B ទិញថ្នាំឱ្យម្តាយ|buy medicine for Mother|សរសេរផ្លាកប្រាប់ប្រភពពិត ហើយឱ្យគេពិនិត្យមើលមុនទិញ|write an honest sign and let everyone look closely before buying
B បង់ថ្លៃសាលា|pay the school fees|លក់រួមគ្នាជាមួយកសិករដប់នាក់ កុំឱ្យឈ្មួញបង្ខូចថ្លៃ|sell together with ten farmers so no one can force the price down
B លោះដីចាស់វិញ|win back the old land|កែច្នៃវាជាទំនិញថ្មី ដែលទុកបានយូរ|turn them into something new that keeps for months
B ជួសជុលដំបូលផ្ទះ|repair the roof|យកវាទៅលក់ដល់មុខផ្ទះ ដោយជិះកង់|deliver them by bicycle, door to door
B ទិញគោភ្ជួរ|buy a plough ox|ចម្អិនម្ហូបពីវា ឱ្យក្លិនឈ្ងុយហៅភ្ញៀវ|cook with them and let the smell call the customers
B សងបំណុលឪពុក|repay Father's debt|លក់តម្លៃសមរម្យ ហើយមិនបោកថ្លឹងសូម្បីមួយខាំ|charge a fair price and never cheat on the scales
# village@dawn|clear|happy|រទេះពេញ|A Full Cart|cart:.8
n|ឆ្នាំនេះ {h} បាន{a}មួយរទេះធំ។ បើលក់អស់ អាច{b}បាន។|This year {h} had a whole cart of {a}. Selling them all would be enough to {b}.|h:carry!happy
h|ថ្ងៃនេះជាថ្ងៃសំខាន់បំផុតរបស់ខ្ញុំ!|Today is my most important day!|h:cheer!happy
n|តែនៅផ្សារ អ្នកណាក៏លក់{a}ដែរ ហើយឈ្មួញឱ្យថ្លៃទាបបំផុត។|But everyone at the market was selling {a}, and the trader offered almost nothing.|h:idle!sad
C ទំនិញល្អមិនគ្រប់គ្រាន់ទេ ត្រូវមានចិត្តល្អផង។ សាក{r}មើល៍។|Good goods are not enough; you need a good heart too. Try this: {r}.
J នៅផ្សារធំ មានអាជីវករម្នាក់ ដែលចាប់ផ្តើមពីរទេះមួយដូចចៅ។ ទៅរៀនពីគាត់សិន។|At the great market there is a merchant who began with one cart, just like you. Go and learn first.
K នៅចុងផ្លូវ ពួកគេជួបអាជីវករនោះ។ គាត់បង្រៀនរាប់លុយ រាក់ទាក់ភ្ញៀវ ហើយសំខាន់បំផុត គឺរក្សាពាក្យសម្តី។|At the end of the road they met the merchant, who taught them to count, to welcome customers and, above all, to keep their word.
D ផ្សារចុងរដូវមានតែស្អែកមួយថ្ងៃទៀត ហើយថង់លុយរបស់ {h} នៅទទេ។|The last market of the season was the next day, and {h}'s purse was still empty.
# market@day|clear|sad|គ្មានអ្នកទិញ|Not One Customer|basket:.8
n|ពេញមួយព្រឹក មនុស្សដើរកាត់ តែគ្មានអ្នកណាឈប់។|All morning people walked past, and nobody stopped.|h:wave f:wave
f|{h} {a}យើងជិតខូចហើយ។ ម្តេចក៏គេមិនមើលសោះ?|{h}, our {a} will soon spoil. Why does nobody even look?|f:talk!sad
h|ព្រោះយើងធ្វើដូចគេទាំងអស់។ ត្រូវធ្វើអ្វីមួយខុសគេ។|Because we do what everyone does. We must do something different.|h:think
# market@dawn|clear|happy|ជួរវែងអន្លាយ|The Long Queue|money:.8
CHANGE
n|លើកនេះ {h} និង {f} {r}។|This time {h} and {f} set out to {r}.|h:wave!happy f:carry
f|មើលជួរនោះ! វាវែងដល់ក្លោងទ្វារផ្សារហើយ!|Look at that queue! It reaches the market gate!|f:point!happy
n|មុនថ្ងៃត្រង់ {a}អស់រលីង មិនសល់សូម្បីមួយ។|Before noon there was nothing left of the {a}, not even one.|h:jump!happy f:clap!happy
R {h} អាច{b}បាន ហើយនៅសល់លុយបន្តិច ទិញនំចែកក្មេងៗ។|{h} could {b}, with a little left over to buy cakes for the children.
@contest!late|ឈ្នះការប្រកួត{a}ធំជាងគេ|win the prize for the biggest {a}
T {a}យក្សនៃភូមិ{v}|The Giant {a} of {v}
T {h} {t} និង{a}យក្ស|{h} {t} and the Giant {a}
T {a}យក្ស និង{b}|The Giant {a} and {b}
A ល្ពៅ=Pumpkin,ឪឡឹក=Watermelon,ត្រឡាច=Wax Gourd,ខ្នុរ=Jackfruit,ដំឡូងជ្វា=Sweet Potato,ស្ពៃក្តោប=Cabbage,ឆៃថាវ=Radish,ម្នាស់=Pineapple,ល្ហុង=Papaya,ននោង=Luffa
B យប់ដែលវាបាត់|the Night It Vanished|តាមដានស្នាមរមៀល រហូតឃើញវានៅបាតអូរ|follow the rolling marks down to the bottom of the stream
B គោដែលស៊ីវាពាក់កណ្តាល|the Cow That Ate Half|ថ្លឹងពាក់កណ្តាលដែលនៅសល់ ព្រោះវានៅតែធំជាងគេ|weigh the half that is left, for it is still the biggest of all
B ផ្លូវដែលតូចពេក|the Road Too Narrow|ធ្វើក្បូនដឹកវាតាមទន្លេ|float it down the river on a raft
B ស្នាមប្រេះ|the Crack|ចងវាដោយក្រមា ហើយរុំចំបើងទន់ៗ|bind it with a krama and wrap it in soft straw
B អ្នកប្រកួតដែលបន្លំ|the Cheating Rival|និយាយការពិតដោយស្ងប់ស្ងាត់ មុនគណៈកម្មការវះមើល|calmly tell the truth before the judges cut it open
B ជញ្ជីងដែលបាក់|the Broken Scales|ថ្លឹងវាដោយទូក និងដុំថ្ម ដូចបុរាណ|weigh it with a boat and stones, as people did long ago
# garden@day|clear|happy|គ្រាប់ពូជចម្លែក|The Strange Seed|sign:.85
n|គេប្រកាសថា អ្នកដែលដាំ{a}ធំជាងគេ នឹងឈ្នះគោមួយនឹម។|A prize of two oxen was announced for the biggest {a}.|h:read
h|ខ្ញុំមានគ្រាប់មួយ ដែលជីតាទួតទុកឱ្យ។ គ្រាប់នេះត្រូវតែជាយក្ស!|I have one seed from my great-grandfather. This one must be a giant!|h:plant!happy
n|{a}នោះធំឡើងៗ រហូតធំជាងរទេះ។ តែបញ្ហាធំក៏មកជាមួយដែរ។|The {a} grew and grew until it was bigger than a cart, and the trouble grew with it.|h:shock!surprised
C រឿងបែបនេះគេធ្លាប់ជួបហើយ។ ពេលមានបញ្ហា អ្នកដែលស្ងប់ តែងឃើញផ្លូវចេញមុនគេ។|Such things have happened before. When trouble comes, the calm ones find the way out first.
J ឆ្ងាយពីទីនេះ មានអ្នកដាំចាស់ម្នាក់ ធ្លាប់ឈ្នះបីដង។ ទៅសួរគាត់ពីវិធីថែវា។|Far from here lives an old grower who won three times. Go and ask how to care for it.
K នៅចុងផ្លូវ ពួកគេជួបអ្នកដាំចាស់។ គាត់ប្រាប់អាថ៌កំបាំងតែមួយ៖ ថែវារាល់ថ្ងៃ ហើយកុំភ័យពេលមានរឿង។|At the end of the road they met the old grower, who had only one secret: tend it every day, and do not panic when trouble comes.
D ថ្ងៃប្រកួតជិតមកដល់ ហើយភូមិទាំងមូលដាក់សង្ឃឹមលើ{a}របស់ {h}។|The contest was near, and the whole village had put its hopes on {h}'s {a}.
# garden@dawn|fog|tense|មុនថ្ងៃប្រកួត|The Eve of the Contest|cart:.85
f|{h}! មកលឿន! មើលអ្វីកើតឡើងចំពោះ{a}យើង!|{h}! Come quickly! Look what has happened to our {a}!|f:shock!scared h:run
n|នេះហើយជាអ្វីដែលគេនឹងចងចាំថា «{b}»។|People would later call it "{b}".|h:idle!sad f:idle!sad
h|ស្ងប់ចិត្តសិន។ មិនទាន់ចប់ទេ។|Stay calm. It is not over yet.|h:talk
# festival@day|clear|epic|ទីលានប្រកួត|The Contest Ground|trophy:.8
CHANGE
h|អ្វីដែលត្រូវធ្វើឥឡូវនេះ គឺ{r}!|What we must do now is {r}!|h:point
n|មនុស្សទាំងទីលានស្ងាត់មាត់ រួចទះដៃផ្ទុះឡើង។|The whole ground fell silent, then burst into applause.|h:idle!surprised f:clap!happy
f|{a}របស់យើងឈ្នះហើយ {h}!|Our {a} won, {h}!|f:jump!happy h:cheer!happy
R គោទាំងពីរក្លាយជាគោរួមរបស់ភូមិ ហើយ{a}យក្សត្រូវស្លឱ្យគ្រប់គ្នាញ៉ាំ។|The two oxen now worked for the whole village, and the giant {a} became a feast for all.`,

  folk: `
@king!late!away|នាំ{a}ថ្វាយស្តេច|bring the king the {a}|king|ព្រះរាជា|the King|m
T ស្តេច និង{a}|The King and the {a}
T {h} {t} និងប្រស្នាស្តេច|{h} {t} and the King's Riddle
T {a}នៃស្រុក{v}|The {a} of {v}
A ខ្សែធ្វើពីផេះ=Rope of Ash,ផ្កាដែលមិនស្រពោន=Flower That Never Fades,ទឹកដែលដុតមិនពុះ=Water That Never Boils,អាវគ្មានថ្នេរ=Shirt Without a Seam,ស្គរវាយខ្លួនឯង=Drum That Plays Itself,ភ្លើងក្នុងក្រដាស=Fire Wrapped in Paper,ខ្យល់ក្នុងដៃ=Wind in a Hand,ស្រមោលមាស=Golden Shadow,ថ្មដែលអណ្តែត=Floating Stone,ចម្រៀងនៃភាពស្ងាត់=Song of Silence
B មហាតលោភលន់|a greedy minister|សួរមហាតនោះ ឱ្យបង្ហាញរបស់នោះមុនគេ|ask the minister to show his own one first
B ស្តេចដែលភ្លេចសើច|a king who forgot how to laugh|និទានរឿងកំប្លែង រហូតស្តេចសើចចេញទឹកភ្នែក|tell funny tales until the king laughs to tears
B ទ័ពសត្រូវ|an enemy army|ដុតចង្កៀងមួយពាន់ ឱ្យមើលទៅដូចជាទ័ពធំ|light a thousand lamps to look like a great army
B ច្បាប់ដែលបោះបង់មនុស្សចាស់|a law against the old|ប្រាប់ការពិតថា ចម្លើយទាំងអស់មកពីមនុស្សចាស់|admit that every answer came from an old person
B ព្រះនាងដែលមិនព្រមនិយាយ|a princess who would not speak|លេងខ្លុយបទដែលម្តាយនាងធ្លាប់ច្រៀង|play the song her mother used to sing
B គ្រោះទឹកជំនន់|a coming flood|មើលស្រមោចឡើងទីទួល ហើយនាំគេទៅតាម|watch the ants and lead everyone to high ground
# village@day|clear|tense|រាជបញ្ជា|The Royal Order|sign:.85
n|ថ្ងៃមួយ {x} ប្រកាសថា៖ អ្នកណានាំ{a}មកបាន នឹងបានរង្វាន់ធំ។|One day {x} announced a great reward for whoever brought the {a}.|x:point
h|{a}ឬ? គ្មាននរណាធ្លាប់ឃើញរបស់បែបនេះទេ!|The {a}? Nobody has ever seen such a thing!|h:shock!surprised
n|ក្រោយរាជបញ្ជានោះ មានរឿងលាក់កំបាំងមួយ គឺ{b}។|Behind the order lay a secret: {b}.|h:think
C ប្រស្នានេះមិនមែនសួររករបស់ទេ វាសួររកប្រាជ្ញា។ ចូរស្តាប់អ្វីដែលស្តេចមិនហ៊ាននិយាយ។|The riddle asks not for a thing but for wisdom. Listen for what the king dares not say.
J ទៅវាំងចុះ។ ផ្លូវវែងនោះនឹងបង្រៀនចៅ មុនពេលចៅជួបស្តេច។|Go to the palace. The long road will teach you before you ever meet the king.
K ក្រោយធ្វើដំណើរប្រាំពីរថ្ងៃ កំពូលវាំងក៏លេចឡើងពីចម្ងាយ។|After seven days on the road, the palace roofs rose in the distance.
D {h} នៅមិនទាន់មាន{a}ក្នុងដៃទេ ហើយជិតដល់ពេលចូលគាល់ស្តេចហើយ។|{h} still had no {a}, and it was almost time to face the king.
# ruins@dusk|clear|tense|អ្នកយាមទ្វារវាំង|The Palace Gate|drum:.85
n|នៅមុខវាំង ទាហានហាមមិនឱ្យអ្នកក្រចូលទេ។|At the palace gate the guards would let no poor person in.|h:walk f:walk
h|ខ្ញុំមិនមែនមកសុំទេ។ ខ្ញុំមកឱ្យអ្វីដែលលុយទិញមិនបាន។|I have not come to beg. I bring what money cannot buy.|h:talk
f|ហើយបើលោកមិនឱ្យចូល លោកឆ្លើយនឹងស្តេចខ្លួនឯងទៅ!|And if you keep us out, you can explain it to the king yourself!|f:angry
# ruins@day|clear|epic|នៅចំពោះព្រះភ័ក្ត្រ|Before the Throne|chest:.85
x|ឯងថាឯងរក{a}ឃើញហើយឬ? បង្ហាញមក!|You say you have found the {a}? Show me!|x:point h:sampeah
CHANGE
n|{h} មិនលើកអ្វីចេញមកទេ។ ផ្ទុយទៅវិញ {h} ចាប់ផ្តើម{r}។|{h} held up nothing at all, but began to {r}.|h:talk f:idle
x|អស្ចារ្យណាស់! ប្រាជ្ញានេះមានតម្លៃជាង{a}ទៅទៀត!|Wonderful! Such wisdom is worth more than the {a}!|x:laugh!happy h:sampeah!happy
R {x} ចង់ឱ្យមាសពេញរទេះ តែ {h} សុំតែស្រូវសម្រាប់អ្នកភូមិ។|{x} offered a cart of gold, but {h} asked only for rice for the village.
@tiger!late|ការពារភូមិពីខ្លាដែលចង់បាន{a}|protect the village from the tiger who wants the {a}|tiger|ខ្លា|the Tiger|m
T ខ្លា និង{a}|The Tiger and the {a}
T {h} {t} ដណ្តើម{a}ពីខ្លា|{h} {t}, the Tiger and the {a}
T ខ្លានៃព្រៃ{v}|The Tiger of {v} Forest
A គោស=White Ox,ឃ្មុំមាស=Golden Beehive,ដើមអម្ពិល=Tamarind Tree,ស្ទឹងថ្លា=Clear Stream,ស្គរចាស់=Old Drum,ជង្រុកស្រូវ=Rice Barn,កូនក្តាន់=Little Fawn,អណ្តូងទឹក=Village Well,ចង្កៀងវេទមន្ត=Magic Lamp,ស្ពានឫស្សី=Bamboo Bridge
B ការសន្យាក្លែងក្លាយ|a false promise|ឱ្យខ្លាបង្ហាញរឿងដើមម្តងទៀត រួចបិទទ្រុង|ask the tiger to act it out again, then shut the cage
B ស្រមោលក្នុងអណ្តូង|a reflection in the water|បង្ហាញខ្លានូវស្រមោលខ្លួនវា ក្នុងទឹក|show the tiger its own reflection in the water
B សំឡេងផ្គរ|a sound like thunder|វាយស្គរក្នុងរូងភ្នំ ឱ្យវាស្មានថាយក្សមក|beat a drum in the cave so it thinks a giant is coming
B បន្លាក្នុងជើង|a thorn in its paw|ដកបន្លាចេញពីជើងវា ដោយមិនខ្លាច|pull the thorn from its paw without fear
B ភាពឯកោ|great loneliness|អញ្ជើញវាអង្គុយស្តាប់រឿង ជាមួយក្មេងៗ|invite it to sit and hear stories with the children
B ការភ្នាល់|a wager|ភ្នាល់រត់ ដោយមានបងប្អូនឈរគ្រប់ជ្រុងផ្លូវ|race it with a cousin waiting at every bend
# village@dusk|wind|tense|សំឡេងគ្រហឹម|The Roar|tree:.85
x|ស្តាប់ខ្ញុំ! ដល់ព្រះច័ន្ទពេញវង់ {a}ត្រូវតែជារបស់ខ្ញុំ!|Hear me! When the moon is full, the {a} will be mine!|x:angry!angry
n|អ្នកភូមិរត់ចូលផ្ទះអស់។ មានតែ {h} ម្នាក់ដែលនៅឈរ។|The villagers fled indoors. Only {h} was left standing.|h:scared!scared
h|{a}ជារបស់គ្រប់គ្នា។ ខ្ញុំនឹងរកវិធី!|The {a} belongs to everyone. I will find a way!|h:talk!angry
C ខ្លាមានកម្លាំង តែគន្លឹះនៃរឿងនេះ គឺ{b}។ អ្នកដែលចេះគិត មិនត្រូវការដាវទេ។|The tiger is strong, but the key to it all is {b}. Those who think need no sword.
J ទៅរកព្រានចាស់នៅជើងភ្នំ។ គាត់ស្គាល់ខ្លានេះ តាំងពីវានៅតូច។|Go to the old hunter at the foot of the mountain, who has known this tiger since it was a cub.
K នៅចុងផ្លូវ ព្រានចាស់និទានរឿងខ្លាប្រាប់ពួកគេ រហូតដល់យប់ជ្រៅ។ {h} ចាប់ផ្តើមមានគំនិតមួយ។|At the end of the road the old hunter told them about the tiger until late at night, and {h} began to have an idea.
D នេះជាយប់ចុងក្រោយ មុនខ្លាមកយក{a}។|It was the last night before the tiger came for the {a}.
# forest@night|fog|tense|ស្នាមជើងធំ|The Huge Footprints|rock:.85
n|{h} និង {f} លបដើរតាមស្នាមជើងខ្លា ចូលទៅក្នុងព្រៃជ្រៅ។|{h} and {f} crept after the tiger's tracks, deep into the forest.|h:sneak f:sneak
f|ស្នាមជើងនេះធំជាងចានបាយខ្ញុំទៀត!|This footprint is bigger than my rice bowl!|f:scared!scared
h|ស៊ឺត... វានៅជិតនេះហើយ។ ចាំមើលវាសិន។|Shh... it is close. Let us watch it first.|h:kneel
# forest@dawn|clear|epic|ចំពោះមុខខ្លា|Face to Face|tree:.85
x|ហ៊ានមកដល់មុខខ្ញុំឬ? ឯងតូចជាងអាហារពេលព្រឹកខ្ញុំទៀត!|You dare come to me? You are smaller than my breakfast!|x:angry!angry h:idle
CHANGE
n|{h} មិនប្រើអាវុធទេ។ {h} ប្រើប្រាជ្ញា គឺ{r}។|{h} used no weapon, only wit: {r}.|h:point f:idle
x|ខ្ញុំ... ខ្ញុំចាញ់ហើយ។ ចាប់ពីថ្ងៃនេះ ខ្ញុំលែងយក{a}ទៀតហើយ។|I... I have lost. From today I will never touch the {a} again.|x:kneel!sad h:nod
R {a}នៅជាមួយភូមិដដែល ហើយគេលែងឮសំឡេងគ្រហឹមពេលយប់ទៀត។|The {a} stayed with the village, and no roar was heard at night again.
@magic!early!away|យក{a}ទៅប្រគល់ម្ចាស់វិញ|return the {a} to its owner
T {a}វេទមន្ត|The Magic {a}
T {h} {t} និង{a}វេទមន្ត|{h} {t} and the Magic {a}
T {a}វេទមន្តនៅស្រុក{v}|The Magic {a} of {v}
A ឆ្នាំងដី=Clay Pot,ចិញ្ចៀន=Ring,ខ្លុយឫស្សី=Bamboo Flute,ក្រមាក្រហម=Red Krama,កញ្ចក់=Mirror,កន្ត្រក=Basket,ត្បាល់កិន=Millstone,សំណាញ់=Fishing Net,ស្បែកជើង=Sandals,កូនសោ=Key
B វាផ្តល់តែបាយពីរដង|it gives rice only twice|ចែកបាយឱ្យអ្នកដទៃមុន ទើបវាបើកម្តងទៀត|feed others first, and it opens again
B វាបាត់សំឡេងពេលគេកុហក|it falls silent at a lie|និយាយការពិតដែលលាក់ទុកយូរមកហើយ|speak the truth that was hidden for so long
B វារីកធំតាមចិត្តលោភ|it grows with greed|ឱ្យរបស់ទាំងអស់ដែលខ្លួនមាន រហូតវាតូចវិញ|give everything away until it grows small again
B វានាំអតីតកាលមកវិញ|it brings back the past|លាអតីតកាល ហើយសម្លឹងទៅមុខ|bid the past farewell and look ahead
B វាហៅខ្យល់ព្យុះ|it calls the storm|ច្រៀងបំពេរខ្យល់ ដូចបំពេរកូនក្មេង|sing the wind to sleep like a baby
B វាធ្វើឱ្យគេស្រឡាញ់|it makes people love you|ដាក់វាចោល ហើយឱ្យគេស្គាល់ចិត្តពិត|put it down and let people know the true heart
# river@dawn|fog|calm|របស់ដែលអណ្តែតមក|What the River Brought|chest:.8
n|ព្រឹកមួយ {a}ចាស់មួយអណ្តែតតាមទឹក មកទើរមុខ {h}។|One morning an old {a} drifted down the river and stopped before {h}.|h:pick
h|វាក្តៅឧណ្ហៗ ដូចជាមានជីវិត!|It is warm, as if it were alive!|h:hold!surprised
n|មិនយូរប៉ុន្មាន {h} ដឹងអាថ៌កំបាំងរបស់វា៖ {b}។|Before long {h} learned its secret: {b}.|h:shock!surprised
C របស់វេទមន្តមិនមែនជារបស់យើងទេ វាសាកចិត្តយើង។ សួរខ្លួនឯងថា វាចង់បង្រៀនអ្វី។|A magic thing is never ours; it tests us. Ask yourself what it wants to teach.
J ម្ចាស់វារស់នៅលើកំពូលភ្នំខ្ពស់។ យកវាទៅជូនវិញ មុនពេលចិត្តចៅប្រែប្រួល។|Its owner lives on the high mountain. Take it back before your heart changes.
K ពេលភ្នំខ្ពស់លេចឡើង {a}ក៏ក្តៅឧណ្ហៗ ដូចជាស្គាល់ផ្លូវទៅផ្ទះ។|When the high mountain came into sight, the {a} grew warm, as if it knew the way home.
D {h} គិតក្នុងចិត្តថា បើទុក{a}សម្រាប់ខ្លួនឯង ជីវិតនឹងងាយជាងនេះ។|{h} could not help thinking how easy life would be if they simply kept the {a}.
# village@day|clear|tense|គ្រប់គ្នាចង់បាន|Everyone Wants It|well:.85
n|ដំណឹងពី{a}វេទមន្តលេចឮ ហើយមនុស្សមកឈរពេញមុខផ្ទះ {h}។|News of the magic {a} spread, and people crowded before {h}'s house.|h:scared!scared f:idle
f|ពួកគេចង់ទិញវាមួយរទេះមាស! តែវាមិនមែនជារបស់យើងទេ {h}។|They offer a cart of gold! But it is not ours, {h}.|f:talk
h|ឯងនិយាយត្រូវ។ ម្ចាស់វាប្រហែលជាកំពុងយំរកវា។|You are right. Its owner may be weeping for it.|h:nod
# mountain@dawn|clear|epic|ម្ចាស់ពិត|The True Owner|crystal:.8
n|លើកំពូលភ្នំ ពន្លឺមួយភ្លឺឡើង ហើយ{a}ចាប់ផ្តើមញ័រ។|On the mountain top a light shone, and the {a} began to tremble.|h:hold f:shock!surprised
CHANGE
h|ខ្ញុំដឹងហើយថាត្រូវធ្វើអ្វី។ ខ្ញុំត្រូវ{r}។|I know what to do now. I have to {r}.|h:talk
n|{a}ភ្លឺដូចព្រះច័ន្ទ រួចរសាត់ឡើងទៅលើមេឃ ដោយក្តីអរគុណ។|The {a} shone like the moon and rose gently into the sky in thanks.|h:wave!happy f:wave!happy
R {h} មិនមានរបស់វេទមន្តទៀតទេ តែស្រុក{v}មានភ្លៀងត្រូវរដូវតាំងពីថ្ងៃនោះមក។|{h} had no magic any more, but from that day the rains always came to {v} on time.
@rabbit!late!away|រកអ្នកដែលលួច{a}|find who stole the {a}|rabbit|សុភាទន្សាយ|Judge Rabbit|m
T សុភាទន្សាយ និង{a}|Judge Rabbit and the {a}
T សំណុំរឿង{a}នៅស្រុក{v}|The Case of the {a} in {v}
T {h} {t} និងសុភាទន្សាយ|{h} {t} and Judge Rabbit
A មាន់មាស=Golden Hen,នំចេក=Banana Cakes,កណ្តឹងវត្ត=Temple Bell,ស្រូវពូជ=Seed Rice,ត្រីអាំង=Grilled Fish,ក្រណាត់សូត្រ=Silk Cloth,ទឹកឃ្មុំ=Jar of Honey,ផ្លែទទឹម=Pomegranates,ស្គរជ័យ=Victory Drum,ទូកង=Racing Boat
B អ្នកមានដែលចោទអ្នកក្រ|a rich man accusing a poor one|ឱ្យសងក្លិនអាហារ ដោយសំឡេងលុយ|pay for the smell of food with the sound of coins
B អ្នកដំណើរកុហក|a lying traveller|សួរសាក្សីម្នាក់ៗ ឱ្យគូររូបរបស់នោះដាច់ពីគ្នា|ask each witness to draw it, one at a time
B ស្វាដែលស្រេកឃ្លាន|a hungry monkey|ដាក់ផ្លែឈើនៅជាយព្រៃ រាល់ព្រឹក|leave fruit at the forest edge every morning
B បងប្អូនដណ្តើមគ្នា|two quarrelling brothers|ឱ្យម្នាក់ចែក ហើយម្នាក់ទៀតរើសមុន|let one divide and the other choose first
B ចោរដែលប្រឡាក់ម្សៅ|a thief with floury hands|ឱ្យគ្រប់គ្នាលើកដៃអបអរ រួចមើលបាតដៃ|have everyone raise their hands in praise, then look at the palms
B ម្ចាស់ដែលភ្លេចកន្លែងទុក|an owner who forgot|ដើរតាមផ្លូវចាស់របស់ម្ចាស់ ពីព្រឹកដល់យប់|retrace the owner's steps from dawn to night
# village@dawn|clear|tense|បាត់ហើយ|Gone|chicken:.85
n|ព្រឹកឡើង ភូមិទាំងមូលជ្រួលច្របល់ ព្រោះ{a}បាត់។|In the morning the whole village was in uproar: the {a} had vanished.|h:run f:run
f|គេចោទគ្នាទៅវិញទៅមក! បើបែបនេះ ភូមិយើងនឹងបែកបាក់!|They are all accusing each other! Our village will fall apart!|f:scared!scared
h|អញ្ចឹងយើងត្រូវរកការពិត។ ខ្ញុំនឹងទៅអញ្ជើញ {x}!|Then we must find the truth. I will fetch {x}!|h:point
C ការពិតដូចគ្រាប់ពូជ កប់ក៏នៅតែដុះ។ កុំជឿសំឡេងដែលខ្លាំងជាងគេ ត្រូវរកភស្តុតាង។|Truth is like a seed: bury it and it still grows. Do not trust the loudest voice; look for proof.
J {x} រស់នៅក្នុងព្រៃជ្រៅ ហើយគេងច្រើនជាងកាត់ក្តី។ ទៅអញ្ជើញមកឱ្យបាន។|{x} lives deep in the forest and sleeps more than he judges. Go and bring him here.
K សត្វក្នុងព្រៃប្រាប់ថា {x} គេងនៅក្រោមដើមឈើធំជាងគេ ត្រង់ចុងផ្លូវ។|The forest animals said {x} slept under the biggest tree, where the path ends.
D នៅឯភូមិ ការចោទប្រកាន់កាន់តែខ្លាំង ហើយអ្នកជិតខាងលែងរាប់រកគ្នា។|Back in the village the accusations grew worse, and neighbours no longer spoke to each other.
# forest@day|clear|funny|សុភាដែលកំពុងគេង|The Sleeping Judge|tree:.85
x|អ្នកណាដាស់ខ្ញុំ? ខ្ញុំកំពុងកាត់ក្តីក្នុងសុបិន!|Who woke me? I was judging a case in my dream!|x:stretch h:sampeah
h|លោកសុភា! {a}បាត់ ហើយមានរឿង{b}ពាក់ព័ន្ធផង។|Your Honour! The {a} is gone, and there is the matter of {b} too.|h:talk
x|គួរឱ្យចាប់អារម្មណ៍។ ទៅ! តែត្រូវមានចេកមួយស្និតជាថ្លៃកាត់ក្តីណា។|Interesting. Let us go! But my fee is one bunch of bananas.|x:nod!happy
# village@dusk|clear|epic|ថ្ងៃកាត់ក្តី|The Day of Judgement|table:.85
x|ស្ងាត់! តុលាការបើកហើយ។|Silence! The court is open.|x:point
CHANGE
n|តាមយោបល់ {h} គេសម្រេចចិត្ត{r}។|Following {h}'s idea, they decided to {r}.|h:talk f:idle
n|មនុស្សទាំងអស់ស្រែក «អូ៎!» ព្រោះការពិតលេចចេញមកយ៉ាងច្បាស់។|Everyone cried "Oh!" for the truth now stood in plain sight.|h:cheer!happy f:shock!surprised x:laugh!happy
R {a}ត្រឡប់មកវិញ ហើយអ្នកភូមិរៀនសួរមុននឹងចោទ។|The {a} came back, and the villagers learned to ask before accusing.`,

  adventure: `
@map!away|រក{a}ឱ្យឃើញ|find the {a}
T ផែនទីទៅកាន់{a}|The Map to the {a}
T {h} {t} និង{a}|{h} {t} and the {a}
T អាថ៌កំបាំង{a}នៃ{v}|The Secret {a} of {v}
A កែវមរកត=Emerald,សៀវភៅស្លឹករឹត=Palm-Leaf Book,មកុដមាស=Golden Crown,ដាវបុរាណ=Ancient Sword,គ្រាប់ពូជពន្លឺ=Seed of Light,ទ្វារថ្ម=Stone Door,កណ្តឹងប្រាក់=Silver Bell,បណ្ណាល័យលាក់=Hidden Library,ផ្កាថ្ម=Stone Lotus,ត្រីវិស័យចាស់=Old Compass
B ទ្វារដែលបើកតែពេលថ្ងៃរះ|a door that opens only at sunrise|រង់ចាំពន្លឺដំបូង ហើយប្រើកញ្ចក់បញ្ចាំងវា|wait for the first light and catch it in a mirror
B ផ្លូវវង្វេងពាន់ជ្រុង|a maze of a thousand corners|ស្តាប់សំឡេងទឹក ហើយដើរតាមវា|listen for running water and follow it
B ថ្មដែលច្រៀង|the singing stones|ផ្លុំខ្លុយតាមបទដែលថ្មច្រៀង|play back on the flute the tune the stones sing
B ពាក្យប្រស្នាបីឃ្លា|a riddle in three lines|អានអក្សរដើមនៃឃ្លានីមួយៗបញ្ចូលគ្នា|read the first letters of the lines together
B បន្ទប់ដែលលិចទឹក|the flooding chamber|បើកទ្វារទឹកចាស់ រួមកម្លាំងគ្នាពីរនាក់|open the old sluice gate, two people pulling as one
B ស្ពានមើលមិនឃើញ|the unseen bridge|រោយខ្សាច់ឱ្យឃើញផ្លូវដែលភ្នែកមើលរំលង|throw sand to show the path the eye misses
# home@night|rain|calm|ក្រោមបាតហិប|At the Bottom of the Chest|chest:.75
n|យប់ភ្លៀងមួយ {h} រកឃើញផែនទីចាស់មួយ នៅក្រោមបាតហិប។|One rainy night {h} found an old map at the bottom of a chest.|h:pick
h|{a}! វាមានពិតមែន! គេគិតថាវាគ្រាន់តែជារឿងនិទាន!|The {a}! So it is real! Everyone thought it was only a tale!|h:shock!surprised
n|នៅជ្រុងផែនទី មានសរសេរតូចៗថា៖ «ប្រយ័ត្ន{b}»។|In one corner, in tiny letters, was written: "Beware of {b}".|h:read
C ផែនទីប្រាប់ផ្លូវ តែមិនប្រាប់ចិត្តទេ។ ពេលជួប{b} កុំប្រញាប់ ចូរមើលជុំវិញខ្លួនសិន។|A map shows the way but not the heart. When you meet {b}, do not rush. Look around you first.
J ផ្លូវចាប់ផ្តើមត្រង់កន្លែងដែលផ្លូវភូមិបញ្ចប់។ ទៅចុះ មុនរដូវភ្លៀងមកដល់។|The way begins where the village road ends. Go, before the rains come.
K ក្រោយឆ្លងកាត់ផ្លូវលំបាក ពួកគេឃើញសញ្ញាដំបូងលើផែនទី គឺភ្នំរាងដូចអណ្តើក។|After a hard road they saw the first sign on the map: a mountain shaped like a turtle.
D ផែនទីរហែកត្រង់ចំណុចសំខាន់បំផុត ហើយគ្មានអ្នកណាដឹងថា{a}នៅខាងណាទេ។|The map was torn at the most important spot, and nobody could say where the {a} was.
# mountain@day|wind|tense|អ្នកតាមដាន|Someone Is Following|rock:.8
f|{h} កុំងាកក្រោយណា។ មានស្រមោលមួយតាមយើងតាំងពីព្រឹក។|{h}, do not look back. A shadow has been following us since morning.|f:sneak!scared h:walk
h|បើគេចង់បានផែនទី យើងឱ្យគេ... ផែនទីក្លែងក្លាយ!|If they want the map, we will give them one... a fake one!|h:write!happy
n|អ្នកតាមដានកាន់ផែនទីក្លែងក្លាយ ហើយរត់ទៅរកសំបុកស្រមោច។|The follower snatched the fake map and ran straight to an ants' nest.|h:laugh!happy f:laugh!happy
# cave@dawn|clear|epic|បន្ទប់ចុងក្រោយ|The Last Chamber|crystal:.8
n|នៅចុងផ្លូវ ពួកគេជួបអ្វីដែលផែនទីបានព្រមាន គឺ{b}។|At the end of the way they met what the map had warned of: {b}.|h:lantern f:shock!surprised
CHANGE
h|ខ្ញុំយល់ហើយ! យើងត្រូវ{r}!|Now I understand! We have to {r}!|h:point
n|ដីញ័របន្តិចៗ ហើយ{a}លេចចេញមក ក្រោមពន្លឺមាស។|The ground trembled softly, and the {a} appeared in a golden light.|h:cheer!happy f:jump!happy
R {h} មិនបានទុក{a}សម្រាប់ខ្លួនឯងទេ តែប្រគល់ឱ្យសារមន្ទីរ ដើម្បីកូនចៅបានឃើញ។|{h} did not keep the {a}, but gave it to the museum for every child to see.
@rescue!late!away|នាំ{a}ត្រឡប់មកផ្ទះវិញ|bring the {a} home
T តាមរក{a}|In Search of the {a}
T {a}បាត់ខ្លួននៅព្រៃ{v}|The {a} Lost in {v} Forest
T {h} {t} សង្គ្រោះ{a}|{h} {t} to the Rescue of the {a}
A ក្រុមអ្នកស្រាវជ្រាវ=Lost Explorers,ទូកនេសាទ=Fishing Boat,កូនដំរី=Baby Elephant,គ្រូបង្រៀន=Missing Teacher,អ្នកនាំសំបុត្រ=Lost Postman,ក្មេងភ្លោះ=Twins,ហ្វូងគោ=Herd of Oxen,អ្នកថតរូប=Photographer,អ្នកប្រមូលឃ្មុំ=Honey Hunters,ក្រុមកាយរឹទ្ធិ=Scout Team
B អ័ព្ទដែលមិនរសាយ|the fog that never lifts|ដុតភ្លើងលើកំពូលភ្នំ ហើយវាយស្គរហៅ|light a fire on the peak and call with a drum
B ទឹកជំនន់ភ្លាមៗ|a flash flood|ចងខ្សែពីដើមឈើមួយទៅដើមឈើមួយ|tie a rope from tree to tree
B រូងភ្នំបាក់|a fallen cave|ជីករន្ធខ្យល់តូចមួយពីខាងលើ|dig a small air hole from above
B ផ្លូវដែលត្រូវបំផ្លាញ|a ruined road|ធ្វើអង្រឹងឫស្សីសែងអ្នកហត់នឿយ|make a bamboo stretcher for the weary
B កោះដែលដាច់ពីគេ|a cut-off island|ធ្វើក្បូនពីដើមចេក|build a raft of banana trunks
B យប់ដែលគ្មានព្រះច័ន្ទ|a moonless night|ដាក់ចង្កៀងតាមផ្លូវរៀងរាល់ដប់ជំហាន|set a lamp every ten steps along the path
# village@dusk|wind|tense|ដំណឹងអាក្រក់|Bad News|lamp:.85
n|ល្ងាចនោះ មានដំណឹងថា គ្មានអ្នកណាឃើញ{a}អស់ពីរថ្ងៃហើយ។|That evening came the news: no one had seen the {a} for two days.|h:run
h|ចុះបើពួកគេជួប{b}? យើងចាំដល់ស្អែកមិនបានទេ!|What if they met {b}? We cannot wait until tomorrow!|h:talk!scared
n|គេស្ទាក់ស្ទើរទាំងអស់ តែ {h} ពាក់ថង់ស្ពាយរួចទៅហើយ។|Everyone hesitated, but {h} had already put on a pack.|h:carry
C អ្នកសង្គ្រោះល្អ ត្រូវគិតមុនរត់។ ពេលពិបាក អ្វីៗនៅជុំវិញខ្លួនសុទ្ធតែជាឧបករណ៍។|A good rescuer thinks before running. In trouble, everything around you can be a tool.
J គេឃើញ{a}លើកចុងក្រោយ នៅក្បែរព្រៃខាងជើង។ ទៅតាមផ្លូវចាស់ លឿនជាង។|The {a} went missing near the northern forest. Take the old road; it is quicker.
K នៅមាត់ព្រៃខាងជើង អ្នកស្រុកប្រាប់ថា យប់មិញគេឮសំឡេងចម្លែកពីលើភ្នំ។|At the edge of the northern forest, people said they had heard strange sounds from the mountain last night.
D ស្បៀងសល់តិចណាស់ ហើយរាល់ម៉ោងដែលកន្លងទៅ សង្ឃឹមក៏កាន់តែតូច។|Little food was left, and with every passing hour hope grew smaller.
# forest@day|rain|tense|ស្នាមដំបូង|The First Trace|tree:.85
f|{h} មើល! ក្រមាមួយជាប់មែកឈើ។ ពួកគេបានឆ្លងកាត់ទីនេះ!|{h}, look! A krama on a branch. They passed this way!|f:point!surprised h:walk
n|ភ្លៀងកំពុងលុបស្នាមជើងម្តងបន្តិចៗ។|The rain was washing the footprints away, little by little.|h:run f:run
h|ស្រែកហៅឱ្យខ្លាំង! អូ៎... អូ៎!|Call as loud as you can! Hello... hello!|h:wave f:wave
# mountain@dawn|fog|epic|សំឡេងឆ្លើយតប|A Voice Answers|fire:.85
n|ពីចម្ងាយ មានសំឡេងខ្សោយមួយឆ្លើយមកវិញ។|From far away a weak voice answered.|h:think!surprised f:shock!surprised
CHANGE
h|កុំភ័យ! យើងនឹង{r}!|Do not be afraid! We are going to {r}!|h:talk
n|មួយម៉ោងក្រោយមក គេស្រែកដោយក្តីរីករាយ៖ {a}មានសុវត្ថិភាពហើយ!|An hour later a joyful shout went up. The {a}, safe and sound at last!|h:give!happy f:clap!happy
R ពេលនាំ{a}មកដល់ភូមិវិញ គេវាយគងស្វាគមន៍ពេញមួយយប់។|With the {a} home again, gongs rang all night in welcome.
@planet!late!away|ជួសជុល{a}មុនពេលថាមពលអស់|repair the {a} before the power runs out|robot|ណូវ៉ា|Nova|m
T {a}លើភពឆ្ងាយ|The {a} on a Distant Planet
T {h} {t} ក្នុងទីអវកាស|{h} {t} and the {a} in Space
T ពី{v}ទៅភពផ្កាយ៖ {a}|From {v} to the Stars: The {a}
A ស្ថានីយអវកាស=Space Station,បង្គោលពន្លឺ=Light Beacon,សួនកញ្ចក់=Glass Garden,ម៉ាស៊ីនអុកស៊ីសែន=Air Machine,រ៉ាដារ=Radar,ផ្កាយរណប=Satellite,ម៉ាស៊ីនពេលវេលា=Time Machine,រទេះរុករក=Rover,ស្ពានអវកាស=Star Bridge,អង់តែនធំ=Giant Antenna
B ព្យុះធូលី|a dust storm|បង្កប់បន្ទះព្រះអាទិត្យ រួចបើកវាពេលព្យុះរសាយ|fold away the solar panels and open them when the storm has passed
B គ្រឿងបន្លាស់បាត់|a missing part|ប្រើស្លាបព្រាបាយជំនួសគ្រឿងដែលបាត់|use a rice spoon in place of the missing part
B ភាសាចម្លែក|a strange language|គូររូបលើខ្សាច់ ដើម្បីនិយាយជាមួយអ្នកភពនោះ|draw pictures in the sand to talk with the people there
B រ៉ូបូតដែលនឹកផ្ទះ|a homesick robot|ច្រៀងចម្រៀងបំពេរឱ្យវា ទើបវាបញ្ចេញថាមពល|sing it a lullaby so it will share its power
B ទំនាញខ្សោយ|weak gravity|ចងខ្លួនគ្នានឹងខ្សែ ហើយលោតព្រមគ្នា|tie themselves together and jump at the same time
B លេខកូដភ្លេច|a forgotten code|ប្រើថ្ងៃកំណើតម្តាយជាលេខកូដ|try Mother's birthday as the code
# lab@day|clear|happy|បេសកកម្មថ្មី|A New Mission|computer:.85
n|{h} ត្រូវបានជ្រើសរើសឱ្យទៅជួសជុល{a}នៅភពឆ្ងាយ ជាមួយ {x}។|{h} was chosen to repair the {a} on a distant planet with {x}.|h:type x:idle
x|ការព្យាករណ៍៖ ឱកាសជោគជ័យ ១២ ភាគរយ។ ខ្ញុំញញឹមដើម្បីលើកទឹកចិត្ត។|Forecast: a twelve percent chance of success. I am smiling to encourage you.|x:wave!happy h:shock!surprised
h|១២ ភាគរយ គឺច្រើនជាងសូន្យ! ទៅ!|Twelve percent is more than zero! Let us go!|h:cheer!happy
C មេឃឆ្ងាយយ៉ាងណា ក៏ដំណោះស្រាយល្អតែងសាមញ្ញ។ កុំមើលរំលងរបស់តូចៗ។|However far the sky, good answers are simple. Do not overlook the little things.
J ទៅកន្លែងបង្ហោះយានឱ្យទាន់។ វានៅឆ្ងាយ ហើយយានមិនរង់ចាំអ្នកណាទេ។|Get to the launch field in time. It is far away, and the ship waits for nobody.
K ទីបំផុត ពួកគេឃើញយានឈរភ្លឺចាំង នៅកណ្តាលវាលបង្ហោះ។|At last they saw the ship standing bright in the middle of the launch field.
D យានជិតហោះហើយ។ បើជួសជុល{a}មិនបាន ពួកគេប្រហែលជាគ្មានផ្លូវត្រឡប់មកវិញទេ។|The ship would soon leave. If they could not repair the {a}, there might be no way back.
# planet@night|wind|tense|ចុះចតដោយបង្ខំ|The Hard Landing|ship:.85
x|ព្រមាន! រកឃើញ{b}! ខ្ញុំសូមភ័យបីវិនាទី។|Warning: {b} detected! I will now panic for three seconds.|x:scared!scared h:idle
f|បីវិនាទីចប់ហើយ {x}! ជួយកាន់ឧបករណ៍នេះ!|Three seconds are over, {x}! Hold this tool!|f:hammer
n|ថាមពលធ្លាក់ចុះម្តងបន្តិចៗ ហើយមេឃចម្លែកកាន់តែងងឹត។|The power sank bit by bit, and the strange sky grew darker.|h:hammer!scared f:hammer
# planet@dawn|clear|epic|ពន្លឺត្រឡប់មកវិញ|The Light Returns|crystal:.85
n|នៅសល់ថាមពលតែមួយភាគរយ។ {a}នៅស្ងៀម។|One percent of power was left. The {a} stood silent.|h:think!sad x:idle
CHANGE
h|មានវិធីមួយទៀត! យើងនឹង{r}!|There is one more way! We will {r}!|h:point
x|ដំណើរការហើយ! កែតម្រូវការព្យាករណ៍៖ ១០០ ភាគរយ!|It works! Correcting forecast: one hundred percent!|x:dance!happy h:jump!happy f:cheer!happy
R {a}ភ្លឺឡើងវិញ ហើយពួកគេត្រឡប់មកផែនដី ទាន់អាហារពេលល្ងាច។|The {a} shone again, and they were back on Earth in time for dinner.
@race!late!away|ទៅដល់ទីផ្តាច់ព្រ័ត្រមុនគេ ក្នុងការប្រណាំង{a}|be first to the finish in the {a}
T ការប្រណាំង{a}|The Great {a}
T {h} {t} ក្នុងការប្រណាំង{a}|{h} {t} in the {a}
T ពី{v}ទៅទីផ្តាច់ព្រ័ត្រ៖ ប្រណាំង{a}|From {v} to the Finish: The {a}
A ឆ្លងព្រៃ=Jungle Race,ទូកង=Longboat Race,រទេះគោ=Oxcart Race,ឡើងភ្នំ=Mountain Race,ឆ្លងខេត្ត=Province Race,កង់បុរាណ=Old Bicycle Race,រត់ពេញយប់=Midnight Race,ក្បូនឫស្សី=Bamboo Raft Race,រកកំណប់=Treasure Race,ខ្លែងយក្ស=Giant Kite Race
B គូប្រកួតដែលរងរបួស|an injured rival|ឈប់ជួយគូប្រកួត ហើយចូលទីផ្តាច់ព្រ័ត្រជាមួយគ្នា|stop to help the rival and cross the line together
B ផ្លាកសញ្ញាដែលគេប្តូរ|switched road signs|មើលទិសព្រះអាទិត្យ មិនមែនផ្លាក|trust the sun, not the signs
B ឧបករណ៍ដែលបាក់|broken equipment|ចងវាឡើងវិញដោយក្រមា|tie it together again with a krama
B ផ្លូវកាត់ដែលគ្រោះថ្នាក់|a dangerous shortcut|ដើរផ្លូវវែងដោយស្មើចង្វាក់|keep a steady pace on the longer road
B ភ្លៀងថ្មើរព្រលឹម|rain at dawn|ដោះស្បែកជើង ហើយដើរលើស្មៅ|take off their shoes and walk on the grass
B ការបោកប្រាស់|a cheating team|និយាយការពិត ហើយរត់ដោយស្មោះត្រង់|tell the truth and race honestly
# festival@day|clear|happy|ថ្ងៃចាប់ផ្តើម|Starting Day|sign:.85
n|មនុស្សរាប់ពាន់មកមើលការប្រណាំង{a} ដែលមានតែម្តងក្នុងដប់ឆ្នាំ។|Thousands came to watch the {a}, held only once in ten years.|h:stretch f:stretch
h|កាលពីដើម ជីតាខ្ញុំចាញ់ការប្រណាំងនេះ ត្រឹមមួយជំហាន។|My grandfather lost this race by a single step.|h:talk
n|ព្រឹកស្អែក ស្គរនឹងលាន់ ហើយការប្រណាំងនឹងចាប់ផ្តើម។|Tomorrow morning the drum would sound and the race would begin.|h:nod f:stretch
C មនុស្សជាច្រើនចាញ់ ព្រោះតែ{b}។ អ្នកឈ្នះពិត មិនមើលតែទីផ្តាច់ព្រ័ត្រទេ។|Many have lost because of {b}. A true winner looks at more than the finish line.
J ស្អែកពេលស្គរលាន់ កុំប្រញាប់ពេក។ ផ្លូវវែងណាស់ ត្រូវទុកកម្លាំងសម្រាប់ចុងក្រោយ។|When the drum sounds tomorrow, do not rush. The way is long; save your strength for the end.
K ថ្ងៃដំបូងនៃការប្រណាំងចប់ទៅ ហើយពួកគេនៅតែបន្តទៅមុខ។|The first day of the race was over, and they were still going.
D ក្រុមជាច្រើនបោះបង់អស់ហើយ ហើយជើង {h} ក៏ឈឺស្ទើរដើរមិនរួច។|Many teams had already given up, and {h}'s feet hurt too much to walk.
# road@dusk|wind|tense|ក្រុមចុងក្រោយ|Last of All|rock:.85
f|យើងនៅក្រោយគេបង្អស់ {h}!|We are in last place, {h}!|f:run!scared h:run
n|ហើយនៅខាងមុខ មានអ្វីដែលគេបានព្រមាន គឺ{b}។|And ahead lay what they had been warned of: {b}.|h:shock!surprised f:shock!surprised
h|ការប្រណាំងមិនទាន់ចប់ទេ រហូតដល់ជំហានចុងក្រោយ។|A race is not over until the last step.|h:nod
# town@day|clear|epic|ជំហានចុងក្រោយ|The Last Step|trophy:.85
n|នៅសល់ផ្លូវតែបន្តិច ហើយជើងស្ទើរលើកលែងរួច។|Only a short way was left, and their legs could hardly lift.|h:run!sad f:run!sad
CHANGE
h|យើង{r}! នេះជាផ្លូវរបស់យើង!|We {r}! That is our way!|h:talk
n|ហ្វូងមនុស្សស្រែកអបអរ ពេលពួកគេឆ្លងទីផ្តាច់ព្រ័ត្រ។|The crowd roared as they crossed the line.|h:cheer!happy f:cheer!happy
R ឈ្មោះ {h} និង {f} ត្រូវឆ្លាក់លើផ្ទាំងឈើ ក្បែរឈ្មោះជីតា។|The names of {h} and {f} were carved beside Grandfather's.`,

  ghost: `
@noise!early|រកការពិតអំពីសំឡេងក្នុង{a}|find the truth about the sound in the {a}
T សំឡេងក្នុង{a}|The Sound in the {a}
T {a}នៅភូមិ{v}|The {a} of {v}
T {h} {t} និង{a}ខ្មោចលង|{h} {t} and the Haunted {a}
A ជង្រុកចាស់=Old Barn,អណ្តូងចាស់=Old Well,សាលាចាស់=Old School,ឡចំហេះ=Old Kiln,រោងកុនចាស់=Old Cinema,ផ្ទះលើទឹក=House on the Water,ប៉មនាឡិកា=Clock Tower,បន្ទប់លេខប្រាំពីរ=Seventh Room,រោងចក្រចាស់=Old Factory,ផ្ទះក្រោមដើមជ្រៃ=House Under the Banyan
B សំឡេងយំ|crying|បិទបង្អួចដែលបែក ត្រង់កន្លែងខ្យល់ផ្លុំដូចមនុស្សយំ|close the broken window where the wind cries like a person
B សំឡេងជើងដើរ|footsteps|ដាក់ម្សៅលើឥដ្ឋ ហើយឃើញស្នាមជើងឆ្មា|spread flour on the floor and find a cat's paw prints
B សំឡេងភ្លេង|music|រកឃើញប្រអប់ភ្លេងចាស់ ដែលកណ្តុរដើរជាន់|find the old music box that the mice keep stepping on
B សំឡេងគោះទ្វារ|knocking|មើលតាមប្រហោង ឃើញមែកឈើគោះតាមខ្យល់|look through the gap and see a branch tapping in the wind
B សំឡេងខ្សឹប|whispering|រកឃើញបំពង់ចាស់ ដែលនាំសំឡេងពីផ្ទះជិតខាង|find the old pipe that carries voices from next door
B សំឡេងសើច|laughter|ចាប់បានក្មេងៗដែលលាក់ខ្លួនលេងរាល់យប់|catch the children who hide and play there every night
# road@night|fog|tense|យប់គ្មានព្រះច័ន្ទ|A Night Without a Moon|tree:.85
n|យប់គ្មានព្រះច័ន្ទ {h} ដើរកាត់{a} ហើយឮ{b}។|On a moonless night {h} passed the {a} and heard {b}.|h:walk
h|គ្មាននរណារស់នៅទីនេះដប់ឆ្នាំហើយ... ចុះនរណាធ្វើសំឡេងនោះ?|Nobody has lived here for ten years... so who is making that sound?|h:scared!scared
n|តាំងពីយប់នោះមក អ្នកភូមិលែងហ៊ានចេញក្រៅពេលព្រលប់។|From that night on, nobody in the village dared go out after dusk.|h:run!scared
C មុននឹងជឿថាខ្មោច ត្រូវសួរភ្នែកនិងត្រចៀកសិន។|Before you believe in ghosts, ask your own eyes and ears.
J អ្នកយាមចាស់របស់{a} ផ្លាស់ទៅនៅភូមិឆ្ងាយ។ ទៅសួរគាត់ថា ទីនោះធ្លាប់មានអ្វី។|The old caretaker of the {a} moved to a distant village. Go and ask what used to be there.
K នៅចុងផ្លូវ ពួកគេជួបអ្នកយាមចាស់។ គាត់សើច ហើយហុចកូនសោមួយឱ្យ៖ ទីនោះគ្មានខ្មោចទេ មានតែរឿងដែលគ្មានអ្នកហ៊ានមើល។|At the end of the road the old caretaker laughed and gave them a key. There was no ghost, only something nobody dared to look at.
D យប់នោះ {b}ឮខ្លាំងជាងមុន រហូតឆ្កែទាំងភូមិព្រុស។|That night the {b} was louder than ever, and every dog in the village barked.
# haunted@night|wind|tense|ចូលទៅខាងក្នុង|Going Inside|lamp:.85
n|ទ្វារបើកដោយខ្លួនឯង ដោយសំឡេងក្រៀក... ក្រៀក...|The door opened by itself: creak... creak...|h:lantern!scared f:sneak!scared
f|{h} បើមានអ្វីចេញមក ខ្ញុំរត់មុនឯងហើយណា!|{h}, if something comes out, I am running first!|f:scared!scared
n|{b}ឮម្តងទៀត ហើយលើកនេះ វានៅជិតបំផុត។|The {b} came again, and this time it was very close.|h:shock!scared f:shock!scared
n|ចង្កៀងរលត់ភ្លាម ហើយអ្នកទាំងពីររត់ចេញមកវិញ ទាំងមិនទាន់ឃើញអ្វី។|The lamp went out, and both ran back outside without having seen a thing.|h:run!scared f:run!scared
# haunted@dawn|clear|epic|ការពិតលេចចេញ|The Truth Comes Out|chair:.85
CHANGE
n|{h} លើកចង្កៀងឡើង ដើររកប្រភពសំឡេង ហើយទីបំផុត {r}។|{h} raised the lamp, went looking for the source, and at last managed to {r}.|h:lantern f:walk
f|ត្រឹមតែប៉ុណ្ណឹង? ខ្ញុំគេងមិនលក់អស់មួយខែ ដោយសាររឿងហ្នឹង?|Is that all? I lost a month of sleep over that?|f:laugh!happy
h|ភាពងងឹតធ្វើឱ្យរឿងតូច ក្លាយជាយក្ស។|The dark makes giants out of little things.|h:laugh!happy
R {a}ត្រូវបានជួសជុល ហើយក្លាយជាបន្ទប់អានសៀវភៅសម្រាប់ក្មេងៗ។|The {a} was repaired and became a reading room for the children.
@spirit|ជួយវិញ្ញាណឱ្យរក{a}ឃើញ|help the spirit find the {a}|ghost|វិញ្ញាណ|the Spirit|f
T វិញ្ញាណ និង{a}|The Spirit and the {a}
T {a}ដែលបាត់នៅ{v}|The {a} Lost in {v}
T {h} {t} និងវិញ្ញាណរក{a}|{h} {t}, the Spirit and the {a}
A ចិញ្ចៀនមង្គលការ=Wedding Ring,សំបុត្រចុងក្រោយ=Last Letter,តុក្កតាឈើ=Wooden Doll,ក្រមាសូត្រ=Silk Krama,រូបថតគ្រួសារ=Family Photograph,ខ្លុយចាស់=Old Flute,កូនសោផ្ទះ=House Key,កងដៃ=Bracelet,សៀវភៅកំណត់ហេតុ=Diary,ផ្កាម្លិះ=Jasmine Garland
B កូនស្រីដែលនៅរង់ចាំ|a daughter still waiting|នាំវាទៅឱ្យកូនស្រី ដែលឥឡូវជាយាយចាស់|take it to the daughter, now an old woman herself
B ពាក្យសុំទោសដែលមិនបាននិយាយ|an apology never spoken|អានពាក្យសុំទោសឮៗ មុខផ្នូរចាស់|read the apology aloud before the old grave
B បទចម្រៀងដែលមិនទាន់ចប់|an unfinished song|លេងបទនោះឱ្យចប់ នៅយប់ពេញបូណ៌មី|play the song to its end on the night of the full moon
B ដើមឈើដែលនាងដាំ|a tree she had planted|ដាំកូនឈើថ្មី នៅកន្លែងដើមចាស់រលំ|plant a new tree where the old one fell
B មិត្តដែលបែកគ្នា|a parted friend|រកចៅរបស់មិត្តនោះ ហើយឱ្យពួកគេជួបគ្នា|find the friend's grandchild and bring the two families together
B ការសន្យាចាស់មួយ|an old promise|បំពេញការសន្យានោះ ដោយជូនអាហារដល់ក្មេងកំព្រា|keep the promise by feeding the orphans
# haunted@night|fog|tense|នាងក្នុងអ័ព្ទ|The Woman in the Fog|lamp:.85
n|កណ្តាលអ័ព្ទ ស្ត្រីស្លៀកសម្នាក់អណ្តែតមករក {h}។|Out of the fog a woman in white floated towards {h}.|x:float h:scared!scared
x|កុំរត់... ខ្ញុំមិនធ្វើបាបអ្នកណាទេ។ ខ្ញុំគ្រាន់តែរក{a}។|Do not run... I hurt nobody. I am only looking for the {a}.|x:float!sad
h|លោកស្រី... យំឬ? ខ្មោចក៏ចេះសោកដែរឬ?|You are... crying? Can a ghost be sad?|h:idle!surprised
C វិញ្ញាណនោះជាប់នៅទីនេះ ដោយសារ{b}។ រក{a}ឱ្យឃើញសិន ហើយចិត្តចៅនឹងប្រាប់ថាត្រូវធ្វើអ្វី។|She is bound here by {b}. Find the {a} first, and your heart will tell you what to do.
J ផ្ទះចាស់របស់នាងនៅក្បែរប្រាសាទបាក់បែក ឆ្ងាយពីភូមិ។ ចាប់ផ្តើមរកពីទីនោះ។|Her old home stood by the ruined temple, far from the village. Begin your search there.
K កាត់ផ្លូវស្ងាត់ជ្រងំ ទីបំផុតប្រាសាទចាស់ក៏លេចចេញពីក្នុងស្មៅខ្ពស់ៗ។|After a long and silent road, the old temple rose out of the tall grass.
D {a}នៅក្នុងដៃហើយ តែ {h} នៅមិនទាន់ដឹងថា ធ្វើយ៉ាងណាទើបវិញ្ញាណបានស្ងប់។|The {a} was found, but {h} still did not know how to bring the Spirit peace.
# ruins@dusk|wind|sad|រឿងរ៉ាវចាស់|The Old Story|rock:.85
n|នៅក្រោមថ្មចាស់ {f} រកឃើញ{a} រុំដោយក្រណាត់ពុក។|Under an old stone {f} found the {a}, wrapped in rotten cloth.|f:dig h:dig
f|វាត្រជាក់ណាស់... ហើយហាក់ដូចជាមានក្លិនផ្កាម្លិះ។|It is so cold... and it smells faintly of jasmine.|f:hold!surprised
h|នាងរង់ចាំវាហាសិបឆ្នាំហើយ។ កុំឱ្យនាងរង់ចាំទៀត។|She has waited fifty years for this. Let her wait no longer.|h:talk!sad
# river@dawn|fog|epic|ការលាគ្នា|The Farewell|flowers:.85
n|{h} លើក{a}ឡើង ហើយវិញ្ញាណលេចមកម្តងទៀត។|{h} held up the {a}, and the Spirit appeared once more.|h:hold x:float
CHANGE
h|ខ្ញុំសន្យា។ ខ្ញុំនឹង{r}។|I promise. I will {r}.|h:talk
x|អរគុណកូន។ ឥឡូវខ្ញុំអាចទៅផ្ទះបានហើយ។|Thank you, child. Now I can go home.|x:wave!happy f:wave!sad
R តាំងពីព្រឹកនោះមក គេលែងឃើញអ័ព្ទនៅទីនោះ ហើយផ្កាម្លិះរីកពេញមាត់ផ្លូវ។|From that morning the fog never came back, and jasmine bloomed all along the road.
@curse!late|ដោះបណ្តាសារបស់{a}|break the curse of the {a}
T បណ្តាសា{a}|The Curse of the {a}
T {a}ចុងភូមិ{v}|The {a} at the Edge of {v}
T {h} {t} និងបណ្តាសា{a}|{h} {t} and the Curse of the {a}
A ដើមជ្រៃ=Banyan Tree,ស្ពានចាស់=Old Bridge,រូបចម្លាក់ថ្ម=Stone Statue,បឹងខ្មៅ=Black Lake,កញ្ចក់បុរាណ=Antique Mirror,ស្គរស្បែក=Hide Drum,ផ្លូវបែកជាបួន=Crossroads,តុក្កតាក្រហម=Red Doll,ទូកខ្មៅ=Black Boat,របាំងមុខ=Dance Mask
B អ្នកភូមិឈឺម្តងម្នាក់|villagers fall ill one by one|ពិនិត្យទឹកផឹក ហើយរកឃើញធុងថ្នាំចាស់លិចក្នុងទឹក|test the drinking water and find old chemical drums sunk in it
B ភ្លើងចម្លែករាល់យប់|strange lights every night|តាមពន្លឺទៅ ឃើញអ្នករត់ពន្ធកាប់ឈើ|follow the lights and find illegal loggers
B សត្វបាត់ម្តងមួយ|animals vanish one by one|រកឃើញរណ្តៅចាស់ ហើយជួយសត្វទាំងអស់ឡើងវិញ|find the old pit and help every animal out
B ដំណាំងាប់ជារង្វង់|crops die in a circle|ជីកដីកណ្តាលរង្វង់ ឃើញអំបិលដែលគេកប់|dig at the centre and find buried salt
B គ្រប់គ្នាសុបិនដូចគ្នា|everyone has the same dream|ប្រមូលគ្នានិទានសុបិន ហើយដឹងថាវាមកពីរឿងចាស់មួយ|share the dreams aloud and learn they come from one old tale
B នាឡិកាឈប់ម៉ោងដដែល|every clock stops at one hour|រកឃើញថ្មមេដែកធំ នៅក្រោមដី|find a huge lodestone under the ground
# village@dusk|wind|tense|ពាក្យព្រមាន|The Warning|sign:.85
n|គេនិយាយថា អ្នកណាប៉ះ{a} នឹងត្រូវបណ្តាសា។ ហើយឥឡូវ {b}។|They say whoever touches the {a} is cursed. And now {b}.|h:think
f|{h}! អ្នកភូមិរៀបចំឥវ៉ាន់រត់ចោលភូមិអស់ហើយ!|{h}! People are packing up to leave the village!|f:run!scared
h|បើយើងរត់ទាំងអស់ នរណានឹងរកការពិត?|If we all run, who will find out the truth?|h:talk
C បណ្តាសាដែលខ្លាំងបំផុត គឺភាពមិនដឹង។ ទៅមើលដោយភ្នែកខ្លួនឯង។|The strongest curse is not knowing. Go and see with your own eyes.
J ចាស់ម្នាក់ដែលចាំរឿង{a} រស់នៅស្រុកឆ្ងាយ។ ទៅសួរថា រឿងនេះចាប់ផ្តើមពីណា។|Someone who remembers the story of the {a} lives far away. Go and ask how it all began.
K នៅចុងផ្លូវ ចាស់នោះប្រាប់ពួកគេថា ពីមុន{a}មិនដែលធ្វើបាបអ្នកណាទេ។ រឿងចម្លែកទើបតែកើតថ្មីៗ។|At the end of the road they learned that the {a} had never harmed anyone before. The strange events were something new.
D នៅក្នុងភូមិ ផ្ទះពាក់កណ្តាលបិទទ្វារចោលហើយ ព្រោះគេជឿលើបណ្តាសា។|Half the houses in the village stood empty, for people believed in the curse.
# forest@night|fog|tense|ក្បែរ{a}|Near the {a}|tree:.85
n|ម៉ោងដប់ពីរយប់ ពួកគេលាក់ខ្លួនចាំមើល{a}។|At midnight they hid and watched the {a}.|h:kneel!scared f:kneel!scared
f|ខ្ញុំឮសំឡេងបេះដូងឯង... ឬក៏បេះដូងខ្ញុំ?|I can hear your heart... or is it mine?|f:scared!scared
h|មើលនោះ! មានអ្វីកម្រើក!|Look there! Something moved!|h:point!surprised
# village@dawn|clear|epic|បណ្តាសាត្រូវដោះ|The Curse Is Broken|well:.85
CHANGE
n|{h} មិនរត់ទេ។ {h} {r}!|{h} did not run, but stayed to {r}!|h:dig f:shock!surprised
h|គ្មានបណ្តាសាទេ! មានតែរឿងមួយដែលគ្មានអ្នកណាហ៊ានសួរ!|There is no curse! Only a question nobody dared to ask!|h:talk
n|អ្នកភូមិស្ងាត់មាត់ រួចម្តងម្នាក់ៗ ដាក់ឥវ៉ាន់ចុះវិញ។|The villagers fell silent, and one by one put their bags back down.|h:nod f:clap!happy
R គេសម្អាត និងជួសជុលគ្រប់យ៉ាង ហើយ{a}ក្លាយជាកន្លែងដែលគេមោទនភាព។|Everything was cleaned and mended, and the {a} became a place the village was proud of.
@stay!late|នៅឱ្យដល់ភ្លឺក្នុង{a}|stay until dawn in the {a}|ghost|ស្រមោលស|the White Shadow|m
T មួយយប់ក្នុង{a}|One Night in the {a}
T {h} {t} មួយយប់ក្នុង{a}|{h} {t} and the Night in the {a}
T {a}នៃ{v}៖ យប់មួយ|The {a} of {v}: One Night
A ផ្ទះអ្នកនេសាទ=Fisherman's House,វិមានចាស់=Old Mansion,សណ្ឋាគារចាស់=Old Hotel,ផ្ទះគ្រូថ្នាំ=Healer's House,រោងល្ខោន=Old Theatre,ផ្ទះជាងឈើ=Carpenter's House,មន្ទីរពេទ្យចាស់=Old Hospital,ស្ថានីយរថភ្លើង=Train Station,ផ្ទះជាងទង=Goldsmith's House,កប៉ាល់លិច=Sunken Ship
B ភ្លើងរលត់ទាំងអស់|every light goes out|និយាយលេងសើចជាមួយស្រមោលនោះ រហូតវាសើចតាម|tell the shadow jokes until it laughs along
B ទ្វារចាក់សោខ្លួនឯង|the doors lock themselves|សុំអនុញ្ញាតដោយគួរសម ទើបទ្វារបើក|ask politely, and the doors open
B គ្រឿងសង្ហារឹមហោះ|the furniture flies|រៀបចំផ្ទះឱ្យស្អាត ដូចម្ចាស់ចូលចិត្ត|tidy the house the way its owner loved it
B កញ្ចក់បង្ហាញមុខអ្នកផ្សេង|the mirror shows another face|ហៅឈ្មោះពិតរបស់អ្នកក្នុងកញ្ចក់|call the one in the mirror by the right name
B ស្រមោលសុំលេងល្បែង|the shadow asks to play|លេងឡុកអុកជាមួយវា ហើយព្រមចាញ់ដោយស្មោះ|play chess with it and lose gracefully
B សំឡេងរាប់ថយក្រោយ|a voice counts backwards|រាប់ទៅមុខវិញជាមួយវា រហូតព្រះអាទិត្យរះ|count forwards together with it until sunrise
# village@dusk|clear|funny|ការភ្នាល់|The Bet|chair:.85
f|គ្មាននរណានៅក្នុង{a}បានដល់ភ្លឺទេ។ ហ៊ានភ្នាល់អត់?|Nobody has ever lasted until dawn in the {a}. Dare to bet?|f:point!happy h:idle
h|ហ៊ាន! តែ... ឯងត្រូវទៅជាមួយខ្ញុំ។|I dare! But... you are coming with me.|h:scared
n|បើឈ្នះ ភូមិនឹងបានប្រើ{a}ធ្វើសាលា។ បើចាញ់ វានឹងត្រូវវាយចោល។|If they won, the {a} would become a school. If they lost, it would be torn down.|h:carry f:carry
C ខ្មោចភាគច្រើនមិនចង់ឱ្យយើងភ័យទេ វាគ្រាន់តែឯកា។ កុំរត់ ចូរស្តាប់វាសិន។|Most ghosts do not want to frighten us; they are only lonely. Do not run. Listen first.
J ទៅយកកូនសោចាស់សិន។ ចៅរបស់ម្ចាស់ដើមទុកវា នៅស្រុកម្ខាងទៀត។|First fetch the old key. The first owner's grandchild keeps it, in the next district.
K ពួកគេបានកូនសោមក ព្រមទាំងរឿងមួយ៖ ម្ចាស់ចាស់ចូលចិត្តមានភ្ញៀវណាស់។|They got the key, and a story with it: the old owner had loved having guests.
D យប់ភ្នាល់ជិតមកដល់ ហើយ {h} ចាប់ផ្តើមស្តាយក្រោយ ដែលបាននិយាយថា «ហ៊ាន»។|The night of the bet was near, and {h} began to regret having said "I dare".
# haunted@night|storm|tense|ម៉ោងដប់ពីរ|Midnight|lamp:.85
n|ម៉ោងដប់ពីរគត់ {b}។ ស្រមោលសមួយលេចចេញពីជញ្ជាំង។|At the stroke of twelve, {b}. A white shadow came out of the wall.|x:float h:shock!scared f:shock!scared
x|ចេញទៅ... ចេញទៅ...|Leave... leave...|x:float!angry
f|បាទ បាទ! កំពុងចេញ! {h} លែងអាវខ្ញុំ!|Yes, yes! Leaving! {h}, let go of my shirt!|f:run!scared
# haunted@dawn|clear|happy|មុនព្រះអាទិត្យរះ|Just Before Sunrise|chair:.85
h|ចាំសិន។ ខ្ញុំមិនទៅទេ។ ខ្ញុំចង់ស្គាល់អ្នក។|Wait. I am not leaving. I want to know you.|h:talk x:idle
CHANGE
n|{h} សាក{r}។ ស្រមោលសឈប់ស្ងៀម។|{h} tried to {r}. The white shadow stood still.|h:nod x:idle!surprised
x|ជាងរយឆ្នាំហើយ គ្មាននរណានិយាយរកខ្ញុំបែបនេះទេ។ អរគុណ។|In a hundred years nobody has spoken to me like this. Thank you.|x:dance!happy f:laugh!happy
R {a}ក្លាយជាសាលារៀន ហើយគេនិយាយថា នៅយប់ខ្លះ មានអ្នកលួចលុបក្តារខៀនឱ្យគ្រូ។|The {a} became a school, and some nights, they say, someone still cleans the blackboard.`,

  comedy: `
@machine!early|ធ្វើឱ្យ{a}ឈប់បង្ករឿង|stop the {a} from causing trouble|robot|ប៊ូប៊ូ|Bubu|m
T {a}ឆ្កួត|The Crazy {a}
T {h} {t} និង{a}|{h} {t} and the {a}
T {a}ចូលភូមិ{v}|The {a} Comes to {v}
A ម៉ាស៊ីនដាំបាយ=Rice Machine,ម៉ាស៊ីនបោកខោអាវ=Laundry Machine,អង្រែស្វ័យប្រវត្តិ=Self-Dancing Broom,ម៉ាស៊ីនកាត់សក់=Haircut Machine,កង់ហោះ=Flying Bicycle,ម៉ាស៊ីនបកប្រែភាសាមាន់=Chicken Translator,ឆ័ត្រឆ្លាត=Smart Umbrella,ម៉ាស៊ីនធ្វើការងារសាលា=Homework Machine,កៅអីដើរបាន=Walking Chair,ម៉ាស៊ីនដាស់ពីគេង=Wake-Up Machine
B ស្តាប់បញ្ជាបញ្ច្រាស|it does the opposite|បញ្ជាវាឱ្យធ្វើបញ្ច្រាសនឹងអ្វីដែលចង់បាន|order the opposite of what they want
B លង់ស្នេហ៍ទូទឹកកក|it falls in love with a fridge|រៀបមង្គលការឱ្យវាជាមួយទូទឹកកក|hold a wedding for it and the fridge
B ហៅគ្រប់គ្នាថាម៉ាក់|it calls everyone Mama|ច្រៀងបំពេរឱ្យវាគេង រួចដកថ្មចេញ|sing it to sleep, then take out the battery
B ចង់ក្លាយជាតារាចម្រៀង|it wants to be a pop star|ឱ្យវាច្រៀងលើឆាក រហូតអស់ថ្ម|let it sing on stage until the battery dies
B ខ្លាចមាន់|it is afraid of chickens|នាំមាន់មួយហ្វូងមកឈរយាម|bring a flock of chickens to stand guard
B ធ្វើអ្វីៗច្រើនពេក|it never stops at one|រកឃើញប៊ូតុង «គ្រប់ហើយ» ដែលគេដំឡើងក្រោមកំប៉េះ|find the "enough" button fitted underneath
# lab@day|clear|funny|ស្នាដៃឆ្នើម|The Masterpiece|computer:.85
h|សូមអបអរ {a}! ស្នាដៃដែលនឹងផ្លាស់ប្តូរពិភពលោក!|Behold the {a}! The invention that will change the world!|h:cheer!happy x:idle
x|ប៊ីប! ខ្ញុំឈ្មោះ {x}។ ខ្ញុំបញ្ជា{a}។ ខ្ញុំមិនទទួលខុសត្រូវលើអ្វីទាំងអស់។|Beep! I am {x}. I run the {a}. I accept no responsibility whatsoever.|x:wave!happy
n|មានបញ្ហាតូចមួយ៖ {b}។ ហើយវាទើបតែរត់ចេញតាមទ្វារ។|There was one small problem: {b}. And it had just run out of the door.|h:shock!surprised x:run
C កាល{ep}នៅក្មេង ម៉ាស៊ីនមានតែពីរយ៉ាង៖ ដើរ និងវាយវា។ តែអានេះមានចិត្ត ត្រូវយល់វាសិន។|When I was young, machines had two settings: on, and hit it. But this one has feelings. Understand it first.
J ជាងចាស់ដែលលក់គ្រឿងឱ្យចៅ រស់នៅឆ្ងាយបន្តិច។ ទៅសួរគាត់ មុនវាយកមួក{ep}ដែរ!|The old mechanic who sold you the parts lives some way off. Go and ask, before it takes my hat as well!
K នៅចុងផ្លូវ ជាងចាស់មើលគំនូរម៉ាស៊ីន រួចសើច៖ វាមិនខូចទេ វាគ្រាន់តែគ្មានអ្នកយល់។|At the end of the road the old mechanic looked at the plans and laughed. It was not broken, only misunderstood.
D ពេលនោះ {a}កំពុងបង្ករឿងពេញភូមិ ហើយមេភូមិកំពុងស្វែងរកម្ចាស់វា។|Meanwhile the {a} was causing trouble all over the village, and the chief was looking for its owner.
# market@day|clear|funny|ចលាចលក្នុងផ្សារ|Chaos in the Market|basket:.85
n|ក្នុងផ្សារ {a}កំពុងធ្វើឱ្យមនុស្សរត់ប្រាសអាយុ។|In the market the {a} had people running for their lives.|h:run f:run
f|វាទើបតែយកមួកលោកមេភូមិ! គាត់គ្មានសក់ទេ {h}!|It just took the village chief's hat! He has no hair, {h}!|f:laugh!happy
h|កុំសើច! ជួយចាប់វាសិន!|Do not laugh! Help me catch it first!|h:run!scared
# village@dusk|clear|funny|ផែនការដ៏អស្ចារ្យ|The Brilliant Plan|table:.85
CHANGE
h|ផែនការគឺ៖ {r}! កុំសួរថាហេតុអ្វី!|The plan is to {r}! Do not ask why!|h:point
x|ប៊ីប! តក្កវិជ្ជាមិនត្រឹមត្រូវ តែសប្បាយណាស់!|Beep! The logic is wrong, but it is so much fun!|x:dance!happy f:laugh!happy
n|{a}ញ័រម្តង ពីរដង រួចឈប់ស្ងៀម ហើយទះដៃឱ្យខ្លួនឯង។|The {a} shook once, shook twice, stopped, and gave itself a round of applause.|h:cheer!happy x:clap!happy
R {a}ឥឡូវមានការងារល្អ គឺធ្វើឱ្យក្មេងៗសើច រៀងរាល់ថ្ងៃអាទិត្យ។|The {a} now has a good job: making children laugh every Sunday.
@lie!early|លាក់រឿង{a}កុំឱ្យគេដឹង|keep anyone from learning about the {a}
T រឿង{a}|The Affair of the {a}
T ការកុហករបស់ {h} {t} អំពី{a}|{h} {t} and the Fib About the {a}
T ភូមិ{v}ភ្ញាក់ផ្អើល៖ {a}|{v} in Uproar: The {a}
A សម្លម្ជូរខ្លោច=Burnt Soup,ចានបែក=Broken Plates,ខោហាលបាត់=Missing Trousers,មាន់លាបពណ៌=Painted Chicken,ពងមាន់មួយរយ=Hundred Eggs,សក់ក្លែងក្លាយ=Wig,ទុរេនលាក់ក្រោមគ្រែ=Durian Under the Bed,ឆ្កែពាក់វ៉ែនតា=Dog in Glasses,នំខួបកំណើត=Birthday Cake,ស្បែកជើងម្ខាង=Single Shoe
B គេស្មានថាមានចោរ|everyone thinks there is a thief|សារភាពមុខគ្រប់គ្នា រួចសុំទោសដោយចម្អិនអាហារឱ្យ|confess to everyone and cook them a meal to say sorry
B គេស្មានថាមានអព្ភូតហេតុ|everyone thinks it is a miracle|បង្ហាញដោយដៃខ្លួនឯង ថាវាកើតឡើងយ៉ាងម៉េច|show with their own hands how it happened
B មេភូមិមកទស្សនា|the village chief pays a visit|ឱ្យមេភូមិភ្លក់ការពិត ដោយមិនលាក់អ្វីទៀត|let the chief see the truth and hide nothing more
B ម្តាយក្មេកមកដល់មុនពេល|the mother-in-law comes early|សើចជាមួយគ្នា ហើយប្រាប់រឿងតាំងពីដើម|laugh about it together and tell the whole story
B អ្នកកាសែតមកថត|a reporter comes to film|និយាយការពិតចំមុខកាមេរ៉ា ទាំងអៀនខ្លួន|tell the truth to the camera, red face and all
B គេចង់ធ្វើបុណ្យឱ្យវា|the village plans a festival for it|ប្រែបុណ្យនោះជាថ្ងៃនៃការនិយាយការពិត|turn the festival into a day of telling the truth
# kitchen@day|clear|funny|ឧប្បត្តិហេតុតូច|A Small Accident|table:.8
n|រឿងទាំងអស់ចាប់ផ្តើមពី{a}។|It all began with the {a}.|h:shock!surprised
h|គ្មានអ្នកណាឃើញទេ... បើមានគេសួរ ខ្ញុំថាខ្យល់ធ្វើ!|Nobody saw... if anyone asks, I will say it was the wind!|h:sneak!scared
n|តែការកុហកតូចមួយ ចេះកើតកូន។ មុនថ្ងៃត្រង់ {b}។|But a small lie has children. Before noon, {b}.|h:scared!scared
C កុហកមួយ ត្រូវការកុហកដប់ទៀតមកចិញ្ចឹម។ តែការពិត ចិញ្ចឹមខ្លួនឯងបាន។|One lie needs ten more to feed it. The truth can feed itself.
J ទៅសុំទោសអ្នកដែលជឿពាក្យចៅសិន ម្តងម្នាក់ៗ។ ដល់ចុងផ្លូវ ចៅនឹងហ៊ាននិយាយការពិត។|First say sorry to those who believed you, one by one. By the end of the road you will dare to tell the truth.
K {h} សុំទោសបានច្រើននាក់ហើយ។ នៅសល់តែអ្នកភូមិទាំងអស់គ្នា។|{h} had said sorry to many people. Now only the whole village was left.
D តែពាក្យកុហករត់លឿនជាងជើង។ ឥឡូវភូមិក្បែរៗក៏និយាយពី{a}ដែរ។|But a lie runs faster than any feet. Now even the next villages were talking about the {a}.
# home@dusk|clear|funny|ការកុហកលេខប្រាំពីរ|Lie Number Seven|chair:.85
f|ចាំមើល៍... មុននេះឯងថាខ្យល់ រួចថាឆ្មា ឥឡូវថាមនុស្សភពក្រៅ?|Let me see... first it was the wind, then the cat, and now aliens?|f:talk h:idle
h|ឆ្មារបស់មនុស្សភពក្រៅ! ពេលមានខ្យល់!|The aliens' cat! On a windy day!|h:talk!scared
f|{h}... ឯងកុហកអាក្រក់ជាងឯងច្រៀងទៅទៀត។|{h}... you lie even worse than you sing.|f:laugh!happy
# village@day|clear|happy|ការពិតចេញមក|Out With the Truth|drum:.85
n|អ្នកភូមិទាំងអស់មកជួបជុំ ដើម្បីដឹងរឿង{a}។|The whole village gathered to hear about the {a}.|h:idle!scared f:idle
CHANGE
n|{h} ដកដង្ហើមវែងមួយ ហើយសម្រេចចិត្ត{r}។|{h} took one long breath and decided to {r}.|h:sampeah
n|ស្ងាត់មួយភ្លែត... រួចភូមិទាំងមូលសើចរហូតឈឺពោះ។|A moment of silence... and then the whole village laughed until it hurt.|h:shock!surprised f:laugh!happy
R គ្មានអ្នកណាខឹងទេ។ គេគ្រាន់តែហៅ {h} ថា «អ្នកជំនាញ{a}» រហូតសព្វថ្ងៃ។|Nobody was angry. They only call {h} "the expert on the {a}" to this day.
@swap!early|ដោះស្រាយរឿងច្រឡំ{a}មុនថ្ងៃបុណ្យ|clear up the mix-up of the {a} before the festival
T ច្រឡំ{a}|The {a} Mix-Up
T {h} {t} ច្រឡំ{a}|{h} {t} and the Wrong {a}
T ច្រឡំ{a}នៅ{v}|The {a} Mix-Up in {v}
A កាបូប=Suitcase,សំបុត្រស្នេហា=Love Letter,ទូរស័ព្ទ=Phone,ឈុតមង្គលការ=Wedding Suit,កញ្ចប់អាហារ=Lunch Box,មួក=Hat,សៀវភៅរូបមន្ត=Recipe Book,វ៉ែនតា=Glasses,ឆ័ត្រ=Umbrella,កញ្ចប់កាដូ=Gift Box
B ម្ចាស់ពិតជាគ្រូសាលា|the real owner is the headteacher|ដូរវាវិញ ពេលគ្រូកំពុងរាំក្នុងពិធី|swap it back while the headteacher is dancing
B វាត្រូវគេដាក់ដេញថ្លៃ|it is up for auction|ដេញថ្លៃដោយចម្រៀង ជំនួសលុយ|bid with a song instead of money
B ឆ្កែពាំវាទៅបាត់|a dog runs off with it|ដូរវាជាមួយឆ្កែ ដោយសាច់ក្រកមួយចង្កោម|trade with the dog for a string of sausages
B មនុស្សបីនាក់ច្រឡំដូចគ្នា|three people make the same mistake|ឱ្យទាំងបីនាក់ឈរជារង្វង់ ហើយហុចទៅស្តាំ|stand all three in a circle and pass to the right
B វានៅក្នុងឡានក្រុង|it leaves on the bus|ជិះកង់កាត់វាលស្រែ ឱ្យទាន់ឡាន|cycle across the fields to catch the bus
B គេយកវាទៅធ្វើអំណោយ|it is given away as a present|ប្រាប់ការពិត ហើយសុំដូរដោយនំមួយថាស|tell the truth and swap it for a tray of cakes
# town@dawn|clear|funny|របស់ខុស|The Wrong One|table:.85
n|{h} ប្រញាប់ចេញពីហាង ហើយកាន់{a}មកខុស។|{h} hurried out of a shop with the wrong {a}.|h:walk
h|ចាំមើល៍... នេះមិនមែន{a}ខ្ញុំទេ!|Wait a moment... this is not my {a}!|h:shock!surprised
n|ហើយរឿងកាន់តែអាក្រក់ ព្រោះ{b}។|And it got worse, because {b}.|h:scared!scared
C កុំដោះរឿងច្រឡំ ដោយបង្កើតរឿងច្រឡំថ្មី។ ឈប់រត់ ហើយគិតមួយភ្លែតសិន។|Never fix a muddle by making a new one. Stop running and think for a moment.
J ទៅតាមផ្លូវដែលវាបានទៅ ហើយសួរគេដោយគួរសម។ អ្នកដែលចេះសួរ មិនវង្វេងទេ។|Follow the way it went and ask people politely. Those who ask do not get lost.
K សួរអស់ដប់ប្រាំពីរនាក់ ទីបំផុតពួកគេដឹងថាត្រូវទៅរក{a}នៅឯណា។|After asking seventeen people, they finally knew where to look for the {a}.
D ថ្ងៃបុណ្យជិតមកដល់ ហើយ{a}នៅតែក្នុងដៃអ្នកដទៃ។|The festival was near, and the {a} was still in the wrong hands.
# town@day|clear|funny|ការដេញតាម|The Chase|sign:.85
n|{h} និង {f} ដេញតាម{a} ឆ្លងផ្លូវបី ផ្សារពីរ និងមង្គលការមួយ។|{h} and {f} chased the {a} through three streets, two markets and one wedding.|h:run f:run
f|កូនកំលោះគិតថាឯងជាភ្ញៀវ! គាត់ឱ្យឯងច្រៀងមួយបទ!|The groom thinks you are a guest! He wants a song from you!|f:laugh!happy h:idle
h|ខ្ញុំច្រៀងរួចហើយ! ហេតុនេះហើយបានជាគេដេញយើងចេញ!|I did sing! That is why they threw us out!|h:run!scared
# market@dusk|clear|happy|ដោះស្រាយចប់|All Sorted|basket:.85
CHANGE
h|ខ្ញុំមានគំនិតហើយ! យើង{r}!|I have an idea! We {r}!|h:point!happy
n|វាជាផែនការឆ្កួតបំផុត ដែលគេធ្លាប់ឃើញ ហើយវាបានផល។|It was the silliest plan anyone had ever seen, and it worked.|h:run f:clap!happy
h|{a}ខ្ញុំ! ខ្ញុំនឹកឯងណាស់!|My {a}! I missed you so much!|h:dance!happy f:laugh!happy
R {h} សរសេរឈ្មោះលើ{a}ដោយអក្សរធំៗ... តែសរសេរឈ្មោះខុស។|{h} wrote a name on the {a} in big letters... and spelled it wrong.
@show!late|សម្តែង{a}ឱ្យបានជោគជ័យ|put on a successful {a}
T {a}នៅភូមិ{v}|The {a} of {v}
T {h} {t} ក្នុងឆាក{a}|{h} {t} and the {a}
T {a}ដ៏មហាវិនាស|The Disastrous {a}
A ល្ខោនស្រមោល=Shadow Play,មហោស្រព=Concert,ការប្រកួតចម្អិន=Cooking Show,ល្ខោននិយាយ=Stage Play,កម្មវិធីអាយ៉ៃ=Ayai Show,របាំត្រុដិ=Trot Dance,ការបង្ហាញម៉ូដ=Fashion Show,សៀកភូមិ=Village Circus,ការបង្ហាញវេទមន្ត=Magic Show,កម្មវិធីវិទ្យុ=Radio Show
B តួឯកបាត់សំឡេង|the star loses their voice|ឱ្យគោមួយក្បាលធ្វើសំឡេងជំនួស|let an ox do the voice instead
B ឆាកបាក់ពាក់កណ្តាល|half the stage falls down|សម្តែងលើខ្នងរទេះគោ ជុំវិញអ្នកមើល|perform on an oxcart driving round the audience
B គ្មានអ្នកមើល|nobody comes to watch|សម្តែងឱ្យមាន់និងទាមើល រហូតមនុស្សចង់ដឹង|perform for the chickens and ducks until people grow curious
B ភ្លើងដាច់|the power goes out|ឱ្យក្មេងៗកាន់ចង្កៀងឡើងលើឆាក|bring the children on stage with lamps
B សំលៀកបំពាក់ខុសកញ្ចប់|the wrong costumes arrive|ពាក់សំលៀកបំពាក់ខុសនោះ ហើយធ្វើដូចជាចេតនា|wear them anyway and pretend it was planned
B គ្រប់គ្នាភ្លេចពាក្យ|everyone forgets their lines|ឱ្យអ្នកមើលប្រាប់ថាត្រូវនិយាយអ្វី|ask the audience what to say next
# festival@day|clear|happy|ប្រធានថ្មី|The New Director|drum:.85
n|មេភូមិប្រកាសឱ្យ {h} រៀបចំ{a} សម្រាប់បុណ្យភូមិ។|The village chief put {h} in charge of the {a} for the festival.|h:shock!surprised
h|ខ្ញុំមិនដែលធ្វើទេ តែខ្ញុំមានមួកប្រធានហើយ។ ប៉ុណ្ណឹងគ្រប់ហើយ!|I have never done it, but I own a director's hat. That is enough!|h:cheer!happy
n|នៅសល់តែបីថ្ងៃទៀត ហើយដំណឹងអាក្រក់ដំបូងមកដល់៖ {b}។|With only three days left the first bad news came: {b}.|h:scared!scared
C ឆាកល្អបំផុត គឺឆាកដែលមានរឿងខុស ហើយគេនៅតែសើច។ កុំខ្លាចខុស ខ្លាចតែឈប់។|The best show is one where things go wrong and people laugh anyway. Do not fear mistakes, only stopping.
J ទៅរកសិល្បករចាស់ម្នាក់នៅភូមិឆ្ងាយ។ គាត់ធ្លាប់ធ្វើឱ្យមនុស្សមួយស្រុកសើច។|Go and find an old performer in a distant village, who once made a whole district laugh.
K នៅចុងផ្លូវ សិល្បករចាស់ឱ្យពាក្យមួយឃ្លា៖ អ្នកមើលចង់សប្បាយ មិនមែនចង់ឃើញភាពល្អឥតខ្ចោះទេ។|At the end of the road the old performer gave them one sentence: people come to enjoy themselves, not to see perfection.
D យប់សម្តែងជិតមកដល់ តែគ្មានអ្វីរួចរាល់សូម្បីមួយ។|Show night was near, and not one thing was ready.
# village@dusk|clear|funny|ការហាត់សម|The Rehearsal|chair:.85
f|ខ្ញុំសម្តែងជាដើមឈើ។ ដើមឈើមានពាក្យនិយាយទេ?|I am playing a tree. Does the tree have any lines?|f:idle h:read
h|មាន! ឯងនិយាយថា «ស្រាក... ស្រាក...» ដោយមនោសញ្ចេតនា!|Yes! You say "Rustle... rustle..." with deep feeling!|h:talk
f|ស្រាក... ស្រាក... ខ្ញុំសុំឡើងប្រាក់ខែ។|Rustle... rustle... I would like a raise.|f:dance!happy h:laugh!happy
# festival@night|clear|happy|យប់សម្តែង|Show Night|lamp:.85
n|វាំងននបើកឡើង ហើយអ្វីៗខុសទាំងអស់ តាំងពីនាទីដំបូង។|The curtain rose, and everything went wrong from the first minute.|h:shock!scared f:shock!scared
CHANGE
h|កុំឈប់! យើង{r}!|Do not stop! We {r}!|h:point
n|អ្នកមើលសើចរហូតធ្លាក់ពីកៅអី ហើយទាមទារឱ្យសម្តែងម្តងទៀត។|The audience laughed until they fell off their chairs and shouted for more.|h:dance!happy f:dance!happy
R ឆ្នាំក្រោយ គេសុំឱ្យ{a}ខុសដូចឆ្នាំនេះបេះបិទ។|The next year everyone asked for the {a} to go wrong in exactly the same way.`,

  health: `
@match!late|ឈ្នះការប្រកួត{a}|win the {a}
T ជើងឯក{a}ភូមិ{v}|The {a} Champion of {v}
T {h} {t} និងការប្រកួត{a}|{h} {t} and the {a}
T ថ្ងៃប្រកួត{a}|The Day of the {a}
A បាល់ទាត់=Football Cup,រត់ម៉ារ៉ាតុង=Marathon,ហែលទឹក=Swimming Race,ជិះកង់=Bicycle Race,ទាញព្រ័ត្រ=Tug of War,លោតអន្ទាក់=Jumping Contest,បាល់ទះ=Volleyball Cup,ល្បុក្កតោ=Bokator Contest,អុំទូក=Rowing Race,លើកទម្ងន់=Weightlifting Contest
B របួសកជើង|a sprained ankle|សម្រាកឱ្យជា រួចហាត់ឡើងវិញម្តងបន្តិចៗតាមគ្រូពេទ្យប្រាប់|rest until it heals, then train again step by step as the doctor says
B គ្មានស្បែកជើង|no shoes to run in|ហាត់ជើងទទេលើខ្សាច់ ហើយមិនអៀននឹងគេ|train barefoot on the sand without shame
B ក្រុមបែកបាក់|a team that argues|ឱ្យម្នាក់ៗសាកធ្វើតួនាទីអ្នកដទៃ|have everyone try another player's place
B គូប្រកួតខ្លាំងបំផុត|an unbeaten rival|រៀនពីគូប្រកួត ហើយប្រកួតដោយគោរពគ្នា|learn from the rival and compete with respect
B គេងមិនគ្រប់|too little sleep|គេងឱ្យបានប្រាំបីម៉ោង ហើយទុកទូរស័ព្ទឆ្ងាយពីគ្រែ|sleep eight hours and keep the phone away from the bed
B ហាត់លើសកម្លាំង|training too hard|ហាត់តិចតែរាល់ថ្ងៃ ហើយសម្រាកមួយថ្ងៃក្នុងសប្តាហ៍|train a little every day and rest one day a week
# park@dawn|clear|happy|ផ្លាកប្រកាស|The Poster|sign:.85
n|ផ្លាកមួយប្រកាសពីការប្រកួត{a} នៅចុងខែនេះ។|A poster announced the {a} at the end of the month.|h:read
h|នេះជាក្តីសុបិនរបស់ខ្ញុំ តាំងពីតូច! ខ្ញុំចូលប្រកួត!|This has been my dream since I was small! I am joining!|h:jump!happy
n|តែនៅថ្ងៃហាត់ដំបូង បញ្ហាមួយលេចឡើង គឺ{b}។|But on the first day of training came a problem: {b}.|h:squat!sad
C រាងកាយមិនមែនជាម៉ាស៊ីនទេ។ ត្រូវស្តាប់វា៖ {r}។|The body is not a machine. Listen to it: {r}.
J មានគ្រូបង្វឹកចាស់ម្នាក់ នៅជើងភ្នំ។ ទៅសុំរៀនពីគាត់ តែកុំប្រញាប់ណា។|There is an old coach at the foot of the mountain. Go and ask to learn, but take your time.
K នៅចុងផ្លូវ គ្រូចាស់ទទួលពួកគេជាសិស្ស ហើយបង្រៀនឱ្យស្តាប់ដង្ហើមខ្លួនឯង មុនស្តាប់អ្នកដទៃ។|At the end of the road the old coach took them in and taught them to listen to their own breath before anyone else.
D តែអ្នកប្រកួតដទៃហាត់ច្រើនឆ្នាំមកហើយ។ {h} ចាប់ផ្តើមសង្ស័យលើខ្លួនឯង។|But the others had trained for years, and {h} began to doubt.
# park@dusk|clear|happy|ហាត់ជាមួយគ្នា|Training Together|ball:.85
f|មួយ ពីរ មួយ ពីរ! លើកជង្គង់ឱ្យខ្ពស់ {h}!|One, two, one, two! Knees up, {h}!|f:jacks h:jacks
n|ថ្ងៃទីមួយ {h} ហត់។ ថ្ងៃទីដប់ {h} ញញឹម។ ថ្ងៃទីសាមសិប {h} រួចរាល់។|Day one, {h} gasped. Day ten, {h} smiled. Day thirty, {h} was ready.|h:squat f:stretch
h|ខ្ញុំមិនទាន់ល្អជាងគេទេ តែខ្ញុំល្អជាងខ្ញុំពីម្សិលមិញ។|I am not better than everyone yet, but I am better than I was yesterday.|h:stretch!happy
# park@day|clear|epic|ថ្ងៃប្រកួត|Match Day|trophy:.85
n|ទីលានពេញដោយសំឡេងស្រែក។ ដៃ {h} ត្រជាក់ស្រេប។|The ground roared. {h}'s hands were cold as ice.|h:idle!scared f:cheer!happy
CHANGE
h|ខ្ញុំត្រៀមខ្លួនហើយ។ ខ្ញុំបានរៀន{r}។|I am ready. I have learned to {r}.|h:nod
n|រហូតដល់វិនាទីចុងក្រោយ {h} មិនបន្ថយឡើយ ហើយហ្វូងមនុស្សក្រោកឈរទាំងអស់។|Until the last second {h} never slowed, and the whole crowd rose to its feet.|h:run f:jump!happy
R {h} ទទួលពានរង្វាន់{a} ហើយប្រគល់វាឱ្យក្មេងៗកាន់ថតរូប។|{h} received the {a} trophy and let the children hold it for a photo.
@habit|ឈប់ទម្លាប់{a}|break the habit of {a}
T សាមសិបថ្ងៃគ្មាន{a}|Thirty Days Without {a}
T {h} {t} និងទម្លាប់{a}|{h} {t} and the Habit of {a}
T ភូមិ{v}ឈប់{a}|{v} Gives Up {a}
A ផឹកទឹកផ្អែម=Sugary Drinks,គេងយប់ជ្រៅ=Staying Up Late,លេងទូរស័ព្ទ=Phone Games,រំលងអាហារពេលព្រឹក=Skipping Breakfast,ញ៉ាំនំកញ្ចប់=Packet Snacks,អង្គុយពេញថ្ងៃ=Sitting All Day,មិនលាងដៃ=Unwashed Hands,ញ៉ាំប្រៃពេក=Too Much Salt,មិនផឹកទឹក=Forgetting Water,ញ៉ាំលឿនពេក=Eating Too Fast
B ការភ្លេចខ្លួន|a forgetful moment every day|បិទក្រដាសរំលឹកលើទ្វារ ហើយគូសសញ្ញារាល់ថ្ងៃដែលធ្វើបាន|put a note on the door and tick off every good day
B ការបបួលពីមិត្តភក្តិ|friends who say "just once"|អញ្ជើញមិត្តភក្តិមកប្តូរទម្លាប់ជាមួយគ្នា|invite friends to change together
B ភាពធុញទ្រាន់|boredom|រកល្បែងថ្មីមកលេង រាល់ពេលដែលធុញ|find a new game for every dull moment
B ការបន្ទោសខ្លួនឯង|the habit of self-blame|ចាប់ផ្តើមឡើងវិញភ្លាម ពេលភ្លាត់ ដោយមិនបន្ទោសខ្លួនឯង|begin again at once after a slip, without blame
B ការចង់បានលទ្ធផលលឿន|impatience for results|កែបន្តិចម្តងៗ មួយថ្ងៃមួយជំហាន|change a little at a time, one step a day
B ការលាក់រឿងម្នាក់ឯង|keeping it all secret|ប្រាប់គ្រួសារ ហើយឱ្យគេសួរនាំរាល់ល្ងាច|tell the family and let them ask every evening
# home@day|clear|funny|សញ្ញាព្រមាន|A Warning Sign|tv:.85
n|{h} រស់នៅជាមួយទម្លាប់មួយ គឺ{a}។ ហើយថ្ងៃមួយ រាងកាយក៏ប្រកែក។|{h} lived with one habit: {a}. One day the body complained.|h:sit
h|ហេតុអ្វីខ្ញុំគ្មានកម្លាំងសោះ? ខ្ញុំនៅក្មេងនៅឡើយ!|Why do I feel so weak? I am still young!|h:shock!sad
n|គ្រូពេទ្យប្រាប់ថា មិនទាន់យឺតពេលទេ។ តែមានឧបសគ្គមួយរារាំង {h} ជានិច្ច គឺ{b}។|The doctor said it was not too late. But one thing always stood in the way: {b}.|h:nod!sad
C កុំកាត់ដើមឈើក្នុងមួយកាប់។ ចាប់ផ្តើមតូចៗ៖ {r}។|Do not fell a tree in one blow. Begin small: {r}.
J ហើយកុំអង្គុយគិតតែម្នាក់ឯង។ ចេញដើរជាមួយគ្នា ឆ្លងភូមិមួយទៅភូមិមួយ។|And do not sit and brood alone. Go walking together, from village to village.
K ដើរអស់ពីរថ្ងៃ {h} គេងលក់ស្រួល ហើយញ៉ាំបាយឆ្ងាញ់ជាងមុន។|After two days of walking, {h} slept well and food tasted better than before.
D ថ្ងៃទីដប់ {h} ភ្លាត់ម្តង ហើយខឹងនឹងខ្លួនឯងយ៉ាងខ្លាំង។|On the tenth day {h} slipped once and was very angry about it.
# market@day|clear|funny|ការល្បួង|Temptation|basket:.85
n|ថ្ងៃទីបី អ្វីៗក្នុងផ្សារហាក់ដូចជាហៅឈ្មោះ {h}។|On day three everything in the market seemed to call {h}'s name.|h:sneak f:walk
h|តែម្តងទេ... តែបន្តិចទេ... គ្មានអ្នកណាដឹងទេ...|Just once... just a little... nobody will know...|h:think
f|ខ្ញុំដឹង! មក លេងលោតប្រណាំងជាមួយខ្ញុំវិញ!|I will know! Come, race me instead!|f:jump!happy
# park@dawn|clear|epic|ថ្ងៃទីសាមសិប|Day Thirty|bicycle:.85
n|ព្រឹកថ្ងៃទីសាមសិប {h} ក្រោកឡើង ហើយមានអារម្មណ៍ស្រាលដូចស្លាប។|On the thirtieth morning {h} woke up feeling as light as a feather.|h:stretch!happy
CHANGE
h|រឿងដែលជួយខ្ញុំ គឺ{r}។ វាសាមញ្ញ តែត្រូវធ្វើរាល់ថ្ងៃ។|What helped me was this: {r}. It is simple, but it must be done every day.|h:talk!happy
n|{f} និងអ្នកភូមិចូលរួមហាត់ប្រាណជាមួយគ្នា ក្រោមពន្លឺព្រះអាទិត្យ។|{f} and the neighbours joined in and exercised together in the sunlight.|h:jacks!happy f:jacks!happy
R {h} លែងទៅរក{a}ទៀតហើយ ហើយក្មេងៗក្នុងភូមិក៏ធ្វើតាម។|{h} had no more need of {a}, and the children of the village followed along.
@help|ជួយ{a}ឱ្យមានសុខភាពល្អវិញ|help {a} get healthy again|doctorf|គ្រូពេទ្យចាន់|Doctor Chan|f
T ជំហានរបស់{a}|The Steps of {a}
T {h} {t} និងសុខភាព{a}|{h} {t} and the Health of {a}
T {a}នៅភូមិ{v}ហាត់ប្រាណ|{a} of {v} Takes Exercise
A លោកពូសុខ=Uncle Sok,អ្នកមីងធី=Aunt Thy,លោកគ្រូ=the Teacher,មេភូមិ=the Village Chief,អ្នកលក់ផ្លែឈើ=the Fruit Seller,អ្នកបើកឡាន=the Driver,អ្នកនេសាទ=the Fisherman,ជាងឈើ=the Carpenter,អ្នកយាម=the Night Guard,អ្នកដេរ=the Tailor
B ឈឺខ្នង|a sore back|ពត់ខ្លួនព្រឹកល្ងាច ហើយលើករបស់ដោយបត់ជង្គង់|stretch twice a day and lift with bent knees
B លើសទម្ងន់|too much weight|ដើរជាមួយគ្នារាល់ល្ងាច ហើយញ៉ាំបន្លែច្រើន|walk together every evening and eat more vegetables
B ស្មុគស្មាញក្នុងចិត្ត|a troubled mind|អង្គុយស្តាប់គ្នា ហើយដកដង្ហើមជាមួយគ្នា|sit, listen to one another and breathe together
B ជង្គង់ខ្សោយ|weak knees|ហាត់ក្នុងទឹក ដែលស្រាលសន្លាក់|exercise in water, which is kind to the joints
B គេងមិនលក់|sleepless nights|បិទអេក្រង់មុនគេង ហើយផឹកទឹកក្តៅឧណ្ហៗ|turn off screens before bed and drink something warm
B ភ្លេចផឹកទឹក|never drinking water|ដាក់ដបទឹកនៅកន្លែងធ្វើការ ហើយផឹករាល់ម៉ោង|keep a bottle at work and drink every hour
# hospital@day|clear|sad|លទ្ធផលពិនិត្យ|The Check-Up|chair:.85
x|{a}មាន{b}។ ថ្នាំជួយបានតែពាក់កណ្តាល ទម្លាប់ជួយពាក់កណ្តាលទៀត។|{a} suffers from {b}. Medicine does half the work, habits do the rest.|x:talk h:idle
h|អ្នកគ្រូពេទ្យ ខ្ញុំនឹងជួយ! ប្រាប់ខ្ញុំថាត្រូវធ្វើអ្វី។|Doctor, I will help! Tell me what to do.|h:nod
n|តែ{a}មិនជឿថាខ្លួនអាចផ្លាស់ប្តូរបានទេ។|But {a} did not believe that change was possible.|h:think!sad
C ត្រូវឱ្យគេចង់ធ្វើ មិនមែនបង្ខំ។ ចាប់ផ្តើមដោយ{r}។|Make it something to enjoy, not a duty. Start like this: {r}.
J គេមិនជឿពាក្យទេ គេជឿអ្វីដែលឃើញ។ ទៅមើលភូមិដែលគេហាត់ប្រាណជុំគ្នារាល់ព្រឹក។|People do not believe words; they believe what they see. Visit the village where everyone exercises together.
K នៅចុងផ្លូវ ភូមិនោះបង្ហាញពួកគេថា ចាប់ផ្តើមពីមនុស្សពីរនាក់ក៏បាន ឱ្យតែធ្វើរាល់ថ្ងៃ។|At the end of the road that village showed them that two people are enough to begin, as long as it is every day.
D មួយសប្តាហ៍កន្លងទៅ តែ{a}នៅតែបិទទ្វារ មិនព្រមចេញមក។|A week went by, but {a} still kept the door shut.
# river@dawn|clear|funny|មេរៀនដំបូង|The First Lesson|rock:.85
n|នៅព្រឹកដំបូង គ្មានអ្នកណាមកហាត់ទេ ក្រៅពីមាន់មួយក្បាល។|On the first morning nobody came to exercise except one chicken.|h:jacks f:jacks
f|សិស្សដំបូងរបស់យើង! វាមានទម្រង់ល្អជាងឯងទៀត!|Our first student! Its form is better than yours!|f:laugh!happy
h|ស្អែកយើងដាក់ភ្លេង។ មនុស្សចូលចិត្តភ្លេង!|Tomorrow we bring music. People love music!|h:cheer!happy
# park@dusk|clear|happy|ភូមិដែលធ្វើចលនា|The Village That Moves|radio:.85
CHANGE
h|ទាំងអស់គ្នា! ថ្ងៃនេះយើង{r}!|Everyone! Today we {r}!|h:wave!happy
n|{a}ញញឹម ហើយនិយាយថា នេះជាលើកដំបូងដែលខ្លួនមានកម្លាំងបែបនេះ។|{a} smiled and spoke of never having felt so strong.|h:stretch!happy f:stretch!happy
x|លទ្ធផលល្អណាស់! ឱសថល្អបំផុត គឺមិត្តភាព។|The results are excellent! The best medicine is company.|x:clap!happy h:cheer!happy
R បីខែក្រោយមក {a}ដឹកនាំក្រុមហាត់ប្រាណខ្លួនឯង រៀងរាល់ព្រឹក។|Three months later {a} was leading the morning exercise group.
@coach|បង្កើតក្រុម{a}ដ៏រឹងមាំមួយ|build a strong {a} team
T ក្រុម{a}ជើងទទេ|The Barefoot {a} Team
T គ្រូ {h} {t} និងក្រុម{a}|Coach {h} {t} and the {a} Team
T ក្រុម{a}ភូមិ{v}|The {v} {a} Team
A បាល់ទាត់=Football,បាល់ទះ=Volleyball,រត់បណ្តាក់=Relay,ហែលទឹក=Swimming,អុំទូក=Rowing,សីដក់=Takraw,ជិះកង់=Cycling,ល្បុក្កតោ=Bokator,អត្តពលកម្ម=Athletics,លោតខ្សែ=Jump Rope
B គ្មានទីលាន|no field to play on|សម្អាតដីចោលមួយកន្លែង ធ្វើជាទីលាន|clear a piece of waste ground and make it a field
B ឪពុកម្តាយមិនអនុញ្ញាត|parents who say no|អញ្ជើញឪពុកម្តាយមកលេងជាមួយកូន|invite the parents to play with their children
B ក្មេងម្នាក់ដែលមិនដែលឈប់យំ|a child who always cries|ឱ្យក្មេងនោះធ្វើប្រធានក្រុម|make that child the captain
B គ្មានឧបករណ៍|no equipment|ធ្វើឧបករណ៍ពីស្លឹកចេក និងឫស្សី|make the equipment from banana leaves and bamboo
B ចាញ់ដប់ដងជាប់គ្នា|ten defeats in a row|អបអរគ្រប់ការរីកចម្រើនតូចៗ មិនមែនតែពិន្ទុ|cheer every small improvement, not only the score
B គ្រូចាស់ដែលចាកចេញ|a coach who left|ឱ្យក្មេងធំបង្រៀនក្មេងតូច|let the older children teach the younger ones
# school@day|clear|calm|ក្រុមដែលគ្មានអ្នកចង់បាន|The Team Nobody Wanted|ball:.85
n|សាលាមានក្រុម{a}មួយ ដែលមិនដែលឈ្នះសូម្បីម្តង។|The school had a {a} team that had never won, not even once.|h:idle f:idle
h|ខ្ញុំនឹងធ្វើគ្រូបង្វឹកពួកគេ។|I will coach them.|h:talk
f|ឯង? ជួបរឿង{b} ហើយនៅតែចង់ធ្វើឬ?|You? With {b}, and you still want to do it?|f:shock!surprised h:nod
C ក្មេងៗមិនត្រូវការជើងឯកទេ ពួកគេត្រូវការមនុស្សដែលជឿលើគេ។ ត្រូវ{r}។|Children do not need a champion; they need someone who believes in them. So {r}.
J ទៅរកក្មេងៗតាមផ្ទះ ទោះឆ្ងាយប៉ុនណា ហើយប្រាប់ម្នាក់ៗថា ក្រុមត្រូវការគេ។|Go to the children's homes, however far, and tell each one that the team needs them.
K មួយផ្ទះម្តងៗ ពួកគេប្រមូលក្មេងៗបានគ្រប់ក្រុម។|House by house they gathered enough children for a team.
D តែពេលសាកប្រកួតដំបូង ក្រុមចាញ់យ៉ាងដំណំ ហើយក្មេងខ្លះចង់ឈប់។|But in the first trial match the team lost badly, and some children wanted to stop.
# field@dusk|clear|funny|ហាត់ក្នុងភក់|Mud Practice|ball:.85
n|ការហាត់ដំបូង បញ្ចប់ដោយគ្រប់គ្នាប្រឡាក់ភក់ ដល់ត្រចៀក។|The first practice ended with everyone muddy up to the ears.|h:run f:run
f|យើងរត់ទៅទិសខុស តែយើងរត់លឿនណាស់!|We ran the wrong way, but we ran very fast!|f:laugh!happy
h|ល្អ! ស្អែកយើងរៀនរឿងទិស។|Good! Tomorrow we learn about direction.|h:laugh!happy
# park@day|clear|epic|ការប្រកួតដំបូងដែលឈ្នះ|The First Win|trophy:.85
n|ក្រុមម្ខាងទៀតសើច ពេលឃើញពួកគេដើរចូល។|The other team laughed when they walked in.|h:walk f:walk
CHANGE
h|ចាំណា! យើងមកដល់ទីនេះ ព្រោះយើងចេះ{r}។|Remember! We got here because we knew how to {r}.|h:talk
n|កញ្ចែបញ្ចប់លាន់ឡើង ហើយក្មេងៗលោតឱបគ្នា ទាំងទឹកភ្នែក។|The final whistle blew, and the children jumped and hugged with tears in their eyes.|h:jump!happy f:cry!happy
R ក្រុម{a}ឈ្នះតែមួយពិន្ទុ តែភូមិ{v}អបអរដូចឈ្នះពិភពលោក។|The {a} team won by a single point, but {v} celebrated as if it had won the world.`,

  family: `
@keep!early|រក្សា{a}របស់គ្រួសារ|keep the family's {a}
T {a}របស់ឪពុក|Father's {a}
T {a}ចុងក្រោយនៅ{v}|The Last {a} in {v}
T {h} {t} និង{a}របស់គ្រួសារ|{h} {t} and the Family {a}
A ទូកចាស់=Old Boat,ហាងគុយទាវ=Noodle Shop,តម្បាញសូត្រ=Silk Loom,ស្រែមួយហិកតា=Rice Field,ខ្លុយ=Flute,ម៉ាស៊ីនដេរ=Sewing Machine,រទេះគោ=Oxcart,សួនផ្កា=Flower Garden,ហាងសៀវភៅ=Bookshop,ស្គរ=Drum
B បំណុលចាស់|an old debt|សុំពេលបន្ថែម ហើយធ្វើការរួមគ្នាទាំងគ្រួសារ|ask for more time and work at it as a whole family
B បងប្រុសចង់លក់|a brother who wants to sell|ឱ្យបងប្រុសធ្វើការជាមួយវាមួយថ្ងៃ ដូចកាលនៅក្មេង|let the brother work with it for one day, as in childhood
B គ្មានអ្នកចេះប្រើទៀត|nobody who still knows the craft|រៀនពីមនុស្សចាស់ ហើយបង្រៀនក្មេងៗបន្ត|learn from the old and teach the young
B មនុស្សលែងចាប់អារម្មណ៍របស់ចាស់|people who no longer care for old things|បើកឱ្យគ្រប់គ្នាមកមើល និងសាកដោយខ្លួនឯង|invite everyone to come, see and try it for themselves
B ភ្លើងឆេះពាក់កណ្តាល|a fire that burned half|សាងសង់វាឡើងវិញ ពីឈើដែលអ្នកជិតខាងឱ្យ|rebuild it with wood the neighbours give
B ឪពុកដែលភ្លេចភ្លាំង|a father losing his memory|ឱ្យឪពុកប៉ះវា ហើយរំលឹករឿងចាស់ៗជាមួយគ្នា|let Father touch it and recall the old days together
# home@dusk|clear|sad|របស់ដែលនៅសល់|What Remained|chest:.8
n|ឪពុកបានប្រគល់{a}ឱ្យ {h} ជាមួយពាក្យតែមួយឃ្លា៖ «ថែវាឱ្យល្អ»។|Father had left {h} the {a} and a single sentence: "Take good care of it."|h:hold!sad
h|ពុក ខ្ញុំមិនដឹងថាខ្ញុំអាចរក្សាវាបានដល់ពេលណាទេ។|Father, I do not know how long I can keep it.|h:talk!sad
n|ព្រោះឥឡូវនេះ មានរឿងមួយកំពុងគំរាមវា គឺ{b}។|For now something threatened it: {b}.|h:think!sad
C របស់ចាស់រស់បាន ដោយសារដៃថ្មី។ តែដៃតែមួយគូ មិនគ្រប់ទេ។|Old things live on through new hands. But one pair of hands is not enough.
J ទៅរកអ្នកដែលធ្លាប់ស្រឡាញ់វា ជាមួយឪពុកចៅ។ គេនៅចាំ ទោះគេនៅឆ្ងាយ។|Go and find those who loved it together with your father. They remember, even far away.
K ម្នាក់ៗដែលពួកគេជួប សុទ្ធតែមានរឿងមួយអំពីឪពុក ហើយសន្យាថានឹងមក។|Everyone they met had a story about Father, and promised to come.
D តែថ្ងៃសម្រេចចិត្តជិតមកដល់ ហើយគ្មានអ្នកណាលេចមុខនៅឡើយ។|But the day to decide was near, and nobody had come yet.
# market@day|clear|sad|អ្នកទិញ|The Buyer|money:.85
n|អ្នកទិញម្នាក់ដាក់លុយមួយដុំធំលើតុ សុំទិញ{a}។|A buyer put a thick pile of money on the table for the {a}.|h:idle f:idle
f|លុយនេះច្រើនណាស់ {h}។ តែលុយមិនចេះហៅឈ្មោះឯងទេ។|That is a lot of money, {h}. But money cannot call you by name.|f:talk
h|សុំទោសលោក។ វាមិនមែនសម្រាប់លក់ទេ។|I am sorry, sir. It is not for sale.|h:sampeah
# village@dawn|clear|epic|ដៃរាប់សិប|Dozens of Hands|table:.85
CHANGE
h|សូមជួយខ្ញុំផង។ ខ្ញុំចង់{r}។|Please help me. I want to {r}.|h:sampeah
n|អ្នកជិតខាងមកម្តងម្នាក់ៗ។ ខ្លះយកបាយ ខ្លះយកឈើ ខ្លះយកតែសំណើច។|The neighbours came one by one, some with rice, some with wood, some with only their laughter.|f:carry h:hammer
h|ពុក... មើលទៅ។ {a}នៅរស់ ហើយពុកក៏នៅជាមួយយើងដែរ។|Father... look. The {a} lives on, and so do you.|h:cry!happy
R {a}បន្តនៅជាមួយគ្រួសារ ហើយរៀងរាល់ល្ងាច មានក្មេងៗមកអង្គុយស្តាប់រឿងរបស់វា។|The {a} stayed in the family, and every evening children came to hear its story.
@letter!away|យក{a}ទៅជូន{b}|take the {a} to {b}
T {a}ដែលមិនទាន់ផ្ញើ|The {a} Never Sent
T {h} {t} និង{a}|{h} {t} and the {a}
T {a}ពី{v}|The {a} from {v}
A សំបុត្រចាស់=Old Letter,ក្រមាក្រហម=Red Krama,រូបថតសខ្មៅ=Old Photograph,កាសែតចម្រៀង=Song Tape,នាឡិកាដៃ=Wristwatch,សៀវភៅកំណាព្យ=Book of Poems,តុក្កតាដីឥដ្ឋ=Clay Doll,ខ្សែកប្រាក់=Silver Necklace,គ្រាប់ផ្កា=Packet of Seeds,អាវរងា=Warm Coat
B ម្តាយដែលបែកគ្នា|a long-lost mother|ហៅនាងថា «ម៉ែ» មុននឹងនិយាយអ្វីទាំងអស់|call her "Mother" before saying anything else
B បងស្រីដែលខឹងគ្នាដប់ឆ្នាំ|a sister after ten years of anger|សុំទោសមុន ដោយមិនសួរថាអ្នកណាខុស|say sorry first, without asking who was wrong
B គ្រូចាស់|an old teacher|អានមេរៀនដំបូងដែលគ្រូបានបង្រៀន ឮៗ|read aloud the first lesson that teacher ever taught
B មិត្តស្នេហារបស់ជីតា|Grandfather's first love|លេងបទចម្រៀងដែលអ្នកទាំងពីរធ្លាប់រាំ|play the song the two of them once danced to
B ឪពុកដែលធ្វើការនៅឆ្ងាយ|a father working far away|ឱបគាត់ ហើយប្រាប់ថាផ្ទះមិនត្រូវការលុយជាងត្រូវការគាត់ទេ|hug him and say home needs him more than his money
B អ្នកជួយសង្គ្រោះជីវិត|the one who once saved a life|ប្រាប់គាត់ថា ជីវិតដែលគាត់សង្គ្រោះបានធ្វើអ្វីល្អៗខ្លះ|tell him all the good that the life he saved has done
# home@day|rain|calm|ក្នុងថតតុ|In the Drawer|table:.8
n|ពេលរៀបចំផ្ទះ {h} រកឃើញ{a} ដែលគេលាក់ទុកយូរណាស់មកហើយ។|While tidying the house {h} found the {a}, hidden away for years.|h:pick
h|វាសម្រាប់{b}! ម្តេចក៏គ្មានអ្នកណាយកទៅជូន?|It was meant for {b}! Why did nobody ever deliver it?|h:think!surprised
n|{h} សម្រេចចិត្តធ្វើដំណើរ ទោះផ្លូវឆ្ងាយយ៉ាងណាក៏ដោយ។|{h} decided to make the journey, however far it was.|h:carry
C ពាក្យដែលមិនបាននិយាយ ធ្ងន់ជាងថ្ម។ ពេលជួប កុំខ្លាច ឱ្យបេះដូងនិយាយមុន។|Words left unsaid weigh more than stone. When you meet, do not be afraid. Let your heart speak first.
J អាសយដ្ឋានចុងក្រោយ នៅទីក្រុងឆ្ងាយ។ ទៅឱ្យដល់ មុនពេលវាយឺតពេក។|The last address is in a distant town. Get there before it is too late.
K ទីក្រុងលេចឡើងក្នុងភ្លៀងរលឹម ហើយពួកគេដើររកផ្លូវ តាមក្រដាសចាស់។|The town appeared in the drizzle, and they looked for the street written on the old paper.
D បើរក{b}មិនឃើញទេ {a}នេះនឹងមិនដែលដល់ដៃម្ចាស់វាឡើយ។|If they could not find {b}, the {a} would never reach the right hands.
# town@dusk|rain|sad|អាសយដ្ឋានចាស់|The Old Address|sign:.85
n|នៅអាសយដ្ឋានចាស់ មានតែផ្ទះទទេ និងទ្វារចាក់សោ។|At the old address there was only an empty house and a locked door.|h:walk f:walk
f|ប្រហែលជាយើងមកយឺតពេលហើយ...|Perhaps we have come too late...|f:idle!sad h:sit!sad
h|អត់ទេ។ មើលផ្កានៅមុខផ្ទះនេះ។ មានអ្នកមកស្រោចវារាល់ថ្ងៃ។|No. Look at the flowers outside. Someone waters them every day.|h:point!surprised
# garden@day|clear|epic|ពេលជួបគ្នា|The Meeting|flowers:.85
n|ទ្វារមួយបើកយឺតៗ ហើយភ្នែកដែលនៅរង់ចាំ ក៏សម្លឹងមក។|A door opened slowly, and eyes that had been waiting looked out.|h:idle!surprised f:idle
CHANGE
n|{h} ហុច{a}ដោយដៃញ័រ ហើយសម្រេចចិត្ត{r}។|With shaking hands {h} held out the {a} and chose to {r}.|h:give!sad
h|សុំទោសដែលវាមកដល់យឺត។ តែវាមកដល់ហើយ។|I am sorry it came so late. But it is here now.|h:cry!happy f:cry!happy
R ល្ងាចនោះ {a}ត្រូវបានបើកមើលជាមួយគ្នា ហើយឆ្នាំដែលបាត់បង់ ហាក់ដូចជាខ្លីទៅវិញ។|That evening they looked at the {a} together, and the lost years seemed short.
@dream|សម្រេចក្តីសុបិនក្លាយជា{a}|become a {a}
T ក្តីសុបិនជា{a}|The Dream of Being a {a}
T {h} {t} ដែលចង់ក្លាយជា{a}|{h} {t} Who Wanted to Be a {a}
T {a}មកពី{v}|The {a} from {v}
A គ្រូបង្រៀន=Teacher,គ្រូពេទ្យ=Doctor,អ្នកចម្រៀង=Singer,វិចិត្រករ=Painter,អ្នកនិពន្ធ=Writer,ចុងភៅ=Chef,អ្នកបើកយន្តហោះ=Pilot,វិស្វករ=Engineer,អ្នករាំ=Dancer,ជាងថត=Photographer
B ភាពក្រីក្រ|poverty|រៀនក្រោមចង្កៀងប្រេង ហើយខ្ចីសៀវភៅពីបណ្ណាល័យ|study by oil lamp with books from the library
B ឪពុកដែលប្រឆាំង|a father who forbids it|ឱ្យឪពុកឃើញស្នាដៃនោះ ដោយភ្នែកគាត់ផ្ទាល់|let Father see the work with his own eyes
B ពាក្យចំអករបស់គេ|the laughter of others|យកពាក្យចំអកមកសរសេរជាកម្លាំងចិត្ត|turn every mocking word into strength
B ការប្រឡងធ្លាក់|a failed exam|ប្រឡងម្តងទៀត ដោយរៀនពីកំហុសទាំងអស់|sit the exam again, having learned from every mistake
B ការមើលថែប្អូនៗ|younger brothers and sisters to raise|នាំប្អូនៗទៅរៀនជាមួយគ្នា|take the little ones along to learn as well
B ជំងឺរបស់ម្តាយ|Mother's illness|ធ្វើការព្រឹក រៀនល្ងាច ហើយមើលថែម្តាយជាមួយអ្នកជិតខាង|work in the morning, study at night and share Mother's care with the neighbours
# school@day|clear|calm|សំណួររបស់គ្រូ|The Teacher's Question|books:.85
n|គ្រូសួរសិស្សម្នាក់ៗថា ធំឡើងចង់ធ្វើអ្វី។|The teacher asked each pupil what they wanted to be.|h:sit f:sit
h|ខ្ញុំចង់ធ្វើជា{a}!|I want to be a {a}!|h:cheer!happy
n|ថ្នាក់ទាំងមូលស្ងាត់។ គ្រប់គ្នាដឹងថា {h} ជួប{b}។|The class went quiet. Everyone knew that {h} faced {b}.|h:idle!sad f:idle!sad
C ក្តីសុបិនមិនសួរថាយើងមានអ្វីទេ វាសួរថាយើងធ្វើអ្វី។ ចូរ{r}។|A dream does not ask what you have, but what you do. So {r}.
J នៅទីរួមខេត្ត មាន{a}ម្នាក់ ដែលមកពីភូមិក្រដូចចៅ។ ទៅសួរគាត់ថា គាត់ធ្វើយ៉ាងណា។|In the provincial town there is a {a} who came from a poor village like yours. Go and ask how it was done.
K នៅចុងផ្លូវ {a}នោះឱ្យសៀវភៅចាស់មួយក្បាល ហើយនិយាយថា គាត់ក៏ធ្លាប់យំដែរ តែគាត់មិនឈប់។|At the end of the road the {a} gave them an old book and told them of many tears, but never of giving up.
D ថ្ងៃសំខាន់ជិតមកដល់ ហើយ{b}នៅតែឈរខាងមុខ {h}។|The great day was near, and {b} still stood in {h}'s way.
# home@night|rain|sad|សៀវភៅដែលសើម|The Wet Notebook|lamp:.85
n|ដំបូលធ្លាយ ហើយទឹកភ្លៀងស្រក់លើសៀវភៅដែល {h} សរសេរពេញមួយឆ្នាំ។|The roof leaked, and rain dripped on the notebook {h} had filled for a year.|h:shock!sad
h|បាត់អស់ហើយ... អ្វីៗទាំងអស់...|It is all gone... everything...|h:cry!sad
f|ទំព័រសើម តែអ្វីដែលនៅក្នុងក្បាលឯង មិនសើមទេ។ យើងសរសេរវាឡើងវិញ!|The pages are wet, but what is in your head is dry. Let us write it again!|f:write!happy h:nod
# town@day|clear|epic|ថ្ងៃសំខាន់|The Great Day|trophy:.85
n|ថ្ងៃសាកសមត្ថភាពមកដល់ ហើយ {h} ឈរតែម្នាក់ឯង នៅមុខមនុស្សជាច្រើន។|The day of the test came, and {h} stood alone before a crowd.|h:idle!scared
CHANGE
h|ខ្ញុំមកដល់ទីនេះ ព្រោះខ្ញុំសម្រេចចិត្ត{r}។|I am here because I chose to {r}.|h:talk
n|គេហៅឈ្មោះ {h}។ ក្នុងចំណោមមនុស្ស មាននរណាម្នាក់កំពុងយំដោយមោទនភាព។|They called {h}'s name. Somewhere in the crowd someone wept with pride.|h:jump!happy f:clap!happy
R មិនយូរប៉ុន្មាន គេលែងហៅ {h} ថាក្មេងក្រីក្រទៀតហើយ។ គេហៅថា «{a}របស់ភូមិ{v}»។|Before long nobody spoke of the poor child any more. They said "the {a} of {v}".
@promise!early|បំពេញការសន្យាជាមួយ{a}|keep a promise to {a}
T ការសន្យាជាមួយ{a}|A Promise to {a}
T {h} {t} និងការសន្យាជាមួយ{a}|{h} {t} and the Promise to {a}
T ការសន្យានៅ{v}៖ {a}|A Promise in {v}: For {a}
A ប្អូនស្រី=Little Sister,ម្តាយ=Mother,ជីដូន=Grandmother,មិត្តចាស់=an Old Friend,ឪពុក=Father,គ្រូ=the Teacher,ប្អូនភ្លោះ=the Twins,អ្នកជិតខាង=a Neighbour,ក្មេងកំព្រា=the Orphans,បងប្រុស=Big Brother
B មើលសមុទ្រម្តង|to see the sea once|នាំសមុទ្រមកផ្ទះ ដោយគូរវាពេញជញ្ជាំង|bring the sea home by painting it across a whole wall
B ផ្ទះដែលមិនលេចទឹក|a roof that never leaks|ប្រមូលមិត្តភក្តិមកប្រក់ដំបូលក្នុងមួយថ្ងៃ|gather friends and thatch the roof in a single day
B ខួបកំណើតដំបូង|a first birthday party|ធ្វើនំពីបាយដំណើប ហើយដុតទៀនមួយដើម|make a cake of sticky rice and light one candle
B បទចម្រៀងមួយ|one special song|រៀនលេងបទនោះ ទោះម្រាមដៃឈឺក៏ដោយ|learn to play that song, sore fingers and all
B ថ្ងៃដែលគ្មានការងារ|one day without work|ធ្វើការងារទាំងអស់ជំនួស ដោយស្ងាត់ៗពេញមួយយប់|do all the chores in secret through the night
B ដើមឈើសម្រាប់ទីធ្លា|a tree for the yard|ដាំដើមឈើនោះជាមួយគ្នា ហើយសរសេរឈ្មោះគ្រប់គ្នា|plant that tree together and write everyone's name on it
# village@dusk|clear|calm|ម្រាមដៃកូនង៉ែត|A Little Finger Promise|tree:.85
n|យូរណាស់មកហើយ {h} បានសន្យាជាមួយ{a}អំពីរឿងមួយ គឺ{b}។|Long ago {h} had made a promise to {a}: {b}.|h:think
h|ឆ្នាំហើយឆ្នាំទៀត ខ្ញុំតែងថា «ចាំសិន»។ គ្រប់ហើយ!|Year after year I said "later". Enough!|h:talk!sad
n|លើកនេះ {h} កំណត់ថ្ងៃ៖ មុនបុណ្យភ្ជុំ ការសន្យាត្រូវតែសម្រេច។|This time {h} set a day: before the Pchum Ben festival the promise must be kept.|h:write
C មនុស្សមិនចាំតម្លៃទេ គេចាំថាយើងបានចាំ។ រកអ្វីដែលធ្វើដោយដៃ មិនមែនដោយលុយ។|People do not remember the price; they remember that we remembered. Find what hands can do, not money.
J ទៅរកជាងចាស់នៅភូមិឆ្ងាយ ហើយសុំរៀនពីគាត់។ គាត់មិនយកលុយទេ។|Go to the old craftsman in a distant village and ask to learn. He takes no money.
K នៅចុងផ្លូវ ជាងចាស់បង្រៀនពួកគេ ហើយនិយាយថា៖ ដៃដែលស្រឡាញ់ ធ្វើអ្វីក៏ស្អាត។|At the end of the road the old craftsman taught them and said that loving hands make everything beautiful.
D បុណ្យភ្ជុំជិតមកដល់ ហើយ {h} នៅតែខ្លាចថា វាមិនល្អគ្រប់គ្រាន់។|Pchum Ben was near, and {h} was still afraid that it would not be good enough.
# town@day|clear|sad|លុយមិនគ្រប់|Not Enough Money|money:.85
n|{h} រាប់លុយម្តង ពីរដង បីដង តែវានៅតែមិនគ្រប់។|{h} counted the money once, twice, three times. It was still not enough.|h:think!sad f:idle
f|យកលុយខ្ញុំទៅថែម។ ខ្ញុំសន្សំទិញស្បែកជើង តែជើងខ្ញុំចាំបាន។|Take mine too. I was saving for shoes, but my feet can wait.|f:give!happy
h|{f}... ខ្ញុំមិនដឹងថានិយាយយ៉ាងម៉េចទេ។|{f}... I do not know what to say.|h:cry!happy
# home@dusk|clear|epic|ពេលបើកភ្នែក|Open Your Eyes|flowers:.85
CHANGE
n|មិនត្រូវការលុយច្រើនទេ។ {h} រកឃើញវិធីមួយ គឺ{r}។|It did not take much money. {h} had found a way: {r}.|h:paint f:carry
h|បើកភ្នែកបានហើយ! នេះជាការសន្យារបស់ខ្ញុំ។|You can open your eyes now! This is my promise.|h:point!happy
n|{a}មិននិយាយអ្វីទេ។ ទឹកភ្នែកមួយដំណក់និយាយជំនួសទាំងអស់។|For {a} there were no words. A single tear said it all.|h:kneel!happy f:cry!happy
R {a}ញញឹមពេញមួយល្ងាច ហើយ {h} ដឹងថា ការសន្យាមួយអាចផ្លាស់ប្តូរជីវិតបាន។|The smile on the face of {a} lasted all evening, and {h} learned that a promise can change a life.`,
};
