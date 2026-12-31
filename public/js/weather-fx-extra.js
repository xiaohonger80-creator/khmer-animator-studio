// Extra Atmospheric Weathers & Celestial Times Renderer (Pure Canvas2D, Zero Blur Filters, Acyclic ESM)
// Supports: rainbow, snow, hail, sandstorm, ashfall, sakura, meteor, aurora + golden_hour & blood_moon sky overlays.
const { sin, cos, abs, min, max, floor, PI } = Math;

export const EXTRA_WEATHERS = new Set(['rainbow', 'snow', 'hail', 'sandstorm', 'ashfall', 'sakura', 'meteor', 'aurora']);

export function drawExtraSky(c, S, lt = 0) {
  const { W, H, h, u, time, weather } = S;
  if (time === 'golden_hour') {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,148,54,0.22)');
    g.addColorStop(0.55, 'rgba(255,204,102,0.26)');
    g.addColorStop(1, 'rgba(255,232,165,0.18)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, h + 20);
  } else if (time === 'blood_moon') {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(72,10,18,0.42)');
    g.addColorStop(1, 'rgba(168,36,36,0.24)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, h + 20);
    const mx = W * 0.72, my = h * 0.25, r = 44 * u;
    const rg = c.createRadialGradient(mx, my, r * 0.4, mx, my, r * 3.8);
    rg.addColorStop(0, 'rgba(255,80,70,0.52)');
    rg.addColorStop(1, 'rgba(255,40,40,0)');
    c.fillStyle = rg;
    c.fillRect(mx - r * 4, my - r * 4, r * 8, r * 8);
    c.fillStyle = '#e04238';
    c.beginPath(); c.arc(mx, my, r, 0, PI * 2); c.fill();
    c.fillStyle = 'rgba(120,24,24,0.38)';
    c.beginPath(); c.arc(mx - 10 * u, my - 8 * u, 9 * u, 0, PI * 2); c.fill();
    c.beginPath(); c.arc(mx + 14 * u, my + 7 * u, 11 * u, 0, PI * 2); c.fill();
  }

  if (weather === 'aurora') {
    c.save();
    for (let b = 0; b < 3; b++) {
      c.fillStyle = b === 0 ? 'rgba(65,245,175,0.20)' : b === 1 ? 'rgba(85,180,255,0.16)' : 'rgba(185,115,255,0.14)';
      c.beginPath();
      const baseY = h * (0.24 + b * 0.11);
      c.moveTo(0, baseY + 55 * u);
      for (let x = 0; x <= W; x += max(24, W / 18)) {
        const y = baseY + sin(x * 0.008 + lt * (0.65 + b * 0.2) + b) * 34 * u;
        c.lineTo(x, y);
      }
      c.lineTo(W, baseY - 68 * u);
      for (let x = W; x >= 0; x -= max(24, W / 18)) {
        const y = baseY - 68 * u + sin(x * 0.007 + lt * 0.55 + b * 1.6) * 26 * u;
        c.lineTo(x, y);
      }
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  if (weather === 'rainbow') {
    c.save();
    const cx = W * 0.5, cy = h * 0.98, baseR = min(W, H) * 0.56;
    const cols = ['#ff5b5b', '#ff9b42', '#ffe04d', '#58d673', '#49a8ff', '#8b6bff'];
    c.globalAlpha = 0.28;
    cols.forEach((col, i) => {
      c.strokeStyle = col;
      c.lineWidth = 9 * u;
      c.beginPath();
      c.arc(cx, cy, baseR - i * 8.5 * u, PI * 1.05, PI * 1.95);
      c.stroke();
    });
    c.restore();
  }
}

export function drawExtraWeather(c, S, lt = 0) {
  const { W, H, u, weather } = S;
  if (!EXTRA_WEATHERS.has(weather)) return;

  if (weather === 'snow') {
    c.save();
    c.fillStyle = 'rgba(248,252,255,0.88)';
    for (let i = 0; i < 65; i++) {
      const px = ((i * 197.3 + lt * (26 + (i % 5) * 9) + sin(lt * 1.4 + i) * 18) % W + W) % W;
      const py = ((i * 93.7 + lt * (44 + (i % 4) * 16)) % H + H) % H;
      c.beginPath(); c.arc(px, py, (1.8 + (i % 3) * 1.3) * u, 0, PI * 2); c.fill();
    }
    c.restore();
  } else if (weather === 'hail') {
    c.save();
    c.fillStyle = 'rgba(220,242,255,0.85)';
    for (let i = 0; i < 55; i++) {
      const px = ((i * 173.1 - lt * 120) % W + W) % W;
      const py = ((i * 81.9 + lt * 340) % H + H) % H;
      c.beginPath(); c.ellipse(px, py, 2.8 * u, 5.2 * u, 0.26, 0, PI * 2); c.fill();
    }
    c.restore();
  } else if (weather === 'sandstorm') {
    c.save();
    c.fillStyle = 'rgba(218,166,92,0.28)';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(240,198,128,0.52)';
    c.lineWidth = 2.2 * u;
    for (let i = 0; i < 28; i++) {
      const px = ((i * 141 + lt * (420 + (i % 4) * 90)) % (W + 180)) - 90;
      const py = ((i * 67 + sin(lt + i) * 20) % H + H) % H;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + (55 + (i % 3) * 22) * u, py + 4 * u); c.stroke();
    }
    c.restore();
  } else if (weather === 'ashfall') {
    c.save();
    c.fillStyle = 'rgba(65,52,48,0.18)';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) {
      const px = ((i * 163.7 + sin(lt * 1.1 + i) * 32 + lt * 18) % W + W) % W;
      const py = ((i * 89.3 + lt * (36 + (i % 4) * 10)) % H + H) % H;
      c.fillStyle = i % 6 === 0 ? 'rgba(255,115,48,0.78)' : 'rgba(92,84,82,0.68)';
      c.beginPath(); c.arc(px, py, (1.6 + (i % 3) * 1.0) * u, 0, PI * 2); c.fill();
    }
    c.restore();
  } else if (weather === 'sakura') {
    c.save();
    for (let i = 0; i < 42; i++) {
      const px = ((i * 179.4 + lt * (48 + (i % 4) * 14) + sin(lt * 1.8 + i) * 24) % W + W) % W;
      const py = ((i * 103.1 + lt * (42 + (i % 3) * 13)) % H + H) % H;
      c.save();
      c.translate(px, py);
      c.rotate(lt * 1.9 + i * 0.7);
      c.fillStyle = i % 2 ? '#ffb8d6' : '#ffd8ea';
      c.beginPath(); c.ellipse(0, 0, 5.2 * u, 2.7 * u, 0, 0, PI * 2); c.fill();
      c.restore();
    }
    c.restore();
  } else if (weather === 'meteor') {
    c.save();
    for (let i = 0; i < 4; i++) {
      const cycle = ((lt * 0.45 + i * 0.27) % 1);
      if (cycle > 0.65) continue;
      const k = cycle / 0.65;
      const mx = W * (0.2 + i * 0.22) + k * W * 0.28;
      const my = H * 0.06 + k * H * 0.36;
      c.strokeStyle = `rgba(255,235,175,${(1 - k) * 0.85})`;
      c.lineWidth = 3.2 * u;
      c.beginPath(); c.moveTo(mx - 48 * u, my - 34 * u); c.lineTo(mx, my); c.stroke();
      c.fillStyle = `rgba(255,250,230,${1 - k})`;
      c.beginPath(); c.arc(mx, my, 4.2 * u, 0, PI * 2); c.fill();
    }
    c.restore();
  }
}
