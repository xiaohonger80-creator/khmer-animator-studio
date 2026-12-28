// Non-destructive installer that wires all 3,000 new World Pack assets across:
//   places.js (SETS, INDOOR), rig.js (LOOK, inHand), paste.js (LOOK_KM),
//   cuts.js (PLACE, ROOM, DOOR), staging.js (INSIDE)
import { SETS, INDOOR, PROP } from './places.js';
import { LOOK, inHand } from './rig.js';
import { LOOK_KM } from './paste.js';
import { PLACE, ROOM, DOOR } from './cuts.js';
import { INSIDE } from './staging.js';
import { WORLD_PLACES_LIST } from './world-pack-data.js';
import { registerWorldPlaces } from './world-pack-places.js';
import { registerWorldChars } from './world-pack-chars.js';
import { registerWorldProps } from './world-pack-props.js';

const EXTRA_PLACE_PATTERNS = [
  [/អង្គរវត្ត|angkor wat/i, 'wp_kh_angkor_dawn'],
  [/បាយ័ន|bayon/i, 'wp_kh_bayon_dawn'],
  [/តាព្រហ្ម|ta prohm/i, 'wp_kh_taprohm_dawn'],
  [/ព្រះវិហារ(?!បុរី)|preah vihear/i, 'wp_kh_preahvihear_dawn'],
  [/កោះរ៉ុង|koh rong/i, 'wp_kh_kohrong_dawn'],
  [/ទន្លេសាប|tonle sap/i, 'wp_kh_tonlesap_dawn'],
  [/ភ្នំបូកគោ|bokor/i, 'wp_kh_bokor_dawn'],
  [/ភ្នំគូលែន|kulen/i, 'wp_kh_kulen_dawn'],
  [/វិមានឯករាជ្យ|independence monument/i, 'wp_kh_indep_dawn'],
  [/វត្តភ្នំ|wat phnom/i, 'wp_kh_watphnom_dawn'],
  [/ឆ្នេរកែប|កែប|\bkep\b/i, 'wp_kh_kep_dawn'],
  [/ម្រេចកំពត|kampot/i, 'wp_kh_kampot_dawn'],
  [/ផាប់ស្ទ្រីត|pub street/i, 'wp_kh_pubstreet_neon'],
  [/រថភ្លើងក្រោមដី|subway|metro/i, 'wp_u_subway_neon'],
  [/ល្អាងគ្រីស្តាល់|crystal cave|crystal cavern/i, 'wp_u_crystal_dawn'],
  [/នរក|ភ្លើងឡាវ៉ា|underworld|lava cave/i, 'wp_u_lava_dawn'],
  [/បាតសមុទ្រ|នគរមច្ឆា|atlantis|underwater/i, 'wp_u_atlantis_dawn'],
  [/រូងទឹកកក|ice cave/i, 'wp_u_ice_cave_dawn'],
  [/តូក្យូ|\btokyo\b/i, 'wp_w_tokyo_neon'],
  [/ក្យូតូ|សាគូរ៉ា|kyoto|sakura/i, 'wp_w_kyoto_dawn'],
  [/ភ្នំហ្វូជី|fuji/i, 'wp_w_fuji_dawn'],
  [/សេអ៊ូល|កូរ៉េ|seoul|korea/i, 'wp_w_seoul_dawn'],
  [/មហាកំផែង|great wall/i, 'wp_w_greatwall_dawn'],
  [/ប៉ារីស|អេហ្វែល|paris|eiffel/i, 'wp_w_paris_dawn'],
  [/ឡុងដ៍|ប៊ីកបេន|london|big ben/i, 'wp_w_london_dawn'],
  [/វេនីស|venice/i, 'wp_w_venice_dawn'],
  [/រ៉ូម|colosseum|rome/i, 'wp_w_rome_dawn'],
  [/ញូវយ៉ក|new york|\bnyc\b/i, 'wp_w_nyc_neon'],
  [/ពីរ៉ាមីត|អេហ្ស៊ីប|egypt|pyramid/i, 'wp_w_egypt_dawn'],
  [/សាន់តូរីនី|ក្រិក|santorini|greece/i, 'wp_w_santorini_dawn'],
  [/អូរ៉ូរ៉ា|អ៊ីស្លង់|aurora|iceland/i, 'wp_w_aurora_neon'],
  [/ស្ថានសួគ៌|heaven/i, 'wp_s_heaven_dawn'],
  [/ព្រះឥន្ទ្រ|indra palace/i, 'wp_s_indra_dawn'],
  [/ស្ពានឥន្ទធនូ|rainbow bridge/i, 'wp_s_rainbow_dawn'],
  [/ទីក្រុងលើពពក|cloud city/i, 'wp_s_cloud_city_dawn'],
  [/កោះហោះ|floating island/i, 'wp_s_float_isl_dawn'],
  [/ស្ថានីយអវកាស|space station/i, 'wp_s_space_stn_dawn'],
  [/ព្រះចន្ទ|moon surface|\blunar\b/i, 'wp_s_moon_neon'],
  [/ភពអង្គារ|\bmars\b/i, 'wp_s_mars_dawn'],
  [/កាឡាក់ស៊ី|galaxy|nebula/i, 'wp_s_galaxy_neon'],
];

let installed = false;
export function installWorldPack() {
  if (installed) return;
  installed = true;

  registerWorldPlaces(SETS, INDOOR);
  registerWorldChars(LOOK, LOOK_KM);
  registerWorldProps(PROP, inHand);

  // Add underground & space indoor places into cuts.js and staging.js
  for (const p of WORLD_PLACES_LIST) {
    if (p.indoor) {
      ROOM.add(p.key);
      INSIDE.add(p.key);
      DOOR[p.key] = p.realm === 'underground' ? 'wp_kh_angkor_dawn' : 'wp_s_cloud_city_dawn';
    }
  }
  // Insert specific new place detectors right before generic village/road fallbacks
  const insertAt = Math.max(0, PLACE.length - 3);
  PLACE.splice(insertAt, 0, ...EXTRA_PLACE_PATTERNS);
}
