// Reads a pasted story from beginning to end before anything is drawn: what kind of story it is, where it lives, who matters and
// what they are like, and how the feeling rises and falls. Scenes and characters are then made from that whole picture.
import { mentions, kind, isGirl } from './people.js';
import { placesIn } from './cuts.js';
import { analyzeKhmerName, analyzeDialogueForCharacter } from './khmer-identity.js';

const KIND = {
  ghost: ['រន្ធត់', /ខ្មោច|វិញ្ញាណ|បណ្តាសា|បណ្ដាសា|លងបន្លាច|ស្រមោលខ្មៅ|ផ្ទះចាស់|អាប|កាសូ|ប្រេត|ព្រាយ|តៃហោង|កន្ទោងខៀវ|ម៉ាំមី|ហ្សុំប៊ី|វ៉ាំផាយអឺ|គ្រោងឆ្អឹង|វាលផ្នូរ|ដើមជ្រៃ|ផ្នូរ|មេធ្មប់|ghost|haunted|curse|krasue|preta|mummy|zombie|vampire|skeleton|cemetery|crypt|asylum/gi], comedy: ['កំប្លែង', /កំប្លែង|សើចក្អាក|អស់សំណើច|ឡប់ៗ|ច្រឡំ|គួរឱ្យអស់សំណើច|funny|silly|joke/gi],
  folk: ['រឿងព្រេង', /ព្រេងនាយ|ស្តេច|ស្ដេច|ព្រះរាជា|ព្រះនាង|វេទមន្ត|ទេវតា|ទន្សាយ|ខ្លា(?!ច|ំង)|យក្ស|once upon|king|princess|magic/gi], adventure: ['ផ្សងព្រេង', /ផ្សងព្រេង|កំណប់|ផែនទី|រូងភ្នំ|ដំណើរផ្សង|គ្រោះថ្នាក់|ភពផ្កាយ|យានអវកាស|treasure|map|cave|adventure|spaceship/gi],
  farm: ['កសិកម្ម', /កសិករ|ដំណាំ|ស្រែ(?!ក)|ចម្ការ|ជីកំប៉ុស|គ្រាប់ពូជ|ភ្ជួរ|ច្រូត|ស្រោចទឹក|farmer|crops?|harvest|field/gi], health: ['កីឡា និងសុខភាព', /ហាត់ប្រាណ|កីឡា|ប្រកួត|បាល់ទាត់|សុខភាព|ម៉ារ៉ាតុង|គ្រូបង្វឹក|exercise|football|match|training|health/gi],
  love: ['ស្នេហា', /ស្នេហា|សង្សារ|ស្រឡាញ់គ្នា|រៀបការ|មង្គលការ|\blove\b|wedding|married/gi], family: ['មនោសញ្ចេតនា', /ម្តាយ|ម្ដាយ|ឪពុក|គ្រួសារ|កូន|នឹករលឹក|ទឹកភ្នែក|អាណិត|family|mother|father|tears/gi],
};
const USUAL = { ghost: 'tense', comedy: 'funny', adventure: 'tense', health: 'happy', love: 'calm', family: 'calm', farm: 'calm', folk: 'calm' };
// A word only counts when the story does not deny it ("មិនខ្លាច").
const NOT = /(?:មិន|អត់|លែង|គ្មាន|កុំ|\bnot\b|\bnever\b|\bno\b)[^\s។]{0,6}\s?$/i;
const FEEL = {
  tense: /ខ្មោច|អាប|ប្រេត|ព្រាយ|ម៉ាំមី|ហ្សុំប៊ី|វ៉ាំផាយអឺ|តៃហោង|ភ័យ|ខ្លាច|គ្រោះ|បាត់ខ្លួន|ព្យុះ|ជួយផង|រត់គេច|ដេញ|ញាប់ញ័រ|ស្រែកឱ្យ|ទឹកជំនន់|ឆេះផ្ទះ|scared|danger|afraid|storm|escape|mummy|zombie|vampire|haunted/gi, sad: /យំ|ទឹកភ្នែក|សោក|កម្សត់|ស្លាប់|លាចាកលោក|ឈឺធ្ងន់|អស់សង្ឃឹម|បាត់បង់|ឯកា|ស្រងូត|នឹករលឹក|\bsad|cry|died|lonely|lost hope/gi,
  funny: /កំប្លែង|សើចក្អាក|អស់សំណើច|ឡប់ៗ|funny|silly/gi, epic: /ឈ្នះ|ជោគជ័យ|វីរបុរស|ជ័យជម្នះ|ជ័យជំនះ|សម្រេចបាន|victory|won\b|succeed/gi, happy: /សប្បាយ|រីករាយ|សើច(?!ចំអក)|ញញឹម|អបអរ|អរគុណ|សុភមង្គល|happy|smil|laugh|thank/gi,
};
const count = (re, text) => { let n = 0; for (const m of text.matchAll(re)) if (!NOT.test(text.slice(Math.max(0, m.index - 14), m.index))) n++; return n; };
const feel = text => Object.entries(FEEL).map(([m, re]) => [m, count(re, text) * (m === 'happy' ? .8 : 1)]).sort((a, b) => b[1] - a[1])[0];

