// Built-in story writer. Runs on this computer through Ollama: free, no key, the story text stays here.
// Uses the largest installed model for everything: models of 4b and 7b were tried and wrote unreadable Khmer.
// Code, not the model, enforces the order of events, variety and clean Khmer script.
import { totalmem } from 'node:os';
import { PLACES, TIMES, WEATHERS, MOODS, EMOTIONS, PROPS, LOOKS, ACTIONS, ROLES } from '../public/js/catalog.js';
import { wordsFor, wordsIn } from './glossary.js';
import { stageScene } from '../public/js/staging.js';
import { closest, recall, remember } from './memory.js';
import { STORY_BATCH_SIZE, MAX_STORY_SCENES, createBatchId, loadBatchState, saveBatchState, deleteBatchState, buildBatchHandoff } from './story-batches.js';

const HOST = 'http://127.0.0.1:11434';
const pick = a => a[Math.floor(Math.random() * a.length)];
const obj = properties => ({ type: 'object', required: Object.keys(properties), properties });
const str = { type: 'string' }, en = v => ({ type: 'string', enum: Array.isArray(v) ? v : Object.keys(v) }), arr = (items, min, max) => ({ type: 'array', items, minItems: min, maxItems: max });

const NAMES = [
  ['សុភា', 'Sophea', 'f'], ['ចន្ថា', 'Chantha', 'f'], ['ស្រីនាង', 'Sreyneang', 'f'], ['កល្យាណ', 'Kalyan', 'f'], ['មាលា', 'Mealea', 'f'], ['បុប្ផា', 'Bopha', 'f'], ['រស្មី', 'Reaksmey', 'f'], ['ធីតា', 'Thida', 'f'], ['នារី', 'Neary', 'f'], ['សុជាតា', 'Socheata', 'f'],
  ['វិសាល', 'Visal', 'm'], ['ពិសិដ្ឋ', 'Piseth', 'm'], ['រតនា', 'Ratana', 'm'], ['បូរី', 'Borey', 'm'], ['សំណាង', 'Samnang', 'm'], ['វីរៈ', 'Virak', 'm'], ['ដារ៉ា', 'Dara', 'm'], ['សុខា', 'Sokha', 'm'], ['មករា', 'Makara', 'm'], ['កុសល', 'Kosal', 'm'],
];
const FEMALE = new Set(['girl', 'girl2', 'sportyf', 'mother', 'grandma', 'grandma2', 'kidf', 'woman', 'woman2', 'doctorf']);
const HERO = ['farmer', 'boy', 'girl', 'girl2', 'sporty', 'sportyf'], ELDER = ['father', 'mother', 'grandpa', 'grandma'];
// When the user gives no idea, code draws the ingredients. Small models otherwise write the same story every time.
const WHO = ['a shy student', 'a young rice farmer', 'a fisher\'s child', 'a young cook', 'a village runner', 'a kite maker', 'a young boat builder', 'a market seller\'s child', 'a young drummer', 'a child who repairs radios', 'a young painter', 'a new teacher', 'an ox-cart driver', 'a child who is afraid of the dark', 'a flute player'];
const WANT = ['wants to win the village boat race', 'must find water for a dying garden', 'wants to reopen the closed school', 'must return a lost chest to its owner', 'wants to cook for the whole festival', 'must bring medicine plants from the mountain', 'wants to repair an old bridge', 'must find a missing ox', 'wants to learn a forgotten song', 'wants to light the dark road for other children', 'must save seeds before the rain', 'wants to make a grandparent smile again', 'wants to map a cave nobody has crossed', 'must settle a quarrel between two families', 'wants to plant trees where the forest was cut'];
const BLOCK = ['a storm destroys the first attempt', 'a friend secretly made a mistake', 'nobody in the village believes it is possible', 'the only tool breaks', 'a proud rival wants the same thing', 'the map turns out to be wrong', 'the hero told a small lie that grows', 'time runs out one day early', 'the elder forbids it because of an old accident', 'the hero gets lost at night'];
const TWIST = ['the rival turns out to need help most', 'the answer was in an ordinary object from the first scene', 'the strange noise is a frightened animal', 'the elder once failed at the same thing', 'the lost thing had been helping someone else', 'the hero gives the prize away', 'the whole village quietly helped', 'the friend was the one who believed first'];

