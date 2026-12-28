// Additional multi-realm story plots featuring demons, angels, robots, humans,
// underground worlds, Cambodia landmarks, foreign countries, and sky/heaven/space.
export const WORLD_PLOTS = {
  adventure: `
@crystal_realm!late!away|រក{a}ក្នុងនគរក្រោមដី|find the {a} in the underground realm|wc_d_fire_demon_0|ស្តេចបិសាចភ្លើង|Flame Demon King|m
T នគរក្រោមដី និង{a}|The Underground Realm and the {a}
T {h} {t} និងល្អាងគ្រីស្តាល់|{h} {t} and the Crystal Cavern
T បិសាច{b}នៅក្រោមផែនដី|The {b} Below the Earth
A ត្បូងគ្រីស្តាល់ពន្លឺ=Glow Crystal,មកុដមាសបុរាណ=Ancient Gold Crown,រមូរផែនទីសម្ងាត់=Secret Scroll,កែវវេទមន្ត=Magic Orb,កណ្តឹងនាគរាជ=Naga Bell
B ទ្វារថ្មភ្លើង|Lava Gate|ប្រើទឹកកកទិព្វពន្លត់រនាំងភ្លើង|use frost magic to cool the lava gate
B អណ្តូងងងឹត|Dark Shaft|បំភ្លឺផ្លូវដោយផ្សិតភ្លឺ និងគោមហោះ|light the way with glow mushrooms and lanterns
B បិសាចយាមកំណប់|Treasure Demon|ចែករំលែកត្បូងសន្តិភាព ជំនួសឱ្យការប្រយុទ្ធ|offer the gem of peace instead of fighting
B រថភ្លើងក្រោមដីបាត់ផ្លូវ|Lost Subway|តាមសញ្ញាពន្លឺផ្កាយរហូតដល់ស្ថានីយ|follow the starlight beacons to the station
# wp_u_crystal_dawn|fog|epic|ចូលល្អាងគ្រីស្តាល់|Into the Crystal Cavern|wo_crystal_spire_crystal:.85
n|ក្រោមភ្នំដ៏ជ្រៅ {h} និង {f} រកឃើញល្អាងគ្រីស្តាល់ចែងចាំង។|Deep beneath the mountain {h} and {f} discovered a glowing crystal cavern.|h:walk f:point
h|មើលចុះ! គ្រីស្តាល់នៅទីនេះភ្លឺដូចផ្កាយលើមេឃ!|Look! These crystals shine like stars in the sky!|h:shock!surprised
n|តែផ្លូវទៅរក{a}ត្រូវបានបិទដោយ{b}។|Yet the path to the {a} was blocked by {b}.|f:think!scared
C ក្រោមដីងងឹត តែពន្លឺក្នុងចិត្តមិនដែលរលត់។ សូម{r}។|The underground is dark, yet the light inside never fades. Try to {r}.
J ផែនទីបង្ហាញផ្លូវកាត់ពីប្រាសាទបុរាណចុះទៅក្រោមដី។|The map shows a secret passage from the ancient temple down underground.
K ពួកគេឆ្លងកាត់ទន្លេភ្លើង និងរកឃើញវិមាននាគរាជបាតទន្លេ។|They crossed the lava bridge and found the sunken naga palace.
D សំឡេង {x} លាន់ឮពេញល្អាង ហើយពន្លឺចាប់ផ្តើមរលត់។|{x}'s voice echoed through the cavern as the light began to dim.
# wp_u_lava_neon|clear|tense|ប្រឈមនឹងបិសាចភ្លើង|Facing the Flame Demon|wo_magic_orb_crystal:.8
x|អ្នកណាហ៊ានចូលមកនគរ{b}របស់អញ?|Who dares enter my realm of {b}?|x:angry!angry h:scared!scared
f|យើងមិនមកលួចទេ។ យើងមកជួយសង្គ្រោះពិភពខាងលើ!|We did not come to steal. We came to save the world above!|f:talk
# wp_u_treasury_golden|clear|epic|ពន្លឺសន្តិភាព|Light of Peace|wo_treasure_big_golden:.8
CHANGE
h|យើងសូម{r}!|We will {r}!|h:point!happy
n|{x} ភ្ញាក់ផ្អើល ហើយបើកទ្វារមាសឱ្យពួកគេយក{a}ដោយស្នាមញញឹម។|{x} stood amazed and opened the golden vault with a smile.|x:nod!happy h:cheer!happy
R នគរក្រោមដី និងភូមិលើដីក្លាយជាមិត្តជារៀងរហូត ដោយសារ{a}។|The underground realm and the world above became friends forever thanks to the {a}.
@world_tour!late!away|នាំ{a}ឆ្លងប្រទេស|carry the {a} across the world|wc_h_samurai_cobalt_0|សាមូរ៉ៃរ៉េន|Samurai Ren|m
T ដំណើរជុំវិញពិភពលោក និង{a}|Journey Around the World and the {a}
T ពីអង្គរវត្តទៅតូក្យូ៖ {h} {t}|From Angkor to Tokyo: {h} {t}
T អាថ៌កំបាំង{a}នៅប៉ារីស|Secret of the {a} in Paris
A ផ្កាសាគូរ៉ាមាស=Golden Sakura,កូនសោអេហ្ស៊ីប=Egypt Key,កំណត់ត្រាតារា=Star Journal,ដុំគ្រីស្តាល់ទិព្វ=Sky Crystal,មកុដមាស=Gold Crown
B ព្រិលធ្លាក់ខ្លាំង|Heavy Blizzard|ប្រើគោមហោះ និងសាមគ្គីភាពរកផ្លូវចេញ|follow floating lanterns together to find the way
B ផែនទីបរទេសច្រឡំផ្លូវ|Mixed-Up Map|សួរមិត្តថ្មីនៅប៉ារីស និងជប៉ុនដោយគួរសម|politely ask new friends in Paris and Japan
B យន្តហោះពន្យារពេល|Delayed Flight|ជិះរថភ្លើងល្បឿនលឿនឆ្លងភ្នំ|take the bullet train across the mountains
B ចោរបន្លំត្បូង|Gem Trickster|ផ្ទៀងរូបសញ្ញាអង្គរវត្តលើ{a}|match the Angkor emblem hidden on the {a}
# wp_kh_angkor_dawn|clear|epic|ចេញដំណើរពីអង្គរវត្ត|Departure from Angkor Wat|wo_kh_gate_classic:.8
n|ពីមុខប្រាសាទអង្គរវត្ត {h} និង {f} ចាប់ផ្តើមបេសកកម្មយក{a}ទៅកាន់បរទេស។|Before Angkor Wat, {h} and {f} began a quest carrying the {a} abroad.|h:wave!happy f:walk
h|សួស្តីពិភពលោក! យើងនឹងនាំកេរ្តិ៍ឈ្មោះខ្មែរទៅបង្ហាញគ្រប់ប្រទេស!|Hello, world! We will share Cambodia's spirit everywhere!|h:cheer!happy
n|ប៉ុន្តែបញ្ហាធំក៏លេចឡើងភ្លាម គឺ{b}។|Yet a sudden obstacle stood ahead: {b}.|f:think!scared
C ទោះនៅប្រទេសណាក៏ដោយ ស្នាមញញឹម និងប្រាជ្ញាតែងបើកទ្វារ។ សូម{r}។|In every country, kindness and wisdom open doors. Go and {r}.
J ដល់ប្រទេសជប៉ុន ទៅជួប {x} ក្បែរខ្លោងទ្វារតូរី។|In Japan, meet {x} beside the red torii gate.
K {x} ជួយនាំផ្លូវកាត់ពីតូក្យូ ទៅប៉ារីស និងអេហ្ស៊ីប។|{x} guided them safely from Tokyo to Paris and Egypt.
D ព្រលប់ឈានមកដល់ប៉មអេហ្វែល ហើយពេលវេលាជិតផុតហើយ។|Dusk fell upon the Eiffel Tower, and time was nearly out.
# wp_w_tokyo_neon|clear|happy|ជួបសាមូរ៉ៃនៅតូក្យូ|Meeting the Samurai in Tokyo|wo_torii_classic:.8
x|ស្វាគមន៍មកតូក្យូ! ខ្ញុំរីករាយណាស់ដែលបានជួយមិត្តមកពីកម្ពុជា!|Welcome to Tokyo! I am honored to help friends from Cambodia!|x:sampeah!happy h:sampeah!happy
f|ពន្លឺភ្លើងទីក្រុងនេះស្អាតដូចផ្សាររាត្រីយើងដែរ!|These city lights sparkle just like our night market!|f:shock!happy
# wp_w_paris_golden|clear|epic|ប៉មអេហ្វែលភ្លឺចែងចាំង|Lights of Paris|wo_balloon_air_classic:.8
CHANGE
h|ឥឡូវយើង{r}!|Now let us {r}!|h:point!happy
n|មនុស្សគ្រប់ប្រទេសទះដៃអបអរសាទរ {h} និង {f}។|People from every country cheered for {h} and {f}.|h:cheer!happy f:dance!happy
R ដំណើរជុំវិញពិភពលោកបានបញ្ចប់ ហើយ{a}ក្លាយជាស្ពានមិត្តភាពអន្តរជាតិ។|The journey ended in joy, turning the {a} into a bridge of global friendship.
`,
  folk: `
@heaven_bridge!late!away|សង្គ្រោះ{a}លើស្ពានឥន្ទធនូ|save the {a} on the rainbow bridge|wc_a_apsara_gold_0|ទេពអប្សរមាស|Golden Apsara|f
T ស្ថានសួគ៌ និង{a}|Heaven and the {a}
T {h} {t} លើស្ពានឥន្ទធនូ|{h} {t} on the Rainbow Bridge
T ទេវតា និងបិសាច{b}|Angels and the {b}
A ផ្កាឈូកទិព្វ=Celestial Lotus,ពិណមាសព្រះឥន្ទ្រ=Indra's Golden Harp,ពពកភ្លៀង=Rain Cloud,កែវពន្លឺ=Light Orb,កូនសោស្ថានសួគ៌=Sky Key
B ពពកខ្មៅបិសាច|Shadow Cloud|ចាក់ភ្លេងពិណមាសបណ្តេញភាពងងឹត|play the golden harp to lift the shadow cloud
B បិសាចខ្យល់ព្យុះ|Storm Fiend|រួមចិត្តមេត្តាប្រែបិសាចឱ្យក្លាយជាមិត្ត|share kindness to calm the storm fiend
B ស្ពានឥន្ទធនូប្រេះ|Cracked Rainbow|ដាំផ្កាឈូកទិព្វជួសជុលពណ៌ស្ពាន|plant celestial lotus blossoms to mend the bridge
B យាមទ្វារមាសមិនព្រមបើក|Locked Sky Gate|និយាយពាក្យសច្ចៈដោយភាពស្មោះត្រង់|speak the truth with an honest heart
# wp_s_rainbow_dawn|clear|epic|ឡើងដល់ស្ពានឥន្ទធនូ|Up on the Rainbow Bridge|wo_rainbow_arch_classic:.8
n|លើមេឃខ្ពស់ {h} និង {f} ដើរលើស្ពានឥន្ទធនូទៅកាន់ស្ថានសួគ៌។|High in the sky, {h} and {f} crossed the rainbow bridge toward heaven.|h:walk f:walk
f|ពពកនៅទីនេះទន់ដូចសំឡី មើលទៅឃើញភូមិយើងតូចណាស់!|These clouds look soft as cotton, and our village looks tiny below!|f:shock!happy
n|តែភ្លាមៗនោះ {b} ក៏គ្របដណ្តប់លើ{a}។|Suddenly, {b} covered the {a}.|h:scared!scared
C ទេវតាឈ្នះបិសាចដោយចិត្តមេត្តា មិនមែនកំហឹងទេ។ ចូរ{r}។|Angels overcome darkness with compassion, not anger. Go and {r}.
J ជួប {x} នៅវិមានព្រះឥន្ទ្រលើពពក ដើម្បីទទួលពរជ័យ។|Meet {x} at Indra's palace above the clouds for guidance.
K {x} ជូនកែវពន្លឺ និងបង្រៀនសំនៀងសន្តិភាព។|{x} gifted them a glowing orb and taught the song of peace.
D ព្យុះខ្មៅបក់បោកខ្លាំងឡើងៗ ហើយផ្កាយរលត់ម្តងមួយៗ។|The dark storm grew stronger as stars winked out one by one.
# wp_s_heaven_golden|clear|calm|សួនផ្កាឈូកទេវតា|Celestial Lotus Garden|wo_gold_lotus_golden:.8
x|កូនចៅអើយ! ពន្លឺនៃចិត្តស្មោះត្រង់ខ្លាំងជាងដាវណាទាំងអស់។|Dear ones, a pure heart shines brighter than any sword.|x:talk!happy h:sampeah!happy
# wp_s_cloud_city_golden|clear|epic|ជ័យជម្នះលើពពក|Victory Above the Clouds|wo_sky_lantern_golden:.8
CHANGE
h|ឥឡូវយើង{r}!|Now we {r}!|h:cheer!happy
n|ពន្លឺឥន្ទធនូភ្លឺចិញ្ចាចពេញផ្ទៃមេឃ ហើយទេវតាទាំងអស់សាទរ។|Rainbow light flooded the sky as every angel celebrated.|h:dance!happy f:clap!happy x:cheer!happy
R តាំងពីថ្ងៃនោះមក ភ្លៀងធ្លាក់ទៀងទាត់ ហើយផែនដីនិងស្ថានសួគ៌រស់នៅសុខសាន្ត។|From that day on, rain fell gently and earth and heaven lived in peace.
`,
  comedy: `
@robot_sky!late!away|ជួសជុល{a}ជាមួយមនុស្សយន្ត|fix the {a} with robots|wc_r_nano_cute_0|រ៉ូបូតណាណូ|Nano Bot|m
T មនុស្សយន្តឡប់ៗ និង{a}|Silly Robots and the {a}
T {h} {t} នៅទីក្រុងអនាគត|{h} {t} in the Future City
T ដំណើរផ្សងព្រេង{a}លើអវកាស|Space Adventure for the {a}
A ឡានហោះ=Hover Car,ម៉ាស៊ីនធ្វើនំ=Cake Machine,យានអវកាស=Starship,ដ្រូនជួយកសិកម្ម=Farm Drone,មនុស្សយន្តរាំ=Dancing Bot
B ប្រព័ន្ធច្រឡំប៊ូតុង|Mixed-Up Buttons|ចុចប៊ូតុងបៃតងហើយនិយាយពាក្យគួរសម|press the green button and say please
B មនុស្សយន្តរាំមិនឈប់|Unstoppable Dance|បិទភ្លេងឌីជេរួចច្រៀងបទគេងលក់|pause the DJ beat and hum a lullaby
B ភ្លើងដាច់ពេញស្ថានីយ|Station Blackout|ដោតគូបថាមពលមាសចូលម៉ាស៊ីន|plug the golden energy cube into the core
B បាល់ហោះអណ្តែតពេញបន្ទប់|Floating Balls|បើកម៉ាស៊ីនស្រូបទំនាញតិចៗ|turn on the gentle gravity beam
# wp_w_cyber_neon|clear|funny|ទីក្រុងមនុស្សយន្ត|Robot Metropolis|wo_ufo_classic:.8
n|{h} និង {f} ទៅទស្សនាទីក្រុងអនាគត ហើយជួប {x} ដែលចូលចិត្តរាំ។|{h} and {f} visited the future city and met {x}, who loved dancing.|h:walk x:dance!happy
x|ប៊ីបៗ! សួស្តី! តើចង់ញ៉ាំ{a} ឬចង់ហោះទៅព្រះចន្ទ?|Beep-boop! Welcome! Would you like {a} or a trip to the moon?|x:wave!happy
n|តែស្រាប់តែកើតរឿងអស់សំណើចមួយ គឺ{b}!|Suddenly a hilarious bug broke out: {b}!|h:shock!surprised f:laugh!happy
C បច្ចេកវិទ្យាឆ្លាត តែមនុស្សមានបេះដូងឆ្លាតជាង។ សូម{r}។|Machines are clever, yet human kindness is wiser. Try to {r}.
J ជិះយានអវកាសឡើងទៅស្ថានីយអវកាសដើម្បីយកគ្រឿងបន្លាស់។|Fly up to the space station to grab the golden part.
K {x} បើកយានលឿនដូចរន្ទះ រហូត {f} វិលមុខ។|{x} zoomed so fast that {f} got delightfully dizzy.
D ប៊ូតុងក្រហមលោតភ្លឹបភ្លែត ហើយមនុស្សយន្តទាំងអស់ចាប់ផ្តើមរាំរួមគ្នា!|The red light blinked wildly as every robot started dancing!
# wp_s_space_stn_neon|clear|funny|ស្ថានីយអវកាសឡប់ៗ|Goofy Space Station|wo_reactor_crystal:.8
f|ឈប់រាំសិន {x}! យើងជិតធ្លាក់ចេញពីផ្ទៃព្រះចន្ទហើយ!|Stop dancing, {x}! We are about to bounce off the moon!|f:laugh!happy x:dance!happy
# wp_s_galaxy_neon|clear|happy|ពិធីជប់លៀងកាឡាក់ស៊ី|Galaxy Dance Party|wo_energy_cube_star:.8
CHANGE
h|ចាំមើល! ខ្ញុំ{r}!|Watch this! I will {r}!|h:point!happy
n|គ្រប់យ៉ាងត្រឡប់មកល្អវិញ ហើយពួកគេសើចចុកពោះទាំងអស់គ្នា។|Everything worked again, and everyone laughed until they cried.|h:laugh!happy f:clap!happy x:cheer!happy
R {h} និង {x} ក្លាយជាមិត្តល្អ ហើយនាំ{a}មកជួយភូមិនៅកម្ពុជា។|{h} and {x} became best friends, bringing the {a} home to help Cambodia.
`,
};
