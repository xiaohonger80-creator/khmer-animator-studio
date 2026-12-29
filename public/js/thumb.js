// Cover pictures: for the whole story, for each episode (វគ្គ) and for each part (ភាគ).
import { Stage, compile, SIZES, FULL } from './stage.js';
import { drawActor, poseAt, LOOK } from './rig.js';
import { drawProp, propSize, PROP } from './places.js';
import { isRide } from './vehicles.js';
import { infoOf, findThings, inUse } from './names.js';
import { lastEp } from './story.js';
import { branding, drawBrandingOverlay } from './branding-overlay.js';
import { withCharacterDna } from './char-lock.js';
const { min, max, cos, sin, PI } = Math;
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const DARK = '#17101c', GOLD = '#f3c94b', RED = '#d23a40';
export const thumbSize = ratio => FULL[ratio];

// What can have a cover. Part numbers are the ones the film itself shows.
export function scopes(story, lang = 'km') {
  const name = o => lang === 'en' ? o.en?.trim() || o.km : o.km || o.en, eps = lastEp(story), epOf = c => c.ep || 1, title = name(story.title), other = t => t === title ? '' : t;
  const all = { key: 'all', label: 'រឿងទាំងមូល', title, sub: '', ep: 0, part: 0, has: () => true };
  const list = [all], chapters = story.chapters.map((c, i) => ({ c, i })).filter(({ i }) => story.scenes.some(s => s.chapter === i));
  for (let n = 1; n <= eps; n++) {
    const mine = chapters.filter(({ c }) => epOf(c) === n); if (!mine.length) continue;
    if (eps > 1) list.push({ key: 'ep' + n, label: `វគ្គទី ${kmNum(n)}`, title, sub: other(name(mine[0].c)), ep: n, part: 0, has: s => epOf(story.chapters[s.chapter]) === n });
    if (mine.length > 1) for (const { c, i } of mine) list.push({ key: 'part' + i, label: `${eps > 1 ? `វគ្គទី ${kmNum(n)} · ` : ''}ភាគទី ${kmNum(i + 1)}៖ ${name(c)}`, title, sub: other(name(c)), ep: n, part: i + 1, has: s => s.chapter === i });
  }
  return list;
}

export const thumbTimeline = (story, lang) => compile(story, new Map(), { lang });

// The moments that make the strongest covers: two people, strong feelings, real action, something to look at.
export function moments(tl, has, count = 8) {
  const all = [], first = tl.story.scenes.find(has);
  for (const sg of tl.segs) if (sg.scene && has(sg.scene)) {
    const roles = new Set(sg.scene.actors.map(a => a.role)), animal = sg.scene.props.find(p => infoOf(p.name)?.kind === 'animal' && infoOf(p.name).h > 24)?.name;
    sg.beats.forEach((b, i) => {
      const acts = b.acts.filter(a => roles.has(a.role)), named = infoOf(b.prop)?.kind === 'animal' ? b.prop : null, order = [roles.has(b.who) && b.who, ...acts.filter(a => a.action !== 'idle').map(a => a.role), named && 'h', ...acts.map(a => a.role), ...sg.beats.slice(0, i).reverse().map(x => x.who), sg.scene.actors.some(a => a.role === 'h') && 'h', ...roles].filter(r => r && roles.has(r));
      const who = [...new Set(order)].slice(0, 2); if (!who.length && !animal) return;
      const strong = acts.some(a => a.emo && a.emo !== 'neutral'), doing = acts.some(a => !['idle', 'talk', 'walk'].includes(a.action));
      all.push({ id: b.id, sg, beat: b, who: named || (animal && who.length < 2) ? who.slice(0, 1) : who, animal: named || (who.length < 2 ? animal : null), score: (strong ? 3 : 0) + (doing ? 2 : 0) + (who.includes('h') ? 2.5 : 0) + (who.length > 1 || animal ? 1 : 0) + (named ? 2 : 0) + ({ tense: 1.5, epic: 1.5, funny: 1 }[sg.mood] || 0) + (sg.scene === first ? .5 : 0) - i * .01 });
    });
  }
  all.sort((a, b) => b.score - a.score); const out = [], used = new Map();
  for (const limit of [1, 2, 99]) for (const m of all) { if (out.length >= count) break; if (out.includes(m) || (used.get(m.sg) || 0) >= limit) continue; used.set(m.sg, (used.get(m.sg) || 0) + 1); out.push(m); }
  return out;
}

