// Retention & Realism Plus Module:
//   #48 Cold-Open Teaser (1.5-2.1s high-impact hook flash right before the Title Card!)
//   #49 Scene-Aware Wardrobe (keeps exact face/hair/skin/gender from char-lock while adapting outfits to sleep/work/rain/school/hospital/festival!)
// Strictly additive, snapshot-stacked (try/finally safe), zero edits to core stage.js / rig.js / app.js.
import { Stage } from './stage.js';
import { LOOK } from './rig.js';
import { cinemaConfig } from './cinema-config.js';
import { INDOOR } from './places.js';

const { min, max, sin } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

const KEEP_UNIFORM_OR_NONHUMAN = new Set([
  'monk', 'angel', 'angelf', 'yak', 'yakf', 'ghost', 'king', 'prince', 'princess',
  'robot', 'robot_mech', 'robot_nano', 'robot_cyber', 'robot_gold',
]);

// ---------- #48 Cold-Open Teaser ----------
const TEASER_RE = /[!！]|ស្រាប់តែ|ប្រយ័ត្ន|ភ្ញាក់ផ្អើល|ហា៎|អុញ|ហេតុអ្វី|តើ|កុំ|អាថ៌កំបាំង|ជោគជ័យ|បាត់|ខូច|គ្រោះថ្នាក់|shock|suddenly|wait|secret|danger/i;

export function pickTeaserMoment(tl) {
  const scenes = (tl?.segs || []).filter(s => s?.scene && s.beats?.length);
  if (!scenes.length) return null;
  let best = null;
  let bestScore = -1;
  for (let si = 0; si < scenes.length; si++) {
    const sg = scenes[si];
    for (const b of sg.beats) {
      if (b.who === '-' || !b.km && !b.en) continue;
      const txt = `${b.km || ''} ${b.en || ''}`;
      let score = 0;
      if (si > 0) score += 2.5; // prefer previewing something exciting from later in the video!
      if (sg.mood === 'tense') score += 4;
      else if (sg.mood === 'funny' || sg.mood === 'epic') score += 2.5;
      if (TEASER_RE.test(txt)) score += 3.5;
      if (/\?/.test(txt)) score += 2.0;
      if (b.acts?.some(a => ['shock', 'scared', 'angry', 'laugh', 'cheer'].includes(a.action) || ['surprised', 'scared', 'angry'].includes(a.emo))) score += 3.0;
      if (txt.length >= 16 && txt.length <= 95) score += 1.5;
      if (score > bestScore) {
        bestScore = score;
        best = { sg, beat: b, t: (b.v0 ?? b.t0 ?? sg.t0) + 0.35 };
      }
    }
  }
  return best || { sg: scenes[0], beat: scenes[0].beats[0], t: scenes[0].t0 + 0.5 };
}

function rrect(c, x, y, w, h, r) {
  const rr = min(r, max(0, w / 2), max(0, h / 2));
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, rr);
  else {
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y); c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr); c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h); c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr); c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }
}

function truncGraphemes(str, maxLen = 52) {
  const s = String(str || '').trim();
  if (s.length <= maxLen) return s;
  try {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const segs = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(x => x.segment);
      if (segs.length <= maxLen) return s;
      return segs.slice(0, maxLen - 1).join('').trim() + '…';
    }
  } catch { /* fallback below */ }
  return s.slice(0, maxLen - 1).trim() + '…';
}

// Draws a crisp 2.0s Cold-Open Teaser flash inside the opening of the Title Card (zero audio/timeline drift!)
export function drawColdOpenTeaser(stage, c, tl, sg, t) {
  const lt = max(0, t - sg.t0);
  const TEASER_DUR = 2.05;
  if (lt >= TEASER_DUR) return false;
  const pick = pickTeaserMoment(tl);
  if (!pick?.sg?.scene) return false;

  const { W, H } = stage;
  const u = min(W, H) / 720;
  const tall = H > W * 1.2;
  const zoomPunch = 1.04 + 0.08 * ease(lt / TEASER_DUR);
  const fadeOut = lt > TEASER_DUR - 0.3 ? ease((TEASER_DUR - lt) / 0.3) : 1;

  c.save();
  c.translate(W / 2, H / 2);
  c.scale(zoomPunch, zoomPunch);
  c.translate(-W / 2, -H / 2);
  const pickT = clamp(pick.t + lt * 0.15, pick.sg.t0 ?? 0, max(pick.sg.t0 ?? 0, (pick.sg.t1 ?? (pick.t + 1)) - 0.05));
  stage.drawScene(pick.sg, pickT, tl, { plain: true, wide: false });
  c.restore();

  c.save();
  c.globalAlpha = fadeOut;
  // Subtle dramatic cinematic bars + bottom scrim for crisp readability
  const bar = max(18 * u, H * (tall ? 0.035 : 0.05));
  c.fillStyle = 'rgba(12, 8, 20, 0.85)';
  c.fillRect(0, 0, W, bar);
  c.fillRect(0, H - bar, W, bar);
  const g = c.createLinearGradient(0, H * 0.56, 0, H);
  g.addColorStop(0, 'rgba(12,8,20,0)');
  g.addColorStop(1, 'rgba(12,8,20,0.82)');
  c.fillStyle = g;
  c.fillRect(0, H * 0.56, W, H * 0.44);

  // Top flash badge
  const badgeTxt = tl.lang === 'en' ? '⚡ COMING UP...' : '⚡ ឈុតក្តៅបន្តិចទៀត...';
  const bpx = (tall ? 20 : 18) * u;
  c.font = stage.font(bpx, 700);
  const bw = min(W * 0.72, c.measureText(badgeTxt).width + 36 * u);
  const bh = bpx * 1.85;
  const by = bar + 24 * u;
  c.fillStyle = '#dc2626';
  c.strokeStyle = '#fef08a';
  c.lineWidth = max(2, 2.4 * u);
  rrect(c, (W - bw) / 2, by, bw, bh, 999);
  c.fill(); c.stroke();
  c.fillStyle = '#fff';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(badgeTxt, W / 2, by + bh / 2 + 1 * u);

  // Teaser quote line
  const rawLine = String(tl.lang === 'en' ? (pick.beat.en || pick.beat.km) : (pick.beat.km || pick.beat.en)).trim();
  const shortLine = truncGraphemes(rawLine, 52);
  const qpx = (tall ? 31 : 28) * u;
  c.font = stage.font(qpx, 700);
  stage.fit(shortLine, W * 0.88);
  stage.outline(shortLine, W / 2, H * (tall ? 0.82 : 0.86), qpx, '#ffe94d', '#17101c');
  // Subtle opening white flash pulse
  if (lt < 0.16) {
    c.fillStyle = `rgba(255,255,255,${(1 - lt / 0.16) * 0.55})`;
    c.fillRect(0, 0, W, H);
  }
  c.restore();
  return true;
}

