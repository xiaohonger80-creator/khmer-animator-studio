// Builds, extends, imports and checks stories.
import { GENRES, ARCS } from './stories.js';
import { newStory, nextPart, plotsLeft, hasPlots } from './newstory.js';
import { RIDES } from './vehicles.js';
import { INDOOR } from './places.js';
import { PLACES, TIMES, WEATHERS, MOODS, EMOTIONS, PROPS, LOOKS, ACTIONS, DOING, ROLES, CUTS, VIEWS } from './catalog.js';
import { rng } from './rng.js';
export { rng };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let uid = 0;
const newId = p => `${p}${Date.now().toString(36)}${(uid++).toString(36)}`;

function parseAct(s) {
  const m = /^([hfex]):([a-z_]+)(?:>(-?[\d.]+))?(?:>([a-z_]+))?(?:!([a-z_]+))?$/.exec(s);
  if (!m || !ACTIONS[m[2]] || (m[4] && !ACTIONS[m[4]]) || (m[5] && !EMOTIONS.includes(m[5]))) throw new Error('bad action: ' + s);
  const a = { role: m[1], action: m[2] };
  if (m[3] !== undefined) a.to = +m[3];
  if (m[4]) a.then = m[4];
  if (m[5]) a.emo = m[5];
  return a;
}
const pairs = s => (s || '').trim().split(/\s+/).filter(Boolean).map(p => { const [k, v] = p.split(':'); return [k, +v]; });

export function parseScenes(text) {
  const scenes = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line[0] === '#') {
      const c = line.slice(1).split('|').map(x => x.trim());
      if (!PLACES[c[1]] || !TIMES[c[2]] || !WEATHERS[c[3]] || !MOODS[c[4]]) throw new Error('bad scene: ' + line);
      scenes.push({
        key: c[0], place: c[1], time: c[2], weather: c[3], mood: c[4], title: { km: c[5], en: c[6] },
        actors: pairs(c[7]).map(([role, x]) => ({ role, x })),
        props: pairs(c[8]).map(([name, x]) => { if (!PROPS.includes(name)) throw new Error('bad prop ' + name); return { name, x }; }),
        grow: c[9] ? c[9].split('>').map(Number) : [0.5, 0.5], beats: [],
      });
    } else {
      const c = line.split('|');
      const acts = (c[3] || '').trim().split(/\s+/).filter(Boolean).map(parseAct);
      if (c[0] === '-') scenes.at(-1).beats.push({ who: '-', dur: +c[1], km: '', en: '', acts });
      else scenes.at(-1).beats.push({ who: c[0], km: c[1], en: c[2], acts });
    }
  }
  return scenes;
}

const elderWord = look => ({ grandma: 'យាយ', father: 'ពុក', mother: 'ម៉ែ' }[look] || 'តា');
// Replace {h} style tokens with the chosen names.
function fill(s, cast, lang) {
  return s.replace(/\{(yh|yf|ep|h|f|e|x)\}/g, (_, k) => {
    if (k === 'ep') return elderWord(cast.e?.look);
    if (k[0] === 'y') return cast[k[1]].gender === 'f' ? 'ចាស' : 'បាទ';
    return cast[k] ? cast[k].name[lang] : '';
  });
}
function realise(scenes, cast, chapter) {
  return scenes.map(s => ({
    ...s, id: newId('s'), chapter,
    title: { km: fill(s.title.km, cast, 'km'), en: fill(s.title.en, cast, 'en') },
    beats: s.beats.map(b => ({ ...b, id: newId('b'), km: fill(b.km, cast, 'km'), en: fill(b.en, cast, 'en') })),
  }));
}

const swapLook = (look, gender) => ({
  f: { farmer: 'girl', boy: 'girl', sporty: 'sportyf' }, m: { girl: 'farmer', girl2: 'boy', sportyf: 'sporty' },
}[gender][look] || look);

export function defaultCast(genre) {
  const out = {};
  for (const [role, [km, en, gender, look]] of Object.entries(GENRES[genre].cast)) out[role] = { name: { km, en }, gender, look };
  return out;
}