const seg = new Intl.Segmenter('km', { granularity: 'word' });
function wrap(c, text, width) { // breaks between words, never inside a Khmer cluster
  const lines = []; let line = ''; for (const { segment } of seg.segment(text.trim())) { if (line.trim() && c.measureText((line + segment).trimEnd()).width > width) { lines.push(line.trim()); line = segment; } else line += segment; }
  if (line.trim()) lines.push(line.trim()); return lines;
}
// The largest letters that fit the box.
function fitText(c, text, font, w, h, big, small, rows, lead) {
  for (let px = big; ; px -= 2) { c.font = font(px); const lines = wrap(c, text, w), ok = lines.length <= rows && lines.length * px * lead <= h && lines.every(l => c.measureText(l).width <= w); if (!ok && px > small) continue; // then even lines, so no word stands alone
    if (ok && lines.length > 1) for (let k = w * .95; k > w * .45; k *= .95) { const l = wrap(c, text, k); if (l.length > lines.length) break; lines.splice(0, lines.length, ...l); }
    return { px, lines, font: font(px) }; }
}
const rich = (c, text, x, y, px, fill) => { c.lineJoin = 'round'; c.strokeStyle = DARK; c.lineWidth = px * .26; c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); };

const work = {}; const layer = (k, w, h) => { const o = work[k] ||= document.createElement('canvas'); o.width = w; o.height = h; return o; };
let stage = null;
export function clearThumbWorkCanvases() {
  let n = 0;
  for (const k of Object.keys(work)) {
    if (work[k]) { work[k].width = 0; work[k].height = 0; delete work[k]; n++; }
  }
  if (stage?.cache) {
    for (const entry of stage.cache.values()) {
      for (const k of ['img', 'far', 'sky']) {
        if (entry?.[k]) { entry[k].width = 0; entry[k].height = 0; entry[k] = null; }
      }
      n++;
    }
    stage.cache.clear();
  }
  return n;
}

// Dimensions [halfWidth, height] for built-in places/objects props not listed in INFO (names.js)
const EXTRA_SIZE = {
  chest: [46, 70], birthday: [48, 86], flowers: [56, 62], trophy: [36, 94], lamp: [34, 152],
  basket: [40, 56], boat: [196, 80], fire: [42, 92], table: [84, 84], well: [64, 144],
  drum: [48, 84], mango: [108, 210], radio: [46, 78], ship: [116, 112], cart: [92, 92],
  tent: [88, 110], crystal: [42, 100], sack: [42, 84], books: [44, 66], money: [44, 52],
  ball: [20, 34], jar: [44, 92], tv: [72, 128], computer: [86, 138], motorbike: [88, 120],
  bicycle: [84, 108], car: [138, 118], tuktuk: [118, 132], tractor: [118, 128], oxcart: [138, 122],
  bus: [192, 198], compost: [76, 66], sign: [60, 106], rock: [60, 60], chair: [40, 100], ladder: [32, 192],
};
const SKIP_THUMB_PROP = new Set(['plane', 'helicopter', 'house', 'fence', 'wall', 'bed', 'bridge', 'brokenbridge', 'pagoda', 'wardrobe', 'shelf', 'mosquitonet', 'blackboard', 'stall', 'palm', 'bamboo', 'tree']);
const STORY_HINTS = [
  [/ខួបកំណើត|នំខួបកំណើត|birthday/i, 'birthday'], [/កំណប់|ហិប|treasure|chest/i, 'chest'], [/ក្រមា|krama/i, 'krama'],
  [/កាដូ|អំណោយ|gift|present/i, 'gift'], [/ពានរង្វាន់|រង្វាន់|trophy|prize/i, 'trophy'], [/មាស|gold/i, 'gold'],
  [/ត្បូង|ពេជ្រ|crystal|gem/i, 'crystal'], [/ផ្កាឈូក|lotus/i, 'lotus'], [/ផ្កា|flower/i, 'flowers'],
  [/លុយ|ប្រាក់|money/i, 'money'], [/ចង្កៀង|lantern|lamp/i, 'lamp'], [/ទូក|boat/i, 'boat'],
  [/កន្ត្រក|កញ្ច្រែង|basket/i, 'basket'], [/សៀវភៅ|book/i, 'books'], [/ខ្លែង|kite/i, 'kite'],
  [/ស្គរ|drum/i, 'drum'], [/ម៉ូតូ|motorbike/i, 'motorbike'], [/កង់|bicycle/i, 'bicycle'],
  [/តុកតុក|tuktuk/i, 'tuktuk'], [/ឡាន|car\b/i, 'car'], [/បាល់|ball/i, 'ball'],
  [/ភ្លើង|fire/i, 'fire'], [/វិទ្យុ|radio/i, 'radio'], [/ដើមស្វាយ|ស្វាយ|mango/i, 'mango'],
  [/ជីកំប៉ុស|compost/i, 'compost'], [/រទេះ|cart/i, 'cart'], [/នំ|cake/i, 'cake'], [/កុំព្យូទ័រ|computer/i, 'computer'],
];
function propBox(name) {
  const o = infoOf(name);
  if (o) return [max(14, o.w), max(22, o.h)];
  return EXTRA_SIZE[name] || [54, 80];
}
export function storyPropsFor(tl, sg, beat, title, sub, animal) {
  const out = [];
  const add = k => { if (k && k !== animal && !SKIP_THUMB_PROP.has(k) && PROP[k] && !out.includes(k)) out.push(k); };
  const scanText = txt => {
    if (!txt) return;
    for (const [re, k] of STORY_HINTS) if (re.test(txt)) add(k);
    for (const [, k] of findThings(txt)) add(k);
  };
  // 1. Title & subtitle keywords (most recognizable story icon!)
  scanText(`${title} ${sub}`);
  // 2. Active beat & scene props / held objects
  add(beat.prop);
  for (const a of beat.acts || []) { const h = inUse(a.action || ''); if (h && h !== a.action) add(h); }
  for (const p of sg.scene.props || []) add(p.name);
  scanText(`${sg.scene.title?.km || ''} ${beat.km || ''} ${beat.en || ''}`);
  // 3. Fallback to other scenes in the same chapter/story so every cover has relevant story props
  const ch = sg.scene.chapter;
  for (const s of tl.story.scenes || []) if (s.chapter === ch) for (const p of s.props || []) add(p.name);
  for (const s of tl.story.scenes || []) for (const p of s.props || []) add(p.name);
  return out.slice(0, 3);
}
function drawStickerProp(l, name, x, y, maxW, maxH, rot = 0) {
  const fn = PROP[name]; if (!fn) return;
  const [w, h] = propBox(name), o = infoOf(name);
  const s = min(maxW / (w * 2), maxH / h);
  l.save();
  l.translate(x, y);
  if (rot) l.rotate(rot);
  // Air creatures in animals.js are drawn elevated above y=0; boat hull extends down to y=+40
  if (o?.air && !name.startsWith('ai_')) l.translate(0, h * s * 0.42);
  else if (name === 'boat') l.translate(0, -40 * s);
  l.scale(s, s);
  fn(l, 1.4, { go: 0 });
  l.restore();
}

