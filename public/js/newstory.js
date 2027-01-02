// Writes a new story for a genre without AI: a plot, what it is about, the trouble and its answer, and the hero's flaw are combined,
// and the scenes in between are drawn from a shared pool. `memory` remembers what was made, so a combination never comes back
// before all the others have been used.
import { PLOTS } from './plots.js';
import { WORLD_PLOTS } from './plots-world.js';
import { EPIC_PLOTS } from './plots-epic.js';
import { EXTRA_PLOTS } from './plots-extra.js';
import { NAMES, VILLAGES, TRAITS, MEETINGS, ELDERS, TRIALS, NIGHTS, TURNS, ENDINGS } from './plots-shared.js';
import { stageScene } from './staging.js';
import { PLACES, TIMES, WEATHERS, MOODS, PROPS, ACTIONS, EMOTIONS } from './catalog.js';
import { WORLD_STORY_CAST_POOLS, WORLD_STORY_PLACE_POOLS } from './world-pack-data.js';

const kmWordSeg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('km', { granularity: 'word' }) : null;
const KH_CLUSTER_CONT = /^[\u17B6-\u17D3\u17DD]/;
const isSafeKmCut = (s, idx) => idx > 8 && idx < s.length - 8 && s[idx - 1] !== '\u17D2' && !KH_CLUSTER_CONT.test(s[idx] || '');

function findKmSplitAt(s, maxLen = 70) {
  const mid = Math.min(maxLen - 4, Math.floor(s.length / 2));
  const lo = Math.max(12, Math.floor(s.length * 0.25));
  const hi = Math.min(s.length - 12, maxLen);
  const pickBest = candidates => candidates
    .filter(i => i >= lo && i <= hi && isSafeKmCut(s, i))
    .sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];

  // 1. Sentence boundaries (។ ! ? ៕)
  const sent = [];
  for (const m of s.matchAll(/[។!?៕]\s*/g)) sent.push(m.index + m[0].length);
  const hitSent = pickBest(sent);
  if (hitSent) return hitSent;

  // 2. Spaces, colons, commas, and Khmer phrase connectors
  const clause = [];
  for (const m of s.matchAll(/[៖,;…]\s*|\s+/g)) clause.push(m.index + m[0].length);
  for (const m of s.matchAll(/(?:ប៉ុន្តែ|ខណៈដែល|រហូតដល់|រហូត|ព្រោះតែ|ព្រោះ|ដើម្បី|ហើយ|តែ|ដោយ|ទើប)/g)) clause.push(m.index);
  const hitClause = pickBest(clause);
  if (hitClause) return hitClause;

  // 3. Word segmenter boundaries (never breaks inside a Khmer word or subscript cluster!)
  if (kmWordSeg) {
    const words = [];
    for (const seg of kmWordSeg.segment(s)) words.push(seg.index);
    const hitWord = pickBest(words);
    if (hitWord) return hitWord;
    const wider = words.filter(i => i >= 10 && i < s.length - 8 && isSafeKmCut(s, i)).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
    if (wider) return wider;
  }
  return -1;
}

function splitEnAt(en, ratio) {
  const s = String(en || '').trim();
  if (!s || s.length < 18) return [s, ''];
  const target = Math.max(8, Math.min(s.length - 8, Math.round(s.length * ratio)));
  const candidates = [];
  for (const m of s.matchAll(/[.!?]\s+|[,;:]\s+|\s+/g)) candidates.push(m.index + m[0].length);
  const sent = [...s.matchAll(/[.!?]\s+/g)].map(m => m.index + m[0].length).filter(i => i > 6 && i < s.length - 6);
  const pool = sent.length ? sent : candidates.filter(i => i > 6 && i < s.length - 6);
  const cut = pool.sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
  return cut ? [s.slice(0, cut).trim(), s.slice(cut).trim()] : [s, ''];
}

// Splits long Khmer lines (> maxLen chars) into shorter beats at natural phrase boundaries without cutting words or coeng clusters.
export function splitKhmerLine(km, en = '', maxLen = 70, depth = 0) {
  const s = String(km || '').trim();
  if (!s || s.length <= maxLen || depth >= 4) return [{ km: s, en: String(en || '').trim() }];
  const cut = findKmSplitAt(s, maxLen);
  if (cut <= 0) return [{ km: s, en: String(en || '').trim() }];
  const leftKm = s.slice(0, cut).trim();
  const rightKm = s.slice(cut).trim();
  if (!leftKm || !rightKm) return [{ km: s, en: String(en || '').trim() }];
  const [leftEn, rightEn] = splitEnAt(en, leftKm.length / s.length);
  return [
    ...splitKhmerLine(leftKm, leftEn, maxLen, depth + 1),
    ...splitKhmerLine(rightKm, rightEn, maxLen, depth + 1),
  ];
}

