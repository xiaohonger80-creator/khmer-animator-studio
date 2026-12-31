// 2D puppet: poses are hand/foot targets solved with two-bone IK, so every action is a pure function of time.
const { sin, cos, PI, abs, max, min, atan2, hypot, acos, floor } = Math;
const INK = '#2b1c24';

// small things that can be held: name -> { f: how it is drawn, h: height }. Filled by objects.js and places.js.
export const inHand = {};
let propLookup = null;
export const registerPropLookup = fn => { propLookup = fn; };
const lookupProp = name => inHand[name] || (propLookup ? propLookup(name) : null);
const beast = (skin, inner, b, o) => ({ head: 'beast', skin, inner, b, ...o });
const SKIN = { a: '#d69c6f', b: '#c98e62', c: '#e3ae83', old: '#c6926b' };
export const LOOK = {
  farmer: { skin: SKIN.b, hair: '#221814', style: 'short', shirt: '#3f7d58', sleeve: 1, pants: '#3b4a6b', krama: '#c8343a', hat: 'palm', scale: 1 },
  boy: { skin: SKIN.a, hair: '#1d1716', style: 'spiky', shirt: '#e2a032', pants: '#31506e', scale: .88 },
  girl: { skin: SKIN.c, hair: '#24161a', style: 'pony', shirt: '#d9587a', bottom: 'sarong', pants: '#4b3b78', scale: .88 },
  girl2: { skin: SKIN.a, hair: '#1f1417', style: 'bob', shirt: '#2f9a94', bottom: 'skirt', pants: '#233a55', krama: '#e8b23a', scale: .88 },
  sporty: { skin: SKIN.a, hair: '#1d1716', style: 'short', shirt: '#e7e4da', pants: '#c8343a', shorts: 1, band: '#c8343a', scale: .96, wide: 1.14 },
  sportyf: { skin: SKIN.c, hair: '#24161a', style: 'pony', shirt: '#2f78b7', pants: '#1f2d45', band: '#f3c94b', scale: .93 },
  father: { skin: SKIN.b, hair: '#2c2220', style: 'short', shirt: '#7a5a3c', sleeve: 1, pants: '#33363f', krama: '#3a62a8', tache: '#2c2220', scale: 1 },
  mother: { skin: SKIN.a, hair: '#2b1d1c', style: 'bun', shirt: '#9a4f8c', bottom: 'sarong', pants: '#2f6b5c', scale: .97 },
  grandpa: { skin: SKIN.old, hair: '#e9e4dc', style: 'bald', shirt: '#e9dfc8', sleeve: 1, bottom: 'sarong', pants: '#6a3f34', krama: '#c8343a', beard: '#f0ebe2', scale: .94, stoop: .1 },
  grandma: { skin: SKIN.old, hair: '#dcd6d0', style: 'bun', shirt: '#f1e7d3', sleeve: 1, bottom: 'sarong', pants: '#57407a', krama: '#3f8f7d', scale: .9, stoop: .12 },
  // ---------- 4-legged animals (walk, run, sit, sleep, jump on all 4 legs!) ----------
  rabbit: { head: 'rabbit', skin: '#f2ebe2', inner: '#f0aeb0', shirt: '#4b7fb5', pants: '#8a5a38', scale: .78, quadruped: 1, q: { L: 24, H: 17, R: 14, lw: 7.5, belly: '#fff5ee', tail: 'bob', tailCol: '#fff', neck: [19, -14], hop: 1 } },
  monkey: { head: 'monkey', skin: '#8a5a3a', inner: '#e9c39a', shirt: '#e2a032', pants: '#5c3f7a', scale: .82 },
  tiger: { head: 'tiger', skin: '#ee9a3c', inner: '#fbf0dc', shirt: '#7c2740', pants: '#3a2c3a', scale: 1.08, wide: 1.12, quadruped: 1, q: { L: 42, H: 28, R: 18, lw: 10.5, belly: '#fbf0dc', stripe: '#3a2128', tail: 'sway', neck: [35, -14] } },
  ghost: { head: 'ghost', skin: '#e9f2f7', hair: '#34455c', style: 'long', shirt: '#dfeaf3', bottom: 'fade', pants: '#dfeaf3', scale: .9, glow: 1 },
  kid: { skin: SKIN.a, hair: '#1d1716', style: 'spiky', shirt: '#4f9bd1', pants: '#c8683a', shorts: 1, scale: .64, big: 1.28 },
  kidf: { skin: SKIN.c, hair: '#24161a', style: 'bob', shirt: '#f0c04a', bottom: 'skirt', pants: '#c8506e', scale: .63, big: 1.28 },
  man: { skin: SKIN.a, hair: '#221814', style: 'short', shirt: '#5b86b8', pants: '#3b3f4a', scale: 1 },
  man2: { skin: SKIN.b, hair: '#1d1716', style: 'short', shirt: '#b8863b', pants: '#4a5a3f', krama: '#4f7f4a', tache: '#2c2220', scale: .98 },
  woman: { skin: SKIN.c, hair: '#2b1d1c', style: 'long', shirt: '#2f8f8a', bottom: 'sarong', pants: '#7a3550', scale: .96 },
  woman2: { skin: SKIN.b, hair: '#24161a', style: 'bun', shirt: '#d98a4a', bottom: 'sarong', pants: '#3f4f7a', krama: '#b8404a', scale: .95 },
  grandpa: { skin: SKIN.old, hair: '#e9e4dc', style: 'bald', shirt: '#e9dfc8', sleeve: 1, bottom: 'sarong', pants: '#6a3f34', krama: '#c8343a', beard: '#f0ebe2', scale: .94, stoop: .1 },
  grandma: { skin: SKIN.old, hair: '#dcd6d0', style: 'bun', shirt: '#f1e7d3', sleeve: 1, bottom: 'sarong', pants: '#57407a', krama: '#3f8f7d', scale: .9, stoop: .12 },
  grandpa2: { skin: SKIN.old, hair: '#cfcac2', style: 'short', shirt: '#8fa58a', sleeve: 1, pants: '#5a4a3c', tache: '#e6e0d6', scale: .95, stoop: .1 },
  grandma2: { skin: SKIN.old, hair: '#bdb6ae', style: 'bob', shirt: '#b9a0c8', sleeve: 1, bottom: 'sarong', pants: '#6b4a3a', scale: .89, stoop: .12 },
  monk: { skin: SKIN.b, style: 'shaved', shirt: '#e0902c', bottom: 'sarong', pants: '#d07a1e', scale: .98 },
  doctor: { skin: SKIN.a, hair: '#221814', style: 'short', shirt: '#f5f7f8', sleeve: 1, pants: '#42627a', scope: 1, scale: .99 },
  doctorf: { skin: SKIN.c, hair: '#24161a', style: 'bun', shirt: '#f5f7f8', sleeve: 1, bottom: 'skirt', pants: '#5b9aa8', scope: 1, scale: .95 },
  police: { skin: SKIN.b, hair: '#1d1716', style: 'short', shirt: '#6f86a0', sleeve: 1, pants: '#2c3a52', hat: 'cap', scale: 1.01 },
  king: { skin: SKIN.a, hair: '#221814', style: 'short', shirt: '#c99a2e', sleeve: 1, bottom: 'sarong', pants: '#8a2f45', hat: 'crown', tache: '#2c2220', scale: 1.02 },
  // New city / royal humans
  office: { skin: SKIN.a, hair: '#1e1918', style: 'short', shirt: '#eef2f6', sleeve: 1, pants: '#2b3342', tie: '#c8343a', jacket: '#313d52', scale: 1 },
  officef: { skin: SKIN.c, hair: '#24161a', style: 'bob', shirt: '#fdf4f6', sleeve: 1, bottom: 'skirt', pants: '#2c3548', tie: '#d9587a', jacket: '#3b4a64', scale: .95 },
  chef: { skin: SKIN.b, hair: '#221814', style: 'short', shirt: '#f8f6f0', sleeve: 1, pants: '#343b46', hat: 'chef', scarf: '#d8413a', tache: '#2c2220', scale: 1, wide: 1.08 },
  worker: { skin: SKIN.b, hair: '#1d1716', style: 'short', shirt: '#3f6a8a', pants: '#35455a', hat: 'hardhat', vest: '#f29f24', scale: 1.02, wide: 1.08 },
  delivery: { skin: SKIN.a, hair: '#1d1716', style: 'short', shirt: '#1ea896', sleeve: 1, pants: '#2b394a', hat: 'cap_teal', vest: '#f2a93b', scale: .97 },
  singer: { skin: SKIN.c, hair: '#24161a', style: 'pony', shirt: '#b64392', sleeve: 1, bottom: 'skirt', pants: '#2a2240', headset: 1, scale: .94 },
  teacher: { skin: SKIN.a, hair: '#24161a', style: 'bun', shirt: '#f0e2c8', sleeve: 1, bottom: 'sarong', pants: '#4f3a6b', glasses: 1, scale: .96 },
  prince: { skin: SKIN.c, hair: '#1e161a', style: 'short', shirt: '#e0ad38', sleeve: 1, pants: '#7e263c', bottom: 'sarong', hat: 'mukot', collar: '#f5cf64', scale: 1.01 },
  princess: { skin: SKIN.c, hair: '#24161a', style: 'long', shirt: '#e36494', bottom: 'sarong', pants: '#b53f74', hat: 'tiara', collar: '#f5cf64', scale: .95 },
  // Angels (ទេវតា)
  angel: { skin: '#f6d8b8', hair: '#1e161a', style: 'short', shirt: '#f4c752', sleeve: 1, bottom: 'sarong', pants: '#3768a0', hat: 'mukot', collar: '#f8de7e', wings: 'angel', halo: 1, glow: 1, glowCol: 'rgba(255,228,125,.52)', scale: 1.08 },
  angelf: { skin: '#f8dcc0', hair: '#24161a', style: 'long', shirt: '#f49ec0', bottom: 'sarong', pants: '#d9882c', hat: 'apsara', collar: '#f8de7e', wings: 'angel', halo: 1, glow: 1, glowCol: 'rgba(255,212,155,.52)', scale: 1.02 },
  // Giants / Yaksha (យក្ស - ធំជាងមនុស្សធម្មតា ៣ដង)
  yak: { head: 'yak', skin: '#589448', inner: '#d9483b', hair: '#1d1522', style: 'short', shirt: '#94252c', sleeve: 1, pants: '#273a52', hat: 'yak_crown', collar: '#f3c342', armor: '#d49a28', tusks: 1, yakBrow: 1, scale: 2.98, wide: 1.24, big: 1.04 },
  yakf: { head: 'yak', skin: '#86669c', inner: '#e05868', hair: '#1f1628', style: 'long', shirt: '#a82c58', bottom: 'sarong', pants: '#3b2854', hat: 'yak_crown', collar: '#f3c342', armor: '#d49a28', tusks: 1, yakBrow: 1, scale: 2.86, wide: 1.18, big: 1.04 },
  // 4-legged animals (walking on 4 legs)
  lion: beast('#e3ab55', '#fbe7c0', { ear: 'round', mane: '#9a5428', tail: 6 }, { shirt: '#b03a3a', pants: '#5a3a2c', scale: 1.04, quadruped: 1, q: { L: 42, H: 29, R: 18, lw: 10, belly: '#fbe7c0', mane: '#9a5428', tail: 'tuft', neck: [34, -17] } }),
  elephant: beast('#9aa3b4', '#d6b0b4', { ear: 'wide', nose: 'trunk', tail: 4 }, { shirt: '#3f7d8a', pants: '#4a3f5c', scale: 1.24, wide: 1.16, quadruped: 1, q: { L: 48, H: 32, R: 26, lw: 14, tail: 'tuft', neck: [36, -15] } }),
  bear: beast('#7c5238', '#d9b48a', { ear: 'round' }, { shirt: '#4f8a5a', pants: '#3b4a6b', scale: 1.06, quadruped: 1, q: { L: 38, H: 24, R: 22, lw: 11, belly: '#b58458', tail: 'bob', neck: [31, -13] } }),
  panda: beast('#f6f3ec', '#ffffff', { ear: 'round', earCol: '#2f2a30', patch: '#2f2a30' }, { shirt: '#c8506e', pants: '#2f2a30', scale: .98, quadruped: 1, q: { L: 36, H: 23, R: 21, lw: 11, saddle: '#2f2a30', legCol: '#2f2a30', tail: 'bob', neck: [29, -13] } }),
  wolf: beast('#7f8792', '#dfe3e6', { ear: 'point', tail: 12, fang: 1 }, { shirt: '#4a4458', pants: '#2f3340', scale: .96, quadruped: 1, q: { L: 34, H: 27, R: 14.5, lw: 8, belly: '#dfe3e6', tail: 'bushy', neck: [29, -16] } }),
  fox: beast('#e07a34', '#fff3e0', { ear: 'point', tail: 12 }, { shirt: '#3f6a8a', pants: '#4a3a30', scale: .85, quadruped: 1, q: { L: 30, H: 23, R: 13, lw: 7, belly: '#fff3e0', tail: 'bushy', tailTip: '#fff3e0', neck: [25, -14] } }),
  dog: beast('#c79a6b', '#f3e2c8', { ear: 'flop', earCol: '#8a5a3a', tail: 6 }, { shirt: '#3f78b7', pants: '#4a4a55', scale: .84, quadruped: 1, q: { L: 32, H: 25, R: 15, lw: 8, belly: '#f3e2c8', tail: 'wag', neck: [26, -15] } }),
  cat: beast('#f0b060', '#fff3e0', { ear: 'point', tail: 6, nose: '#e58a92', whisker: 1, stripe: '#c8803a' }, { shirt: '#8a5aa8', pants: '#3f4f6a', scale: .76, quadruped: 1, q: { L: 28, H: 22, R: 13, lw: 7, belly: '#fff3e0', tail: 'curl_up', stripe: '#c8803a', neck: [22, -14] } }),
  ox: beast('#c9a27c', '#ecd3ba', { ear: 'leaf', horn: 'cow', nose: 'wide', tail: 4 }, { shirt: '#8a4a3a', pants: '#3f4a5a', scale: 1.06, quadruped: 1, q: { L: 42, H: 29, R: 20, lw: 10, belly: '#ecd3ba', hump: 1, hoof: '#3b2c30', tail: 'tuft', neck: [36, -13] } }),
  buffalo: beast('#5f5a66', '#8f8892', { ear: 'leaf', horn: 'buffalo', nose: 'wide', tail: 4 }, { shirt: '#c99a3a', pants: '#4a3a30', scale: 1.1, quadruped: 1, q: { L: 44, H: 30, R: 22, lw: 11, belly: '#756f7c', hump: 1, hoof: '#2c252c', tail: 'tuft', neck: [38, -12] } }),
  horse: beast('#9a5b34', '#c08a5c', { ear: 'point', hair: '#3b2520', nose: 'wide', tail: 9 }, { shirt: '#4a7a9a', pants: '#3a2c30', scale: 1.04, quadruped: 1, q: { L: 42, H: 38, R: 17, lw: 8.5, mane: '#3b2520', hoof: '#3b2c30', tail: 'flow', neck: [34, -26] } }),
  zebra: beast('#f4f2ec', '#dedbd2', { ear: 'point', hair: '#25222a', nose: 'wide', stripe: '#25222a', tail: 9 }, { shirt: '#2b2d38', pants: '#1f212a', scale: 1.02, quadruped: 1, q: { L: 40, H: 36, R: 16, lw: 8, mane: '#25222a', hoof: '#2c252c', tail: 'flow', stripe: '#25222a', neck: [32, -24] } }),
  leopard: beast('#edb44e', '#fbf0d8', { ear: 'round', earCol: '#c48324', fang: 1, tail: 8 }, { shirt: '#8a5220', pants: '#4a3018', scale: .98, quadruped: 1, q: { L: 39, H: 27, R: 16, lw: 9, belly: '#fbf0d8', spot: '#634124', tail: 'sway', neck: [32, -14] } }),
  pig: beast('#f2b0a8', '#f7c8c0', { ear: 'point', nose: 'snout' }, { shirt: '#5a9ab0', pants: '#7a4a6a', scale: .84, quadruped: 1, q: { L: 34, H: 19, R: 19, lw: 8, belly: '#f7c8c0', hoof: '#6b4248', tail: 'curly', neck: [28, -9] } }),
  goat: beast('#efe6d6', '#fff8ea', { ear: 'leaf', horn: 'goat', beard: '#fffdf4' }, { shirt: '#7a8a4a', pants: '#5a4a3c', scale: .86, quadruped: 1, q: { L: 31, H: 25, R: 14, lw: 7, belly: '#fff8ea', hoof: '#4a3c34', tail: 'short_up', neck: [25, -18] } }),
  deer: beast('#c4834a', '#f1dcbc', { ear: 'leaf', horn: 'antler' }, { shirt: '#5a8a5a', pants: '#5a3f2c', scale: .94, quadruped: 1, q: { L: 35, H: 33, R: 14.5, lw: 7, belly: '#f1dcbc', spot: '#fff5e0', hoof: '#4a3628', tail: 'short_up', neck: [27, -25] } }),
  giraffe: beast('#f2cb62', '#fcf0cc', { ear: 'leaf', horn: 'ossicone', nose: 'wide' }, { shirt: '#b36b2c', pants: '#7a4a20', scale: 1.24, quadruped: 1, q: { L: 36, H: 46, R: 17, lw: 8, belly: '#fcf0cc', spot: '#b36b2c', mane: '#8a4f22', hoof: '#4a3628', tail: 'tuft', neck: [26, -54] } }),
  camel: beast('#d4a668', '#edd0a4', { ear: 'round', nose: 'wide' }, { shirt: '#9c6b3b', pants: '#6b4628', scale: 1.08, quadruped: 1, q: { L: 42, H: 36, R: 19, lw: 8.5, camelHump: 1, belly: '#edd0a4', tail: 'tuft', neck: [33, -27] } }),
  rhino: beast('#848b96', '#b8bec8', { ear: 'point', horn: 'rhino', nose: 'wide' }, { shirt: '#5a606c', pants: '#3e424c', scale: 1.14, quadruped: 1, q: { L: 45, H: 26, R: 24, lw: 12.5, belly: '#9ba1ab', tail: 'tuft', neck: [38, -11] } }),
  hippo: beast('#9e7f98', '#c6a5bd', { ear: 'round', nose: 'jaw' }, { shirt: '#735a70', pants: '#4d3b4a', scale: 1.12, quadruped: 1, q: { L: 45, H: 21, R: 26, lw: 13, belly: '#c6a5bd', tail: 'short_up', neck: [39, -10] } }),
  mouse: beast('#a39a9c', '#f0d4d4', { ear: 'big', tail: 3, nose: '#e58a92', whisker: 1 }, { shirt: '#d8584a', pants: '#3f5a7a', scale: .66, big: 1.12 }),
  squirrel: beast('#b0683a', '#f3dcbc', { ear: 'point', tail: 17 }, { shirt: '#4f9a8a', pants: '#5a3f2c', scale: .7, big: 1.12 }),
  crocodile: beast('#5f8f4a', '#b5c882', { nose: 'jaw', tail: 12, up: 9 }, { shirt: '#8a4a5a', pants: '#3a3f2c', scale: 1.08, wide: 1.12 }),
  turtle: beast('#8fb45a', '#b5cf82', { shell: '#7c5a34', nose: 'slit' }, { shirt: '#e0c27a', pants: '#6a8a42', scale: .78, wide: 1.2 }),
  frog: beast('#6db84a', '#eaf2b8', { nose: 'slit', up: 15 }, { shirt: '#e2a032', pants: '#3f6a8a', scale: .72, wide: 1.1 }),
  snake: beast('#5aa04a', '#e8e0a0', { nose: 'slit', hood: '#4a8a3c', tongue: 1, tail: 8 }, { shirt: '#4a7a3c', pants: '#3f6a34', scale: .98, wide: .9 }),
  crow: beast('#3b3a48', '#55546a', { nose: 'beak', beak: '#6a6674', tuft: 1, tail: 10, ring: '#8a8a9c' }, { shirt: '#2c2b36', pants: '#4a4858', scale: .8 }),
  bird: beast('#5f93c4', '#f3e6cf', { nose: 'beak', beak: '#f0a93a', tuft: 1, tail: 9 }, { shirt: '#3f6f9e', pants: '#8a6a4a', scale: .68, big: 1.12 }),
  parrot: beast('#3fa04e', '#f3d24b', { nose: 'beak', beak: '#d8413a', tuft: 1, tail: 10, ring: '#f7f0c8' }, { shirt: '#d8413a', pants: '#2f78b7', scale: .76 }),
  owl: beast('#a3774d', '#ecd9b4', { ear: 'point', nose: 'beak', beak: '#e2a032', ring: '#fff0cc' }, { shirt: '#6a4a6a', pants: '#5a4030', scale: .84, wide: 1.14 }),
  chicken: beast('#f4ead8', '#fff8ea', { nose: 'beak', beak: '#f3b93b', comb: 1, tail: 12 }, { shirt: '#c8622e', pants: '#8a5a30', scale: .8 }),
  duck: beast('#f7d65a', '#fff0b8', { nose: 'beak', beak: '#f0862f', bill: 1, tuft: 1, tail: 10 }, { shirt: '#4a8ac0', pants: '#3f5a7a', scale: .74, wide: 1.1 }),
  // Robots (មនុស្សយន្តច្រើនប្រភេទ)
  robot: { head: 'robot', skin: '#b9c7d1', shirt: '#7fa5b8', pants: '#566d7d', scale: .95, wide: 1.1, botLed: '#7df4e6' },
  robot_mech: { head: 'robot_mech', skin: '#e08a28', shirt: '#4f5d6b', pants: '#343e48', scale: 1.24, wide: 1.28, botLed: '#ffe26a', botBadge: 'core' },
  robot_nano: { head: 'robot_nano', skin: '#eef5f8', shirt: '#54b4d3', pants: '#3c6e85', scale: .72, wide: 1.08, big: 1.24, botLed: '#22f0ff', botBadge: 'cute' },
  robot_cyber: { head: 'robot_cyber', skin: '#546082', shirt: '#2b344f', pants: '#1b2236', scale: 1.02, wide: 1.02, botLed: '#42f8ff', botBadge: 'neon' },
  robot_gold: { head: 'robot_gold', skin: '#e5b84b', shirt: '#a06a26', pants: '#5c3c18', scale: 1.1, wide: 1.14, hat: 'mukot', botLed: '#7bff9e', botBadge: 'gold' },
};