export async function models() {
  let list; try { list = (await (await fetch(HOST + '/api/tags', { signal: AbortSignal.timeout(4000) })).json()).models || []; } catch { throw new Error('រក Ollama មិនឃើញ។ សូមបើកកម្មវិធី Ollama រួចព្យាយាមម្តងទៀត។'); }
  list = list.filter(m => !m.capabilities || m.capabilities.includes('completion')).filter(m => !/embed/i.test(m.name) && m.size > 1e9 && m.size < totalmem() * .7).sort((a, b) => b.size - a.size);
  if (!list.length) throw new Error('Ollama មិនទាន់មានម៉ូដែល AI ទេ។');
  return { writer: list[0].name, weak: list[0].size < 12e9 };
}

// A small model can get stuck writing blanks or the same words for ever; that is stopped at once instead of after thousands of tokens.
const RUNAWAY = /\s{60,}$|(.{6,80}?)\1{4,}$/s;
async function ask(model, prompt, schema, { signal, temperature = .8, max = 3000 } = {}) {
  const body = { model, stream: true, format: schema, keep_alive: '10m', options: { temperature, num_ctx: 8192, num_predict: max, seed: Math.floor(Math.random() * 1e9) }, messages: [{ role: 'user', content: prompt }] };
  if (!/qwen2/.test(model)) body.think = false;
  let text = '', rest = '', end = null;
  const take = line => { if (!line.trim()) return; const j = JSON.parse(line); if (j.error) throw new Error('Ollama៖ ' + j.error); text += j.message?.content || ''; if (RUNAWAY.test(text.slice(-400))) throw new SyntaxError('the answer ran away: ' + JSON.stringify(text.slice(-80))); if (j.done) end = j.done_reason; };
  for (let tryNo = 0; ; tryNo++) {
    const r = await fetch(HOST + '/api/chat', { method: 'POST', body: JSON.stringify(body), signal });
    if (r.ok) { const dec = new TextDecoder(); for await (const c of r.body) { rest += dec.decode(c, { stream: true }); const lines = rest.split('\n'); rest = lines.pop(); lines.forEach(take); } take(rest); break; }
    const why = (await r.text()).slice(0, 300);
    if (body.think === false && /think/i.test(why) && !tryNo) { delete body.think; continue; } // this model has no thinking switch
    throw new Error('Ollama៖ ' + why);
  }
  if (end === 'length') throw new SyntaxError('the answer was too long, keep every sentence short');
  return JSON.parse(text);
}
// Retries bad answers; a stop request or a dead Ollama ends the job at once.
async function attempt(n, signal, fn) {
  let last; for (let i = 0; i < n; i++) { signal.throwIfAborted(); try { return await fn(i, last); } catch (e) { if (signal.aborted || !(e instanceof SyntaxError || e instanceof Reject)) throw e; last = e; console.error('[local-ai] retry:', e.message); } }
  throw last;
}
class Reject extends Error {}

const PROP_WORDS = { brokenbridge: /broken bridge|bridge (is|was|has) (broken|collapsed)|bridge collapse/, ox: /\box(en)?\b|buffalo/, trophy: /trophy|prize|award|wins/, crystal: /crystal|gem/, lamp: /lamp|lantern/, ship: /spaceship|rocket/, mango: /mango|fruit tree/, flowers: /flower|lotus|rose|blossom/, sack: /sack|bag/, boat: /\bboat/, table: /table|workshop/, motorbike: /motor ?(bike|cycle)|scooter|\bmoto\b/, bicycle: /bicycle|\bbikes?\b/, car: /\bcars?\b|taxi/, tuktuk: /tuk/, truck: /truck|lorry/, oxcart: /ox[- ]?cart/, tree: /\btrees?\b/, money: /money|coins?|savings|\bpay/, birthday: /birthday/, plane: /plane|flight/, house: /\bhouse/, jar: /\bjars?\b/, computer: /computer|laptop/, ball: /\bball|football/ };

