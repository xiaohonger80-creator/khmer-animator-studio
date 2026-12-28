import { RIDES, STAY_ON } from './vehicles.js';
import { INFO, infoOf, inUse, CARGO_PROPS } from './names.js';
// Places the actors of a written scene: who stands where, who walks in, and which action is seen.
// Picks an action from the words when the model chose a vague one.
const RIDE_VERB = '(?:rid(?:e|es|ing)|rode|driv(?:e|es|ing)|drove|travels?|travell?ing|gets? (?:on|in|into)|climbs? (?:on|in|into)|sets? off|leaves?|heads?|hurr(?:y|ies)|speeds?|arrives?|goes)\\b.{0,60}?\\b';
export const RIDE_HINT = [['motor ?(?:bike|cycle)s?|moto|scooter', 'motorbike'], ['bicycles?|bikes?', 'bicycle'], ['tuk[- ]?tuks?|remorque', 'tuktuk'], ['(?:truck|lorry|pickup)s?', 'truck'], ['tractors?', 'tractor'], ['(?:ox|oxen|bullock|buffalo)[- ]?carts?', 'oxcart'], ['cars?|taxis?|vans?', 'car'], ['boats?|canoes?', 'row']].map(([n, a]) => [new RegExp('\\b' + RIDE_VERB + '(?:' + n + ')\\b', 'i'), a]).concat([[/\b(boat|canoe)s?\b.{0,30}\b(glides?|sails?|drifts?|moves?|floats?|crosses)\b|\bsail(s|ing)?\b.{0,40}\b(boat|river|sea|lake|water)/i, 'row']]);
const HINT = [[/\b(shoots?|draws?|aims?)\b.*\b(bow|arrow)/, 'bow'], [/\b(swings?|draws?|fights? with)\b.*\bsword/, 'sword'], [/\b(throws?|thrusts?)\b.*\bspear/, 'spear'], [/\b(chops?|chopping|cuts? (?:down|wood))\b/, 'axe'], [/\braises?\b.*\bshield/, 'shield'], [/\bslingshot/, 'slingshot'], [/\bswims?\b|swimming/, 'swim'], [/\b(kicks?|kicking|plays?|playing)\b.*\b(foot)?ball/, 'kick'], [/\bclimb(s|ing)?\b.*\b(ladder|tree|roof|stairs)/, 'climb'], [/\bharvest(s|ing)?\b.*\brice|\bcut(s|ting)?\b.*\brice/, 'harvest'], [/\b(casts?|throws?)\b.*\bnet/, 'net'], [/\bumbrella/, 'umbrella'], [/\b(types?|typing)\b|\bcomputer|laptop/, 'type'], [/\bbuckets?\b.*\bwater|\bwater\b.*\bbuckets?/, 'bucket'], [/\bwater(s|ed|ing)?\b.*\b(plant|seed|flower|garden|crop|tree|rice|rose|lotus|field)/, 'water'], [/\b(dig|digs|digging|dug)\b/, 'dig'], [/\bplant(s|ed|ing)?\b.*\b(seed|tree|rice|flower)/, 'plant'], [/\b(sweep|sweeps|sweeping)\b/, 'sweep'], [/\b(cook|cooks|cooking|stir|stirs)\b/, 'cook'], [/\b(hammer|repair|repairs|fixes|nails|builds)\b/, 'hammer'], [/\b(paints|painting|draws|drawing)\b/, 'paint'], [/\b(rows|rowing|paddles)\b/, 'row'], [/\b(dances|dancing)\b/, 'dance'], [/\b(cries|crying|weeps)\b/, 'cry'], [/\b(laughs|laughing)\b/, 'laugh'], [/\b(runs|running|races)\b/, 'run'], [/\b(reads|reading)\b/, 'read'], [/\b(writes|writing)\b/, 'write'], [/\b(sleeps|sleeping)\b/, 'sleep'], [/\b(exercises|exercising)\b/, 'jacks'], [/\b(walks|walking|goes|arrives)\b/, 'walk']];
// Large outdoor things never appear inside a room, and boats need water.
export const INSIDE = new Set(['home', 'kitchen', 'school', 'classroom', 'bedroom', 'apartment', 'library', 'palace_hall', 'lab', 'haunted', 'hospital', 'cave', 'cafe', 'office', 'mall', 'restaurant']), OUTDOOR = new Set(['well', 'mango', 'cart', 'ox', 'tent', 'ship', 'bridge', 'brokenbridge', 'fire', 'compost', 'motorbike', 'bicycle', 'car', 'tuktuk', 'truck', 'tractor', 'oxcart', 'bus', 'plane', 'house', 'tree', 'skyscraper', 'fountain', 'busstop', 'crane', 'streetlight', 'trafficlight', ...Object.keys(INFO).filter(k => INFO[k].out || INFO[k].sea)]), WATER = new Set(['boat', 'bridge', 'brokenbridge']);
export const fits = (prop, place) => infoOf(prop)?.sea ? (place === 'river' || place === 'lake') : WATER.has(prop) ? ['river', 'lake', 'forest'].includes(place) && (prop !== 'boat' || place === 'river' || place === 'lake') : !(INSIDE.has(place) && OUTDOOR.has(prop));
const CLOSE = .5; // after a straight cut the walk is already going on, so it starts in view
const ROOMY = new Set(['bed', 'tv', 'computer']), isRide = a => Object.hasOwn(RIDES, a);
const ARRIVE = /មក|ជួប|ចូល|លេច|ប្រទះ|ទៅដល់|arriv|meets?\b|met\b|comes?\b|came\b|appear/i;
const VAGUE = new Set(['idle', 'talk', 'nod', 'think', 'point', 'hold']), MOVE = new Set(['walk', 'run', 'sneak', 'push', 'umbrella', 'bucket']);
const CARRY_ACT = a => /^(?:wear|shoulder|head|hold):/.test(a || '');
const MOVE_WORDS = /ដើរ|រត់|ទៅ|មក|ចូល|ចេញ|ត្រឡប់|ឆ្លង|\b(?:walks?|walking|runs?|running|ran|went|go(?:es|ing)?|came|comes?|arriv(?:e|es|ed)|returns?|heads?)\b/i;
const isMove = (a, text = '') => MOVE.has(a) || (CARRY_ACT(a) && MOVE_WORDS.test(text));
export function stageScene(s, lines, title_km, i, count, roles) {
  // what the narrator says about riding decides the vehicle, the place and who sits together
  lines = lines.map(b => { const r = b.who === 'n' && !b.exact && !isRide(b.action) && RIDE_HINT.find(([re]) => re.test(b.line)); return r ? { ...b, action: r[1] } : b; });
  const ride = lines.find(b => isRide(b.action)); let place = s.place; if (ride) { if (ride.action === 'row' || ride.action === 'motorboat') place = place === 'lake' ? 'lake' : 'river'; else if (INSIDE.has(place) || ['river', 'lake', 'ruins', 'planet', 'festival', 'market'].includes(place)) place = ['car', 'tuktuk', 'bus'].includes(ride.action) ? 'town' : 'road'; }
  const part = r => lines.reduce((n, b) => n + (b.who === r ? 9 : 0) + (b.actor === r ? 3 : 0) + (b.also?.some(a => a.role === r) ? 2 : 0) + (b.with?.includes(r) ? 1 : 0), 0);
  const most = roles.filter(r => part(r)).sort((a, b) => part(b) - part(a)).slice(0, 6), seen = roles.filter(r => most.includes(r) || lines.some(b => b.who === r)), n = seen.length;
  const spots = { 1: [0], 2: [-.45, .42], 3: [-.72, 0, .7], 4: [-.9, -.3, .3, .9] }[n] || seen.map((_, k) => -.96 + k * 1.92 / (n - 1)), at = {}, step = n > 4 ? .12 : .22, off = {};
  seen.forEach((r, k) => { at[r] = spots[k]; });
  const firstTxt = `${lines[0].km || ''} ${lines[0].line || ''}`;
  const enters = isRide(lines[0].action) ? lines[0].actor : isMove(lines[0].action, firstTxt) || (i % 2 === 0 && s.cut !== 'cut' && !s.stay && !lines[0].exact && VAGUE.has(lines[0].action) && !HINT.some(([re, a]) => !MOVE.has(a) && re.test(lines[0].line.toLowerCase()))) ? lines[0].actor : null;
  // whoever is first named later, with a word of arriving, walks in at that moment
  const here = b => [b.who, b.actor, ...(b.with || []), ...(b.also || []).map(a => a.role)], late = {}, gang = enters && !isRide(lines[0].action) ? (lines[0].also || []).filter(a => isMove(a.action, firstTxt) && seen.includes(a.role)).map(a => a.role) : [];
  seen.forEach((r, k) => { const i = lines.findIndex(b => here(b).includes(r)); if (i > 0 && !ride && lines[i].who === 'n' && ARRIVE.test(lines[i].km + ' ' + lines[i].line)) { late[r] = i; off[r] = spots[k] > 0 ? 1.4 : -1.4; } });
  let driving = null; const seats = ride ? RIDES[ride.action].seats.length : 0;
  // "he drives over to fetch them": the others wait, and get on when they are told to
  const solo = ride?.solo; let waiting = false; if (solo) { const w = seen.filter(r => r !== ride.actor); w.forEach((r, k) => { at[r] = spots[seen.indexOf(r)] = w.length < 2 ? .6 : .42 + k * .56 / (w.length - 1); }); }
  // those travelling together get the seats first; whoever has no seat and no line waits out of view
  const aboard = ride ? seen.filter(r => r !== ride.actor).sort((a, b) => here(ride).includes(b) - here(ride).includes(a)).slice(0, seats) : [];
  if (ride) for (const r of seen) if (r !== ride.actor && !aboard.includes(r) && !lines.some(b => b.who === r || b.actor === r)) off[r] = 1.75;
  const beats = lines.map((b, k) => {
    let action = b.action; if (b.who === 'n' && !b.exact && VAGUE.has(action)) action = HINT.find(([re]) => re.test(b.line.toLowerCase()))?.[1] || action; if (b.who === 'n' && action === 'talk') action = 'idle';
    const acts = []; let to = null;
    if (isRide(action) || (driving && action === 'ride')) { // one driver, the others ride along while there are seats
      if (driving) acts.push({ role: b.actor, action: 'idle', move_to: null, emotion: b.emotion });
      else if (b.solo) { driving = b.actor; waiting = true; at[b.actor] = -.35; acts.push({ role: b.actor, action, move_to: -.35, emotion: b.emotion }); }
      else { driving = b.actor; at[b.actor] = 0; acts.push({ role: b.actor, action, move_to: 0, emotion: b.emotion }); aboard.forEach(r => acts.push({ role: r, action: 'ride', move_to: null, emotion: b.emotion })); }
      if (b.who !== 'n' && b.who !== b.actor) acts.push({ role: b.who, action: 'talk', move_to: null, emotion: 'neutral' });
      return { who: b.who, join: b.join, view: b.view, prop: b.prop, scenic: b.scenic, km: b.km, en: b.line, actions: acts };
    }
    if (waiting && /ឡើង|ជិះ|get in|get on|hop/i.test(b.km + ' ' + b.line)) { waiting = false; aboard.forEach(r => { if (r !== b.who) acts.push({ role: r, action: 'ride', move_to: null, emotion: 'happy' }); }); }
    if (driving && !VAGUE.has(action) && !STAY_ON.has(action)) { if (b.who !== 'n' || (MOVE.has(action) && !/\b(walk|run)|ដើរ|រត់|ចុះពី/i.test(b.line + b.km))) action = 'talk'; else { driving = null; seen.filter(r => r !== b.actor).forEach(r => acts.push({ role: r, action: 'walk', move_to: spots[seen.indexOf(r)], emotion: 'neutral' })); } }
    const beatTxt = `${b.km || ''} ${b.line || ''}`;
    if (k === 0 && enters && !isRide(action)) { to = at[b.actor]; if (!MOVE.has(action) && !CARRY_ACT(action)) action = 'walk'; }
    else if (isMove(action, beatTxt)) { const free = seen.length === 1 ? -at[b.actor] || .45 : at[b.actor] + (at[b.actor] > 0 ? step : -step); to = Math.max(-1, Math.min(1, free)); at[b.actor] = to; }
    if (late[b.actor] === k && to === null) to = at[b.actor];
    acts.push({ role: b.actor, action: late[b.actor] === k && VAGUE.has(action) ? 'walk' : action, move_to: to, emotion: b.emotion });
    for (const a of b.also || []) { if (a.role === b.actor || a.role === b.who || !seen.includes(a.role) || off[a.role] === 1.75) continue; let x = null; if (late[a.role] === k || (k === 0 && gang.includes(a.role))) x = at[a.role]; else if (isMove(a.action, beatTxt)) x = at[a.role] = Math.max(-1, Math.min(1, at[a.role] + (at[a.role] > 0 ? step : -step))); acts.push({ role: a.role, action: x !== null && VAGUE.has(a.action) ? 'walk' : a.action, move_to: x, emotion: a.emotion || b.emotion }); }
    for (const r of seen) if (late[r] === k && !acts.some(a => a.role === r)) acts.push({ role: r, action: 'walk', move_to: at[r], emotion: 'neutral' });
    if (b.who !== 'n' && b.who !== b.actor) acts.push({ role: b.who, action: 'talk', move_to: null, emotion: 'neutral' });
    return { who: b.who, join: b.join, view: b.view, prop: b.prop, scenic: b.scenic, km: b.km, en: b.line, actions: acts };
  });
  const start = Object.fromEntries(seen.map((r, k) => [r, off[r] ?? (s.cut === 'cut' && !isRide(lines[0].action) && (r === enters || gang.includes(r)) ? spots[k] - CLOSE * (spots[seen.indexOf(enters)] <= 0 ? 1 : -1) : r === enters ? (isRide(lines[0].action) || spots[k] <= 0 ? -1.35 : 1.35) : gang.includes(r) ? (spots[seen.indexOf(enters)] <= 0 ? -1.35 : 1.35) * (1.22 + gang.indexOf(r) * .12) : spots[k])]));
  const inHands = new Set(lines.flatMap(b => [b, ...(b.also || [])]).map(a => inUse(a.action || ''))); // not a second one on the ground
  const rawProps = [...new Set(lines.some(b => b.action === 'sleep') && ['home', 'hospital'].includes(place) ? ['bed', ...s.props] : s.props)].filter(p => fits(p, place) && !(infoOf(p)?.hand && inHands.has(p)) && !(ROOMY.has(p) && !INSIDE.has(place)) && p !== ride?.action && !(ride && (p === 'cart' || p === 'boat' || p === 'ox')));
  if (ride) rawProps.sort((a, b) => (CARGO_PROPS.has(b) ? 1 : 0) - (CARGO_PROPS.has(a) ? 1 : 0));
  return { title_km, title_en: s.title, place, time: s.time, weather: s.weather, mood: s.mood, cut: s.cut, label: s.label, actors: seen.map(r => ({ role: r, x: start[r] })), props: rawProps.slice(0, n > 4 ? 2 : 3).map((name, k) => ({ name, x: +([1, -1, 0][k] * (.95 - Math.min(.2, Math.max(0, ((infoOf(name)?.w || 0) - 30) / 300))) + (k > 1 ? n === 2 || n === 4 ? 0 : n === 3 ? .36 : .5 : 0)).toFixed(2) })), growth_start: i / count, growth_end: (i + 1) / count, beats };
}