const lerp = (a, b, k) => a + (b - a) * k;
const tri = x => abs(((x % 1) + 1) % 1 * 2 - 1);
const STAND = () => ({ bob: 0, lean: 0, head: 0, y: 0, rot: 0, hL: [-13, 45], hR: [13, 45], fL: [-11, 0], fR: [11, 0], prop: null, emo: null });
const P = o => Object.assign(STAND(), o);

// Each returns a pose at time t (seconds since the action began). Hands are relative to the shoulders.
const A = {
  idle: t => P({ bob: sin(t * 2.2) * 1.2, head: sin(t * 1.1) * .03, hL: [-13, 45 + sin(t * 2.2)], hR: [13, 45 + sin(t * 2.2)] }),
  walk: t => { const p = t * 6.6; return P({ bob: -abs(cos(p)) * 3, lean: .06, fR: [sin(p) * 22, -max(0, cos(p)) * 10], fL: [-sin(p) * 22, -max(0, -cos(p)) * 10], hR: [-sin(p) * 22, 42], hL: [sin(p) * 22, 42] }); },
  run: t => { const p = t * 11; return P({ y: -abs(cos(p)) * 7, lean: .24, head: -.12, fR: [sin(p) * 32 - 4, -max(0, cos(p)) * 24], fL: [-sin(p) * 32 - 4, -max(0, -cos(p)) * 24], hR: [14 - sin(p) * 22, 22 - sin(p) * 6], hL: [14 + sin(p) * 22, 22 + sin(p) * 6] }); },
  sneak: t => { const p = t * 4; return P({ bob: 13 - abs(cos(p)) * 3, lean: .3, head: -.2, fR: [sin(p) * 20, -max(0, cos(p)) * 14], fL: [-sin(p) * 20, -max(0, -cos(p)) * 14], hR: [30, 12], hL: [24, 20], emo: 'scared' }); },
  talk: t => P({ bob: sin(t * 2.4), head: sin(t * 2.7) * .06, hR: [27 + sin(t * 2.1) * 7, 18 + sin(t * 3.2) * 9], hL: [-15 + sin(t * 1.6) * 4, 38 + sin(t * 2.4) * 4] }),
  wave: t => P({ head: sin(t * 3) * .06, hR: [22 + sin(t * 9) * 11, -38], emo: 'happy' }),
  sampeah: t => { const k = min(1, t * 3), b = sin(min(1, max(0, t - .35) / 1.3) * PI); return P({ lean: b * .28, head: b * .3, hR: [17, lerp(44, -2, k)], hL: [17, lerp(44, -1, k)] }); },
  point: t => P({ lean: .06, hR: [50, -6 + sin(t * 3) * 2], hL: [-18, 34] }),
  nod: t => P({ head: .05 + abs(sin(t * 3.6)) * .17, hL: [-13, 44], hR: [13, 44] }),
  think: t => P({ head: .08 + sin(t * 1.3) * .04, lean: .03, hR: [21, -14 + sin(t * 4) * 1.5], hL: [17, 22] }),
  cheer: t => { const j = abs(sin(t * 5)); return P({ y: -j * 15, hR: [22 + sin(t * 10) * 4, -44], hL: [-22 - sin(t * 10) * 4, -44], fL: [-13, j * 5], fR: [13, j * 5], emo: 'happy' }); },
  clap: t => { const c = abs(sin(t * 9)) * 13; return P({ bob: sin(t * 4.5), hR: [26 + c, 10], hL: [20 - c * .5, 12], emo: 'happy' }); },
  jump: t => { const c = t * 1.5 % 1, up = c > .28 ? sin((c - .28) / .72 * PI) : 0, cr = c <= .28 ? sin(c / .28 * PI) : 0; return P({ y: -up * 42, bob: cr * 18, hR: [24, up ? -32 : 34], hL: [-20, up ? -32 : 34], fL: [-12, up * -6], fR: [14, up * -13], emo: 'happy' }); },
  dance: t => { const p = t * 4.2; return P({ bob: 4 + sin(p * 2) * 4, lean: sin(p) * .12, head: -sin(p) * .14, hR: [30 + sin(p) * 8, sin(p) * -30 - 4], hL: [-28 + sin(p) * 6, sin(p) * 30 - 4], fR: [14 + sin(p) * 6, -max(0, sin(p)) * 14], fL: [-14, -max(0, -sin(p)) * 14], emo: 'happy' }); },
  laugh: t => P({ bob: abs(sin(t * 10)) * 4, lean: -.08, head: -.16 + sin(t * 10) * .03, hR: [10, 28], hL: [4, 30], emo: 'happy' }),
  cry: t => P({ bob: 4 + sin(t * 9) * 1.3, lean: .13, head: .26, hR: [23, -21], hL: [17, -20], emo: 'sad' }),
  scared: t => P({ bob: 9, lean: -.1, head: sin(t * 30) * .025, hR: [20 + sin(t * 34), -12], hL: [8 + sin(t * 31), -10], fL: [-9 + sin(t * 36), 0], emo: 'scared' }),
  shock: t => { const k = max(0, 1 - t * 3); return P({ y: -k * 16, lean: -.12, hR: [34, 2], hL: [-30, 4], fL: [-17, 0], fR: [15, 0], emo: 'surprised' }); },
  angry: t => P({ lean: .09, head: .05 + sin(t * 14) * .02, hR: [23, 31], hL: [-23, 31], fL: [-17, 0], fR: [17, 0], emo: 'angry' }),
  sit: t => P({ bob: 49, lean: -.04, head: sin(t * 1.2) * .04, fL: [26, -2], fR: [40, -2], hR: [25, 33], hL: [17, 35] }),
  kneel: t => P({ bob: 35, lean: .1, head: .06 + sin(t * 1.4) * .02, fL: [-32, 0], fR: [19, 0], hR: [21, 33], hL: [7, 40] }),
  meditate: t => P({ bob: 54, y: -abs(sin(t * .8)) * 2, head: .05, fL: [28, -5], fR: [-26, -4], hR: [31, 38], hL: [-29, 38], closed: 1 }),
  sleep: t => P({ rot: -PI / 2, closed: 1, head: sin(t * 1.4) * .02, hR: [12, 33 + sin(t * 1.4) * 2], hL: [-9, 42], fL: [-8, 0], fR: [9, 0], prop: 'zzz' }),
  water: t => P({ lean: .12, head: .13, hR: [41 + sin(t * 1.8) * 5, 13 + sin(t * 3.6) * 2], hL: [32 + sin(t * 1.8) * 5, 19], prop: 'can' }),
  dig: t => { const k = tri(t * .85), d = k * k; return P({ bob: 4 + (1 - d) * 11, lean: .34 - d * .36, head: .12 - d * .1, hR: [33 - d * 9, 24 - d * 60], hL: [21 - d * 11, 30 - d * 48], fL: [-19, 0], fR: [18, 0], prop: 'hoe' }); },
  plant: t => { const k = abs(sin(t * 2.3)); return P({ bob: 39, lean: .42, head: .14, fL: [-30, 0], fR: [22, 0], hR: [37, 25 + k * 14], hL: [26, 30 + k * 7], prop: 'sprout' }); },
  pick: t => { const k = (sin(t * 2.4) + 1) / 2; return P({ bob: 14 * k, lean: .12 + k * .32, head: .1, hR: [lerp(18, 41, k), lerp(16, 35, k)], hL: [6, 30], prop: 'leaf' }); },
  shovel: t => { const k = (sin(t * 2.6) + 1) / 2; return P({ bob: 9 * k, lean: .34 - k * .2, hR: [34 + k * 6, 32 - k * 24], hL: [15, 24 - k * 5], fL: [-19, 0], fR: [17, 0], prop: 'shovel' }); },
  carry: t => P({ bob: 3 + sin(t * 3), lean: -.06, hR: [33, 21], hL: [24, 22], prop: 'basket' }),
  feed: t => P({ bob: 33, lean: .24, fL: [-29, 0], fR: [21, 0], hR: [43, 21 + sin(t * 4) * 3], hL: [13, 36], prop: 'cake', emo: 'happy' }),
  sweep: t => { const k = sin(t * 3.6); return P({ lean: .17, head: .1, hR: [29 + k * 12, 29], hL: [13 + k * 7, 8], fL: [-13, 0], fR: [14, 0], prop: 'broom' }); },
  cook: t => P({ lean: .13, head: .13, hR: [40 + sin(t * 4) * 8, 20 + cos(t * 4) * 3], hL: [-13, 40], prop: 'pot' }),
  eat: t => { const k = (sin(t * 3.4) + 1) / 2; return P({ head: .06, hR: [22 + (1 - k) * 8, lerp(20, -18, k)], hL: [24, 20], prop: 'bowl', chew: 1 }); },
  drink: t => { const k = min(1, t * 2); return P({ head: -.14 * k, hR: [24, lerp(30, -19, k)], hL: [-13, 42], prop: 'cup' }); },
  wash: t => P({ lean: .18, head: .16, hR: [37 + sin(t * 9) * 4, 20], hL: [33 - sin(t * 9) * 4, 23], prop: 'soap' }),
  read: t => P({ head: .16 + sin(t * .8) * .03, hR: [31, 10], hL: [23, 12], prop: 'book' }),
  write: t => P({ head: .18, hR: [30 + sin(t * 11) * 3, 14 + sin(t * 7)], hL: [25, 20], prop: 'note' }),
  phone: t => P({ head: .09, lean: .02, hR: [17, -23], hL: [-13, 42 + sin(t * 2)], prop: 'phone' }),
  paint: t => P({ hR: [43 + sin(t * 3) * 7, sin(t * 4.3) * 15 - 4], hL: [17, 27], prop: 'brush' }),
  hammer: t => { const k = tri(t * 1.7); const d = k * k; return P({ bob: 7, lean: .2 - d * .14, hR: [37 - d * 20, 20 - d * 54], hL: [33, 27], fL: [-16, 0], fR: [16, 0], prop: 'hammer' }); },
  push: t => P({ bob: 11, lean: .42 + sin(t * 6) * .04, head: -.12, hR: [46, -3], hL: [42, 5], fL: [-38 + sin(t * 6) * 4, 0], fR: [5, 0], strain: 1 }),
  give: t => P({ lean: .09, hR: [42 + sin(t * 2) * 3, 15], hL: [31, 19], prop: 'gift', emo: 'happy' }),
  hold: t => P({ head: .08, hR: [33, 4 + sin(t * 2) * 2], hL: [24, 9], prop: 'gem' }),
  lantern: t => P({ lean: .03, hR: [39, -11 + sin(t * 2.2) * 3], hL: [-13, 43], prop: 'lantern' }),
  fish: t => P({ bob: 49, lean: -.05, fL: [26, -2], fR: [40, -2], hR: [34, 15 + sin(t * 1.5) * 4], hL: [24, 23], prop: 'rod' }),
  row: t => { const k = t * 3.2; return P({ bob: 41, lean: .12 + sin(k) * .25, fL: [26, -2], fR: [36, -2], hR: [31 + sin(k) * 14, 16 + cos(k) * 9], hL: [22 + sin(k) * 14, 19 + cos(k) * 9], prop: 'oar' }); },
  kite: t => P({ lean: -.13, head: -.28, hR: [30 + sin(t * 2) * 5, -17 + sin(t * 2.6) * 6], hL: [19 + sin(t * 2) * 4, 2], prop: 'kite', emo: 'happy' }),
  flute: t => P({ bob: sin(t * 2) * 1.5, lean: sin(t) * .05, head: .06, hR: [33, -15], hL: [21, -13], prop: 'flute', closed: 1 }),
  drum: t => { const a = abs(sin(t * 6.2)), b = abs(cos(t * 6.2)); return P({ bob: 15 + sin(t * 6.2) * 2, lean: .14, head: sin(t * 6.2) * .05, hR: [39, 27 - a * 25], hL: [23, 29 - b * 25], fL: [-18, 0], fR: [22, 0], prop: 'hdrum', emo: 'happy' }); },
  jacks: t => { const k = (1 - cos(t * 7)) / 2; return P({ y: -sin(k * PI) * 13, hR: [lerp(16, 24, k), lerp(44, -45, k)], hL: [lerp(-16, -24, k), lerp(44, -45, k)], fL: [lerp(-9, -33, k), 0], fR: [lerp(9, 33, k), 0], prop: 'sweat' }); },
  squat: t => { const k = (1 - cos(t * 3.4)) / 2; return P({ bob: k * 36, lean: .1 + k * .17, hR: [lerp(20, 46, k), lerp(38, 0, k)], hL: [lerp(-4, 40, k), lerp(40, 4, k)], fL: [-21, 0], fR: [21, 0], prop: 'sweat' }); },
  stretch: t => { const k = sin(t * 1.5); return P({ lean: k * .3, head: k * .15, hR: [12 + k * 26, -46], hL: [-12 + k * 26, -46], fL: [-21, 0], fR: [21, 0] }); },
  lift: t => lifting('box', t),
  ride: t => P({ bob: sin(t * 2.2) * 1.2 }), // a passenger; without a vehicle the person simply stands
  hug: t => P({ bob: 3 + sin(t * 2.6) * 1.4, lean: .14, head: .08, hR: [36, 12], hL: [30, 18], emo: 'love' }),
  handshake: t => P({ lean: .08, hR: [42, 16 + sin(t * 8) * 3.5], hL: [-14, 40], emo: 'happy' }),
  slap: t => { const k = min(1, (t * 2.4) % 1); const hit = k > .35 && k < .58; return P({ lean: hit ? .22 : -.08, hR: [hit ? 50 : -12, hit ? -6 : -14], hL: [-16, 36], fL: [-14, 0], fR: [18, 0], emo: 'angry' }); },
  trip_fall: t => { const k = min(1, t * 2.2); return P({ rot: lerp(0, -1.25, k), bob: k * 24, y: -sin(k * PI) * 14, hR: [28, -28], hL: [-24, -22], fL: [-20, -10], fR: [24, -14], emo: 'panic' }); },
  door_peek: t => P({ bob: 10, lean: .24, head: -.12 + sin(t * 2) * .04, hR: [28, -8], hL: [24, 14], emo: 'shy' }),
  pour_water: t => P({ lean: .15, head: .14, hR: [39, 6 + sin(t * 3) * 3], hL: [24, 22], prop: 'cup' }),
  hide_behind: t => P({ bob: 26, lean: .22, head: .08, hR: [16, -8], hL: [8, -6], fL: [-14, 0], fR: [14, 0], emo: 'shy' }),
  comfort_pat: t => P({ lean: .10, head: .08, hR: [38, 2 + sin(t * 5.2) * 5], hL: [-14, 42], emo: 'relieved' }),
  cast_spell: t => P({ y: -abs(sin(t * 3)) * 5, lean: -.06, hR: [34, -26 + sin(t * 6) * 5], hL: [-28, -18 + cos(t * 6) * 5], emo: 'proud', prop: 'gem' }),
  bow_respect: t => { const b = sin(min(1, t * 1.6) * PI * .5); return P({ lean: b * .36, head: b * .34, hR: [18, 24], hL: [14, 24], emo: 'relieved' }); },
  kick: t => { const c = t * .62 % 1, w = c < .22 ? sin(c / .22 * PI / 2) : c < .34 ? 1 - (c - .22) / .12 * 2 : c < .5 ? -1 + (c - .34) / .16 : 0, b = c < .3 ? 0 : (c - .3) / .7, far = b < .5 ? b * 2 : 2 - b * 2; return P({ lean: -.12 + w * .14, fR: [12 - w * 34, -max(0, -w) * 26 - max(0, w) * 14], fL: [-9, 0], hR: [-12 + w * 26, 34], hL: [20 - w * 24, 32], prop: 'ball', ball: [40 + far * 190, -14 - sin(min(1, b) * PI * 2 % PI) * 88], emo: 'happy' }); },
  swim: t => { const k = t * 4; return P({ y: 74 + sin(t * 2) * 3, lean: .5, head: -.42, hR: [34 + cos(k) * 22, -8 + sin(k) * 24], hL: [34 - cos(k) * 22, -8 - sin(k) * 24], emo: 'happy' }); },
  climb: t => { const p = t * 3.4, h = 34 + sin(t * .8 - PI / 2) * 34; return P({ y: -h, lean: .1, head: -.16, hR: [27, -26 + sin(p) * 14], hL: [25, -26 - sin(p) * 14], fR: [24, -10 + sin(p) * 11], fL: [22, -10 - sin(p) * 11], prop: 'ladder' }); },
  type: t => P({ head: .12 + sin(t) * .02, lean: .05, bob: 49, fL: [26, -2], fR: [40, -2], hR: [38, 22 + abs(sin(t * 12)) * 3], hL: [31, 22 + abs(cos(t * 10)) * 3], prop: 'laptop' }),
  umbrella: t => P({ hR: [20, -2 + sin(t * 2)], hL: [-13, 43], prop: 'umbrella' }),
  harvest: t => { const k = (sin(t * 3) + 1) / 2; return P({ bob: 16, lean: .52, head: .02, hR: [46 - k * 22, 36], hL: [34, 24], fL: [-18, 0], fR: [18, 0], prop: 'sickle' }); },
  net: t => { const c = t * .4 % 1, k = c < .35 ? -sin(c / .35 * PI / 2) : c < .5 ? -1 + (c - .35) / .15 * 2 : 1; return P({ lean: k * .2, hR: [12 + k * 36, 8 - max(0, k) * 14], hL: [k * 34, 14], fL: [-19, 0], fR: [19, 0], prop: 'net', cast: c < .45 ? 0 : min(1, (c - .45) / .2), fade: c > .9 ? (1 - c) * 10 : 1 }); },
  bucket: t => P({ lean: .05, hR: [20, 46], hL: [-18, 46], bob: 2 + sin(t * 3), prop: 'buckets' }),
  float: t => P({ y: -14 + sin(t * 1.7) * 7, lean: sin(t * .9) * .05, hR: [23, 27 + sin(t * 1.5) * 4], hL: [-21, 29 + sin(t * 1.3) * 4] }),
  fly: t => P({
    y: -86 + sin(t * 2.6) * 10,
    lean: 0.62 + sin(t * 3.1) * 0.04,
    head: -0.5,
    hR: [52, -16 + sin(t * 3.2) * 3],
    hL: [-30, 30 + sin(t * 3.6) * 4],
    fL: [-44, -30 + sin(t * 6) * 5],
    fR: [-32, -20 - sin(t * 6) * 5],
    emo: 'happy',
  }),
};
const swing = (t, sp) => (1 - cos(t * sp)) / 2;
Object.assign(A, {
  sword: t => { const k = swing(t, 5); return P({ lean: lerp(-.1, .24, k), head: -lerp(-.06, .1, k), hR: [lerp(12, 47, k), lerp(-40, 14, k)], hL: [-22, 18], fL: [-22, 0], fR: [22, 0], bob: 6, prop: 'hold:sword', ang: lerp(-.8, 1.7, k) }); },
  spear: t => { const k = swing(t, 4.4); return P({ lean: .06 + k * .2, hR: [lerp(16, 42, k), 12], hL: [lerp(-6, 22, k), 18], fL: [-26, 0], fR: [24, 0], bob: 8, prop: 'hold:spear', ang: PI / 2 }); },
  axe: t => { const k = swing(t, 4); return P({ bob: 4 + k * 10, lean: lerp(-.06, .34, k), hR: [lerp(14, 40, k), lerp(-40, 24, k)], hL: [lerp(6, 30, k), lerp(-34, 30, k)], fL: [-20, 0], fR: [20, 0], prop: 'hold:axe', ang: lerp(-.9, 1.75, k) }); },
  bow: t => { const c = t * .5 % 1, k = c < .5 ? sin(c * PI) : c < .6 ? 1 : 0; return P({ lean: -.03, hL: [49, -6], hR: [40 - k * 36, -7], fL: [-18, 0], fR: [20, 0], prop: 'bowdraw', pull: k, shot: c < .6 ? -1 : (c - .6) / .4 }); },
  slingshot: t => { const c = t * .6 % 1, k = c < .5 ? sin(c * PI) : c < .62 ? 1 : 0; return P({ lean: -.03, hL: [47, -12], hR: [42 - k * 34, -12], fL: [-16, 0], fR: [17, 0], prop: 'slingdraw', pull: k, shot: c < .62 ? -1 : (c - .62) / .38 }); },
  shield: t => P({ bob: 14 + sin(t * 3) * 1.5, lean: .1, head: -.04, hR: [34, 10 + sin(t * 3)], hL: [22, 16], fL: [-22, 0], fR: [19, 0], prop: 'hold:shield', ang: 0 }),
});
const DANGLE_HOLD = new Set(['suitcase', 'bucket', 'bag', 'wateringcan']);
const CRADLE_HOLD = new Set(['watermelon', 'pumpkin', 'durian', 'vegetables', 'box', 'gift', 'chest', 'pot', 'tray', 'cake', 'birthday', 'ricesack', 'sack', 'jar', 'books', 'basket']);
const TWO_HAND_HEAD = new Set(['tray', 'jar', 'pot', 'box', 'ricesack', 'log']);