const list = s => s.trim().split(',').map(x => { const [km, en] = x.split('='); return { km, en }; });
const rows = s => s.split('\n').map(x => x.trim()).filter(Boolean);
function act(s) { const m = /^([hfex]):([a-z_]+)(?:!([a-z_]+))?$/.exec(s); if (!m || !ACTIONS[m[2]] || (m[3] && !EMOTIONS.includes(m[3]))) throw new Error('bad action ' + s); return { role: m[1], action: m[2], emotion: m[3] || 'neutral' }; }
// Scenes of a block of text. CLUE, CHANGE, RESULT and LESSON stay as marks and are filled in later.
function scenes(lines) {
  const out = []; for (const l of lines) {
    if (l[0] === '#') {
      const [where, weather, mood, km, en, props] = l.slice(1).split('|').map(x => x.trim()), [place, time] = where.split('@');
      if (!PLACES[place] || (time && !TIMES[time]) || !WEATHERS[weather] || !MOODS[mood] || !en) throw new Error('bad scene ' + l);
      const names = (props || '').split(' ').filter(Boolean).map(p => p.split(':')[0]); for (const p of names) if (!PROPS.includes(p)) throw new Error('bad prop ' + p);
      out.push({ place, time, weather, mood, km, en, props: names, lines: [] });
    } else if (/^[A-Z]+$/.test(l)) out.at(-1).lines.push({ mark: l });
    else { const [who, km, en, a] = l.split('|'); if (!/^[nhfex]$/.test(who) || !en) throw new Error('bad line ' + l); out.at(-1).lines.push({ who, km, en, acts: (a || '').split(' ').filter(Boolean).map(act) }); }
  }
  return out;
}
const blocks = text => { const out = []; for (const l of rows(text)) if (l[0] === '@') out.push([l.slice(1)]); else out.at(-1).push(l); return out; };
const parseGenrePlots = (g, text, worldOnly = false) => text ? blocks(text).map(([head, ...l]) => {
  const [key, km, en, look, xkm, xen, xg] = head.split('|'), of = c => l.filter(x => x.startsWith(c + ' ')).map(x => x.slice(2)), [id, ...flags] = key.split('!');
  const pair = x => { const [k, e] = x.split('|'); return { km: k, en: e }; }, [open, middle, solve] = scenes(l.filter(x => !/^[TABCRJKD] /.test(x)));
  return { id: `${g}.${id}`, worldOnly, early: flags.includes('early'), late: flags.includes('late'), away: flags.includes('away'), why: pair(of('J')[0]), gain: pair(of('K')[0]), doubt: pair(of('D')[0]), goal: { km, en }, x: look && { look, name: { km: xkm, en: xen }, gender: xg }, titles: of('T').map(pair), A: list(of('A')[0]), B: of('B').map(b => { const [k, e, rk, re] = b.split('|'); return { km: k, en: e, r: { km: rk, en: re } }; }), clue: pair(of('C')[0]), result: pair(of('R')[0]), open, middle, solve };
}) : [];
const plots = Object.fromEntries(
  [...new Set([...Object.keys(PLOTS), ...Object.keys(WORLD_PLOTS), ...Object.keys(EPIC_PLOTS), ...Object.keys(EXTRA_PLOTS)])].map(g => [
    g,
    [
      ...parseGenrePlots(g, PLOTS[g] || '', false),
      ...parseGenrePlots(g, WORLD_PLOTS[g] || '', true),
      ...parseGenrePlots(g, EPIC_PLOTS[g] || '', false),
      ...parseGenrePlots(g, EXTRA_PLOTS[g] || '', false),
    ],
  ])
);
const traits = blocks(TRAITS).map(([head, ...l]) => { const [id, tk, te, ik, ie, ck, ce, lk, le] = head.split('|'); return { id, t: { km: tk, en: te }, intro: { km: ik, en: ie }, change: { km: ck, en: ce }, lesson: { km: lk, en: le }, scene: scenes(l)[0] }; });
const trials = blocks(TRIALS).map(([id, ...l]) => ({ id: id.replace('!old', ''), old: id.includes('!old'), ...scenes(l)[0] }));
const pool = text => scenes(rows(text)).map(s => ({ id: s.en, ...s }));
const POOL = { meet: pool(MEETINGS), elder: pool(ELDERS), trial: trials, night: pool(NIGHTS), turn: pool(TURNS), end: pool(ENDINGS) };
const names = { m: list(NAMES.m), f: list(NAMES.f), om: list(NAMES.om), of: list(NAMES.of) }, villages = list(VILLAGES);

