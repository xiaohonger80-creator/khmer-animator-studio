// Story library. Line formats:
//   # key | place | time | weather | mood | khmer title | english title | actors (role:x) | props (name:x) | plant growth a>b
//   who | khmer | english | actions (role:action>x>after!emotion)
//   - | seconds | | actions          (silent action beat)
// who: n = narrator, h = hero, f = friend, e = elder, x = guest. {h} {f} {e} {x} = names, {yh} {yf} = polite yes.
import { EXTRA_GENRES } from './genres-extra.js';

export const GENRES = {
  farm: {
    icon: '🌾', km: 'កសិកម្ម', en: 'Farming', title: ['ដីមានជីវិត', 'The Living Soil'],
    log: 'យុវកសិករម្នាក់រៀនធ្វើជីកំប៉ុស ដើម្បីជួយដីរឹងឱ្យធូរឡើងវិញ',
    cast: { h: ['ដារ៉ា', 'Dara', 'm', 'farmer'], f: ['បុប្ផា', 'Bopha', 'f', 'girl'], e: ['តាមាស', 'Ta Meas', 'm', 'grandpa'] },
    text: `
# soil|field|dawn|clear|calm|ដីដែលនឿយហត់|The Tired Soil|h:-.25|ox:.7|.05>.05
n|នៅភូមិតូចមួយក្បែរវាលស្រែ មានយុវកសិករម្នាក់ឈ្មោះ {h}។|In a small village beside the rice fields lived a young farmer named {h}.|h:dig
n|រាល់ព្រឹក {h} ក្រោកពីព្រលឹម មកជីកដី តែដីនៅទីនេះរឹងដូចថ្ម។|Every morning {h} rose before dawn to dig, but the ground was as hard as stone.|h:dig
h|អូយ! ចបខ្ញុំស្ទើរតែបាក់ទៅហើយ។ ហេតុអ្វីដីរឹងម្ល៉េះ?|Ouch! My hoe almost broke. Why is this soil so hard?|h:shock
h|ឆ្នាំមុន ដំណាំខ្ញុំស្លឹកលឿង ហើយឆ្នាំនេះ វាមិនទាន់ដុះផង។|Last year my leaves turned yellow, and this year nothing has sprouted at all.|h:think!sad
n|{h} អង្គុយចុះ មើលទៅដីស្ងួតប្រេះ ដោយមិនដឹងថាត្រូវធ្វើអ្វី។|{h} sat down and stared at the cracked earth, not knowing what to do.|h:sit!sad
# advice|village|day|clear|calm|ដំបូន្មានរបស់លោកតា|Grandfather's Advice|h:-1.3 e:.35|well:.75 chicken:-.6
n|ថ្ងៃនោះ {h} ដើរទៅរក {e} កសិករចាស់ដែលគេគោរពក្នុងភូមិ។|That day {h} walked over to see {e}, the most respected old farmer in the village.|h:walk>-.25 e:sweep
h|ជម្រាបសួរលោកតា! ដំណាំខ្ញុំមិនដុះសោះ តើខ្ញុំគួរធ្វើយ៉ាងណា?|Hello, Grandfather! My crops will not grow. What should I do?|h:sampeah e:idle
e|ចៅអើយ ដីក៏ដូចមនុស្សដែរ។ បើវាឃ្លាន វាគ្មានកម្លាំងទេ។|My child, soil is like a person. When it is hungry, it has no strength.|e:talk h:idle
h|ដីឃ្លានឬ លោកតា? ចុះដីវាស៊ីអ្វី?|Soil gets hungry, Grandfather? What does it eat?|h:think
e|វាស៊ីស្លឹកឈើ ចំបើង និងលាមកសត្វ ដែលរលួយក្លាយជាជីកំប៉ុស។|It eats leaves, straw and manure that have rotted down into compost.|e:point h:idle!happy
e|មក! តាបង្រៀនឯងធ្វើ តែត្រូវមានការអត់ធ្មត់ណា។|Come! I will teach you, but you must be patient.|e:nod h:cheer
# gather|forest|day|wind|happy|ប្រមូលស្លឹកឈើ|Gathering Leaves|h:-1.3 f:1.3|basket:.1
n|{h} ទៅប្រមូលស្លឹកឈើជ្រុះនៅមាត់ព្រៃ ហើយបានជួប {f} មិត្តតាំងពីតូច។|At the edge of the forest {h} gathered fallen leaves and met {f}, a childhood friend.|h:walk>-.35>pick f:walk>.4>idle
f|{h}! ឯងរើសស្លឹកឈើធ្វើអ្វី? ចង់បើកហាងលក់ស្លឹកឈើមែនទេ?|{h}! What are the leaves for? Are you opening a leaf shop?|f:laugh
h|ហាហា! ទេ ខ្ញុំយកទៅធ្វើអាហារឱ្យដី។ ជួយខ្ញុំផងបានទេ?|Haha! No, I am making food for the soil. Will you help me?|h:laugh f:idle
f|អាហារឱ្យដី? ស្តាប់ទៅគួរឱ្យចង់ដឹងណាស់។ {yf} ខ្ញុំជួយ!|Food for the soil? That sounds interesting. Yes, I will help!|f:pick!happy h:pick
n|មិនយូរប៉ុន្មាន កញ្ច្រែងធំក៏ពេញដោយស្លឹកឈើ និងស្មៅស្រស់។|Before long the big basket was full of dry leaves and fresh grass.|h:carry f:clap
# pile|village|dusk|clear|calm|គំនរជីកំប៉ុស|The Compost Pile|h:-.35 f:.45 e:.8|compost:.05
e|ដាក់ស្លឹកស្ងួតមួយជាន់ ស្មៅស្រស់មួយជាន់ រួចលាយលាមកគោចាស់។|One layer of dry leaves, one layer of fresh grass, then mix in old cow manure.|h:shovel f:shovel e:point
f|អូយ ក្លិនវាខ្លាំងមែនទែន!|Oh my, that smell is really strong!|f:shock
e|ហិហិ! ទុកឱ្យវារលួយល្អ ក្លិននឹងក្លាយជាក្លិនដីក្រោយភ្លៀង។|Hehe! Once it matures, it will smell like earth after the rain.|e:laugh f:idle
h|តើត្រូវស្រោចទឹកដែរទេ លោកតា?|Should we water it too, Grandfather?|h:think
e|ត្រូវ តែល្មមៗ។ សើមដូចអេប៉ុងដែលពូតទឹករួចបានហើយ។|Yes, but gently. As damp as a sponge you have just squeezed.|h:water e:nod
n|ពន្លឺថ្ងៃលិចបន្តិចម្តងៗ ហើយគំនរជីដំបូងរបស់ {h} ក៏រួចរាល់។|As the sun slowly set, {h}'s very first compost pile was finished.|f:clap h:stretch
# waiting|home|night|rain|sad|រាត្រីនៃការរង់ចាំ|A Night of Waiting|h:-.15|lamp:.55
n|សប្តាហ៍ហើយសប្តាហ៍ទៀតកន្លងផុតទៅ ភ្លៀងធ្លាក់ពេញមួយយប់។|Week after week went by, and the rain fell all night long.|h:sit!sad
h|បើជីនេះមិនបានផល ខ្ញុំប្រហែលជាត្រូវចាកចេញទៅធ្វើការឆ្ងាយ។|If this compost does not work, I may have to leave and find work far away.|h:think!sad
h|ទេ! លោកតាថាត្រូវអត់ធ្មត់។ ខ្ញុំនឹងកត់ត្រាវារាល់ថ្ងៃ។|No! Grandfather said to be patient. I will write down what I see every day.|h:write
n|{h} កត់ត្រាកម្តៅ សំណើម និងថ្ងៃដែលត្រូវត្រឡប់គំនរជី។|{h} noted the heat, the moisture, and the days to turn the pile.|h:write
# plant|garden|day|clear|happy|គ្រាប់ពូជថ្មី|New Seeds|h:-.35 f:.35|sack:.75|.0>.15
n|បីខែក្រោយមក ជីកំប៉ុសប្រែជាខ្មៅ ធូរ ហើយមានក្លិនដីស្អាត។|Three months later the compost had turned dark and crumbly, with a clean earthy smell.|h:shovel f:idle
h|មើលណ៎ {f}! ដីលែងរឹងហើយ មានជន្លេនទៀតផង!|Look, {f}! The soil is soft now, and there are even worms!|h:cheer
f|ជន្លេនឬ? អូ៎ ពួកវាជាកម្មករតូចៗរបស់ដីមែនទេ?|Worms? Oh, so they are the soil's tiny workers?|f:think
h|ត្រូវហើយ! ឥឡូវយើងដាំត្រសក់ និងស្ពៃជាមួយគ្នា។|Exactly! Now let us plant cucumbers and greens together.|h:plant f:plant
-|2.6||h:water f:plant
n|ពួកគេដាំគ្រាប់ពូជម្តងមួយៗ ហើយស្រោចទឹកដោយក្តីសង្ឃឹម។|They planted the seeds one by one and watered them with hope.|h:water f:water
# storm|garden|night|storm|tense|ព្យុះកណ្តាលយប់|The Midnight Storm|h:-1.3 f:1.3||.35>.35
n|តែយប់មួយ ព្យុះដ៏ធំមួយបានបោកបក់មកលើភូមិ។|But one night a great storm swept down on the village.|h:run>-.35
h|អត់ទេ! សួនខ្ញុំ! ខ្ញុំត្រូវតែការពារកូនដំណាំ!|No! My garden! I must protect the seedlings!|h:hammer!scared
f|{h}! ខ្ញុំមកជួយហើយ! កាន់បង្គោលនេះឱ្យជាប់!|{h}! I am here to help! Hold this post tight!|f:run>.3>hammer
h|អរគុណ {f}! បើមានគ្នាពីរនាក់ យើងធ្វើបាន!|Thank you, {f}! Together we can do this!|h:hammer
n|ពួកគេធ្វើរបងការពារខ្យល់ រហូតដល់មេឃរះស្វាង។|They built a windbreak and worked until the sky grew light.|h:hammer f:hammer
# harvest|garden|dawn|clear|epic|ថ្ងៃប្រមូលផល|Harvest Day|h:-.45 f:.1 e:1.3|basket:-.1|.8>1
n|ព្រឹកឡើង ព្រះអាទិត្យរះ ហើយសួនទាំងមូលនៅតែបៃតងខ្ចី។|Morning came, the sun rose, and the whole garden was still standing, fresh and green.|h:shock!happy f:cheer
f|ឫសវាចាក់ជ្រៅ ទើបខ្យល់មិនអាចដករំលើងបាន!|The roots went deep, so the wind could not pull them out!|f:point!happy h:pick
e|ល្អណាស់ចៅ! ចៅមិនត្រឹមតែចិញ្ចឹមដំណាំទេ ចៅចិញ្ចឹមដី។|Well done, child! You did not only feed the plants. You fed the soil.|e:walk>.55>clap h:idle
h|អរគុណលោកតា។ ខ្ញុំនឹងចែករំលែកវិធីនេះឱ្យអ្នកភូមិទាំងអស់។|Thank you, Grandfather. I will share this with everyone in the village.|h:sampeah e:nod
n|ចាប់ពីថ្ងៃនោះមក វាលស្រែដែលធ្លាប់ស្ងាត់ ក៏ពេញដោយសំណើចឡើងវិញ។|From that day on, the quiet fields were filled with laughter again.|h:cheer f:dance e:laugh`,
  },

  folk: {
    icon: '🐇', km: 'រឿងព្រេង', en: 'Folktale', title: ['ទន្សាយឆ្លាត និងខ្លាលោភ', 'The Clever Rabbit and the Greedy Tiger'],
    log: 'ទន្សាយប្រើប្រាជ្ញាជួយសត្វព្រៃ ឱ្យរួចពីខ្លាដែលចង់បានអ្វីៗទាំងអស់',
    cast: { h: ['ទន្សាយ', 'Rabbit', 'm', 'rabbit'], f: ['ស្វា', 'Monkey', 'f', 'monkey'], e: ['តាព្រៃ', 'Old Forester', 'm', 'grandpa'], x: ['ខ្លា', 'Tiger', 'm', 'tiger'] },
    text: `
# once|forest|dawn|fog|calm|ព្រៃកាលពីព្រេងនាយ|The Forest of Long Ago|h:-.3 f:.4|
n|កាលពីព្រេងនាយ មានព្រៃធំមួយ ដែលសត្វទាំងអស់រស់នៅជាមួយគ្នាដោយសុខសាន្ត។|Long, long ago there was a great forest where all the animals lived in peace.|h:pick f:eat
n|ក្នុងព្រៃនោះ មានទន្សាយមួយឈ្មោះ {h} ខ្លួនតូច តែប្រាជ្ញាធំ។|In that forest lived a rabbit named {h}, small in body but great in wit.|h:jump
f|{h}! ថ្ងៃនេះផ្លែឈើទុំច្រើនណាស់ មកញ៉ាំជាមួយគ្នា!|{h}! So much fruit is ripe today. Come and eat with me!|f:wave
h|អរគុណ {f}! តែទុកខ្លះឱ្យអ្នកដទៃផងណា។|Thank you, {f}! But let us leave some for the others.|h:eat f:eat
# tiger|forest|day|wind|tense|សេចក្តីប្រកាសរបស់ខ្លា|The Tiger's Decree|h:-.7 f:-.35 x:1.4|mango:.1
x|គ្រហឹម! ឈប់ទាំងអស់គ្នា! ព្រៃនេះជារបស់អញហើយ!|Roar! Stop, all of you! This forest belongs to me now!|x:walk>.45>angry h:scared f:scared
f|តែ... តែព្រៃនេះជារបស់យើងទាំងអស់គ្នាតើ!|But... but this forest belongs to all of us!|f:scared
x|ចាប់ពីថ្ងៃនេះ ផ្លែឈើទាំងអស់ត្រូវយកមកឱ្យអញ បើមិនដូច្នោះ អញស៊ីឯង!|From today, bring all the fruit to me, or I will eat you up!|x:point!angry
n|សត្វទាំងអស់ភ័យញ័រ តែ {h} ឈរគិតយ៉ាងស្ងៀមស្ងាត់។|All the animals trembled, but {h} stood quietly, thinking.|h:think f:scared
x|ហាហាហា! ស្អែកព្រឹក អញរង់ចាំនៅទីនេះ!|Ha ha ha! I will be waiting here tomorrow morning!|x:laugh
# council|cave|night|clear|tense|ការប្រជុំសម្ងាត់|The Secret Meeting|h:-.3 f:.3|fire:0
n|យប់នោះ ពួកគេជួបគ្នាដោយសម្ងាត់ក្នុងរូងភ្នំ។|That night they met secretly in a cave.|h:sit f:sit
f|យើងគ្មានកម្លាំងតតាំងនឹងវាទេ។ យើងរត់ទៅព្រៃផ្សេងទៅ!|We are not strong enough to fight. Let us run away to another forest!|f:cry
h|កម្លាំងឈ្នះបានតែម្តង តែប្រាជ្ញាឈ្នះបានយូរ។|Strength wins once, but wisdom wins for a long time.|h:talk f:idle
f|ចុះឯងមានគំនិតអ្វី?|So what is your idea?|f:think
h|ខ្លាលោភណាស់។ យើងនឹងប្រើសេចក្តីលោភនោះ ធ្វើជាអន្ទាក់។|The tiger is very greedy. We will turn that greed into a trap.|h:point!happy f:shock
# forester|village|dawn|clear|calm|សុំជំនួយពីតាព្រៃ|Asking the Old Forester|h:-1.3 e:.3|chicken:.7 well:-.75
n|មុនថ្ងៃរះ {h} រត់ទៅរក {e} ដែលស្រឡាញ់សត្វព្រៃ។|Before sunrise {h} ran to {e}, who loved the forest animals.|h:run>-.25 e:sweep
h|លោកតា! ខ្ញុំសុំខ្ចីកញ្ច្រែងធំបំផុតរបស់លោកតាបានទេ?|Grandfather! May I borrow your very biggest basket?|h:sampeah e:idle
e|បានចៅ។ តែកុំធ្វើបាបអ្នកណាឱ្យស្លាប់ណា។ ប្រាជ្ញាល្អ ត្រូវមានមេត្តា។|You may. But do no one any deadly harm. True wisdom needs kindness.|e:talk h:idle
h|ខ្ញុំសន្យា លោកតា។ ខ្ញុំគ្រាន់តែចង់ឱ្យវាយល់ប៉ុណ្ណោះ។|I promise, Grandfather. I only want the tiger to understand.|h:nod e:give
# bait|river|day|clear|funny|ត្រីយក្សក្នុងទន្លេ|The Giant Fish in the River|h:-.3 x:1.4|basket:-.6
h|លោកម្ចាស់ខ្លា! ផ្លែឈើតូចពេក។ ក្នុងទន្លេនេះមានត្រីយក្សមួយ!|Lord Tiger! Fruit is too small for you. There is a giant fish in this river!|h:wave x:walk>.3>idle
x|ត្រីយក្ស? វានៅឯណា? ប្រាប់អញភ្លាម!|A giant fish? Where is it? Tell me at once!|x:shock
h|ត្រូវចងកញ្ច្រែងនេះនឹងកន្ទុយ ហើយអង្គុយស្ងៀមឱ្យដល់ល្ងាច។|Tie this basket to your tail, then sit perfectly still until evening.|h:point
x|ស្រួលណាស់! អញនឹងស៊ីវាតែម្នាក់ឯង មិនចែកអ្នកណាទេ!|Easy! I will eat it all by myself and share with no one!|x:sit!happy
n|ខ្លាអង្គុយរង់ចាំ ខណៈដែលខ្សែទឹកនាំខ្សាច់ចូលពេញកញ្ច្រែងបន្តិចម្តងៗ។|The tiger sat and waited while the current slowly filled the basket with sand.|x:fish h:laugh
# stuck|river|dusk|wind|funny|ជាប់កន្ទុយ|Stuck by the Tail|x:.2 h:-.75 f:-.45|
x|យី! ធ្ងន់ណាស់! ត្រីយក្សជាប់ហើយ! អញទាញ... អញទាញ!|Wow, so heavy! I have caught the giant fish! I pull... and pull!|x:push!happy f:laugh
x|ហេតុអ្វីអញកម្រើកមិនរួច? ជួយផង! ទឹកកំពុងឡើងហើយ!|Why can I not move? Help! The water is rising!|x:scared f:shock
f|ល្អហើយ! ទុកវាចោលនៅទីនេះទៅ {h}!|Serves you right! Let us just leave the tiger here, {h}!|f:angry
h|ទេ {f}។ បើយើងមិនជួយ យើងក៏មិនខុសពីវាដែរ។|No, {f}. If we do not help, we are no different.|h:nod f:idle
n|{h} លោតទៅមុខ ហើយខាំខ្សែឱ្យដាច់ទាន់ពេលវេលា។|{h} leapt forward and bit through the rope just in time.|h:run>-.1>jump x:jump
# sorry|forest|night|clear|sad|ទឹកភ្នែករបស់ខ្លា|The Tiger's Tears|x:.35 h:-.15 f:-.55|fire:.0
x|ឯងអាចទុកឱ្យអញលង់ទឹកបាន។ ហេតុអ្វីឯងជួយអញ?|You could have let me drown. Why did you save me?|x:cry h:sit f:sit
h|ព្រោះព្រៃនេះត្រូវការលោក ដូចដែលលោកត្រូវការព្រៃដែរ។|Because this forest needs you, just as you need the forest.|h:talk
x|តាមពិត អញខ្លាចឃ្លាន។ តូចៗ អញធ្លាប់អត់អាហារតែម្នាក់ឯង។|The truth is, I am afraid of hunger. When I was small I starved all alone.|x:sit!sad
f|បើដូច្នោះ... ស្អែកមកញ៉ាំបាយជាមួយយើងទៅ។|In that case... come and eat with us tomorrow.|f:give!happy
x|អរគុណ។ ពីនេះទៅ អញនឹងការពារព្រៃនេះ ជាមួយឯងទាំងអស់គ្នា។|Thank you. From now on I will protect this forest together with all of you.|x:sampeah
# feast|festival|night|clear|happy|ពិធីជប់លៀងក្នុងព្រៃ|The Forest Feast|h:-.55 f:-.15 x:.3 e:.7|drum:.95
n|យប់បន្ទាប់ សត្វទាំងអស់រៀបចំពិធីជប់លៀងក្រោមពន្លឺចន្លុះ។|The next night all the animals held a feast by lantern light.|h:dance f:dance x:drum e:clap
x|ញ៉ាំឱ្យឆ្អែតទៅ! ថ្ងៃនេះអញជាអ្នកចែកម្ហូប!|Eat your fill! Today I am the one who shares the food!|x:give!happy
f|អូ៎! ខ្លាលោភ ក្លាយជាខ្លាចិត្តល្អហើយ!|Oh! The greedy tiger has become a kind tiger!|f:cheer h:laugh
e|ចាំទុកណា កូនចៅ៖ អ្នកខ្លាំង គឺអ្នកដែលចេះចែករំលែក។|Remember this, children: the strong one is the one who shares.|e:talk
n|តាំងពីពេលនោះមក គេនិយាយថា ប្រាជ្ញាដែលមានមេត្តា ឈ្នះអ្វីៗទាំងអស់។|And ever since, people say that wisdom with kindness can win over anything.|h:cheer f:dance x:dance e:clap`,
  },

  adventure: {
    icon: '🗺️', km: 'ផ្សងព្រេង', en: 'Adventure', title: ['ផែនទីថ្មពណ៌ខៀវ', 'Map of the Blue Stone'],
    log: 'មិត្តពីរនាក់តាមផែនទីចាស់ ទៅរកថ្មពណ៌ខៀវដែលបាត់រាប់រយឆ្នាំ',
    cast: { h: ['រតនា', 'Ratana', 'f', 'girl2'], f: ['វិចិត្រ', 'Vichet', 'm', 'boy'], e: ['តាសុខ', 'Ta Sok', 'm', 'grandpa'] },
    text: `
# attic|home|day|rain|calm|ប្រអប់ចាស់|The Old Box|h:-.3 f:.35|chest:0
n|ថ្ងៃមួយភ្លៀងធ្លាក់ {h} និង {f} សម្អាតផ្ទះចាស់របស់ {e}។|One rainy day {h} and {f} were cleaning the old house of {e}.|h:sweep f:sweep
f|{h} មើលនេះ! ប្រអប់ចាស់មួយ ធូលីពេញហ្នឹង!|{h}, look at this! An old box, covered in dust!|f:point
h|ខាងក្នុងមានផែនទី! មានគូររូបថ្មពណ៌ខៀវមួយនៅកណ្តាលភ្នំ។|There is a map inside! It shows a blue stone in the heart of a mountain.|h:read f:shock
f|កំណប់មែនទេ? យើងនឹងក្លាយជាអ្នកមានហើយ!|Is it treasure? We are going to be rich!|f:jump!happy
h|ចាំសិន។ យើងត្រូវសួរលោកតាជាមុន។|Wait. We should ask Grandfather first.|h:think f:idle
# legend|village|dusk|clear|calm|រឿងដែលលោកតាលាក់|Grandfather's Secret|h:-.5 f:-.15 e:.4|fire:.05
e|ថ្មនោះហៅថា ភ្នែកទឹក។ វាធ្លាប់ការពារប្រភពទឹករបស់ភូមិយើង។|That stone is called the Eye of Water. It once guarded our village spring.|e:sit h:sit f:sit
h|ចុះហេតុអ្វីវាបាត់ទៅវិញ លោកតា?|Then why did it disappear, Grandfather?|h:think
e|មានគេលួចវាទៅ ហើយតាំងពីពេលនោះ អណ្តូងយើងក៏រីងបន្តិចម្តងៗ។|Someone stole it, and ever since then our well has slowly been drying up.|e:talk!sad
h|យើងនឹងទៅរកវា ហើយយកវាត្រឡប់មកវិញ!|We will go and find it, and bring it home!|h:cheer f:shock
e|បើចៅសម្រេចចិត្តហើយ យកចង្កៀងនេះទៅ។ កុំបែកគ្នាឱ្យសោះណា។|If your mind is made up, take this lantern. And never leave each other's side.|e:give
# trail|mountain|dawn|clear|epic|ផ្លូវឡើងភ្នំ|The Mountain Trail|h:-1.3 f:-1.6|tent:.75
n|មុនថ្ងៃរះ អ្នកដំណើរទាំងពីរចាប់ផ្តើមឡើងភ្នំ។|Before sunrise the two travellers began to climb.|h:walk>-.1 f:walk>-.5
f|ហត់ណាស់... ជើងខ្ញុំសុំឈប់សម្រាកហើយ។|So tired... my legs are asking for a holiday.|f:stretch!sad
h|មើលទៅក្រោមណ៎! ភូមិយើងនៅតូចដូចប្រអប់ឈើគូស។|Look down there! Our village is as small as a matchbox.|h:point
f|ស្អាតមែន... មិនអីទេ ខ្ញុំដើរបានទៀត!|It is beautiful... All right, I can keep going!|f:cheer
n|ពួកគេបរិភោគនំអន្សម ផឹកទឹក រួចបន្តដំណើរទៅមុខ។|They ate sticky rice cakes, drank some water and pressed on.|h:eat f:drink
# river|river|day|wind|tense|ឆ្លងទន្លេទឹកហូរ|Crossing the Wild River|h:-.15 f:.2|boat:0
n|នៅជើងភ្នំម្ខាងទៀត ទន្លេធំមួយរារាំងផ្លូវ មានតែទូកចាស់មួយប៉ុណ្ណោះ។|On the far side a wide river blocked the way, with only one old boat.|h:row f:row
f|ទូកនេះធ្លាយហើយ {h}! ទឹកចូលពេញជើងខ្ញុំ!|This boat is leaking, {h}! The water is over my feet!|f:scared
h|អុំឱ្យលឿន! ខ្ញុំរាប់ មួយ ពីរ! មួយ ពីរ!|Row faster! I will count: one, two! One, two!|h:row f:row
f|ដល់ហើយ! ដល់ហើយ! ខ្ញុំលែងសើចចំអកឱ្យអ្នកហែលទឹកទៀតហើយ។|We made it! We made it! I will never laugh at swimmers again.|f:cheer h:laugh
# ruins|ruins|day|fog|tense|ប្រាសាទដែលគេភ្លេច|The Forgotten Temple|h:-1.3 f:-1.6|
n|ក្នុងអ័ព្ទស្តើង ប្រាសាទបុរាណមួយលេចឡើងដូចក្នុងសុបិន។|Through the thin mist an ancient temple appeared, as if in a dream.|h:walk>-.2 f:sneak>-.6
h|ផែនទីសរសេរថា ដើរតាមស្រមោល កុំដើរតាមពន្លឺ។|The map says: follow the shadow, not the light.|h:read
f|ស្រមោលឬ? ក្រែងស្រមោលចង្អុលទៅជញ្ជាំងនោះ!|The shadow? Hey, the shadow is pointing at that wall!|f:point
h|រុញជាមួយគ្នា! មានទ្វារសម្ងាត់!|Push with me! There is a secret door!|h:push f:push
-|2.4||h:push f:push
# cave|cave|night|clear|tense|រូងភ្នំងងឹត|The Dark Cave|h:-1.3 f:-1.6|crystal:.6
n|ទ្វារបើកឡើង ហើយពួកគេដើរចូលក្នុងភាពងងឹត ដោយមានតែចង្កៀងមួយ។|The door opened, and they stepped into the darkness with a single lantern.|h:lantern>-.25 f:sneak>-.6
f|{h}... ឯងឮសូរអ្វីទេ? ខ្ញុំគិតថាមានគេមើលយើង។|{h}... did you hear that? I think someone is watching us.|f:scared
h|នោះគ្រាន់តែប្រជៀវទេ។ ចាប់ដៃខ្ញុំ កុំបែកគ្នា។|Those are only bats. Take my hand, and stay close.|h:lantern
f|មើលនៅខាងមុខ! ពន្លឺពណ៌ខៀវ! គឺវាហើយ!|Look ahead! A blue light! That is it!|f:point!happy
h|ស្អាតណាស់... តែវាមិនមែនជារបស់យើងទេ។ វាជារបស់ភូមិ។|It is so beautiful... but it is not ours. It belongs to the village.|h:hold f:nod
# choice|mountain|dusk|storm|tense|ជម្រើសលើច្រាំងភ្នំ|The Choice on the Ridge|h:-.2 f:.3|
n|ពេលត្រឡប់មកវិញ ព្យុះបោក ហើយ {f} រអិលជើងនៅមាត់ជ្រោះ!|On the way back a storm broke, and {f} slipped at the edge of the cliff!|f:scared h:shock
f|ជួយផង {h}! កុំខ្វល់ពីខ្ញុំ! កាន់ថ្មឱ្យជាប់!|Help, {h}! No, forget about me! Hold on to the stone!|f:kneel!scared
h|ថ្មអាចរកម្តងទៀតបាន តែមិត្តដូចឯង មានតែម្នាក់ទេ!|A stone can be found again, but there is only one friend like you!|h:run>.1>push
n|{h} ទម្លាក់ថ្មចុះ ហើយទាញ {f} ឡើងមកដោយអស់ពីកម្លាំង។|{h} dropped the stone and pulled {f} up with every bit of strength.|f:kneel h:push
f|ឯងជួយជីវិតខ្ញុំ... មើល! ថ្មនោះនៅជាប់នឹងឫសឈើ!|You saved my life... Look! The stone is caught in the tree roots!|f:point!happy h:cheer
# return|village|dawn|clear|epic|ទឹកហូរមកវិញ|The Water Returns|h:-.4 f:-.05 e:.35|well:.75 flowers:-.8
n|ពួកគេដាក់ភ្នែកទឹកទៅកន្លែងដើម ហើយអណ្តូងភូមិក៏ពេញដោយទឹកថ្លា។|They set the Eye of Water back in its place, and the village well filled with clear water.|h:kneel f:cheer e:clap
e|កំណប់ពិតប្រាកដ មិនមែនថ្មទេចៅ គឺចិត្តដែលមិនបោះបង់គ្នា។|The real treasure is not the stone, children. It is a heart that never abandons a friend.|e:talk h:idle
f|ដូច្នេះ ខ្ញុំជាអ្នកមានហើយ ព្រោះខ្ញុំមាន {h}!|Then I am already rich, because I have {h}!|f:laugh h:laugh
h|ហេ {f}... ខាងក្រោយផែនទី មានគូរផ្លូវមួយទៀត!|Hey, {f}... there is another path drawn on the back of the map!|h:read f:shock
n|ហើយដំណើរផ្សងព្រេងថ្មី ក៏ចាប់ផ្តើមឡើងពីទីនោះ។|And that is where a brand new adventure began.|h:cheer f:jump e:wave`,
  },

  ghost: {
    icon: '👻', km: 'រន្ធត់', en: 'Ghost story', title: ['ផ្ទះចាស់ចុងភូមិ', 'The House at the End of the Village'],
    log: 'សម្លេងខ្លុយកណ្តាលយប់ នាំក្មេងពីរនាក់ទៅរកអាថ៌កំបាំងដែលគេភ្លេច',
    cast: { h: ['ចន្ថា', 'Chantha', 'm', 'boy'], f: ['លីដា', 'Lida', 'f', 'girl'], e: ['យាយនួន', 'Yeay Nuon', 'f', 'grandma'], x: ['វិញ្ញាណ', 'Spirit', 'f', 'ghost'] },
    text: `
# flute|village|night|fog|tense|សម្លេងខ្លុយកណ្តាលយប់|A Flute at Midnight|h:-.3 f:.3|fire:0
n|រាល់យប់ពេញបូណ៌មី អ្នកភូមិឮសម្លេងខ្លុយចេញពីផ្ទះចាស់ចុងភូមិ។|Every full moon the villagers heard a flute from the old house at the end of the village.|h:sit f:sit
f|ឮទេ {h}? សម្លេងនោះ... មកម្តងទៀតហើយ!|Do you hear it, {h}? That sound... it is back again!|f:scared
h|គេថាផ្ទះនោះគ្មានមនុស្សនៅ តាំងពីហាសិបឆ្នាំមុន។|They say nobody has lived in that house for fifty years.|h:talk
f|ដូច្នេះ... អ្នកណាជាអ្នកផ្លុំ?|Then... who is playing?|f:scared
h|មានវិធីតែមួយទេដើម្បីដឹង។ យើងទៅមើល!|There is only one way to know. Let us go and see!|h:point f:shock
# warn|home|night|clear|calm|ពាក្យព្រមានរបស់លោកយាយ|Grandmother's Warning|h:-.4 f:-.05 e:.45|lamp:.8
e|ចៅៗ កុំទៅណា! ផ្ទះនោះមានទុក្ខច្រើនណាស់។|Children, do not go! That house holds so much sorrow.|e:talk!sad h:idle
h|លោកយាយស្គាល់អ្នកនៅផ្ទះនោះដែរឬ?|Grandmother, did you know the people who lived there?|h:think
e|កាលយាយនៅក្មេង មានមិត្តម្នាក់ចូលចិត្តផ្លុំខ្លុយ។ ថ្ងៃមួយ គេបាត់ទៅ។|When I was a child I had a friend who loved the flute. One day my friend was gone.|e:sit!sad
f|លោកយាយយំហើយ {h}... យើងត្រូវតែរកការពិត។|Grandmother is crying, {h}... We have to find the truth.|f:nod
# road|forest|night|wind|tense|ផ្លូវងងឹត|The Dark Path|h:-1.3 f:-1.6|
n|ពួកគេកាន់ចង្កៀងមួយ ដើរកាត់ព្រៃឫស្សីដែលខ្យល់បក់ស្រាលៗ។|With a single lantern they crossed the trees as the wind whispered.|h:lantern>-.1 f:sneak>-.5
f|មានអ្វីប៉ះស្មាខ្ញុំ! {h} មានអ្វីប៉ះស្មាខ្ញុំ!|Something touched my shoulder! {h}, something touched my shoulder!|f:scared
h|ហាហា! នោះស្លឹកចេកទេតើ!|Haha! It is only a banana leaf!|h:laugh
f|កុំសើច! បេះដូងខ្ញុំស្ទើរតែលោតចេញមកក្រៅហើយ!|Do not laugh! My heart almost jumped out!|f:angry
-|2.2||h:lantern>.5 f:sneak>.1
# gate|haunted|night|fog|tense|មុខទ្វារផ្ទះចាស់|At the Old Door|h:-1.3 f:-1.6|
n|ផ្ទះចាស់ឈរស្ងៀមក្រោមពន្លឺព្រះចន្ទ ហើយសម្លេងខ្លុយក៏ឈប់ភ្លាម។|The old house stood silent in the moonlight, and the flute stopped at once.|h:sneak>-.35 f:sneak>-.65
f|វាដឹងថាយើងមកហើយ... យើងទៅផ្ទះវិញទៅ!|It knows we are here... Let us go home!|f:scared
h|សួស្តី? មានអ្នកណានៅខាងក្នុងទេ?|Hello? Is anybody inside?|h:lantern
n|ក្រ៊ាក... ទ្វារបើកឡើងដោយខ្លួនឯង យឺតៗ។|Creak... The door slowly opened by itself.|h:shock f:scared
# spirit|haunted|night|clear|sad|វិញ្ញាណពណ៌ស|The White Spirit|h:-.5 f:-.8 x:.45|
x|កុំ... ខ្លាច... អី។ ខ្ញុំមិនមែនមកបំភ័យទេ។|Do not... be... afraid. I did not come to frighten you.|x:float h:shock f:scared
h|អ្ន... អ្នកជាអ្នកណា?|Wh... who are you?|h:scared
x|ខ្ញុំផ្លុំខ្លុយរង់ចាំមិត្តម្នាក់ ដែលសន្យាថានឹងត្រឡប់មកវិញ។|I play my flute, waiting for a friend who promised to come back.|x:flute
f|មិត្តរបស់អ្នក... ឈ្មោះអ្វី?|Your friend... what is their name?|f:think h:idle
x|គេឈ្មោះ {e}។ យើងរត់លេងក្រោមដើមស្វាយនេះរាល់ថ្ងៃ។|The name is {e}. We used to play under this mango tree every day.|x:cry h:shock f:shock
# letter|haunted|night|wind|sad|សំបុត្រក្រោមដើមស្វាយ|The Letter Under the Tree|h:-.2 f:-.55 x:.5|mango:.1
x|មុនខ្ញុំឈឺធ្ងន់ ខ្ញុំបានកប់សំបុត្រមួយនៅទីនេះ តែគ្មានអ្នកណារកឃើញ។|Before my illness took me, I buried a letter here, but no one ever found it.|x:point
h|{f} កាន់ចង្កៀង! ខ្ញុំជីក!|{f}, hold the lantern! I will dig!|h:dig f:lantern
-|2.4||h:dig f:lantern
f|មានប្រអប់តូចមួយ! សំបុត្រនៅខាងក្នុងនៅល្អ!|There is a little box! The letter inside is still whole!|h:hold f:cheer
x|សូមយកវាទៅឱ្យគេ មុនពេលព្រះចន្ទលិច។|Please take it to my friend before the moon sets.|x:sampeah
# reunite|haunted|dawn|clear|sad|ការជួបជុំ|The Reunion|e:-1.3 h:-1.6 x:.4|mango:.1
n|{e} ដើរមកយឺតៗ ដៃញ័រកាន់សំបុត្រចាស់នោះ។|{e} came walking slowly, holding the old letter in trembling hands.|e:walk>-.2 h:walk>-.65
e|ឯងសរសេរថា ឯងមិនខឹងនឹងខ្ញុំ។ ខ្ញុំសុំទោស ដែលខ្ញុំមកយឺត។|You wrote that you were never angry with me. I am sorry I came so late.|e:cry
x|ឯងមកហើយ។ ប៉ុណ្ណឹងគឺគ្រប់គ្រាន់ហើយ។|You came. That is all I ever needed.|x:float!happy
n|ពន្លឺព្រឹកដំបូងចាំងមក ហើយវិញ្ញាណពណ៌សនោះ ញញឹម រួចរលាយទៅជាមួយខ្យល់។|The first light of morning touched the spirit, who smiled and faded into the breeze.|x:wave!happy e:wave h:sampeah
# morning|garden|day|clear|happy|ផ្កាសនៅដើមស្វាយ|White Flowers|h:-.4 f:0 e:.45|flowers:-.75 flowers:.75|.5>.8
n|ចាប់ពីថ្ងៃនោះមក គ្មានអ្នកណាខ្លាចផ្ទះចាស់នោះទៀតទេ។|From that day on, nobody was afraid of the old house.|h:water f:plant e:idle
f|លោកយាយ! យើងដាំផ្កាសនៅទីនេះ ដើម្បីចងចាំមិត្តរបស់លោកយាយ។|Grandmother! We are planting white flowers here to remember your friend.|f:plant e:nod
e|អរគុណចៅៗ។ ចាំណា សន្យាអ្វី ត្រូវធ្វើវាទាន់ពេល។|Thank you, children. Remember: keep your promises while there is time.|e:talk!happy
h|{yh} លោកយាយ! ហេ... ឯងឮទេ {f}? សម្លេងខ្លុយ!|Yes, Grandmother! Hey... do you hear that, {f}? A flute!|h:shock
n|តែលើកនេះ សម្លេងខ្លុយនោះស្រស់ស្រាយ ដូចសម្លេងសើច។|But this time the flute sounded bright, just like laughter.|h:cheer f:dance e:laugh`,
  },

  comedy: {
    icon: '🤖', km: 'កំប្លែង', en: 'Comedy', title: ['មនុស្សយន្តខ្ជិល', 'The Lazy Robot'],
    log: 'អ្នកខ្ជិលបង្កើតមនុស្សយន្តធ្វើការងារផ្ទះជំនួស តែវាធ្វើខុសទាំងអស់',
    cast: { h: ['សុភា', 'Sophea', 'm', 'boy'], f: ['ចាន់រី', 'Chanry', 'f', 'girl2'], e: ['តាហ៊ុន', 'Ta Hun', 'm', 'grandpa'], x: ['ប៊ីប', 'Beep', 'm', 'robot'] },
    text: `
# lazy|home|day|clear|funny|អ្នកខ្ជិលលេខមួយ|Champion of Laziness|h:-.1 f:1.4|
n|ក្នុងភូមិមួយ មានអ្នកខ្ជិលលេខមួយ ឈ្មោះ {h}។|In a certain village lived the champion of laziness, a person named {h}.|h:sleep
f|{h}! ម៉ោងដប់ហើយ! ឯងសន្យាថាបោសផ្ទះតាំងពីសប្តាហ៍មុន!|{h}! It is ten o'clock! You promised to sweep the house last week!|f:walk>.45>angry
h|ខ្ញុំកំពុងបោស... ក្នុងសុបិន។|I am sweeping... in my dream.|h:sleep
f|ក្នុងសុបិន? ចុះចានដែលមិនទាន់លាងនោះ?|In your dream? And what about those dirty dishes?|f:point!angry
h|ចាំសិន! ខ្ញុំមានគំនិតអស្ចារ្យមួយ! ខ្ញុំនឹងបង្កើតមនុស្សយន្ត!|Wait! I have a brilliant idea! I will build a robot!|h:jump!happy f:shock
# build|lab|night|clear|funny|បង្កើតមនុស្សយន្ត|Building the Robot|h:-.3 x:.35|radio:.75
n|អ្នកដែលខ្ជិលបោសផ្ទះមួយម៉ោង បែរជាធ្វើការពេញមួយយប់។|The one too lazy to sweep for an hour worked the whole night through.|h:hammer x:idle
h|វីសនេះនៅទីនេះ ខ្សែនេះនៅទីនោះ ហើយវីសលើសប្រាំ... មិនអីទេ!|This screw here, that wire there, and five screws left over... never mind!|h:hammer
-|2.2||h:hammer
x|ប៊ីប ប៊ីប! សួស្តីម្ចាស់! តើខ្ញុំត្រូវធ្វើអ្វី?|Beep beep! Hello, master! What shall I do?|x:wave h:shock
h|វានិយាយបាន! ប៊ីប! ស្អែកឯងធ្វើការងារទាំងអស់ជំនួសខ្ញុំ!|It talks! Beep! Tomorrow you will do all of my chores!|h:cheer x:nod
# sweep|home|dawn|clear|funny|បោសផ្ទះតាមរបៀបប៊ីប|Sweeping, Robot Style|h:.35 x:-.3|
h|ប៊ីប បោសធូលីចេញពីផ្ទះឱ្យអស់!|Beep, sweep everything out of the house!|h:point x:nod
x|ប៊ីប! យល់ហើយ! បោសអ្វីៗចេញពីផ្ទះឱ្យអស់!|Beep! Understood! Sweeping everything out of the house!|x:sweep
h|ទេៗ! នោះកៅអី! នោះទូរទស្សន៍! នោះ... ខោខ្ញុំ!|No, no! That is the chair! That is the television! That is... my trousers!|h:scared
x|ផ្ទះស្អាតហើយម្ចាស់! គ្មានអ្វីនៅសល់សោះ!|The house is clean, master! There is nothing left at all!|x:cheer h:cry
# water|garden|day|clear|funny|ស្រោចទឹកខុសកន្លែង|Watering the Wrong Thing|x:-.2 f:.3 h:.75||.4>.4
n|ថ្ងៃត្រង់ {h} ឱ្យប៊ីបទៅស្រោចទឹកសួន។|At noon {h} sent Beep to water the garden.|x:water f:read h:sleep
x|ប៊ីប! រកឃើញរុក្ខជាតិមួយ មានសក់វែង!|Beep! Found one plant with long hair!|x:water f:shock
f|អាយ! ខ្ញុំមិនមែនជាស្ពៃទេ! ខ្ញុំជាមនុស្ស!|Argh! I am not a cabbage! I am a person!|f:angry
x|សុំទោស! ស្ពៃ ដែលចេះស្រែក គឺកម្រណាស់!|Sorry! A cabbage that can shout is very rare!|x:sampeah h:laugh
f|{h}! ឯងនិងមនុស្សយន្តឯង ត្រូវតែទទួលខុសត្រូវ!|{h}! You and your robot will answer for this!|f:point!angry h:scared
# cook|kitchen|dusk|clear|funny|សម្លផ្អែមប្រៃ|The Sweet and Salty Soup|x:-.35 h:.1 e:.6|table:.6
h|ល្ងាចនេះលោកតាមកញ៉ាំបាយ។ ប៊ីប ដាក់អំបិលបន្តិចណា!|Grandfather is coming for dinner. Beep, add a little salt!|h:point x:cook e:sit
x|បន្តិច... ស្មើនឹងប៉ុន្មានគីឡូ ម្ចាស់?|A little... how many kilos is that, master?|x:think
e|មើលទៅឆ្ងាញ់ណាស់ចៅ។ តាសាកមួយម៉ាត់សិន។|It looks delicious, child. Let me try a spoonful.|e:eat
e|អឺ... ហ៊ឺ! សម្លនេះប្រៃជាងសមុទ្រទៅទៀត!|Urgh... whoa! This soup is saltier than the sea!|e:shock h:scared
x|ប៊ីប! ខ្ញុំបន្ថែមស្ករប្រាំគីឡូ ដើម្បីឱ្យស្មើគ្នា!|Beep! I will add five kilos of sugar to balance it!|x:cook e:scared
# chase|market|day|clear|funny|ដេញតាមប៊ីបក្នុងផ្សារ|Chasing Beep Through the Market|x:-1.4 h:-1.8 f:1.4|cart:.5
n|ថ្ងៃបន្ទាប់ ប៊ីបទៅផ្សារទិញស៊ុតដប់ តែវាទិញមាន់ដប់មកវិញ!|The next day Beep went to buy ten eggs and came back with ten chickens!|x:run>.25 h:run>-.3
h|ឈប់ប៊ីប! ខ្ញុំថាស៊ុត មិនមែនមាន់ទេ!|Stop, Beep! I said eggs, not chickens!|h:run x:run
x|ម្ចាស់! មាន់នេះជាស៊ុត ដែលទើបតែធំ!|Master! A chicken is just an egg that grew up!|x:laugh h:shock
f|ហាហាហា! លើកនេះ ប៊ីបនិយាយត្រូវហើយ!|Hahaha! This time Beep has a point!|f:walk>.7>laugh
-|2.5||x:dance h:angry f:laugh
# low|village|dusk|clear|sad|ប៊ីបអស់ថ្ម|Beep Runs Down|x:.1 h:-.35|lamp:.6
x|ម្ចាស់... ខ្ញុំធ្វើខុសច្រើនណាស់។ ម្ចាស់ខឹងខ្ញុំទេ?|Master... I made so many mistakes. Are you angry with me?|x:sit!sad h:idle
h|ប៊ីប... តាមពិត ខ្ញុំទេដែលខុស។ ខ្ញុំមិនដែលបង្រៀនឯងត្រឹមត្រូវ។|Beep... the truth is, I was the one at fault. I never taught you properly.|h:kneel!sad
x|ថ្មនៅសល់... មួយភាគរយ។ ខ្ញុំសប្បាយ... ដែលបានធ្វើការជាមួយម្ចាស់។|Battery... one percent. I was happy... working with you, master.|x:sleep
h|ប៊ីប! កុំឈប់អី! ចាំខ្ញុំ ខ្ញុំនឹងជួសជុលឯង!|Beep! Do not stop! Wait for me, I will fix you!|h:run>-.1>hammer
# team|garden|dawn|clear|happy|ក្រុមថ្មី|A Brand New Team|h:-.4 x:0 f:.4 e:.8||.6>1
n|ព្រឹកឡើង {h} ភ្ជាប់ប៊ីបជាមួយពន្លឺព្រះអាទិត្យ ហើយវាក៏ភ្ញាក់ឡើងវិញ។|In the morning {h} connected Beep to solar power, and the robot woke again.|x:jump h:cheer f:clap e:idle
x|ប៊ីប ប៊ីប! ម្ចាស់! ថ្ងៃនេះឱ្យខ្ញុំធ្វើអ្វី?|Beep beep! Master! What shall I do today?|x:wave
h|ថ្ងៃនេះ យើងធ្វើជាមួយគ្នា។ ខ្ញុំស្រោចទឹក ឯងបោសស្លឹកឈើ។|Today we work together. I water, and you sweep the leaves.|h:water x:sweep
f|អូ៎! {h} ធ្វើការ! តើខ្ញុំកំពុងយល់សប្តិឬ?|Oh! {h} is working! Am I dreaming?|f:shock e:laugh
e|ម៉ាស៊ីនល្អបំផុត គឺមនុស្សដែលចង់ធ្វើការចៅ។|The best machine of all, child, is a person who wants to work.|e:talk
n|តែរឿងសម្ល... គ្មានអ្នកណាឱ្យប៊ីបចម្អិនទៀតទេ!|But as for the soup... nobody ever let Beep cook again!|x:dance h:laugh f:laugh e:laugh`,
  },

  health: {
    icon: '🏃', km: 'កីឡា និងសុខភាព', en: 'Sport & Health', title: ['ជើងឯកពេលព្រឹក', 'The Morning Champion'],
    log: 'អ្នកដែលហត់តែឡើងជណ្តើរ ហាត់ប្រាណរហូតរត់ដល់ទីដៅ',
    cast: { h: ['ពិសិដ្ឋ', 'Piseth', 'm', 'sporty'], f: ['ស្រីនិច', 'Sreynich', 'f', 'sportyf'], e: ['តាប៉ុក', 'Ta Pok', 'm', 'grandpa'] },
    text: `
# tired|school|day|clear|funny|ហត់តែពីរជំហាន|Out of Breath|h:-1.3 f:.4|
n|{h} ជាមនុស្សចិត្តល្អ តែមានបញ្ហាមួយ គឺដើរតែពីរជំហានក៏ហត់។|{h} was kind-hearted, with just one problem: two steps and out of breath.|h:walk>-.3
h|ហឺ... ហឺ... អ្នកណាយកទីធ្លានេះមកដាក់ឆ្ងាយម្ល៉េះ?|Huff... puff... Who made this yard so wide?|h:kneel!sad
f|{h}! ខែក្រោយ ភូមិយើងមានការរត់ប្រណាំងប្រាំគីឡូម៉ែត្រ។ ចូលរួមទេ?|{h}! Next month our village holds a five kilometre race. Will you join?|f:wave
h|ប្រាំគីឡូ? ខ្ញុំរត់ទៅទូទឹកកកក៏ហត់ដែរ!|Five kilometres? I get tired running to the fridge!|h:shock f:laugh
f|ចាប់ផ្តើមពីតូចទៅ។ ស្អែកព្រឹក ម៉ោងប្រាំកន្លះ ខ្ញុំរង់ចាំនៅសួន!|Start small. Tomorrow, half past five, I will wait for you in the park!|f:point!happy
# first|park|dawn|clear|happy|ថ្ងៃទីមួយ|Day One|f:.3 h:-1.3|
n|ព្រឹកឡើង មេឃទើបតែភ្លឺ {f} ហាត់ប្រាណរួចជាស្រេច។|Next morning the sky was barely light, and {f} was already exercising.|f:jacks h:walk>-.35
f|ចាប់ផ្តើមពីពត់ខ្លួនសិន ដើម្បីកុំឱ្យរមួលសាច់ដុំ។|We begin with stretching, so we do not hurt our muscles.|f:stretch h:stretch
h|អូយ! ឆ្អឹងខ្ញុំលាន់ដូចផ្ទុះលាជ!|Ouch! My bones are popping like popcorn!|h:stretch!sad
f|ឥឡូវ លោតបើកដៃ ដប់ដង! មួយ ពីរ បី!|Now ten jumping jacks! One, two, three!|f:jacks h:jacks
-|3||f:jacks h:jacks
h|ដប់! ខ្ញុំធ្វើបាន! ខ្ញុំធ្វើបាន... ខ្ញុំសុំដេកសិន។|Ten! I did it! I did it... now I need to lie down.|h:sleep f:laugh
# food|kitchen|day|clear|calm|ចានបាយថ្មី|A New Kind of Plate|e:-.3 h:.35|table:.35
e|ហាត់ប្រាណតែម្យ៉ាងមិនគ្រប់ទេចៅ។ ត្រូវញ៉ាំឱ្យបានត្រឹមត្រូវដែរ។|Exercise alone is not enough, child. You must eat well too.|e:cook h:sit
h|លោកតា ខ្ញុំអាចញ៉ាំនំផ្អែមជំនួសបន្លែបានទេ?|Grandfather, may I eat sweets instead of vegetables?|h:think
e|បន្លែផ្តល់កម្លាំង ត្រីជួយសាច់ដុំ ហើយទឹកជួយកុំឱ្យខ្សោះជាតិទឹក។|Vegetables give you energy, fish helps your muscles, and water keeps you hydrated.|e:point
h|ម៉ាត់នេះ... អូ៎! ឆ្ងាញ់ជាងនំទៀត!|This bite... oh! It tastes better than cake!|h:eat!happy
# strong|park|day|clear|epic|រឹងមាំបន្តិចម្តងៗ|Stronger Every Day|h:-.3 f:.35|
n|មួយសប្តាហ៍ ពីរសប្តាហ៍ {h} មិនដែលខកខានម្តងណា។|One week, two weeks, and {h} never missed a single day.|h:squat f:squat
f|ខ្នងត្រង់! ជង្គង់បន្ធូរ! ដកដង្ហើមចេញពេលឡើង!|Back straight! Knees soft! Breathe out as you rise!|f:point h:squat
h|មើលខ្ញុំលើក! ម្សិលមិញ ខ្ញុំលើកបានតែចំហៀងទេ!|Watch me lift! Yesterday I could only move one side!|h:lift f:clap
-|2.6||h:lift f:squat
f|អស្ចារ្យណាស់ {h}! ឯងលែងហត់ពេលនិយាយហើយ!|Amazing, {h}! You can finally talk without gasping!|f:cheer h:laugh
# fall|road|dusk|rain|sad|ដួលក្រោមទឹកភ្លៀង|A Fall in the Rain|h:-1.3|
n|តែមួយសប្តាហ៍មុនការប្រកួត {h} រត់ក្នុងទឹកភ្លៀង ហើយរអិលដួល។|But one week before the race, {h} ran in the rain, slipped and fell.|h:run>0>kneel
h|អូយ ជើងខ្ញុំ... ប្រហែលជាខ្ញុំមិនសមនឹងរត់ទេ។|Ow, my leg... Maybe I was never meant to run.|h:sit!sad
h|គេទាំងអស់នឹងសើចចំអកឱ្យខ្ញុំ។ ខ្ញុំឈប់ហើយ។|Everyone will laugh at me. I give up.|h:cry
n|ទឹកភ្លៀង និងទឹកភ្នែក ហូរលាយគ្នាលើផ្លូវដែលស្ងាត់។|Rain and tears ran together on the silent road.|h:cry
# rest|home|night|clear|calm|ការសម្រាកក៏ជាការហាត់|Rest Is Training Too|h:-.25 e:.35|lamp:.75
e|ចៅដឹងទេ កាលតានៅក្មេង តាដួលដប់ពីរដង មុនពេលឈ្នះម្តង។|You know, when I was young I fell twelve times before I won once.|e:talk h:sit!sad
h|ដប់ពីរដង? ហើយលោកតាមិនបោះបង់ទេឬ?|Twelve times? And you never gave up, Grandfather?|h:shock
e|សម្រាកឱ្យជើងជា គេងឱ្យគ្រប់ រួចក្រោកម្តងទៀត។ នោះហើយជាអ្នកខ្លាំង។|Rest until your leg heals, sleep well, then rise again. That is what strong means.|e:nod h:idle
h|អរគុណលោកតា។ ខ្ញុំនឹងដកដង្ហើមវែងៗ ហើយចាប់ផ្តើមម្តងទៀត។|Thank you, Grandfather. I will breathe deeply and begin again.|h:meditate
# race|road|dawn|clear|epic|ថ្ងៃប្រណាំង|Race Day|h:-.35 f:.1 e:.85|sign:.6
n|ថ្ងៃប្រណាំងមកដល់ អ្នកភូមិឈរពេញផ្លូវ ស្រែកលើកទឹកចិត្ត។|Race day arrived, and villagers lined the road, cheering.|h:run f:run e:clap
f|រក្សាល្បឿនថេរ {h}! កុំប្រញាប់ពេក!|Keep a steady pace, {h}! Do not rush!|f:run
h|គីឡូទីបី... គីឡូទីបួន... ជើងខ្ញុំនៅតែរត់!|Third kilometre... fourth kilometre... my legs are still running!|h:run!happy
e|ទៅចៅ! ទៅ! កុំឈប់!|Go, child! Go! Do not stop!|e:cheer
-|2.6||h:run f:run e:cheer
# finish|festival|day|clear|happy|ខ្សែព្រ័ត្រនៃជ័យជម្នះ|The Finish Line|h:-.2 f:.25 e:.65|trophy:-.65
n|{h} មិនបានលេខមួយទេ តែបានដល់ទីដៅ ដោយស្នាមញញឹមធំបំផុត។|{h} did not come first, but crossed the line with the biggest smile of all.|h:cheer f:clap e:clap
h|ខ្ញុំបានលេខសាមសិបពីរ! ល្អបំផុតក្នុងជីវិតខ្ញុំ!|I came thirty-second! My best result ever!|h:jump
f|ឯងឈ្នះអ្នកដែលពិបាកឈ្នះបំផុត គឺខ្លួនឯងកាលពីម្សិលមិញ។|You beat the hardest rival there is: who you were yesterday.|f:talk!happy
e|ចុះស្អែកម៉ោងប្រាំកន្លះ? តាក៏ចង់រត់ដែរ!|So, tomorrow at half past five? I want to run too!|e:jacks h:laugh
n|រាល់ព្រឹក សួនក្នុងភូមិក៏លែងស្ងាត់ទៀត ព្រោះមានជើងឯកពេលព្រឹកច្រើនណាស់។|And every morning the village park was no longer quiet, for it was full of morning champions.|h:jacks f:jacks e:jacks`,
  },

  family: {
    icon: '💛', km: 'មនោសញ្ចេតនា', en: 'Family drama', title: ['ស្គររបស់ឪពុក', "Father's Drum"],
    log: 'កូនម្នាក់ស្វែងយល់ពីក្តីស្រឡាញ់របស់ឪពុក តាមរយៈស្គរចាស់មួយ',
    cast: { h: ['មករា', 'Makara', 'm', 'boy'], f: ['ស្រីពៅ', 'Sreypov', 'f', 'girl'], e: ['ឪពុក', 'Father', 'm', 'father'] },
    text: `
# city|home|night|rain|sad|កូនឆ្ងាយផ្ទះ|Far From Home|h:-.1|lamp:.6
n|{h} មករស់នៅទីក្រុងបីឆ្នាំហើយ ដោយមិនដែលត្រឡប់ទៅស្រុកកំណើតម្តង។|{h} had lived in the city for three years without once going home.|h:write
-|2||h:phone
h|អាឡូ? {f} ឬ? អ្វី? ឪពុកឈឺ?|Hello? {f}? What? Father is ill?|h:phone!scared
n|កាលចាកចេញ {h} បានឈ្លោះជាមួយឪពុក ព្រោះមិនចង់រៀនវាយស្គរតទៅទៀត។|{h} had left after a quarrel with Father, refusing to learn the drum any longer.|h:sit!sad
h|ខ្ញុំត្រូវទៅផ្ទះ។ ថ្ងៃនេះ។ ឥឡូវនេះ។|I have to go home. Today. Right now.|h:nod
# return|road|dawn|fog|calm|ផ្លូវទៅស្រុកកំណើត|The Road Home|h:-1.3 f:.5|sign:.75
n|ផ្លូវដីក្រហមដដែល ខ្យល់ត្រជាក់ដដែល តែបេះដូងរបស់ {h} ធ្ងន់ជាងមុន។|The same red road, the same cool wind, but {h}'s heart was heavier than before.|h:walk>-.2
f|បង {h}! បងមកពិតមែន! ខ្ញុំរង់ចាំនៅទីនេះតាំងពីព្រលឹម!|{h}! You really came! I have been waiting here since dawn!|f:run>.15>cheer
h|{f} ឯងធំហើយ! ឪពុកយ៉ាងម៉េចហើយ?|{f}, you have grown so much! How is Father?|h:shock
f|គាត់ខ្សោយណាស់។ តែរាល់ល្ងាច គាត់នៅតែជូតស្គររបស់បង។|Father is very weak. But every evening, still, he wipes the dust from your drum.|f:talk!sad h:think!sad
# father|home|day|clear|sad|ពាក្យដែលមិនបាននិយាយ|Words Left Unsaid|h:-1.3 e:.3|drum:.75
h|ឪពុក... កូនមកវិញហើយ។|Father... I have come home.|h:walk>-.25>sampeah e:sit
e|មកហើយឬកូន។ ញ៉ាំបាយនៅ? ស្គមណាស់។|You are here, child. Have you eaten? You are so thin.|e:talk
n|បីឆ្នាំមិនជួបគ្នា តែសំណួរដំបូងរបស់ឪពុក គឺញ៉ាំបាយហើយឬនៅ។|After three years apart, a father's first question was whether his child had eaten.|h:cry e:idle
h|ឪពុកមិនខឹងកូនទេឬ?|Are you not angry with me, Father?|h:kneel!sad
e|ខឹងដែរ។ តែឪពុកនឹកកូនច្រើនជាងខឹង។|I was angry. But I missed you far more than I was angry.|e:nod
# kitchen|kitchen|dusk|clear|calm|បបរមួយចាន|A Bowl of Porridge|h:-.3 f:.3|table:.4
f|បងដាំបបរចេះដែរឬ? ពីមុនបងដាំបាយខ្លោចរាល់ថ្ងៃ!|You can make porridge? You used to burn the rice every day!|f:laugh h:cook
h|នៅទីក្រុង គ្មានអ្នកណាដាំឱ្យបងញ៉ាំទេ បងត្រូវរៀនខ្លួនឯង។|In the city nobody cooks for you. I had to learn by myself.|h:cook
f|បងដឹងទេ ឪពុកលក់គោពីរក្បាល ដើម្បីបង់ថ្លៃសាលាឱ្យបង។|Did you know? Father sold two oxen to pay for your school.|f:talk!sad
h|អ្វីនឹង? គាត់ប្រាប់បងថា គោនោះរត់បាត់...|What? He told me those oxen ran away...|h:shock
f|គាត់មិនចង់ឱ្យបងបារម្ភ។ គាត់ថា ស្រឡាញ់មិនបាច់និយាយឱ្យខ្លាំងទេ។|He did not want you to worry. He says love does not need to be loud.|f:nod h:cry
# drum|festival|dusk|clear|calm|មេរៀនស្គរចុងក្រោយ|The Last Drum Lesson|h:-.2 e:.35|drum:.05
h|ឪពុក បង្រៀនកូនម្តងទៀតបានទេ? ចង្វាក់ដែលកូនមិនដែលធ្វើបាន។|Father, will you teach me once more? The rhythm I could never play.|h:sampeah e:sit
e|ស្គរមិនស្តាប់ដៃទេកូន វាស្តាប់បេះដូង។ បិទភ្នែក ហើយដកដង្ហើម។|A drum does not listen to hands, child. It listens to the heart. Close your eyes and breathe.|e:talk h:drum
-|3||h:drum e:clap
e|នោះហើយ! នោះហើយចង្វាក់របស់ជីតាកូន!|That is it! That is your grandfather's rhythm!|e:cheer
h|កូនឮវាហើយ ឪពុក! កូនឮវាហើយ!|I can hear it, Father! I can hear it!|h:drum!happy
# river|river|night|clear|calm|ក្រោមពន្លឺព្រះចន្ទ|Under the Moon|h:-.2 e:.25|
e|កាលកូននៅតូច យើងមកស្ទូចត្រីនៅទីនេះរាល់យប់។|When you were small we came here to fish every night.|e:fish h:fish
h|កូនចាំបាន។ កូនតែងតែដេកលក់មុនត្រីស៊ីនុយ។|I remember. I always fell asleep before a fish took the bait.|h:laugh
e|ហើយឪពុកស្ពាយកូនទៅផ្ទះ។ ឪពុកមិនដែលប្រាប់ថាធ្ងន់ទេ។|And I carried you home. I never told you that you were heavy.|e:laugh
h|ពេលនេះ ឱ្យកូនជាអ្នកស្ពាយឪពុកវិញម្តង។|Now let me be the one who carries you, Father.|h:nod!happy
# stage|festival|night|clear|epic|សម្លេងស្គររបស់ភូមិ|The Village Drum|h:0 f:-.5 e:.6|drum:.25
n|យប់បុណ្យភូមិ {h} ឡើងឆាក ដោយឪពុកអង្គុយមើលនៅជួរមុខគេ។|On festival night {h} stepped on stage while Father watched from the front row.|h:sampeah f:clap e:sit
h|បទនេះ ជូនចំពោះបុរសម្នាក់ ដែលលក់គោពីរក្បាលរបស់គាត់។|This piece is for a man who sold his two oxen.|h:talk e:shock
-|4||h:drum f:dance e:clap
f|ពីរោះណាស់បង! មើលឪពុក! គាត់កំពុងញញឹម!|Beautiful! Look at Father! He is smiling!|f:cheer h:drum
n|សម្លេងស្គរលាន់ឆ្ងាយ ដូចបេះដូងពីរ លោតក្នុងចង្វាក់តែមួយ។|The drum rang out far away, like two hearts beating in one rhythm.|h:drum e:cry!happy f:dance
# root|garden|dawn|clear|happy|ឫសគល់|Roots|h:-.35 e:.3 f:.75|ox:-.85|.5>.9
n|{h} មិនបានត្រឡប់ទៅទីក្រុងវិញភ្លាមទេ។ មានសាលាស្គរមួយបើកក្នុងភូមិ។|{h} did not rush back to the city. A drum school opened in the village.|h:water e:plant f:pick
f|បង! សិស្សថ្មីដប់នាក់មករៀនថ្ងៃនេះ!|Guess what! Ten new students are coming today!|f:cheer
h|ឪពុក កូនទិញអ្វីមួយមកជូន។ មើលទៅខាងឆ្វេង!|Father, I bought something for you. Look to your left!|h:point
e|គោ! គោដូចមុនបេះបិទ! កូននេះ...|An ox! Just like the old one! Oh, you...|e:shock!happy
n|ដើមឈើខ្ពស់ប៉ុនណា ក៏នៅតែស្រឡាញ់ឫសរបស់វា។|However tall a tree may grow, it never stops loving its roots.|h:laugh e:laugh f:dance`,
  },

  battle: {
    icon: '⚔️', km: 'ចម្បាំង', en: 'Battle', title: ['សមរភូមិដំរីសឹក និងសេះចម្បាំង', 'Battle of the War Elephants'],
    log: 'កងទ័ពដំរីសឹក និងសេះចម្បាំងការពារនគរអង្គរ ក្នុងសមរភូមិភ្លើងព្រួញ',
    cast: {
      h: ['មេទ័ពវីរៈ', 'Commander Vira', 'm', 'prince'],
      f: ['នាយទាហានស្រី', 'Captain Bopha', 'f', 'princess'],
      e: ['ព្រះរាជា', 'King Jayavarman', 'm', 'king'],
      x: ['មេទ័ពយក្ស', 'Yaksha General', 'm', 'yak'],
    },
    text: `
# call|palace|dawn|clear|epic|បញ្ជាកងទ័ព|Call to Arms|e:0 h:-.4 f:.4|flag:-.78 drum:.72
n|ពេលព្រលឹម ស្គរចម្បាំងលាន់កងរំពងពេញព្រះបរមរាជវាំងអង្គរ។|At dawn, war drums thundered across the royal palace of Angkor.|e:talk h:sampeah f:sampeah
e|សត្រូវយក្សកំពុងវាយលុកព្រំដែន! មេទ័ពវីរៈ នាំទ័ពសេះចម្បាំងចេញទៅមុន!|The Yaksha army marches on the border! Commander Vira, lead the cavalry first!|e:point h:nod
h|ទូលបង្គំទទួលរាជបញ្ជា! កងទ័ពយើងមិនរាថយទេ!|I obey your majesty! Our army will never retreat!|h:sword f:cheer
f|ទ័ពធ្នូខ្ញុំត្រៀមខ្លួនរួចជាស្រេច!|My archers are ready for battle!|f:bow e:nod
# march|road|day|wind|tense|ក្បួនទ័ពសេះ និងដំរីសឹក|March of Cavalry and Elephants|h:-.55 f:-.15 e:.35|flag:-.8
n|ធូលីក្រហមហុយពេញផ្លូវ ខណៈទ័ពសេះ និងដំរីសឹកធ្វើដំណើរទៅសមរភូមិ។|Red dust rose along the road as cavalry and war elephants marched to the field.|h:warhorse>-.1 f:ride e:warelephant>.1
h|មើលទង់ជ័យខាងមុខ! យើងជិតដល់ទីលានចម្បាំងហើយ!|Look at the banners ahead! We are nearing the battlefield!|h:warhorse f:point
e|រក្សាជួរឱ្យរឹងមាំ ដំរីសឹកនៅខាងក្រោយរៀបចំវាយបក!|Hold the line steady! The war elephants will break their front!|e:warelephant
# field|battlefield|dusk|wind|epic|ព្រួញភ្លើងពេញមេឃ|Fire Arrows Fill the Sky|e:-.44 h:-.02 x:.58|flag:-.85
n|សមរភូមិចម្បាំងឡើងក្រហមឆ្អៅ។ ព្រួញភ្លើងហោះកាត់មេឃល្ងាច!|The battlefield glowed crimson. Flaming arrows tore across the dusk sky!|h:warhorse e:warelephant x:angry
x|ហាហា! គ្មានអ្នកណាអាចទប់ស្កាត់កងទ័ពយក្សរបស់យើងបានទេ!|Ha ha! Nobody can stop our Yaksha legion!|x:angry!angry h:shield
e|កងទ័ពអង្គរ ដើម្បីទឹកដី និងប្រជារាស្ត្រ! វាយសម្រុក!|Soldiers of Angkor, for our land and people! Charge!|e:warelephant h:warhorse
-|2.4||h:warhorse e:warelephant x:shock
# clash|battlefield|dusk|storm|tense|ការប្រយុទ្ធដាច់ខាត|The Final Clash|h:-.25 f:-.65 x:.38|
n|ដាវ លំពែង និងព្រួញប៉ះទង្គិចគ្នាកណ្តាលផ្សែង និងភ្លើងសមរភូមិ!|Swords, spears, and arrows clashed amid the smoke and fire of battle!|h:sword f:bow x:angry
f|ព្រួញមួយនេះសម្រាប់សេរីភាព!|This arrow is for freedom!|f:bow x:shock
h|ទទួលផ្លែដាវរបស់ទ័ពអង្គរទៅ!|Face the blade of Angkor!|h:sword x:scared
-|2.2||h:shield f:spear x:angry
x|អូយ! ទ័ពដំរីសឹក និងទ័ពសេះអ្នកពិតជាខ្លាំងពេកហើយ! ដកថយ!|No! Your elephants and cavalry are too strong! Retreat!|x:kneel!sad h:cheer f:cheer
# dawnwin|battlefield|dawn|clear|happy|ជ័យជម្នះពេលព្រលឹម|Victory at Dawn|h:-.2 f:-.55 e:.28 x:.78|flag:.05
n|ព្រឹកឡើង ពន្លឺព្រះអាទិត្យរះលើសមរភូមិដែលស្ងប់ស្ងាត់ឡើងវិញ។|At dawn, sunlight broke across the quiet battlefield.|h:cheer f:clap e:wave x:kneel!sad
e|សូមអរគុណកងទ័ពក្លាហានទាំងអស់ ដែលការពារមាតុភូមិ!|Thank you to every brave soldier who protected our homeland!|e:wave h:sampeah f:sampeah
h|ជ័យជម្នះនេះជារបស់ប្រជារាស្ត្រខ្មែរទាំងអស់គ្នា!|This victory belongs to all the Khmer people!|h:cheer f:laugh
# feast|palace_hall|day|clear|happy|ពិធីអបអរជ័យជម្នះ|Royal Victory Feast|e:0 h:-.42 f:.42|throne:0 drum:.68 flowers:-.68
n|ស្គរជ័យលាន់លឺឡើងវិញ ជាសញ្ញានៃសន្តិភាពសម្រាប់នគរ។|Victory drums rang out once more, heralding peace for the kingdom.|h:dance f:dance e:clap
f|សន្តិភាពបានត្រឡប់មកវិញហើយ តែយើងមិនភ្លេចសេចក្តីក្លាហានទេ។|Peace has returned, and we will never forget our courage.|f:talk!happy h:nod!happy
e|ចូលរួមអបអរទាំងអស់គ្នា! ជយោ!|Let us celebrate together! Victory!|e:cheer h:cheer f:cheer`,
  },

  ap_horror: {
    icon: '🩸', km: 'រន្ធត់ខ្មែរ', en: 'Khmer Horror', title: ['យប់អាបនៅចម្ការចេក', 'Night of the Ap'],
    log: 'ក្មេងៗចេញក្រៅយប់ជ្រៅ ហើយជួបវិញ្ញាណអាបកណ្តាលចម្ការចេក និងដើមជ្រៃ',
    cast: {
      h: ['វិចិត្រ', 'Vichet', 'm', 'boy'],
      f: ['ស្រីល័ក្ខ', 'Sreyleak', 'f', 'girl'],
      e: ['តាព្រហ្ម', 'Ta Prom', 'm', 'grandpa'],
      x: ['អាបយប់', 'Ap Spirit', 'f', 'ap'],
    },
    text: `
# dusk|village|dusk|fog|calm|អ័ព្ទធ្លាក់លើភូមិ|Fog Falls on the Village|h:-.35 f:.25 e:.68|lamp:.8
n|ល្ងាចនោះ អ័ព្ទត្រជាក់គ្របដណ្តប់ពេញភូមិស្ងាត់ជ្រងំ។|That evening, a cold fog draped over the silent village.|h:walk>-.2 f:talk e:idle
e|យប់នេះចៅទាំងពីរកុំដើរកាត់ចម្ការចេក និងដើមជ្រៃឱ្យសោះណា!|Tonight, children, never walk past the banana grove or the banyan tree!|e:point!sad h:think
h|អត់អីទេលោកតា ពួកយើងគ្រាន់តែទៅយកកន្សែងមកវិញទេ។|Do not worry, Grandfather. We are only going to fetch the scarf.|h:nod f:scared
# warn|home|night|clear|tense|ចង្កៀងប្រេងកាត|The Oil Lamp|e:.35 h:-.25 f:-.6|lamp:.05 krama:-.3
n|តាព្រហ្មហុចចង្កៀងប្រេងកាត និងក្រមាឱ្យចៅៗការពារខ្លួន។|Ta Prom handed them an oil lamp and a krama for protection.|e:give h:lantern f:sampeah
f|បងវិចិត្រ ខ្ញុំឮសម្លេងចម្លែកនៅខាងក្រៅផ្ទះ...|Vichet, I hear a strange sound outside the house...|f:scared!scared
h|យកចង្កៀងនេះទៅ! ដើរជិតគ្នាណា!|Take this lamp! Stay close together!|h:lantern f:nod
# grove|bananatree|night|fog|tense|អាបកណ្តាលចម្ការចេក|The Ap in the Banana Grove|h:-.5 f:-.2 x:.55|
n|កណ្តាលចម្ការចេកស្ងាត់ជ្រងំ ពន្លឺពណ៌ក្រហមភ្លឹបភ្លែតអណ្តែតចុះឡើង!|Deep in the silent banana grove, a pulsing red glow floated through the dark!|x:float h:lantern f:scared
x|ហ៊ីសស៍... អ្នកណាដើរចូលចម្ការចេករបស់ខ្ញុំយប់នេះ?|Hisss... who walks into my banana grove tonight?|x:float!angry h:shock
f|អាប! បងវិចិត្រ មើលលើអាកាស! ក្បាលគ្មានខ្លួន!|An Ap! Vichet, look up in the air! A floating head!|f:scared!scared h:scared
-|2.2||x:float h:run>-.8 f:run>-.55
# banyan|banyan|night|wind|tense|រត់ក្រោមដើមជ្រៃ|Running Under the Banyan|h:-.65 f:-.35 x:.42|
n|ខ្យល់បក់គគ្រឹគ។ ពួកគេរត់ដល់ក្រោមដើមជ្រៃចាស់ មានផ្ទះអ្នកតា!|Wind howled fiercely. They ran beneath the ancient banyan tree and its shrine!|h:run>-.2 f:run>.1 x:float
h|ស្រីល័ក្ខ សំពះអ្នកតាសុំជួយទៅ! ខ្ញុំនឹងកាន់ចង្កៀងទប់!|Sreyleak, pray to the guardian spirit! I will hold the lamp steady!|h:lantern f:sampeah
x|ពន្លឺចង្កៀងនោះក្តៅណាស់! ឈប់បំភ្លឺមកលើខ្ញុំ!|That lamplight burns! Stop shining it on me!|x:float!scared
# grave|cemetery|night|fog|epic|តតាំងនៅវាលផ្នូរ|Face-Off at the Cemetery|h:-.35 f:.02 e:.45 x:.72|
n|សំឡេងតាព្រហ្មលាន់ពីចម្ងាយ ខណៈអ័ព្ទនៅវាលផ្នូររសាត់បាត់។|Ta Prom's voice echoed across the foggy cemetery.|e:point h:lantern f:sampeah x:scared
e|ត្រឡប់ទៅវិញទៅវិញ្ញាណអើយ! កុំមកបៀតបៀនក្មេងៗស្លូតត្រង់!|Return to the shadows, spirit! Leave these innocent children be!|e:point!angry x:scared
h|ព្រឹកជិតដល់ហើយ! រត់ទៅ!|Dawn is coming! Flee!|h:lantern x:float!scared
-|1.8||x:run>1.2 h:cheer f:laugh
# safe|village|dawn|clear|happy|មេរៀនពេលព្រលឹម|Lesson at Dawn|h:-.25 f:.15 e:.6|flowers:.8
n|ព្រះអាទិត្យរះឡើង ពន្លឺកក់ក្តៅបណ្តេញភាពភ័យខ្លាចចេញអស់។|The sun rose, warming away every trace of fear.|h:sampeah f:sampeah e:nod!happy
h|លើកក្រោយ ចៅស្តាប់ដំបូន្មានលោកតាជានិច្ចហើយ!|Next time, we will always listen to your advice, Grandfather!|h:nod!happy f:laugh e:laugh`,
  },

  egypt_horror: {
    icon: '🏺', km: 'រន្ធត់អេហ្ស៊ីប', en: 'Mummy Horror', title: ['បណ្តាសាម៉ាំមីក្នុងផ្នូរ', 'Curse of the Mummy'],
    log: 'អ្នកស្រាវជ្រាវបើកផ្នូរបុរាណអេហ្ស៊ីប ហើយដាស់ស្តេចម៉ាំមីដែលត្រូវបណ្តាសា',
    cast: {
      h: ['ដារ៉ា', 'Dara', 'm', 'boy'],
      f: ['បុប្ផា', 'Bopha', 'f', 'girl'],
      e: ['លោកគ្រូ', 'Professor', 'm', 'father'],
      x: ['ស្តេចម៉ាំមី', 'Mummy King', 'm', 'mummy'],
    },
    text: `
# door|ruins|dusk|wind|tense|មាត់ទ្វារផ្នូរបុរាណ|The Ancient Tomb Gate|h:-.45 f:-.1 e:.38|lamp:.78
n|ពេលថ្ងៃលិច ក្រុមស្រាវជ្រាវឈរនៅមុខប្រាសាទបុរាណដ៏អាថ៌កំបាំង។|At dusk, the explorers stood before the mysterious ancient ruins.|e:point h:lantern f:think
e|ប្រយ័ត្នណា! គេតំណាលថា ផ្នូរនេះមានបណ្តាសារបស់ស្តេចម៉ាំមី!|Be careful! Legend says this tomb holds the curse of the Mummy King!|e:talk h:nod f:scared
h|ចុះមើលតែមួយភ្លែតទេលោកគ្រូ យើងមិនប៉ះអ្វីផ្តេសផ្តាសទេ!|Just a quick look, Professor. We will not disturb a single relic!|h:walk>.1 f:walk>.25
# tomb|crypt|night|clear|calm|បន្ទប់សាកសពម៉ាំមី|The Sarcophagus Chamber|h:-.5 f:-.18 e:.18|chest:.55 crown:.45 gem:.32 candle:-.65
n|ខាងក្នុងផ្នូរងងឹត មានភ្លើងទៀនព្រិចៗ និងប្រអប់មាសដ៏ចំណាស់។|Inside the dark crypt, candles flickered beside a gilded royal sarcophagus.|h:lantern f:shock e:read
f|ដារ៉ា មើលមកុដមាស និងត្បូងនោះស្អាតណាស់!|Dara, look how bright that golden crown and gem are!|f:point!happy h:think
e|កុំប៉ះមកុដនោះ! វាជារបស់ស្តេចដែលកំពុងផ្ទំ!|Do not touch the crown! It belongs to the sleeping king!|e:point!angry
# wake|crypt|night|fog|tense|ស្តេចម៉ាំមីភ្ញាក់ឡើង|The Mummy King Awakens|h:-.55 f:-.28 e:.02 x:.6|chest:.55 crown:.45
n|ស្រាប់តែដីញ័ររញ្ជួយ! គម្របផ្នូរបើកឡើង ហើយស្តេចម៉ាំមីក្រោកឈរ!|Suddenly the ground shook! The sarcophagus opened and the Mummy King rose!|x:float h:shock f:scared e:scared
x|អ្នកណាហ៊ានចូលមករំខានដំណេករាប់ពាន់ឆ្នាំរបស់យើង?|Who dares disturb my sleep of a thousand years?|x:angry!angry h:scared
f|រត់ទៅ! គាត់ភ្ញាក់ហើយ!|Run! He is awake!|f:scared!scared e:scared
# chase|crypt|night|wind|tense|ការរត់គេចក្នុងផ្នូរ|Chase Through the Crypt|h:-.68 f:-.42 e:-.15 x:.42|candle:-.75
n|ស្តេចម៉ាំមីដើរដេញតាមក្រោមពន្លឺភ្លើងទៀនញ័រទទ្រើត!|The Mummy King stalked forward beneath flickering tomb flames!|h:run>-.45 f:run>-.2 e:run>.05 x:walk>.28
e|ដារ៉ា! ដាក់មកុដមាស និងត្បូងត្រឡប់ទៅកន្លែងដើមវិញ ទើបបណ្តាសារលាយ!|Dara! Return the golden crown and gem to break the curse!|e:point!scared h:nod
# seal|crypt|night|clear|epic|បំបែកបណ្តាសា|Breaking the Curse|h:.12 f:-.32 e:-.62 x:.55|chest:.55 crown:.48
n|ដារ៉ាប្រមូលសេចក្តីក្លាហាន ហុចមកុដមាសត្រឡប់ទៅកន្លែងគោរពវិញ។|Gathering his courage, Dara respectfully returned the golden crown.|h:give f:sampeah e:nod x:idle
h|សូមអភ័យទោសស្តេចអើយ! ពួកយើងសូមគោរព និងប្រគល់ជូនវិញ!|Forgive us, Your Majesty! We return your crown with respect!|h:sampeah f:sampeah
x|...អ្នកចេះគោរពបុព្វបុរស។ បណ្តាសាត្រូវបានលើកលែង!|...You respect the ancestors. The curse is lifted!|x:kneel!sad e:nod!happy
# out|ruins|dawn|clear|happy|រួចផុតពីផ្នូរ|Escape to Sunrise|h:-.25 f:.12 e:.52|flowers:.78
n|ពួកគេចេញមកដល់ខាងក្រៅ ចំពេលព្រះអាទិត្យរះចាំងភ្លឺ។|They stepped outside just as sunrise spilled across the ruins.|h:cheer f:laugh e:clap
f|អស្ចារ្យណាស់! លើកក្រោយយើងមើលតែដោយភ្នែក កុំប៉ះវត្ថុបុរាណ!|Amazing! Next time we look with our eyes and never disturb ancient relics!|f:laugh h:nod!happy e:laugh`,
  },

  dragon_legend: {
    icon: '🐉', km: 'នាគទេវកថា', en: 'Dragon Legend', title: ['សង្គ្រាមនាគភ្លើង និងនាគទឹកកក', 'War of Fire and Frost Dragons'],
    log: 'នាគភ្លើង នាគទឹកកក និងព្រះនាគរាជខ្មែរ ប្រយុទ្ធគ្នានៅភ្នំភ្លើងនាគ និងជ្រោះប៊ូស្រា',
    cast: {
      h: ['មេទ័ពដារ៉ា', 'Prince Dara', 'm', 'prince'],
      f: ['នាគទឹកកក', 'Frost Dragon', 'f', 'ice_dragon'],
      e: ['ព្រះនាគរាជ', 'Khmer Naga', 'm', 'khmer_naga'],
      x: ['នាគភ្លើង', 'Fire Dragon', 'm', 'euro_dragon'],
    },
    text: `
# falls|bousra|day|clear|epic|ទឹកដីជ្រោះប៊ូស្រា|Realm of Bousra Falls|h:-.35 f:.25 e:.68|gem:.05
n|នៅជ្រោះប៊ូស្រាដ៏ត្រជាក់ នាគទឹកកក និងព្រះនាគរាជថែរក្សាគុជទិព្វ។|At cool Bousra Falls, the Frost Dragon and Khmer Naga guarded the sacred pearl.|h:sampeah f:idle e:idle
h|ភ្នំភ្លើងនាគកំពុងផ្ទុះ! សូមមេត្តាជួយសង្គ្រោះនគរផង!|Dragon Volcano is erupting! Please help save our kingdom!|h:point!scared
e|ដល់ពេលហើយ! ហោះទៅបញ្ឈប់នាគភ្លើងទាំងអស់គ្នា!|The hour has come! Let us stop the Fire Dragon together!|e:angry f:angry
# peak|volcano|dusk|wind|epic|នាគភ្លើងព្រួសអគ្គិសនី|Fire Dragon Unleashed|h:-.58 f:-.12 x:.54|
n|កម្អែលភ្លើងហូរក្រហម! នាគភ្លើងព្រួសភ្លើងក្តៅគគ្រឹគកាត់មេឃ!|Lava poured down as the Fire Dragon unleashed blazing flames!|x:angry f:angry h:shield
x|គ្មានអ្នកណាអាចទប់ស្កាត់កម្លាំងភ្លើងរបស់យើងបានទេ!|Nobody can resist my volcanic fire!|x:angry!angry
f|ទទួលរលកទឹកកកត្រជាក់នេះទៅ!|Face this storm of frost!|f:angry x:shock
# truce|volcano|dawn|clear|happy|សន្តិភាពលើកំពូលភ្នំ|Peace Above the Peak|h:-.32 f:.05 e:.42 x:.75|gem:.05
n|ព្រឹកឡើង ព្រះនាគរាជនាំពន្លឺសន្តិភាពមកគ្របដណ្តប់។|At dawn, the Khmer Naga brought golden harmony across the peak.|h:cheer f:idle e:idle x:kneel!sad
h|ទឹក និងភ្លើងរួមគ្នា ទើបនគរមានតុល្យភាព!|Fire and frost united keep the kingdom in balance!|h:cheer f:cheer`,
  },

  kaiju_city: {
    icon: '🦖', km: 'Kaiju យក្ស', en: 'Kaiju Titans', title: ['ហ្កតស៊ីឡា និងគីងកុងនៅកោះពេជ្រ', 'Godzilla vs King Kong'],
    log: 'ហ្កតស៊ីឡាបាញ់ Atomic Breath ប្រយុទ្ធជាមួយគីងកុងកណ្តាលកោះពេជ្រ និងទីក្រុងបាក់បែក',
    cast: {
      h: ['សុខា', 'Sokha', 'm', 'boy'],
      f: ['គីងកុង', 'King Kong', 'm', 'kingkong'],
      e: ['បុប្ផា', 'Bopha', 'f', 'girl'],
      x: ['ហ្កតស៊ីឡា', 'Godzilla', 'm', 'godzilla'],
    },
    text: `
# harbor|koh_pich|night|clear|tense|រលកយក្សនៅកោះពេជ្រ|Waves at Koh Pich|h:-.62 e:-.38 x:.52|
n|យប់ស្ងាត់នៅកោះពេជ្រ កង់វិលភ្លឺចិញ្ចាច ស្រាប់តែទឹកទន្លេរញ្ជួយ!|Koh Pich sparkled under night lights, then the river surged!|x:angry h:shock e:scared
h|បុប្ផា! មើលទៅទន្លេ! ហ្កតស៊ីឡាចេញមកហើយ!|Bopha! Look at the river! Godzilla has risen!|h:point!scared
# ruined|kaiju_city|night|wind|epic|Atomic Breath ទល់គីងកុង|Atomic Breath vs Kong|f:-.42 x:.42 h:-.78|
n|កណ្តាលទីក្រុងបាក់បែក ហ្កតស៊ីឡាបាញ់ Atomic Breath ពណ៌ខៀវភ្លឺចិញ្ចាច!|Amid the ruined city, Godzilla blasted a roaring cyan Atomic Breath!|x:angry f:angry h:scared
f|អូរ៉ា! ការពារទីក្រុង!|ROAR! Protect the city!|f:cheer x:angry
-|2.0||f:push x:angry h:cheer
# dawn|koh_pich|dawn|clear|happy|ព្រឹកសុវត្ថិភាព|Calm at Dawn|h:-.35 e:-.05 f:.42|flowers:.65
n|សន្តិភាពត្រឡប់មកភ្នំពេញវិញ ក្រោមពន្លឺព្រះអាទិត្យរះ។|Calm returned to Phnom Penh beneath the golden sunrise.|h:cheer e:clap f:idle`,
  },

  hero_team: {
    icon: '🦸', km: 'វីរបុរស', en: 'Hero Team', title: ['ក្រុមវីរបុរសសង្គ្រោះទីក្រុង', 'Heroes Save the City'],
    log: 'ក្រុមវីរបុរសបាញ់ Repulsor Beam, រន្ទះ, វិមាត្រវេទមន្ត និង Ki Aura ការពារកោះពេជ្រ',
    cast: {
      h: ['Iron Tech', 'Iron Tech', 'm', 'hero_iron'],
      f: ['Thor', 'Thunder God', 'm', 'hero_thor'],
      e: ['Strange', 'Mystic Mage', 'm', 'hero_strange'],
      x: ['Saiyan', 'Ki Fighter', 'm', 'hero_saiyan'],
    },
    text: `
# gather|koh_pich|night|clear|epic|ប្រមូលផ្តុំវីរបុរស|Heroes Assemble|h:-.52 f:-.12 e:.26 x:.62|
n|មេឃយប់នៅកោះពេជ្រប្រែជាភ្លឺចិញ្ចាច ពេលក្រុមវីរបុរសជួបជុំគ្នា!|The night sky over Koh Pich blazed as the hero team assembled!|h:point f:cheer e:idle x:cheer
h|ក្រុមយើង! ត្រៀមបើកវិមាត្រ និងទប់ស្កាត់ព្យុះថាមពលនៅទីក្រុង!|Team! Open the portal and protect the city skyline!|h:point
e|វិមាត្រវេទមន្តបើករួចហើយ! ទៅទាំងអស់គ្នា!|The mystic portal is open! Move out!|e:point f:nod
# blast|kaiju_city|night|storm|epic|ការវាយបកកម្រិតកំពូល|Ultimate Team Blast|h:-.54 f:-.12 e:.22 x:.58|
n|Repulsor Beam រន្ទះមេឃ និង Ki Aura ពណ៌មាសផ្ទុះឡើងព្រមគ្នា!|Repulsor beams, sky lightning, and golden Ki erupted together!|h:point f:angry e:point x:angry
f|រន្ទះអាកាស! ចុះមក!|Sky lightning! Strike!|f:angry
x|ថាមពល Ki កម្រិតកំពូល! ហា៎!|Ultimate Ki energy! HAAA!|x:cheer!happy
# win|koh_pich|dawn|clear|happy|ជ័យជម្នះទីក្រុង|Victory at Sunrise|h:-.45 f:-.15 e:.18 x:.52|trophy:.0
n|ព្រឹកឡើង ទីក្រុងភ្នំពេញភ្លឺស្រស់បំព្រង។ វីរបុរសទាំងអស់អបអរជ័យជម្នះ!|At sunrise the city shone bright as the heroes celebrated victory!|h:cheer f:clap e:nod x:cheer`,
  },
};