// Real-world weight tiers for contextual lifting (`light` | `medium` | `heavy`)
export const LIGHT_PROPS = new Set([
  'flower', 'flowers', 'cup', 'phone', 'book', 'books', 'note', 'letter', 'leaf', 'sprout',
  'hat', 'ball', 'bread', 'mango', 'apple', 'banana', 'orange', 'cake', 'birthday',
  'umbrella', 'lamp', 'candle', 'money', 'gem', 'trophy', 'kite', 'flute', 'radio', 'gift',
  'chicken', 'duck', 'cat', 'rabbit', 'bird', 'parrot', 'owl', 'frog', 'key', 'bottle',
]);
export const HEAVY_PROPS = new Set([
  'ricesack', 'sack', 'compost', 'chest', 'log', 'rock', 'stone', 'table', 'bed', 'barbell',
  'dumbbell', 'weight', 'ox', 'pig', 'barrel', 'waterjar', 'safe', 'statue',
]);
export function propWeightClass(name) {
  const k = String(name || '').toLowerCase();
  if (HEAVY_PROPS.has(k)) return 'heavy';
  if (LIGHT_PROPS.has(k)) return 'light';
  return 'medium';
}
export function lifting(name, t) {
  const item = String(name || 'box');
  const w = propWeightClass(item);
  if (item === 'barbell') {
    const k = (1 - cos(t * 2.1)) / 2;
    const shake = k > 0.72 ? sin(t * 26) * 1.4 : 0;
    return P({ bob: (1 - k) * 18, lean: (1 - k) * .16, hR: [27, lerp(8, -46, k) + shake], hL: [-27, lerp(8, -46, k) - shake], fL: [-22, 0], fR: [22, 0], prop: 'barbell', strain: 1, weightClass: 'heavy' });
  }
  if (w === 'light') {
    // Effortless 1-hand lift held clearly out to the side — zero face occlusion, no sweat!
    const k = (1 - cos(t * 3.1)) / 2;
    return P({ bob: sin(t * 3.1) * 1.2, lean: -0.02 * k, head: -0.04 * k, hR: [40 + k * 6, lerp(16, -12, k)], hL: [-13, 42], fL: [-11, 0], fR: [11, 0], prop: 'hold:' + item, holdMode: 'lift-light', groundLift: k, emo: 'happy', strain: 0, weightClass: 'light' });
  }
  if (w === 'heavy') {
    // Deep squat heave: starts low near knees/ground (gl=0) and rises firmly to chest/shoulder height (gl=1)
    const k = (1 - cos(t * 1.75)) / 2;
    const tremor = k > 0.7 ? sin(t * 24) * 1.5 : 0;
    return P({
      bob: (1 - k) * 24,
      lean: lerp(0.28, 0.02, k),
      head: lerp(0.06, -0.06, k),
      hR: [lerp(28, 26, k) + tremor * 0.6, lerp(40, -10, k) + tremor],
      hL: [lerp(18, 12, k) - tremor * 0.6, lerp(42, -10, k) - tremor],
      fL: [-23, 0], fR: [23, 0],
      prop: 'hold:' + item, holdMode: 'lift-heavy', groundLift: k, strain: 1, weightClass: 'heavy',
    });
  }
  // Medium: steady 2-hand lift with mild knee bend and zero strain sweat
  const k = (1 - cos(t * 2.35)) / 2;
  return P({
    bob: (1 - k) * 10,
    lean: lerp(0.12, -0.02, k),
    head: lerp(0.04, -0.04, k),
    hR: [lerp(30, 26, k), lerp(28, -12, k)],
    hL: [lerp(18, 10, k), lerp(30, -12, k)],
    fL: [-16, 0], fR: [16, 0],
    prop: 'hold:' + item, holdMode: 'lift-medium', groundLift: k, strain: 0, weightClass: 'medium',
  });
}

function giving(name, t) {
  const reach = sin(min(1, t * 1.4) * PI * 0.5) + sin(t * 2.3) * 0.08;
  const item = name || 'gift';
  return P({
    bob: sin(t * 2.2) * 1.2,
    lean: 0.09 + reach * 0.05,
    head: 0.04,
    hR: [39 + reach * 9, 13 + sin(t * 2.3) * 2],
    hL: [25 + reach * 7, 17 + sin(t * 2.3) * 2],
    prop: item === 'gift' ? 'gift' : 'hold:' + item,
    holdMode: 'give',
    emo: 'happy',
  });
}

function holding(name, t) {
  const o = lookupProp(name), h = o?.h ?? 40;
  if (DANGLE_HOLD.has(name)) return P({ bob: sin(t * 2.4) * 1.4, lean: .03, hR: [18 + sin(t * 2.4) * 2, 43], hL: [-14, 44], prop: 'hold:' + name, holdMode: 'dangle' });
  if (CRADLE_HOLD.has(name)) return P({ bob: 2 + sin(t * 2.4) * 1.3, lean: -.04, head: .05, hR: [29, 20 + sin(t * 2.4) * 1.6], hL: [17, 22 + sin(t * 2.4) * 1.6], prop: 'hold:' + name, holdMode: 'cradle' });
  if (h >= 75 || name === 'umbrella') return P({ bob: sin(t * 2.2) * 1.2, hR: [28, 14 + sin(t * 2.2) * 1.8], hL: [-13, 43], prop: 'hold:' + name });
  return P({ bob: sin(t * 2.2) * 1.2, head: .05, hR: [30 + sin(t * 2.4) * 3, 14 + sin(t * 2.8) * 3], hL: [-14, 42], prop: 'hold:' + name });
}
const wearing = (name, t) => P({
  bob: sin(t * 2.2) * 1.2,
  head: sin(t * 1.1) * .03,
  hR: name === 'backpack' ? [12, 22 + sin(t * 2.2) * 1.5] : [14, 43 + sin(t * 2.2)],
  hL: [-14, 43 + sin(t * 2.2)],
  prop: 'wear:' + name,
});
const shouldering = (name, t) => P({
  bob: 4 + sin(t * 2.6) * 1.4,
  lean: .12,
  head: -.04,
  // Near hand holds front krama end at chest (clear of chin/mouth); far hand steadies rear load behind head!
  hR: [9, 13 + sin(t * 2.6)],
  hL: [-23, -14 + sin(t * 2.6) * 1.5],
  prop: 'shoulder:' + name,
});
const heading = (name, t) => P({
  bob: sin(t * 2.2) * .9,
  lean: .02,
  head: sin(t * 2) * .02,
  // Relaxed outward-bent elbows beside temples/ears — clear of eyes & never rigid vertical poles!
  hR: [29, -43 + sin(t * 2.2)],
  hL: TWO_HAND_HEAD.has(name) ? [-28, -43 + sin(t * 2.2)] : [-15, 40 + sin(t * 2.2)],
  prop: 'head:' + name,
});

function receiving(t) {
  const reach = sin(min(1, t * 1.6) * PI * 0.5) + sin(t * 2.4) * 0.06;
  return P({
    bob: sin(t * 2.2) * 1.2,
    lean: 0.08 + reach * 0.04,
    head: 0.04,
    hR: [36 + reach * 8, 15 + sin(t * 2.2) * 2],
    hL: [24 + reach * 6, 19 + sin(t * 2.2) * 2],
    holdMode: 'receive',
    emo: 'happy',
  });
}

export const poseAt = (action, t) => {
  const p = action.startsWith('hold:') ? holding(action.slice(5), t)
    : action.startsWith('lift:') ? lifting(action.slice(5), t)
    : action.startsWith('give:') ? giving(action.slice(5), t)
    : action === 'give' ? giving('gift', t)
    : action === 'receive' || action.startsWith('receive:') ? receiving(t)
    : action.startsWith('wear:') ? wearing(action.slice(5), t)
    : action.startsWith('shoulder:') ? shouldering(action.slice(9), t)
    : action.startsWith('head:') ? heading(action.slice(5), t)
    : (A[action] || A.idle)(t);
  p.act = action;
  return p;
};

export function blendPose(a, b, k) {
  if (k >= 1) return b;
  const e = k * k * (3 - 2 * k), o = { ...b };
  for (const f of ['bob', 'lean', 'head', 'y', 'rot']) o[f] = lerp(a[f], b[f], e);
  for (const f of ['hL', 'hR', 'fL', 'fR']) o[f] = [lerp(a[f][0], b[f][0], e), lerp(a[f][1], b[f][1], e)];
  if (e < .5) o.prop = a.prop;
  return o;
}

function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = hypot(dx, dy) || .01;
  const m = l1 + l2 - .5;
  if (d > m) { bx = ax + dx / d * m; by = ay + dy / d * m; dx = bx - ax; dy = by - ay; d = m; }
  const a = acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * max(d, 3))))), base = atan2(dy, dx);
  return [ax + cos(base + a * bend) * l1, ay + sin(base + a * bend) * l1, bx, by];
}
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = v => max(0, min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
};

const _light = {
  lx: 1, time: 'day', weather: 'clear',
  shadeCol: 'rgba(28,18,44,0.13)',
  hiCol: 'rgba(255,252,230,0.22)',
  rimCol: 'rgba(255,252,226,0.34)',
};
// Matches sky() sun/moon placement in places.js: dusk sun is at x=0.24 (left -> lx=-1); dawn/day/night are at x=0.76 (right -> lx=+1).
export function setRenderLight(time = 'day', weather = 'clear') {
  const overcast = weather === 'rain' || weather === 'storm' || weather === 'fog';
  _light.time = time || 'day';
  _light.weather = weather || 'clear';
  _light.lx = _light.time === 'dusk' ? -1 : 1;
  if (_light.time === 'night') {
    _light.shadeCol = 'rgba(8,14,38,0.26)';
    _light.hiCol = 'rgba(190,220,255,0.17)';
    _light.rimCol = 'rgba(210,234,255,0.30)';
  } else if (_light.time === 'dusk') {
    _light.shadeCol = 'rgba(54,20,48,0.20)';
    _light.hiCol = 'rgba(255,200,126,0.26)';
    _light.rimCol = 'rgba(255,214,145,0.40)';
  } else if (_light.time === 'dawn') {
    _light.shadeCol = 'rgba(58,28,48,0.15)';
    _light.hiCol = 'rgba(255,230,185,0.23)';
    _light.rimCol = 'rgba(255,238,200,0.36)';
  } else if (overcast) {
    _light.shadeCol = 'rgba(24,34,54,0.16)';
    _light.hiCol = 'rgba(235,244,255,0.11)';
    _light.rimCol = 'rgba(240,248,255,0.18)';
  } else {
    _light.shadeCol = 'rgba(28,18,44,0.13)';
    _light.hiCol = 'rgba(255,252,230,0.22)';
    _light.rimCol = 'rgba(255,252,226,0.34)';
  }
}
export function getRenderLight() { return _light; }

function isShadeableColor(col) {
  if (typeof col !== 'string' || col.length < 4) return false;
  const lc = col.toLowerCase();
  if (lc === '#fff' || lc === '#ffffff' || lc === INK || lc.startsWith('rgba(') || lc.startsWith('url(')) return false;
  return lc[0] === '#' || lc.startsWith('rgb(');
}