const digits = s => +s.replace(/[០-៩]/g, d => d.charCodeAt(0) - 0x17e0), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CHILD_OF = /^\s*(?:គឺ)?ជា(?:កូន|ចៅ|សិស្ស)|^\s*(?:រៀន|ទៅសាលា)/, WORK = [[/^[^។!?]{0,24}?(?:ជា|ធ្វើជា|ធ្វើការជា|is a|was a|the)\s*(?:អ្នក)?\s*(?:កសិករ|ស្រែ|ចម្ការ|នេសាទ|farmer|fisherman)/i, 'farmer'], [/^[^។!?]{0,24}?(?:ជា|is a|was a)\s*(?:គ្រូពេទ្យ|វេជ្ជបណ្ឌិត|doctor)/i, 'doctor'], [/^[^។!?]{0,24}?(?:ជា|is a|was a)\s*(?:ប៉ូលិស|ប៉ូលីស|ទាហាន|police|soldier)/i, 'police'], [/^[^។!?]{0,24}?(?:ជា|is an?|was an?)\s*(?:កីឡាករ|កីឡាការិនី|athlete|runner)/i, 'sporty'], [/^[^។!?]{0,24}?(?:ជា|is a|was a)\s*(?:ស្តេច|ស្ដេច|king)/i, 'king']];
const PARENT = n => new RegExp(`(?:កូន(?:ប្រុស|ស្រី|ៗ)?|ភរិយា|ប្រពន្ធ|ប្តី|ប្ដី|ស្វាមី)(?:តូច|ច្បង|ពៅ)?\\s*(?:របស់|នៃ)\\s*${esc(n)}|${esc(n)}[^។!?]{0,20}មាន(?:កូន|ប្រពន្ធ|ភរិយា|ប្តី|ប្ដី)|${esc(n)}'s (?:son|daughter|wife|husband|child)`, 'i');
const GRAND = n => new RegExp(`ចៅ(?:ប្រុស|ស្រី|ៗ)?\\s*(?:របស់|នៃ)\\s*${esc(n)}|${esc(n)}'s grand(?:son|daughter|child)`, 'i');