const WHO = {
  farm: ['កសិករវ័យក្មេង', 'a young farmer'], folk: ['អ្នកស្រុក', 'a young villager'], adventure: ['អ្នកផ្សងព្រេង', 'a young explorer'], ghost: ['សិស្សសាលា', 'a student'], comedy: ['អ្នកចេះតែច្នៃ', 'a hopeful inventor'], health: ['អ្នកស្រឡាញ់កីឡា', 'a lover of sport'], family: ['ក្មេងក្រីក្រ', 'a poor child'],
  battle: ['មេទ័ពអង្គរ', 'an Angkor commander'], ap_horror: ['ក្មេងភូមិក្លាហាន', 'a brave villager'], egypt_horror: ['អ្នកស្រាវជ្រាវ', 'an explorer'],
  dragon_legend: ['អ្នករុករកទេវកថា', 'a myth seeker'], kaiju_city: ['យុវជនក្លាហាន', 'a brave citizen'], hero_team: ['វីរបុរស', 'a superhero'],
  pchum_ben: ['ចៅកតញ្ញូ', 'a devoted grandchild'], water_festival: ['កីឡាករអុំទូក', 'a young boat racer'], khmer_new_year: ['យុវជនភូមិរីករាយ', 'a cheerful villager'],
  school_drama: ['សិស្សសាលាឧស្សាហ៍', 'a hardworking student'], market_comedy: ['អ្នកភូមិកំប្លែង', 'a cheeky villager'], live_selling: ['អ្នកលក់អនឡាញវ័យក្មេង', 'a young online seller'],
  detective: ['អ្នកស៊ើបអង្កេតវ័យឆ្លាត', 'a sharp young detective'], karma_tale: ['អ្នកភូមិចិត្តបុណ្យ', 'a kind-hearted villager'], cooking_battle: ['មេចុងភៅវ័យក្មេង', 'a passionate young cook'],
  time_travel: ['យុវជនឆ្លងពេលវេលា', 'a curious time traveler'], zombie_survival: ['អ្នកការពារភូមិក្លាហាន', 'a brave village survivor'], wedding_drama: ['គូស្នេហ៍ភូមិ', 'a devoted young villager'],
};
const INTRO = [['នៅភូមិ{v} មាន{w}ម្នាក់ឈ្មោះ {h}។', 'In the village of {v} lived {w} named {h}.'], ['រឿងនេះកើតឡើងនៅភូមិ{v} ចំពោះ{w}ម្នាក់ឈ្មោះ {h}។', 'This happened in {v}, to {w} named {h}.'], ['អ្នកណាៗនៅភូមិ{v} សុទ្ធតែស្គាល់ {h} ដែលជា{w}ម្នាក់។', 'Everyone in {v} knew {h}, {w}.'], ['នៅភូមិ{v}ដ៏ស្ងប់ស្ងាត់ {w}ម្នាក់ឈ្មោះ {h} កំពុងរង់ចាំថ្ងៃដែលជីវិតនឹងផ្លាស់ប្តូរ។', 'In quiet {v}, {w} named {h} was waiting for the day when life would change.']];
const OLD = [['កាលពីព្រេងនាយ នៅស្រុក{v} មាន{w}ម្នាក់ឈ្មោះ {h}។', 'Long, long ago in {v} lived {w} named {h}.'], ['ចាស់ៗតំណាលថា នៅស្រុក{v} ធ្លាប់មាន{w}ម្នាក់ឈ្មោះ {h}។', 'The old people tell that in {v} there once lived {w} named {h}.']];
const AGAIN = [['មួយរដូវកន្លងផុតទៅ។ {h} ស្មានថាអ្វីៗស្ងប់ហើយ តែរឿងថ្មីមួយកំពុងមកដល់។', 'A season went by. {h} thought all was calm, but a new story was on its way.'], ['ប៉ុន្មានខែក្រោយមក {h} និងមិត្តៗត្រូវប្រឈមនឹងរឿងថ្មីមួយទៀត។', 'Some months later {h} and friends had to face something new.'], ['ពេលគ្រប់គ្នាកំពុងរីករាយ គ្មានអ្នកណាដឹងថា រឿងមួយទៀតចាប់ផ្តើមហើយ។', 'While everyone was still happy, nobody knew that another story had begun.'], ['ជីវិតនៅភូមិ{v}មិនដែលស្ងៀមបានយូរទេ សម្រាប់ {h}។', 'Life in {v} never stayed quiet for long, not for {h}.']];
const LOOK = { m: ['boy', 'farmer', 'sporty', 'man', 'man2'], f: ['girl', 'girl2', 'sportyf', 'woman'] }, PREFER = { farm: { m: 'farmer', f: 'girl' }, health: { m: 'sporty', f: 'sportyf' }, battle: { m: 'prince', f: 'princess' }, ap_horror: { m: 'boy', f: 'girl' }, egypt_horror: { m: 'boy', f: 'girl' }, dragon_legend: { m: 'prince', f: 'ice_dragon' }, kaiju_city: { m: 'boy', f: 'girl' }, hero_team: { m: 'hero_thor', f: 'hero_wonder' }, water_festival: { m: 'sporty', f: 'sportyf' }, pchum_ben: { m: 'boy', f: 'girl' }, khmer_new_year: { m: 'boy', f: 'girl2' }, school_drama: { m: 'boy', f: 'girl' }, market_comedy: { m: 'man', f: 'woman' }, live_selling: { m: 'boy', f: 'girl2' }, detective: { m: 'man2', f: 'woman' }, karma_tale: { m: 'farmer', f: 'girl' }, cooking_battle: { m: 'chef', f: 'chef' }, time_travel: { m: 'boy', f: 'girl2' }, zombie_survival: { m: 'sporty', f: 'sportyf' }, wedding_drama: { m: 'prince', f: 'princess' } };
const SPARE = ['x', 'a', 'b', 'c', 'd', 'g', 'k'], SKIP = { ghost: ['bike', 'work', 'ferry'], folk: ['bike', 'thief', 'stranger', 'An Old Classmate'], pchum_ben: ['bike', 'thief', 'ferry'], water_festival: ['bike', 'thief'], khmer_new_year: ['thief', 'ferry'], school_drama: ['ferry'], market_comedy: ['ferry'], live_selling: ['ferry'], detective: ['ferry'], karma_tale: ['bike', 'ferry'], cooking_battle: ['ferry'], time_travel: ['bike', 'ferry'], zombie_survival: ['bike', 'ferry'], wedding_drama: ['thief', 'ferry'] };
// nights and turns that only make sense at home, or only on the road
const HOME = ['The Longest Night', 'Under the Stars', 'The Rumour', '{e} Falls Ill', 'Everyone Comes to Help'], AWAY = ['The Dying Fire', 'The Campfire', 'A Letter from Home', 'Lost in the Fog'];