function path(c, pts, close) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); }
function limb(c, pts, w, col) {
  c.lineJoin = c.lineCap = 'round';
  path(c, pts); c.strokeStyle = INK; c.lineWidth = w + 4.5; c.stroke();
  path(c, pts); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  // Softly tempered tubular shading strictly inside tube radius (silky 3D roundness, never harsh stripes!)
  if (w >= 7 && isShadeableColor(col)) {
    const ox = _light.lx * w * 0.12;
    c.save(); c.globalAlpha *= 0.62;
    c.save(); c.translate(-ox, w * 0.19);
    path(c, pts); c.strokeStyle = _light.shadeCol; c.lineWidth = w * 0.24; c.stroke();
    c.restore();
    c.save(); c.translate(ox, -w * 0.19);
    path(c, pts); c.strokeStyle = _light.hiCol; c.lineWidth = w * 0.19; c.stroke();
    c.restore();
    c.restore();
  }
}
function blob(c, x, y, rx, ry, fill, line = 2.4, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, PI * 2); c.fillStyle = fill; c.fill();
  // Sun-matched 2-tone cel shadow crescent + crisp specular highlight arc (clipped cleanly inside ellipse)
  if (line > 0 && rx >= 7 && ry >= 7 && isShadeableColor(fill)) {
    c.save(); c.clip(); c.translate(x, y); c.rotate(rot);
    const m = max(rx, ry) + 4;
    c.beginPath();
    c.rect(-m, -m, m * 2, m * 2);
    c.ellipse(_light.lx * rx * 0.18, -ry * 0.22, rx * 0.96, ry * 0.93, 0, 0, PI * 2);
    c.fillStyle = _light.shadeCol;
    c.fill('evenodd');
    c.globalAlpha *= 0.68;
    c.fillStyle = _light.hiCol;
    c.beginPath();
    c.ellipse(_light.lx * rx * 0.30, -ry * 0.36, max(2, rx * 0.26), max(1.3, ry * 0.12), -_light.lx * 0.38, 0, PI * 2);
    c.fill();
    c.restore();
    c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, PI * 2);
  }
  if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
}
function shape(c, fill, draw, line = 2.4) {
  c.beginPath(); draw(c); c.fillStyle = fill; c.fill();
  // Subtle gouache inner ambient contour depth (reuses current path — zero extra draw() call!)
  if (line >= 1.5 && isShadeableColor(fill)) {
    c.save(); c.clip();
    c.strokeStyle = _light.shadeCol;
    c.lineWidth = min(9, max(4, line * 2.8));
    c.lineJoin = 'round';
    c.stroke();
    c.restore();
  }
  if (line) { c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
}

// ---------- head ----------
function face(c, L, s) {
  if (L._scaryFace) return L._scaryFace(c, L, s);
  const { emo, mouth, t, closed, strain, seed } = s, animal = L.head;
  const blink = closed || ((t + seed * 1.7) % 3.7) < .13;
  const isBot = animal?.startsWith('robot');
  const b = L.b || {}, ex = isBot ? 1 : 0, eyeY = -2 - (b.up || 0), ew = emo === 'surprised' || emo === 'scared' ? 1.22 : 1;
  for (const x of [-5 + ex, 17 + ex]) {
    const hy = eyeY, w = (x < 0 ? 4.9 : 4.4) * ew;
    if (isBot) {
      c.fillStyle = emo === 'angry' ? '#ff7058' : (L.botLed || '#7df4e6');
      if (animal === 'robot_cyber') {
        c.fillRect(x - 6, hy - 2.5, 13, blink ? 2 : 5 * ew);
      } else if (animal === 'robot_mech') {
        shape(c, c.fillStyle, c => c.rect(x - 6, hy - 3, 12, blink ? 2 : 7), 1.4);
      } else if (blink) c.fillRect(x - 5, hy - 1, 10, 2.5);
      else if (emo === 'happy') { c.strokeStyle = c.fillStyle; c.lineWidth = 3; c.beginPath(); c.arc(x, hy + 2, 5, PI, 0); c.stroke(); }
      else { c.beginPath(); c.arc(x, hy, (animal === 'robot_nano' ? 5.6 : 5) * ew, 0, 7); c.fill(); }
      continue;
    }
    if (blink || strain || (emo === 'happy' && mouth < .25 && (t * .31 + seed) % 1 < .45)) {
      c.strokeStyle = INK; c.lineWidth = 2.8; c.lineCap = 'round'; c.beginPath();
      if (emo === 'happy' && !closed) c.arc(x, hy + 3, 5, PI * 1.1, PI * 1.9); else c.arc(x, hy - 3, 5, PI * .15, PI * .85);
      c.stroke();
    } else {
      c.save();
      c.beginPath(); c.ellipse(x, hy, w + 1.7, (w + 1.7) * 1.28, 0, 0, 7);
      c.fillStyle = '#fff'; c.fill(); c.clip();
      // Upper eyelid soft shadow for recessed living eye-socket depth
      c.fillStyle = 'rgba(42,24,38,0.17)';
      c.fillRect(x - w - 3, hy - (w + 2) * 1.32, (w + 3) * 2, (w + 2) * 0.72);
      // Warm iris ring + deep pupil + dual specular catchlights aligned to key light
      c.fillStyle = animal === 'yak' ? '#d8382e' : (animal ? '#3a2a24' : '#4a3022');
      c.beginPath(); c.ellipse(x + 1, hy + .6, w, w * 1.25, 0, 0, 7); c.fill();
      c.fillStyle = animal === 'yak' ? '#ffdb4a' : '#181018';
      c.beginPath(); c.ellipse(x + 1, hy + .6, w * (animal === 'yak' ? .48 : .64), w * (animal === 'yak' ? .48 : .82), 0, 0, 7); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(x + 1 + _light.lx * 1.8, hy - 2.1, 1.85, 0, 7); c.fill();
      c.globalAlpha = 0.72;
      c.beginPath(); c.arc(x + 1 - _light.lx * 1.7, hy + 2.4, 0.95, 0, 7); c.fill();
      c.restore();
      c.strokeStyle = 'rgba(43,28,36,0.52)'; c.lineWidth = 1.1;
      c.beginPath(); c.ellipse(x, hy, w + 1.7, (w + 1.7) * 1.28, 0, 0, 7); c.stroke();
    }
    // brow
    const tilt = L.yakBrow ? 4.8 : { angry: 4, jealous: 3.4, sad: -3.6, scared: -3.6, panic: -4.2, shy: -2.4, confused: x < 5 ? 3 : -2.6 }[emo] || 0;
    const up = L.yakBrow ? -2 : emo === 'surprised' || emo === 'panic' ? -5.2 : emo === 'happy' || emo === 'love' || emo === 'proud' ? -1.8 : emo === 'relieved' ? -1 : 0;
    const inner = x < 5 ? 1 : -1;
    c.strokeStyle = L.yakBrow ? '#1f1218' : L.hair && L.style !== 'bald' ? shade(L.hair, -.1) : animal && animal !== 'ghost' ? INK : '#8d8078'; c.lineWidth = L.yakBrow ? 3.8 : 2.8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 5.5, hy - 12 + up + (inner < 0 ? tilt : 0)); c.quadraticCurveTo(x, hy - 14 + up + (tilt ? tilt / 2 : 0), x + 5.5, hy - 12 + up + (inner > 0 ? tilt : 0)); c.stroke();
  }
  // glasses for teacher (with glossy diagonal reflection slash)
  if (L.glasses) {
    c.strokeStyle = '#332820'; c.lineWidth = 2;
    for (const x of [-5, 17]) {
      c.fillStyle = 'rgba(195,232,255,0.22)';
      c.beginPath(); c.roundRect(x - 7, eyeY - 6.5, 14, 12.5, 3); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(x - 4, eyeY + 3.5); c.lineTo(x + 2, eyeY - 4); c.stroke();
      c.strokeStyle = '#332820'; c.lineWidth = 2;
    }
    c.beginPath(); c.moveTo(2, eyeY - 1); c.lineTo(10, eyeY - 1); c.stroke();
  }
  // cheeks
  if (!isBot && animal !== 'ghost') { c.fillStyle = animal === 'yak' ? 'rgba(180,45,35,.18)' : 'rgba(225,82,72,.22)'; for (const x of [-13, 23]) { c.beginPath(); c.ellipse(x, 8, 5, 3.4, 0, 0, 7); c.fill(); } }
  // nose
  const my = animal === 'beast' ? (b.nose === 'snout' || b.nose === 'wide' ? 19 : 15) : animal === 'tiger' || animal === 'monkey' || animal === 'rabbit' ? 15 : 13;
  if (!animal || animal === 'yak') { c.strokeStyle = shade(L.skin, -.35); c.lineWidth = animal === 'yak' ? 2.4 : 2; c.beginPath(); c.moveTo(8, 2); c.quadraticCurveTo(animal === 'yak' ? 13 : 11.5, 6, 7, 6.5); c.stroke(); }
  else if (animal === 'tiger' || animal === 'rabbit') shape(c, animal === 'tiger' ? '#4a2430' : '#e58a92', c => { c.moveTo(3, 5); c.lineTo(11, 5); c.lineTo(7, 10); c.closePath(); }, 1.4);
  else if (animal === 'beast') beastNose(c, L, b, t);
  else if (animal === 'monkey') { c.fillStyle = INK; for (const x of [5, 9.5]) { c.beginPath(); c.arc(x, 6, 1.2, 0, 7); c.fill(); } }
  // mouth
  if (isBot) {
    c.strokeStyle = L.botLed || '#7df4e6'; c.lineWidth = 2.6; c.beginPath();
    for (let i = 0; i <= 12; i++) c.lineTo(-4 + i * 2, 14 + sin(i * 1.6 + t * 20) * mouth * 6);
    c.stroke(); return;
  }
  if (b.nose === 'beak') {
    const o = max(mouth, emo === 'surprised' ? .6 : 0) * 11, w = b.bill ? 33 : 30, h = b.bill ? 7 : 12; if (o > 1) shape(c, '#6d1f2b', c => { c.moveTo(-2, 9); c.lineTo(w - 7, 11); c.lineTo(0, 13 + o); c.closePath(); }, 0);
    shape(c, shade(b.beak, -.18), c => { c.moveTo(-4, 11 + o * .5); c.quadraticCurveTo(12, 15 + o, w - 7, 11 + o * .9); c.quadraticCurveTo(10, 23 + o, -4, 11 + o * .5); }, 2);
    shape(c, b.beak, c => { c.moveTo(-5, 10); c.quadraticCurveTo(2, 1 + (b.bill ? 4 : 0), 12, 4); c.quadraticCurveTo(w, 6, w + 2, 6 + h * .7); c.quadraticCurveTo(12, 14, -5, 10); }, 2); blobDot(c, 9, 6.5);
  } else if (mouth > .08) {
    // Phoneme/text-aware multi-shape lip-sync visemes (A wide-open, O rounded, E broad smile, M labial pressed)
    const phase = (sin(t * 17.3 + seed * 3.1) + 1) * 0.5;
    const shapeMode = (s.viseme === 'A' || s.viseme === 'O' || s.viseme === 'E' || s.viseme === 'M')
      ? s.viseme
      : (mouth > .62 ? 'A' : phase > .66 ? 'O' : phase > .30 ? 'E' : 'A');
    if (shapeMode === 'M' && mouth < .58) {
      c.strokeStyle = INK; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(1.5, my + 1.8); c.quadraticCurveTo(7, my + 2.6, 12.5, my + 1.8); c.stroke();
    } else {
      const w = shapeMode === 'O' ? 3.8 + mouth * 1.9 : shapeMode === 'E' ? 6.8 + mouth * 2.6 : 5.4 + mouth * 2.4;
      const h = shapeMode === 'O' ? 3.4 + mouth * 5.6 : shapeMode === 'E' ? 1.5 + mouth * 4.2 : 2.1 + mouth * 7.6;
      c.save(); c.beginPath(); c.ellipse(7, my + 1.5, w, h, 0, 0, 7); c.fillStyle = '#6d1f2b'; c.fill(); c.clip();
      c.fillStyle = '#e8737a'; c.beginPath(); c.ellipse(7, my + 1.5 + h * .72, w * .8, h * .55, 0, 0, 7); c.fill();
      if (shapeMode !== 'O') { c.fillStyle = '#fff'; c.fillRect(0, my - h, 15, h * .60 + .6); }
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.ellipse(7, my + 1.5, w, h, 0, 0, 7); c.stroke();
    }
  } else {
    c.strokeStyle = INK; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath();
    if (emo === 'happy' || emo === 'love' || emo === 'proud' || emo === 'relieved') c.arc(7, my - 3, emo === 'proud' ? 8 : 7, .25, PI - .25);
    else if (emo === 'sad' || emo === 'scared' || emo === 'panic') c.arc(7, my + 7, 6, PI * 1.2, PI * 1.8);
    else if (emo === 'angry' || emo === 'jealous' || strain) { c.moveTo(1, my + 2); c.lineTo(13, my); }
    else if (emo === 'surprised') c.ellipse(7, my + 2, 3, 4, 0, 0, 7);
    else if (emo === 'confused') { c.moveTo(2, my + 1); c.quadraticCurveTo(6, my - 2, 9, my + 2); c.lineTo(13, my); }
    else if (emo === 'shy') { c.arc(7, my - 1.5, 4.2, .3, PI - .3); }
    else { c.moveTo(2, my); c.quadraticCurveTo(7, my + 3.5, 12.5, my); }
    c.stroke();
  }
  if (b.nose === 'trunk') trunk(c, L, t);
  if (animal === 'tiger' || b.fang) { c.fillStyle = '#fff'; for (const x of [2, 12]) shape(c, '#fff', c => { c.moveTo(x - 1.6, my); c.lineTo(x + 1.6, my); c.lineTo(x, my + 5); c.closePath(); }, 1); }
  if (L.tusks) { for (const x of [0, 14]) shape(c, '#fffdf5', c => { c.moveTo(x - 2.6, my + 4); c.lineTo(x + 2.6, my + 4); c.lineTo(x + (x > 5 ? 1.5 : -1.5), my - 7.5); c.closePath(); }, 1.5); }
  if (emo === 'sad') { const d = (t * .9 + seed) % 1; c.fillStyle = `rgba(120,200,240,${.9 - d * .6})`; for (const x of [-7, 19]) { c.beginPath(); c.ellipse(x, 6 + d * 22, 2.3, 3.4, 0, 0, 7); c.fill(); } }
  if (emo === 'scared' || emo === 'panic' || strain) { const d = (t * (emo === 'panic' ? 1.8 : 1.2) + seed) % 1; c.fillStyle = `rgba(150,215,245,${1 - d})`; c.beginPath(); c.ellipse(-21, -14 + d * 14, 2.6, 4, .3, 0, 7); c.fill(); }
  if (emo === 'angry' || emo === 'jealous') { c.strokeStyle = emo === 'jealous' ? '#7b49c6' : '#d8342f'; c.lineWidth = 2.6; const q = 1 + sin(t * 10) * .12; c.save(); c.translate(-17, -22); c.scale(q, q); c.beginPath(); c.moveTo(-6, -2); c.quadraticCurveTo(-1, -1, -2, -6); c.moveTo(2, -6); c.quadraticCurveTo(1, -1, 6, -2); c.moveTo(-6, 2); c.quadraticCurveTo(-1, 1, -2, 6); c.moveTo(6, 2); c.quadraticCurveTo(1, 1, 2, 6); c.stroke(); c.restore(); }
  if (emo === 'love') { const pop = 1 + sin(t * 6) * .14; c.save(); c.translate(21, -22); c.scale(pop, pop); c.fillStyle = '#ff4d7d'; c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-7, -2, -6, -9, 0, -4); c.bezierCurveTo(6, -9, 7, -2, 0, 4); c.fill(); c.restore(); }
  if (emo === 'shy') { c.fillStyle = 'rgba(255,105,130,.42)'; for (const x of [-13, 23]) { c.beginPath(); c.ellipse(x, 7, 7, 4.2, 0, 0, 7); c.fill(); } }
  if (emo === 'confused') { c.fillStyle = '#ffd166'; c.font = 'bold 16px sans-serif'; c.fillText('?', 19, -20 + sin(t * 4) * 2); }
  if (emo === 'proud') { c.strokeStyle = '#ffd84d'; c.lineWidth = 2; c.beginPath(); c.moveTo(22, -23); c.lineTo(22, -13); c.moveTo(17, -18); c.lineTo(27, -18); c.stroke(); }
}

const blobDot = (c, x, y, r = 1.5) => { c.fillStyle = INK; c.beginPath(); c.ellipse(x, y, r, r * 1.15, 0, 0, 7); c.fill(); };
function beastNose(c, L, b, t) {
  if (b.nose === 'snout') { blob(c, 8, 8, 11, 7.5, '#e8948e', 2); blobDot(c, 4.5, 8, 2); blobDot(c, 11.5, 8, 2); }
  else if (b.nose === 'wide') { blobDot(c, 1, 9, 2.2); blobDot(c, 14, 9, 2.2); }
  else if (b.nose === 'jaw') { blobDot(c, 3, 6, 1.8); blobDot(c, 13, 6, 1.8); for (let i = 0; i < 6; i++) shape(c, '#fff', c => { const x = -9 + i * 6.6; c.moveTo(x - 2.4, 14); c.lineTo(x + 2.4, 14); c.lineTo(x, 20); c.closePath(); }, 1); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 13); c.quadraticCurveTo(7, 16, 28, 13); c.stroke(); }
  else if (b.nose === 'slit') { blobDot(c, 4, 5, 1.2); blobDot(c, 10.5, 5, 1.2); }
  else if (b.nose !== 'beak' && b.nose !== 'trunk') shape(c, b.nose || INK, c => { c.moveTo(2, 5); c.quadraticCurveTo(7, 2, 12, 5); c.lineTo(7, 10.5); c.closePath(); }, 1.4);
  if (b.tongue && t % 1.8 < .6) { c.strokeStyle = '#d8342f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(8, 18); c.lineTo(11, 29); c.lineTo(7, 34); c.moveTo(11, 29); c.lineTo(16, 33); c.stroke(); }
  if (b.whisker) { c.strokeStyle = 'rgba(40,25,30,.55)'; c.lineWidth = 1.3; for (const q of [-1, 1]) for (const y of [9, 13]) { c.beginPath(); c.moveTo(7 + q * 12, y); c.lineTo(7 + q * 30, y + (y - 11) * 1.6); c.stroke(); } }
}
function trunk(c, L, t) {
  for (const q of [-1, 1]) { const x = 8 + q * 13; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(x, 14); c.quadraticCurveTo(x + q * 2, 26, x + q * 8, 27); c.stroke(); c.strokeStyle = '#fff7e6'; c.lineWidth = 4; c.stroke(); }
  const s = sin(t * 1.6) * 3, p = [[8, 4, 15], [11, 18, 13], [12 + s * .4, 32, 11], [18 + s, 44, 9], [28 + s, 46, 8]]; for (const k of [4.6, 0]) for (let i = 0; i < 4; i++) { c.strokeStyle = k ? INK : L.skin; c.lineWidth = p[i][2] + k; c.beginPath(); c.moveTo(p[i][0], p[i][1]); c.lineTo(p[i + 1][0], p[i + 1][1]); c.stroke(); }
  c.strokeStyle = 'rgba(40,40,60,.35)'; c.lineWidth = 1.6; for (const y of [14, 21, 28]) { c.beginPath(); c.moveTo(5, y); c.lineTo(16, y); c.stroke(); }
}
// Behind the skull: mane, horns, ears.
function beastBack(c, L, b, sway) {
  const E = b.earCol || L.skin, tri = (x, w, h, a) => { c.save(); c.translate(x, -21); c.rotate(a); shape(c, E, c => { c.moveTo(-w, 4); c.quadraticCurveTo(-w * .6, -h, 0, -h - 4); c.quadraticCurveTo(w * .8, -h * .7, w, 4); c.closePath(); }); shape(c, L.inner, c => { c.moveTo(-w * .45, 2); c.lineTo(0, -h * .72); c.lineTo(w * .5, 2); c.closePath(); }, 0); c.restore(); };
  if (b.hood) shape(c, b.hood, c => { c.moveTo(-20, 34); c.bezierCurveTo(-64, 10, -44, -44, 2, -42); c.bezierCurveTo(48, -44, 66, 10, 22, 34); c.closePath(); });
  if (b.mane) { for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; blob(c, cos(a) * 34, sin(a) * 34 + 1, 13, 12, b.mane); } blob(c, 0, 1, 34, 34, b.mane, 0); }
  if (b.hair) shape(c, b.hair, c => { c.moveTo(6, -44); c.quadraticCurveTo(-40, -44, -44 + sway, 34); c.quadraticCurveTo(-26, 26, -18, 10); c.lineTo(4, -24); c.closePath(); });
  for (const q of [-1, 1]) {
    const x = 1 + q * 13, arc = (w, col, f) => { c.lineCap = 'round'; for (const [k, l] of [[INK, w + 4], [col, w]]) { c.strokeStyle = k; c.lineWidth = l; c.beginPath(); f(); c.stroke(); } };
    if (b.horn === 'cow') arc(6, '#efe3cb', () => { c.moveTo(x, -25); c.quadraticCurveTo(x + q * 20, -34, x + q * 12, -54); });
    if (b.horn === 'buffalo') arc(7.5, '#d8cfc0', () => { c.moveTo(x, -22); c.quadraticCurveTo(x + q * 40, -26, x + q * 28, -56); });
    if (b.horn === 'goat') arc(5.5, '#b9a98c', () => { c.moveTo(x - q * 4, -26); c.quadraticCurveTo(x, -58, x - 18, -56); });
    if (b.horn === 'antler') { arc(4.4, '#b98a58', () => { c.moveTo(x - q * 4, -26); c.quadraticCurveTo(x + q * 2, -48, x + q * 18, -66); }); arc(3.8, '#b98a58', () => { c.moveTo(x + q * 2, -48); c.lineTo(x + q * 22, -48); }); arc(3.8, '#b98a58', () => { c.moveTo(x + q * 9, -56); c.lineTo(x, -70); }); }
    if (b.horn === 'ossicone') { arc(4.4, '#b36b2c', () => { c.moveTo(x - q * 3, -24); c.lineTo(x + q * 2, -43); }); blob(c, x + q * 2, -44, 4, 4, '#6e3b18', 1.4); }
    if (b.horn === 'rhino' && q > 0) { shape(c, '#e8dfc8', c => { c.moveTo(14, -4); c.quadraticCurveTo(26, -12, 24, -26); c.quadraticCurveTo(16, -12, 8, -2); c.closePath(); }, 2); }
    if (b.ear === 'round') { blob(c, 1 + q * 22, -25, 11, 11, E); blob(c, 1 + q * 22, -24, 5.5, 5.5, b.earCol ? shade(b.earCol, .2) : L.inner, 0); }
    if (b.ear === 'big') { blob(c, 1 + q * 27, -24, 18, 18, E); blob(c, 1 + q * 27, -23, 11, 11, '#f0b4b4', 0); }
    if (b.ear === 'wide') { const f = sin(sway) * .06; c.save(); c.translate(1 + q * 24, -4); c.rotate(q * f); blob(c, q * 18, 0, 23, 30, E); blob(c, q * 18, 1, 15, 21, L.inner, 0); c.restore(); }
    if (b.ear === 'leaf') { c.save(); c.translate(1 + q * 28, -10); c.rotate(q * .22 + sway * .03); blob(c, q * 12, 0, 16, 7.5, E); blob(c, q * 12, 1, 10, 4, '#e7b3a4', 0); c.restore(); }
    if (b.ear === 'point') tri(1 + q * 18, 11, 20, q * .3);
  }
  if (b.tuft) for (const a of [-.5, -.1, .3]) { c.save(); c.translate(-2, -27); c.rotate(a + sway * .03); blob(c, 0, -10, 5, 12, L.skin, 2); c.restore(); }
  if (b.comb) for (const [x, r] of [[-11, 8], [1, 10], [13, 8]]) blob(c, x, -32, r, r, '#e0503f', 2);
}
// On the skull, under the eyes.
function beastFront(c, L, b) {
  if (b.up) for (const x of [-6, 18]) blob(c, x, -4 - b.up, 12.5, 12.5, L.skin);
  if (b.up) blob(c, 1, 2, 26, 22, L.skin, 0);
  if (b.patch) for (const x of [-5, 17]) blob(c, x, -1, 9.5, 11, b.patch, 0);
  if (b.ring) for (const x of [-5, 17]) blob(c, x, -2, 11, 12, b.ring, 1.6);
  if (b.stripe) { c.strokeStyle = b.stripe; c.lineWidth = 4; c.lineCap = 'round'; for (const [a, d, e, f] of [[2, -29, 3, -20], [-8, -27, -5, -20], [12, -27, 10, -20]]) { c.beginPath(); c.moveTo(a, d); c.lineTo(e, f); c.stroke(); } }
  if (b.nose === 'jaw') blob(c, 7, 13, 26, 13, L.inner, 2.2); else if (b.nose === 'wide') blob(c, 7, 14, 21, 13, L.inner, 2); else if (b.nose === 'slit') blob(c, 5, 15, 21, 11, L.inner, 0); else if (b.nose === 'beak') blob(c, 5, 14, 18, 13, L.inner, 0); else if (b.nose !== 'trunk' && b.nose !== 'snout') blob(c, 7, 13, 18, 11.5, L.inner, 0);
  if (b.ear === 'flop') for (const q of [-1, 1]) shape(c, b.earCol, c => { c.moveTo(1 + q * 16, -27); c.quadraticCurveTo(1 + q * 44, -26, 1 + q * 38, 10); c.quadraticCurveTo(1 + q * 29, 16, 1 + q * 26, -6); c.closePath(); });
}

