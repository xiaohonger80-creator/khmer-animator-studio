// Turns a story into a timeline, then draws any moment of it. draw(t) is deterministic, so preview and export match.
import { infoOf, inUse, findThings, CARGO_PROPS } from './names.js';
import { SETS, sky, INDOOR, clouds, drawProp, propSize, PROP, FRONT_PROPS, tint, weather } from './places.js';
import { drawActor, poseAt, blendPose, quadHeadPos, LOOK, setRenderLight } from './rig.js';
import { RIDES, STAY_ON, isRide, ridePose, passengerPose } from './vehicles.js';
import { blanket } from './objects.js';
import { PLACES, TIMES } from './catalog.js';
import { planShots, spokenWeight } from './shots.js';
import { drawSwimWaterBack, drawSwimWaterFront } from './riding-animals-pack.js';
import { drawStyledSubtitle } from './subtitle-styles-ui.js';
import { computeScenePropPlan, actorHandWorld, drawActiveHandoff } from './prop-handoff.js';
import { drawExtraSky, drawExtraWeather } from './weather-fx-extra.js';
export { spokenWeight };
const { sin, cos, PI, abs, max, min, floor } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const SIZES = { '16:9': [1280, 720], '9:16': [720, 1280], '1:1': [960, 960] };
export const FULL = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080] };
const TITLE = 3.6, END = 4.6, LEAD = .95, TAIL = .75;
// A straight cut lands on the first word. Only a new part of the story takes a breath.
const PACE = { cut: [.06, 0, 0], fade: [.5, .12, .55], wipe: [.42, .08, .45], iris: [LEAD, TAIL, .45] }; // lead-in, tail of the scene before, length of the effect
const SPEED = { walk: .42, run: .85, sneak: .3, umbrella: .38, bucket: .34, swim: .3, fly: .9, ...Object.fromEntries(Object.entries(RIDES).map(([k, r]) => [k, r.speed])) };
const carrySpeed = a => a?.startsWith('wear:') ? .42 : a?.startsWith('shoulder:') ? .34 : a?.startsWith('head:') ? .35 : a?.startsWith('hold:') ? .38 : 0;
const HAUL_RE = /ដឹក|ដឹង(?=របស់|អង្ករ|ស្រូវ|ផ្លែ|បន្លែ|ឈើ|អុស|ទំនិញ)|ផ្ទុក|រម៉ក|រ៉ឺម៉ក|រឺម៉ក|សណ្តោង|សណ្ដោង|trailer|haul|cargo|load/i;
export function sceneCargo(scene, driverAct, aboardCount = 0) {
  if (!driverAct) return { trailer: false, cargoNames: [], cargoItems: [] };
  const text = `${scene.title?.km || ''} ${scene.title?.en || ''} ${(scene.beats || []).map(b => `${b.km || ''} ${b.en || ''}`).join(' ')}`;
  const hasHaul = HAUL_RE.test(text);
  const names = [];
  const add = k => {
    if (!k || k === driverAct || names.includes(k) || !PROP[k]) return;
    if (CARGO_PROPS.has(k) || k.startsWith('ai_')) names.push(k);
  };
  for (const p of scene.props || []) add(p.name);
  for (const b of scene.beats || []) { if (b.prop) add(b.prop); }
  if (hasHaul || driverAct === 'tractor') {
    for (const [, k] of findThings(text)) add(k);
    if (/កន្ត្រក|កញ្ច្រែង/.test(text)) add('basket');
    if (/បាវជី/.test(text)) add('sack');
    if (/ហិប/.test(text)) add('chest');
  }
  const cargoNames = names.slice(0, 3);
  const trailer = driverAct === 'tractor' && (hasHaul || cargoNames.length > 0 || aboardCount > 0);
  const cargoItems = cargoNames.map(name => {
    const b = propSize(name);
    return { name, fn: PROP[name], w: b ? b[0] : 36, h: b ? b[1] : 52 };
  });
  return { trailer, cargoNames, cargoItems };
}
const MOVERS = new Set(['walk', 'run', 'sneak']);
export const MIN_LENGTH = 185; // a finished film always runs past three minutes

const estimate = (b, lang) => max(1.4, (b[lang] || b.km || b.en || '').length / (lang === 'km' ? 13.5 : 14.5));

export function compile(story, clips, { lang = 'km' } = {}) {
  const build = extra => {
    const segs = [{ t0: 0, t1: TITLE, kind: 'title', mood: story.scenes[0].mood, scene: null }], beats = [];
    let t = TITLE;
    story.scenes.forEach((scene, i) => {
      const seg = { t0: t, scene, mood: scene.mood, kind: 'scene', index: i, newChapter: i > 0 && scene.chapter !== story.scenes[i - 1].chapter, beats: [] }, next = story.scenes[i + 1];
      seg.cut = !i || seg.newChapter ? 'iris' : scene.cut || 'fade'; seg.prev = i ? segs.at(-1) : null; if (seg.prev) seg.prev.out = seg.cut;
      t += (scene.cut ? PACE[seg.cut][0] : LEAD) + (seg.newChapter ? 1.3 : 0);
      for (const b of scene.beats) {
        const clip = clips?.get(b.id), d = b.who === '-' ? b.dur : clip ? clip.dur : estimate(b, lang);
        const paceGap = typeof globalThis !== 'undefined' && typeof globalThis.__kasPaceGap === 'function' ? globalThis.__kasPaceGap() : .42;
        const preRoll = b.who === '-' ? .12 : b.join ? .18 : .28;
        const bTxt = String(b[lang] || b.km || b.en || '').trim();
        const punctExtra = (b.who === '-' || b.join) ? 0
          : /(?:…|\.{3,})\s*$/.test(bTxt) ? .34
          : /(?:\?!|!\?|!!+)\s*$/.test(bTxt) ? .20
          : /[!?]\s*$/.test(bTxt) ? .10
          : /[។៕]\s*$/.test(bTxt) ? .06
          : 0;
        const postGap = b.who === '-' ? .1 : b.join ? .08 : max(.12, paceGap - .16) + punctExtra;
        const e = { ...b, seg: segs.length, t0: t, v0: t + preRoll, v1: t + preRoll + d, clip };
        t = e.v1 + postGap + extra; e.t1 = t; seg.beats.push(e); beats.push(e);
      }
      t += next?.cut && next.chapter === scene.chapter ? PACE[next.cut][1] : TAIL; seg.t1 = t; segs.push(seg);
    });
    segs.push({ t0: t, t1: t + END, kind: 'end', mood: segs.at(-1).mood, scene: null });
    return { segs, beats, dur: t + END };
  };
  let tl = build(0);
  if (tl.dur < MIN_LENGTH && story.scenes.length >= 8 && !story.scenes.some(s => s.cut)) tl = build((MIN_LENGTH + 1 - tl.dur) / tl.beats.length);
  tl.story = story; tl.lang = lang; tl.sounds = [];
  for (const seg of tl.segs) if (seg.scene) { seg.tracks = tracks(seg); seg.trip = trip(seg); sounds(seg, tl.sounds, story.cast); }
  // pasted and AI-written scenes are edited into short shots
  for (const seg of tl.segs) if (seg.scene?.cut) {
    const at = (r, t) => { const tr = seg.tracks[r], s = tr[segAt(tr, t)]; return s.moving ? lerp(s.x0, s.x1, clamp((t - s.t) / (s.te - s.t), 0, 1)) : s.x1; };
    seg.shots = planShots(seg, story.cast, lang, { at, riding: r => seg.tracks[r].some(s => s.action === 'ride' || rides(seg.scene, s.action)), changed: seg.prev?.scene?.place !== seg.scene.place || seg.cut === 'iris' });
  }
  tl.sounds.push({ t: .5, k: 'chime', g: .8 }, { t: tl.dur - END + .5, k: 'chime', g: .8 });
  return tl;
}

