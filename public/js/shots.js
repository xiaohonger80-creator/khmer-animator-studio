import { inUse, infoOf } from './names.js';
// Cuts a scene into short shots, the way an editor would: who or what each phrase is about decides what the camera shows and how close.
// A shot is { t, size, who: [roles], prop }. The plan is a pure function of the timeline, so preview and export agree.
const { abs, max, min, round } = Math;
const PACE = { tense: 1.6, funny: 1.8, epic: 1.8, happy: 2, calm: 2.3, sad: 2.6 }; // seconds a shot is held
const SHORTEST = .95;
const has = s => { const set = new Set(s.split(' ')); return a => set.has(a); };
const FAR = has('kite climb net swim kick float'), BODY_SET = has('walk run sneak dance jump jacks squat stretch lift sweep push fish carry bucket dig shovel harvest hammer drum umbrella sleep cheer sampeah kneel sword spear bow axe shield slingshot');
const BODY = a => BODY_SET(a) || a.startsWith('wear:') || a.startsWith('shoulder:') || a.startsWith('head:');
const small = a => a.startsWith('hold:'), named = has('cook plant pick feed water wash read write type paint give hold lantern eat drink phone pour_water handshake slap'), HANDS = a => small(a) || named(a), FACE = has('cry laugh shock scared angry think door_peek');
const TIGHTER = {
  wide: 'full', full: 'mid', mid: 'close', detail: 'close', close: 'eyes_ecu', prop: 'wide',
  ots: 'close', low_hero: 'close', high_vuln: 'mid', dutch: 'eyes_ecu', two_shot: 'ots',
  eyes_ecu: 'mid', silhouette: 'wide', vertigo: 'close', whip_pan: 'mid',
};

const segKm = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('km', { granularity: 'word' })
  : null;

// Weighted spoken duration estimate for Khmer & Latin text (ignores silent ZW chars & coeng markers, adds punctuation pauses).
// Shared by shots.js and re-exported by stage.js (Fix B5 / #13 — single source, zero circular import).
export function spokenWeight(str) {
  const s = String(str || '').replace(/[\u200B-\u200D\uFEFF]/g, '');
  let w = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], code = ch.charCodeAt(0);
    if (code === 0x17D2) continue; // Khmer subscript joiner (silent)
    if (i > 0 && s.charCodeAt(i - 1) === 0x17D2) { w += .55; continue; } // subscript consonant
    if (code >= 0x17B6 && code <= 0x17D3 || code === 0x17DD) { w += .25; continue; } // dependent vowels/diacritics
    if (/\s/.test(ch)) { w += .12; continue; }
    if (/[។៕!?…]/.test(ch)) { w += 2.8; continue; }
    if (/[,;៖]/.test(ch)) { w += 1.8; continue; }
    if (/["'()«»“”\-–—]/.test(ch)) { w += .05; continue; }
    w += 1;
  }
  return max(.25, w);
}

function segmentWords(text) {
  const s = String(text || '');
  if (!s) return [];
  if (segKm && /[\u1780-\u17FF]/.test(s)) {
    const out = [];
    for (const seg of segKm.segment(s)) {
      out.push({ start: seg.index, end: seg.index + seg.segment.length, text: seg.segment });
    }
    return out;
  }
  return [...s.matchAll(/\S+|\s+/g)].map(m => ({ start: m.index, end: m.index + m[0].length, text: m[0] }));
}

function sliceBySpokenWeight(text, f0, f1) {
  const s = String(text || '');
  if (!s) return '';
  const total = spokenWeight(s);
  const words = segmentWords(s);
  if (!words.length) return s;
  let acc = 0;
  const out = [];
  for (const w of words) {
    const ww = spokenWeight(w.text);
    const mid = (acc + ww * 0.5) / total;
    acc += ww;
    if (mid >= f0 && mid <= f1) out.push(w.text);
  }
  return out.join('');
}

// Where the words may be cut: after punctuation or at a space, weighted by spoken Khmer duration (not raw UTF-16 length!).
function pauses(text) {
  const s = String(text || '');
  const total = spokenWeight(s);
  const out = [];
  for (const m of s.matchAll(/[។!?៖,;.]\s*|\s+/g)) {
    const e = m.index + m[0].length;
    if (e > 4 && e < s.length - 4) out.push(spokenWeight(s.slice(0, e)) / total);
  }
  return out;
}
// Moves a cut to the quietest moment close by, so it falls between words.
function quiet(b, t) { const env = b.clip?.env; if (!env) return t; let best = t, low = Infinity; for (let d = -15; d <= 15; d++) { const v = env[round((t - b.v0) * 50) + d]; if (v === undefined) continue; const q = v + abs(d) * .012; if (q < low) { low = q; best = t + d / 50; } } return best; }

