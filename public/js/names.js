// Names of everything that can be drawn in a scene, and the words a story uses for it. Data only: also used by the server.
// key | Khmer words (the first one is shown in the app) | English words | half width, height | flags
//   out: only outdoors   air: flies   roam: walks to and fro   water: swims when the scene is at the river   sea: only at the river
//   hand: small enough to be held   back: large, so it stands behind the people
const ANIMALS = `
dog|ឆ្កែ/កូនឆ្កែ|dog/dogs/puppy|60 74|roam
cat|ឆ្មា/កូនឆ្មា|cat/cats/kitten|45 72|roam
ox|គោ/គោឈ្មោល/គោញី/កូនគោ|cow/cows/ox/oxen/bull/calf|105 130|out back roam
pig|ជ្រូក/កូនជ្រូក|pig/pigs/piglet|72 76|out roam
duck|ទា/កូនទា|duck/ducks/duckling|44 66|out
chicken|មាន់/មេមាន់|chicken/chickens/hen|38 60|out
rooster|មាន់ឈ្មោល/មាន់ជល់|rooster/cock|42 74|out roam
chick|កូនមាន់|chick/chicks|20 30|roam
elephant|ដំរី/កូនដំរី/ដំរីស|elephant/elephants|125 175|out back roam
horse|សេះ/កូនសេះ|horse/horses/pony|92 150|out back roam
zebra|សេះបង្កង់|zebra/zebras|92 146|out back roam
donkey|សត្វលា/លាឈ្មោល|donkey/mule|80 124|out back roam
buffalo|ក្របី/កូនក្របី|buffalo/buffaloes|105 120|out back roam
goat|ពពែ/កូនពពែ|goat/goats|60 96|out roam
sheep|ចៀម/កូនចៀម|sheep/lamb/lambs|60 84|out roam
deer|ក្តាន់/ក្ដាន់/ប្រើស/ឈ្លូស/រមាំង|deer/stag/fawn|66 134|out roam
giraffe|ជីរ៉ាហ្វ/ហ្ស៊ីរ៉ាហ្វ/សត្វកវែង|giraffe/giraffes|90 235|out back roam
camel|អូដ្ឋ/អូឋ|camel/camels|95 150|out back roam
rhino|រមាស|rhino/rhinoceros|105 115|out back roam
hippo|ហ៊ីប៉ូ/ដំរីទឹក|hippo/hippopotamus|100 100|out water
tiger|ខ្លា/ខ្លាធំ/កូនខ្លា|tiger/tigers|92 100|out roam
leopard|ខ្លារខិន|leopard/panther/cheetah|86 94|out roam
lion|តោ/សិង្ហ/សិង្ហោ/រាជសីហ៍|lion/lions/lioness|92 112|out roam
bear|ខ្លាឃ្មុំ|bear/bears|84 112|out roam
panda|ផេនដា/ខ្លាឃ្មុំផេនដា|panda/pandas|70 96|out roam
wolf|ចចក/ឆ្កែចចក|wolf/wolves/jackal|72 84|out roam
fox|កញ្ជ្រោង|fox/foxes|66 72|out roam
boar|ជ្រូកព្រៃ|boar|72 78|out roam
rabbit|ទន្សាយ/កូនទន្សាយ|rabbit/rabbits/bunny/hare|34 66|out roam
mouse|កណ្តុរ/កណ្ដុរ/កូនកណ្តុរ|mouse/mice/rat/rats|34 28|roam
squirrel|កំប្រុក|squirrel/squirrels|38 58|out
monkey|ស្វា/កូនស្វា|monkey/monkeys|48 86|out
gorilla|ស្វាឱប/ហ្គោរីឡា|gorilla/ape/chimpanzee|66 108|out
kangaroo|កង់ហ្គូរូ|kangaroo|60 118|out
porcupine|ប្រមា/កាំប្រមា|porcupine/hedgehog|48 54|out
pangolin|ពង្រូល|pangolin|62 44|out roam
otter|សត្វភេ|otter|60 40|out roam
bat|ប្រចៀវ|bat/bats|48 150|air
bird|បក្សី/សត្វស្លាប/ចាប/កូនចាប/ត្រចៀកកាំ/កូនបក្សី/សត្វបក្សី|bird/birds/sparrow/swallow|34 140|air out
dove|ព្រាប/លលក/សត្វព្រាប|dove/doves/pigeon/pigeons|36 46|out
parrot|សេក/សត្វសេក|parrot/parrots|30 92|
peacock|ក្ងោក|peacock|84 118|out
crane|ក្រៀល/កុក/ត្រយ៉ង|crane/heron/egret/stork/ibis|46 124|out
eagle|ឥន្ទ្រី/អក|eagle/hawk|80 170|air out
owl|ទីទុយ|owl/owls|30 96|
crow|ក្អែក|crow/crows/raven|40 52|out
goose|ក្ងាន|goose/geese|54 84|out roam
swan|ហង្ស|swan/swans|60 78|out water
turkey|មាន់បារាំង|turkey/turkeys|50 78|out
ostrich|អូទ្រុស|ostrich|60 154|out
penguin|ភេនឃ្វីន|penguin/penguins|30 78|
pelican|សត្វទុង|pelican|56 86|out water
woodpecker|ត្រសេះ|woodpecker|30 100|out
snake|ពស់/ពស់ថ្លាន់|snake/snakes/python|66 46|
cobra|ពស់វែក|cobra|48 82|
naga|នាគ/នាគរាជ/ស្តេចនាគ|naga|80 150|out back
dragon|នាគចិន/មហានាគ|dragon/dragons|110 160|out back
dinosaur|ដាយណូស័រ|dinosaur/dinosaurs|110 180|out back
crocodile|ក្រពើ/កូនក្រពើ|crocodile/crocodiles/alligator|110 46|out water
turtle|អណ្តើក/អណ្ដើក/កូនអណ្តើក|turtle/turtles/tortoise|50 46|
frog|កង្កែប/គីង្គក់/កូនកង្កែប|frog/frogs/toad|34 40|
lizard|តុកកែ/ជីងចក់/បង្គួយ/ត្រកួត|lizard/gecko/iguana|58 34|
fish|ត្រី/កូនត្រី|fish/fishes|40 50|water
catfish|អណ្តែង/ត្រីអណ្តែង/អណ្ដែង|catfish|44 48|water
eel|អន្ទង់|eel/eels|44 44|water
crab|ក្តាម/ក្ដាម|crab/crabs|42 36|
shrimp|បង្គា/កំពឹស|shrimp/shrimps/prawn/lobster|38 40|water
shark|ត្រីឆ្លាម/ឆ្លាម|shark/sharks|110 76|sea
whale|បាឡែន/ត្រីបាឡែន|whale/whales|150 110|sea
dolphin|ផ្សោត/ត្រីផ្សោត/ដូហ្វីន|dolphin/dolphins|84 76|sea
octopus|ត្រីមឹក/មឹកយក្ស|octopus/squid|54 80|sea
starfish|ផ្កាយសមុទ្រ|starfish|28 50|
seahorse|សេះសមុទ្រ|seahorse|22 70|sea
snail|ខ្យង/ខ្ចៅ|snail/snails|32 34|
butterfly|មេអំបៅ|butterfly/butterflies|30 120|air
bee|ឃ្មុំ/មេឃ្មុំ/ឱម៉ាល់|bee/bees/wasp|40 120|air
dragonfly|កន្ទុំរុយ|dragonfly|34 120|air out
mosquito|មូស|mosquito/mosquitoes|40 110|air
fly|រុយ|flies/housefly|36 100|air
firefly|អំពិលអំពែក|firefly/fireflies|50 130|air out
ladybug|អណ្តើកមាស|ladybug/ladybird|18 20|
ant|ស្រមោច|ant/ants|52 14|
spider|ពីងពាង|spider/spiders|40 130|
grasshopper|កណ្តូប/កណ្ដូប|grasshopper/locust|36 30|out
cricket|ចង្រិត|cricket/crickets|30 24|
cockroach|កន្លាត|cockroach/cockroaches|30 16|
worm|ជន្លេន|worm/worms/earthworm|30 22|
caterpillar|ដង្កូវ|caterpillar/caterpillars|34 24|
scorpion|ខ្យាដំរី|scorpion|44 40|
centipede|ក្អែប|centipede|48 20|`;
const THINGS = `
wardrobe|ទូខោអាវ|wardrobe/closet|48 170|back
shelf|ធ្នើ/ធ្នើសៀវភៅ|shelf/bookshelf|54 150|back
sofa|សាឡុង|sofa/couch|92 80|back
hammock|អង្រឹង|hammock|100 110|back
mat|កន្ទេល|mat|72 14|
pillow|ខ្នើយ|pillow|30 26|hand
mosquitonet|មុង|mosquito net|84 130|back
fridge|ទូទឹកកក|fridge/refrigerator|40 150|back
stove|ចង្ក្រាន/ចង្ក្រានហ្គាស|stove|50 92|
fan|កង្ហារ|fan|34 116|
clock|នាឡិកា|clock/watch|24 54|hand
mirror|កញ្ចក់|mirror|30 126|
candle|ទៀន|candle/candles|12 50|hand
pot|ឆ្នាំង/ឆ្នាំងបាយ|pot/cauldron|38 60|hand
pan|ខ្ទះ|frying pan/wok|46 26|hand
kettle|កំសៀវ|kettle/teapot|32 48|hand
plate|ចាន|plate/bowl/plates/bowls|30 26|hand
cup|ពែង/កែវទឹក|cup/mug|16 28|hand
spoon|ស្លាបព្រា|spoon|10 46|hand
chopsticks|ចង្កឹះ|chopsticks|14 46|hand
mortar|ត្បាល់|mortar/pestle|34 92|
bottle|ដប|bottle|10 48|hand
tray|ថាស|tray|42 26|hand
broom|អំបោស|broom|18 116|hand
bucket|ធុង/ធុងទឹក|bucket/pail|26 50|hand
wateringcan|ធុងស្រោច/ធុងស្រោចទឹក|watering can|40 46|hand
hoe|ចបកាប់/ចបជីក|hoe|24 118|hand
shovel|ប៉ែល|shovel/spade|16 118|hand
sickle|កណ្តៀវ/កណ្ដៀវ|sickle|22 48|hand
saw|រណារ|saw/handsaw|40 30|hand
hammer|ញញួរ|hammer|18 46|hand
plough|នង្គ័ល|plough/plow|76 76|out
rope|ខ្សែពួរ|rope|32 30|hand
wheel|កង់រទេះ/កង់ឡាន|wheel/tyre/tire|34 68|
fishingnet|សំណាញ់|fishing net|46 52|
fishtrap|អន្ទាក់ត្រី/លប់|fish trap|52 34|
bag|កាបូប/កាបូបលុយ|bag/purse/handbag/wallet|26 46|hand
backpack|កាតាប/កាបូបស្ពាយ|backpack/schoolbag|26 52|hand
suitcase|វ៉ាលី|suitcase/luggage|32 70|hand
hat|មួក|hat/cap|34 24|hand
shoes|ស្បែកជើង|shoes/shoe/sandals/boots|34 20|hand
shirt|អាវ/អាវថ្មី|shirt/dress/clothes|34 92|hand
krama|ក្រមា|krama/scarf|32 30|hand
glasses|វ៉ែនតា|glasses/spectacles|26 18|hand
umbrella|ឆ័ត្រ|umbrella/parasol|62 76|
ring|ចិញ្ចៀន|ring|14 26|hand
necklace|ខ្សែក|necklace|24 42|hand
crown|មកុដ|crown|26 34|hand
comb|ក្រាសសិតសក់/ស្និតសក់|comb|24 18|hand
soap|សាប៊ូ|soap|20 24|hand
toothbrush|ច្រាសដុសធ្មេញ|toothbrush|10 50|hand
towel|កន្សែង|towel|30 30|hand
medicine|ថ្នាំ/ថ្នាំពេទ្យ|medicine/pills|22 48|hand
syringe|ស៊ីរ៉ាំង/ម្ជុលចាក់ថ្នាំ|syringe|10 54|hand
pencil|ខ្មៅដៃ/ប៊ិច|pencil/pen|8 56|hand
blackboard|ក្តារខៀន/ក្ដារខៀន|blackboard/whiteboard|76 132|back
globe|ភូគោលវិទ្យា/ផែនដីគំរូ|globe|24 56|hand
letter|សំបុត្រ|letter/envelope|28 36|hand
map|ផែនទី|map|36 46|hand
newspaper|កាសែត|newspaper|30 40|hand
camera|កាមេរ៉ា|camera|26 34|hand
phone|ទូរស័ព្ទ|phone/smartphone|12 42|hand
telescope|កែវយឹត|telescope|42 104|
microphone|មីក្រូ/មីក្រូហ្វូន|microphone|14 120|
key|កូនសោ/សោ|key/keys|14 46|hand
lock|មេសោ|padlock|18 40|hand
box|ប្រអប់/កេស|box/boxes/crate|36 48|hand
gift|កាដូ/អំណោយ/ប្រអប់កាដូ|gift/present|28 50|hand
flag|ទង់/ទង់ជាតិ|flag|46 150|
guitar|ហ្គីតា|guitar|24 104|hand
chapei|ចាប៉ី|chapei|22 138|
roneat|រនាត|roneat/xylophone|66 56|
gong|គង/គងធំ|gong|42 100|
violin|ទ្រ/ទ្រខ្មែរ/វីយូឡុង|violin/fiddle|18 84|hand
piano|ព្យាណូ|piano|64 104|back
bell|កណ្តឹង/កណ្ដឹង/ជួង|bell|26 50|hand
doll|តុក្កតា|doll/teddy|24 54|hand
balloon|ប៉ោងប៉ោង|balloon/balloons|34 160|
kite|ខ្លែង|kite|44 70|hand
sewing|ម៉ាស៊ីនដេរ|sewing machine|50 104|
bread|នំប៉័ង|bread/baguette|36 24|hand
cake|នំ/នំអន្សម|cake/cookie/cookies|24 36|hand
egg|ពងមាន់/ស៊ុត/ពងទា/ពងមាស|egg/eggs|26 28|hand
banana|ចេក/ផ្លែចេក|banana/bananas|32 36|hand
coconut|ដូង/ផ្លែដូង|coconut/coconuts|36 36|hand
pineapple|ម្នាស់|pineapple/pineapples|20 62|hand
watermelon|ឪឡឹក|watermelon/watermelons|42 44|hand
durian|ធុរេន/ទុរេន|durian/durians|30 52|hand
papaya|ល្ហុង|papaya/papayas|30 54|hand
corn|ពោត|corn/maize|24 58|hand
pumpkin|ល្ពៅ|pumpkin/pumpkins|38 50|hand
apple|ផ្លែប៉ោម/ប៉ោម|apple/apples|18 36|hand
mangofruit|ផ្លែស្វាយ/ស្វាយទុំ/ស្វាយខ្ចី/ស្វាយ|mango/mangoes|22 34|hand
orange|ក្រូច/ផ្លែក្រូច|orange/oranges|36 34|hand
vegetables|បន្លែ/ស្ពៃ|vegetable/vegetables/cabbage|44 44|hand
chili|ម្ទេស|chili/chilli/pepper|24 30|hand
honey|ទឹកឃ្មុំ|honey|22 46|hand
icecream|ការ៉េម|ice cream|14 50|hand
ricesack|បាវ/បាវអង្ករ/អង្ករ|sack/sacks|40 76|
palm|ដើមត្នោត/ដើមដូង/ត្នោត|palm tree/coconut tree|80 230|out back
bamboo|ឫស្សី/ដើមឫស្សី/គុម្ពឫស្សី|bamboo|60 210|out back
mushroom|ផ្សិត|mushroom/mushrooms|36 42|hand
lotus|ឈូក/ផ្កាឈូក|lotus|50 66|out hand
nest|សំបុក|nest|34 26|
log|កំណាត់ឈើ/អុស/គំនរអុស|log/logs/firewood|52 44|
haystack|ចំបើង/គំនរចំបើង|haystack/straw/hay|72 104|out back
fence|របង|fence|110 70|out back
cage|ទ្រុង|cage|60 112|back
gold|ដុំមាស/មាសសុទ្ធ/គំនរមាស|gold/gold bars|40 40|hand
gem|ត្បូង/ពេជ្រ/គ្រាប់ពេជ្រ|gem/diamond/jewel/ruby|24 44|hand
pagoda|វត្ត/ព្រះវិហារ|pagoda/temple|130 235|out back
stall|តូប/ស្តង់|stall/kiosk|90 168|out back
statue|រូបសំណាក់/រូបចម្លាក់|statue|36 148|back
train|រថភ្លើង|train|190 130|out back
helicopter|ឧទ្ធម្ភាគចក្រ|helicopter|130 290|out back
sailship|កប៉ាល់/សំពៅ|sailing ship/galleon|150 220|sea back
rocket|រ៉ុក្កែត|rocket|44 200|out back
ambulance|រថយន្តសង្គ្រោះ/ឡានពេទ្យ|ambulance|150 150|out back
cyclo|ស៊ីក្លូ|cyclo/rickshaw|100 110|out back
coffeemaker|ម៉ាស៊ីនកាហ្វេ/ម៉ាស៊ីនឆុងកាហ្វេ|coffee machine/espresso|34 90|
desk|តុការិយាល័យ/តុធ្វើការ|office desk/work desk|84 124|back
shoppingcart|រទេះរុញទិញទំនិញ|shopping cart|58 72|
shoppingbag|ថង់ទិញទំនិញ/កាបូបផ្សារ|shopping bag|28 46|hand
deliverybox|ប្រអប់ដឹកជញ្ជូន/កញ្ចប់បញ្ញើ|delivery box/parcel|28 44|hand
pizza|ភីហ្សា|pizza|28 24|hand
burger|ប៊ឺហ្គឺ|burger/hamburger|24 40|hand
boba|តែគុជ/កាហ្វេទឹកកក|boba tea/iced coffee|18 70|hand
mic|មីក្រូកាន់ដៃ|hand mic/wireless microphone|14 44|hand
headphones|កាសត្រចៀក|headphones|24 34|hand
briefcase|កាបូបធ្វើការ|briefcase|28 44|hand
tablet|ថេប្លេត|tablet/ipad|22 42|hand
drone|ដ្រូន|drone/quadcopter|40 112|air out
bench|បង់អង្គុយ|park bench/bench|68 78|
trashbin|ធុងសំរាម|trash bin/garbage can|24 66|
mailbox|ប្រអប់សំបុត្រ|mailbox/postbox|20 96|out
hydrant|ក្បាលបាញ់ទឹក|fire hydrant|18 60|out
cone|កោណសុវត្ថិភាព|traffic cone|22 48|hand
vending|ទូលក់ទឹកស្វ័យប្រវត្តិ|vending machine|40 150|back
atm|ទូដកប្រាក់|atm machine/cash machine|36 138|back
trafficlight|ភ្លើងស្តុប|traffic light|24 198|out back
skyscraper|អគារខ្ពស់|skyscraper/tower block|60 248|out back
fountain|ទឹកបាញ់សួន|fountain/water fountain|66 104|out back
busstop|ចំណតឡានក្រុង|bus stop/bus shelter|110 132|out back
crane|ស្ទូចសំណង់|construction crane|134 224|out back
streetlight|បង្គោលភ្លើងទីក្រុង|street light|34 186|out back
yakclub|ដំបងយក្ស|giant club/yaksha mace|24 128|hand
magicwand|ដំបងវេទមន្តទេវតា|magic wand|18 76|hand
harp|ពិណមាស|golden harp|28 92|hand
throne|បល្ល័ង្កមាស|golden throne/throne|48 160|back
cloudseat|ពពកទិព្វ|celestial cloud|62 48|air`;
const WEAPONS = `
sword|ដាវ|sword/swords|12 98|hand
dagger|កាំបិតស្នៀត/ដាវខ្លី|dagger|10 56|hand
knife|កាំបិត|knife/knives|10 52|hand
machete|ផ្គាក់/កាំបិតផ្គាក់|machete|14 84|hand
axe|ពូថៅ|axe/hatchet|24 84|hand
spear|លំពែង|spear/spears/lance|12 158|hand
trident|ត្រីសូល៍|trident|22 158|hand
bow|ធ្នូ/ព្រួញ|bow/arrow/arrows|40 112|hand
crossbow|ស្នា|crossbow|44 78|hand
shield|ខែល|shield|34 78|hand
slingshot|ចំពាម|slingshot|18 54|hand
club|ដំបង|club/cudgel|12 92|hand
staff|ឈើច្រត់/ដំបងវេទមន្ត|staff/wand/cane|12 138|hand
whip|រំពាត់|whip|44 40|hand
gun|កាំភ្លើង|gun/rifle/guns|64 60|hand
pistol|កាំភ្លើងខ្លី|pistol/revolver|24 36|hand
cannon|កាំភ្លើងធំ|cannon/cannons|84 82|out back
bomb|គ្រាប់បែក|bomb/bombs/grenade|24 54|hand
tank|រថក្រោះ|army tank/tanks|170 122|out back
trap|អន្ទាក់|snare/trap|40 34|
armor|អាវក្រោះ|armor/armour|40 96|
helmet|មួកដែក|helmet|28 40|hand
target|ស៊ីប|archery target|42 118|`;