// ---------- Khmer checks ----------
const END = /[។!?៕]$/;
export function cleanKhmer(s) {
  return String(s || '').normalize('NFC').replace(/[“”"«»]/g, '').replace(/[​‌‍﻿]/g, '').replace(/…|\.\.\./g, '').replace(/\s+([។!?,៖])/g, '$1').replace(/\s+/g, ' ').trim().replace(/[.]$/, '។');
}
export function badKhmer(s) {
  if (!s) return 'empty'; if (/[^ក-៿᧠-᧿\s\d!?,()-]/.test(s)) return 'contains letters that are not Khmer';
  if (/(.{2,14}?)\1{3,}/.test(s)) return 'repeats itself'; if (/្(?![ក-ឳ])/.test(s) || /(^|\s)[ា-៓]/.test(s)) return 'broken Khmer spelling';
  const n = (s.match(/[ក-ឳ]/g) || []).length; if (n < 3) return 'too short'; if (s.length > 170) return 'too long'; return '';
}

// What each scene must do, so that every story has a real ending however short it is.
const ARC = ['the hero in daily life, and what the hero wants', 'the problem appears', 'the hero gets ready and a friend joins', 'first attempt', 'the first attempt fails, and why', 'advice or a discovery that changes the plan', 'a harder second attempt', 'things get worse, the hero almost gives up', 'a friend or elder helps the hero decide', 'the hero tries the new idea', 'the most dangerous or tense moment', 'the problem is solved because of what the hero learned', 'others are affected by the change', 'a calm happy ending that answers the first scene'];
const KEEP = { 4: [0, 1, 6, 13], 5: [0, 1, 4, 11, 13], 6: [0, 1, 4, 7, 11, 13], 8: [0, 1, 3, 4, 7, 9, 11, 13], 10: [0, 1, 2, 3, 4, 7, 8, 10, 11, 13], 12: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 13] };
const shape = n => (KEEP[n] || ARC.map((_, i) => i).filter((_, i) => i < n - 1 || i === 13)).map((k, i) => `  Scene ${i + 1}: ${n === 4 && k === 6 ? 'the hero struggles and solves the problem' : ARC[k]}`).join('\n');

// ---------- the job ----------
export async function writeLocal({ idea, scenes: count, previous, signal, progress }) {
  const { writer } = await models(), memory = await recall(), planShare = .18;
  const old = memory.map(m => m.premise), usedNames = memory.slice(-4).flatMap(m => m.names || []);
  try {
    let wish = '', given = [];
    if (idea && /[ក-៿]/.test(idea)) {
      progress('កំពុងអានគំនិតរបស់អ្នក', .01);
      const r = await attempt(3, signal, () => ask(writer, `Translate this Khmer film idea into clear English. Keep every detail and add nothing. Also list the characters that have a personal name in the text (empty list if none).\nWord meanings: ${wordsIn(idea) || 'none'}\n\n${idea}`, obj({ english: str, names: arr(obj({ khmer: str, latin: str, gender: en(['m', 'f']) }), 0, 4) }), { signal, temperature: .2, max: 700 }));
      wish = r.english; given = r.names.map(n => [cleanKhmer(n.khmer), n.latin, n.gender]).filter(n => n[0] && idea.includes(n[0]) && /^[A-Za-z' ]{2,24}$/.test(n[1]));
    } else wish = idea || '';

    // 1. Plan
    progress('កំពុងរៀបគ្រោងរឿង', .03);
    const base = previous && { cast: previous.cast, titles: previous.scenes.map(s => s.title.en || s.title.km), lines: previous.scenes.flatMap(s => s.beats.map(b => b.en || b.km).filter(Boolean)), last: previous.scenes.at(-1) };
    const plan = await attempt(6, signal, async (i, why) => {
      const draw = base ? `${pick(BLOCK)}; ${pick(TWIST)}` : `${pick(WHO)} who ${pick(WANT)}; ${pick(BLOCK)}; ${pick(TWIST)}`;
      const names = given.length ? given : NAMES.filter(n => !usedNames.includes(n[1])).sort(() => Math.random() - .5).slice(0, 8);
      const p = await ask(writer, `You plan an animated film set in Cambodia. Write in English.
${base ? `This is the NEXT CHAPTER of "${previous.title.en || previous.title.km}". Cast: ${Object.entries(base.cast).map(([r, c]) => `${r} = ${c.name.en} (${c.look})`).join('; ')}.
What already happened, in order: ${base.titles.slice(-24).join('; ')}.
The last scene ended like this: ${base.last.beats.map(b => b.en || b.km).filter(Boolean).slice(-4).join(' ')}
Something new must happen because of that ending. Do not repeat earlier events.` : ''}
${wish ? `The user asked for: ${wish}\nFollow this idea faithfully.` : `Story ingredients, use all of them: ${draw}.`}
${!base && old.length ? `Stories already made, yours must be clearly different:\n${old.slice(-10).map(x => '- ' + x).join('\n')}` : ''}${why ? `\nYour last plan was rejected: ${why.message}` : ''}

Rules
- Exactly ${count} scenes forming ONE chain of cause and effect:
${shape(count)}
Every "event" is one sentence of 12 to 25 words that says what happens and why it follows from the scene before it.
- Every scene has a different event. Do not write two scenes of planning, two scenes of searching or two celebrations.
- Move between places. Neighbouring scenes must not share the same place. Pick the place where the event really happens. time goes forward naturally.
- Family friendly, warm, concrete. No politics, no health cures, no real people.
- premise: one sentence of 15 to 30 words with the hero, the goal and the obstacle.
${base ? '' : `- Cast: h = hero, f = friend, e = elder relative. Choose a different name for each from the list: ${names.map(n => `${n[1]} (${n[2] === 'f' ? 'female' : 'male'})`).join(', ')}. Looks must fit the gender.`}
- props: 0 to 2 objects that are really visible in that scene.
- When people travel, say how in the event (by motorbike, bicycle, car, tuk-tuk, truck, ox-cart or boat) and use an outdoor place such as road, town, bridge or river.`,
        obj({
          premise: str, title: str,
          ...(base ? {} : { cast: obj({ h: obj({ name: en(names.map(n => n[1])), look: en(HERO) }), f: obj({ name: en(names.length > 2 ? names.map(n => n[1]) : NAMES.map(n => n[1])), look: en([...HERO, 'rabbit', 'monkey', 'robot']) }), e: obj({ name: en(names.length > 2 ? names.map(n => n[1]) : NAMES.map(n => n[1])), look: en(ELDER) }) }) }),
          scenes: arr(obj({ title: str, event: str, place: en(PLACES), time: en(TIMES), weather: en(WEATHERS), mood: en(MOODS), props: arr(en(PROPS), 0, 2) }), count, count),
        }), { signal, temperature: .8, max: 700 + count * 190 });
      const near = base ? { k: 0 } : closest(p.premise, old);
      if (near.k > .5) throw new Reject(`it is too close to "${near.text}"`);
      const seen = [...(base ? base.titles : [])];
      p.scenes.forEach((s, k) => { const c = closest(s.title + ' ' + s.event, p.scenes.slice(0, k).map(x => x.title + ' ' + x.event)); if (c.k > .5) throw new Reject(`scene ${k + 1} repeats "${c.text}"`); if (seen.some(t => t.toLowerCase() === s.title.toLowerCase())) throw new Reject(`the scene title "${s.title}" was already used`); seen.push(s.title); });
      p.names = names; return p;
    });

    // Weather and objects must come from the story, not from the model's habit of picking the same ones.
    for (const s of plan.scenes) {
      const said = `${s.title} ${s.event}`.toLowerCase();
      s.props = s.props.filter(p => (PROP_WORDS[p] || new RegExp('\\b' + p)).test(said));
      const need = { storm: /storm|thunder|lightning|flood/, rain: /rain|storm|flood|wet/, fog: /fog|mist/ }[s.weather]; if (need && !need.test(said)) s.weather = 'clear';
    }

    // Settings never repeat: the same place comes back only at another time or in other weather.
    const T = Object.keys(TIMES), W = ['clear', 'wind', 'fog', 'rain'], used = new Set(previous?.scenes.map(s => `${s.place}|${s.time}|${s.weather}`)); let before = previous?.scenes.at(-1);
    for (const s of plan.scenes) {
      const clash = () => used.has(`${s.place}|${s.time}|${s.weather}`) || (before && before.place === s.place && before.time === s.time);
      for (let i = 0; clash() && i < 16; i++) { s.time = T[(T.indexOf(s.time) + 1) % 4]; if (i % 4 === 3) s.weather = W[(W.indexOf(s.weather) + 1) % W.length]; }
      used.add(`${s.place}|${s.time}|${s.weather}`); before = s;
    }

    const cast = base ? Object.fromEntries(Object.entries(base.cast).map(([r, c]) => [r, { km: c.name.km, en: c.name.en, gender: c.gender, look: c.look }])) : makeCast(plan);
    const roles = ROLES.filter(r => cast[r]), who = roles.map(r => `${r} = ${cast[r].en} (${cast[r].look}, ${cast[r].gender === 'f' ? 'female' : 'male'})`).join('; ');

    // 2. Script, one scene at a time: each line in English first, then in Khmer
    const names = roles.map(r => `${cast[r].en} = ${cast[r].km}`).join(', ');
    const said = base ? [...base.lines] : [], khmerSeen = new Set(previous?.scenes.flatMap(s => s.beats.map(b => b.km)).filter(Boolean)), out = [], t0 = Date.now();
    const KHMER = `Khmer: natural simple spoken Khmer, the way village people talk, same meaning as the English but not word by word. Khmer script only: no Thai, Lao, Chinese or English letters. 20 to 80 characters, ending with ។ or ! or ?
Names in Khmer, always exactly: ${names}. A speaker says ខ្ញុំ for "I". Children call an old man តា, an old woman យាយ, a father ពុក, a mother ម៉ែ. Elders call a child ចៅ or កូន. For "yes": a female speaker says ចាស, a male speaker says បាទ.`;
    const exact = text => { const w = wordsFor(text); return w ? `\nUse exactly these Khmer words: ${w}.` : ''; };
    let tail = previous ? previous.scenes.at(-1).beats.filter(b => b.km).slice(-2).map(b => b.km) : [];
    for (const [i, s] of plan.scenes.entries()) {
      const left = i ? ` · នៅសល់ប្រហែល ${Math.max(1, Math.round((Date.now() - t0) / i * (count - i) / 60000))} នាទី` : '';
      progress(`កំពុងសរសេរឈុត ${i + 1}/${count}${left}`, planShare + (i / count) * (1 - planShare));
      const r = await attempt(3, signal, async (k, why) => {
        const r = await ask(writer, `You are a Cambodian screenwriter. Write scene ${i + 1} of ${count} of the animated film "${plan.title}". ${plan.premise}
Characters: ${who}. n = narrator.
${i ? `Already shown: ${plan.scenes.slice(0, i).map(x => x.event).join(' ')}` : base ? 'This scene continues directly from the last chapter.' : 'This is the first scene. The narrator introduces the hero by name.'}
Event of THIS scene, "${s.title}" (place: ${s.place}, time: ${s.time}): ${s.event}
${i < count - 1 ? `Comes later, do not show it yet: ${plan.scenes[i + 1].event}` : 'This is the last scene. Finish it clearly.'}
${tail.length ? `Last Khmer lines before this scene: ${tail.join(' ')}` : ''}${why ? `\nYour last try was rejected: ${why.message}` : ''}

Rules
- Exactly 6 beats. The first is the narrator saying what happens now. At least 3 beats are spoken by characters, who talk to each other and answer the line before.
- line: one short English sentence of 7 to 16 simple words. No new information that contradicts the event. Never repeat an earlier line.
- ${KHMER}${exact(`${s.title} ${s.event} ${plan.premise}`)}
- actor and action: who is seen doing what during the line. The action must match the words (watering = water, digging = dig, repairing = hammer, planting = plant, exercising = jacks or stretch, riding or driving = motorbike, bicycle, car, tuktuk, truck, tractor, oxcart or row). People stay on the vehicle while they talk. When someone only speaks use talk, point, think or nod.
- title_km: the scene title in Khmer, 2 to 5 words.${i ? '' : ` film_km: the film title "${plan.title}" in Khmer, 2 to 5 words.`}`,
          obj({ ...(i ? {} : { film_km: str }), title_km: str, beats: arr(obj({ who: en(['n', ...roles]), line: str, khmer: str, actor: en(roles), action: en(ACTIONS), emotion: en(EMOTIONS) }), 6, 6) }), { signal, temperature: .65 + k * .1, max: 2200 });
        const fresh = []; for (const b of r.beats) { b.line = b.line.replace(/["“”]/g, '').trim(); if (b.line && closest(b.line, [...said, ...fresh.map(x => x.line)]).k <= .72) fresh.push(b); }
        if (fresh.length < 5) throw new Reject('lines repeated earlier lines'); if (fresh.filter(b => b.who !== 'n').length < 2) throw new Reject('too few spoken lines');
        r.beats = fresh; return r;
      });
      // Only lines with broken Khmer are asked for again.
      const accept = (v, n) => { v = cleanKhmer(v); if (v && !END.test(v)) v += '។'; return badKhmer(v) || khmerSeen.has(v) || r.beats.some((b, j) => j !== n && b.km === v) ? '' : v; };
      r.beats.forEach((b, n) => { b.km = accept(b.khmer, n); });
      for (let k = 0; k < 3; k++) {
        const todo = r.beats.filter(b => !b.km); if (!todo.length) break; progress(`កំពុងកែភាសាខ្មែរ ឈុត ${i + 1}/${count}${left}`, planShare + ((i + .8) / count) * (1 - planShare));
        const fix = await attempt(2, signal, () => ask(writer, `Write these film lines in Khmer.\n${KHMER}${exact(todo.map(b => b.line).join(' '))}\nScene: ${s.event}\n${todo.map((b, j) => `${j + 1}. [${b.who === 'n' ? 'narrator' : cast[b.who].en + ' speaks'}] ${b.line}`).join('\n')}\nReturn exactly ${todo.length} lines in the same order, without the speaker's name.`, obj({ khmer: arr(str, todo.length, todo.length) }), { signal, temperature: .4 + k * .2, max: 200 + todo.length * 200 }));
        todo.forEach((b, j) => { b.km = accept(fix.khmer[j], r.beats.indexOf(b)); });
      }
      const lines = r.beats.filter(b => b.km), title = v => { v = cleanKhmer(v).replace(END, ''); return badKhmer(v) ? '' : v.slice(0, 60); };
      if (lines.length < 4) throw new Error(`AI សរសេរខ្មែរឈុត ${i + 1} មិនបានល្អ។ សូមព្យាយាមម្តងទៀត។`);
      if (!i) plan.title_km = title(r.film_km) || `រឿងរបស់${cast.h.km}`;
      lines.forEach(b => { khmerSeen.add(b.km); said.push(b.line); }); tail = lines.slice(-2).map(b => b.km);
      // the narrator's line names who is seen: the first name in it wins over the model's choice
    for (const b of lines) if (b.who === 'n') b.actor = subject(b, cast, roles);
    out.push(stageScene(s, lines, title(r.title_km) || `ឈុតទី ${i + 1}`, i, count, roles));
    }
    await remember({ at: new Date().toISOString(), title: plan.title, premise: plan.premise, names: roles.map(r => cast[r].en), events: plan.scenes.map(s => s.event) });
    return { title_km: plan.title_km, title_en: plan.title, cast: roles.map(r => ({ role: r, name_km: cast[r].km, name_en: cast[r].en, gender: cast[r].gender, look: cast[r].look })), scenes: out };
  } finally {
    // Give the graphics memory back for video export.
    fetch(HOST + '/api/generate', { method: 'POST', body: JSON.stringify({ model: writer, keep_alive: 0 }) }).then(r => r.text()).catch(() => {});
  }
}

function makeCast(plan) {
  const out = {}, taken = new Set();
  for (const r of ['h', 'f', 'e']) {
    const { name, look } = plan.cast[r], all = [...plan.names, ...NAMES], animal = ['rabbit', 'monkey', 'robot'].includes(look), g = FEMALE.has(look) ? 'f' : 'm';
    const fits = n => !taken.has(n[1]) && (animal || n[2] === g);
    const n = all.find(x => x[1] === name && fits(x)) || all.find(fits); taken.add(n[1]);
    const elder = { grandma: ['យាយ', 'Grandma '], grandpa: ['តា', 'Grandpa '] }[look] || ['', ''];
    out[r] = { km: elder[0] + n[0], en: elder[1] + n[1], gender: animal ? n[2] : g, look };
  }
  if (out.f.look === out.h.look) out.f.look = { girl: 'girl2', girl2: 'girl', boy: 'farmer', farmer: 'boy', sporty: 'boy', sportyf: 'girl' }[out.h.look];
  return out;
}

// ---------- one job at a time; long stories (>10 scenes) run in resumable 10-scene batches ----------
async function writeLocalBatched({ idea, scenes, previous, signal, progress, batchId = null }) {
  const totalTarget = Math.max(4, Math.min(MAX_STORY_SCENES, Number(scenes) || 8));
  if (totalTarget <= STORY_BATCH_SIZE && !batchId) {
    return writeLocal({ idea, scenes: totalTarget, previous, signal, progress });
  }
  const activeBatchId = batchId || createBatchId('local');
  const resumed = loadBatchState(activeBatchId);
  const accScenes = resumed ? [...resumed.scenes] : [];
  let accCast = resumed?.cast || [];
  let titleKm = resumed?.title_km || '';
  let titleEn = resumed?.title_en || '';
  const totalBatches = Math.ceil(totalTarget / STORY_BATCH_SIZE);
  let completedBatches = resumed?.completedBatches || 0;

  while (accScenes.length < totalTarget) {
    signal.throwIfAborted();
    const chunkSize = Math.min(STORY_BATCH_SIZE, totalTarget - accScenes.length);
    const handoffPrev = accScenes.length
      ? buildBatchHandoff({ titleKm, titleEn, cast: accCast, scenes: accScenes })
      : previous;
    const baseK = accScenes.length / totalTarget;
    const shareK = chunkSize / totalTarget;
    const part = await writeLocal({
      idea,
      scenes: chunkSize,
      previous: handoffPrev,
      signal,
      progress: (t, k) => progress(`វគ្គ ${completedBatches + 1}/${totalBatches} · ${t}`, baseK + k * shareK),
    });
    if (!titleKm) titleKm = part.title_km;
    if (!titleEn) titleEn = part.title_en;
    if (!accCast.length) accCast = part.cast;
    accScenes.push(...part.scenes.slice(0, totalTarget - accScenes.length));
    completedBatches++;
    saveBatchState(activeBatchId, { title_km: titleKm, title_en: titleEn, cast: accCast, scenes: accScenes, completedBatches, totalBatches, targetScenes: totalTarget });
  }
  deleteBatchState(activeBatchId);
  return { title_km: titleKm, title_en: titleEn, cast: accCast, scenes: accScenes, batchId: activeBatchId, completedBatches, totalBatches };
}

let job = null;
export const jobState = () => job && { id: job.id, state: job.state, text: job.text, k: job.k, error: job.error, next: job.next, started: job.started, batchId: job.batchId || null, ...(job.state === 'done' ? { result: job.result, previous: job.previous } : {}) };
export function startJob({ idea, scenes, previous, batchId = null }) {
  if (job?.state === 'running') throw new Error('AI កំពុងសរសេររឿងមួយរួចហើយ។');
  const stop = new AbortController(), me = job = { id: Date.now().toString(36), state: 'running', text: 'កំពុងបើក AI', k: 0, next: !!previous, previous, started: Date.now(), batchId: batchId || (Number(scenes) > STORY_BATCH_SIZE ? createBatchId('local') : null), stop };
  writeLocalBatched({ idea, scenes, previous, batchId: me.batchId, signal: stop.signal, progress: (text, k) => { me.text = text; me.k = k; } })
    .then(r => { me.result = r; me.state = 'done'; me.k = 1; })
    .catch(e => { me.state = stop.signal.aborted ? 'cancelled' : 'error'; me.error = stop.signal.aborted ? '' : e instanceof Reject || e instanceof SyntaxError ? 'AI សរសេររឿងមិនបានល្អ។ សូមព្យាយាមម្តងទៀត។' : /fetch failed|terminated|ECONN/i.test(e.message) ? 'Ollama បានបិទ។ សូមបើកវាម្តងទៀត។' : e.message; if (!stop.signal.aborted) console.error('[local-ai]', e); });
  return jobState();
}
export function clearJob() { if (job?.state === 'running') job.stop.abort(new Error('cancelled')); job = null; }

export function subject(b, cast, roles) {
  const first = (text, key) => roles.map(r => [String(text || '').indexOf(cast[r][key]), r]).filter(x => x[0] >= 0).sort((p, q) => p[0] - q[0])[0]?.[1];
  return first(b.line, 'en') || first(b.km, 'km') || b.actor;
}