// at(role, t): x of a person. riding(role): is this person on a vehicle. changed: the scene opens in a new place.
export function planShots(seg, cast, lang, { at, riding, changed }) {
  const scene = seg.scene, roles = scene.actors.map(a => a.role), hold = PACE[scene.mood] || 2.5, out = [];
  const used = new Set(seg.beats.flatMap(b => b.acts.map(a => inUse(a.action))));
  const seen = (r, t) => abs(at(r, t)) < 1.02, key = s => s.size + '|' + s.who.join() + '|' + (s.prop || '');
  const add = (t, shot) => {
    shot = { who: [], ...shot, t }; shot.who = shot.who.filter(r => seen(r, t + .1)); const last = out.at(-1);
    if (!shot.who.length && !shot.prop) shot.size = 'wide';
    if (last && t - last.t < SHORTEST) return; // too soon to cut again
    if (last && key(last) === key(shot) && !shot.fixed) { // the same picture twice is not a cut: go closer, or look at the whole place
      if (shot.size === 'wide') { const here = roles.filter(r => seen(r, t)); if (!here.length) return; shot = { ...shot, size: 'full', who: here.slice(0, 3) }; } else if (shot.who.length > 1) shot = { ...shot, who: [shot.who[0]], size: 'mid' }; else shot = { ...shot, size: TIGHTER[shot.size] };
    }
    out.push(shot);
  };
  seg.beats.forEach((b, bi) => {
    const text = b[lang] || b.km || b.en || '', t0 = bi ? b.v0 - .07 : seg.t0, D = b.t1 - t0, says = b.who !== 'n' && b.who !== '-' ? b.who : null;
    if (b.view) { const who = says ? [says] : b.acts[0] ? [b.acts[0].role] : roles.slice(0, 1); add(t0, { size: b.view, who: b.view === 'wide' ? [] : who, fixed: true }); return; }
    const acts = b.acts.filter(a => roles.includes(a.role)), main = !says && acts[0]?.action === 'idle' && acts.find(a => a.action !== 'idle') || acts[0], others = roles.filter(r => r !== says && r !== main?.role && seen(r, b.v0)), strong = /[!]/.test(text) || (acts.find(a => a.role === says)?.emo && acts.find(a => a.role === says).emo !== 'happy');
    const prop = b.prop && !used.has(b.prop) && scene.props.some(p => p.name === b.prop) ? { size: 'prop', prop: b.prop } : null;
    let list = [];
    if (says) {
      const partner = [...seg.beats.slice(0, bi)].reverse().find(q => q.who !== says && roles.includes(q.who))?.who || seg.beats[bi + 1] && roles.includes(seg.beats[bi + 1].who) && seg.beats[bi + 1].who !== says && seg.beats[bi + 1].who || others[0];
      const emo = acts.find(a => a.role === says)?.emo;
      const mySize = (emo === 'panic' || emo === 'scared') ? 'dutch' : (emo === 'angry' && strong) ? 'eyes_ecu' : scene.mood === 'epic' ? 'low_hero' : strong ? 'close' : 'mid';
      const me = { size: mySize, who: [says] }, reply = partner && partner !== says ? { size: bi % 2 ? 'ots' : 'close', who: [partner, ...(bi % 2 ? [says] : [])] } : { size: 'full', who: [says] };
      const doing = acts.find(a => a.role === says)?.action; if (doing && (BODY(doing) || FAR(doing) || riding(says))) me.size = scene.mood === 'epic' ? 'low_hero' : 'full';
      list = [me, reply, { size: scene.mood === 'sad' ? 'high_vuln' : strong ? 'whip_pan' : 'close', who: [says] }, partner ? { size: 'two_shot', who: [says, partner] } : { size: 'wide' }];
    } else if (main) {
      const team = acts.filter(a => a.action === main.action).map(a => a.role).slice(0, 3), one = [main.role], a = main.action, rest = acts.filter(x => x.action !== a && x.action !== 'idle').map(x => ({ size: FACE(x.action) ? 'close' : HANDS(x.action) ? 'detail' : 'full', who: [x.role] }));
      const group = { size: FAR(a) ? 'wide' : scene.mood === 'epic' ? 'low_hero' : 'full', who: FAR(a) ? [] : team };
      if (b.scenic) list = [{ size: scene.time === 'blood_moon' || scene.time === 'dusk' ? 'silhouette' : 'wide' }, group, { size: 'close', who: one }];
      else if (riding(main.role)) list = [{ size: 'full', who: one }, { size: 'wide' }, { size: scene.mood === 'epic' ? 'low_hero' : 'mid', who: one }];
      else if (a === 'shock' || main.emo === 'panic') list = [{ size: 'vertigo', who: one }, { size: 'eyes_ecu', who: one }, ...rest, { size: 'dutch', who: one }];
      else if (FACE(a)) list = [{ size: scene.mood === 'sad' ? 'high_vuln' : 'close', who: one }, ...rest, { size: 'full', who: team }];
      else if (HANDS(a)) list = [team.length > 1 ? group : { size: 'mid', who: one }, { size: 'detail', who: one }, ...rest, { size: 'close', who: one }];
      else if (BODY(a) || FAR(a)) list = [group, ...(FAR(a) ? [{ size: 'full', who: team }] : []), ...rest, { size: 'mid', who: one }, { size: 'wide' }];
      else list = [main.emo ? { size: 'close', who: one } : { size: 'mid', who: one }, ...rest, group, { size: 'close', who: one }];
      if (others[0] && !b.scenic) list.push({ size: 'close', who: [others[0]] });
    } else list = [{ size: 'wide' }, { size: 'full', who: roles.slice(0, 3) }];
    // the words name a thing: look at it, at once when nobody is doing anything else
    if (prop) list.splice(main && !b.scenic && !(infoOf(b.prop) && !says && main.action === 'idle') ? 1 : 0, 0, prop);
    if (!bi && (changed || !says) && list[0].size !== 'wide') list.unshift({ size: 'wide' }); // first show where we are
    const n = max(1, min(list.length + 2, round(D / hold)), (!bi && changed || prop && !says) && D > 2.1 ? 2 : 1), cuts = [t0], stops = pauses(text).map(k => b.v0 + k * (b.v1 - b.v0)), step = D / n;
    // a quick scene has no time for the whole place and the person: show the person with the place around
    if (n === 1 && !bi && list.length > 1 && list[1].who?.length && !b.scenic) list.shift(), list[0].size = list[0].size === 'close' ? 'mid' : 'full';
    for (let i = 1; i < n; i++) {
      const want = t0 + i * step * (!bi && changed && n > 1 ? .9 : 1), near = stops.filter(x => abs(x - want) < step * .42).sort((x, y) => abs(x - want) - abs(y - want))[0], t = quiet(b, near ?? want);
      if (t - cuts.at(-1) >= SHORTEST && b.t1 - t >= SHORTEST * .8) cuts.push(t);
    }
    cuts.forEach((t, i) => {
      let shot = list[i % list.length];
      // a phrase that names somebody shows that person (aligned to Khmer spoken weight & word boundaries!)
      const a = max(0, min(1, (t - b.v0) / max(0.05, b.v1 - b.v0))), z = max(a, min(1, ((cuts[i + 1] ?? b.v1) - b.v0) / max(0.05, b.v1 - b.v0))), part = sliceBySpokenWeight(text, a, z);
      if (i && !says && shot.size !== 'prop') { const named = roles.filter(r => cast[r].name[lang] && part.includes(cast[r].name[lang]) && seen(r, t)); if (named.length && !named.some(r => shot.who?.includes(r))) shot = { size: named.length > 1 ? 'full' : 'mid', who: named.slice(0, 3) }; }
      add(t, shot);
    });
    // Mid-sentence Reaction Cutaway: on dramatic '!' reveals, show listener reaction and cleanly return to speaker!
    // Guaranteed gap >= SHORTEST (0.95s) so return cuts are never silently dropped.
    if (says && /[!]/.test(text)) {
      const listener = roles.find(r => r !== says && seen(r, t0 + D * 0.52));
      if (listener) {
        if (cuts.length === 1 && D >= 4.4) {
          add(t0 + D * 0.48, { size: 'close', who: [listener] });
          add(t0 + D * 0.76, { size: 'mid', who: [says] });
        } else if (cuts.length === 2 && out.at(-1)?.who?.[0] === listener) {
          const tail = b.t1 - out.at(-1).t;
          if (tail >= SHORTEST * 2) {
            add(out.at(-1).t + max(SHORTEST, tail * 0.48), { size: 'mid', who: [says] });
          }
        }
      }
    }
  });
  return out;
}