// Continuation chapters: usable after any story above, with the same three leads.
export const ARCS = {
  bridge: { title: ['ស្ពានដែលបាក់', 'The Broken Bridge'], text: `
# bridge1|road|day|clear|tense|ស្ពានដាច់|The Bridge Is Down|h:-1.3 f:-1.6|brokenbridge:.62
n|ប៉ុន្មានថ្ងៃក្រោយមក មានដំណឹងថា ស្ពានតែមួយរបស់ភូមិបានបាក់។|A few days later, news came that the village's only bridge had collapsed.|h:run>-.1 f:run>-.5
f|{h} ក្មេងៗមិនអាចទៅសាលាបានទេ!|{h}, the children cannot get to school!|f:shock
h|យើងត្រូវជួសជុលវា មុនទឹកឡើង។ ទៅប្រមូលឈើ!|We have to fix it before the water rises. Let us gather wood!|h:point
-|2||h:run>1.3 f:run>1.3
# bridge2|river|day|wind|epic|ដៃច្រើន ការងារស្រាល|Many Hands, Light Work|h:-.45 f:.05 e:.5|bridge:.1
e|ដាក់បង្គោលឱ្យជ្រៅ ទើបស្ពានធន់នឹងខ្សែទឹក។|Set the posts deep, and the bridge will stand against the current.|e:point h:hammer f:hammer
h|មួយ ពីរ បី! វាយជាមួយគ្នា!|One, two, three! Hammer together!|h:hammer
f|ដៃខ្ញុំពងអស់ហើយ តែបេះដូងខ្ញុំសប្បាយ!|My hands are all blisters, but my heart is happy!|f:hammer!happy
n|ពួកគេធ្វើការពេញមួយថ្ងៃ ដោយមិនមានអ្នកណារអ៊ូរទាំ។|They worked the whole day long, and nobody complained.|h:hammer f:carry e:hammer
# bridge3|school|dawn|clear|happy|សាលាបើកវិញ|School Opens Again|h:-.4 f:.1 e:.6|flowers:-.8
n|ព្រឹកបន្ទាប់ ក្មេងៗរត់ឆ្លងស្ពានថ្មី ទៅសាលាដោយសំណើច។|Next morning the children ran laughing across the new bridge to school.|h:wave f:wave e:clap
f|មើលទៅ ពួកគេឱ្យឈ្មោះវាថា ស្ពានមិត្តភាព!|Look, they named it the Friendship Bridge!|f:point!happy
h|ឈ្មោះល្អបំផុត។ ព្រោះវាសង់ឡើងដោយមិត្តភាពមែន។|The best name there is. Friendship is what built it.|h:nod!happy` },
  dog: { title: ['ឆ្កែវង្វេង', 'The Lost Dog'], text: `
# dog1|market|day|clear|calm|ភ្នែកពីរក្រោមតុ|Two Eyes Under a Table|h:-.4 f:.1|dog:.55
n|ថ្ងៃមួយនៅផ្សារ ពួកគេឃើញឆ្កែតូចមួយ លាក់ខ្លួនក្រោមតុលក់បន្លែ។|One day at the market they found a little dog hiding under a vegetable stall.|h:walk>-.2 f:shock
f|វាញ័រខ្លាំងណាស់... វាឃ្លានហើយ!|It is shaking so hard... it must be hungry!|f:kneel!sad
h|មកនេះតូច។ កុំខ្លាច។ ញ៉ាំនំនេះទៅ។|Come here, little one. Do not be afraid. Have this cake.|h:feed
f|ខ្សែកវាមានសរសេរឈ្មោះ៖ អាខ្មៅ។ ម្ចាស់វាច្បាស់ជាកំពុងរក!|There is a name on its collar: Khmao. Its owner must be searching!|f:read
# dog2|park|dusk|clear|tense|តាមរកម្ចាស់|Searching for the Owner|h:-1.3 f:-1.7|dog:.1
n|ពួកគេដើរសួរពីផ្ទះមួយទៅផ្ទះមួយ រហូតដល់ថ្ងៃលិច។|They asked from house to house until the sun went down.|h:walk>-.2 f:walk>-.55
f|បើរកមិនឃើញ យើងចិញ្ចឹមវាបានទេ?|If we cannot find anyone, may we keep it?|f:think
h|ចាំ! អាខ្មៅកំពុងហិតក្លិន! វាស្គាល់ផ្លូវ!|Wait! Khmao is sniffing the ground! It knows the way!|h:point
-|2||h:run>1.3 f:run>1.3
# dog3|home|night|clear|happy|ត្រឡប់ដល់ផ្ទះ|Home at Last|e:.4 h:-1.3 f:-1.6|dog:.1 lamp:.8
e|អាខ្មៅ! ឯងទៅណាមក! ខ្ញុំរកឯងពេញមួយសប្តាហ៍!|Khmao! Where have you been? I searched for you all week!|e:kneel!happy h:walk>-.3 f:walk>-.65
h|អ្នកចិញ្ចឹមថ្មីរបស់អាខ្មៅ គឺ {e} ទេតើ!|So Khmao's new owner was {e} all along!|h:laugh
e|អរគុណណា! មកលេងជាមួយវារាល់ថ្ងៃទៅ!|Thank you! Come and play with it every day!|e:laugh f:cheer` },
  song: { title: ['បទចម្រៀងថ្មី', 'A New Song'], text: `
# song1|park|day|clear|calm|ទំនុកដែលបាត់|The Missing Tune|h:-.3 f:.35|
n|រដូវបុណ្យជិតមកដល់ ហើយភូមិត្រូវការបទចម្រៀងថ្មីមួយ។|Festival season was near, and the village needed a new song.|h:flute f:sit
f|បទនេះពីរោះ តែវាសោកពេក។ យើងចង់ឱ្យគេរាំ!|That is lovely, but too sad. We want people to dance!|f:think
h|ខ្ញុំគិតមិនចេញសោះ។ សម្លេងអ្វីដែលធ្វើឱ្យមនុស្សសប្បាយ?|I cannot think of anything. What sound makes people happy?|h:think
# song2|field|dusk|wind|happy|សម្លេងពីវាលស្រែ|Sounds of the Field|h:-.3 f:.2 e:.65|ox:-.8|.7>.7
n|ល្ងាចនោះ {h} ស្តាប់ឮសម្លេងកណ្តៀវ ខ្យល់ និងជំហានគោ ចូលចង្វាក់គ្នា។|That evening {h} heard the sickles, the wind and the ox's steps fall into one rhythm.|h:think e:pick f:pick
h|នេះហើយ! ចម្រៀងនៅទីនេះតាំងពីដើម!|This is it! The song was here all along!|h:jump!happy
e|ជីដូនជីតាយើងច្រៀងតាមចង្វាក់ច្រូតស្រូវ អស់ជាច្រើនជំនាន់។|Our ancestors sang to the rhythm of the harvest for generations.|e:talk
f|តោះ! ខ្ញុំវាយស្គរ ឯងផ្លុំខ្លុយ!|Come on! I will drum, and you play the flute!|f:cheer
# song3|festival|night|clear|happy|រាត្រីនៃចម្រៀង|The Night of Songs|h:-.3 f:.3 e:.75|drum:.05
n|យប់បុណ្យ មនុស្សទាំងអស់រាំជុំគ្នា តាមបទចម្រៀងពីវាលស្រែ។|On festival night everyone danced together to the song of the fields.|h:flute f:drum e:dance
-|3.5||h:flute f:drum e:dance
f|គេសុំឱ្យលេងម្តងទៀត! លើកទីប្រាំហើយ!|They want it again! That makes five times!|f:laugh h:laugh` },
  market: { title: ['តូបតូចធំក្តីស្រមៃ', 'A Small Stall, a Big Dream'], text: `
# shop1|home|dawn|clear|calm|គំនិតជំនួញ|A Business Idea|h:-.25 f:.35|table:.05
h|{f} ខ្ញុំមានគំនិតមួយ! យើងបើកតូបលក់ទឹកផ្លែឈើ!|{f}, I have an idea! Let us open a fruit juice stall!|h:cheer
f|យើងមានប្រាក់តែបន្តិចទេ។ ត្រូវគិតគូរឱ្យច្បាស់។|We only have a little money. We must plan carefully.|f:write
h|ចាប់ផ្តើមពីតូច។ ស្មោះត្រង់ និងស្អាត។|We start small. Honest and clean.|h:nod f:write
# shop2|market|day|clear|funny|ថ្ងៃលក់ដំបូង|The First Day|h:-.15 f:.3 e:1.4|cart:0
n|ម៉ោងដំបូង គ្មានអតិថិជនសោះ មានតែរុយមួយក្បាល។|In the first hour not a single customer came, only one fly.|h:idle!sad f:sleep
h|ទឹកស្វាយត្រជាក់ៗ! ផឹកមួយកែវ ញញឹមមួយថ្ងៃ!|Ice-cold mango juice! One glass, one whole day of smiles!|h:wave f:jump
e|ឱ្យមួយកែវចៅ។ អឺ... ឆ្ងាញ់! អ្នកទាំងអស់គ្នា មកសាក!|One glass, please. Mmm... delicious! Everyone, come and try!|e:walk>.65>drink
-|2.4||h:give f:give e:cheer
# shop3|village|dusk|clear|happy|ប្រាក់ចំណេញដំបូង|The First Profit|h:-.3 f:.2 e:.65|basket:-.75
f|យើងលក់អស់ហើយ! ចំណេញគ្រប់ទិញម៉ាស៊ីនថ្មីមួយ!|We sold out! We earned enough to buy a new blender!|f:jump!happy
h|ផ្នែកមួយ យើងទិញសៀវភៅជូនសាលារៀន។|With one part, let us buy books for the school.|h:give
e|ជំនួញដែលល្អ គឺអ្នកលក់សប្បាយ អ្នកទិញក៏សប្បាយ។|Good business makes the seller happy, and the buyer too.|e:nod!happy h:sampeah` },
  kite: { title: ['ខ្លែងឯកលើមេឃ', 'The Singing Kite'], text: `
# kite1|village|day|wind|happy|ធ្វើខ្លែងឯក|Making the Kite|h:-.25 f:.2 e:.7|
e|ខ្លែងឯកជាមោទកភាពខ្មែរ។ ពេលហោះ វាច្រៀងបាន។|The Khleng Ek is a Khmer pride. When it flies, it sings.|e:talk h:paint f:paint
h|ខ្ញុំចងឫស្សី ឯងបិទក្រដាស!|I will tie the bamboo, you glue the paper!|h:hammer
f|អូយ! ខ្ញុំបិទដៃខ្លួនឯងជាប់នឹងខ្លែងហើយ!|Oh no! I glued my own hand to the kite!|f:shock h:laugh
# kite2|field|day|wind|epic|ហោះឱ្យខ្ពស់|Fly High|h:-.2 f:.4||.6>.6
n|នៅវាលស្រែធំទូលាយ ខ្យល់រដូវប្រាំងបក់មកល្មម។|In the wide open field the dry season wind blew just right.|h:kite f:run>.6>cheer
h|វាឡើងហើយ! ស្តាប់! ខ្លែងកំពុងច្រៀង!|It is rising! Listen! The kite is singing!|h:kite!happy
f|ឱ្យខ្ញុំកាន់ម្តង! ខ្ញុំចង់ដឹងថាខ្យល់ខ្លាំងប៉ុណ្ណា!|Let me hold it! I want to feel how strong the wind is!|f:kite h:point
-|2.6||f:kite h:cheer
# kite3|mountain|dusk|clear|calm|ខ្លែងបាត់ខ្សែ|The Kite Lets Go|h:-.25 f:.2|
n|ខ្សែដាច់ ហើយខ្លែងហោះឆ្លងភ្នំទៅបាត់។|The string snapped, and the kite sailed away over the mountain.|h:shock f:cry
h|កុំយំអី។ ប្រហែលជាវាទៅច្រៀងឱ្យក្មេងនៅភូមិផ្សេងស្តាប់។|Do not cry. Perhaps it has gone to sing for children in another village.|h:talk!happy
f|ដូច្នេះ យើងធ្វើមួយទៀត ហើយឱ្យវាធំជាងមុន!|Then let us build another one, even bigger!|f:cheer h:laugh` },
  clinic: { title: ['លាងដៃសង្គ្រោះជីវិត', 'Clean Hands'], text: `
# clean1|home|night|rain|tense|ឈឺពោះពាក់កណ្តាលយប់|A Midnight Stomach Ache|f:-.1 h:1.3|lamp:.7
f|អូយ... ពោះខ្ញុំឈឺណាស់...|Ohh... my stomach hurts so much...|f:kneel!sad
h|{f}! ឯងញ៉ាំអ្វី? ឯងលាងដៃមុនញ៉ាំទេ?|{f}! What did you eat? Did you wash your hands first?|h:run>.35>shock
f|ខ្ញុំ... ភ្លេចលាងដៃ ក្រោយពេលជីកដី។|I... forgot to wash my hands after digging.|f:sit!sad
h|ផឹកទឹកស្អាតសិន។ ព្រឹកឡើង យើងទៅជួបគ្រូពេទ្យ។|Drink some clean water. In the morning we will see a doctor.|h:give f:drink
# clean2|school|day|clear|happy|មេរៀនលាងដៃ|The Handwashing Lesson|h:-.35 f:.1 e:.6|well:.85
n|ពេល {f} ជាឡើងវិញ ពួកគេសម្រេចចិត្តបង្រៀនក្មេងៗនៅសាលា។|Once {f} was well again, they decided to teach the children at school.|h:wave f:wave e:idle
f|លាងដៃជាមួយសាប៊ូ ម្ភៃវិនាទី មុនញ៉ាំ និងក្រោយបង្គន់!|Wash with soap for twenty seconds, before eating and after the toilet!|f:wash
h|ច្រៀងចម្រៀងខ្លីមួយ ពេលលាង នោះគ្រប់ពេលល្មម!|Sing a short song while you wash, and the time is just right!|h:wash
e|{ep}ចាស់ហើយ ក៏រៀនថ្មីដែរ!|I am old, and I am learning something new too!|e:wash
# clean3|park|dawn|clear|happy|ភូមិស្អាត|A Clean Village|h:-.45 f:.0 e:.5|basket:.8
n|បន្ទាប់មក ភូមិទាំងមូលរួមគ្នាសម្អាតសួន រាល់ព្រឹកថ្ងៃអាទិត្យ។|After that the whole village cleaned the park together every Sunday morning.|h:sweep f:pick e:sweep
h|ទីកន្លែងស្អាត ដង្ហើមក៏ស្រស់!|A clean place makes even the air feel fresh!|h:stretch
f|ហើយពោះខ្ញុំ ក៏លែងត្អូញត្អែរទៀត!|And my stomach has stopped complaining too!|f:laugh e:laugh` },
  tree: { title: ['ព្រៃមួយពាន់ដើម', 'A Thousand Trees'], text: `
# tree1|mountain|day|clear|sad|ភ្នំត្រងោល|The Bare Hill|h:-.3 f:.2|
n|ពួកគេឡើងទៅភ្នំ តែអ្វីដែលធ្លាប់ជាព្រៃ ឥឡូវនៅសល់តែគល់ឈើ។|They climbed the hill, but where a forest once stood only stumps remained.|h:shock!sad f:idle!sad
f|សត្វស្លាបទៅណាអស់ហើយ?|Where have all the birds gone?|f:think!sad
h|បើម្នាក់ដាំដប់ដើម មួយរយនាក់ដាំបានមួយពាន់ដើម!|If one person plants ten trees, a hundred people can plant a thousand!|h:point!happy
# tree2|forest|dawn|fog|epic|ដាំជាមួយគ្នា|Planting Together|h:-.45 f:0 e:.45|sack:.8
e|ជីករណ្តៅឱ្យធំជាងដុំឫស រួចដាក់ជីនៅបាត។|Dig the hole wider than the root ball, then put compost at the bottom.|e:point h:dig f:dig
f|កូនឈើនេះ ខ្ញុំឱ្យឈ្មោះថា តូចចិត្តធំ!|I am naming this little tree Small but Brave!|f:plant!happy
-|2.6||h:plant f:water e:plant
h|ដើមទីមួយពាន់! យើងធ្វើបានហើយ!|Tree number one thousand! We did it!|h:cheer f:jump e:clap
# tree3|garden|day|rain|calm|ភ្លៀងដំបូង|The First Rain|h:-.3 f:.2|flowers:.75|.4>.7
n|ភ្លៀងដំបូងនៃរដូវធ្លាក់មក ដូចជាមេឃកំពុងអរគុណពួកគេ។|The first rain of the season fell, as if the sky were thanking them.|h:dance f:dance
f|ឮទេ {h}? សត្វស្លាបត្រឡប់មកវិញហើយ!|Do you hear that, {h}? The birds are coming back!|f:point!happy
h|ដើមឈើលូតលាស់យឺត តែវាមិនដែលភ្លេចអ្នកដាំវាទេ។|Trees grow slowly, but they never forget who planted them.|h:nod!happy` },
  book: { title: ['បណ្ណាល័យលើរទេះ', 'The Library Cart'], text: `
# book1|school|dusk|clear|calm|សៀវភៅមួយក្បាល|Only One Book|h:-.3 f:.3|
n|នៅសាលាភូមិ មានសៀវភៅរឿងតែមួយក្បាល រហែកទៅពាក់កណ្តាល។|The village school had only one storybook, and half of it was torn away.|h:read f:read
f|ខ្ញុំអានវាដប់ដងហើយ តែមិនដែលដឹងថាចប់យ៉ាងម៉េច។|I have read it ten times, but I never learned how it ends.|f:sit!sad
h|ចុះបើយើងយកសៀវភៅមកតាមរទេះ ឱ្យគ្រប់ភូមិបានអាន?|What if we brought books by cart, for every village to read?|h:think!happy
# book2|road|day|clear|happy|រទេះសៀវភៅ|The Cart Rolls Out|h:-1.2 f:-.6|cart:-.9
n|ពួកគេជួសជុលរទេះចាស់ ហើយរុញវាពីភូមិមួយទៅភូមិមួយ។|They repaired an old cart and pushed it from village to village.|h:push>-.1 f:walk>.4>wave
f|សៀវភៅមកដល់ហើយ! ខ្ចីដោយមិនអស់ប្រាក់!|The books are here! Borrow them for free!|f:wave
h|ខ្ញុំញើសជោគខ្លួន តែមើលស្នាមញញឹមពួកគេទៅ!|I am soaked with sweat, but look at those smiles!|h:stretch!happy
# book3|village|night|clear|calm|រឿងក្រោមពន្លឺភ្លើង|Stories by Firelight|h:-.5 f:-.05 e:.45|fire:.2
e|{ep}មិនចេះអានទេកាលនៅក្មេង។ ថ្ងៃនេះ {ep}អានបានទំព័រដំបូង។|I never learned to read as a child. Today I read my very first page.|e:read h:sit f:sit
f|{e} ពូកែណាស់! អានបន្តទៀតទៅ!|You are wonderful, {e}! Please read on!|f:clap
n|ហើយយប់នោះ រឿងដែលរហែកពាក់កណ្តាល ក៏មានទីបញ្ចប់ថ្មី ដែលពួកគេសរសេរជាមួយគ្នា។|And that night the half-torn story got a new ending, one they wrote together.|h:write f:laugh e:laugh` },
  star: { title: ['ផ្កាយធ្លាក់', 'The Fallen Star'], text: `
# star1|field|night|clear|calm|ពន្លឺលើមេឃ|A Light in the Sky|h:-.35 f:.15||.5>.5
n|យប់មួយ ពេលពួកគេមើលផ្កាយ ពន្លឺមួយធ្លាក់ចុះក្រោយភ្នំ។|One night as they watched the stars, a light fell behind the mountain.|h:sit f:shock
f|នោះផ្កាយធ្លាក់មែនទេ? យើងទៅរក!|Was that a falling star? Let us go and find it!|f:point
h|យកចង្កៀងមក! ទៅភ្លាម!|Bring the lantern! We go right now!|h:lantern
-|2||h:lantern>1.3 f:run>1.3
# star2|planet|night|clear|epic|ទឹកដីចម្លែក|A Strange Land|h:-1.3 f:-1.6|ship:.5
n|ខាងក្រោយភ្នំ ដីទាំងមូលភ្លឺចែងចាំង ដូចភពផ្សេង។|Beyond the mountain the whole ground glowed like another planet.|h:walk>-.25 f:sneak>-.6
f|នោះមិនមែនផ្កាយទេ! នោះយានអវកាស!|That is not a star! It is a spaceship!|f:scared
h|វាខូចម៉ាស៊ីន។ ខ្ញុំគិតថាខ្ញុំអាចជួយជួសជុលវា។|Its engine is broken. I think I can help to repair it.|h:hammer
-|2.4||h:hammer f:lantern
# star3|planet|dawn|clear|happy|លាហើយអ្នកដំណើរ|Goodbye, Traveller|h:-.4 f:-.05|crystal:.3
n|យាននោះហោះឡើង ទុកថ្មភ្លឺមួយដុំ ជាការអរគុណ។|The ship rose into the sky, leaving a glowing stone as thanks.|h:wave f:wave
f|តើមានអ្នកណាជឿរឿងនេះទេ?|Will anybody ever believe this?|f:think
h|មិនអីទេ។ មេឃដឹង ហើយយើងក៏ដឹង។|It does not matter. The sky knows, and so do we.|h:laugh f:laugh` },
  trip: { title: ['ដំណើរទៅទីក្រុង', 'The Road to the City'], text: `
# trip1|village|dawn|clear|happy|ម៉ូតូចាស់របស់{e}|{e}'s Old Motorbike|h:-.35 f:.15 e:.7|motorbike:-.8
n|ព្រឹកមួយ {e} ត្រូវការថ្នាំដែលមានលក់តែនៅទីក្រុង។|One morning {e} needed medicine that was sold only in the city.|h:hammer f:nod
e|ម៉ូតូនេះចាស់ហើយ តែវាមិនដែលបោះបង់ខ្ញុំទេ។|This motorbike is old, but it has never let me down.|e:point
h|កុំបារម្ភ {e}! យើងនឹងត្រឡប់មកវិញ មុនថ្ងៃលិច។|Do not worry, {e}! We will be back before sunset.|h:sampeah f:wave
# trip2|road|day|clear|happy|ខ្យល់ត្រជាក់តាមផ្លូវ|Wind in Our Faces|h:-1.35 f:.5|
n|{h} បើកម៉ូតូ ហើយ {f} ជិះពីក្រោយ កាត់វាលត្នោតដ៏វែង។|{h} drove and {f} rode behind, past the long rows of sugar palms.|h:motorbike>0 f:ride
f|បើកយឺតៗបន្តិច! មួកខ្ញុំជិតហោះហើយ!|A little slower! My hat is about to fly away!|f:laugh
h|មួកសុវត្ថិភាពមិនហោះទេ បើអ្នកដាក់ខ្សែវា!|A helmet does not fly away if you fasten the strap!|h:laugh
# trip3|bridge|day|wind|epic|លើស្ពានវែង|On the Long Bridge|h:-1.35 f:.5|
n|ពួកគេឆ្លងស្ពានវែងមួយ ដែលមើលទៅដូចលាតកាត់មេឃ។|They crossed a bridge so long that it seemed to stretch across the sky.|h:motorbike>0 f:ride
f|មើលទូកតូចៗខាងក្រោមនោះ! ដូចស្លឹកឈើអណ្តែត!|Look at the little boats down there! Like floating leaves!|f:point!happy
h|ពេលយើងត្រឡប់មកវិញ យើងឈប់ថតរូបមួយ។|On the way back we will stop and take a picture.|h:nod
# trip4|town|day|clear|funny|ផ្លូវច្រើនពេក|Too Many Streets|h:-1.35 f:.5|bus:.9
n|នៅទីក្រុង ផ្លូវមានច្រើន រហូតពួកគេវង្វេងបីដង។|In the city there were so many streets that they got lost three times.|h:motorbike>-.1 f:ride
f|យើងឆ្លងកាត់ហាងនេះម្តងហើយ! ខ្ញុំចាំស្លាកនោះ!|We have passed this shop before! I remember that sign!|f:point
h|អញ្ចឹងយើងឈប់សួរគេ។ សួរផ្លូវមិនខាតអ្វីទេ។|Then let us stop and ask. Asking the way costs nothing.|h:walk>.35>phone f:idle
# trip5|village|dusk|clear|calm|ទាន់ពេលថ្ងៃលិច|Before the Sun Went Down|h:-1.35 f:.46 e:.86|
n|ម៉ូតូចាស់នោះមកដល់ភូមិវិញ ទាន់ពេលព្រះអាទិត្យលិច។|The old motorbike rolled into the village just as the sun went down.|h:motorbike>-.3 f:ride
h|នេះថ្នាំរបស់ {e}។ ហើយម៉ូតូក៏មិនបោះបង់យើងដែរ។|Here is your medicine, {e}. And the motorbike did not let us down either.|h:walk>.1>give
e|ខ្ញុំសំណាងណាស់ ដែលមានអ្នកទាំងពីរ។|How lucky I am to have you both.|e:clap!happy` },
  flood: { title: ['ទឹកឡើងពេលយប់', 'The Night the Water Rose'], text: `
# flood1|home|night|rain|tense|សំឡេងទឹក|The Sound of Water|h:-.5 f:0 e:.55|radio:.9 bed:-.9
n|ភ្លៀងធ្លាក់បីយប់ជាប់គ្នា ហើយវិទ្យុប្រកាសថា ទឹកកំពុងឡើង។|It rained for three nights, and the radio warned that the river was rising.|h:phone f:scared
e|ផ្ទះនៅមាត់ទន្លេនឹងលិចមុនគេ។ ត្រូវជួយគេឥឡូវនេះ!|The houses by the river will flood first. We must help them now!|e:point
h|ខ្ញុំទៅយកទូក។ {f} ទៅប្រាប់អ្នកជិតខាង!|I will get the boat. {f}, go and warn the neighbours!|h:run>1.35 f:run>1.35
# flood2|river|dawn|rain|epic|ទូកសង្គ្រោះ|The Rescue Boat|h:-1.35 f:.5|
n|ពេលភ្លឺស្រាង {h} និង {f} អុំទូកទៅយកចាស់ៗ និងក្មេងៗ។|At first light {h} and {f} rowed out to fetch the old people and the children.|h:row>0 f:ride
f|មានគេបក់ដៃនៅលើដំបូល! ទៅខាងឆ្វេងបន្តិច!|Somebody is waving on a roof! A little to the left!|f:point
h|កាន់ឱ្យជាប់! យើងនឹងយកគេមកគ្រប់គ្នា។|Hold on tight! We are going to bring everyone back.|h:row
# flood3|road|day|rain|tense|ឡានមួយគ្រឿងសម្រាប់មួយភូមិ|One Truck for a Whole Village|h:.4 f:.6 e:-1.35|
n|{e} បើកឡានដឹកទំនិញ ដឹកអ្នកភូមិទៅទីទួលខ្ពស់។|{e} drove a truck and carried the villagers up to high ground.|e:truck>0 h:ride f:ride
h|ផ្លូវរអិលណាស់ {e}! បើកយឺតៗ!|The road is very slippery, {e}! Drive slowly!|h:scared
e|ខ្ញុំបើកឡាននេះតាំងពីមុនឯងកើត។ កុំភ័យ!|I was driving this truck before you were born. Do not be afraid!|e:laugh
# flood4|school|dusk|clear|happy|បាយមួយឆ្នាំងធំ|One Big Pot of Rice|h:-.5 f:0 e:.55|fire:.85
n|នៅសាលាលើទួល គ្រប់គ្នាមានសុវត្ថិភាព ហើយដាំបាយជាមួយគ្នា។|At the school on the hill everyone was safe, and they cooked together.|f:cook h:bucket>-.4>idle
f|ផ្ទះអាចសង់ឡើងវិញបាន។ សំខាន់គឺយើងនៅគ្រប់គ្នា។|Houses can be built again. What matters is that we are all here.|f:cook!happy
h|ពេលទឹកស្រក យើងចាប់ផ្តើមពីផ្ទះទីមួយ។|When the water goes down, we will start with the first house.|h:eat e:nod` },
  match: { title: ['ការប្រកួតបាល់ទាត់', 'The Football Match'], text: `
# match1|park|dawn|clear|happy|បាល់ចាស់មួយគ្រាប់|One Old Ball|h:-.45 f:.45|
n|ក្រុមបាល់ទាត់ភូមិមានបាល់ចាស់មួយគ្រាប់ និងក្តីសង្ឃឹមដ៏ធំ។|The village football team had one old ball and one very big hope.|h:kick f:cheer
f|ថ្ងៃសៅរ៍នេះ យើងប្រកួតជាមួយក្រុមទីក្រុង!|This Saturday we play against the city team!|f:jump
h|គេមានស្បែកជើងថ្មី។ យើងមានការហាត់រាល់ព្រឹក។|They have new boots. We have practice every morning.|h:kick
# match2|road|day|clear|funny|ក្រុមលើឡានដឹកទំនិញ|A Team on a Truck|h:.4 f:.6 e:-1.35|
n|គ្មានឡានក្រុងទេ ដូច្នេះ {e} ដឹកក្រុមទាំងមូលតាមឡានដឹកទំនិញ។|There was no bus, so {e} carried the whole team on a truck.|e:truck>0 h:ride f:ride
f|នេះជាឡានក្រុមជម្រើសជាតិដ៏ស្អាតបំផុត!|This is the finest national team bus ever!|f:cheer
e|កុំលោតពេក! កង់ក្រោយវាមិនសូវចូលចិត្តទេ!|Stop jumping! The back wheel does not like it!|e:shock
# match3|park|dusk|wind|tense|មួយនាទីចុងក្រោយ|The Last Minute|h:-.4 f:.5 e:.95|ball:.1
n|ពិន្ទុស្មើគ្នា ហើយនៅសល់តែមួយនាទីប៉ុណ្ណោះ។|The score was level, and only one minute was left.|h:run f:run>.2
h|{f} ទទួលបាល់! កុំទាត់ខ្លាំង ទាត់ឱ្យត្រង់!|{f}, take the ball! Not hard, just straight!|h:kick f:run
f|ចូលហើយ! ចូលហើយ! យើងឈ្នះហើយ!|It is in! It is in! We won!|f:cheer h:jump e:dance
# match4|village|night|clear|happy|បាល់ថ្មីជាកាដូ|A New Ball|h:-.5 f:0 e:.55|trophy:.9
n|ក្រុមទីក្រុងបានផ្ញើបាល់ថ្មីមួយ មកជាមួយសំបុត្រខ្លី។|The city team sent them a new ball together with a short letter.|h:read f:clap
f|គេសុំមកហាត់ជាមួយយើង ព្រឹកថ្ងៃអាទិត្យ!|They are asking to train with us on Sunday morning!|f:shock!happy
h|ល្អណាស់! គូប្រកួតល្អ គឺជាមិត្តដែលរត់លឿនជាងយើង។|Wonderful! A good rival is just a friend who runs a little faster.|h:laugh e:laugh` },
  harvest: { title: ['ស្រូវទុំពេញវាល', 'Golden Harvest'], text: `
# harvest1|field|dawn|clear|happy|កណ្តៀវ និងត្រាក់ទ័រ|The Sickle and the Tractor|h:-.5 f:.05 e:.6||.9>.9
n|វាលស្រែប្រែជាពណ៌មាស ហើយរដូវច្រូតក៏មកដល់។|The fields turned gold, and harvest time had come.|h:harvest f:harvest e:nod
f|បើច្រូតដោយដៃតែប៉ុណ្ណេះ យើងត្រូវការមួយខែ!|With only our hands this will take us a month!|f:shock
e|ខ្ញុំខ្ចីត្រាក់ទ័ររបស់មិត្តខ្ញុំបានមួយថ្ងៃ។ ត្រៀមខ្លួនឡើង!|A friend is lending me his tractor for one day. Get ready!|e:laugh
# harvest2|field|day|clear|epic|{h} បើកត្រាក់ទ័រ|{h} Drives the Tractor|h:-1.35 f:.5||.9>.6
n|{h} រៀនបើកត្រាក់ទ័រជាលើកដំបូង ដោយមាន {f} ជួយមើលផ្លូវ។|{h} learned to drive a tractor for the first time, with {f} watching the way.|h:tractor>0 f:ride
f|ត្រង់! ត្រង់! នោះជាភ្លឺស្រែ មិនមែនផ្លូវទេ!|Straight! Straight! That is the edge of the field, not a road!|f:scared
h|ខ្ញុំដឹងហើយ! វាធំជាងកង់របស់ខ្ញុំបន្តិចប៉ុណ្ណោះ!|I know! It is only a little bigger than my bicycle!|h:laugh
# harvest3|road|dusk|clear|calm|រទេះគោពេលល្ងាច|The Evening Ox-cart|h:.4 f:.6 e:-1.35|
n|ល្ងាចនោះ {e} ដឹកស្រូវមកផ្ទះតាមរទេះគោ ដូចកាលពីក្មេង។|That evening {e} brought the rice home by ox-cart, just as in the old days.|e:oxcart>0 h:ride f:ride
e|ត្រាក់ទ័រលឿនមែន តែគោចេះស្តាប់រឿងរបស់ខ្ញុំ។|The tractor is fast, but the oxen know how to listen to my stories.|e:talk
h|អញ្ចឹង {e} និទានរឿងមួយមក។ ផ្លូវនៅវែងណាស់។|Then tell us one, {e}. The road is still long.|h:nod
# harvest4|town|day|clear|happy|ស្រូវទៅដល់ទីក្រុង|Rice Comes to Town|h:-1.35 f:.5|
n|ថ្ងៃបន្ទាប់ {h} និង {f} ដឹកអង្ករទៅលក់នៅទីក្រុង។|The next day {h} and {f} took the rice to sell in the city.|h:truck>0 f:ride
f|មានគេទូរស័ព្ទមកកុម្ម៉ង់ដប់បាវទៀត!|Somebody just called and ordered ten more sacks!|f:shock!happy
h|អង្ករនេះមានញើសរបស់យើង មានសំណើចរបស់យើង ទើបវាឆ្ងាញ់!|This rice has our sweat and our laughter in it. That is why it tastes so good!|h:laugh` },
};
Object.assign(GENRES, EXTRA_GENRES);
