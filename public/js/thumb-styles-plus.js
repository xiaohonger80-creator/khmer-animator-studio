// 3 Selectable Thumbnail Styles (#14): Classic Bold | VS / Split Comparison | Emotional Close-Up + Arrow/Circle.
// Registers cleanly onto thumb.js via registerThumbStyler(); 'classic' leaves original render 100% untouched!
import { registerThumbStyler, thumbSize } from './thumb.js';
import { cinemaConfig, THUMB_STYLES, saveCinemaConfig } from './cinema-config.js';

const { min, max, PI } = Math;

export function applyThumbStyleOverlay(canvas, tl, opts, rawDraw) {
  const style = cinemaConfig.enabled ? (opts.thumbStyle || cinemaConfig.thumbStyle || 'classic') : 'classic';
  if (opts.plain || style === 'classic') return rawDraw(opts);

  // Start from the crisp original thumbnail render (preserving branding, Khmer font, faces, stickers)
  rawDraw(opts);
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  const [W, H] = thumbSize(opts.ratio || '16:9');
  const px = (opts.width || W) / W;
  const u = min(W, H) / 720;
  c.save();
  c.setTransform(px, 0, 0, px, 0, 0);

  if (style === 'vs') {
    // High-CTR slanted golden/red VS lightning split comparison
    c.save();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 10 * u;
    c.beginPath();
    c.moveTo(W * 0.52, 0);
    c.lineTo(W * 0.44, H * 0.48);
    c.lineTo(W * 0.54, H * 0.50);
    c.lineTo(W * 0.46, H);
    c.stroke();
    c.strokeStyle = '#facc15';
    c.lineWidth = 5 * u;
    c.stroke();

    // Bold VS circle badge
    const bx = W * 0.49, by = H * 0.50, r = 56 * u;
    c.fillStyle = '#dc2626';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 7 * u;
    c.beginPath(); c.arc(bx, by, r, 0, PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fef08a';
    c.font = `900 ${42 * u}px "Kantumruy Pro", Arial Black, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('VS', bx, by + 2 * u);

    // Subtle left/right mood corner tags
    c.fillStyle = 'rgba(220, 38, 38, 0.88)';
    c.beginPath(); c.roundRect?.(18 * u, H - 56 * u, 132 * u, 38 * u, 10 * u); c.fill();
    c.fillStyle = 'rgba(22, 163, 74, 0.88)';
    c.beginPath(); c.roundRect?.(W - 150 * u, H - 56 * u, 132 * u, 38 * u, 10 * u); c.fill();
    c.font = `700 ${20 * u}px "Kantumruy Pro", sans-serif`;
    c.fillStyle = '#fff';
    c.fillText('មុន / A', 84 * u, H - 37 * u);
    c.fillText('ក្រោយ / B', W - 84 * u, H - 37 * u);
    c.restore();
  } else if (style === 'closeup') {
    // High-CTR red focus ring + bright yellow curved arrow pointing toward the main subject
    const wide = W > H;
    const tx = W * (wide ? 0.68 : 0.50);
    const ty = H * (wide ? 0.44 : 0.68);
    const rad = min(W, H) * 0.24;

    c.save();
    // Outer dramatic vignette border
    c.strokeStyle = '#facc15';
    c.lineWidth = 14 * u;
    c.strokeRect(7 * u, 7 * u, W - 14 * u, H - 14 * u);

    // Red focus circle
    c.strokeStyle = '#ffffff';
    c.lineWidth = 14 * u;
    c.beginPath(); c.arc(tx, ty, rad, 0, PI * 2); c.stroke();
    c.strokeStyle = '#ef4444';
    c.lineWidth = 8 * u;
    c.beginPath(); c.arc(tx, ty, rad, 0, PI * 2); c.stroke();

    // Bold pointing arrow from upper-left toward focus ring
    const ax = max(60 * u, tx - rad * 1.65), ay = max(60 * u, ty - rad * 1.25);
    const ex = tx - rad * 0.72, ey = ty - rad * 0.68;
    c.strokeStyle = '#17101c';
    c.lineWidth = 22 * u;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = '#facc15';
    c.lineWidth = 13 * u;
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke();

    // Arrowhead
    const ang = Math.atan2(ey - ay, ex - ax);
    c.translate(ex, ey); c.rotate(ang);
    c.fillStyle = '#facc15'; c.strokeStyle = '#17101c'; c.lineWidth = 5 * u;
    c.beginPath(); c.moveTo(22 * u, 0); c.lineTo(-18 * u, -20 * u); c.lineTo(-10 * u, 0); c.lineTo(-18 * u, 20 * u); c.closePath();
    c.fill(); c.stroke();
    c.restore();
  }

  c.restore();
  return canvas;
}

let installed = false;
export function initThumbStylesPlus() {
  if (installed) return;
  installed = true;
  registerThumbStyler(applyThumbStyleOverlay);

  if (typeof document === 'undefined') return;
  const thumbRight = document.querySelector('#thumbBox .thumb-right');
  const thumbScope = document.getElementById('thumbScope');
  if (!thumbRight || document.getElementById('kasThumbStyleRow')) return;

  const wrap = document.createElement('div');
  wrap.id = 'kasThumbStyleRow';
  wrap.className = 'kas-thumb-styles';
  const lbl = document.createElement('span');
  lbl.className = 'kas-mini-lbl';
  lbl.textContent = '🎨 Style Thumbnail';
  const btns = document.createElement('div');
  btns.className = 'kas-thumb-style-btns';

  const render = () => {
    btns.replaceChildren(...THUMB_STYLES.map(st => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'kas-ts-btn' + (cinemaConfig.thumbStyle === st.key ? ' is-on' : '');
      b.textContent = st.km;
      b.onclick = () => {
        cinemaConfig.thumbStyle = st.key;
        saveCinemaConfig();
        render();
        // Trigger instant preview repaint using existing #thumbFlip-safe title input event
        const ti = document.getElementById('thumbTitle');
        if (ti) ti.dispatchEvent(new Event('input', { bubbles: true }));
      };
      return b;
    }));
  };
  render();
  wrap.append(lbl, btns);
  if (thumbScope?.parentElement) thumbScope.parentElement.after(wrap);
  else thumbRight.prepend(wrap);
}