function head(c, L, s) {
  const r = 31, k = L.head, sway = sin(s.t * 2.4 + s.seed) * 2;
  // behind the skull
  if (!k || k === 'ghost' || k === 'yak') {
    if (L.style === 'pony') shape(c, L.hair, c => { c.moveTo(-18, -14); c.bezierCurveTo(-52, -22, -54 + sway, 22, -42 + sway * 1.6, 40); c.bezierCurveTo(-34 + sway, 24, -30, 14, -20, 8); });
    if (L.style === 'bob') shape(c, L.hair, c => { c.moveTo(-30, -8); c.bezierCurveTo(-40, 16, -34, 32, -24, 34); c.lineTo(14, 30); c.lineTo(20, -10); c.closePath(); });
    if (L.style === 'long') shape(c, L.hair, c => { c.moveTo(-30, -10); c.bezierCurveTo(-46, 30, -44 + sway * 2, 66, -34 + sway * 3, 86); c.lineTo(12 + sway * 2, 76); c.lineTo(24, -8); c.closePath(); });
    if (L.style === 'bun') blob(c, -26, -22, 13, 12, L.hair);
  }
  if (L.halo) {
    c.save(); c.strokeStyle = '#ffe570';
    c.globalAlpha = 0.28; c.lineWidth = 9.5;
    c.beginPath(); c.ellipse(1, -56, 23, 6.5, -.05, 0, 7); c.stroke();
    c.globalAlpha = 1; c.lineWidth = 4;
    c.beginPath(); c.ellipse(1, -56, 23, 6.5, -.05, 0, 7); c.stroke();
    c.restore();
  }
  if (k === 'rabbit') for (const [x, a] of [[-12, -.2], [8, .1]]) { c.save(); c.translate(x, -24); c.rotate(a + sway * .02); blob(c, 0, -26, 8.5, 28, L.skin); blob(c, 1, -24, 4, 20, L.inner, 0); c.restore(); }
  if (k === 'monkey') for (const x of [-30, 32]) { blob(c, x, -2, 10, 11, L.skin); blob(c, x, -2, 5.5, 6.5, L.inner, 0); }
  if (k === 'tiger') for (const x of [-21, 23]) { blob(c, x, -26, 10, 10, L.skin); blob(c, x, -25, 5, 5, L.inner, 0); }
  if (k === 'yak') for (const x of [-32, 30]) { shape(c, '#f0c23c', c => { c.moveTo(x, -12); c.quadraticCurveTo(x + (x < 0 ? -12 : 12), -24, x + (x < 0 ? -4 : 4), 2); c.closePath(); }, 2); }
  if (L.b) beastBack(c, L, L.b, sway);
  if (k?.startsWith('robot')) {
    if (k === 'robot_nano') {
      for (const q of [-1, 1]) { shape(c, '#54b4d3', c => { c.roundRect(q * 18 - 5, -45, 10, 20, 5); }); blob(c, q * 18, -42, 3, 3, '#22f0ff', 0); }
      shape(c, L.skin, c => c.roundRect(-29, -28, 60, 52, 20)); shape(c, '#162836', c => c.roundRect(-19, -17, 44, 34, 12));
    } else if (k === 'robot_mech') {
      for (const q of [-1, 1]) shape(c, '#5f6d7d', c => c.rect(q * 24 - 4, -22, 8, 22), 2);
      shape(c, L.skin, c => c.roundRect(-33, -32, 68, 58, 8)); shape(c, '#212730', c => c.roundRect(-22, -19, 50, 34, 5));
    } else if (k === 'robot_cyber') {
      shape(c, L.skin, c => { c.moveTo(-26, -28); c.lineTo(10, -34); c.lineTo(34, -18); c.lineTo(31, 22); c.lineTo(-24, 24); c.closePath(); });
      shape(c, '#131829', c => c.roundRect(-18, -17, 48, 35, 8));
      c.strokeStyle = L.botLed || '#42f8ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-24, -10); c.lineTo(-14, -24); c.stroke();
    } else if (k === 'robot_gold') {
      shape(c, '#f5cf64', c => { c.moveTo(-22, -24); c.lineTo(0, -52); c.lineTo(22, -24); c.closePath(); }, 2);
      shape(c, L.skin, c => c.roundRect(-30, -30, 64, 56, 12)); shape(c, '#241b12', c => c.roundRect(-19, -18, 48, 38, 9));
    } else {
      c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.moveTo(2, -30); c.lineTo(2 + sway, -46); c.stroke();
      blob(c, 2 + sway, -48, 5.5, 5.5, sin(s.t * 6) > 0 ? '#ff6b5c' : '#c33d38');
      shape(c, L.skin, c => c.roundRect(-30, -30, 64, 56, 14)); shape(c, '#1d3140', c => c.roundRect(-19, -18, 48, 38, 9));
    }
    face(c, L, s); return;
  }
  blob(c, 0, 0, r, r * .97, L.skin);
  if (L.b) beastFront(c, L, L.b);
  if (k === 'monkey') blob(c, 6, 4, 22, 20, L.inner, 0);
  if (k === 'tiger') {
    blob(c, 7, 13, 17, 11, L.inner, 0); c.strokeStyle = '#3a2128'; c.lineWidth = 4; c.lineCap = 'round';
    for (const [a, b, d, e] of [[2, -30, 4, -19], [-8, -28, -5, -20], [12, -28, 11, -20], [-30, -4, -20, -3], [-29, 7, -20, 6], [30, -4, 25, -3]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
  }
  if (!k || k === 'yak') { blob(c, -20, 4, 5.5, 7.5, L.skin, 2); }
  face(c, L, s);
  if (!k || k === 'ghost' || k === 'yak') {
    const H = L.hair;
    if (L.style === 'short' || L.style === 'pony' || L.style === 'bun' || L.style === 'long' || L.style === 'bob') {
      shape(c, H, c => { c.moveTo(-31, 6); c.bezierCurveTo(-40, -34, 0, -46, 22, -28); c.bezierCurveTo(32, -20, 32, -10, 30, -4); c.bezierCurveTo(24, -18, 14, -20, 2, -20); c.bezierCurveTo(-10, -19, -18, -10, -20, 4); c.closePath(); });
      // Silky curved crown sheen highlight across sunlit hair arc
      c.strokeStyle = 'rgba(255,248,232,0.28)'; c.lineWidth = 3.2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(_light.lx * -6, -29); c.quadraticCurveTo(_light.lx * 6, -34, _light.lx * 18, -24); c.stroke();
    }
    if (L.style === 'spiky') {
      shape(c, H, c => { c.moveTo(-31, 4); c.lineTo(-38, -14); c.lineTo(-28, -18); c.lineTo(-30, -34); c.lineTo(-13, -30); c.lineTo(-6, -43); c.lineTo(6, -32); c.lineTo(21, -38); c.lineTo(23, -25); c.lineTo(34, -18); c.lineTo(29, -8); c.lineTo(18, -18); c.lineTo(8, -14); c.lineTo(-2, -20); c.lineTo(-13, -12); c.lineTo(-20, 3); c.closePath(); });
      c.strokeStyle = 'rgba(255,248,232,0.26)'; c.lineWidth = 2.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-10, -24); c.quadraticCurveTo(4, -30, 17, -23); c.stroke();
    }
    if (L.style === 'bald') shape(c, H, c => { c.moveTo(-30, 8); c.bezierCurveTo(-38, -8, -32, -20, -25, -19); c.bezierCurveTo(-22, -10, -20, -2, -19, 6); c.closePath(); });
  }
  if (L.headset) {
    c.strokeStyle = '#2c2538'; c.lineWidth = 4.5; c.beginPath(); c.arc(0, -4, 32, PI * 1.1, PI * 1.9); c.stroke();
    blob(c, -23, 3, 7, 10, '#e35898', 2); c.strokeStyle = '#2c2538'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-20, 8); c.quadraticCurveTo(-8, 17, 2, 16); c.stroke(); blob(c, 3, 16, 3.2, 2.6, '#2c2538', 1.4);
  }
  if (L.b?.beard) shape(c, L.b.beard, c => { c.moveTo(0, 25); c.lineTo(14, 25); c.quadraticCurveTo(12, 42, 4, 48); c.quadraticCurveTo(1, 36, 0, 25); }, 2);
  if (L.beard) shape(c, L.beard, c => { c.moveTo(-6, 22); c.quadraticCurveTo(6, 25, 19, 20); c.quadraticCurveTo(18, 42, 7, 48); c.quadraticCurveTo(-5, 40, -6, 22); });
  if (L.tache) { c.strokeStyle = L.tache; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(7, 6, 14, 10); c.stroke(); }
  if (L.band) { c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(-30, -11); c.quadraticCurveTo(0, -21, 30, -11); c.stroke(); c.strokeStyle = L.band; c.lineWidth = 5.5; c.stroke(); }
  if (L.hat === 'cap' || L.hat === 'cap_teal') { const c1 = L.hat === 'cap_teal' ? '#167a70' : '#2c3a52', c2 = L.hat === 'cap_teal' ? '#0f5750' : '#1f293b'; shape(c, c1, c => { c.moveTo(-29, -16); c.bezierCurveTo(-34, -46, 32, -48, 29, -17); c.closePath(); }); shape(c, c2, c => { c.moveTo(4, -18); c.quadraticCurveTo(28, -24, 43, -12); c.quadraticCurveTo(24, -13, 4, -14); c.closePath(); }, 2); blob(c, 12, -29, 5, 5, '#f3c94b', 1.8); }
  if (L.hat === 'crown') { shape(c, '#f0c23c', c => { c.moveTo(-25, -20); c.lineTo(-28, -42); c.lineTo(-13, -32); c.lineTo(1, -56); c.lineTo(14, -32); c.lineTo(29, -42); c.lineTo(26, -20); c.quadraticCurveTo(0, -28, -25, -20); }); blob(c, 1, -32, 4, 4.5, '#c8343a', 1.6); }
  if (L.hat === 'mukot' || L.hat === 'yak_crown') {
    const col = '#f3c342', hTop = L.hat === 'yak_crown' ? -72 : -66;
    shape(c, col, c => { c.moveTo(-27, -18); c.lineTo(-29, -38); c.lineTo(-16, -32); c.lineTo(-9, -48); c.lineTo(0, hTop); c.lineTo(10, -48); c.lineTo(17, -32); c.lineTo(29, -38); c.lineTo(27, -18); c.quadraticCurveTo(0, -26, -27, -18); });
    blob(c, 1, -31, 4.5, 4.5, L.hat === 'yak_crown' ? '#d8382e' : '#35b8d8', 1.5);
  }
  if (L.hat === 'apsara' || L.hat === 'tiara') {
    shape(c, '#f5cf64', c => { c.moveTo(-24, -18); c.lineTo(-21, -38); c.lineTo(-9, -30); c.lineTo(1, L.hat === 'apsara' ? -60 : -46); c.lineTo(11, -30); c.lineTo(22, -38); c.lineTo(24, -18); c.quadraticCurveTo(0, -24, -24, -18); });
    for (const [gx, gy] of L.hat === 'apsara' ? [[-14, -27], [1, -33], [16, -27]] : [[1, -29]]) blob(c, gx, gy, 3.2, 3.2, '#e84878', 1.3);
  }
  if (L.hat === 'chef') {
    shape(c, '#ffffff', c => { c.moveTo(-24, -18); c.bezierCurveTo(-36, -42, -20, -64, 0, -60); c.bezierCurveTo(22, -64, 38, -42, 24, -18); c.closePath(); });
    shape(c, '#f0ede4', c => c.roundRect(-24, -24, 48, 9, 3), 2);
  }
  if (L.hat === 'hardhat') {
    shape(c, '#f4b828', c => { c.moveTo(-30, -16); c.bezierCurveTo(-32, -48, 32, -48, 30, -16); c.closePath(); });
    shape(c, '#e09a18', c => c.ellipse(3, -16, 36, 6.5, -.02, 0, 7), 2);
  }
  if (L.hat === 'palm') {
    shape(c, '#e8c98a', c => { c.moveTo(-22, -20); c.bezierCurveTo(-18, -50, 20, -50, 25, -20); c.closePath(); });
    shape(c, '#f0d69c', c => c.ellipse(1, -19, 44, 8.5, -.04, 0, 7));
    c.strokeStyle = '#b5423c'; c.lineWidth = 4; c.beginPath(); c.moveTo(-21, -25); c.quadraticCurveTo(2, -18, 24, -25); c.stroke();
  }
}

// ---------- hand, worn, shoulder & head props ----------
const GRIP = { spear: .45, trident: .45, staff: .5, bow: .5, crossbow: .4, shield: .5, broom: .55, hoe: .4, shovel: .6, shirt: .9, gun: .35, umbrella: .15, guitar: .42, chapei: .45, trophy: .25 };
const LONG_SHOULDER = new Set(['log', 'bamboo', 'hoe', 'shovel', 'axe', 'spear', 'ladder']);
const BACK_SLING = new Set(['guitar', 'chapei', 'bow', 'sword', 'shield']);

const GLOW_HAND_RE = /orb|crystal|gem|lantern|candle|lamp|fire|trophy|gold|potion|magicwand|wp_o_/i;

function drawHandGlow(c, x, y, name, t, r = 34) {
  if (!GLOW_HAND_RE.test(String(name || ''))) return;
  const spec = lookupProp(name);
  const pulse = 0.25 + sin(t * 5) * 0.05;
  let inner = '';
  const hex = typeof spec?.col === 'string' && /^#[0-9a-f]{6}$/i.test(spec.col) ? spec.col : '';
  if (hex) {
    const n = parseInt(hex.slice(1), 16);
    inner = `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${pulse})`;
  } else {
    const warm = /lantern|candle|lamp|fire|trophy|gold/i.test(name);
    inner = warm ? `rgba(255,220,120,${pulse})` : `rgba(130,225,255,${pulse})`;
  }
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

// Expressive gripping hand (palm shadow + thumb wrap + curled fingers) instead of a plain flat dot
function drawHandGrip(c, x, y, skin, mode = '', prop = '') {
  const isGrip = Boolean(prop && prop !== 'zzz') || mode === 'receive';
  const openPalm = mode === 'give' || mode === 'receive' || mode === 'cradle' || mode === 'lift-medium' || mode === 'lift-heavy' || String(prop).startsWith('head:');
  c.save();
  c.translate(x, y);
  if (!isGrip) {
    blob(c, 0, 0, 6.4, 6.4, skin, 2.2);
    c.restore();
    return;
  }
  if (openPalm) {
    // Open supporting palm cradling prop from underneath
    shape(c, skin, c => {
      c.moveTo(-7.2, 2); c.quadraticCurveTo(-8, -3, -2, -4.5); c.lineTo(7, -3.5);
      c.quadraticCurveTo(9, 1, 5.5, 4.8); c.quadraticCurveTo(-2, 6.5, -7.2, 2); c.closePath();
    }, 2.1);
    c.strokeStyle = shade(skin, -0.35); c.lineWidth = 1.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -1); c.lineTo(5.5, -0.5); c.moveTo(0.5, 2); c.lineTo(5, 2.2); c.stroke();
  } else {
    // Curled fingers wrapping cleanly around handle/orb/item + opposable thumb
    blob(c, 0, 0, 6.8, 6.4, skin, 2.2);
    c.strokeStyle = shade(skin, -0.38); c.lineWidth = 1.3; c.lineCap = 'round';
    for (const fy of [-2.4, 0.2, 2.7]) { c.beginPath(); c.moveTo(1.2, fy); c.lineTo(5.6, fy + 0.4); c.stroke(); }
    blob(c, -2.5, -4.2, 3.2, 2.4, skin, 1.6, -0.45);
  }
  c.restore();
}

function drawBackWear(c, name, t, W) {
  if (name === 'backpack') {
    const bx = -17 * W - 18;
    // Soft contact shadow between backpack & back
    c.fillStyle = 'rgba(20,12,24,0.22)'; c.fillRect(bx + 19, -48, 6, 40);
    shape(c, '#2a5a8a', c => c.roundRect(bx + 6, -56, 12, 10, 5), 2);
    shape(c, '#3a78b0', c => c.roundRect(bx, -51, 24, 44, 9), 2.4);
    // Side mesh bottle pocket
    shape(c, '#2a5a8a', c => c.roundRect(bx - 1, -18, 8, 12, 3), 1.6);
    // Front pocket + stitched seam + metallic zipper pull
    shape(c, '#5a98cc', c => c.roundRect(bx - 2, -31, 15, 18, 5), 2);
    c.strokeStyle = '#f3c94b'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(bx + 1, -34); c.lineTo(bx + 17, -34); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.2; c.setLineDash([2.5, 2.5]);
    c.beginPath(); c.moveTo(bx + 3, -46); c.lineTo(bx + 18, -46); c.stroke(); c.setLineDash([]);
    blob(c, bx + 11, -34, 2.2, 2.2, '#e2e8f0', 1);
    shape(c, '#f3c94b', c => c.roundRect(bx + 2, -27, 6, 4.5, 1), 1.4);
    return;
  }
  if (BACK_SLING.has(name)) {
    const o = lookupProp(name); if (!o) return;
    const s = min(.68, 66 / max(32, o.h));
    c.save(); c.translate(-14 * W, -26); c.rotate(-.52); c.translate(0, o.h * s * .42); c.scale(s, s); o.f(c, t); c.restore();
  }
}