const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h; };
const KEEP = /^(?:Uncle|Aunt|Father|Mother|Grandmother|Little Sister|Big Brother)\b/;
const quiet = s => KEEP.test(s) ? s : s.toLowerCase().replace(/\b(father|mother|grandfather)\b(?!-)/g, x => x[0].toUpperCase() + x.slice(1));
const polish = s => s.replace(/\b([Aa]) (?=[aeiouAEIOU])(?!one|uni|use|eu)/g, '$1n ').replace(/\b[Tt]he (?=(?:the|an?|one|every|Uncle|Aunt|Father|Mother)\b)/g, '').replace(/(^|(?<!\.)[.!?]["”]? +|["“])([a-z])/g, (_, a, b) => a + b.toUpperCase());

export const storyCount = (genre, { worldMix = false } = {}) => {
  const allowWorldMix = Boolean(worldMix) || !CAMBODIAN_GENRES.has(genre);
  return (plots[genre] || []).filter(p => allowWorldMix || !p.worldOnly).reduce((n, p) => n + p.A.length * p.B.length * traits.length, 0);
};
export const storiesLeft = (genre, memory, opts) => hasPlots(genre) ? Math.max(0, storyCount(genre, opts) - (memory?.[genre]?.done.length || 0)) : 1;
export const hasPlots = genre => !!plots[genre];
export const plotsLeft = (story, { worldMix = false } = {}) => {
  if (!story?.plan || !traits.some(t => !story.plan.used.includes('trait.' + t.id))) return 0;
  const allowWorldMix = Boolean(worldMix) || !CAMBODIAN_GENRES.has(story.genre);
  return (plots[story.genre] || []).filter(p => (allowWorldMix || !p.worldOnly) && !story.plan.used.includes(p.id)).length;
};