// Fills in what the whole text says about each person: reads DIALOGUE FIRST, then name/age/work/children.
export function understandPeople(people, beats, title = '') {
  const prose = beats.map(b => (b.name && !b.phrase ? '' : b.text)).filter(Boolean).join(' '), all = beats.map(b => b.text).join(' ');
  const dlgBeats = beats.map(b => ({ name: b.name || '', text: b.text || '', isDialogue: Boolean(b.name && !b.phrase) }));
  for (const p of people) {
    // STEP 1: Analyze ALL dialogue sentences FIRST (both own speech & how others address this character!)
    const dlg = analyzeDialogueForCharacter({ name: p.name, beats: dlgBeats });
    const nameInfo = analyzeKhmerName(p.name);
    if (dlg.gender) p.girl = dlg.gender === 'f';
    else if (p.girl === null && nameInfo.gender) p.girl = nameInfo.gender === 'f';

    // Explicit role mentioned in dialogue (e.g. "ខ្ញុំជាតារាចម្រៀង", "ខ្ញុំជាសិស្ស")
    if (dlg.roleHint === 'singer') { p.look = 'singer'; p.girl = p.girl ?? true; continue; }
    if (dlg.roleHint === 'doctor') { p.look = p.girl ? 'doctorf' : 'doctor'; continue; }
    if (dlg.roleHint === 'teacher') { p.look = p.girl ? 'teacher' : 'man'; continue; }
    if (dlg.roleHint === 'police') { p.look = 'police'; continue; }
    if (dlg.roleHint === 'farmer' && !p.girl) { p.look = 'farmer'; continue; }

    // STEP 2: Dialogue-backed age overrides ambiguous/colliding names (e.g. "តារា" speaking to "តា" -> young/boy, NOT grandpa!)
    if (dlg.ageHint === 'elder') {
      p.look = p.girl ? 'grandma' : 'grandpa';
      continue;
    }
    if (dlg.ageHint === 'child' || dlg.ageHint === 'young') {
      const preferChild = dlg.ageHint === 'child' || nameInfo.isYoung;
      if (!p.look || ['grandma', 'grandma2', 'grandpa', 'grandpa2', 'mother', 'father', 'woman', 'man'].includes(p.look)) {
        p.look = preferChild ? (p.girl ? 'kidf' : 'kid') : (p.girl ? 'girl' : 'boy');
      } else if (p.girl && ['kid', 'boy'].includes(p.look)) {
        p.look = p.look === 'boy' ? 'girl' : 'kidf';
      } else if (!p.girl && ['kidf', 'girl'].includes(p.look)) {
        p.look = p.look === 'girl' ? 'boy' : 'kid';
      }
      continue;
    }
    if (dlg.ageHint === 'adult' && !p.look) {
      p.look = p.girl ? 'woman' : 'man';
    }

    // STEP 3: Structural name/title check — strictly separates "តារា"/"សុជាតា"/"ចៅហ្វាយ" from genuine "តា"/"យាយ"/"ចៅ"
    if (nameInfo.isCelebrity) { p.look = 'singer'; continue; }
    if (nameInfo.isBossOrOfficial) { p.look = p.girl ? 'officef' : 'office'; continue; }
    if (nameInfo.isElderF) { p.look = 'grandma'; p.girl = true; continue; }
    if (nameInfo.isElderM) { p.look = 'grandpa'; p.girl = false; continue; }
    if (nameInfo.isYoung) {
      if (!p.look || ['grandma', 'grandma2', 'grandpa', 'grandpa2', 'mother', 'father', 'woman', 'man'].includes(p.look)) {
        p.look = p.girl ? 'kidf' : 'kid';
      } else if (p.girl && ['kid', 'boy'].includes(p.look)) {
        p.look = p.look === 'boy' ? 'girl' : 'kidf';
      } else if (!p.girl && ['kidf', 'girl'].includes(p.look)) {
        p.look = p.look === 'girl' ? 'boy' : 'kid';
      }
      continue;
    }

    if (['mother', 'father'].includes(p.noun) && new RegExp(`(?:${[p.name, ...p.alias].map(esc).join('|')})(?:ដ៏)?ចាស់|(?:old|elderly) (?:mother|father)`, 'i').test(prose)) p.look = p.noun === 'mother' ? 'grandma' : 'grandpa';
    if (p.noun) continue; const names = [p.name, ...p.alias.filter(a => a.length > 3)], after = names.flatMap(n => [...prose.matchAll(new RegExp(esc(n), 'g'))].map(m => prose.slice(m.index + n.length, m.index + n.length + 70)));
    if (!p.look || ['boy', 'girl', 'kid', 'kidf'].includes(p.look)) {
      let age = 0; for (const a of after) { const m = /^[^។!?]{0,30}?អាយុ\s*(?:ប្រហែល|ជាង)?\s*([០-៩\d]{1,3})|^[^.!?]{0,24}?\b(\d{1,2})[- ]years?[- ]old/i.exec(a); if (m) { age = digits(m[1] || m[2]); break; } }
      const she = after.filter(a => /^[^។!?]{0,60}[។!?]\s*(?:នាង(?![ក-៿])|She\b)/.test(a)).length; if (she > 1 && !p.look) p.girl = true;
      const job = after.map(a => WORK.find(([re]) => re.test(a))?.[1]).find(Boolean), g = p.girl, grand = names.some(n => GRAND(n).test(all)), parent = names.some(n => PARENT(n).test(all));
      const want = grand || age >= 55 ? (g ? 'grandma' : 'grandpa') : job === 'farmer' && !g ? 'farmer' : job === 'doctor' ? (g ? 'doctorf' : 'doctor') : job === 'sporty' ? (g ? 'sportyf' : 'sporty') : job && !g ? job : parent || age >= 25 ? (g ? 'woman' : 'man') : age >= 13 ? (g ? 'girl' : 'boy') : age ? (g ? 'kidf' : 'kid') : after.some(a => CHILD_OF.test(a)) ? (g ? 'girl' : 'boy') : null;
      if (want) { p.look = want; p.girl = isGirl(want); }
    }
  }
  // whoever the title names is who the story is about
  const inTitle = title ? mentions(title, people)[0] : null; if (inTitle && people[inTitle.i].n > 1) { const [p] = people.splice(inTitle.i, 1); people.unshift(p); p.main = true; }
  return people;
}