function drawFrontWear(c, name, L, t, W) {
  if (name === 'backpack') {
    c.save(); c.lineCap = 'round';
    // Cast strap shadow across shirt
    c.strokeStyle = 'rgba(18,12,24,0.22)'; c.lineWidth = 8.5;
    c.beginPath(); c.moveTo(3 * W, -51); c.quadraticCurveTo(7 * W, -29, -14 * W, -10); c.stroke();
    for (const [col, w] of [[INK, 9.5], ['#2a5a8a', 5.5]]) {
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.moveTo(2 * W, -53); c.quadraticCurveTo(6 * W, -31, -15 * W, -12); c.stroke();
    }
    // Brass sternum buckle + strap stitching highlight
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(2 * W, -50); c.quadraticCurveTo(5.5 * W, -31, -13 * W, -14); c.stroke();
    shape(c, '#f3c94b', c => c.roundRect(-2 * W, -34, 7.5, 5.5, 1.5), 1.4);
    c.fillStyle = '#fff9d6'; c.fillRect(-1 * W, -33, 2, 2);
    c.restore();
    return;
  }
  if (name === 'bag') {
    c.save(); c.lineCap = 'round';
    // Strap shadow across chest
    c.strokeStyle = 'rgba(18,12,24,0.20)'; c.lineWidth = 6.5;
    c.beginPath(); c.moveTo(10 * W, -50); c.quadraticCurveTo(-1 * W, -26, -13 * W, -2); c.stroke();
    for (const [col, w] of [[INK, 7], ['#8a3a4a', 3.6]]) {
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.moveTo(9 * W, -52); c.quadraticCurveTo(-2 * W, -28, -14 * W, -4); c.stroke();
    }
    shape(c, '#b84a60', c => c.roundRect(-24 * W, -11, 22, 18, 5), 2.2);
    // Flap shadow beneath upper lid
    c.fillStyle = 'rgba(28,10,18,0.25)'; c.fillRect(-23 * W, -4, 20, 3.5);
    shape(c, '#d0667a', c => c.roundRect(-24 * W, -11, 22, 8, 4), 1.8);
    // Brass clasp with glossy glint
    blob(c, -13 * W, -3, 2.8, 2.8, '#f3c94b', 1.4);
    blob(c, -13.7 * W, -3.7, 0.9, 0.9, '#fff', 0);
    c.restore();
    return;
  }
  if (BACK_SLING.has(name)) {
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(18,12,24,0.20)'; c.lineWidth = 6.5;
    c.beginPath(); c.moveTo(-9 * W, -50); c.quadraticCurveTo(5 * W, -28, 15 * W, -5); c.stroke();
    for (const [col, w] of [[INK, 7], ['#7c4f35', 3.6]]) {
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.moveTo(-10 * W, -52); c.quadraticCurveTo(4 * W, -30, 14 * W, -7); c.stroke();
    }
    // Leather comfort shoulder pad + brass adjustment buckle
    shape(c, '#593622', c => c.roundRect(-9 * W, -48, 9, 13, 3), 1.6);
    shape(c, '#f3c94b', c => c.roundRect(-1 * W, -29, 6, 4.5, 1), 1.2);
    c.restore();
    return;
  }
  if (name === 'krama' && !L.krama) {
    shape(c, '#c8343a', c => { c.moveTo(-18, -55); c.quadraticCurveTo(1, -66, 19, -56); c.quadraticCurveTo(21, -46, 14, -44); c.quadraticCurveTo(0, -50, -15, -44); c.closePath(); });
    shape(c, '#c8343a', c => { c.moveTo(6, -49); c.lineTo(17, -49); c.lineTo(19 + sin(t * 2) * 2, -22); c.lineTo(7 + sin(t * 2) * 2, -21); c.closePath(); });
    c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 1.6;
    for (const q of [-10, -3, 5, 12]) { c.beginPath(); c.moveTo(q, -61); c.lineTo(q + 1, -47); c.stroke(); }
    for (const q of [-42, -35, -28]) { c.beginPath(); c.moveTo(7, q); c.lineTo(18, q); c.stroke(); }
  }
}

function drawHeadWearOrLoad(c, prop, t) {
  if (prop.startsWith('wear:')) {
    const name = prop.slice(5);
    if (name === 'glasses') {
      for (const x of [-5, 17]) blob(c, x, -2, 8.5, 7, 'rgba(190,230,245,.55)', 2.6);
      c.strokeStyle = INK; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(3.5, -2.5); c.quadraticCurveTo(6, -5, 8.5, -2.5); c.moveTo(-13.5, -3); c.lineTo(-24, -1); c.stroke();
      return;
    }
    if (name === 'hat' || name === 'helmet' || name === 'crown') {
      const o = lookupProp(name); if (!o) return;
      const s = name === 'crown' ? .88 : name === 'helmet' ? 1.05 : 1.05;
      c.save(); c.translate(1, -18); c.scale(s, s); o.f(c, t); c.restore();
    }
    return;
  }
  if (prop.startsWith('head:')) {
    const name = prop.slice(5), o = lookupProp(name); if (!o) return;
    const bal = sin(t * 2.1) * 0.04;
    c.save();
    // Cast shadow onto crown of head under Cambodian woven coil pad (កន្ទ្រង)
    c.fillStyle = 'rgba(28,14,20,0.28)';
    c.beginPath(); c.ellipse(0, -29.5, 16.5, 3.8, 0, 0, 7); c.fill();
    // 2-layer braided woven pad with cross-hatch weave detail
    blob(c, 0, -31.5, 16.5, 4.6, '#c8964e', 2);
    c.strokeStyle = '#9a682e'; c.lineWidth = 1.4;
    for (let x = -11; x <= 11; x += 5.5) { c.beginPath(); c.moveTo(x, -34.5); c.lineTo(x + 2, -28.5); c.stroke(); }
    // Load balancing gently atop pad with tight contact shadow
    const w = o.w || 34, h = o.h || 44;
    const s = min(.88, 58 / (w * 2), 48 / h);
    c.translate(0, -33.5);
    c.rotate(bal);
    c.fillStyle = 'rgba(20,10,16,0.32)';
    c.beginPath(); c.ellipse(0, 0, min(18, w * s * 0.72), 3.2, 0, 0, 7); c.fill();
    drawHandGlow(c, 0, -h * s * 0.45, name, t, 46);
    c.scale(s, s); o.f(c, t);
    c.restore();
  }
}

function drawShoulderLoad(c, name, sh, t) {
  const o = lookupProp(name); if (!o) return;
  const w = o.w || 36, h = o.h || 56, isLong = LONG_SHOULDER.has(name);
  const s = min(.86, (isLong ? 88 : 62) / max(32, w * 2), (isLong ? 76 : 54) / max(28, h));
  const bounce = sin(t * 2.6) * 1.4;
  c.save();
  // Cast contact shadow + authentic folded red/white Khmer krama cushion pad (ក្រមាទ្រាប់ស្មា) on BACK shoulder so face stays 100% clear!
  c.fillStyle = 'rgba(22,12,20,0.28)';
  c.beginPath(); c.ellipse(sh[0] - 16, sh[1] - 2, 14, 4.8, -0.18, 0, 7); c.fill();
  shape(c, '#c8343a', c => c.roundRect(sh[0] - 28, sh[1] - 10, 22, 9, 4), 1.8);
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.4;
  for (const q of [-22, -16, -11]) { c.beginPath(); c.moveTo(sh[0] + q, sh[1] - 9); c.lineTo(sh[0] + q + 1, sh[1] - 2); c.stroke(); }
  // Front krama tail / strap hanging down across chest so near hand visibly steadies it
  shape(c, '#c8343a', c => { c.moveTo(sh[0] - 8, sh[1] - 4); c.quadraticCurveTo(sh[0] + 4, sh[1] + 5, sh[0] + 10, sh[1] + 17); c.lineTo(sh[0] + 2, sh[1] + 19); c.quadraticCurveTo(sh[0] - 3, sh[1] + 7, sh[0] - 13, sh[1] - 1); c.closePath(); }, 1.6);

  c.translate(sh[0] - 21, sh[1] - 7 + bounce);
  c.rotate(isLong ? -0.45 : -0.22);
  if (isLong) c.translate(0, h * s * 0.24);
  c.fillStyle = 'rgba(20,10,16,0.26)';
  c.beginPath(); c.ellipse(0, 0, min(18, w * s * 0.65), 3.4, 0, 0, 7); c.fill();
  drawHandGlow(c, 0, -h * s * 0.4, name, t, 46);
  c.scale(s, s);
  o.f(c, t);
  if (name === 'log' || name === 'bamboo') {
    c.strokeStyle = '#d9b277'; c.lineWidth = 4; c.beginPath(); c.moveTo(-18, -h * 0.42); c.lineTo(18, -h * 0.42); c.stroke();
  }
  c.restore();
}

function heldItem(c, name, x, y, lx, ly, t, p) {
  const o = lookupProp(name); if (!o) return;
  const long = o.h >= 75;
  const mode = p?.holdMode;
  const drawPalmShadow = (px, py, rw = 11) => {
    c.fillStyle = 'rgba(20,10,18,0.28)';
    c.beginPath(); c.ellipse(px, py, rw, 3.2, 0, 0, 7); c.fill();
  };
  if (mode === 'give') {
    const w = o.w || 36, s = min(.82, 54 / max(24, w * 1.9), 48 / max(24, o.h));
    const gx = (x + lx) / 2 + 8, gy = (y + ly) / 2 + 3 + sin(t * 2.4) * 1.6;
    c.save(); c.translate(gx, gy); c.rotate(0.08 + sin(t * 2.4) * 0.04);
    drawHandGlow(c, 0, -o.h * s * 0.45, name, t, 54);
    drawPalmShadow(0, 1, min(16, w * s * 0.72));
    c.scale(s, s); o.f(c, t);
    c.restore();
    // Subtle offering transfer glints around passed object
    c.save(); c.globalAlpha = 0.72; c.fillStyle = '#fff5a8';
    for (let i = 0; i < 2; i++) {
      const a = t * 2.6 + i * PI;
      const sx = gx + cos(a) * 18, sy = gy - o.h * s * 0.5 + sin(a) * 14;
      c.beginPath(); c.arc(sx, sy, 2.2, 0, 7); c.fill();
    }
    c.restore();
    return;
  }
  if (mode === 'dangle') {
    const s = min(.72, 42 / max(24, o.h));
    c.save(); c.translate(x, y + 3); c.rotate(sin(t * 2.8) * .06);
    drawPalmShadow(0, -1, 7);
    c.translate(0, o.h * s * .92); c.scale(s, s); o.f(c, t); c.restore();
    return;
  }
  if (mode === 'lift-light') {
    const s = min(.72, 44 / max(22, o.h));
    c.save(); c.translate(x + 2, y + 2); c.rotate(sin(t * 2.4) * .05);
    drawHandGlow(c, 0, -o.h * s * 0.45, name, t, 46);
    drawPalmShadow(0, 0, min(14, (o.w || 24) * s * 0.7));
    c.scale(s, s); o.f(c, t); c.restore();
    return;
  }
  if (mode === 'lift-medium' || mode === 'lift-heavy') {
    const w = o.w || 36;
    const cap = mode === 'lift-heavy' ? 62 : 52;
    const s = min(mode === 'lift-heavy' ? .9 : .78, cap / max(18, w * 1.8), cap / max(24, o.h));
    const tremor = mode === 'lift-heavy' ? sin(t * 24) * .025 : 0;
    const gl = p?.groundLift ?? 1;
    // Dynamic ground contact shadow fading & widening as object rises, plus set-down dust puff
    c.save();
    const cx0 = (x + lx) / 2 + 12, cy0 = (y + ly) / 2 + lerp(16, 4, gl);
    if (gl < 0.09 && mode === 'lift-heavy') {
      c.globalAlpha = (1 - gl / 0.09) * 0.45; c.fillStyle = '#e7dac2';
      for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(cx0 + sd * 24, 0, 10, 4, 0, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
    c.translate(cx0, cy0); c.rotate(tremor);
    drawHandGlow(c, 0, -o.h * s * 0.45, name, t, 54);
    drawPalmShadow(0, 0, min(18, w * s * 0.7));
    c.scale(s, s); o.f(c, t);
    c.restore();
    return;
  }
  if (mode === 'cradle') {
    const w = o.w || 36, s = min(.78, 54 / (w * 2), 46 / max(24, o.h));
    const gx = (x + lx) / 2 + 4, gy = (y + ly) / 2 + 4;
    c.save(); c.translate(gx, gy);
    drawHandGlow(c, 0, -o.h * s * 0.45, name, t, 50);
    drawPalmShadow(0, 0, min(17, w * s * 0.74));
    c.scale(s, s); o.f(c, t);
    c.restore();
    return;
  }
  const s = name === 'gun' ? .85 : name === 'flowers' ? .5 : long ? .78 : min(.78, 40 / max(20, o.h) + .12);
  c.save();
  c.translate(x + (long ? 1 : 4), y + (long ? 0 : 2));
  c.rotate(p?.ang ?? (long ? .07 : 0));
  drawHandGlow(c, 0, -o.h * s * 0.35, name, t, 46);
  c.translate(0, o.h * s * (GRIP[name] ?? (long ? .12 : 0)));
  if (!long) drawPalmShadow(0, 0, min(13, (o.w || 24) * s * 0.65));
  c.scale(s, s); o.f(c, t); c.restore();
}
function held(c, name, R, Lh, t, shoulder, p) {
  const [x, y] = R, [lx, ly] = Lh;
  if (name.startsWith('hold:')) return heldItem(c, name.slice(5), x, y, lx, ly, t, p);
  if (name.startsWith('wear:') || name.startsWith('head:') || name.startsWith('shoulder:')) return;
  const stick = (x1, y1, x2, y2, w = 4, col = '#9a6a3e') => limb(c, [[x1, y1], [x2, y2]], w, col);
  switch (name) {
    case 'can':
      shape(c, '#4f97a3', c => c.roundRect(x - 4, y - 4, 27, 24, 5)); limb(c, [[x + 20, y + 10], [x + 42, y - 4]], 5, '#4f97a3');
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(x + 8, y - 4, 10, PI, 0); c.stroke();
      c.fillStyle = 'rgba(120,200,235,.95)';
      for (let i = 0; i < 16; i++) { const k = (t * 1.5 + i / 16) % 1, sp = (i % 4) * 6; c.beginPath(); c.ellipse(x + 46 + k * (16 + sp), y - 4 + k * k * 88, 1.8, 4, -.2, 0, 7); c.fill(); }
      break;
    case 'hoe': case 'shovel': case 'broom': {
      const a = atan2(y - ly, x - lx), far = name === 'broom' ? 0 : 0;
      let dx = cos(a), dy = sin(a);
      if (name === 'broom') { dx = .34; dy = .94; } else if (name === 'shovel') { dx = .75; dy = .66; }
      const ex = x + dx * 42 + far, ey = y + dy * (name === 'broom' ? 46 : 42);
      stick(x - dx * 44, y - dy * 44, ex, ey, 4.5);
      if (name === 'hoe') shape(c, '#8d99a5', c => { c.moveTo(ex - dy * 3, ey + dx * 3); c.lineTo(ex - dy * 24 + dx * 5, ey + dx * 24 + dy * 5); c.lineTo(ex - dy * 24 - dx * 9, ey + dx * 24 - dy * 9); c.lineTo(ex - dx * 9, ey - dy * 9); c.closePath(); });
      if (name === 'shovel') { blob(c, ex + 6, ey + 4, 13, 8.5, '#8d99a5', 2.4, .7); blob(c, ex + 7, ey - 1, 9, 5, '#4b3222', 1.5, .7); }
      if (name === 'broom') shape(c, '#e1b95e', c => { c.moveTo(ex - 5, ey - 4); c.lineTo(ex + 6, ey - 4); c.lineTo(ex + 20, ey + 22); c.lineTo(ex - 14, ey + 24); c.closePath(); });
      break;
    }
    case 'sprout': c.strokeStyle = '#4f9a45'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 4, y + 3); c.lineTo(x + 5, y - 12); c.stroke(); blob(c, x, y - 14, 6, 3.4, '#74bd55', 1.6, .5); blob(c, x + 11, y - 14, 6, 3.4, '#74bd55', 1.6, -.5); break;
    case 'leaf': blob(c, x + 6, y - 2, 9, 5, '#d08a35', 1.8, -.6); break;
    case 'basket': basket(c, (x + lx) / 2 + 12, y + 14, 25); break;
    case 'cake': shape(c, '#f1d9a2', c => c.roundRect(x, y - 8, 16, 11, 4), 2); break;
    case 'pot':
      stick(x, y - 4, x + 10, y + 26, 3.5);
      shape(c, '#5a6069', c => { c.moveTo(x - 14, y + 20); c.lineTo(x + 38, y + 20); c.quadraticCurveTo(x + 36, y + 50, x + 12, y + 50); c.quadraticCurveTo(x - 12, y + 50, x - 14, y + 20); });
      shape(c, '#e07b2e', c => { c.moveTo(x - 8, y + 66); c.quadraticCurveTo(x - 6, y + 50, x + 4 + sin(t * 12) * 3, y + 46); c.quadraticCurveTo(x + 12, y + 56, x + 20 - sin(t * 10) * 3, y + 47); c.quadraticCurveTo(x + 32, y + 54, x + 32, y + 66); c.closePath(); }, 0);
      steam(c, x + 12, y + 14, t); break;
    case 'bowl': shape(c, '#f4f1ea', c => { c.moveTo(lx - 4, ly - 9); c.lineTo(lx + 26, ly - 9); c.quadraticCurveTo(lx + 23, ly + 8, lx + 11, ly + 8); c.quadraticCurveTo(lx - 1, ly + 8, lx - 4, ly - 9); }); blob(c, lx + 11, ly - 9, 14, 4.5, '#fffdf6', 2); stick(x - 2, y + 2, x + 9, y - 4, 2.4, '#c9ced3'); break;
    case 'cup': shape(c, '#bfe3ec', c => { c.moveTo(x - 2, y - 11); c.lineTo(x + 15, y - 8); c.lineTo(x + 11, y + 11); c.lineTo(x - 2, y + 9); c.closePath(); }); break;
    case 'soap': c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 9; i++) { const k = (t * .7 + i / 9) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(x + sin(i * 4 + t) * 13, y - k * 36, 2.5 + (i % 3) * 2, 0, 7); c.fill(); c.strokeStyle = '#8cc7dd'; c.lineWidth = 1.2; c.stroke(); } c.globalAlpha = 1; break;
    case 'book': shape(c, '#b5423c', c => { c.moveTo(lx - 6, ly - 13); c.lineTo(x + 10, y - 17); c.lineTo(x + 14, y + 9); c.lineTo(lx - 2, ly + 13); c.closePath(); }); shape(c, '#fff8e6', c => { c.moveTo(lx - 2, ly - 14); c.lineTo(x + 8, y - 18); c.lineTo(x + 11, y + 5); c.lineTo(lx + 1, ly + 9); c.closePath(); }, 1.6); break;
    case 'note': shape(c, '#fff8e6', c => c.roundRect(lx - 4, ly - 11, 25, 29, 2), 2); c.strokeStyle = '#9fb3c8'; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(lx, ly - 4 + i * 5); c.lineTo(lx + 16, ly - 4 + i * 5); c.stroke(); } stick(x, y + 3, x + 7, y - 15, 2.4, '#e2a032'); break;
    case 'phone': shape(c, '#22303d', c => c.roundRect(x - 1, y - 15, 10, 24, 3), 2); break;
    case 'brush': stick(x - 5, y + 7, x + 15, y - 13, 3); blob(c, x + 17, y - 15, 5, 4, '#e0503f', 1.6); break;
    case 'hammer': stick(x - 4, y + 4, x + 18, y - 14, 4.5); c.save(); c.translate(x + 19, y - 15); c.rotate(.9); shape(c, '#707b86', c => c.roundRect(-14, -7, 26, 13, 2)); c.restore(); break;
    case 'gift': shape(c, '#e7b23c', c => c.roundRect(x - 6, y - 17, 25, 21, 3)); c.fillStyle = '#c8343a'; c.fillRect(x + 4, y - 17, 5, 21); blob(c, x + 2, y - 20, 6, 3.6, '#c8343a', 1.6, .4); blob(c, x + 12, y - 20, 6, 3.6, '#c8343a', 1.6, -.4); break;
    case 'gem': { const g = c.createRadialGradient(x + 2, y - 10, 2, x + 2, y - 10, 46); g.addColorStop(0, 'rgba(120,220,255,.75)'); g.addColorStop(1, 'rgba(120,220,255,0)'); c.fillStyle = g; c.fillRect(x - 46, y - 58, 96, 96); shape(c, '#58c9f0', c => { c.moveTo(x + 2, y - 25); c.lineTo(x + 15, y - 11); c.lineTo(x + 2, y + 5); c.lineTo(x - 11, y - 11); c.closePath(); }); break; }
    case 'lantern': { const ly2 = y + 22; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 9); c.stroke(); const g = c.createRadialGradient(x, ly2, 3, x, ly2, 95); g.addColorStop(0, `rgba(255,214,120,${.55 + sin(t * 8) * .05})`); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(x - 95, ly2 - 95, 190, 190); shape(c, '#ffd977', c => c.roundRect(x - 9, y + 11, 18, 23, 4)); shape(c, '#5b4630', c => c.roundRect(x - 11, y + 7, 22, 6, 2), 1.8); shape(c, '#5b4630', c => c.roundRect(x - 11, y + 32, 22, 5, 2), 1.8); break; }
    case 'rod': c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 10, y + 8); c.quadraticCurveTo(x + 40, y - 40, x + 88, y - 58); c.stroke(); c.strokeStyle = '#b98a4c'; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x + 88, y - 58); c.quadraticCurveTo(x + 96, y, x + 98, y + 40 + sin(t * 2) * 4); c.stroke(); blob(c, x + 98, y + 40 + sin(t * 2) * 4, 4, 5, '#e0503f', 1.5); break;
    case 'oar': stick(lx - 8, ly - 26, x + 24, y + 58, 5); blob(c, x + 27, y + 66, 8, 16, '#b07a45', 2.4, -.3); break;
    case 'kite': {
      const kx = x + 92 + sin(t * 1.1) * 18, ky = y - 168 + sin(t * 1.7) * 13; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 70, y - 46, kx, ky); c.stroke();
      c.save(); c.translate(kx, ky); c.rotate(.35 + sin(t * 2) * .1); shape(c, '#d8413a', c => { c.moveTo(0, -30); c.quadraticCurveTo(42, -18, 44, 0); c.quadraticCurveTo(18, 6, 0, 30); c.quadraticCurveTo(-18, 6, -44, 0); c.quadraticCurveTo(-42, -18, 0, -30); }); blob(c, 0, -4, 8, 11, '#f3c94b', 2); c.strokeStyle = '#f3c94b'; c.lineWidth = 3; for (const q of [-7, 7]) { c.beginPath(); c.moveTo(q, 22); c.bezierCurveTo(q + 12 * sin(t * 4), 40, q - 12 * sin(t * 4), 56, q, 74); c.stroke(); } c.restore(); break;
    }
    case 'flute': stick(lx - 11, ly + 2, x + 30, y + 3, 4.5, '#cfa45d'); notes(c, x + 34, y - 8, t); break;
    case 'hdrum': shape(c, '#a4552f', c => { c.moveTo(x - 23, y + 19); c.lineTo(x + 23, y + 19); c.quadraticCurveTo(x + 31, y + 40, x + 19, y + 60); c.lineTo(x - 19, y + 60); c.quadraticCurveTo(x - 31, y + 40, x - 23, y + 19); }); break;
    case 'barbell': { const yy = (y + ly) / 2; stick(lx - 25, yy, x + 25, yy, 4, '#aab4bd'); for (const q of [lx - 27, x + 27]) shape(c, '#33414d', c => c.roundRect(q - 5, yy - 19, 10, 38, 4)); break; }
    case 'ball': { const [bx, by] = p.ball || [40, -14]; blob(c, bx, by, 14, 14, '#fff'); c.save(); c.translate(bx, by); c.rotate(bx / 14); for (const [a, b] of [[0, 0], [-8, -7], [9, -6], [-5, 9], [8, 7]]) blob(c, a, b, 3.6, 3.6, '#33313c', 0); c.restore(); break; }
    case 'ladder': { const b = -p.y; stick(22, b, 34, b - 250, 5, '#b07a45'); stick(48, b, 52, b - 250, 5, '#b07a45'); for (let i = 1; i < 10; i++) stick(22 + i * 1.1, b - i * 25, 48 + i * .4, b - i * 25, 3.6, '#c99757'); break; }
    case 'laptop': shape(c, '#8d969e', c => c.roundRect(x - 12, y + 5, 38, 6, 2), 2); shape(c, '#55606b', c => { c.moveTo(x + 24, y + 6); c.lineTo(x + 36, y - 22); c.lineTo(x + 41, y - 20); c.lineTo(x + 29, y + 9); c.closePath(); }, 2); break;
    case 'umbrella': { stick(x, y + 8, x - 6, y - 92, 3, '#8d969e'); c.save(); c.translate(x - 6, y - 92); c.rotate(-.06 + sin(t * 1.6) * .02); shape(c, '#c8343a', c => { c.moveTo(-74, 10); c.quadraticCurveTo(-62, -46, 0, -50); c.quadraticCurveTo(62, -46, 74, 10); for (let i = 0; i < 4; i++) c.quadraticCurveTo(56 - i * 37, -6, 37 - i * 37, 10); c.closePath(); }); shape(c, '#f3c94b', c => { c.moveTo(-37, 10); c.quadraticCurveTo(-30, -36, 0, -50); c.quadraticCurveTo(-4, -20, 0, 10); c.quadraticCurveTo(-18, -5, -37, 10); }, 1.8); c.restore(); break; }
    case 'sickle': c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(x + 18, y - 6, 17, 2.6, 6.1); c.stroke(); c.strokeStyle = '#c9d0d6'; c.lineWidth = 3.4; c.stroke(); stick(x - 4, y + 4, x + 4, y + 1, 5); for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? '#d9ab3e' : '#e8c463'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(lx + 2 + i * 3, ly + 34); c.quadraticCurveTo(lx + i * 2, ly, lx - 8 + i * 6, ly - 28); c.stroke(); blob(c, lx - 8 + i * 6, ly - 28, 2.6, 6, '#e2b23c', 1); } break;
    case 'net': { const k = p.cast || 0; c.save(); c.globalAlpha *= p.fade ?? 1; if (!k) { shape(c, 'rgba(214,226,232,.8)', c => { c.moveTo(x, y); c.quadraticCurveTo(x + 24, y + 30, x + 12, y + 62); c.lineTo(x - 14, y + 60); c.quadraticCurveTo(x - 18, y + 26, x, y); }, 1.8); } else { const nx = x + 20 + k * 110, ny = y - sin(k * PI) * 50 + k * 60, w = 24 + k * 62; c.strokeStyle = '#eef3f5'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny - 22); c.stroke(); shape(c, 'rgba(224,236,242,.35)', c => { c.moveTo(nx, ny - 24); c.quadraticCurveTo(nx + w * .7, ny - 14, nx + w, ny + 14); c.quadraticCurveTo(nx, ny + 34, nx - w, ny + 14); c.quadraticCurveTo(nx - w * .7, ny - 14, nx, ny - 24); }, 1.8); c.lineWidth = 1.2; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(nx, ny - 24); c.lineTo(nx + i / 3 * w * .9, ny + 22 - abs(i) * 3); c.stroke(); } } c.restore(); break; }
    case 'buckets': for (const [bx, by] of [[x, y], [lx, ly]]) { c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(bx, by + 12, 13, PI, 0); c.stroke(); shape(c, '#4b7fb5', c => { c.moveTo(bx - 15, by + 10); c.lineTo(bx + 15, by + 10); c.lineTo(bx + 11, by + 34); c.lineTo(bx - 11, by + 34); c.closePath(); }); blob(c, bx, by + 10, 15, 4, '#8fd0e6', 1.8); } break;
    case 'bowdraw': case 'slingdraw': {
      const sling = name === 'slingdraw', k = p.pull || 0, arrow = ax => { if (sling) return blob(c, ax, ly, 4, 4, '#6b6470', 1.6); stick(ax - 38, ly, ax, ly, 2.2, '#d9b277'); shape(c, '#cfd6dc', c => { c.moveTo(ax, ly - 5); c.lineTo(ax + 11, ly); c.lineTo(ax, ly + 5); c.closePath(); }, 1.6); };
      if (sling) { stick(lx, ly + 14, lx, ly - 2, 5); stick(lx, ly - 2, lx - 5, ly - 20, 4.4); stick(lx, ly - 2, lx + 8, ly - 18, 4.4); c.strokeStyle = '#c8403a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(lx - 5, ly - 19); c.lineTo(k ? x : lx - 4, k ? y : ly - 8); c.lineTo(lx + 8, ly - 17); c.stroke(); }
      else { c.lineCap = 'round'; for (const [q, w] of [[INK, 8], ['#b8743a', 4]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(lx - 12 - k * 4, ly - 46); c.quadraticCurveTo(lx + 20, ly, lx - 12 - k * 4, ly + 46); c.stroke(); } c.strokeStyle = '#fbf6ea'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(lx - 12 - k * 4, ly - 45); c.lineTo(k ? x : lx - 12, k ? y : ly); c.lineTo(lx - 12 - k * 4, ly + 45); c.stroke(); }
      if (p.shot >= 0) { c.save(); c.globalAlpha *= max(0, 1 - p.shot * 1.3); arrow(lx + 20 + p.shot * 620); c.restore(); } else if (k > .1) arrow(sling ? x : x + 46); break;
    }
    case 'sweat': c.fillStyle = 'rgba(140,210,240,.9)'; for (let i = 0; i < 3; i++) { const k = (t * 1.1 + i / 3) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(shoulder[0] + (i - 1) * 36, shoulder[1] - 46 - k * 16, 2.4, 4, 0, 0, 7); c.fill(); } c.globalAlpha = 1; break;
  }
}
export function notes(c, x, y, t) {
  for (let i = 0; i < 3; i++) { const k = (t * .55 + i / 3) % 1; c.save(); c.globalAlpha = sin(k * PI); c.translate(x + k * 42 + sin(k * 8 + i) * 8, y - k * 52); c.fillStyle = c.strokeStyle = ['#f3c94b', '#f58a6b', '#8fd6c4'][i]; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, 0, 4.6, 3.6, -.3, 0, 7); c.fill(); c.beginPath(); c.moveTo(4, -1); c.lineTo(4, -17); c.lineTo(11, -13); c.stroke(); c.restore(); }
}
export function steam(c, x, y, t) {
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 4; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; c.globalAlpha = sin(k * PI) * .8; c.beginPath(); c.moveTo(x - 9 + i * 9, y - k * 26); c.quadraticCurveTo(x - 4 + i * 9, y - 8 - k * 26, x - 9 + i * 9, y - 16 - k * 26); c.stroke(); } c.globalAlpha = 1;
}
export function basket(c, x, y, r) {
  blob(c, x, y - r * .45, r * .93, r * .42, '#6f9e3f', 2);
  for (let i = 0; i < 5; i++) blob(c, x - r * .62 + i * r * .31, y - r * .62 - (i % 2) * 4, r * .24, r * .2, ['#d08a35', '#7db34c', '#e0a640'][i % 3], 1.4);
  shape(c, '#c99757', c => { c.moveTo(x - r, y - r * .42); c.lineTo(x + r, y - r * .42); c.lineTo(x + r * .72, y + r * .62); c.lineTo(x - r * .72, y + r * .62); c.closePath(); });
  c.strokeStyle = 'rgba(80,45,20,.5)'; c.lineWidth = 1.6; for (const k of [-.1, .2]) { c.beginPath(); c.moveTo(x - r * .9, y + r * k); c.lineTo(x + r * .9, y + r * k); c.stroke(); }
}