export function buildStory({ genre, cast: edits = {}, arcs = 0, seed = 1 }) {
  const g = GENRES[genre];
  const cast = defaultCast(genre);
  for (const r of Object.keys(edits)) {
    if (!cast[r]) continue;
    if (edits[r].km) cast[r].name.km = edits[r].km;
    if (edits[r].en) cast[r].name.en = edits[r].en;
    if (edits[r].gender && edits[r].gender !== cast[r].gender) {
      cast[r].gender = edits[r].gender;
      cast[r].look = swapLook(cast[r].look, edits[r].gender);
    }
  }
  const story = {
    v: 1, id: newId('p'), genre, seed, title: { km: g.title[0], en: g.title[1] }, cast, usedArcs: [],
    chapters: [{ km: g.title[0], en: g.title[1] }], scenes: realise(parseScenes(g.text), cast, 0),
  };
  return arcs ? extendStory(story, arcs) : story;
}

// A new story of this genre, different from everything `memory` has seen.
export function createStory({ genre, cast: edits, arcs, memory, rand, worldMix = false }) {
  if (!hasPlots(genre)) return buildStory({ genre, cast: edits, arcs, seed: Math.floor((rand || Math.random)() * 1e6) + 1 });
  const { parts, plan } = newStory({ genre, edits, arcs, memory, rand, worldMix }); let s = null; for (const p of parts) s = importAi(p, s);
  return { ...s, genre, plan, seed: Math.floor((rand || Math.random)() * 1e6) + 1 };
}

export const arcsLeft = (story, opts) => story.plan ? plotsLeft(story, opts) : hasPlots(story.genre) ? 0 : story.cast.h && story.cast.f && story.cast.e
  ? Object.keys(ARCS).filter(k => !story.usedArcs.includes(k)).length : 0;

// Adds new chapters after the last scene. Plotted genres stay strictly inside their own genre and conflict;
// when nothing suitable is left, the story is returned unchanged instead of appending unrelated arcs.
export function extendStory(story, count, memory, { worldMix = false } = {}) {
  if (story.plan) { const next = nextPart(story, { memory, worldMix }); return next ? { ...importAi(next.raw, story), plan: next.plan } : story; }
  if (hasPlots(story.genre)) return story;
  const out = { ...story, usedArcs: [...story.usedArcs], chapters: [...story.chapters], scenes: [...story.scenes] };
  const rand = rng(story.seed * 31 + out.usedArcs.length);
  for (let i = 0; i < count; i++) {
    const last = out.scenes.at(-1);
    let pool = Object.keys(ARCS).filter(k => !out.usedArcs.includes(k));
    if (!pool.length) break;
    const smooth = pool.filter(k => parseScenes(ARCS[k].text)[0].place !== last.place);
    if (smooth.length) pool = smooth;
    const key = pool[Math.floor(rand() * pool.length)];
    out.usedArcs.push(key);
    out.chapters.push({ km: ARCS[key].title[0], en: ARCS[key].title[1], ep: lastEp(story) });
    out.scenes.push(...realise(parseScenes(ARCS[key].text), out.cast, out.chapters.length - 1));
  }
  return out;
}

// Episodes: every chapter belongs to one. Each episode is its own film, all in one connected story.
export const lastEp = story => Math.max(1, ...story.chapters.map(c => c.ep || 1));
// Moves the chapters added since `from` into a new episode.
export function asEpisode(story, from) { const n = lastEp(story) + 1; return { ...story, chapters: story.chapters.map((c, i) => i >= from ? { ...c, ep: n } : c) }; }
// What is shown, voiced and exported: one episode, or everything when ep is 0.
export function episodeView(story, ep) {
  const total = lastEp(story); if (!ep || total < 2) return story;
  const scenes = story.scenes.filter(s => (story.chapters[s.chapter]?.ep || 1) === ep); if (!scenes.length) return story;
  return { ...story, scenes, episode: { n: ep, total, title: story.chapters.find(c => (c.ep || 1) === ep) } };
}