// ---------- #49 Scene-Aware Wardrobe (Snapshot-Stacked, Non-Destructive) ----------
export function computeWardrobeOverride(lookKey, L, scene) {
  if (!L || !scene || L._customSprite || L.head || L.quadruped) return null;
  if (KEEP_UNIFORM_OR_NONHUMAN.has(lookKey)) return null;
  const occ = L._occupation || '';
  if (['monk', 'angel', 'yak', 'royal', 'doctor', 'police', 'chef'].includes(occ)) return null;

  const place = scene.place || '';
  const time = scene.time || 'day';
  const weather = scene.weather || 'clear';
  const isF = L._gender === 'f' || ['girl', 'girl2', 'kidf', 'sportyf', 'woman', 'woman2', 'mother', 'grandma', 'grandma2', 'officef', 'teacher', 'singer'].includes(lookKey);
  const isYoungOrChild = ['kid', 'kidf', 'boy', 'girl', 'girl2'].includes(lookKey) || L._ageTier === 'child' || L._ageTier === 'young';

  // 1. Sleepwear at night in bedroom
  if (place === 'bedroom' && time === 'night') {
    return {
      shirt: isF ? '#f9a8d4' : '#93c5fd',
      pants: isF ? '#fbcfe8' : '#bfdbfe',
      sleeve: 1,
      hat: '',
      vest: '',
      jacket: '',
      tie: '',
      scope: 0,
    };
  }
  // 2. Construction site safety gear
  if (place === 'construction' && !['kid', 'kidf'].includes(lookKey) && L._ageTier !== 'child') {
    return {
      vest: '#f59e0b',
      hat: 'hardhat',
      sleeve: 1,
    };
  }
  // 3. School / Classroom crisp uniform for kids & youth
  if ((place === 'classroom' || place === 'school') && isYoungOrChild && !['teacher'].includes(lookKey) && occ !== 'teacher') {
    return {
      shirt: '#f8fafc',
      pants: '#1e3a5f',
      bottom: isF ? 'skirt' : '',
      shorts: isF ? 0 : (lookKey === 'kid' || L._ageTier === 'child' ? 1 : 0),
      hat: '',
      vest: '',
    };
  }
  // 4. Outdoor rain/storm protective jacket tint
  if ((weather === 'rain' || weather === 'storm') && !INDOOR.has(place)) {
    return {
      jacket: isF ? '#38bdf8' : '#2563eb',
      sleeve: 1,
    };
  }
  // 5. Festive / Palace warm gold collar accent
  if (place === 'festival' || place === 'palace' || place === 'palace_hall') {
    return {
      collar: '#f5cf64',
    };
  }
  return null;
}

let wardrobeInstalled = false;
export function installSceneWardrobeHook() {
  if (wardrobeInstalled) return;
  wardrobeInstalled = true;

  const prevBefore = Stage.prototype._beforeActor;
  const prevAfter = Stage.prototype._afterActor;
  const stack = [];

  Stage.prototype._beforeActor = function (c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
    let snap = null;
    if (cinemaConfig.enabled && cinemaConfig.sceneWardrobe && look && LOOK[look] && ctxInfo?.scene && !ctxInfo?.inRide) {
      const L = LOOK[look];
      const ov = computeWardrobeOverride(look, L, ctxInfo.scene);
      if (ov) {
        snap = { look, saved: {} };
        for (const [k, v] of Object.entries(ov)) {
          snap.saved[k] = Object.hasOwn(L, k) ? L[k] : undefined;
          L[k] = v;
        }
      }
    }
    stack.push(snap);
    if (prevBefore) prevBefore.call(this, c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
  };

  Stage.prototype._afterActor = function (c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
    try {
      if (prevAfter) prevAfter.call(this, c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
    } finally {
      const snap = stack.pop();
      if (snap && LOOK[snap.look]) {
        const L = LOOK[snap.look];
        for (const [k, v] of Object.entries(snap.saved)) {
          if (v === undefined) delete L[k]; else L[k] = v;
        }
      }
    }
  };
}