// Draws winged angel aura behind shoulders, plus quadruped 4-legged rig
function drawAngelWings(c, st, sh, lean) {
  const flap = sin(st.t * 4.2 + (st.seed || 0)) * .12;
  c.save(); c.translate(sh[0], sh[1] + 6); c.rotate(lean);
  for (const [q, sx, a0] of [[-1, -12, -.32], [1, 10, .38]]) {
    c.save(); c.translate(sx, 0); c.rotate(a0 + q * flap);
    shape(c, '#fffaf0', c => {
      c.moveTo(0, 0);
      c.bezierCurveTo(q * 26, -34, q * 64, -30, q * 58, 6);
      c.bezierCurveTo(q * 50, 20, q * 34, 24, q * 22, 20);
      c.bezierCurveTo(q * 12, 26, q * 4, 18, 0, 12);
      c.closePath();
    });
    c.strokeStyle = '#f3d98b'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(q * 10, 4); c.quadraticCurveTo(q * 32, -8, q * 48, 0);
    c.moveTo(q * 10, 8); c.quadraticCurveTo(q * 28, 8, q * 38, 14); c.stroke();
    c.restore();
  }
  c.restore();
}

export function quadHeadPos(L, p, t = 0) {
  const q = L.q;
  const act = p.act || 'idle';
  const sleep = act === 'sleep' || !!p.rot;
  const sit = act === 'sit' || act === 'fish' || act === 'meditate' || act === 'read' || act === 'type' || !!p.seat;
  const graze = act === 'eat' || act === 'drink' || act === 'plant' || act === 'dig';
  const walk = act === 'walk' || act === 'sneak' || (abs(p.fR[0] - p.fL[0]) > 4 && act !== 'run' && !sleep);
  const run = act === 'run';
  const bounce = sleep ? 0 : run ? abs(cos(t * 10.5)) * 8 : walk ? abs(sin(t * 7)) * 2.5 : 0;
  const tilt = sleep ? .08 : sit ? -.34 : graze ? .42 : run ? sin(t * 10.5) * .12 : act === 'jump' || act === 'cheer' ? -.22 : (p.lean || 0) * .45;
  const bodyY = sleep ? -(q.R * .74 + 4) : sit ? -(q.H * .68 + q.R * .45) : -(q.H + q.R * .6 + bounce) + (p.y || 0) * .85;
  const bodyX = sit ? -4 : 0;
  const nx = q.neck[0] * cos(tilt) - q.neck[1] * sin(tilt);
  const ny = q.neck[0] * sin(tilt) + q.neck[1] * cos(tilt);
  return { bodyX, bodyY, tilt, lx: bodyX + nx, ly: bodyY + ny + (p.bob || 0) * .18 - (graze ? -14 : 0) };
}

function drawQuadTail(c, q, L, rx, ry, t, sleep) {
  const sw = sleep ? sin(t * 1.6) * 3 : sin(t * 5.2) * 8;
  const col = q.tailCol || L.skin;
  if (q.tail === 'bob') { blob(c, rx - 5, ry - 4, 6.5, 6.5, col, 2); return; }
  if (q.tail === 'short_up') { limb(c, [[rx, ry - 2], [rx - 9, ry - 12 + sw * .3]], q.lw * .55, col); return; }
  if (q.tail === 'curly') {
    c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(rx, ry - 4); c.bezierCurveTo(rx - 14, ry - 10, rx - 18, ry - 22, rx - 8, ry - 18); c.stroke();
    c.strokeStyle = col; c.lineWidth = 3; c.stroke(); return;
  }
  if (q.tail === 'bushy') {
    c.save(); c.translate(rx, ry); c.rotate(.35 + sin(t * 4) * .12);
    shape(c, col, c => { c.moveTo(0, 0); c.bezierCurveTo(-18, -16, -34, -8, -28, 12); c.bezierCurveTo(-18, 18, -6, 8, 0, 2); });
    if (q.tailTip) blob(c, -23, 3, 7, 7, q.tailTip, 0);
    c.restore(); return;
  }
  if (q.tail === 'curl_up') {
    limb(c, [[rx, ry - 2], [rx - 14, ry - 14 + sw * .4], [rx - 20, ry - 32 + sw * .6], [rx - 12, ry - 40 + sw * .7]], 5.5, col); return;
  }
  if (q.tail === 'wag') {
    limb(c, [[rx, ry - 2], [rx - 14, ry - 16 + sin(t * 12) * 7], [rx - 20, ry - 28 + sin(t * 12) * 12]], 6, col); return;
  }
  const dy = q.tail === 'flow' ? 24 : 20, colTail = q.mane || col;
  limb(c, [[rx, ry - 3], [rx - 10 + sw * .3, ry + 8], [rx - 13 + sw * .7, ry + dy]], q.tail === 'flow' ? 8 : 5, colTail);
  if (q.tail === 'tuft') blob(c, rx - 13 + sw * .7, ry + dy + 2, 5.5, 6.5, q.mane || shade(col, -.22), 1.8);
}

function drawQuadLeg(c, sx, sy, fx, fy, H, lw, col, hoofCol, pawCol, isBack) {
  const seg = max(12, H * .56), k = ik(sx, sy, fx, fy, seg, seg, isBack ? -1 : 1);
  limb(c, [[sx, sy], [k[0], k[1]], [k[2], k[3]]], lw, col);
  if (hoofCol) blob(c, k[2] + 1.5, k[3] + 1, lw * .52, lw * .36, hoofCol, 1.8);
  else blob(c, k[2] + 3, k[3] + 1, lw * .62, lw * .36, pawCol || col, 2);
}

function drawQuadrupedActor(c, st, L, p, sc, emo) {
  const q = L.q, t = st.t, act = p.act || 'idle';
  const sleep = act === 'sleep' || !!p.rot, sit = act === 'sit' || act === 'fish' || act === 'meditate' || act === 'read' || act === 'type' || !!p.seat;
  const walk = act === 'walk' || act === 'sneak' || (abs(p.fR[0] - p.fL[0]) > 4 && act !== 'run' && !sleep);
  const run = act === 'run', jump = act === 'jump' || act === 'cheer' || act === 'shock';
  const { bodyX, bodyY, tilt, lx, ly } = quadHeadPos(L, p, t);
  const spd = run ? 10.5 : act === 'sneak' ? 4.4 : 7, lift = run ? 16 : 9, stride = run ? 22 : walk ? 14 : 0;
  const airY = jump ? min(0, p.y || -8) * .5 : 0;

  c.save();
  if (!st.noShadow) {
    c.fillStyle = 'rgba(24,14,30,.24)'; c.beginPath();
    c.ellipse(0, 2, (q.L + 16) * sc, 8 * sc, 0, 0, 7); c.fill();
  }
  if (st.alpha !== undefined) c.globalAlpha = st.alpha;
  c.scale(sc * st.dir, sc);
  const _prevLxQ = _light.lx;
  _light.lx = _prevLxQ * (st.dir < 0 ? -1 : 1);

  const bx = bodyX, by = bodyY + airY, Llen = q.L, R = q.R;
  const legPos = (isFront, phase) => {
    const sx = bx + (isFront ? Llen * .62 : -Llen * .62), sy = by + R * .35;
    if (sleep) return [sx, sy, bx + (isFront ? Llen * .88 : -Llen * .42), -4, true];
    if (sit) return [sx, sy, isFront ? sx + 5 : bx - Llen * .35, isFront ? -2 : -4, isBackFix(isFront)];
    if (jump) return [sx, sy, sx + (isFront ? 10 : -12), sy + q.H * .68, isBackFix(isFront)];
    const ph = t * spd + phase, dx = sin(ph) * stride + (p.fL[0] + p.fR[0]) * (walk || run ? .15 : 0);
    const dy = -max(0, cos(ph)) * (stride ? lift : 0);
    return [sx, sy, sx + dx, min(-1, dy + (q.hop && walk ? airY : 0)), !isFront];
  };
  function isBackFix(f) { return !f; }

  const farCol = shade(q.legCol || L.skin, -.14), nearCol = q.legCol || L.skin;
  // Diagonal trot on walk ([0, PI] for BL/FR vs [PI, 0] for BR/FL); gallop on run
  const pBL = run ? 0 : 0, pBR = run ? .55 : PI, pFL = run ? PI : PI, pFR = run ? PI + .55 : 0;
  const [rbx, rby, rfx, rfy] = legPos(false, pBR);
  const [fbx, fby, ffx, ffy] = legPos(true, pFR);
  const [lbx, lby, lfx, lfy] = legPos(false, pBL);
  const [kfx, kfy, nfx, nfy] = legPos(true, pFL);

  // Far legs & tail
  drawQuadLeg(c, rbx, rby, rfx, rfy, q.H, q.lw, farCol, q.hoof, L.inner, true);
  drawQuadLeg(c, fbx, fby, ffx, ffy, q.H, q.lw, farCol, q.hoof, L.inner, false);
  drawQuadTail(c, q, L, bx - Llen * .92, by, t, sleep);

  // Torso (rotated cleanly by body tilt)
  c.save(); c.translate(bx, by); c.rotate(tilt);
  if (q.mane) {
    shape(c, q.mane, c => { c.moveTo(Llen * .3, -R * .7); c.quadraticCurveTo(lx - bx - 4, ly - by - 8, lx - bx + 4, ly - by + 6); c.lineTo(Llen * .55, -R * .2); c.closePath(); }, 2);
  }
  limb(c, [[Llen * .52, -R * .25], [lx - bx, ly - by + 6]], max(13, R * .88), L.skin);
  if (q.hump) blob(c, Llen * .46, -R * .92, 13, 12, L.skin);
  if (q.camelHump) shape(c, L.skin, c => { c.moveTo(-18, -R * .5); c.bezierCurveTo(-14, -R * 1.9, 14, -R * 1.9, 18, -R * .5); c.closePath(); });
  shape(c, L.skin, c => c.ellipse(0, 0, Llen, R, 0, 0, 7));
  if (q.belly) {
    c.save(); c.beginPath(); c.ellipse(0, 0, Llen, R, 0, 0, 7); c.clip();
    blob(c, 4, R * .56, Llen * .76, R * .62, q.belly, 0);
    if (q.stripe) {
      c.strokeStyle = q.stripe; c.lineWidth = 4.6; c.lineCap = 'round';
      for (const sx of [-24, -10, 4, 18]) { c.beginPath(); c.moveTo(sx, -R + 1); c.quadraticCurveTo(sx + 4, 0, sx - 2, R * .45); c.stroke(); }
    }
    if (q.spot) {
      for (const [sx, sy, sr] of [[-20, -4, 6], [-4, -8, 7], [14, -2, 6], [-10, 6, 5], [8, 8, 5.5]]) blob(c, sx, sy, sr, sr * .85, q.spot, 0);
    }
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, 0, Llen, R, 0, 0, 7); c.stroke();
  }
  if (q.saddle) {
    c.fillStyle = q.saddle; c.beginPath(); c.ellipse(Llen * .36, -R * .1, R * .58, R * .94, 0, 0, 7); c.fill();
  }
  if (p.prop?.startsWith('wear:')) {
    c.save(); c.translate(-4, -R + 2); c.rotate(-PI / 2.4); drawBackWear(c, p.prop.slice(5), t, 1.05); c.restore();
  }
  c.restore();

  // Near legs
  drawQuadLeg(c, lbx, lby, lfx, lfy, q.H, q.lw, nearCol, q.hoof, L.inner, true);
  drawQuadLeg(c, kfx, kfy, nfx, nfy, q.H, q.lw, nearCol, q.hoof, L.inner, false);

  // Expressive 2D Head (shares exact face(), mouth lip-sync & eyes with human cast)
  c.save(); c.translate(lx, ly); c.rotate(p.head * .6 + (act === 'eat' || act === 'drink' ? .48 : 0));
  if (L.big) { c.translate(0, -4); c.scale(L.big, L.big); }
  head(c, L, { emo, mouth: max(st.mouth || 0, p.chew ? abs(sin(t * 8)) * .25 : 0), viseme: st.viseme, t, closed: p.closed || sleep, strain: p.strain, seed: st.seed || 0 });
  if (p.prop && (p.prop.startsWith('wear:') || p.prop.startsWith('head:'))) drawHeadWearOrLoad(c, p.prop, t);
  if (p.prop?.startsWith('hold:')) held(c, p.prop, [14, 18], [8, 22], t, [6, 8], p);
  c.restore();

  if (p.prop === 'zzz' || sleep) {
    c.save(); c.translate(lx, ly); c.scale(st.dir, 1); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const k = (t * .4 + i / 3) % 1; c.globalAlpha = sin(k * PI); c.font = `700 ${14 + k * 15}px sans-serif`; c.strokeText('Z', 18 + k * 24, -22 - k * 42); c.fillText('Z', 18 + k * 24, -22 - k * 42); }
    c.restore();
  }
  _light.lx = _prevLxQ;
  c.restore();
}