// Story continuity: repeated scenes, repeated lines, missing actors, back-to-back identical settings.
export function checkStory(story) {
  const problems = [], seen = new Map(), lines = new Map();
  story.scenes.forEach((s, i) => {
    const sig = [s.place, s.time, s.weather, s.title.km].join('|');
    if (seen.has(sig) && !s.cut) problems.push(`ឈុត ${i + 1} ដូចឈុត ${seen.get(sig) + 1}`);
    seen.set(sig, i);
    const prev = story.scenes[i - 1];
    if (prev && !s.cut && prev.place === s.place && prev.time === s.time && prev.weather === s.weather) problems.push(`ឈុត ${i} និង ${i + 1} មានទីកន្លែង និងពេលវេលាដូចគ្នា`);
    for (const b of s.beats) {
      if (b.km) {
        if (lines.has(b.km)) problems.push(`ឈុត ${i + 1} មានប្រយោគដដែលនឹងឈុត ${lines.get(b.km) + 1}`);
        lines.set(b.km, i);
      }
      if (ROLES.includes(b.who) && !s.actors.some(a => a.role === b.who)) problems.push(`ឈុត ${i + 1}៖ អ្នកនិយាយមិននៅក្នុងឈុត`);
    }
  });
  return problems;
}

const pick = (v, set, d) => (Array.isArray(set) ? set.includes(v) : Object.hasOwn(set, v)) ? v : d;
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const num = (v, d, a, b) => Number.isFinite(+v) && v !== null && v !== '' ? clamp(+v, a, b) : d;
const validAction = a => Boolean(ACTIONS[a]) || (/^(?:hold|wear|shoulder|head):[a-z0-9_]+$/.test(a || '') && PROPS.includes(a.split(':')[1]));

// what the camera should know about a line
const extras = b => ({ ...(b.join ? { join: true } : {}), ...(Object.hasOwn(VIEWS, b.view || '') ? { view: b.view } : {}), ...(PROPS.includes(b.prop) ? { prop: b.prop } : {}), ...(b.scenic ? { scenic: true } : {}) });