// Optional additive thumbnail style hook (default 'classic' leaves original output 100% untouched).
let _thumbStyler = null;
export function registerThumbStyler(fn) { _thumbStyler = typeof fn === 'function' ? fn : null; }

// opts: { pick, title, sub, ep, part, ratio, lang, width, flip }
export function drawThumb(canvas, tl, opts = {}) {
  if (_thumbStyler && !opts._raw) {
    try { return _thumbStyler(canvas, tl, opts, o => drawThumb(canvas, tl, { ...o, _raw: true })); } catch (e) { console.warn('[thumb:style]', e?.message || e); }
  }
  const { pick, title = '', sub = '', ep = 0, part = 0, ratio = '16:9', lang = 'km', width, plain, flip } = opts;
  const [W, H] = SIZES[ratio], px = (width || FULL[ratio][0]) / W, u = min(W, H) / 720, c = canvas.getContext('2d'); canvas.width = Math.round(W * px); canvas.height = Math.round(H * px); c.setTransform(px, 0, 0, px, 0, 0);
  const wide = W > H, tall = H > W * 1.2, { sg, beat, who, animal } = pick;

  // the place, without its people, a little soft so the faces stand out
  stage ||= new Stage(document.createElement('canvas')); stage.setRatio(ratio, px);
  const scene = { ...sg.scene, actors: [], props: sg.scene.props.filter(p => p.name !== animal) }; stage.c.setTransform(px, 0, 0, px, 0, 0);
  stage.drawScene({ ...sg, scene, shots: null, tracks: {}, beats: [{ ...beat, who: '-', acts: [] }] }, min(sg.t1 - .01, beat.t0 + .6), tl, { plain: true, wide: true });
  // Fast soft bokeh via 1/5 downsample-upsample instead of slow CPU Gaussian c.filter = blur() (Fix B7).
  const z = 1.16, bw = max(32, Math.round(W / 5)), bh = max(32, Math.round(H / 5));
  const B = layer('blurBg', bw, bh), bc = B.getContext('2d');
  bc.imageSmoothingEnabled = true; bc.imageSmoothingQuality = 'high';
  bc.clearRect(0, 0, bw, bh);
  bc.drawImage(stage.canvas, 0, 0, bw, bh);
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(B, W / 2 - W * z / 2, H * .62 - H * z * .62, W * z, H * z);
  c.fillStyle = 'rgba(255, 245, 220, 0.08)'; c.fillRect(0, 0, W, H);
  c.restore();
  const glow = c.createRadialGradient(W * (wide ? .74 : .5), H * (wide ? .5 : .68), 20, W * (wide ? .74 : .5), H * (wide ? .5 : .68), H * .6); glow.addColorStop(0, 'rgba(255,240,190,.5)'); glow.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = glow; c.fillRect(0, 0, W, H);
  if (!plain) { const g = wide ? c.createLinearGradient(0, 0, W * .72, 0) : c.createLinearGradient(0, 0, 0, H * (tall ? .56 : .6)); g.addColorStop(0, 'rgba(23,16,28,.9)'); g.addColorStop(.6, 'rgba(23,16,28,.62)'); g.addColorStop(1, 'rgba(23,16,28,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }

  // people as large cut-outs with a white edge — cleanly spaced apart so heads and arms do not overlap
  const L = layer('people', canvas.width, canvas.height), l = L.getContext('2d'); l.setTransform(px, 0, 0, px, 0, 0);
  const pair = who.length > 1 || animal;
  const base = H * (wide ? (pair ? .96 : 1.14) : tall ? (pair ? .54 : .62) : (pair ? .72 : .82));
  const top = H * (wide ? (pair ? .22 : .17) : tall ? .60 : .56);
  const xs = wide ? (pair ? [.595, .895] : [.77]) : pair ? [.24, .76] : [.5];
  if (flip && pair) xs.reverse();
  if (animal && who.length) { if (wide) xs[flip ? 1 : 0] -= .03; else xs[flip ? 1 : 0] -= .02; }
  const person = (role, i) => {
    const member = tl.story.cast[role], look = member.look, dna = member.dna || null;
    const act = beat.acts.find(a => a.role === role), raw = act?.action || 'idle', calm = raw === 'idle' || raw === 'walk' || raw === 'ride' || raw === 'sleep' || raw === 'swim' || isRide(raw);
    const mood = { happy: 'happy', funny: 'happy', calm: 'happy', epic: 'surprised', tense: 'scared', sad: 'sad' }[sg.mood] || 'happy', emo = act?.emo && act.emo !== 'neutral' ? act.emo : mood;
    const s = LOOK[look].scale, scCap = s > 2 ? .58 : s ** -.65, size = base / 180 * scCap * (i ? .93 : 1), dir = pair ? (xs[i] < xs[1 - i] ? 1 : -1) : -1;
    l.save(); l.translate(W * xs[i], top + (i ? H * .03 : 0) + base * (i ? .93 : 1));
    withCharacterDna(look, dna, () => {
      drawActor(l, { pose: poseAt(calm ? 'talk' : raw, 1.05), look, dir, scale: size, emo, mouth: emo === 'sad' ? .1 : .5, t: 2, seed: dna?.faceSeed || 0, noShadow: 1 });
    });
    l.restore();
  };
  if (who[1] && !animal) person(who[1], 1);
  if (who[0]) person(who[0], 0);
  if (animal) { // in front, so its face is never hidden; its shadow on the ground is cut away
    const [w, h] = propBox(animal), x = who.length ? xs[1] : .75, s = min(W * (wide ? .18 : .25) / w, H * (wide ? .52 : .30) / h); l.save(); l.translate(W * x, H * .97); if (who.length && xs[0] < x) l.scale(-1, 1); l.beginPath(); l.rect(-W, -H * 2, W * 2, H * 2); l.clip(); drawProp(l, animal, 0, 0, s, 0); l.restore();
  }
  // Story-related foreground props with matching crisp white sticker outline!
  const extras = storyPropsFor(tl, sg, beat, title, sub, animal);
  if (extras[0]) {
    if (wide) drawStickerProp(l, extras[0], W * (pair ? .745 : .57), H * .965, W * .17, H * .24, -0.04);
    else drawStickerProp(l, extras[0], W * .50, H * .965, W * .25, H * (tall ? .15 : .20), -0.03);
  }
  if (extras[1] && !plain) {
    if (wide) {
      drawStickerProp(l, extras[1], W * (extras[2] ? .135 : .17), H * .955, W * .14, H * .20, 0.06);
      if (extras[2]) drawStickerProp(l, extras[2], W * .305, H * .955, W * .13, H * .18, -0.07);
    } else drawStickerProp(l, extras[1], W * .50, H * (tall ? .59 : .56), W * .20, H * (tall ? .11 : .12), 0.05);
  }
  const M = layer('edge', canvas.width, canvas.height), m = M.getContext('2d'); m.drawImage(L, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = '#fff'; m.fillRect(0, 0, M.width, M.height);
  const E = layer('ring', canvas.width, canvas.height), e = E.getContext('2d'), r = 6.5 * u * px; for (let i = 0; i < 24; i++) e.drawImage(M, cos(i / 12 * PI) * r, sin(i / 12 * PI) * r); e.drawImage(L, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = 'rgba(10,5,15,.6)'; c.shadowBlur = 22 * u * px; c.drawImage(E, 0, 0); c.restore();
  if (plain) return canvas;
  if (!wide) { const g = c.createLinearGradient(0, H * .82, 0, H); g.addColorStop(0, 'rgba(23,16,28,0)'); g.addColorStop(1, 'rgba(23,16,28,.55)'); c.fillStyle = g; c.fillRect(0, H * .82, W, H * .18); }

  // words: number badges, title, name of the part. The lower right corner stays free for the clock YouTube puts there.
  const en = lang === 'en', body = p => `700 ${p}px "Kantumruy Pro", "Noto Sans Khmer", sans-serif`, head = en ? body : p => `400 ${p}px "Moul", "Kantumruy Pro", "Noto Sans Khmer", serif`;
  const x0 = wide ? 48 * u : W / 2, boxW = wide ? W * .42 : W * .88, y0 = H * (wide ? .075 : tall ? .13 : .055), bottom = H * (wide ? (extras[1] ? .72 : .93) : tall ? .47 : .45), align = wide ? 'left' : 'center';
  const tags = [ep > 0 && [en ? `EPISODE ${ep}` : `វគ្គទី ${kmNum(ep)}`, RED, '#fff'], part > 0 && [en ? `PART ${part}` : `ភាគទី ${kmNum(part)}`, GOLD, '#2a1c08']].filter(Boolean);
  let y = y0; c.textBaseline = 'alphabetic';
  if (tags.length) {
    const p = (wide ? 46 : 44) * u, bh = p * 1.72, pad = p * .55, gap = 14 * u; c.font = body(p); c.textAlign = 'left'; const ws = tags.map(t => c.measureText(t[0]).width + pad * 2); let x = wide ? x0 : (W - ws.reduce((a, b) => a + b, gap * (ws.length - 1))) / 2;
    tags.forEach(([t, bg, fg], i) => { c.fillStyle = bg; c.strokeStyle = '#fff'; c.lineWidth = 4 * u; c.beginPath(); c.roundRect(x, y, ws[i], bh, 12 * u); c.fill(); c.stroke(); c.fillStyle = fg; c.fillText(t, x + pad, y + bh * .68); x += ws[i] + gap; }); y += bh + 16 * u;
  }
  c.textAlign = align; const lead = en ? 1.18 : 1.62, subLead = en ? 1.25 : 1.55, S = sub.trim() ? fitText(c, sub, body, boxW, H * .2, (wide ? 48 : 56) * u, 26 * u, 2, subLead) : null, subH = S ? S.lines.length * S.px * subLead + 12 * u : 0;
  const T = title.trim() ? fitText(c, title, head, boxW, bottom - y - subH, (wide ? 104 : 92) * u, 30 * u, wide ? 4 : 3, lead) : null, used = (T ? T.lines.length * T.px * lead : 0) + subH; y += max(0, (bottom - y - used) * (wide ? .42 : .25));
  if (T) { c.font = T.font; T.lines.forEach((s, i) => rich(c, s, x0, y + T.px * lead * (i + .7), T.px, T.lines.length > 1 && i % 2 ? '#fff' : GOLD)); y += T.lines.length * T.px * lead + 12 * u; }
  if (S) { c.font = S.font; S.lines.forEach((s, i) => rich(c, s, x0, y + S.px * subLead * (i + .66), S.px, '#fff')); }
  if (branding.showOnThumb && (branding.sponsor.enabled || branding.watermark.enabled)) drawBrandingOverlay(c, W, H, { kind: 'thumb' });
  return canvas;
}
export const toJpeg = canvas => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('បង្កើតរូបមិនបាន')), 'image/jpeg', .9));