import { WORLD_INFO } from './world-pack-data.js';
import { KHMER_ANCIENT_OBJECT_INFO } from './khmer-ancient-pack.js';
const read = (t, kind) => Object.fromEntries(t.trim().split('\n').map(l => { const [key, km, en, size, flags] = l.split('|'), f = new Set(flags.split(' ').filter(Boolean)), [w, h] = size.split(' ').map(Number); return [key, { kind, km: km.split('/'), en: en.split('/'), w, h, ...Object.fromEntries([...f].map(k => [k, true])) }]; }));
const CORE_INFO = { ...read(ANIMALS, 'animal'), ...read(THINGS, 'thing'), ...read(WEAPONS, 'weapon'), ...KHMER_ANCIENT_OBJECT_INFO };
export const INFO = { ...CORE_INFO, ...WORLD_INFO };
export const infoOf = name => Object.hasOwn(INFO, name) ? INFO[name] : null;

// Animals that can play a part in a story: they talk, stand upright and wear clothes.
export const BEAST_KM = {
  lion: 'តោ', elephant: 'ដំរី', bear: 'ខ្លាឃ្មុំ', wolf: 'ចចក', fox: 'កញ្ជ្រោង', dog: 'ឆ្កែ', cat: 'ឆ្មា', ox: 'គោ', buffalo: 'ក្របី', horse: 'សេះ', pig: 'ជ្រូក', goat: 'ពពែ', deer: 'ក្តាន់',
  zebra: 'សេះបង្កង់', leopard: 'ខ្លារខិន', giraffe: 'ជីរ៉ាហ្វ', camel: 'អូដ្ឋ', rhino: 'រមាស', hippo: 'ហ៊ីប៉ូ',
  mouse: 'កណ្តុរ', squirrel: 'កំប្រុក', crocodile: 'ក្រពើ', turtle: 'អណ្តើក', frog: 'កង្កែប', snake: 'ពស់', crow: 'ក្អែក', bird: 'ចាប', parrot: 'សេក', owl: 'ទីទុយ', chicken: 'មាន់', duck: 'ទា', panda: 'ផេនដា',
};
export const TALKING = new Set(['rabbit', 'monkey', 'tiger', ...Object.keys(BEAST_KM)]);