function tracks(seg) {
  const out = {};
  for (const a of seg.scene.actors) out[a.role] = [{ t: seg.t0 - 2, action: 'idle', x0: a.x, x1: a.x, te: seg.t0 }];
  // a first-beat action starts with the scene, so nobody stands frozen during the lead-in
  for (const [bi, b] of seg.beats.entries()) for (const a of b.acts) {
    const tr = out[a.role]; if (!tr) continue;
    const last = tr.at(-1), start = max(bi === 0 ? seg.t0 : b.t0, last.te);
    // talking, pointing or laughing does not make anyone get off a vehicle
    if ((rides(seg.scene, last.action) || last.action === 'ride') && a.to === undefined && !a.then && STAY_ON.has(a.action)) { tr.push({ t: start, action: last.action, gesture: a.action, x0: last.x1, x1: last.x1, te: start, emo: a.emo }); continue; }
    // in a film cut into shots, someone who is simply found there is already in place when the picture changes
    if (seg.scene.cut && bi && a.to !== undefined && abs(last.x1) > 1.2 && !SPEED[a.action]) tr.push({ t: start + .05, action: a.action, x0: a.to, x1: a.to, te: start + .05, emo: a.emo });
    else if (a.to !== undefined && abs(a.to - last.x1) > .01) {
      const te = start + abs(a.to - last.x1) / (SPEED[a.action] || carrySpeed(a.action) || .34);
      tr.push({ t: start, action: a.action, x0: last.x1, x1: a.to, te, emo: a.emo, moving: true });
      const then = a.then || (MOVERS.has(a.action) ? 'idle' : a.action);
      if (then !== a.action) tr.push({ t: te, action: then, x0: a.to, x1: a.to, te, emo: a.emo });
    } else if (a.then) {
      tr.push({ t: start, action: a.action, x0: last.x1, x1: last.x1, te: start + 1.3, emo: a.emo }, { t: start + 1.3, action: a.then, x0: last.x1, x1: last.x1, te: start + 1.3, emo: a.emo });
    } else tr.push({ t: start, action: a.action, x0: last.x1, x1: last.x1, te: start, emo: a.emo });
  }
  return out;
}

// Rowing in a scene that already has its own boat keeps that boat.
const rides = (scene, action) => isRide(action) && !(action === 'row' && scene.props.some(p => p.name === 'boat'));
const segAt = (tr, t) => { let i = tr.length - 1; while (i > 0 && tr[i].t > t) i--; return i; };
const facing = (tr, i) => { for (; i >= 0; i--) if (tr[i].x1 !== tr[i].x0) return tr[i].x1 > tr[i].x0 ? 1 : -1; return 1; };
// When everybody in view is riding (or running along), the world rolls past instead. Sampled once, so every frame agrees.
const facingOf = a => a.s.x1 !== a.s.x0 ? Math.sign(a.s.x1 - a.s.x0) : a.x <= .12 ? 1 : -1;
function actorHeadWorld(footX, footY, pose, look, dir, sc, t = 0) {
  const L = LOOK[look] || LOOK.boy, asc = sc * (L.scale || 1);
  if (L.quadruped) {
    const qh = quadHeadPos(L, pose, t);
    return { x: footX + qh.lx * asc * dir, y: footY + qh.ly * asc, r: 31 * asc * (L.big || 1), dir, sc: asc };
  }
  const hipY = -78 + (pose.bob || 0), lean = (pose.lean || 0) + (L.stoop || 0);
  const shX = sin(lean) * 50, shY = hipY - cos(lean) * 50;
  let lx = shX + sin(lean + (pose.head || 0)) * 33;
  let ly = shY - cos(lean + (pose.head || 0)) * 33 - (L.big ? 6 : 0);
  if (pose.rot) {
    const k = pose.rot / (-PI / 2), cr = cos(pose.rot), sr = sin(pose.rot);
    const rx = 86 * k + lx * cr - ly * sr, ry = -16 * k + lx * sr + ly * cr;
    lx = rx; ly = ry;
  }
  return { x: footX + lx * asc * dir, y: footY + ((pose.y || 0) + ly) * asc, r: 31 * asc * (L.big || 1), dir, sc: asc };
}
const HZ = 30;
function trip(seg) {
  const n = Math.ceil((seg.t1 - seg.t0) * HZ) + 2, v = new Float32Array(n), d = new Float32Array(n); if (INDOOR.has(seg.scene.place)) return { v, d };
  if (!seg.scene.actors.some(a => seg.tracks[a.role].some(s => rides(seg.scene, s.action)))) return { v, d };
  const want = t => {
    let roll = 0, dir = 1; const now = seg.scene.actors.map(a => { const tr = seg.tracks[a.role], i = segAt(tr, t), s = tr[i]; return { tr, i, s, moving: s.moving && t < s.te, x: s.moving ? lerp(s.x0, s.x1, clamp((t - s.t) / (s.te - s.t), 0, 1)) : s.x1 }; });
    for (const { tr, i, s, moving, x } of now) { if (abs(x) > 1.3) continue; if (rides(seg.scene, s.action)) { if (moving) return 0; const r = RIDES[s.action].roll; if (!roll) dir = facing(tr, i); roll = roll ? min(roll, r) : r; } else if (s.action !== 'ride' && !(s.action === 'run' && !moving)) return 0; }
    return roll * dir;
  };
  for (let i = 1, u = want(seg.t0); i < n; i++) { const goal = want(seg.t0 + i / HZ); u += clamp(goal - u, -420 / HZ, 420 / HZ); v[i - 1] = u; d[i] = d[i - 1] + u / HZ; } v[n - 1] = v[n - 2];
  return { v, d };
}
const sample = (a, x) => { const i = clamp(floor(x * HZ), 0, a.length - 2); return lerp(a[i], a[i + 1], clamp(x * HZ - i, 0, 1)); };

const HITS = {
  ...Object.fromEntries(Object.entries(RIDES).filter(([, r]) => r.sound).map(([k, r]) => [k, { engine: ['engine', .44, 0, .3], truck: ['truck', .44, 0, .34], tick: ['tick', .34, .1, .16], hoof: ['hoof', .46, .1, .34] }[r.sound]])),
  kick: ['knock', 1 / .62, .3 / .62, .4], swim: ['splash', PI / 4, .2, .26], climb: ['step', PI / 3.4, .2, .28], type: ['tick', .17, .1, .16], harvest: ['swish', PI * 2 / 3, .3, .26], net: ['splash', 2.5, 1.6, .34], bucket: ['step', PI / 6.6, .1, .24], // action -> [sound, period, first offset, gain]
  axe: ['knock', PI * 2 / 4, PI / 4, .5], sword: ['swish', PI * 2 / 5, .35, .4], spear: ['swish', PI * 2 / 4.4, .4, .3], bow: ['swish', 2, 1.2, .5], slingshot: ['tick', 1 / .6, 1.03, .5],
  dig: ['dig', 1 / .85, .5 / .85, .55], hammer: ['knock', 1 / 1.7, .5 / 1.7, .5], shovel: ['dig', PI * 2 / 2.6, .6, .34], walk: ['step', PI / 6.6, .1, .3], run: ['step', PI / 11, .05, .42], sneak: ['step', PI / 4, .2, .13],
  sweep: ['swish', PI * 2 / 3.6, .1, .34], clap: ['clap', PI / 9, .1, .34], jacks: ['step', PI * 2 / 7, .3, .42], water: ['pour', .95, 0, .22], wash: ['pour', .95, 0, .18], drum: ['low', PI / 6.2, 0, .5], row: ['splash', PI * 2 / 3.2, .4, .26],
  jump: ['boing', 1 / 1.5, .28 / 1.5, .4], cook: ['swish', 1.2, .3, .1], push: ['swish', .9, .2, .2],
};
const ONCE = { shock: ['pop', .6], cheer: ['chime', .3], give: ['pop', .4], hold: ['chime', .6], plant: ['pop', .25] };
function sounds(seg, out, cast) {
  for (const [role, tr] of Object.entries(seg.tracks)) tr.forEach((s, i) => {
    const end = min(seg.t1, tr[i + 1]?.t ?? seg.t1), pan = clamp(s.x1 * .5, -.6, .6), act = s.moving && !HITS[s.action] ? 'walk' : s.action, h = HITS[act];
    if (s.t < seg.t0 - 1) return;
    if (h) for (let t = s.t + h[2], n = 0; t < end && n < 90; t += h[1], n++) out.push({ t, k: h[0], g: h[3] * (n > 8 ? .6 : 1), pan });
    if ((act === 'car' || act === 'motorbike' || act === 'truck' || act === 'tuktuk') && !s.gesture) out.push({ t: s.t + .5, k: 'horn', g: .3, pan }); else if (act === 'bicycle' && !s.gesture) out.push({ t: s.t + .4, k: 'chime', g: .22, pan });
    if (ONCE[act]) out.push({ t: s.t + .05, k: ONCE[act][0], g: ONCE[act][1], pan });
  });
  for (const b of seg.beats) if (cast[b.who]?.look?.startsWith('robot')) out.push({ t: b.v0 - .12, k: 'beep', g: .5 });
}

