// Viral Boost 4 High-Retention FX (#50-#53 — Brings total Cinema & Viral Polish suite to 53 features!).
// Engineered strictly with pure vector/gradient draws (ZERO shadowBlur) so Export stays ultra-fast & lightweight.

import { claimOverlaySlot } from './overlay-slots.js';

const { sin, min, max, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const easeOutBack = k => {
  k = clamp(k, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};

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

// ---------- #51 Viral Keyword Trigger Matcher ----------
const KEYWORD_RULES = [
  { key: 'secret',  re: /អាថ៌កំបាំង|សម្ងាត់|លាក់បាំង|រឿងពិត|\bsecret\b|\bhidden\b/i, km: '🤫 អាថ៌កំបាំង!', en: '🤫 SECRET!',    bg: '#4c1d95', bd: '#c4b5fd', fg: '#f5f3ff' },
  { key: 'danger',  re: /ប្រយ័ត្ន|គ្រោះថ្នាក់|ហាមដាច់ខាត|រន្ធត់|\bwarning\b|\bdanger\b|\bcareful\b/i, km: '⚠️ ប្រយ័ត្ន!', en: '⚠️ WARNING!',   bg: '#991b1b', bd: '#fca5a5', fg: '#fef2f2' },
  { key: 'money',   re: /លុយ|ប្រាក់|មាស|រៀល|ដុល្លារ|ចំណូល|កម្រៃ|[$៛]|\bmoney\b|\bgold\b|\bincome\b/i, km: '💰 ចំណុចប្រាក់!', en: '💰 MONEY TIP!', bg: '#713f12', bd: '#fde047', fg: '#fef9c3' },
  { key: 'tip',     re: /គន្លឹះ|សំខាន់|វិធី|ដំណោះស្រាយ|មេរៀន|\btip\b|\blesson\b|\btrick\b|\bimportant\b/i, km: '💡 គន្លឹះសំខាន់!', en: '💡 KEY TIP!',   bg: '#0c4a6e', bd: '#7dd3fc', fg: '#f0f9ff' },
  { key: 'success', re: /ជោគជ័យ|ឈ្នះ|រង្វាន់|ពាន|សម្រេច|\bsuccess\b|\bwin\b|\bwinner\b|\bprize\b/i, km: '🏆 ជោគជ័យ!', en: '🏆 SUCCESS!',   bg: '#14532d', bd: '#86efac', fg: '#f0fdf4' },
  { key: 'heart',   re: /កតញ្ញូ|ស្រឡាញ់|ម្តាយ|ម្ដាយ|ឪពុក|ឳពុក|\blove\b|\bgratitude\b/i, km: '❤️ រំជួលចិត្ត!', en: '❤️ HEARTFELT',  bg: '#881337', bd: '#fda4af', fg: '#fff1f2' },
  { key: 'why',     re: /ហេតុអ្វី|ម៉េចបាន|\bwhy\b|\?/i, km: '❓ ហេតុអ្វី?', en: '❓ WHY?',       bg: '#312e81', bd: '#a5b4fc', fg: '#eef2ff' },
];

export function matchViralKeyword(beat, lang = 'km') {
  if (!beat || beat.who === '-') return null;
  const txt = `${beat.km || ''} ${beat.en || ''}`.trim();
  if (txt.length < 4) return null;
  for (const rule of KEYWORD_RULES) {
    if (rule.re.test(txt)) {
      return { key: rule.key, label: lang === 'en' ? rule.en : rule.km, bg: rule.bg, bd: rule.bd, fg: rule.fg };
    }
  }
  return null;
}

// ---------- #50 Cinematic Letterbox Scope & Anamorphic Light Streak ----------
export function drawAnamorphicScope(c, frame, eco = false) {
  const { sg, W, H, t } = frame;
  if (!sg?.scene) return;
  const dramatic = sg.mood === 'epic' || sg.mood === 'tense' || sg.mood === 'sad';
  if (!dramatic) return;

  const lt = max(0, t - sg.t0);
  const rem = max(0, sg.t1 - t);
  const k = clamp(ease(lt / 0.55) * ease(rem / 0.45), 0, 1);
  if (k <= 0.01) return;

  const tall = H > W * 1.2;
  const barH = H * (tall ? 0.032 : 0.052) * k;

  c.save();
  // Clean matte cinema bars
  c.fillStyle = 'rgba(10, 8, 16, 0.88)';
  c.fillRect(0, 0, W, barH);
  c.fillRect(0, H - barH, W, barH);

  // Subtle horizontal anamorphic lens flare sweep on scene reveal (first 1.1s, skipped in Eco)
  if (!eco && lt < 1.1 && (sg.mood === 'epic' || sg.mood === 'tense')) {
    const p = lt / 1.1;
    const sweepX = -W * 0.35 + p * W * 1.7;
    const alpha = sin(p * PI) * 0.24;
    const fg = c.createLinearGradient(sweepX - W * 0.26, 0, sweepX + W * 0.26, 0);
    const tint = sg.mood === 'tense' ? '56, 189, 248' : '253, 224, 71';
    fg.addColorStop(0, `rgba(${tint}, 0)`);
    fg.addColorStop(0.5, `rgba(${tint}, ${alpha})`);
    fg.addColorStop(1, `rgba(${tint}, 0)`);
    c.fillStyle = fg;
    c.fillRect(0, H * 0.14, W, max(4, H * 0.018));
    c.fillStyle = `rgba(255, 255, 255, ${alpha * 0.55})`;
    c.fillRect(sweepX - W * 0.12, H * 0.146, W * 0.24, max(2, H * 0.005));
  }
  c.restore();
}

// ---------- #51 Floating Viral Keyword Pop-Badges ----------
export function drawViralKeywordPop(stage, c, frame) {
  const { sg, W, H, S, t, tl } = frame;
  const beats = sg?.beats;
  if (!beats?.length) return;
  const bi = beats.findIndex(b => t < b.t1);
  if (bi < 0) return;
  const b = beats[bi];
  const lang = tl?.lang === 'en' ? 'en' : 'km';
  const hit = matchViralKeyword(b, lang);
  if (!hit) return;

  const bt = max(0, t - (b.v0 ?? b.t0 ?? 0));
  const dur = max(1.1, min(2.4, (b.v1 ?? b.t1) - (b.v0 ?? b.t0 ?? 0)));
  if (bt < 0 || bt > dur) return;

  const u = S?.u || min(W, H) / 720;
  const tall = H > W * 1.2;
  const enter = easeOutBack(bt / 0.26);
  const exit = ease((dur - bt) / 0.28);
  const alpha = clamp(ease(bt / 0.12) * exit, 0, 1);
  if (alpha <= 0.02) return;

  const prefRight = (bi % 2) === 1;
  const prefSlot = prefRight ? 'top-right' : 'top-left';
  const altSlot = prefRight ? 'top-left' : 'top-right';
  let onRight = prefRight;
  if (claimOverlaySlot(prefSlot, 'keywordPop', 55)) {
    onRight = prefRight;
  } else if (claimOverlaySlot(altSlot, 'keywordPop', 55)) {
    onRight = !prefRight;
  } else {
    return;
  }

  const px = (tall ? 20 : 18) * u;
  c.save();
  c.font = stage.font(px, 700);
  const padX = 16 * u;
  const tw = min(W * 0.44, c.measureText(hit.label).width + padX * 2);
  const bh = px * 1.72;
  const cx = onRight ? W - W * (tall ? 0.06 : 0.045) - tw / 2 : W * (tall ? 0.06 : 0.045) + tw / 2;
  const cy = H * (tall ? 0.21 : 0.19) + sin(bt * 5) * 2.5 * u;
  const scale = clamp(0.72 + 0.28 * enter, 0.72, 1.08);

  c.globalAlpha = alpha;
  c.translate(cx, cy);
  c.scale(scale, scale);
  c.rotate(onRight ? 0.035 : -0.035);

  // Crisp flat dark offset shadow (zero Gaussian shadowBlur!)
  c.fillStyle = 'rgba(0, 0, 0, 0.36)';
  rrect(c, -tw / 2 + 3 * u, -bh / 2 + 4 * u, tw, bh, 999);
  c.fill();

  c.fillStyle = hit.bg;
  c.strokeStyle = hit.bd;
  c.lineWidth = 2.6 * u;
  rrect(c, -tw / 2, -bh / 2, tw, bh, 999);
  c.fill();
  c.stroke();

  c.fillStyle = hit.fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(hit.label, 0, 1 * u);
  c.restore();
}

// ---------- #52 Watch Momentum Spark & Milestone Burst (25% / 50% / 75%) ----------
export function drawWatchMomentum(stage, c, frame, eco = false) {
  const { W, H, S, tl, t } = frame;
  if (!tl?.dur || tl.dur < 10) return;
  const u = S?.u || min(W, H) / 720;
  const frac = clamp(t / tl.dur, 0, 1);
  const barY = max(2, 4 * u);
  const tipX = W * frac;

  c.save();
  // Leading spark dot riding the top progress bar
  const r = (eco ? 4 : 5.5) * u;
  c.fillStyle = 'rgba(253, 224, 71, 0.38)';
  c.beginPath();
  c.arc(tipX, barY, r * 2.1, 0, PI * 2);
  c.fill();
  c.fillStyle = '#fff9c4';
  c.beginPath();
  c.arc(tipX, barY, r * 0.85, 0, PI * 2);
  c.fill();

  // Milestone mini badge (skipped in Eco mode)
  if (!eco) {
    const en = tl?.lang === 'en';
    const marks = [
      { at: 0.25, label: en ? '🔥 Keep Watching!' : '🔥 បន្តមើលទៀត!' },
      { at: 0.50, label: en ? '⚡ Halfway There!' : '⚡ ដល់ពាក់កណ្តាល!' },
      { at: 0.75, label: en ? '⭐ Climax Next!' : '⭐ ជិតដល់ចំណុចកំពូល!' },
    ];
    for (const m of marks) {
      const mTime = tl.dur * m.at;
      const dt = t - mTime;
      if (dt >= 0 && dt <= 1.35) {
        const a = clamp(ease(dt / 0.16) * ease((1.35 - dt) / 0.32), 0, 1);
        const px = 14 * u;
        c.font = stage.font(px, 700);
        const bw = c.measureText(m.label).width + 24 * u;
        const bh = px * 1.7;
        const bx = clamp(tipX - bw / 2, 10 * u, W - bw - 10 * u);
        const by = 14 * u + (1 - easeOutBack(dt / 0.24)) * -8 * u;
        c.globalAlpha = a;
        c.fillStyle = 'rgba(20, 12, 30, 0.88)';
        c.strokeStyle = '#facc15';
        c.lineWidth = 2 * u;
        rrect(c, bx, by, bw, bh, 999);
        c.fill();
        c.stroke();
        c.fillStyle = '#fef08a';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(m.label, bx + bw / 2, by + bh / 2 + 1 * u);
        break;
      }
    }
  }
  c.restore();
}

// ---------- #53 Opening & Chapter Impact Flash ----------
export function drawHookFlashFrame(c, frame) {
  const { sg, W, H, t } = frame;
  if (!sg?.scene) return;
  const lt = max(0, t - sg.t0);
  const isFirst = sg.index === 0;
  const isChapter = Boolean(sg.newChapter);
  if ((!isFirst && !isChapter) || lt >= 0.42) return;

  const p = lt / 0.42;
  const alpha = (isFirst ? 0.55 : 0.32) * Math.pow(1 - p, 2);
  if (alpha <= 0.01) return;

  c.save();
  const g = c.createRadialGradient(W / 2, H * 0.45, min(W, H) * 0.08, W / 2, H * 0.45, max(W, H) * 0.72);
  g.addColorStop(0, `rgba(255, 250, 220, ${alpha})`);
  g.addColorStop(1, `rgba(253, 224, 71, ${alpha * 0.35})`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();
}