const KHMER_PLACE_ALIASES = new Map([
  ...Object.entries(PLACES).map(([k, km]) => [String(km).trim(), k]),
  ['ផ្សារ', 'market'], ['វាលស្រែ', 'field'], ['ទន្លេ', 'river'], ['មាត់ទន្លេ', 'river'], ['ភូមិ', 'village'],
  ['ព្រៃ', 'forest'], ['ភ្នំ', 'mountain'], ['វត្ត', 'ruins'], ['ប្រាសាទ', 'ruins'], ['ផ្ទះ', 'home'],
  ['ផ្ទះបាយ', 'kitchen'], ['សាលា', 'school'], ['ថ្នាក់រៀន', 'classroom'], ['បណ្ណាល័យ', 'library'],
  ['បន្ទប់គេង', 'bedroom'], ['វាំង', 'palace'], ['រាជវាំង', 'palace'], ['ក្នុងវាំង', 'palace_hall'],
  ['រោងការ', 'khmer_wedding'], ['រោងការខ្មែរ', 'khmer_wedding'], ['មន្ទីរពេទ្យ', 'hospital'],
  ['សួន', 'garden'], ['សួនដំណាំ', 'garden'], ['សួនច្បារ', 'park'], ['ស្ពាន', 'bridge'],
  ['រូងភ្នំ', 'cave'], ['ល្អាង', 'cave'], ['ផ្លូវ', 'road'], ['បឹង', 'lake'], ['ទីក្រុង', 'city'],
  ['ហាងកាហ្វេ', 'cafe'], ['ការិយាល័យ', 'office'], ['ផ្សារទំនើប', 'mall'], ['ភោជនីយដ្ឋាន', 'restaurant'],
  ['ពិធីបុណ្យ', 'festival'], ['កោះពេជ្រ', 'koh_pich'], ['ភ្នំភ្លើង', 'volcano'], ['សមរភូមិ', 'battlefield'],
  ['វាលផ្នូរ', 'cemetery'], ['ផ្នូរ', 'crypt'], ['ផ្ទះចាស់', 'haunted'], ['ទីធ្លា', 'village'],
]);
const KHMER_ACTION_ALIASES = new Map([
  ...Object.entries(DOING).map(([k, km]) => [String(km).trim(), k]),
  ['ដើរ', 'walk'], ['រត់', 'run'], ['និយាយ', 'talk'], ['សំពះ', 'sampeah'], ['យំ', 'cry'], ['សើច', 'laugh'],
  ['ខឹង', 'angry'], ['ភ័យ', 'scared'], ['ភ្ញាក់', 'shock'], ['ដួល', 'trip_fall'], ['ដួលផ្ងារ', 'trip_fall'],
  ['ឱប', 'hug'], ['ចាប់ដៃ', 'handshake'], ['រាំ', 'dance'], ['គេង', 'sleep'], ['ដេក', 'sleep'],
  ['អង្គុយ', 'sit'], ['លុតជង្គង់', 'kneel'], ['លោត', 'jump'], ['សរសេរ', 'write'], ['អាន', 'read'],
  ['ដាំ', 'plant'], ['ចម្អិន', 'cook'], ['ធ្វើម្ហូប', 'cook'], ['ញ៉ាំ', 'eat'], ['ផឹក', 'drink'],
  ['អុំទូក', 'row'], ['កាប់ដាវ', 'sword'], ['ដាវ', 'sword'], ['បាញ់ធ្នូ', 'bow'], ['ធ្នូ', 'bow'],
  ['ខែល', 'shield'], ['លំពែង', 'spear'], ['ពូថៅ', 'axe'], ['លួចមើល', 'door_peek'],
  ['លាក់ខ្លួន', 'hide_behind'], ['លាក់', 'hide_behind'], ['សូត្រមន្ត', 'cast_spell'],
  ['ឱនគោរព', 'bow_respect'], ['គោរព', 'bow_respect'], ['ចាក់ទឹក', 'pour_water'],
  ['លួងលោម', 'comfort_pat'], ['ទះ', 'slap'], ['ហោះ', 'fly'], ['ជីក', 'dig'], ['បោស', 'sweep'],
  ['ទះដៃ', 'clap'], ['ស្រែកអបអរ', 'cheer'], ['អបអរ', 'cheer'], ['ចង្អុល', 'point'], ['គិត', 'think'],
  ['ងក់ក្បាល', 'nod'], ['បក់ដៃ', 'wave'], ['កាន់', 'carry'], ['ហុច', 'give'], ['ឱ្យ', 'give'],
  ['លី', 'carry'], ['ទូល', 'carry'], ['រែក', 'carry'], ['ស្រោចទឹក', 'water'], ['កាន់ចង្កៀង', 'lantern'],
]);
export function resolvePlaceKey(v) {
  const s = String(v ?? '').trim();
  if (Object.hasOwn(PLACES, s)) return { key: s, mapped: false };
  const lo = s.toLowerCase();
  if (Object.hasOwn(PLACES, lo)) return { key: lo, mapped: true };
  if (KHMER_PLACE_ALIASES.has(s)) return { key: KHMER_PLACE_ALIASES.get(s), mapped: true };
  for (const [kw, key] of KHMER_PLACE_ALIASES) if (kw.length >= 2 && s.includes(kw)) return { key, mapped: true };
  return { key: null, mapped: false };
}
export function resolveActionKey(v) {
  const s = String(v ?? '').trim();
  if (validAction(s)) return { key: s, mapped: false };
  const lo = s.toLowerCase();
  if (validAction(lo)) return { key: lo, mapped: true };
  if (KHMER_ACTION_ALIASES.has(s)) return { key: KHMER_ACTION_ALIASES.get(s), mapped: true };
  for (const [kw, key] of KHMER_ACTION_ALIASES) if (kw.length >= 2 && s.includes(kw)) return { key, mapped: true };
  return { key: null, mapped: false };
}