function chooser(rand, log) {
  const one = l => l[Math.floor(rand() * l.length)];
  // prefers what has not been seen for the longest time, with some luck
  const fresh = (kind, l, id = x => x.id) => { if (!l.length) return null; const s = [...l].map(x => [log[kind + ':' + id(x)] || 0, rand(), x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), unseen = s.filter(x => !x[0]), pick = unseen.length ? unseen[0] : s[Math.floor(rand() * Math.ceil(s.length / 3))]; return pick[2]; };
  return { one, fresh, saw: (kind, x) => { log[kind + ':' + x] = ++log.at; } };
}

// Chooses an unused combination and writes one part of the film.
function writePart({ genre, plan, cast, rand, memory, trialCount, worldMix = false }) {
  const allowWorldMix = Boolean(worldMix) || !CAMBODIAN_GENRES.has(genre);
  const m = memory[genre] ||= { done: [], titles: [] }, log = memory.log ||= { at: 0 }, { one, fresh, saw } = chooser(rand, log), all = (plots[genre] || []).filter(p => allowWorldMix || !p.worldOnly);
  const totalCount = all.reduce((n, p) => n + p.A.length * p.B.length * traits.length, 0);
  if (!all.length) return null;
  if (m.done.length >= totalCount) { m.done = []; m.titles = []; }
  const base = all.map((_, i) => all.slice(0, i).reduce((n, q) => n + q.A.length * q.B.length * traits.length, 0)), done = new Set(m.done);
  let free = all.filter(p => !plan.used.includes(p.id) && (!p.x || SPARE.some(r => !cast[r]))), hit = null; if (!free.length) return null;
  while (free.length && !hit) {
    const p = fresh('plot', free), from = base[all.indexOf(p)], open = []; free = free.filter(x => x !== p);
    p.A.forEach((a, i) => p.B.forEach((b, j) => traits.forEach((t, k) => { const id = from + (i * p.B.length + j) * traits.length + k; if (!done.has(id) && !plan.used.includes('trait.' + t.id)) open.push({ p, a, b, t, id, age: (log['a:' + p.id + i] || 0) + (log['b:' + p.id + j] || 0) + (log['t:' + t.id] || 0) }); })));
    if (open.length) { open.sort((x, y) => x.age - y.age || x.id - y.id); hit = one(open.filter(x => x.age === open[0].age)); }
  }
  if (!hit) return null;
  const { p, a, b, t, id } = hit, first = !plan.used.length, old = genre === 'folk', xr = p.x ? SPARE.find(r => !cast[r]) : null; if (xr) cast[xr] = { name: { ...p.x.name }, gender: p.x.gender, look: p.x.look };
  const elder = cast.e.gender === 'f' ? { km: 'យាយ', en: 'Grandmother' } : { km: 'តា', en: 'Grandfather' }, w = WHO[genre] || ['អ្នកស្រុក', 'a young villager'];
  const values = { h: cast.h.name, f: cast.f.name, e: cast.e.name, x: p.x?.name, ep: elder, v: plan.v, t: t.t, a, b, r: b.r, g: p.goal, w: { km: w[0], en: w[1] }, yf: cast.f.gender === 'f' ? { km: 'ចាស' } : { km: 'បាទ' }, yh: cast.h.gender === 'f' ? { km: 'ចាស' } : { km: 'បាទ' } };
  const fill = (s, lang, title) => { for (let i = 0; i < 3 && s.includes('{'); i++) s = s.replace(/\{([a-z]+)\}/g, (_, k) => { const v = values[k][lang] || ''; return lang === 'en' && 'abr'.includes(k) && !title ? quiet(v) : v; }); return lang === 'en' ? polish(s) : s; };
  const both = (x, title) => ({ km: fill(x.km, 'km', title), en: fill(x.en, 'en', title) });
  // a title nobody has seen: another template, then another village
  let title; for (let k = 0; k < 60; k++) { if (k > 8 && first) values.v = plan.v = one(villages); title = both(p.titles[k < 3 ? (id + k) % 3 : Math.floor(rand() * 3)], true); if (!m.titles.includes(hash(title.km))) break; }
  if (m.titles.includes(hash(title.km))) title = both({ km: p.titles[1].km + '៖ {h} {t}', en: p.titles[1].en + ': {h} {t}' }, true);
  for (let k = 0; first && k < 60 && m.titles.includes(hash(title.km)); k++) { values.v = plan.v = one(villages); title = both({ km: p.titles[k % 3].km + ' នៅភូមិ{v}', en: p.titles[k % 3].en + ', a Tale of {v}' }, true); }
  m.done.push(id); m.titles.push(hash(title.km)); saw('plot', p.id); saw('a', p.id + p.A.indexOf(a)); saw('b', p.id + p.B.indexOf(b)); saw('t', t.id); plan.used.push(p.id, 'trait.' + t.id);

  const take = (kind, bad = () => false) => { const l = POOL[kind].filter(s => !plan.used.includes(kind + '.' + s.id) && !bad(s)); if (!l.length) return null; const s = fresh(kind, l); saw(kind, s.id); plan.used.push(kind + '.' + s.id); return s; };
  const say = (who, x, acts) => ({ who, ...x, acts: acts.map(act) }), known = !first || p.open.lines.some(l => l.who === 'f' || l.acts?.some(q => q.role === 'f'));
  const intro = first ? one(old ? OLD : INTRO) : null, again = first ? null : fresh('again', AGAIN.filter(x => !plan.used.includes(x[1])), x => x[1]); if (again) { saw('again', again[1]); plan.used.push(again[1]); }
  const lead = intro || again, open = { ...p.open, lines: [...(lead ? [say('n', { km: lead[0], en: lead[1] }, ['h:walk'])] : []), say('n', t.intro, ['h:think']), ...p.open.lines] };
  const trial = () => take('trial', s => SKIP[genre]?.includes(s.id)), road = Array.from({ length: trialCount + (first && known ? 1 : 0) }, trial).filter(Boolean), wrong = p.away ? HOME : AWAY, fits = s => wrong.includes(s.id), more = (s, at, ...l) => s && ({ ...s, lines: at < 0 ? [...l, ...s.lines] : [...s.lines, ...l] });
  // the elder gives a reason to set out, the last stop on the road gives what they needed, and the night says what is still wrong
  const gain = say('n', p.gain, ['h:nod', 'f:nod']); let elderScene = take('elder'); elderScene = { ...elderScene, lines: elderScene ? elderScene.lines.flatMap(l => l.mark === 'CLUE' ? [l, say('e', p.why, ['e:point', 'h:nod'])] : [l]) : [] };
  if (road.length) road.push(more(road.pop(), 1, gain));
  const night = more(take('night', fits), -1, say('n', p.doubt, ['h:think!sad'])), turn = take('turn', fits);
  const plot = [open, t.scene, known ? null : take('meet', s => SKIP[genre]?.includes(s.id)), p.early ? p.middle : null, elderScene.id ? elderScene : null, ...road, p.early || p.late ? null : p.middle, night, turn, p.late ? p.middle : null, p.solve, take('end') || { place: 'village', weather: 'clear', mood: 'happy', km: 'រឿងចប់ដោយស្នាមញញឹម', en: 'It Ends with a Smile', props: ['flowers'], lines: [{ mark: 'RESULT' }, { mark: 'LESSON' }] }].filter(Boolean);
  const MARK = { CLUE: say('e', p.clue, ['e:talk', 'h:idle']), CHANGE: say('n', t.change, ['h:idle']), RESULT: say('n', p.result, ['h:idle!happy', 'f:idle!happy']), LESSON: say('e', t.lesson, ['e:talk', 'h:nod!happy']) };
  const roles = Object.keys(cast); let prev = null;
  const raw = plot.map((s, i) => {
    let time = s.time; if (!time) { const l = ['day', 'dawn', 'dusk', 'day'].filter(x => !(prev && prev.place === s.place && prev.time === x)); time = one(l.filter(x => x !== prev?.time).length ? l.filter(x => x !== prev?.time) : l); }
    const R = r => r === 'x' ? xr : r, lines = s.lines.flatMap(l => {
      if (l.mark) l = MARK[l.mark]; const who = R(l.who), acts = l.acts.map(q => ({ ...q, role: R(q.role) })), mine = who === 'n' ? acts[0] : acts.find(q => q.role === who) || { role: who, action: 'talk', emotion: 'neutral' }, me = mine || { role: 'h', action: 'idle', emotion: 'neutral' }, text = both(l);
      const chunks = splitKhmerLine(text.km, text.en, 70);
      return chunks.map((ch, ci) => ({ who, km: ch.km, line: ch.en || (ci === 0 ? text.en : ''), exact: true, actor: me.role, action: me.action, emotion: me.emotion, also: acts.filter(q => q.role !== me.role), with: acts.map(q => q.role) }));
    }), name = both({ km: s.km, en: s.en }, true); prev = { place: s.place, time };
    return stageScene({ title: name.en, place: s.place, time, weather: s.weather, mood: s.mood, cut: i ? 'fade' : 'iris', props: s.props }, lines, name.km, i, plot.length, roles);
  });
  return { title, raw };
}

const castList = cast => Object.entries(cast).map(([role, c]) => ({ role, name_km: c.name.km, name_en: c.name.en, gender: c.gender, look: c.look }));
const PART = { 2: [1, 2], 4: [2, 1], 7: [3, 2] }; // length setting -> parts, trials in each

// Cambodian / grounded genres stay strictly inside Cambodian places and ordinary/Khmer traditional looks unless worldMix is enabled.
export const CAMBODIAN_GENRES = new Set([
  'farm', 'folk', 'family', 'ghost', 'health',
  'pchum_ben', 'water_festival', 'khmer_new_year', 'school_drama', 'market_comedy',
  'live_selling', 'detective', 'karma_tale', 'cooking_battle', 'wedding_drama',
  'battle', 'ap_horror',
]);

export const WORLD_PLACE_REMAP_KH = {
  ruins: WORLD_STORY_PLACE_POOLS.land_kh.filter(k => /angkor|bayon|taprohm|preahvihear/.test(k)),
  mountain: WORLD_STORY_PLACE_POOLS.land_kh.filter(k => /bokor|kulen|mondulkiri/.test(k)),
  river: WORLD_STORY_PLACE_POOLS.land_kh.filter(k => /tonlesap|kratie|yeaklaom/.test(k)),
  town: WORLD_STORY_PLACE_POOLS.land_kh.filter(k => /pubstreet|indep|chaktomuk/.test(k)),
};

const WORLD_PLACE_REMAP = {
  cave: WORLD_STORY_PLACE_POOLS.underground,
  ruins: WORLD_STORY_PLACE_POOLS.land_kh.filter(k => /angkor|bayon|taprohm|preahvihear|watphnom|indep/.test(k)),
  mountain: [...WORLD_STORY_PLACE_POOLS.land_kh.filter(k => /bokor|kulen|mondulkiri/.test(k)), ...WORLD_STORY_PLACE_POOLS.land_world.filter(k => /fuji|alps|aurora/.test(k))],
  river: WORLD_STORY_PLACE_POOLS.land_kh.filter(k => /tonlesap|kratie|kohrong|kep|yeaklaom/.test(k)),
  city: WORLD_STORY_PLACE_POOLS.land_world.filter(k => /tokyo|nyc|paris|london|seoul|cyber|santorini/.test(k)),
  town: [...WORLD_STORY_PLACE_POOLS.land_kh.filter(k => /pubstreet|indep|chaktomuk/.test(k)), ...WORLD_STORY_PLACE_POOLS.land_world.filter(k => /kyoto|venice|rome|china_bamboo/.test(k))],
  planet: WORLD_STORY_PLACE_POOLS.sky,
  palace: [...WORLD_STORY_PLACE_POOLS.sky.filter(k => /heaven|indra|cloud_city|rainbow/.test(k)), ...WORLD_STORY_PLACE_POOLS.land_world.filter(k => /castle|seoul|egypt/.test(k))],
};

function maybeUpgradePlace(place, genre, rand, { worldMix = false } = {}) {
  if (String(place).startsWith('wp_')) return place;
  const allowWorldMix = Boolean(worldMix) || !CAMBODIAN_GENRES.has(genre);
  const pool = (allowWorldMix ? WORLD_PLACE_REMAP : WORLD_PLACE_REMAP_KH)[place];
  if (!pool?.length) return place;
  // Blend fresh landmark variants naturally; Cambodian genres stay strictly inside Cambodian landmarks unless worldMix is enabled.
  const chance = genre === 'adventure' || genre === 'folk' || genre === 'comedy' ? 0.55 : 0.35;
  return rand() < chance ? pool[Math.floor(rand() * pool.length)] : place;
}

// A whole new story as raw parts for importAi(). `edits` are names and genders the user typed; everything else is chosen here.
export function newStory({ genre, edits = {}, arcs = 2, rand = Math.random, memory = {}, worldMix = false }) {
  const allowWorldMix = Boolean(worldMix) || !CAMBODIAN_GENRES.has(genre);
  const log = memory.log ||= { at: 0 }, { one, fresh, saw } = chooser(rand, log), cast = {}, g = () => rand() < .5 ? 'm' : 'f';
  const person = (r, gender, looks) => { const e = edits[r] || {}, sex = e.gender || gender, pool = names[r === 'e' ? 'o' + sex : sex].filter(n => !Object.values(cast).some(c => c.name.km === n.km)), n = fresh('name', pool, x => x.km); saw('name', n.km); const avail = looks(sex).filter(x => !Object.values(cast).some(c => c.look === x)); cast[r] = { name: { km: e.km || n.km, en: e.en || (e.km ? e.km : n.en) }, gender: sex, look: one(avail.length ? avail : looks(sex)) }; };
  const young = sex => {
    const base = PREFER[genre] && rand() < .6 ? [PREFER[genre][sex], LOOK[sex][0]] : LOOK[sex];
    // World-pack mixing is opt-in ("ល្បាយពិភពលោក") for Cambodian genres; fantasy/world genres keep their pools.
    if (allowWorldMix && rand() < 0.72) {
      const pickN = (arr, k = 3) => Array.from({ length: k }, () => arr[Math.floor(rand() * arr.length)]);
      const humanPool = sex === 'f' ? WORLD_STORY_CAST_POOLS.human_f : WORLD_STORY_CAST_POOLS.human_m;
      if (genre === 'folk') return [...pickN(WORLD_STORY_CAST_POOLS.angel, 2), ...pickN(humanPool, 2), ...base];
      if (genre === 'ghost') return [...pickN(WORLD_STORY_CAST_POOLS.demon, 2), ...pickN(humanPool, 2), ...base];
      if (genre === 'comedy') return [...pickN(WORLD_STORY_CAST_POOLS.robot, 2), ...pickN(humanPool, 2), ...base];
      if (genre === 'adventure') return [...pickN(humanPool, 2), ...pickN(WORLD_STORY_CAST_POOLS.angel, 1), ...pickN(WORLD_STORY_CAST_POOLS.robot, 1), ...base];
      return [...pickN(humanPool, 3), ...base];
    }
    return base;
  };
  const elderLooks = sex => {
    const base = sex === 'f' ? ['grandma', 'grandma2'] : ['grandpa', 'grandpa2'];
    if (allowWorldMix && rand() < 0.55) {
      const ep = sex === 'f' ? WORLD_STORY_CAST_POOLS.elder_f : WORLD_STORY_CAST_POOLS.elder_m;
      return ep.length ? [ep[Math.floor(rand() * ep.length)], ...base] : base;
    }
    return base;
  };
  person('h', g(), young); person('f', genre === 'wedding_drama' ? (cast.h.gender === 'm' ? 'f' : 'm') : (cast.h.gender === 'm' ? (rand() < .75 ? 'f' : 'm') : (rand() < .75 ? 'm' : 'f')), young); person('e', g(), elderLooks);
  const v = fresh('village', villages, x => x.km); saw('village', v.km); const plan = { v, used: [] }, [parts, trialCount] = PART[arcs] || PART[2], out = [];
  for (let i = 0; i < parts; i++) {
    const part = writePart({ genre, plan, cast, rand, memory, trialCount, worldMix });
    if (part) {
      const scenesUp = part.raw.map(sc => ({ ...sc, place: maybeUpgradePlace(sc.place, genre, rand, { worldMix }) }));
      out.push({ title_km: part.title.km, title_en: part.title.en, cast: castList(cast), scenes: scenesUp });
    }
  }
  return { parts: out, plan };
}
// The next part of a story made here: strictly inside the SAME genre & conflict (never unrelated genres).
export function nextPart(story, { rand = Math.random, memory = {}, trialCount = 3, worldMix = false } = {}) {
  const plan = structuredClone(story.plan), cast = structuredClone(story.cast), own = plots[story.genre] ? [story.genre] : [];
  for (const genre of own) {
    const part = writePart({ genre, plan, cast, rand, memory, trialCount, worldMix });
    if (part) {
      const scenesUp = part.raw.map(sc => ({ ...sc, place: maybeUpgradePlace(sc.place, genre, rand, { worldMix }) }));
      return { raw: { title_km: part.title.km, title_en: part.title.en, cast: castList(cast), scenes: scenesUp }, plan };
    }
  }
  return null;
}