// Things in someone's hands, on back, on shoulder, or on head are not drawn a second time on the ground.
const IN_USE = {
  kick: 'ball', climb: 'ladder', sweep: 'broom', dig: 'hoe', harvest: 'sickle',
  net: 'fishingnet', water: 'wateringcan', cook: 'pot', wash: 'soap', write: 'pencil',
  give: 'gift', drink: 'cup', eat: 'plate', carry: 'basket',
  flute: 'flute', drum: 'drum', hammer: 'hammer', paint: 'brush', phone: 'phone',
  read: 'books', lantern: 'lantern', umbrella: 'umbrella', bucket: 'bucket',
  type: 'computer', fish: 'rod', shovel: 'shovel', kite: 'kite',
  sword: 'sword', spear: 'spear', bow: 'bow', axe: 'axe', shield: 'shield', slingshot: 'slingshot',
};
export const inUse = action => IN_USE[action] || String(action || '').replace(/^(?:hold|lift|give|receive|wear|shoulder|head):/, '');
export const HELD_TOO = {
  flowers: 'ផ្កា', money: 'លុយ', books: 'សៀវភៅ', trophy: 'ពានរង្វាន់',
  basket: 'កញ្ច្រែង', ricesack: 'បាវអង្ករ', sack: 'បាវជី', jar: 'ពាង/ក្អម',
  chest: 'ហិប', log: 'អុស', birthday: 'នំខួបកំណើត', radio: 'វិទ្យុ', ball: 'បាល់',
  shoppingbag: 'ថង់ទិញទំនិញ', deliverybox: 'ប្រអប់ដឹកជញ្ជូន', yakclub: 'ដំបងយក្ស', magicwand: 'ដំបងវេទមន្តទេវតា',
  pizza: 'ភីហ្សា', burger: 'ប៊ឺហ្គឺ', boba: 'តែគុជ', briefcase: 'កាបូបធ្វើការ', tablet: 'ថេប្លេត', mic: 'មីក្រូកាន់ដៃ',
};
export const WEARABLE = {
  backpack: 'កាតាប', bag: 'កាបូប', guitar: 'ហ្គីតា', chapei: 'ចាប៉ី',
  bow: 'ធ្នូ', sword: 'ដាវ', shield: 'ខែល', hat: 'មួក',
  helmet: 'មួកដែក', crown: 'មកុដ', glasses: 'វ៉ែនតា', krama: 'ក្រមា',
  headphones: 'កាសត្រចៀក', briefcase: 'កាបូបធ្វើការ',
};
export const SHOULDERABLE = {
  ricesack: 'បាវអង្ករ', sack: 'បាវជី', log: 'អុស', bamboo: 'ឫស្សី',
  banana: 'ចេក', watermelon: 'ឪឡឹក', pumpkin: 'ល្ពៅ', box: 'ប្រអប់', deliverybox: 'ប្រអប់ដឹកជញ្ជូន',
  chest: 'ហិប', basket: 'កញ្ច្រែង', hoe: 'ចបកាប់', shovel: 'ប៉ែល',
  axe: 'ពូថៅ', spear: 'លំពែង', ladder: 'ជណ្តើរ', yakclub: 'ដំបងយក្ស',
};
export const HEADABLE = {
  basket: 'កញ្ច្រែង', tray: 'ថាស', jar: 'ក្អម/ពាង', bucket: 'ធុងទឹក',
  vegetables: 'បន្លែ', pot: 'ឆ្នាំង', watermelon: 'ឪឡឹក', pumpkin: 'ល្ពៅ',
  coconut: 'ដូង', banana: 'ចេក', pineapple: 'ម្នាស់', durian: 'ធុរេន',
  papaya: 'ល្ហុង', orange: 'ក្រូច', apple: 'ប៉ោម', mangofruit: 'ផ្លែស្វាយ',
  flowers: 'ផ្កា', lotus: 'ផ្កាឈូក', cake: 'នំ', bread: 'នំប៉័ង',
  ricesack: 'បាវអង្ករ', box: 'ប្រអប់', deliverybox: 'ប្រអប់ដឹកជញ្ជូន', log: 'អុស',
};
export const CARGO_PROPS = new Set([
  'ricesack', 'sack', 'basket', 'box', 'deliverybox', 'shoppingbag', 'chest', 'log', 'bamboo', 'haystack', 'compost',
  'jar', 'bucket', 'pot', 'tray', 'books', 'gift', 'gold', 'gem', 'flowers', 'lotus',
  'vegetables', 'banana', 'coconut', 'pineapple', 'watermelon', 'durian', 'papaya',
  'corn', 'pumpkin', 'apple', 'orange', 'mangofruit', 'chili', 'honey', 'bread', 'cake', 'pizza', 'burger', 'boba', 'egg',
]);
export const canHold = key => Boolean(infoOf(key)?.hand || Object.hasOwn(HELD_TOO, key) || Object.hasOwn(WEARABLE, key) || Object.hasOwn(SHOULDERABLE, key) || Object.hasOwn(HEADABLE, key));
// Mark all 16 core HELD_TOO/WEARABLE/SHOULDERABLE/HEADABLE props as hand-carryable too!
for (const k of [...Object.keys(HELD_TOO), ...Object.keys(WEARABLE), ...Object.keys(SHOULDERABLE), ...Object.keys(HEADABLE)]) {
  if (INFO[k]) INFO[k].hand = true;
}

