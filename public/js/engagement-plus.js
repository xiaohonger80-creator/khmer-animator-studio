// 4 Delightful Engagement & Viral Reels Polish Features (Features #44-#47):
//   #44 Speaker Spotlight Halo (softly dims backdrop around the active speaker in multi-character scenes)
//   #45 Floating Reaction Burst (❤️/😂/👏/✨ rising gently on right edge during happy/funny/touching moments)
//   #46 Dynamic Scene Number Pill (crisp animated Khmer scene badge e.g. ឈុត ១ at each scene opening)
//   #47 Smart Ending Engagement CTA Pill (gentle animated Like/Follow reminder in final 5s of the last scene)
// Purely additive, Eco-throttled, zero mutations to core engine files.
import { cinemaConfig } from './cinema-config.js';
import { claimOverlaySlot } from './overlay-slots.js';

const { sin, min, max, floor, PI } = Math;
const TAU = PI * 2;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);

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

// #44 Gentle Speaker Spotlight Halo in multi-character scenes
export function drawSpeakerSpotlight(c, frame) {
  if (!cinemaConfig.speakerSpotlight) return;
  const { beat, heads, W, H, zoom = 1, cx = W / 2, cy = H / 2, S } = frame;
  const role = beat?.who;
  if (!role || role === 'n' || role === '-' || !heads) return;
  const count = Object.keys(heads).length;
  if (count < 2) return;
  const h = heads[role];
  if (!h) return;
  const sx = W / 2 + (h.x - cx) * zoom;
  const sy = H / 2 + (h.y - cy) * zoom;
  const u = S?.u || min(W, H) / 720;
  const innerR = max(72 * u, (h.r || 32 * u) * zoom * 3.1);
  const outerR = max(W, H) * 0.72;

  c.save();
  const g = c.createRadialGradient(sx, sy + 20 * u, innerR * 0.55, sx, sy + 20 * u, outerR);
  g.addColorStop(0, 'rgba(255, 245, 200, 0.08)');
  g.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, 'rgba(10, 8, 18, 0.22)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();
}

// #45 Subtle Floating Reaction Hearts / Laughs / Sparkles (right edge, never covers faces or subtitles)
const REACT_RULES = [
  [/ស្រឡាញ់|អរគុណ|កក់ក្តៅ|សប្បាយចិត្ត|មេរៀន|love|thank|warm|proud/i, ['❤️', '💛', '✨']],
  [/សើច|ហាហា|កំប្លែង|សប្បាយ|haha|laugh|funny/i, ['😂', '😄', '✨']],
  [/ជោគជ័យ|ឈ្នះ|អស្ចារ្យ|ល្អណាស់|ពូកែ|great|win|success|clap/i, ['👏', '🎉', '✨']],
];

export function drawReactionBurst(c, frame, eco = false) {
  if (!cinemaConfig.reactionBurst) return;
  const { sg, beat, W, H, S, t } = frame;
  if (!beat || !sg?.scene) return;
  const txt = `${beat.km || ''} ${beat.en || ''}`;
  let icons = null;
  for (const [re, set] of REACT_RULES) {
    if (re.test(txt)) { icons = set; break; }
  }
  if (!icons && sg.mood === 'happy') icons = ['✨', '💛'];
  if (!icons) return;

  const age = max(0, t - (beat.v0 ?? beat.t0 ?? 0));
  if (age > 4.2) return;
  const u = S?.u || min(W, H) / 720;
  const count = eco ? 3 : 5;
  const baseX = W * 0.90;

  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let i = 0; i < count; i++) {
    const start = i * 0.36;
    const p = (age - start) / 2.2;
    if (p <= 0 || p >= 1) continue;
    const x = baseX + sin(p * TAU * 1.1 + i * 1.7) * 18 * u - (i % 2) * 12 * u;
    const y = H * 0.72 - p * H * 0.36;
    const alpha = sin(p * PI) * 0.78;
    const sz = (19 + (i % 3) * 4) * u * (0.8 + 0.3 * ease(p * 3));
    c.globalAlpha = alpha;
    c.font = `${sz}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    c.fillText(icons[i % icons.length], x, y);
  }
  c.restore();
}

// #46 Dynamic Scene Number Pill (top-left opening cue, avoids chapter cards)
export function drawSceneNumberPill(stage, c, frame) {
  if (!cinemaConfig.sceneNumberPill) return;
  const { sg, W, H, S, t } = frame;
  if (!sg?.scene || sg.newChapter) return;
  const lt = max(0, t - sg.t0);
  if (lt < 0.18 || lt > 2.65) return;
  const k = ease((lt - 0.18) / 0.25) * ease((2.65 - lt) / 0.32);
  if (k <= 0.02) return;

  const u = S?.u || min(W, H) / 720;
  const tall = H > W * 1.2;
  const num = (sg.index ?? 0) + 1;
  const label = `ឈុត ${kmNum(num)}`;
  const px = (tall ? 18 : 16) * u;
  const x = 22 * u - (1 - k) * 32 * u;
  const y = tall ? H * 0.055 : H * 0.05;

  c.save();
  c.globalAlpha = k;
  c.font = stage.font(px, 700);
  const w = c.measureText(label).width + 30 * u;
  const h = px * 1.7;
  c.fillStyle = 'rgba(18, 13, 28, 0.80)';
  c.strokeStyle = 'rgba(243, 201, 75, 0.88)';
  c.lineWidth = max(1.5, 2 * u);
  rrect(c, x, y, w, h, 999);
  c.fill(); c.stroke();
  c.fillStyle = '#fde68a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, x + w / 2, y + h / 2 + 1 * u);
  c.restore();
}

// #47 Smart Animated Ending Engagement CTA Pill (final 5s of the last scene before End card)
export function drawEngagementCta(stage, c, frame) {
  if (!cinemaConfig.engagementCta) return;
  const { sg, tl, W, H, S, t } = frame;
  if (!sg?.scene || !tl?.segs?.length) return;
  const lastSceneSeg = [...tl.segs].reverse().find(s => s?.scene);
  if (sg !== lastSceneSeg) return;
  const rem = sg.t1 - t;
  if (rem > 5.2 || rem <= 0.15) return;
  if (!claimOverlaySlot('upper-center', 'ctaPill', 90)) return;

  const age = 5.2 - rem;
  const k = ease(age / 0.35) * ease(rem / 0.4);
  const pulse = 1 + sin(age * 6.5) * 0.032;
  const u = S?.u || min(W, H) / 720;
  const tall = H > W * 1.2;
  const txt = tl.lang === 'en' ? '❤️ Like · 🔔 Follow for Part 2!' : '❤️ ចុច Like · 🔔 តាមដានភាគបន្ទាប់!';
  const px = (tall ? 19 : 17) * u;

  c.save();
  c.font = stage.font(px, 700);
  const w = min(W * 0.86, c.measureText(txt).width + 38 * u);
  const h = px * 2.0;
  const cx = W / 2;
  const cy = tall ? H * 0.165 : H * 0.14;
  c.globalAlpha = k;
  c.translate(cx, cy);
  c.scale(pulse, pulse);
  c.fillStyle = 'rgba(20, 12, 30, 0.88)';
  c.strokeStyle = '#facc15';
  c.lineWidth = max(2, 2.4 * u);
  rrect(c, -w / 2, -h / 2, w, h, 999);
  c.fill(); c.stroke();
  c.fillStyle = '#fff8dc';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(txt, 0, 1 * u);
  c.restore();
}