// ---------- text ----------
const seg = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('km', { granularity: 'word' }) : null;
const words = s => seg ? [...seg.segment(s)].map(x => x.segment) : s.split(/(?<=\s)/);
const NO_START = /^[\s។៕៖ៗ!?,.…»”)]+/;
function wrap(c, text, width) {
  const lines = []; let cur = '';
  for (const w of words(text)) {
    if (cur && c.measureText(cur + w).width > width && !NO_START.test(w)) { lines.push(cur.trim()); cur = w; } else cur += w;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
// spokenWeight is implemented in shots.js and re-exported above to avoid circular imports.

// Finds the exact spoken onset/offset inside [b.v0, b.v1] using the 50Hz audio envelope (b.clip.env).
export function activeSpeechBounds(b) {
  const hopSec = 0.02;
  const v0 = b?.v0 ?? 0, v1 = max(v0 + .12, b?.v1 ?? v0 + 1);
  const env = b?.clip?.env;
  if (!env || env.length < 3) return { speech0: v0, speech1: v1, i0: 0, i1: -1, hopSec };
  let pk = 0;
  for (let i = 0; i < env.length; i++) if (env[i] > pk) pk = env[i];
  if (pk <= 0.08) return { speech0: v0, speech1: v1, i0: 0, i1: -1, hopSec };
  const th = max(0.05, pk * 0.09);
  let i0 = 0, i1 = env.length - 1;
  while (i0 < env.length - 1 && env[i0] < th) i0++;
  while (i1 > i0 && env[i1] < th) i1--;
  const speech0 = clamp(v0 + i0 * hopSec, v0, v1 - .12);
  const speech1 = clamp(v0 + (i1 + 1) * hopSec, speech0 + .12, v1);
  return { speech0, speech1, i0, i1, hopSec };
}

function buildEnergyCum(env, i0, i1) {
  if (!env || i1 <= i0) return null;
  const n = i1 - i0 + 1;
  const cum = new Float32Array(n + 1);
  let acc = 0;
  for (let k = 0; k < n; k++) {
    const e = max(0, env[i0 + k] || 0);
    // Blend real speech energy (85%) with subtle floor (15%) so quiet consonants advance smoothly while pauses hold.
    acc += Math.pow(e, 0.65) + 0.08;
    cum[k + 1] = acc;
  }
  const total = cum[n] || 1;
  for (let k = 1; k <= n; k++) cum[k] /= total;
  return cum;
}

function timeAtCum(cum, targetFrac, speech0, speech1) {
  if (!cum || cum.length < 3) return lerp(speech0, speech1, clamp(targetFrac, 0, 1));
  const f = clamp(targetFrac, 0, 1), n = cum.length - 1;
  let lo = 0, hi = n;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < f) lo = mid + 1; else hi = mid; }
  const i = max(1, lo), a = cum[i - 1], z = cum[i], segK = z > a ? (f - a) / (z - a) : 0;
  return lerp(speech0, speech1, clamp((i - 1 + segK) / n, 0, 1));
}

// Returns karaoke highlight progress in [0, 1) during speech, -1 during subtitle pre-roll, and 0.9999 after speech ends.
export function karaokeProgressForCard(b, card, t) {
  const s0 = card?.speech0 ?? b?.v0 ?? card?.t0 ?? 0;
  const s1 = card?.speech1 ?? b?.v1 ?? card?.t1 ?? s0 + .2;
  if (t < s0) return -1;
  if (t >= s1) return 0.9999;
  const frac = clamp((t - s0) / max(0.12, s1 - s0), 0, 1);
  const cum = card?.cum;
  if (cum && cum.length > 2) {
    const pos = frac * (cum.length - 1), i = clamp(floor(pos), 0, cum.length - 2);
    return clamp(lerp(cum[i], cum[i + 1], pos - i), 0, 0.9999);
  }
  return clamp(frac, 0, 0.9999);
}

// Splits long subtitles into readable two-line cards, timed strictly behind real spoken onset (pre-roll) & voice energy curve.
export function subtitleCards(c, b, lang, width, font) {
  c.font = font; let lines = wrap(c, b[lang] || '', width); const cards = [];
  for (let w = width * .94; lines.length > 1 && w > width * .5; w *= .94) { const l = wrap(c, b[lang], w); if (l.length > lines.length) break; lines = l; } // even line lengths, no orphan words
  for (let i = 0; i < lines.length;) { const left = lines.length - i, take = left === 3 ? 2 : min(2, left); cards.push(lines.slice(i, i + take)); i += take; }
  const weights = cards.map(k => spokenWeight(k.join(' ')));
  const totalW = weights.reduce((a, v) => a + v, 0) || 1;
  const bounds = activeSpeechBounds(b);
  const fullCum = buildEnergyCum(b?.clip?.env, bounds.i0, bounds.i1);
  const maxEnd = typeof b.t1 === 'number' ? max(bounds.speech1 + .05, b.t1 - .01) : b.v1 + .18;
  let accW = 0;
  const raw = cards.map((k, idx) => {
    const f0 = accW / totalW; accW += weights[idx]; const f1 = accW / totalW;
    const speech0 = idx === 0 ? bounds.speech0 : timeAtCum(fullCum, f0, bounds.speech0, bounds.speech1);
    const speech1 = idx === cards.length - 1 ? bounds.speech1 : max(speech0 + .12, timeAtCum(fullCum, f1, bounds.speech0, bounds.speech1));
    let cum = null;
    if (b?.clip?.env && bounds.i1 > bounds.i0) {
      const refV0 = b.v0 ?? bounds.speech0;
      const ci0 = clamp(floor((speech0 - refV0) / bounds.hopSec), bounds.i0, bounds.i1);
      const ci1 = clamp(floor((speech1 - refV0) / bounds.hopSec), ci0, bounds.i1);
      cum = buildEnergyCum(b.clip.env, ci0, ci1);
    }
    return { lines: k, speech0, speech1, cum };
  });
  // First compute every card's pre-roll t0 (guaranteed strictly before its speech0), then lock each t1 to the next card's t0.
  const t0s = raw.map((cur, idx) => {
    const prev = raw[idx - 1];
    if (idx === 0) return max(0, min(cur.speech0 - .04, b.t0 ?? max(0, cur.speech0 - .24)));
    const hi = max(0, cur.speech0 - .02);
    const lo = min(hi, prev ? max(prev.speech0 + .12, prev.speech1 - .08) : 0);
    return max(0, clamp(cur.speech0 - .14, lo, hi));
  });
  return raw.map((cur, idx) => {
    const t0 = t0s[idx];
    const t1 = idx < raw.length - 1
      ? max(t0 + .08, t0s[idx + 1])
      : max(t0 + .12, min(maxEnd, max(cur.speech1 + .14, (b.v1 ?? cur.speech1) + .12)));
    return { lines: cur.lines, t0, t1, speech0: cur.speech0, speech1: cur.speech1, cum: cur.cum };
  });
}