// Finds the things a text speaks about, in order. Khmer is matched on word edges, so "ទា" is not found inside "ទាំង".
const seg = new Intl.Segmenter('km', { granularity: 'word' }), KH = /[ក-៿]/;
// Browsers and Node cut Khmer differently and glue words they do not know ("ដំបងដេញពស់"), so common words count as an edge too.
const AFTER = /^(?:មួយ|ពីរ|បី|បួន|ប្រាំ|ជាច្រើន|ក្បាល|នេះ|នោះ|ទាំង|របស់|នៃ|មក|ទៅ|ចេញ|ចូល|ឡើង|ចុះ|វិញ|ដែល|និង|ហើយ|រួច|ក៏|នៅ|លើ|ក្នុង|ក្រោម|ក្រៅ|ក្បែរ|ពី|ដោយ|តាម|ជាមួយ|ជា|គឺ|មាន|បាន|កំពុង|ត្រូវ|នឹង|មិន|អត់|ឱ្យ|ឲ្យ|អោយ|ដើរ|រត់|ហើរ|ហោះ|ហែល|លោត|វារ|ដេញ|តាំង|ស៊ី|ខាំ|ទំ|ដេក|ឈរ|អង្គុយ|យំ|លាន់|និយាយ|សួរ|ឆ្លើយ|ប្រាប់|ញ៉ាំ|ផឹក|ទាញ|ដឹក|ផ្ទុក|កាន់|យក|ដាក់|ចាប់|បាញ់|កាប់|វាយ|ការពារ|ប្រយុទ្ធ|លក់|ទិញ|ឃើញ|មើល|ធំ|តូច|ចាស់|ថ្មី|ស្អាត|ដ៏|ពណ៌|យ៉ាង|ភ្លាម|ផង|ទេ|ពេញ|គ្រប់|ឈ្មោះ|រស់|ជួយ|ហាក់|តែ|ដើម្បី|ទូល|លី|ពាក់|ស្ពាយ)(?![្ា-៑])/;
const BEFORE = /(?:យក|ឃើញ|មើល|មាន|កាន់|ទិញ|លក់|ចិញ្ចឹម|បាញ់|កាប់|ចាប់|និង|ជា|នៃ|ដោយ|ពី|ជាមួយ|ឱ្យ|ឲ្យ|អោយ|ដេញ|លើ|ក្រោម|ក្នុង|ក្បែរ|ស៊ី|ញ៉ាំ|ផឹក|ជួយ|ស្តាប់|ឮ|ដាក់|បោះ|លើក|កូន|មេ|ហ្វូង|សត្វ|ដក|ពាក់|ស្លៀក|ជិះ|បើក|ចាក់|ហុច|លាង|រក|ចំពោះ|លេង|វាយ|គោះ|ត្រូវ|តែ|ហើយ|នូវ|អុជ|ប្រើ|រៀប|ចម្អិន|បេះ|ដាំ|ដល់|ទៅ|មក|ក៏|បាន|ស្រឡាញ់|ខ្លាច|រើស|យួរ|ស្ពាយ|ទូល|លី|សែង|ដឹក|ផ្ទុក|សណ្តោង|សណ្ដោង|គ្រវី|ទាញ|ចង|ដោះ|គប់|ពួយ|ជួប|ដូច|គឺ|ថា|រវាង|ឬ|នឹង|សម្លាប់|លួច|ធ្វើ|ផ្ញើ|ជូន|បោក|ទាំង|ដើម|ផ្លែ|គាត់|នាង|គេ|យើង|ខ្មុំ|ខ្ញុំ|លោក)$/;
export function wordEdges(text) {
  const E = new Set([0, text.length]); for (const x of seg.segment(text)) E.add(x.index);
  return { starts: i => E.has(i) || !KH.test(text[i - 1] || '') || BEFORE.test(text.slice(Math.max(0, i - 10), i)), ends: i => E.has(i) || !KH.test(text[i] || '') || AFTER.test(text.slice(i, i + 12)) };
}
const WORDS = Object.entries(CORE_INFO).flatMap(([key, o]) => [...o.km, ...o.en].map(w => [w, key])).sort((a, b) => b[0].length - a[0].length);
// Fast O(n) 2-char prefix-bucketed index across all 4,600+ WORLD_INFO assets (animals, things, weapons)
// Avoids linear scan overhead while enabling automatic detection of every World Pack item in story text!
const WORLD_KM_BUCKETS = new Map();
const WORLD_EN_BUCKETS = new Map();
const _seenWorldPhrase = new Set();
const _addWorldTerm = (bucket, raw, key, isKh) => {
  const s = String(raw || '').trim();
  const base = s.replace(/\s*\([^)]*\)\s*$/, '').trim();
  for (const cand of (base !== s && base.length >= 4 ? [s, base] : [s])) {
    const norm = isKh ? cand : cand.toLowerCase();
    if (norm.length < (isKh ? 3 : 4)) continue;
    if (!isKh && !/^[a-z0-9]/.test(norm)) continue;
    const dedupKey = (isKh ? 'k:' : 'e:') + norm;
    if (_seenWorldPhrase.has(dedupKey)) continue;
    _seenWorldPhrase.add(dedupKey);
    const p = norm.slice(0, 2);
    let arr = bucket.get(p);
    if (!arr) { arr = []; bucket.set(p, arr); }
    arr.push([norm, key]);
  }
};
for (const [key, o] of Object.entries(WORLD_INFO)) {
  if (!o) continue;
  for (const w of o.km || []) _addWorldTerm(WORLD_KM_BUCKETS, w, key, true);
  for (const w of o.en || []) _addWorldTerm(WORLD_EN_BUCKETS, w, key, false);
}
for (const arr of WORLD_KM_BUCKETS.values()) arr.sort((a, b) => b[0].length - a[0].length);
for (const arr of WORLD_EN_BUCKETS.values()) arr.sort((a, b) => b[0].length - a[0].length);