// The whole story at a glance. p is the result of parseText().
export function readStory(p) {
  const scenes = p.episodes.flatMap(e => e.scenes), beats = scenes.flatMap(s => s.beats), text = beats.map(b => b.text).join(' '), whole = `${p.title} ${p.title} ${p.title} ${text}`;
  const scores = Object.entries(KIND).map(([k, [, re]]) => [k, (whole.match(re) || []).length * ({ family: .5, farm: .9, ghost: 1.6, comedy: 1.8, folk: 1.1 }[k] || 1)]).sort((a, b) => b[1] - a[1]), type = scores[0][1] >= 2 ? scores[0][0] : 'family';
  const places = new Map(); for (const s of scenes) for (const x of [...placesIn(s.title + ' ' + s.note), ...s.beats.filter(b => !b.name).flatMap(b => placesIn(b.text))]) if (x.how !== 'talk') places.set(x.place, (places.get(x.place) || 0) + (x.how ? 1 : .4));
  const order = [...places].sort((a, b) => b[1] - a[1]).map(x => x[0]), outside = order.filter(x => !['home', 'kitchen', 'hospital', 'lab', 'school', 'cave', 'haunted', 'road'].includes(x));
  // "they lived in a village by the river": what is said about living there decides where the story is at home
  const live = beats.filter(b => !b.name).map(b => /(?:រស់នៅ|lived|lives|living)[^។!?.]{0,80}/i.exec(b.text)?.[0]).find(x => x && placesIn(x).length), spots = live ? placesIn(live) : [], lives = (spots.find(x => x.place === 'village') || spots.find(x => x.how !== 'near') || spots[0])?.place || null;
  const start = beats.find(b => !b.name), born = start ? placesIn(start.text).filter(x => x.how === 'at' || /ភូមិ|village/i.test(start.text.slice(x.a, x.b)))[0]?.place : null;
  const home = lives || born || outside[0] || (type === 'farm' ? 'field' : 'village');
  // the feeling along the story, in ten steps, and the point where it is darkest
  const size = Math.max(1, Math.ceil(beats.length / 10)), curve = []; for (let i = 0; i < beats.length; i += size) curve.push(feel(beats.slice(i, i + size).map(b => b.text + ' ' + (b.hint || '')).join(' ')));
  const dark = curve.map(([m, n], i) => [['tense', 'sad'].includes(m) ? n * (.6 + i / curve.length) : 0, i]).sort((a, b) => b[0] - a[0])[0], low = dark?.[0] ? Math.min(beats.length - 1, dark[1] * size) : -1;
  const end = feel(beats.slice(-Math.max(2, Math.ceil(beats.length * .15))).map(b => b.text).join(' '));
  const spares = [...new Set([home, ...outside, 'village', 'road'])].slice(0, 5);
  return { type, label: KIND[type][0], usual: USUAL[type], home, lives: lives || born || null, order, spares, low, lowText: low < 0 ? '' : (beats.slice(low, low + size).find(b => feel(b.text)[1]) || beats[low]).text, end: end[1] ? end[0] : 'calm', total: beats.length };
}

// The mood of one scene: its own words first, then what the story around it feels like.
export function moodOf(text, before, story, k) {
  const [m, n] = feel(text); if (n) return m;
  if (k > .88) return story.end === 'tense' ? 'calm' : story.end;
  return before && !['epic', 'funny'].includes(before) ? before : story.usual;
}
export { feel, kind };