// Turns AI output (see aiShape in prompt.js) or an opened project into a safe story.
// Maps common Khmer place/action words automatically and records warnings for every unknown/replaced/dropped value.
export function importAi(raw, base) {
  const scenesIn = Array.isArray(raw?.scenes) ? raw.scenes : [];
  if (!scenesIn.length) throw new Error('JSON មិនមាន scenes');
  const warnings = [];
  const cast = base ? structuredClone(base.cast) : {};
  {
    const inCast = Array.isArray(raw.cast) ? raw.cast : [];
    for (const c of inCast) {
      if (!ROLES.includes(c.role)) {
        warnings.push({ scene: 0, field: 'cast.role', original: String(c.role ?? ''), replacement: 'skipped (max 10 roles: ' + ROLES.join(',') + ')' });
        continue;
      }
      if (base?.cast[c.role]) continue; // a later episode may add people, never change them
      const gender = c.gender === 'f' ? 'f' : 'm';
      const fallbackLook = gender === 'f' ? 'girl' : 'boy';
      const look = pick(c.look, LOOKS, fallbackLook);
      if (c.look && !LOOKS.includes(c.look)) {
        warnings.push({ scene: 0, field: `cast.${c.role}.look`, original: String(c.look), replacement: look });
      }
      cast[c.role] = { name: { km: str(c.name_km, 40) || 'តួអង្គ', en: str(c.name_en, 40) || 'Character' }, gender, look };
    }
    if (!cast.h) throw new Error('JSON មិនមានតួឯក (role h)');
  }
  const chapter = base ? base.chapters.length : 0;
  if (scenesIn.length > 600) warnings.push({ scene: 0, field: 'scenes', original: String(scenesIn.length), replacement: 'kept 600 (dropped ' + (scenesIn.length - 600) + ')' });
  const scenes = scenesIn.slice(0, 600).map((s, i) => {
    const scNo = i + 1;
    let actors = (s.actors || []).filter(a => cast[a.role]).map((a, k) => ({ role: a.role, x: num(a.x, -0.3 + k * 0.4, -1.8, 1.8) }));
    const rawBeats = s.beats || [];
    if (rawBeats.length > 120) warnings.push({ scene: scNo, field: 'beats', original: String(rawBeats.length), replacement: 'kept 120 (dropped ' + (rawBeats.length - 120) + ')' });
    const beats = rawBeats.slice(0, 120).map(b => {
      const whoOk = b.who === 'n' || Boolean(cast[b.who]);
      const who = whoOk ? b.who : 'n';
      if (!whoOk && b.who !== undefined) warnings.push({ scene: scNo, field: 'beat.who', original: String(b.who), replacement: 'n' });
      const acts = (b.actions || []).filter(a => cast[a.role]).map(a => {
        const resAct = resolveActionKey(a.action);
        const action = resAct.key || 'idle';
        if (!resAct.key && a.action !== undefined && String(a.action).trim() !== '') {
          warnings.push({ scene: scNo, field: 'action', original: String(a.action), replacement: 'idle' });
        }
        const o = { role: a.role, action };
        if (a.move_to !== null && a.move_to !== undefined) o.to = num(a.move_to, 0, -1.8, 1.8);
        if (EMOTIONS.includes(a.emotion) && a.emotion !== 'neutral') o.emo = a.emotion;
        else if (a.emotion && a.emotion !== 'neutral') warnings.push({ scene: scNo, field: 'emotion', original: String(a.emotion), replacement: 'neutral' });
        return o;
      });
      return { id: newId('b'), who, km: str(b.km, 400), en: str(b.en, 400), ...extras(b), acts };
    }).filter(b => b.km || b.en);
    for (const b of beats) for (const r of [b.who, ...b.acts.map(a => a.role)]) {
      if (cast[r] && !actors.some(a => a.role === r)) actors.push({ role: r, x: clamp(-0.4 + actors.length * 0.4, -1, 1) });
    }
    const resPlace = resolvePlaceKey(s.place);
    let place = resPlace.key || 'village';
    if (!resPlace.key && s.place !== undefined && String(s.place).trim() !== '') {
      warnings.push({ scene: scNo, field: 'place', original: String(s.place), replacement: 'village' });
    }
    const acted = beats.flatMap(b => b.acts.map(a => a.action));
    if (INDOOR.has(place) && acted.some(a => a !== 'row' && RIDES[a])) place = 'road';
    if (INDOOR.has(place) && acted.includes('row')) place = 'river';
    const time = pick(s.time, TIMES, 'day');
    if (s.time && !Object.hasOwn(TIMES, s.time)) warnings.push({ scene: scNo, field: 'time', original: String(s.time), replacement: time });
    const weather = pick(s.weather, WEATHERS, 'clear');
    if (s.weather && !Object.hasOwn(WEATHERS, s.weather)) warnings.push({ scene: scNo, field: 'weather', original: String(s.weather), replacement: weather });
    const mood = pick(s.mood, MOODS, 'calm');
    if (s.mood && !Object.hasOwn(MOODS, s.mood)) warnings.push({ scene: scNo, field: 'mood', original: String(s.mood), replacement: mood });
    const rawProps = s.props || [];
    const validProps = rawProps.filter(p => PROPS.includes(p.name));
    if (validProps.length < rawProps.length) {
      for (const badP of rawProps.filter(p => !PROPS.includes(p.name))) warnings.push({ scene: scNo, field: 'prop', original: String(badP?.name ?? badP), replacement: 'skipped' });
    }
    if (validProps.length > 4) warnings.push({ scene: scNo, field: 'props', original: String(validProps.length), replacement: 'kept 4 (dropped ' + (validProps.length - 4) + ')' });
    return {
      id: newId('s'), key: 'ai' + i, chapter, place, time,
      weather, mood,
      title: { km: str(s.title_km, 80), en: str(s.title_en, 80) }, actors, ...(Object.hasOwn(CUTS, s.cut || '') ? { cut: s.cut } : {}), ...(s.label ? { label: true } : {}),
      props: validProps.slice(0, 4).map(p => ({ name: p.name, x: num(p.x, 0.7, -1, 1) })),
      grow: [num(s.growth_start, 0.5, 0, 1), num(s.growth_end, 0.5, 0, 1)], beats,
    };
  }).filter(s => s.beats.length);
  if (!scenes.length) throw new Error('JSON មិនមានប្រយោគនិយាយ');
  const title = { km: str(raw.title_km, 80) || 'រឿងថ្មី', en: str(raw.title_en, 80) };
  const result = base
    ? { ...base, cast, chapters: [...base.chapters, { ...title, ep: lastEp(base) }], scenes: [...base.scenes, ...scenes] }
    : { v: 1, id: newId('p'), genre: 'ai', seed: 7, title, cast, usedArcs: [], chapters: [title], scenes };
  if (warnings.length) result.importWarnings = warnings;
  return result;
}

