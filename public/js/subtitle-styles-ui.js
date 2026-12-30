// Subtitle Style Presets (`Khmer Gold`, `TikTok Box`, `Minimal`, `Comic Bubble`) & TikTok/Reels Safe-Margin Slider.
// Shared cleanly by Stage live preview, MP4 export, and Setup Panel UI.
const KEY = 'kas_subtitle_style_v1';

export const SUBTITLE_PRESETS = {
  classic: { km: 'ខ្មែរមាស (Classic)',   desc: 'អក្សរខ្មែរមានស៊ុមខ្មៅក្រាស់' },
  tiktok:  { km: 'TikTok Box (ប្រអប់)',  desc: 'ប្រអប់ខ្មៅថ្លាមូល អានច្បាស់លើគ្រប់ឈុត' },
  minimal: { km: 'Minimal (ភាពយន្ត)',    desc: 'អក្សរស្អាត ស៊ុមស្តើង បែបកុន' },
  comic:   { km: 'Comic Bubble (កំប្លែង)', desc: 'ផ្ទាំងស៊ុមតុក្កតាពណ៌លឿង/ស' },
};

const DEFAULTS = { preset: 'classic', safeMarginPct: 0 };
let memPrefs = null;

export function getSubtitleStylePrefs() {
  if (memPrefs) return memPrefs;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (raw) {
      const p = JSON.parse(raw);
      memPrefs = {
        preset: SUBTITLE_PRESETS[p?.preset] ? p.preset : DEFAULTS.preset,
        safeMarginPct: Math.max(0, Math.min(28, Number(p?.safeMarginPct) || 0)),
      };
      return memPrefs;
    }
  } catch { /* fallback */ }
  memPrefs = { ...DEFAULTS };
  return memPrefs;
}

export function setSubtitleStylePrefs(patch = {}) {
  const cur = getSubtitleStylePrefs();
  memPrefs = {
    preset: SUBTITLE_PRESETS[patch.preset] ? patch.preset : cur.preset,
    safeMarginPct: patch.safeMarginPct !== undefined
      ? Math.max(0, Math.min(28, Math.round(Number(patch.safeMarginPct) || 0)))
      : cur.safeMarginPct,
  };
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(memPrefs));
  } catch { /* ignore quota */ }
  return memPrefs;
}

function roundRect(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

export function drawStyledSubtitle(stage, b, A, B, px, lh, lh2, u, main) {
  const c = stage.c, W = stage.W, H = stage.H, tall = H > W * 1.2;
  const prefs = getSubtitleStylePrefs();
  const marginShift = (prefs.safeMarginPct / 100) * H;
  // Clear popping black player control bars (16:9 ~14% bottom clearance, 9:16 ~20% TikTok/Reels clearance)
  const baseBottom = H * (tall ? 0.80 : 0.86) - marginShift;
  let y = baseBottom - (B ? B.lines.length * lh2 + 4 * u : 0) - (A.lines.length - 1) * lh;
  const preset = prefs.preset || 'classic';
  const fillCol = b.who === 'n' ? '#fff' : '#ffe27a';

  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = stage.font(px);

  if (preset === 'tiktok' || preset === 'comic') {
    const padX = 18 * u, padY = 8 * u;
    const widths = A.lines.map(l => c.measureText(l).width);
    const maxW = Math.max(40, ...widths) + padX * 2;
    const topY = y - px * 0.95 - padY;
    const boxH = A.lines.length * lh + (B ? B.lines.length * lh2 + 6 * u : 0) + padY * 1.6 - (lh - px * 1.15);
    const bx = (W - maxW) / 2;
    roundRect(c, bx, topY, maxW, Math.max(px * 1.5, boxH), preset === 'comic' ? 18 * u : 12 * u);
    if (preset === 'tiktok') {
      c.fillStyle = 'rgba(15,12,24,0.82)';
      c.fill();
      c.lineWidth = 2.4 * u;
      c.strokeStyle = b.who === 'n' ? 'rgba(255,255,255,0.26)' : 'rgba(250,204,21,0.72)';
      c.stroke();
    } else {
      c.fillStyle = b.who === 'n' ? 'rgba(23,16,28,0.88)' : '#fef9c3';
      c.fill();
      c.lineWidth = 4 * u;
      c.strokeStyle = '#17101c';
      c.stroke();
    }
  }

  for (const l of A.lines) {
    if (preset === 'minimal') {
      stage.outline(l, W / 2, y, px * 0.94, fillCol, 'rgba(12,10,18,0.78)');
    } else if (preset === 'comic' && b.who !== 'n') {
      c.fillStyle = '#17101c';
      c.fillText(l, W / 2, y);
    } else if (preset === 'tiktok') {
      stage.outline(l, W / 2, y, px, fillCol, 'rgba(0,0,0,0.65)');
    } else {
      stage.outline(l, W / 2, y, px, fillCol);
    }
    y += lh;
  }

  if (B) {
    c.font = stage.font(px * 0.62, 600);
    y += 4 * u - lh + lh2 + px * 0.2;
    for (const l of B.lines) {
      if (preset === 'comic' && b.who !== 'n') {
        c.fillStyle = '#334155';
        c.fillText(l, W / 2, y);
      } else {
        stage.outline(l, W / 2, y, px * 0.62);
      }
      y += lh2;
    }
  }
  c.restore();
}

export function initSubtitleStylesUi(studioHooks) {
  if (typeof document === 'undefined') return;
  const subsEl = document.getElementById('subs');
  const rows = subsEl?.closest('.rows');
  if (!rows || document.getElementById('kasSubPreset')) return;

  const prefs = getSubtitleStylePrefs();
  const presetLabel = document.createElement('label');
  presetLabel.textContent = 'ម៉ូតអក្សររត់';
  const sel = document.createElement('select');
  sel.id = 'kasSubPreset';
  for (const [k, v] of Object.entries(SUBTITLE_PRESETS)) {
    const opt = document.createElement('option');
    opt.value = k;
    opt.textContent = v.km;
    if (k === prefs.preset) opt.selected = true;
    sel.append(opt);
  }
  sel.onchange = () => {
    setSubtitleStylePrefs({ preset: sel.value });
    studioHooks?.paint?.();
  };
  presetLabel.append(sel);

  const marginLabel = document.createElement('label');
  const marginText = document.createElement('span');
  marginText.textContent = `កម្ពស់គេចប៊ូតុង (${prefs.safeMarginPct}%)`;
  const range = document.createElement('input');
  range.id = 'kasSubMargin';
  range.type = 'range';
  range.min = '0';
  range.max = '28';
  range.step = '1';
  range.value = String(prefs.safeMarginPct);
  range.oninput = () => {
    const v = setSubtitleStylePrefs({ safeMarginPct: Number(range.value) }).safeMarginPct;
    marginText.textContent = `កម្ពស់គេចប៊ូតុង (${v}%)`;
    studioHooks?.paint?.();
  };
  marginLabel.append(marginText, range);

  const subsLabel = subsEl.closest('label');
  if (subsLabel?.nextSibling) {
    rows.insertBefore(presetLabel, subsLabel.nextSibling);
    rows.insertBefore(marginLabel, presetLabel.nextSibling);
  } else {
    rows.append(presetLabel, marginLabel);
  }
}
