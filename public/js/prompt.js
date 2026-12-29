// The brief given to an AI writer, and the JSON shape it must return. Used by the server and by "copy prompt".
import { PLACES, TIMES, WEATHERS, MOODS, EMOTIONS, PROPS, LOOKS, DOING, ROLES, CUTS } from './catalog.js';
import { AI_HIGHLIGHT_PLACES, AI_HIGHLIGHT_LOOKS, AI_HIGHLIGHT_PROPS } from './world-pack-data.js';

const CORE_PLACES = [...new Set([...Object.keys(PLACES).filter(k => !k.startsWith('wp_')), ...AI_HIGHLIGHT_PLACES])];
const CORE_LOOKS = [...new Set([...LOOKS.filter(k => !k.startsWith('wc_') && !k.startsWith('wcm_')), ...AI_HIGHLIGHT_LOOKS])];
const CORE_PROPS = [...new Set([...PROPS.filter(k => !k.startsWith('wa_') && !k.startsWith('wam_') && !k.startsWith('wo_') && !k.startsWith('wom_')), ...AI_HIGHLIGHT_PROPS])];

const obj = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const str = { type: 'string' }, num = { type: 'number' }, en = v => ({ type: 'string', enum: Array.isArray(v) ? v : Object.keys(v) }), arr = items => ({ type: 'array', items });
export const aiShape = obj({
  title_km: str, title_en: str,
  cast: arr(obj({ role: en(ROLES), name_km: str, name_en: str, gender: en(['m', 'f']), look: en(CORE_LOOKS) })),
  scenes: arr(obj({
    title_km: str, title_en: str, place: en(CORE_PLACES), time: en(TIMES), weather: en(WEATHERS), mood: en(MOODS), cut: en(CUTS),
    actors: arr(obj({ role: en(ROLES), x: num })), props: arr(obj({ name: en(CORE_PROPS), x: num })), growth_start: num, growth_end: num,
    beats: arr(obj({ who: en(['n', ...ROLES]), km: str, en: str, actions: arr(obj({ role: en(ROLES), action: en(DOING), move_to: { anyOf: [num, { type: 'null' }] }, emotion: en(EMOTIONS) })) })),
  })),
});

export function storyPrompt({ idea, scenes = 10, previous }) {
  const past = previous && `
This is the NEXT CHAPTER of an existing story. Keep the same cast and carry on from the last scene.
Title: ${previous.title.km}
Cast: ${Object.entries(previous.cast).map(([r, c]) => `${r} = ${c.name.km} (${c.name.en}, ${c.look})`).join('; ')}
Scenes so far (do not repeat any of them):
${previous.scenes.map((s, i) => `${i + 1}. ${s.title.km} [${s.place}, ${s.time}]`).join('\n')}
Last lines: ${previous.scenes.at(-1).beats.filter(b => b.km).slice(-3).map(b => b.km).join(' / ')}
`;
  return `Write a complete story for a 2D animated film in Khmer, with an English version of every line.

Idea: ${idea || 'Choose a warm, surprising story set in Cambodia.'}
${past || ''}
Requirements
- Exactly ${scenes} scenes, 5 to 6 beats each, so the film runs longer than three minutes.
- One connected plot: each scene must be caused by the one before it. Opening, problem, attempts, crisis, resolution.
- No two scenes may share the same place and time of day back to back, and no scene or line may be repeated.
- Start a new scene on the very line where the story moves to another place or time, so the picture always matches the words. cut says how it begins: cut = the same moment goes on in a new place, fade = some time has passed, wipe = meanwhile somewhere else, iris = the first scene, a new day or a new part.
- One action per beat, in one short sentence. The film changes the picture on every beat, so never put two actions in the same beat.
- Natural spoken Khmer, 25 to 70 characters per line, ending with ។ ! or ?. Do not mix English into the Khmer. Use authentic Cambodian speech particles where natural (ចាស, បាទ, អើយ, ណា, មែនតើ, អុញ, ហ្អេ៎) instead of stiff literal translation.
- Lifelike storytelling details: make every scene feel physically real! Include concrete micro-actions (wiping sweat, handing a basket, stirring a hot pot, opening an umbrella, stepping carefully across a bridge, glancing nervously at the door) and subtle Cambodian sensory cues (morning mist, smell of warm rice, rain on red earth, soft lamplight, rooster crow, bustling market) inside short vivid beats.
- Dynamic emotion arcs: vary emotions naturally across beats inside each scene (e.g. calm -> curious -> surprised/worried -> relieved/happy) instead of keeping every actor on neutral or happy.
- Family friendly. Avoid health cures, guaranteed farm yields, politics and real people.
- Show what the words speak about: whenever a line names an animal, a tool, food or any other thing that is in the props list, put it in props of that scene (at most 4). An animal that talks is a person of the cast with the look of that animal (lion, elephant, crocodile, turtle, crow...), not a prop. Weapons may appear in folk tales and history, without blood or cruelty.
- Use real objects and vehicles when the plot needs them. Someone who travels uses motorbike, bicycle, car, tuktuk, truck, tractor, oxcart or row: give the driver that action with move_to 0, and everyone who travels along the action "ride" in the same beat. They stay on the vehicle while they talk; any other action gets them off. Vehicles belong outdoors (road, town, bridge, village, field); row belongs to river.
- Every beat needs at least one action that fits what is being said. If the line says someone waters plants, use "water".

Roles: h = hero, f = friend, e = elder, and x, a, b, c, d, g, k for everybody else. h is required. Give every person who appears in the story a role of their own (3 to 8 people is good): old men and women, parents, men, women, boys, girls, neighbours, angels (wc_a_*), demons (wc_d_*), robots (wc_r_*), or world cultures (wc_h_*). Nobody may be mentioned as present without being in actors. At most 5 actors in one scene. Choose a different look for each: kid and kidf are small children, man, man2, woman, woman2, father, mother adults, grandpa, grandpa2, grandma, grandma2 old people. Places span underground (wp_u_*), Cambodia landmarks (wp_kh_*), foreign countries (wp_w_*), and sky/heaven/space (wp_s_*). "n" is the narrator.
x positions run from -1 (left) to 1 (right). Start an actor at -1.3 or 1.3 to make them enter, then use move_to. move_to is null when the actor stays. Keep actors at least 0.35 apart.
growth_start and growth_end (0 to 1) show how grown the plants are in "garden" and "field".

Return only JSON matching this JSON Schema:
${JSON.stringify(aiShape)}`;
}