// Maps active Khmer / Latin dialogue text character at normalized progress [0..1) to a mouth viseme ('A'|'O'|'E'|'M').
function visemeAt(text, frac) {
  const s = String(text || '').replace(/[\u200B-\u200D\uFEFF\s។៕!?.,;:៖"«»()]+/g, '');
  if (!s) return null;
  const idx = min(s.length - 1, max(0, floor(frac * s.length)));
  const ch = s[idx];
  const prev = idx > 0 ? s[idx - 1] : '';
  // Khmer & Latin labial consonants (M/B/P/V)
  if (/[មបពភវmbpvMBPV]/.test(ch) && !/[ាែៃោៅូុ]/.test(s[idx + 1] || '')) return 'M';
  // Round vowels (O/U)
  if (/[ូុោៅួអឱឲឧឩooOuUwW]/.test(ch) || /[ូុោៅួ]/.test(prev)) return 'O';
  // Spread / front vowels (E/I)
  if (/[ីិេើឿៀឹឺឥឦeEiIyY]/.test(ch) || /[ីិេើឿៀ]/.test(prev)) return 'E';
  return 'A';
}

export class Stage {
  constructor(canvas) { this.canvas = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.cache = new Map(); this.subs = new Map(); this._fitCache = new Map(); this.setRatio('16:9', 1); }
  setRatio(ratio, pixel) {
    [this.W, this.H] = SIZES[ratio]; this.ratio = ratio; this.px = pixel;
    this.canvas.width = Math.round(this.W * pixel / 2) * 2; this.canvas.height = Math.round(this.H * pixel / 2) * 2; this.reset();
  }
  setSize(ratio, w) { this.setRatio(ratio, w / SIZES[ratio][0]); }
  reset() {
    if (this.held?.img) { this.held.img.width = 0; this.held.img.height = 0; }
    this.held = null;
    for (const entry of this.cache.values()) {
      for (const k of ['img', 'far', 'sky']) {
        if (entry?.[k]) { entry[k].width = 0; entry[k].height = 0; entry[k] = null; }
      }
    }
    this.cache.clear();
    this.subs.clear();
  }
  env(scene, t) {
    const { W, H } = this, tall = H > W * 1.2;
    let n = 0; for (const ch of scene.id) n = (n * 31 + ch.charCodeAt(0)) | 0;
    return { W, H, u: min(W, H) / 720, h: H * (tall ? .6 : .61), g: H * (tall ? .77 : .8), t, time: scene.time, weather: scene.weather, mood: scene.mood, place: scene.place, seed: abs(n) % 1000, grow: scene.grow[0], wind: { wind: 2.4, storm: 4 }[scene.weather] || 1, rand: seeded(abs(n) % 1000 + 1) };
  }
  background(scene, S) {
    const key = scene.id + '|' + scene.place + scene.time + scene.weather + (scene.place === 'field' && scene.grow[0] < .2);
    let b = this.cache.get(key);
    if (!b) {
      const o = document.createElement('canvas'); o.width = this.canvas.width; o.height = this.canvas.height; const c = o.getContext('2d'); c.scale(this.px, this.px);
      S.noSky = true; SETS[scene.place].back(c, S); b = { img: o, windows: S.windows };
      if (SETS[scene.place].far) { b.far = document.createElement('canvas'); b.far.width = o.width; b.far.height = o.height; const k = b.far.getContext('2d'); k.scale(this.px, this.px); SETS[scene.place].far(k, S); }
      if (!INDOOR.has(scene.place) && scene.place !== 'planet') { b.sky = document.createElement('canvas'); b.sky.width = o.width; b.sky.height = o.height; const k = b.sky.getContext('2d'); k.scale(this.px, this.px); S.noSky = false; sky(k, S); }
      const maxCache = this.canvas.width > 2000 ? 2 : 3;
      while (this.cache.size >= maxCache) this.cache.delete(this.cache.keys().next().value);
      this.cache.set(key, b);
    }
    S.windows = b.windows; return b;
  }
  actorState(sg, role, t) {
    const tr = sg.tracks[role]; let i = tr.length - 1; while (i > 0 && tr[i].t > t) i--;
    const s = tr[i], prev = tr[i - 1], k = s.te > s.t ? clamp((t - s.t) / (s.te - s.t), 0, 1) : 1;
    return { s, prev, i, tr, x: lerp(s.x0, s.x1, s.moving ? k : 1), moving: s.moving && t < s.te, end: tr[i + 1]?.t ?? sg.t1 };
  }
  // Repeats a picture sideways without a visible join: every second copy is mirrored, except places made to loop (shop signs must stay readable).
  tiles(off, draw, loop) { const c = this.c, W = this.W; if (!off) return draw(false); const k0 = floor(off / W); for (let k = k0; k <= k0 + 1; k++) { c.save(); c.translate(k * W - off, 0); const flip = !loop && k % 2 !== 0; if (flip) { c.translate(W, 0); c.scale(-1, 1); } draw(flip); c.restore(); } }
  // One vehicle with its driver and passengers.
  drawRide(S, name, x, dir, look, pose, st, m, guests) {
    const c = this.c, r = RIDES[name], L = LOOK[look].scale, sc = 1.5 * S.u * L; c.save(); c.translate(x, S.g + (r.water ? 8 * S.u : 0)); c.scale(sc * dir, sc);
    c.save(); r.back(c, m); c.restore();
    const floor = y => { if (y) { c.beginPath(); c.rect(-300, -500, 600, 500 + y); c.clip(); } }; // legs stay inside the body
    guests.forEach((g, i) => { const seat = r.seats[min(i, r.seats.length - 1)], GL = LOOK[g.look].scale, gp = passengerPose(name, seat[1] * L / GL, g.gesture, g.t), ctxInfo = { inRide: true, scene: null, tl: null }; c.save(); c.translate(seat[0], 0); floor(r.floor?.[1]); this._beforeActor?.(c, g, gp, 0, 0, 1, 1 / L, g.look, g.t, ctxInfo); drawActor(c, { ...g, pose: gp, dir: 1, scale: 1 / L, noShadow: 1 }); this._afterActor?.(c, g, gp, 0, 0, 1, 1 / L, g.look, g.t, ctxInfo); c.restore(); });
    if (pose) { const ctxInfo = { inRide: true, scene: null, tl: null }; c.save(); floor(r.floor?.[0]); this._beforeActor?.(c, st, pose, 0, 0, 1, 1 / L, look, m.t, ctxInfo); drawActor(c, { ...st, look, pose, dir: 1, scale: 1 / L, noShadow: 1 }); this._afterActor?.(c, st, pose, 0, 0, 1, 1 / L, look, m.t, ctxInfo); c.restore(); }
    c.save(); r.front(c, m); c.restore(); c.restore();
  }
  // Camera for one short shot: [zoom, centre x, centre y]. It keeps following people who move and pushes in a little.
  frame(shot, sg, t, tl, S, st, { X, driver, aboard, crowd, trav, trailer }) {
    const { W, H, u, g } = S, next = sg.shots[sg.shots.indexOf(shot) + 1]?.t ?? sg.t1, prog = clamp((t - shot.t) / max(1, next - shot.t), 0, 1), push = 1 + .035 * prog;
    if (shot.prop) { const q = sg.scene.props.find(p => p.name === shot.prop); const size = propSize(q.name); if (!size) return [1.75 * push, X(q.x) - trav, g - 75 * u]; const k = u * 1.45; return [clamp(min(H * .44 / (max(size[1], 60) * k), W * .62 / (size[0] * 2.3 * k)), 1.08, 2.4) * push, X(q.x) - trav, g - (infoOf(q.name).air ? size[1] * .7 : size[1] * .45 + 12) * k]; }
    const who = shot.who.filter(r => st[r]); if (shot.size === 'wide' || shot.size === 'silhouette' || !who.length) return [1.02 * push, W / 2, g - 190 * u];
    const size = r => LOOK[tl.story.cast[r].look].scale * crowd, unit = 1.5 * u, xs = who.map(r => X(st[r].x)), x = (min(...xs) + max(...xs)) / 2, tallest = max(...who.map(size)), lead = who[0], k = size(lead);
    if (driver && (who.includes(driver) || who.some(r => aboard.some(a => a.role === r)))) {
      const act = st[driver].s.action, baseW = act === 'tractor' && trailer ? 235 : RIDES[act].w;
      const w = baseW * 2.3 * unit * LOOK[tl.story.cast[driver].look].scale;
      const shift = act === 'tractor' && trailer ? -55 * unit * facingOf(st[driver]) : 0;
      return [clamp(W * .9 / w, 1.02, shot.size === 'full' ? 1.35 : 1.7) * push, X(st[driver].x) + shift, g - 105 * unit];
    }
    const low = r => { const { s, prev } = st[r], b = a => a === 'sleep' ? 95 : a === 'swim' ? 70 : a === 'fly' ? -78 : poseAt(a, .5).bob - poseAt(a, .5).y * .5; return prev ? lerp(b(prev.action), b(s.action), ease((t - s.t) / .38)) : b(s.action); };
    const L0 = LOOK[tl.story.cast[lead].look];
    const head = (L0.quadruped ? abs(quadHeadPos(L0, poseAt(st[lead].s.action, t - sg.t0), t - sg.t0).ly) : 160 - low(lead)) * unit * k, room = W * .86 / (max(...xs) - min(...xs) + 190 * u);
    if (shot.size === 'two_shot' || (who.length > 1 && shot.size !== 'ots')) return [clamp(min(1.55 / tallest ** .6, room), 1.02, 1.9) * push, x, g - 92 * unit * tallest];
    if (shot.size === 'full') return [clamp(min(1.5 / tallest ** .6, room), 1.02, 1.85) * push, x, g - 88 * unit * tallest];
    const bed = st[lead].s.action === 'sleep' && sg.scene.props.find(p => p.name === 'bed'); if (bed) return [1.7 * push, X(bed.x), g - 70 * unit];
    if (shot.size === 'ots') return [min(2.6, 2.05 / k ** .7) * push, X(st[lead].x) - facingOf(st[lead]) * 38 * unit * k, g - head + 34 * unit * k];
    if (shot.size === 'low_hero') return [min(2.9, 2.15 / k ** .7) * push, X(st[lead].x), g - head + 58 * unit * k];
    if (shot.size === 'high_vuln') return [max(1.06, min(2.0, 1.48 / k ** .7)) * (1.03 - .03 * prog), X(st[lead].x), g - head - 18 * unit * k];
    if (shot.size === 'dutch') return [max(1.22, min(2.8, 2.1 / k ** .7)) * push, X(st[lead].x), g - head + 32 * unit * k];
    if (shot.size === 'eyes_ecu') return [min(4.0, 3.6 / k ** .7) * push, X(st[lead].x), g - head - 2 * unit * k];
    if (shot.size === 'vertigo') return [max(1.12, min(3.2, (1.65 + prog * 1.15) / k ** .7)), X(st[lead].x), g - head + 26 * unit * k];
    if (shot.size === 'whip_pan') { const slide = (1 - ease((t - shot.t) / 0.24)) * 120 * u * (facingOf(st[lead]) || 1); return [min(2.7, 2.15 / k ** .7) * push, X(st[lead].x) + slide, g - head + 34 * unit * k]; }
    if (shot.size === 'detail') return [min(3, 2.15 / k ** .7) * push, x + facingOf(st[lead]) * 22 * unit * k, g - head + 62 * unit * k];
    if (shot.size === 'close') return [min(3.5, 3 / k ** .7) * push, x, g - head + 18 * unit * k];
    return [min(2.7, 1.95 / k ** .7) * push, x, g - head + 46 * unit * k];
  }
  drawScene(sg, t, tl, opts = {}) {
    const c = this.c, scene = sg.scene, lt = t - sg.t0, S = this.env(scene, lt), { W, H } = S, span = W * .42, scale = 1.5 * S.u;
    setRenderLight(scene.time || 'day', scene.weather || 'clear');
    const maxScale = max(1, ...scene.actors.map(a => LOOK[tl.story.cast[a.role]?.look]?.scale || 1));
    const crowd = (scene.actors.length > 4 ? (W < H ? .8 : .9) : 1) * (maxScale > 1.8 ? min(1, 1.72 / maxScale) : 1);
    const p = ease((t - sg.t0) / (sg.t1 - sg.t0)); S.grow = lerp(scene.grow[0], scene.grow[1], p);
    const beat = sg.beats.find(b => t < b.t1) || sg.beats.at(-1), bi = sg.beats.indexOf(beat), speaking = beat && t >= beat.v0 && t <= beat.v1 && beat.who !== '-' ? beat.who : null;
    const st = {}; for (const a of scene.actors) st[a.role] = this.actorState(sg, a.role, t);
    const X = x => W / 2 + x * span, far = x => X(x) + Math.sign(x) * max(0, abs(x) - 1) * 1000 * S.u; // vehicles are long, so they leave further
    const trav = sample(sg.trip.d, lt) * scale, pace = sample(sg.trip.v, lt), driver = scene.actors.find(a => rides(scene, st[a.role].s.action))?.role;
    const aboard = driver ? scene.actors.filter(a => st[a.role].s.action === 'ride') : []; for (const a of aboard) st[a.role].x = st[driver].x;
    const anyRide = driver ? st[driver].s.action : scene.actors.map(a => sg.tracks[a.role].find(q => rides(scene, q.action))?.action).find(Boolean) || null;
    const cargo = sceneCargo(scene, anyRide, aboard.length);

    // camera: wide for narration, closer on the speaker
    const shot = b => { if (!b) return [1.02, W / 2]; const a = st[b.who]; if (!a || abs(a.x) > 1.05) return [1.03, W / 2]; if (driver) return [1.06, lerp(W / 2, X(a.x), .4)]; return [W < H ? 1.12 : 1.17, lerp(W / 2, X(a.x), .55)]; };
    const a0 = shot(sg.beats[bi - 1]), a1 = shot(beat), ck = ease((t - (beat?.t0 ?? 0)) / .9);
    let zoom = lerp(a0[0], a1[0], ck) + .025 * p, fx = lerp(a0[1], a1[1], ck), fy = S.g - 190 * S.u + (zoom - 1) * 120;
    const cutTo = sg.shots && !opts.wide ? sg.shots.findLast(q => q.t <= t) || sg.shots[0] : null; if (cutTo) [zoom, fx, fy] = this.frame(cutTo, sg, t, tl, S, st, { X, driver, aboard, crowd, trav, trailer: cargo.trailer });
    const isDutch = cutTo?.size === 'dutch';
    const dutchAngle = isDutch ? ((cutTo.t % 2 > 1 ? 1 : -1) * 0.068) : 0; // ~3.9 deg safe tilt
    const dCos = isDutch ? cos(abs(dutchAngle)) : 1, dSin = isDutch ? sin(abs(dutchAngle)) : 0;
    if (isDutch) zoom = max(zoom, dCos + (W / H) * dSin + 0.04, dCos + (H / W) * dSin + 0.04); // exact overscan prevents corner clipping on 16:9, 9:16 & 1:1
    const halfW = (W * dCos + H * dSin) / (2 * zoom), halfH = (H * dCos + W * dSin) / (2 * zoom);
    const cx = clamp(fx, halfW, max(halfW, W - halfW)), cy = clamp(fy, halfH, max(halfH, H - halfH));
    const shake = scene.weather === 'storm' && lt % 5.3 < .5 ? sin(t * 70) * 3 : 0;

    c.save(); c.translate(W / 2 + shake, H / 2); if (dutchAngle) c.rotate(dutchAngle); c.scale(zoom, zoom); c.translate(-cx, -cy);
    const bg = this.background(scene, S); if (bg.sky) { c.drawImage(bg.sky, 0, 0, W, H); drawExtraSky(c, S, lt); this._afterSky?.(c, S, sg, lt, tl); clouds(c, S); } if (bg.far) this.tiles(trav * .16, () => c.drawImage(bg.far, -.5, 0, W + 1, H)); this.tiles(trav, () => { c.drawImage(bg.img, trav ? -.5 : 0, 0, trav ? W + 1 : W, H); SETS[scene.place].live?.(c, S); }, SETS[scene.place].loop);
    S.lights = scene.place === 'festival' && scene.time === 'night' ? [[W / 2, S.g - 230 * S.u, 480 * S.u]] : [];
    for (const q of scene.props) { if (q.name === 'fire') S.lights.push([X(q.x) - trav, S.g - 60 * S.u, 330 * S.u]); if (q.name === 'candle') S.lights.push([X(q.x) - trav, S.g - 110 * S.u, 260 * S.u]); if (q.name === 'lamp') S.lights.push([X(q.x) - trav, S.g - 220 * S.u, 330 * S.u]); if (q.name === 'streetlight') S.lights.push([X(q.x) - trav + 40 * S.u, S.g - 260 * S.u, 340 * S.u]); }
    const depth = q => S.g - ({ mango: 44, tent: 40, well: 30, drum: 18, table: 22, cart: 24, compost: 14, ship: 40, bus: 50, house: 60, tree: 44, plane: 60, bed: 30, tv: 34, computer: 26, car: 40, truck: 44, tuktuk: 38, tractor: 38, oxcart: 40, motorbike: 26, bicycle: 24, bridge: 46, brokenbridge: 22 }[q.name] ?? (infoOf(q.name)?.back ? 44 : infoOf(q.name)?.h > 100 ? 26 : 12)) * S.u;
    const propPlan = sg._propPlan || (sg._propPlan = computeScenePropPlan(sg, tl.story.cast));
    const handoff = propPlan.handoffAt(bi);
    const handWorld = {};
    const used = new Set([...scene.actors.flatMap(a => sg.tracks[a.role].map(s => inUse(s.action))), ...propPlan.hiddenProps, ...(anyRide ? cargo.cargoNames : [])]), bed = scene.props.find(q => q.name === 'bed');
    for (const q of scene.props) if (!FRONT_PROPS.has(q.name) && !used.has(q.name) && abs(X(q.x) - trav - W / 2) < W) drawProp(c, q.name, X(q.x) - trav, depth(q), S.u * 1.45, lt, { wet: scene.place === 'river' || scene.place === 'lake', seed: q.x * 3 + S.seed });
    // a vehicle waits where its driver will get on, and stays where the driver got off
    for (const a of scene.actors) { const { tr, i, s } = st[a.role]; if (rides(scene, s.action)) continue; let j = i; while (j >= 0 && !rides(scene, tr[j].action)) j--; const was = j >= 0; if (!was) { j = i; while (j < tr.length && !rides(scene, tr[j].action)) j++; } if (j < 0 || j >= tr.length) continue; const x = was ? tr[j].x1 : tr[j].x0; if (abs(x) > 1.6) continue; c.save(); c.translate(0, -20 * S.u); this.drawRide(S, tr[j].action, far(x) - trav + (was ? sample(sg.trip.d, tr[j + 1].t - sg.t0 + .9) * scale : 0), was ? facing(tr, j) : facing([tr[j]], 0), tl.story.cast[a.role].look, null, null, { roll: 0, go: 0, t: lt, parked: 1, riders: 0, trailer: cargo.trailer, cargoItems: cargo.cargoItems }, []); c.restore(); }
    // the speaker is drawn last so nobody covers them
    const heads = {};
    const front = cutTo?.who.length === 1 ? cutTo.who[0] : beat?.who, order = [...scene.actors].sort((a, b) => (a.role === front) - (b.role === front));
    for (const a of order) {
      const { s, prev, x, moving, end, tr, i: at } = st[a.role]; if (abs(x) > 1.6 || aboard.includes(a)) continue;
      const cast = tl.story.cast[a.role], talk = speaking === a.role, since = t - s.t, off = a.role.charCodeAt(0) % 7 * .37;
      let act = moving || s.action !== 'talk' ? s.action : 'idle'; if (MOVERS.has(act) && !moving) act = s.t < sg.t0 || s.x0 !== s.x1 ? 'idle' : act; if (act === 'idle' && talk) act = 'talk';
      // Universal Auto-Carry & Hand-to-Hand Passing (`ហុចឲ្យគ្នា`):
      //   - Stranded carryable props (`bag`, `lantern`, `phone`, etc.) are automatically held/worn by closest actor
      //   - During handoff beats, giver reaches out, receiver opens hands, item flies smoothly palm-to-palm,
      //     and receiver keeps holding it on subsequent beats!
      const isGiver = Boolean(handoff && a.role === handoff.giver);
      const isReceiver = Boolean(handoff && a.role === handoff.receiver);
      const handoffK = handoff ? clamp((t - handoff.t0) / max(0.8, handoff.t1 - handoff.t0), 0, 1) : 0;
      const autoCarry = propPlan.ownerAt(a.role, bi, t);
      if (isGiver && !rides(scene, s.action) && s.action !== 'sleep' && s.action !== 'swim') {
        act = handoffK < 0.28 ? `give:${handoff.item}` : 'receive';
      } else if (isReceiver && !rides(scene, s.action) && s.action !== 'sleep' && s.action !== 'swim') {
        act = handoffK >= 0.72 ? handoff.carryAction : 'receive';
      } else if (autoCarry && !rides(scene, s.action) && s.action !== 'sleep' && s.action !== 'swim' && propPlan.isFreeForAutoCarry(act)) {
        act = autoCarry;
      }
      const local = act === 'idle' || act === 'talk' ? lt + off : since;
      let pose = poseAt(act, local);
      if (act.startsWith('wear:') && moving) {
        const w = poseAt('walk', since);
        pose = { ...w, prop: pose.prop };
      } else if (act.startsWith('wear:') && talk) {
        const tk = poseAt('talk', lt + off);
        pose = { ...tk, prop: pose.prop };
      } else if (moving && !MOVERS.has(act)) {
        const w = poseAt('walk', since);
        const freeLeft = act.startsWith('shoulder:') || (act.startsWith('head:') && pose.hL[1] > 0) || (act.startsWith('hold:') && pose.holdMode !== 'cradle');
        pose = { ...pose, fL: w.fL, fR: w.fR, bob: min(pose.bob, 10) + w.bob, ...(freeLeft ? { hL: w.hL } : {}) };
      }
      if ((act === 'idle' || act === 'talk') && s.emo && s.emo !== 'neutral') {
        if (s.emo === 'scared') pose = { ...pose, bob: pose.bob + 3, head: pose.head + sin(lt * 26 + off) * .025 };
        else if (s.emo === 'angry') pose = { ...pose, lean: pose.lean + .06, head: pose.head + sin(lt * 12) * .018 };
        else if (s.emo === 'sad') pose = { ...pose, lean: pose.lean + .07, head: pose.head + .11 };
        else if (s.emo === 'happy' && talk) pose = { ...pose, bob: pose.bob - abs(sin(lt * 5.2 + off)) * 2.4 };
      }
      if (since < .38 && prev && !isGiver && !isReceiver) { let pa = prev.action === 'talk' ? 'idle' : prev.action; pose = blendPose(poseAt(pa, s.t - prev.t + since), pose, since / .38); }
      let dir;
      if (isGiver && st[handoff.receiver]) dir = st[handoff.receiver].x >= x ? 1 : -1;
      else if (isReceiver && st[handoff.giver]) dir = st[handoff.giver].x >= x ? 1 : -1;
      else if (moving || (MOVERS.has(act) && s.x1 !== s.x0)) dir = s.x1 >= s.x0 ? 1 : -1;
      else { let m = 0, n = 0; for (const b of scene.actors) if (b.role !== a.role && abs(st[b.role].x) < 1.2) { if (beat?.who === b.role) { m = st[b.role].x; n = 1; break; } m += st[b.role].x; n++; } if (s.action === 'run' || s.action === 'push') dir = 1; else dir = n ? (m / n >= x ? 1 : -1) : x <= .12 ? 1 : -1; }
      const voice = beat?.clip ? beat.clip.env[floor((t - beat.v0) * 50)] || 0 : abs(sin(t * 11)) * abs(sin(t * 4.1 + 1)) * .7, mouth = talk ? voice : 0;
      const viseme = talk ? visemeAt(beat?.km || beat?.en || '', clamp((t - beat.v0) / max(0.08, (beat.v1 || beat.v0 + 1) - beat.v0), 0, 0.999)) : null;
      const ghostFade = cast.look === 'ghost' && s.action === 'wave' ? max(0, 1 - since / max(1, end - s.t - 1)) : undefined;
      if (rides(scene, s.action)) {
        const d = facing(tr, at), r = RIDES[s.action], own = (far(x) - far(0)) / scale, v = moving ? r.roll : abs(pace), m = { roll: (own + trav / scale) * d / LOOK[cast.look].scale, go: clamp(v / r.roll, 0, 1), t: lt + off, dark: scene.time === 'night' && !INDOOR.has(scene.place), riders: aboard.length, trailer: cargo.trailer, cargoItems: cargo.cargoItems };
        let p = r.pose ? ridePose(s.action, m, s.gesture, lt + off) : poseAt('row', v > 1 || s.action === 'row' ? lt : 0); if (since < .38 && prev && !rides(scene, prev.action)) p = blendPose(poseAt(prev.action === 'talk' ? 'idle' : prev.action, s.t - prev.t + since), p, since / .38);
        const guests = a.role !== driver ? [] : aboard.map((g, i) => { const q = st[g.role].s; return { role: g.role, look: tl.story.cast[g.role].look, gesture: q.gesture, emo: q.emo, mouth: speaking === g.role ? voice : 0, viseme: speaking === g.role ? viseme : null, t: lt + i + 1, seed: i + 1 }; });
        const rx = far(x), ry = S.g + (r.water ? 8 * S.u : 0), Lsc = LOOK[cast.look].scale, rsc = 1.5 * S.u * Lsc;
        heads[a.role] = actorHeadWorld(rx, ry, p, cast.look, d, 1.5 * S.u);
        guests.forEach((g, gi) => {
          const seat = r.seats[min(gi, r.seats.length - 1)], GL = LOOK[g.look].scale;
          const gp = passengerPose(s.action, seat[1] * Lsc / GL, g.gesture, g.t);
          heads[g.role] = actorHeadWorld(rx + seat[0] * rsc * d, ry, gp, g.look, d, 1.5 * S.u);
        });
        this.drawRide(S, s.action, rx, d, cast.look, p, { emo: s.emo, mouth, viseme, t: lt + off, seed: off }, m, guests); continue;
      }
      if (s.action === 'sleep' && bed && since > .3) {
        const bx = X(bed.x) - 6 * S.u, by = depth(bed) - 62 * S.u * 1.45 + 8 * S.u;
        heads[a.role] = actorHeadWorld(bx, by, pose, cast.look, 1, scale * .9);
        c.save(); c.translate(bx, by); drawActor(c, { pose, look: cast.look, dir: 1, scale: scale * .9, emo: s.emo, mouth, viseme, t: lt + off, seed: off, noShadow: 1 }); c.translate(6 * S.u, 0); c.scale(1.45 * S.u, 1.45 * S.u); blanket(c); c.restore(); continue;
      }
      if (s.action === 'swim' && (scene.place === 'river' || scene.place === 'lake')) { // realistic swimming with splashes, kick foam & submerged crest!
        const sx = X(x), y = S.g - 66 * S.u + sin((lt + off) * 3.4) * 2.6 * S.u;
        heads[a.role] = actorHeadWorld(sx, y, pose, cast.look, dir, scale * .82);
        drawSwimWaterBack(c, sx, y, S.u * 1.15, dir, lt + off);
        c.save(); c.beginPath(); c.rect(sx - 260 * S.u, 0, 520 * S.u, y + 6 * S.u); c.clip(); c.translate(sx, y);
        drawActor(c, { pose, look: cast.look, dir, scale: scale * .82, emo: s.emo, mouth, viseme, t: lt + off, seed: off, noShadow: 1 });
        c.restore();
        drawSwimWaterFront(c, sx, y, S.u * 1.15, dir, lt + off);
        continue;
      }
      // running or racing on the spot drifts gently, so the body has weight; flying lifts custom sprites into the sky too!
      const isCustomFly = !!LOOK[cast.look]?._customSprite && act === 'fly';
      const flyLift = isCustomFly ? pose.y * scale * crowd * 0.85 : 0;
      const drift = (s.action === 'run' && !moving) ? sin(lt * .9 + off) * 22 : (act === 'fly' && !moving) ? sin(lt * 1.4 + off) * 14 : 0;
      const ax = X(x) + drift, ay = S.g + (cast.look === 'ghost' ? -6 : 0) + flyLift;
      heads[a.role] = actorHeadWorld(ax, ay + (isCustomFly ? 0 : 0), pose, cast.look, dir, scale * crowd, lt + off);
      const actCtx = { scene, tl, sg, inRide: false, isCustomFly, flyAct: act === 'fly' };
      if (isCustomFly) {
        c.fillStyle = 'rgba(24,14,30,0.14)';
        c.beginPath(); c.ellipse(ax, S.g + 2, 34 * scale * crowd, 7 * scale * crowd, 0, 0, PI * 2); c.fill();
      }
      this._beforeActor?.(c, a, pose, ax, ay, dir, scale * crowd, cast.look, lt + off, actCtx);
      c.save(); c.translate(ax, ay); drawActor(c, { pose, look: cast.look, dir, scale: scale * crowd, emo: s.emo, mouth, viseme, t: lt + off, seed: off, alpha: ghostFade }); c.restore();
      this._afterActor?.(c, a, pose, ax, ay, dir, scale * crowd, cast.look, lt + off, actCtx);
      if (isGiver || isReceiver) handWorld[a.role] = actorHandWorld(ax, ay, pose, cast.look, dir, scale * crowd);
      if (pose.prop === 'lantern' || pose.prop === 'hold:lantern') S.lights.push([X(x) + dir * 60 * S.u, S.g - 190 * S.u, 360 * S.u]);
    }
    if (handoff && handWorld[handoff.giver] && handWorld[handoff.receiver]) {
      drawActiveHandoff(c, handoff, handWorld[handoff.giver], handWorld[handoff.receiver], t, scale * crowd, PROP);
    }
    for (const q of scene.props) if (FRONT_PROPS.has(q.name)) drawProp(c, q.name, X(q.x) - trav, S.g + 12 * S.u, S.u * 1.45, lt, { wet: scene.place === 'river' || scene.place === 'lake' });
    if (SETS[scene.place].front) this.tiles(trav * 1.25, () => SETS[scene.place].front(c, S));
    if (abs(pace) > 40) { const k = min(1, abs(pace) / 400), sg1 = Math.sign(pace); c.strokeStyle = `rgba(255,255,255,${.34 * k})`; c.lineWidth = 2.5 * S.u; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y = i < 5 ? S.h * (.3 + i * .13) : S.g + (14 + (i - 5) * 24) * S.u, w = (50 + i * 17 % 60) * S.u * (.5 + k), x = ((i * 397 * S.u - trav * (1.3 + i % 3 * .25)) % (W + 260) + W + 260) % (W + 260) - 130; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * sg1, y); c.stroke(); } }
    tint(c, S); weather(c, S); drawExtraWeather(c, S, lt);
    if (cutTo?.size === 'silhouette') {
      const vg = c.createRadialGradient(W / 2, S.g - 150 * S.u, 60 * S.u, W / 2, S.g - 150 * S.u, max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(10,8,20,0.52)');
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
    }
    c.restore();
    this._frame = { sg, t, lt, tl, opts, S, W, H, zoom, cx, cy, shake, beat, cutTo, heads, driver, aboard };
    if (!opts.plain && this._afterWorld) this._afterWorld(c, this._frame);

    if (opts.plain) return;
    const inT = sg.cut === 'iris' ? ease(lt / .45) : 1, outT = !sg.out || sg.out === 'iris' ? ease((sg.t1 - t) / .45) : 1, k = min(inT, outT);
    if (sg.newChapter && lt < 3) this.chapterCard(tl, sg, lt); else if (sg.cut !== 'cut' && lt > .25 && lt < 3.3) this.sceneTag(tl, sg, lt);
    if (beat && beat.who !== '-' && t >= (beat.t0 ?? beat.v0 - .22) && t < beat.v1 + .26) this.subtitles(beat, t, opts.subs || 'km', S);
    if (k < 1) this.iris(k, S); if (sg.prev && (sg.cut === 'fade' || sg.cut === 'wipe')) this.blend(sg, lt, tl);
  }
  // the last picture of the scene before melts away, or slides off when the story jumps to other people
  blend(sg, lt, tl) {
    const d = PACE[sg.cut][2], c = this.c, { W, H } = this; if (lt >= d) { if (this.held?.sg === sg) this.held = null; return; }
    if (this.held?.sg !== sg) { const copy = () => { const o = document.createElement('canvas'); o.width = this.canvas.width; o.height = this.canvas.height; o.getContext('2d').drawImage(this.canvas, 0, 0); return o; }, now = copy(); this.drawScene(sg.prev, sg.prev.t1 - .001, tl, { plain: true }); this.held = { sg, img: copy() }; c.drawImage(now, 0, 0, W, H); }
    const k = ease(lt / d); c.save(); if (sg.cut === 'fade') { c.globalAlpha = 1 - k; c.drawImage(this.held.img, 0, 0, W, H); } else { c.drawImage(this.held.img, -k * W, 0, W, H); c.fillStyle = '#f3c94b'; c.fillRect(W - k * W, 0, 7, H); } c.restore();
  }
  iris(k, S) { const c = this.c, r = k * Math.hypot(S.W, S.H) * .56; c.fillStyle = '#17101c'; c.beginPath(); c.rect(0, 0, S.W, S.H); c.arc(S.W / 2, S.H * .52, r, 0, PI * 2, true); c.fill(); }
  font(px, weight = 700, fam = 'Kantumruy Pro') { return `${weight} ${px}px "${fam}", "Noto Sans Khmer", "Khmer OS Battambang", sans-serif`; }
  outline(text, x, y, px, fill = '#fff', line = '#17101c') { const c = this.c; c.lineJoin = 'round'; c.lineWidth = px * .24; c.strokeStyle = line; c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); }
  sceneTag(tl, sg, lt) {
    const c = this.c, u = min(this.W, this.H) / 720, k = ease((lt - .25) / .4) * ease((3.3 - lt) / .4), txt = sg.scene.label ? (tl.lang === 'en' ? `${sg.scene.place} · ${sg.scene.time}` : `${PLACES[sg.scene.place]} · ${TIMES[sg.scene.time]}`) : sg.scene.title[tl.lang === 'en' ? 'en' : 'km']; if (!txt) return;
    c.save(); c.globalAlpha = k; c.font = this.font(25 * u); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const y = this.H * (this.H > this.W ? .13 : .1), x = 44 * u - (1 - k) * 40;
    c.fillStyle = '#f3c94b'; c.fillRect(x, y - 25 * u, 6 * u, 36 * u); this.outline(txt, x + 19 * u, y, 25 * u); c.restore();
  }
  chapterCard(tl, sg, lt) {
    const c = this.c, { W, H } = this, u = min(W, H) / 720, k = ease(lt / .5) * ease((3 - lt) / .5), ch = tl.story.chapters[sg.scene.chapter], en = tl.lang === 'en', num = sg.scene.chapter + 1;
    c.save(); c.globalAlpha = k * .62; c.fillStyle = '#17101c'; c.fillRect(0, H / 2 - 112 * u, W, 224 * u); c.globalAlpha = k; c.textAlign = 'center'; c.fillStyle = '#f3c94b'; c.font = this.font(27 * u); c.fillText(en ? `Chapter ${num}` : `ភាគទី ${String(num).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d])}`, W / 2, H / 2 - 38 * u);
    c.font = en ? this.font(52 * u) : this.font(46 * u, 400, 'Moul'); const chName = en ? ch.en.trim() || ch.km : ch.km; this.fit(chName, W * .86); c.fillStyle = '#fff'; c.fillText(chName, W / 2, H / 2 + 42 * u); c.restore();
  }
  fit(text, w) {
    const c = this.c, f = c.font, key = `${f}|${text}`;
    let m = this._fitCache?.get(key);
    if (m === undefined) {
      m = c.measureText(text).width;
      if (this._fitCache) {
        if (this._fitCache.size >= 512) this._fitCache.clear();
        this._fitCache.set(key, m);
      }
    }
    if (m > w) c.font = f.replace(/(\d+(?:\.\d+)?)px/, (_, p) => (p * w / m).toFixed(1) + 'px');
  }
  subtitles(b, t, mode, S) {
    if (mode === 'off') return;
    const c = this.c, { W, H } = this, u = S.u, tall = H > W * 1.2, main = mode === 'en' ? 'en' : 'km', px = (tall ? 38 : 34) * u, width = W * (tall ? .88 : .8);
    const key = `${b.id}|${mode}|${(b.v0 || 0).toFixed(2)}|${(b.v1 || 0).toFixed(2)}|${b.clip ? 1 : 0}`; let cards = this.subs.get(key);
    if (!cards) {
      if (this.subs.size >= 120) this.subs.clear();
      cards = { a: subtitleCards(c, b, main, width, this.font(px)), b: mode === 'both' ? subtitleCards(c, b, 'en', width, this.font(px * .62, 600)) : [] };
      this.subs.set(key, cards);
    }
    const now = l => l.find(k => t < k.t1) || l.at(-1), A = now(cards.a), B = cards.b.length ? now(cards.b) : null; if (!A) return;
    const lh = main === 'km' ? px * 1.62 : px * 1.3, lh2 = px * .84;
    c.save(); c.globalAlpha = ease((t - A.t0) / .1);
    drawStyledSubtitle(this, b, A, B, px, lh, lh2, u, main);
    c.restore();
  }
  card(tl, sg, t) {
    const c = this.c, { W, H } = this, u = min(W, H) / 720, title = sg.kind === 'title', ref = title ? tl.segs[1] : tl.segs.at(-2), en = tl.lang === 'en', lt = t - sg.t0;
    this.drawScene({ ...ref, beats: ref.beats }, title ? ref.t0 + 2 + lt * .25 : ref.t1 - 1 + lt * .05, tl, { plain: true, wide: true });
    c.fillStyle = 'rgba(23,16,28,.58)'; c.fillRect(0, 0, W, H); c.save(); c.textAlign = 'center'; const k = ease(lt / .7), y = H * .47 + (1 - k) * 22 * u; c.globalAlpha = k;
    const ep = tl.story.episode, kmN = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]), name = o => en ? o.en.trim() || o.km : o.km;
    const big = title ? name(tl.story.title) : ep && ep.n < ep.total ? (en ? 'To be continued' : 'នៅមានត') : en ? 'The End' : 'ចប់';
    c.font = en ? this.font(78 * u) : this.font(68 * u, 400, 'Moul'); this.fit(big, W * .88); c.lineJoin = 'round'; c.lineWidth = 15 * u; c.strokeStyle = '#17101c'; c.strokeText(big, W / 2, y); c.fillStyle = '#f3c94b'; c.fillText(big, W / 2, y);
    c.font = this.font(28 * u, 600); c.fillStyle = '#fff'; const small = title && ep ? (en ? `Episode ${ep.n}` : `វគ្គទី ${kmN(ep.n)}`) + (ep.n > 1 && name(ep.title) !== big ? (en ? ': ' : '៖ ') + name(ep.title) : '') : !title && ep && ep.n < ep.total ? (en ? `See you in episode ${ep.n + 1}` : `សូមរង់ចាំទស្សនាវគ្គទី ${kmN(ep.n + 1)}`) : title ? (en ? '' : tl.story.title.en.trim()) : en ? 'Thank you for watching' : 'សូមអរគុណសម្រាប់ការទស្សនា'; if (small) c.fillText(small, W / 2, y + 74 * u);
    c.restore(); const f = min(title ? 1 : ease((sg.t1 - t) / .9), title ? ease((sg.t1 - t) / .45) : ease(lt / .45)); if (f < 1) { c.fillStyle = `rgba(23,16,28,${1 - f})`; c.fillRect(0, 0, W, H); }
  }
  draw(tl, t, opts = {}) {
    const c = this.c; t = clamp(t, 0, tl.dur - .001); c.setTransform(this.px, 0, 0, this.px, 0, 0);
    const sg = tl.segs.find(s => t < s.t1) || tl.segs.at(-1);
    if (sg.scene) this.drawScene(sg, t, tl, opts); else this.card(tl, sg, t);
    return sg;
  }
}
const seeded = s => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };

export function srt(tl, lang) {
  const c = document.createElement('canvas').getContext('2d'), f = t => { const ms = Math.round(t * 1000), p = (v, n = 2) => String(v).padStart(n, '0'); return `${p(floor(ms / 3600000))}:${p(floor(ms / 60000) % 60)}:${p(floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
  const cards = tl.beats.filter(b => b.who !== '-' && b[lang]).flatMap(b => subtitleCards(c, b, lang, 900, '700 34px "Kantumruy Pro"'));
  return '﻿' + cards.map((k, i) => `${i + 1}\r\n${f(k.t0)} --> ${f(k.t1)}\r\n${k.lines.join('\r\n')}\r\n`).join('\r\n');
}