// Validates a saved project file by passing it through the same gate as AI output.
export function openProject(p) {
  if (p?.v !== 1 || !p.cast || !Array.isArray(p.scenes)) throw new Error('ឯកសារនេះមិនមែនជាគម្រោងរបស់ Studio ទេ');
  const ai = {
    title_km: p.title?.km, title_en: p.title?.en,
    cast: Object.entries(p.cast).map(([role, c]) => ({ role, name_km: c.name?.km, name_en: c.name?.en, gender: c.gender, look: c.look })),
    scenes: p.scenes.slice(0, 40),
  };
  const clean = importAi({ ...ai, scenes: [{ beats: [{ who: 'n', km: '-' }] }] });
  clean.genre = GENRES[p.genre] ? p.genre : 'ai';
  clean.seed = num(p.seed, 1, 0, 1e9) | 0;
  if (p.plan && Array.isArray(p.plan.used)) clean.plan = { v: { km: str(p.plan.v?.km, 40), en: str(p.plan.v?.en, 40) }, used: p.plan.used.slice(0, 500).map(x => str(x, 80)) };
  clean.usedArcs = (p.usedArcs || []).filter(k => ARCS[k]);
  clean.chapters = (p.chapters || []).slice(0, 200).map(c => ({ km: str(c.km, 80), en: str(c.en, 80), ep: num(c.ep, 1, 1, 99) | 0 }));
  if (!clean.chapters.length) clean.chapters = [clean.title];
  clean.scenes = p.scenes.slice(0, 600).map(s => {
    const one = importAi({
      ...ai, scenes: [{
        title_km: s.title?.km, title_en: s.title?.en, place: s.place, time: s.time, weather: s.weather, mood: s.mood, cut: s.cut, label: s.label, actors: s.actors, props: s.props,
        growth_start: s.grow?.[0], growth_end: s.grow?.[1], beats: [{ who: 'n', km: '-' }],
      }],
    }).scenes[0];
    one.chapter = clamp(s.chapter | 0, 0, clean.chapters.length - 1);
    one.beats = (s.beats || []).slice(0, 120).map(b => ({
      id: newId('b'), who: b.who === '-' || b.who === 'n' || clean.cast[b.who] ? b.who : 'n', km: str(b.km, 400), en: str(b.en, 400), ...extras(b),
      ...(b.who === '-' ? { dur: num(b.dur, 2, 0.5, 15) } : {}),
      acts: (b.acts || []).filter(a => clean.cast[a.role] && validAction(a.action)).map(a => ({
        role: a.role, action: a.action, ...(Number.isFinite(a.to) ? { to: clamp(a.to, -1.8, 1.8) } : {}),
        ...(validAction(a.then) ? { then: a.then } : {}), ...(EMOTIONS.includes(a.emo) ? { emo: a.emo } : {}),
      })),
    }));
    return one;
  }).filter(s => s.beats.length);
  if (!clean.scenes.length) throw new Error('គម្រោងនេះគ្មានឈុតទេ');
  return clean;
}