// Draws one actor with feet at (0,0). st: { pose, look, dir, scale, emo, mouth, t, seed, alpha }
export function drawActor(c, st) {
  const L = LOOK[st.look] || LOOK.boy, p = st.pose, W = L.wide || 1, sc = st.scale * L.scale;
  if (L._customSprite) return L._customSprite(c, st);
  const emo = st.emo || p.emo || 'neutral';
  if (L.quadruped) return drawQuadrupedActor(c, st, L, p, sc, emo);
  c.save();
  if (L.glow) {
    c.globalAlpha = (st.alpha ?? 1) * .86;
    const gc = L.glowCol || 'rgba(190,225,255,.5)', gc0 = gc.replace(/[\d.]+\)$/, '0)');
    const g = c.createRadialGradient(0, -110 * sc, 8, 0, -110 * sc, 195 * sc); g.addColorStop(0, gc); g.addColorStop(1, gc0);
    c.fillStyle = g; c.fillRect(-195 * sc, -305 * sc, 390 * sc, 390 * sc);
  } else if (!st.noShadow) {
    const high = p.y < -20;
    const shScale = high ? max(0.32, 1 + p.y / 220) : 1;
    const shAlpha = high ? max(0.08, 0.24 + p.y / 900) : 0.24;
    c.fillStyle = `rgba(24,14,30,${shAlpha.toFixed(3)})`; c.beginPath(); c.ellipse(0, 2, (p.rot ? 90 : (34 + (high ? 0 : p.y * -.1)) * shScale) * sc * W, 8 * sc * (high ? max(0.45, shScale) : 1), 0, 0, 7); c.fill();
  }
  if (!L.glow && st.alpha !== undefined) c.globalAlpha = st.alpha;
  c.scale(sc * st.dir, sc);
  const _prevLxA = _light.lx;
  _light.lx = _prevLxA * (st.dir < 0 ? -1 : 1);
  c.translate(0, p.y);
  if (p.rot) { const k = p.rot / (-PI / 2); c.translate(86 * k, -16 * k); c.rotate(p.rot); }
  const hip = [0, -78 + p.bob], lean = p.lean + (L.stoop || 0), sh = [hip[0] + sin(lean) * 50, hip[1] - cos(lean) * 50];
  const robot = L.head?.startsWith('robot'), legCol = L.shorts || robot ? L.skin : L.pants, armCol = L.sleeve ? L.shirt : L.skin;
  const aL = [sh[0] - 14 * W, sh[1] + 5], aR = [sh[0] + 13 * W, sh[1] + 6];
  const eL = ik(aL[0], aL[1], sh[0] + p.hL[0], sh[1] + p.hL[1], 26, 26, 1), eR = ik(aR[0], aR[1], sh[0] + p.hR[0], sh[1] + p.hR[1], 26, 26, 1);
  const animalTail = { monkey: 6, tiger: 6, beast: L.b?.tail }[L.head];
  if (animalTail) limb(c, [[-8, hip[1]], [-30, hip[1] + 14], [-46, hip[1] - 2 + sin(st.t * 3) * 6], [-50, hip[1] - 26 + sin(st.t * 3) * 10]], animalTail, L.skin);
  if (L.b?.shell) { blob(c, hip[0] - 13, hip[1] - 22, 25, 35, L.b.shell); blob(c, hip[0] - 18, hip[1] - 22, 14, 24, shade(L.b.shell, .16), 1.6); }
  if (L.wings === 'angel') drawAngelWings(c, st, sh, lean);
  if (L._backLayer) L._backLayer(c, st, hip, lean);
  if (p.prop?.startsWith('wear:')) { c.save(); c.translate(hip[0], hip[1]); c.rotate(lean); drawBackWear(c, p.prop.slice(5), st.t, W); c.restore(); }
  // far arm
  const farArm = () => { limb(c, [aL, [eL[0], eL[1]], [eL[2], eL[3]]], 10.5, armCol); if (!L.sleeve && !robot) limb(c, [aL, [lerp(aL[0], eL[0], .55), lerp(aL[1], eL[1], .55)]], 13, L.shirt); drawHandGrip(c, eL[2], eL[3], L.skin, p.holdMode, p.prop); };
  farArm();
  // legs
  if (L.bottom !== 'fade') {
    for (const [f, off] of [[p.fL, -8], [p.fR, 8]]) {
      const k = ik(hip[0] + off * W, hip[1] + 4, f[0], f[1] - 6 + (p.rot ? 0 : -p.y * 0), 37, 37, -1);
      limb(c, [[hip[0] + off * W, hip[1] + 4], [k[0], k[1]], [k[2], k[3]]], 13 * W, legCol);
      if (L.shorts) limb(c, [[hip[0] + off * W, hip[1] + 4], [lerp(hip[0] + off, k[0], .8), lerp(hip[1] + 4, k[1], .8)]], 16 * W, L.pants);
      blob(c, k[2] + 5, k[3] + 1, 11.5, 6, robot ? L.pants : L.hat || L.band ? '#39424c' : L.head && L.head !== 'yak' ? L.skin : '#7a4a30', 2.4);
    }
  }
  if (L.bottom === 'skirt' || L.bottom === 'sarong' || L.bottom === 'fade') {
    const len = L.bottom === 'skirt' ? 36 : 58, spread = L.bottom === 'fade' ? 26 : 18, fx = (p.fL[0] + p.fR[0]) / 2, seated = p.seat ? 1 : min(1, max(0, p.bob / 50)), floor0 = p.seat ? max(p.fL[1], p.fR[1]) : 0;
    const wl = min(p.fL[0], p.fR[0]), wr = max(p.fL[0], p.fR[0]), by = min(-5 + floor0, hip[1] + len);
    shape(c, L.pants, c => {
      c.moveTo(hip[0] - 18 * W, hip[1] - 5); c.lineTo(hip[0] + 18 * W, hip[1] - 5);
      c.quadraticCurveTo(lerp(hip[0] + 21, max(wr, 20) + 14, seated), hip[1] + 8, lerp(max(spread, wr * .8 + 11), wr + 8, seated), lerp(by, -9 + floor0, seated));
      if (L.bottom === 'fade') for (let i = 0; i < 6; i++) c.lineTo(26 - i * 10, by + 14 + (i % 2 ? -10 : 6) + sin(st.t * 3 + i) * 5);
      c.lineTo(min(-spread, wl * .8 - 11), by + (seated > .5 ? 4 : 0)); c.closePath();
    });
    if (L.bottom === 'sarong') { c.strokeStyle = shade(L.pants, .35); c.lineWidth = 2.5; c.beginPath(); c.moveTo(lerp(-spread, wl * .8 - 8, .6) + fx * .1, by - 7); c.lineTo(lerp(spread, wr * .8 + 8, .6), lerp(by - 7, -14 + floor0, seated)); c.stroke(); }
  }
  // torso
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
  shape(c, L.shirt, c => { c.moveTo(-17 * W, 3); c.bezierCurveTo(-21 * W, -20, -22 * W, -42, -13 * W, -53); c.quadraticCurveTo(0, -59, 13 * W, -53); c.bezierCurveTo(21 * W, -42, 19 * W, -20, 17 * W, 3); c.quadraticCurveTo(0, 8, -17 * W, 3); });
  // Sun-aware torso shadow side + subtle opposite rim highlight + natural cloth crease lines
  c.fillStyle = _light.shadeCol;
  c.beginPath();
  if (_light.lx >= 0) {
    c.moveTo(-17 * W, 3); c.bezierCurveTo(-21 * W, -20, -22 * W, -42, -13 * W, -53); c.quadraticCurveTo(-8 * W, -20, -5 * W, 5);
  } else {
    c.moveTo(17 * W, 3); c.bezierCurveTo(21 * W, -20, 20 * W, -42, 13 * W, -53); c.quadraticCurveTo(8 * W, -20, 5 * W, 5);
  }
  c.closePath(); c.fill();
  c.strokeStyle = _light.rimCol; c.lineWidth = 2.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(_light.lx * 13 * W, -48); c.quadraticCurveTo(_light.lx * 18 * W, -26, _light.lx * 15 * W, -4); c.stroke();
  c.strokeStyle = 'rgba(20,12,24,0.12)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(-8 * W, -12); c.quadraticCurveTo(0, -6, 9 * W, -14); c.stroke();
  if (L.vest) {
    shape(c, L.vest, c => { c.moveTo(-16 * W, 1); c.lineTo(-14 * W, -50); c.lineTo(-4, -52); c.lineTo(-4, 2); c.closePath(); });
    shape(c, L.vest, c => { c.moveTo(16 * W, 1); c.lineTo(14 * W, -50); c.lineTo(4, -52); c.lineTo(4, 2); c.closePath(); });
    c.fillStyle = '#fef08a'; for (const y of [-18, -10]) { c.fillRect(-15 * W, y, 11 * W, 3.5); c.fillRect(4, y, 11 * W, 3.5); }
  }
  if (L.jacket) {
    shape(c, L.jacket, c => { c.moveTo(-17 * W, 3); c.lineTo(-15 * W, -51); c.lineTo(-2, -52); c.lineTo(-2, 4); c.closePath(); });
    shape(c, L.jacket, c => { c.moveTo(17 * W, 3); c.lineTo(15 * W, -51); c.lineTo(4, -52); c.lineTo(4, 4); c.closePath(); });
  }
  if (L.tie) { shape(c, L.tie, c => { c.moveTo(0, -52); c.lineTo(6, -52); c.lineTo(8, -22); c.lineTo(3, -15); c.lineTo(-2, -22); c.closePath(); }, 1.5); }
  if (L.scarf) { shape(c, L.scarf, c => { c.moveTo(-11, -52); c.lineTo(3, -44); c.lineTo(14, -52); c.lineTo(11, -40); c.lineTo(3, -34); c.lineTo(-6, -42); c.closePath(); }, 1.6); }
  if (L.collar) {
    shape(c, L.collar, c => { c.moveTo(-15 * W, -51); c.quadraticCurveTo(0, -36, 15 * W, -51); c.quadraticCurveTo(0, -45, -15 * W, -51); c.closePath(); }, 1.8);
    if (L.armor) for (const q of [-1, 1]) shape(c, L.armor, c => { c.moveTo(q * 11 * W, -54); c.quadraticCurveTo(q * 24 * W, -64, q * 25 * W, -40); c.quadraticCurveTo(q * 16 * W, -40, q * 11 * W, -48); c.closePath(); }, 2);
  }
  if (robot) {
    const led = L.botLed || '#7df4e6';
    if (L.botBadge === 'core') {
      shape(c, '#202630', c => c.roundRect(-13, -42, 30, 24, 5), 2);
      blob(c, 2, -30, 8 + sin(st.t * 8) * 1.2, 8 + sin(st.t * 8) * 1.2, led, 1.8);
    } else if (L.botBadge === 'neon') {
      c.strokeStyle = led; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-10, -42); c.lineTo(2, -30); c.lineTo(14, -42); c.moveTo(2, -30); c.lineTo(2, -12); c.stroke();
      blob(c, 2, -30, 4.5, 4.5, led, 0);
    } else if (L.botBadge === 'gold') {
      shape(c, '#f5cf64', c => { c.moveTo(-12, -46); c.lineTo(14, -46); c.lineTo(2, -20); c.closePath(); }, 2);
      blob(c, 2, -36, 4.5, 4.5, led, 1.5);
    } else {
      shape(c, '#24404f', c => c.roundRect(-8, -38, 23, 18, 4), 2);
      c.fillStyle = led; for (let i = 0; i < 4; i++) c.fillRect(-5 + i * 5, -24 - abs(sin(st.t * 5 + i)) * 10, 3, abs(sin(st.t * 5 + i)) * 10 + 1);
    }
  } else if (!L.krama && !L.head && !L.collar) { c.strokeStyle = shade(L.shirt, -.3); c.lineWidth = 2; c.beginPath(); c.moveTo(-3, -55); c.quadraticCurveTo(5, -45, 12, -54); c.stroke(); }
  c.restore();
  if (L.scope) { c.save(); c.translate(hip[0], hip[1]); c.rotate(lean); c.strokeStyle = '#37414d'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-9, -53); c.quadraticCurveTo(-4, -30, 5, -30); c.quadraticCurveTo(13, -34, 12, -53); c.stroke(); blob(c, 5, -26, 4.5, 4.5, '#b9c7d1', 1.8); c.restore(); }
  if (L._frontLayer) L._frontLayer(c, st, hip, lean);
  if (p.prop?.startsWith('wear:')) { c.save(); c.translate(hip[0], hip[1]); c.rotate(lean); drawFrontWear(c, p.prop.slice(5), L, st.t, W); c.restore(); }
  if (p.prop?.startsWith('shoulder:')) drawShoulderLoad(c, p.prop.slice(9), sh, st.t);
  // neck and head (with subtle cast shadow under chin for grounded facial volume)
  const hc = [sh[0] + sin(lean + p.head) * 33, sh[1] - cos(lean + p.head) * 33];
  if (!robot) {
    limb(c, [[sh[0], sh[1] + 2], [lerp(sh[0], hc[0], .5), lerp(sh[1], hc[1], .5)]], 11, L.skin);
    c.fillStyle = 'rgba(46,20,22,0.22)';
    c.beginPath(); c.ellipse(lerp(sh[0], hc[0], .62), lerp(sh[1], hc[1], .62), 6.2, 3.2, lean * 0.4, 0, PI * 2); c.fill();
  } else limb(c, [[sh[0], sh[1]], [hc[0], hc[1] + 20]], 7, L.pants);
  c.save(); c.translate(hc[0], hc[1]); c.rotate((lean * .35 + p.head)); if (L.big) { c.translate(0, -6); c.scale(L.big, L.big); }
  head(c, L, { emo, mouth: max(st.mouth || 0, p.chew ? abs(sin(st.t * 8)) * .25 : 0), viseme: st.viseme, t: st.t, closed: p.closed, strain: p.strain, seed: st.seed || 0 });
  if (L._headLayer) L._headLayer(c, st);
  if (p.prop && (p.prop.startsWith('wear:') || p.prop.startsWith('head:'))) drawHeadWearOrLoad(c, p.prop, st.t);
  c.restore();
  if (L.krama) { // checked scarf
    c.save(); c.translate(sh[0], sh[1] - 3); c.rotate(lean);
    shape(c, L.krama, c => { c.moveTo(-18, 0); c.quadraticCurveTo(1, -11, 19, -1); c.quadraticCurveTo(21, 9, 14, 11); c.quadraticCurveTo(0, 5, -15, 11); c.closePath(); });
    shape(c, L.krama, c => { c.moveTo(6, 6); c.lineTo(17, 6); c.lineTo(19 + sin(st.t * 2) * 2, 33); c.lineTo(7 + sin(st.t * 2) * 2, 34); c.closePath(); });
    c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 1.6; for (const q of [-10, -3, 5, 12]) { c.beginPath(); c.moveTo(q, -6); c.lineTo(q + 1, 8); c.stroke(); } for (const q of [13, 20, 27]) { c.beginPath(); c.moveTo(7, q); c.lineTo(18, q); c.stroke(); }
    c.restore();
  }
  const R = [eR[2], eR[3]], Lh = [eL[2], eL[3]];
  if (p.prop && p.prop !== 'zzz') held(c, p.prop, R, Lh, st.t, sh, p);
  limb(c, [aR, [eR[0], eR[1]], R], 10.5, robot ? L.skin : armCol);
  if (!L.sleeve && !robot) limb(c, [aR, [lerp(aR[0], eR[0], .55), lerp(aR[1], eR[1], .55)]], 13, L.shirt);
  drawHandGrip(c, R[0], R[1], L.skin, p.holdMode, p.prop);
  if (p.prop === 'zzz') {
    c.save(); c.translate(hc[0], hc[1]); c.rotate(-p.rot); c.scale(st.dir, 1); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const k = (st.t * .4 + i / 3) % 1; c.globalAlpha = sin(k * PI); c.font = `700 ${14 + k * 16}px sans-serif`; c.strokeText('Z', 18 + k * 26, -24 - k * 48); c.fillText('Z', 18 + k * 26, -24 - k * 48); }
    c.restore();
  }
  _light.lx = _prevLxA;
  c.restore();
}
export { blob, shape, limb, INK, shade };