// words that look like a thing but mean something else
const OTHER = /ឈ្មោះ\s*$|(?:ភូមិ|ស្រុក|ឃុំ|ខេត្ត|ក្រុង|កោះ|ភ្នំ|បឹង|ស្ទឹង|ព្រែក|អូរ|ទួល|ឆ្នាំ|ផ្សារ)$/;
const NOT_BEFORE = { palm: /ពណ៌\s*$/, orange: /ពណ៌\s*$/, mangofruit: /ដើម\s*$/, bear: /\b(?:can|cannot|can't|to|not|will|must)\s+$/, fly: /\b(?:can|cannot|can't|to|not|will|birds|i)\s+$/ };
const COUNTED = /^(?:មួយ|ពីរ|បី|បួន|ប្រាំ|នេះ|នោះ|របស់)/; // "គោមួយ": a counted thing, even where the word edge is missed
const NOT_AFTER = { ox: /^(?:រព|យន្ត)/, medicine: /^(?:ជក់|លាប)/, bow: /^ៗ/, duck: /^យក/, pagoda: /^មាន/ };
export function findThings(text) {
  if (!text) return []; let E = null; const taken = new Uint8Array(text.length), low = text.toLowerCase(), hits = [];
  for (const [w, key] of WORDS) {
    const kh = KH.test(w); let i = kh ? text.indexOf(w) : low.indexOf(w);
    while (i >= 0) {
      const b = i + w.length; let ok = !taken[i] && !taken[b - 1];
      if (ok && kh) { E ||= wordEdges(text); ok = (E.starts(i) || (w.length > 4 && E.ends(b)) || (COUNTED.test(text.slice(b)) && /[ក-អ]$|[ាេែោើ]$/.test(text.slice(0, i)) && !text.slice(0, i).endsWith('្'))) && (E.ends(b) || (w.length > 4 && !/[្ា-៑]/.test(text[b]))) && !/[្ា-៑]/.test(text[b] || '') && !OTHER.test(text.slice(Math.max(0, i - 8), i)); }
      else if (ok) ok = !/[a-z]/i.test(text[i - 1] || '') && !/[a-z]/i.test(text[b] || '');
      if (ok && NOT_BEFORE[key]?.test(text.slice(Math.max(0, i - 12), i).toLowerCase())) ok = false;
      if (ok && NOT_AFTER[key]?.test(text.slice(b))) ok = false;
      if (ok) { taken.fill(1, i, b); hits.push([i, key]); }
      i = kh ? text.indexOf(w, i + 1) : low.indexOf(w, i + 1);
    }
  }
  // O(n) prefix-bucket scan over ALL 4,600+ WORLD_INFO items (only fills unmatched spans, never overrides CORE_INFO!)
  for (let i = 0; i < text.length - 1; i++) {
    if (taken[i]) continue;
    const ch = text[i];
    if (KH.test(ch)) {
      const bucket = WORLD_KM_BUCKETS.get(text.slice(i, i + 2));
      if (!bucket) continue;
      for (const [w, key] of bucket) {
        const b = i + w.length;
        if (b > text.length || taken[b - 1] || !text.startsWith(w, i)) continue;
        E ||= wordEdges(text);
        if ((E.starts(i) || w.length > 5) && (E.ends(b) || !/[្ា-៑]/.test(text[b] || '')) && !OTHER.test(text.slice(Math.max(0, i - 8), i))) {
          taken.fill(1, i, b); hits.push([i, key]); break;
        }
      }
    } else if (/[a-z0-9]/i.test(ch) && !/[a-z0-9]/i.test(text[i - 1] || '')) {
      const bucket = WORLD_EN_BUCKETS.get(low.slice(i, i + 2));
      if (!bucket) continue;
      for (const [w, key] of bucket) {
        const b = i + w.length;
        if (b > text.length || taken[b - 1] || !low.startsWith(w, i)) continue;
        if (!/[a-z]/i.test(text[b] || '')) {
          taken.fill(1, i, b); hits.push([i, key]); break;
        }
      }
    }
  }
  return hits.sort((a, b) => a[0] - b[0]);
}
export const thingsIn = text => [...new Set(findThings(text).map(h => h[1]))];
export function syncCustomThing(key, info) {
  if (!key || !key.startsWith('ai_')) return;
  for (let i = WORDS.length - 1; i >= 0; i--) if (WORDS[i][1] === key) WORDS.splice(i, 1);
  if (!info) { delete INFO[key]; return; }
  INFO[key] = info;
  for (const w of [...(info.km || []), ...(info.en || [])]) {
    const s = String(w || '').trim();
    if (s.length >= 2) WORDS.push([KH.test(s) ? s : s.toLowerCase(), key]);
  }
  WORDS.sort((a, b) => b[0].length - a[0].length);
}
