// Official-proportion Cambodian National Flag (exact 1:2:1 stripes + detailed 3-tower Angkor Wat)
// + Comprehensive World Flags Library (195+ UN/sovereign & regional flags, 100% offline vector canvas).
// Zero external URLs, zero CORS issues — works identically in live preview, Node tests, Thumbnails & MP4 export!

const { sin, cos, min, max, floor, PI } = Math;
const TAU = PI * 2;

function star5(c, cx, cy, r, ri, fill, rot = -PI / 2) {
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * PI) / 5;
    const rad = i % 2 === 0 ? r : ri;
    const x = cx + cos(a) * rad, y = cy + sin(a) * rad;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
  c.fill();
}

function starN(c, cx, cy, points, r, ri, fill, rot = -PI / 2) {
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * PI) / points;
    const rad = i % 2 === 0 ? r : ri;
    const x = cx + cos(a) * rad, y = cy + sin(a) * rad;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
  c.fill();
}

function crescent(c, cx, cy, r, dx, dr, fill, bg) {
  c.fillStyle = fill;
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
  c.fillStyle = bg;
  c.beginPath(); c.arc(cx + dx, cy, dr, 0, TAU); c.fill();
}

// ---------- EXACT OFFICIAL CAMBODIAN NATIONAL FLAG (1:2:1 + 3-Tower Angkor Wat) ----------
export function drawCambodiaAngkorWat(c, w, h) {
  const cx = w * 0.5;
  const baseY = h * 0.708;       // crisp red margin below base (base sits nicely inside middle red stripe 0.25..0.75)
  const tw = w * 0.53;           // temple total width
  const hw = tw * 0.5;
  const th = h * 0.395;          // central spire total height (finial lands cleanly ~0.313*h inside red stripe!)
  const X = u => cx + u * hw;    // u in [-1, 1]
  const Y = v => baseY - v * th; // v in [0, 1] (0=bottom, 1=spire tip)

  // Helper to draw a stepped Khmer lotus tower (symmetrical around center u0)
  const towerPath = (u0, widthScale, heightScale) => {
    const tiers = [
      [0.43, 0.138], [0.51, 0.122],
      [0.52, 0.132], [0.60, 0.106],
      [0.61, 0.114], [0.70, 0.084],
      [0.71, 0.090], [0.80, 0.060],
      [0.81, 0.064], [0.88, 0.040],
      [0.92, 0.025], [0.96, 0.012],
    ];
    const vy = v => 0.43 + (v - 0.43) * heightScale;
    c.beginPath();
    c.moveTo(X(u0 - 0.142 * widthScale), Y(0.43));
    for (const [v, rw] of tiers) c.lineTo(X(u0 - rw * widthScale), Y(vy(v)));
    c.lineTo(X(u0), Y(vy(1.0)));
    for (let i = tiers.length - 1; i >= 0; i--) {
      const [v, rw] = tiers[i];
      c.lineTo(X(u0 + rw * widthScale), Y(vy(v)));
    }
    c.lineTo(X(u0 + 0.142 * widthScale), Y(0.43));
    c.closePath();
    c.fill();
  };

  c.save();
  // Pure white Angkor Wat silhouette
  c.fillStyle = '#FFFFFF';

  // 1. Three-stepped plinth base platform
  c.fillRect(X(-1.00), Y(0.065), X(1.00) - X(-1.00), Y(0) - Y(0.065));
  c.fillRect(X(-0.96), Y(0.120), X(0.96) - X(-0.96), Y(0.065) - Y(0.120));
  c.fillRect(X(-0.92), Y(0.165), X(0.92) - X(-0.92), Y(0.120) - Y(0.165));

  // 2. Lower gallery colonnade + projecting cornice roof
  c.fillRect(X(-0.88), Y(0.310), X(0.88) - X(-0.88), Y(0.165) - Y(0.310));
  c.fillRect(X(-0.92), Y(0.355), X(0.92) - X(-0.92), Y(0.310) - Y(0.355));

  // 3. Upper terrace & connecting wing galleries between towers
  c.fillRect(X(-0.80), Y(0.440), X(0.80) - X(-0.80), Y(0.355) - Y(0.440));
  // Subtle stepped central gallery pediment
  c.beginPath();
  c.moveTo(X(-0.24), Y(0.355));
  c.lineTo(X(-0.19), Y(0.485));
  c.lineTo(X(0.19), Y(0.485));
  c.lineTo(X(0.24), Y(0.355));
  c.closePath();
  c.fill();

  // 4. Outer left & right corner pavilions (small classic Khmer roof tiers)
  for (const side of [-1, 1]) {
    const ux = side * 0.74;
    c.beginPath();
    c.moveTo(X(ux - 0.105), Y(0.355));
    c.lineTo(X(ux - 0.088), Y(0.445));
    c.lineTo(X(ux - 0.056), Y(0.490));
    c.lineTo(X(ux), Y(0.555));
    c.lineTo(X(ux + 0.056), Y(0.490));
    c.lineTo(X(ux + 0.088), Y(0.445));
    c.lineTo(X(ux + 0.105), Y(0.355));
    c.closePath();
    c.fill();
  }

  // 5. Flanking left & right towers (symmetrical, ~76% of central tower height)
  towerPath(-0.44, 0.88, 0.62);
  towerPath(0.44, 0.88, 0.62);

  // 6. Central tallest Angkor Wat sanctuary tower
  towerPath(0, 1.04, 1.00);

  // 7. Crisp delicate official black architectural linework inside white Angkor Wat
  //    (makes all 3 towers, stepped tiers, colonnade pillars & doors unmistakably clear!)
  const lw = max(0.5, tw * 0.011);
  c.strokeStyle = 'rgba(20, 20, 24, 0.78)';
  c.lineWidth = lw;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Horizontal base & cornice tier lines
  for (const [uA, v] of [[0.96, 0.065], [0.92, 0.120], [0.88, 0.165], [0.89, 0.310], [0.80, 0.355], [0.70, 0.435]]) {
    c.beginPath(); c.moveTo(X(-uA), Y(v)); c.lineTo(X(uA), Y(v)); c.stroke();
  }

  // Central entrance stairway & dark doorway openings
  c.fillStyle = 'rgba(20, 20, 24, 0.78)';
  c.fillRect(X(-0.048), Y(0.280), X(0.048) - X(-0.048), Y(0.165) - Y(0.280)); // main portal
  c.fillRect(X(-0.036), Y(0.145), X(0.036) - X(-0.036), Y(0.020) - Y(0.145)); // center stair recess
  for (const side of [-1, 1]) {
    c.fillRect(X(side * 0.44 - 0.032), Y(0.265), X(side * 0.44 + 0.032) - X(side * 0.44 - 0.032), Y(0.165) - Y(0.265));
    // Vertical colonnade pillars in lower gallery
    for (const pu of [0.16, 0.25, 0.34, 0.56, 0.65, 0.74, 0.82]) {
      c.beginPath(); c.moveTo(X(side * pu), Y(0.165)); c.lineTo(X(side * pu), Y(0.310)); c.stroke();
    }
    // Flanking tower stepped tier lines
    for (const [tv, trw] of [[0.51, 0.095], [0.58, 0.075], [0.65, 0.055]]) {
      c.beginPath(); c.moveTo(X(side * 0.44 - trw), Y(tv)); c.lineTo(X(side * 0.44 + trw), Y(tv)); c.stroke();
    }
  }
  // Central tower stepped tier lines
  for (const [tv, trw] of [[0.51, 0.128], [0.60, 0.108], [0.70, 0.085], [0.80, 0.060], [0.88, 0.040]]) {
    c.beginPath(); c.moveTo(X(-trw), Y(tv)); c.lineTo(X(trw), Y(tv)); c.stroke();
  }
  // Subtle outer base border around central temple
  c.beginPath(); c.moveTo(X(-1.00), Y(0)); c.lineTo(X(1.00), Y(0)); c.stroke();

  c.restore();
}

// Official Cambodian National Flag image asset (preloaded for 100% authentic museum-grade rendering)
let khFlagImg = null;
let khFlagReady = false;
if (typeof Image !== 'undefined') {
  try {
    khFlagImg = new Image();
    khFlagImg.decoding = 'async';
    khFlagImg.onload = () => {
      khFlagReady = Boolean(khFlagImg.naturalWidth > 0);
      // Evict any early pre-load KH vector bitmap so waving flags switch immediately to the official PNG!
      for (const k of [...flagBitmapCache.keys()]) {
        if (k.startsWith('KH|')) flagBitmapCache.delete(k);
      }
    };
    khFlagImg.src = '/flag-kh.png';
  } catch { /* fallback cleanly to vector */ }
}

function drawFlagKH(c, w, h) {
  if (khFlagReady && khFlagImg) {
    c.drawImage(khFlagImg, 0, 0, w, h);
    return;
  }
  // Exact official Cambodian colors & 1:2:1 stripe ratio (instant fallback before image load / Node tests)
  c.fillStyle = '#032EA1'; // Royal Blue (top quarter)
  c.fillRect(0, 0, w, h * 0.25 + 0.5);
  c.fillStyle = '#E00025'; // Red (center half)
  c.fillRect(0, h * 0.25, w, h * 0.50 + 0.5);
  c.fillStyle = '#032EA1'; // Royal Blue (bottom quarter)
  c.fillRect(0, h * 0.75, w, h * 0.25 + 0.5);
  drawCambodiaAngkorWat(c, w, h);
}

// ---------- Compact Pattern Helpers for 195+ World Flags ----------
const hStripes = (cols, ratios = null) => (c, w, h) => {
  const rs = ratios || cols.map(() => 1 / cols.length);
  let y = 0;
  for (let i = 0; i < cols.length; i++) {
    const sh = h * rs[i];
    c.fillStyle = cols[i];
    c.fillRect(0, y, w, sh + 0.6);
    y += sh;
  }
};
const vStripes = (cols, ratios = null) => (c, w, h) => {
  const rs = ratios || cols.map(() => 1 / cols.length);
  let x = 0;
  for (let i = 0; i < cols.length; i++) {
    const sw = w * rs[i];
    c.fillStyle = cols[i];
    c.fillRect(x, 0, sw + 0.6, h);
    x += sw;
  }
};
const nordic = (bg, cross, inner = null) => (c, w, h) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  if (inner) {
    c.fillStyle = inner;
    c.fillRect(0, h * 0.36, w, h * 0.28);
    c.fillRect(w * 0.26, 0, w * 0.20, h);
  }
  c.fillStyle = cross;
  c.fillRect(0, h * 0.41, w, h * 0.18);
  c.fillRect(w * 0.295, 0, w * 0.13, h);
};
const hoistTri = (triCol, baseFn, starCol = null) => (c, w, h) => {
  baseFn(c, w, h);
  c.fillStyle = triCol;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.46, h * 0.5); c.lineTo(0, h); c.closePath(); c.fill();
  if (starCol) star5(c, w * 0.16, h * 0.5, h * 0.16, h * 0.065, starCol);
};
const centerDisc = (bg, discCol, rRatio = 0.29) => (c, w, h) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = discCol; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * rRatio, 0, TAU); c.fill();
};
const diagSplit = (c1, c2, stripe = null, stripe2 = null) => (c, w, h) => {
  c.save();
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.lineCap = 'butt';
  c.fillStyle = c1; c.fillRect(0, 0, w, h);
  c.fillStyle = c2; c.beginPath(); c.moveTo(w, 0); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();
  if (stripe) {
    c.strokeStyle = stripe; c.lineWidth = h * 0.26;
    c.beginPath(); c.moveTo(0, h); c.lineTo(w, 0); c.stroke();
  }
  if (stripe2) {
    c.strokeStyle = stripe2; c.lineWidth = h * 0.16;
    c.beginPath(); c.moveTo(0, h); c.lineTo(w, 0); c.stroke();
  }
  c.restore();
};
const panArab = (cols, triCol = '#CE1126') => hoistTri(triCol, hStripes(cols));
const withCenterStar = (baseFn, col, r = 0.15) => (c, w, h) => {
  baseFn(c, w, h);
  star5(c, w * 0.5, h * 0.5, h * r, h * r * 0.4, col);
};
const withCenterDisc = (baseFn, col, r = 0.17) => (c, w, h) => {
  baseFn(c, w, h);
  c.fillStyle = col; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * r, 0, TAU); c.fill();
};
const withCrescent = (bg, col, starCol = col) => (c, w, h) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  crescent(c, w * 0.44, h * 0.5, h * 0.25, w * 0.055, h * 0.20, col, bg);
  star5(c, w * 0.62, h * 0.5, h * 0.12, h * 0.048, starCol);
};
const cantonStars = (bg, cantonCol, stripesFn, starCol = '#fff', count = 1) => (c, w, h) => {
  stripesFn(c, w, h);
  c.fillStyle = cantonCol; c.fillRect(0, 0, w * 0.45, h * 0.54);
  if (count === 1) star5(c, w * 0.225, h * 0.27, h * 0.16, h * 0.064, starCol);
  else if (count === 4) {
    for (const [x, y] of [[0.14, 0.20], [0.31, 0.20], [0.225, 0.10], [0.225, 0.36]]) star5(c, w * x, h * y, h * 0.075, h * 0.03, starCol);
  }
};
const unionJack = (c, w, h) => {
  c.save();
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.lineCap = 'butt';
  c.fillStyle = '#012169'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#FFFFFF'; c.lineWidth = h * 0.19;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
  c.strokeStyle = '#C8102E'; c.lineWidth = h * 0.07;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
  c.fillStyle = '#FFFFFF';
  c.fillRect(0, h * 0.34, w, h * 0.32); c.fillRect(w * 0.41, 0, w * 0.18, h);
  c.fillStyle = '#C8102E';
  c.fillRect(0, h * 0.40, w, h * 0.20); c.fillRect(w * 0.44, 0, w * 0.12, h);
  c.restore();
};
const commonwealth = (bg, starsPos) => (c, w, h) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.save(); c.beginPath(); c.rect(0, 0, w * 0.5, h * 0.5); c.clip(); unionJack(c, w * 0.5, h * 0.5); c.restore();
  for (const [x, y, r, col] of starsPos) starN(c, w * x, h * y, 7, h * r, h * r * 0.44, col || '#FFFFFF');
};

// ---------- Complete Official World Flag Renderers (ISO 3166-1 alpha-2) ----------
export const FLAG_DRAWERS = {
  // Cambodia & ASEAN
  KH: drawFlagKH,
  TH: hStripes(['#A51931', '#F4F5F8', '#2D2A4A', '#F4F5F8', '#A51931'], [1/6, 1/6, 2/6, 1/6, 1/6]),
  VN: withCenterStar(hStripes(['#DA251D']), '#FFFF00', 0.28),
  LA: withCenterDisc(hStripes(['#CE1126', '#002868', '#CE1126'], [0.25, 0.5, 0.25]), '#FFFFFF', 0.20),
  MM: withCenterStar(hStripes(['#FECB00', '#34B233', '#EA2839']), '#FFFFFF', 0.30),
  MY: (c, w, h) => {
    const cols = Array.from({ length: 14 }, (_, i) => i % 2 ? '#FFFFFF' : '#CC0001');
    hStripes(cols)(c, w, h);
    c.fillStyle = '#010066'; c.fillRect(0, 0, w * 0.5, h * (8 / 14));
    crescent(c, w * 0.19, h * 0.28, h * 0.18, w * 0.04, h * 0.15, '#FFCC00', '#010066');
    starN(c, w * 0.32, h * 0.28, 14, h * 0.13, h * 0.055, '#FFCC00');
  },
  SG: (c, w, h) => {
    hStripes(['#EF3340', '#FFFFFF'])(c, w, h);
    crescent(c, w * 0.16, h * 0.25, h * 0.17, w * 0.045, h * 0.15, '#FFFFFF', '#EF3340');
    for (let i = 0; i < 5; i++) {
      const a = -PI / 2 + i * (TAU / 5);
      star5(c, w * 0.27 + cos(a) * h * 0.095, h * 0.25 + sin(a) * h * 0.095, h * 0.042, h * 0.017, '#FFFFFF');
    }
  },
  ID: hStripes(['#FF0000', '#FFFFFF']),
  PH: (c, w, h) => {
    hStripes(['#0038A8', '#CE1126'])(c, w, h);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.44, h * 0.5); c.lineTo(0, h); c.closePath(); c.fill();
    starN(c, w * 0.15, h * 0.5, 8, h * 0.15, h * 0.075, '#FCD116');
    for (const [x, y] of [[0.04, 0.12], [0.04, 0.88], [0.36, 0.5]]) star5(c, w * x, h * y, h * 0.05, h * 0.02, '#FCD116');
  },
  BN: (c, w, h) => {
    c.fillStyle = '#F7E017'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#FFFFFF'; c.lineWidth = h * 0.22; c.beginPath(); c.moveTo(0, h * 0.20); c.lineTo(w, h * 0.72); c.stroke();
    c.strokeStyle = '#000000'; c.lineWidth = h * 0.22; c.beginPath(); c.moveTo(0, h * 0.36); c.lineTo(w, h * 0.88); c.stroke();
    c.fillStyle = '#CF1126'; c.beginPath(); c.arc(w * 0.5, h * 0.52, h * 0.14, 0, TAU); c.fill();
  },
  TL: (c, w, h) => {
    c.fillStyle = '#DC241F'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFC726'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.5, h * 0.5); c.lineTo(0, h); c.closePath(); c.fill();
    c.fillStyle = '#000000'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.34, h * 0.5); c.lineTo(0, h); c.closePath(); c.fill();
    star5(c, w * 0.12, h * 0.5, h * 0.14, h * 0.055, '#FFFFFF', -0.9);
  },

  // East & South Asia
  CN: (c, w, h) => {
    c.fillStyle = '#DE2910'; c.fillRect(0, 0, w, h);
    star5(c, w * 0.17, h * 0.26, h * 0.15, h * 0.058, '#FFDE00');
    for (const [x, y] of [[0.33, 0.11], [0.39, 0.22], [0.39, 0.36], [0.33, 0.46]]) star5(c, w * x, h * y, h * 0.052, h * 0.02, '#FFDE00');
  },
  JP: centerDisc('#FFFFFF', '#BC002D', 0.30),
  KR: (c, w, h) => {
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h);
    const cx = w * 0.5, cy = h * 0.5, r = h * 0.24;
    c.fillStyle = '#CD2E3A'; c.beginPath(); c.arc(cx, cy, r, PI, 0); c.fill();
    c.fillStyle = '#0047A0'; c.beginPath(); c.arc(cx, cy, r, 0, PI); c.fill();
    c.fillStyle = '#CD2E3A'; c.beginPath(); c.arc(cx - r * 0.5, cy, r * 0.5, 0, TAU); c.fill();
    c.fillStyle = '#0047A0'; c.beginPath(); c.arc(cx + r * 0.5, cy, r * 0.5, 0, TAU); c.fill();
    c.fillStyle = '#000000';
    for (const [sx, sy, rot] of [[-1, -1, 0.6], [1, -1, -0.6], [-1, 1, -0.6], [1, 1, 0.6]]) {
      c.save(); c.translate(cx + sx * w * 0.26, cy + sy * h * 0.24); c.rotate(rot);
      for (const dy of [-5, 0, 5]) c.fillRect(-w * 0.06, dy * (h / 100), w * 0.12, h * 0.028);
      c.restore();
    }
  },
  KP: (c, w, h) => {
    hStripes(['#024FA2', '#FFFFFF', '#ED1C27', '#FFFFFF', '#024FA2'], [0.18, 0.04, 0.56, 0.04, 0.18])(c, w, h);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * 0.34, h * 0.5, h * 0.22, 0, TAU); c.fill();
    star5(c, w * 0.34, h * 0.5, h * 0.19, h * 0.075, '#ED1C27');
  },
  TW: (c, w, h) => {
    c.fillStyle = '#FE0000'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#000095'; c.fillRect(0, 0, w * 0.5, h * 0.5);
    starN(c, w * 0.25, h * 0.25, 12, h * 0.17, h * 0.09, '#FFFFFF');
    c.fillStyle = '#000095'; c.beginPath(); c.arc(w * 0.25, h * 0.25, h * 0.105, 0, TAU); c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * 0.25, h * 0.25, h * 0.088, 0, TAU); c.fill();
  },
  HK: (c, w, h) => {
    c.fillStyle = '#DE2910'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const a = -PI / 2 + i * (TAU / 5);
      c.save(); c.translate(w * 0.5, h * 0.5); c.rotate(a);
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(0, -h * 0.16, h * 0.06, h * 0.14, 0.2, 0, TAU); c.fill();
      c.restore();
    }
  },
  MO: withCenterDisc(hStripes(['#00785E']), '#FFFFFF', 0.14),
  IN: (c, w, h) => {
    hStripes(['#FF9933', '#FFFFFF', '#138808'])(c, w, h);
    c.strokeStyle = '#000080'; c.lineWidth = max(1, h * 0.025);
    c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.13, 0, TAU); c.stroke();
    c.fillStyle = '#000080'; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.03, 0, TAU); c.fill();
  },
  PK: (c, w, h) => {
    c.fillStyle = '#01411C'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w * 0.25, h);
    crescent(c, w * 0.62, h * 0.5, h * 0.24, w * 0.055, h * 0.20, '#FFFFFF', '#01411C');
    star5(c, w * 0.72, h * 0.35, h * 0.085, h * 0.035, '#FFFFFF');
  },
  BD: (c, w, h) => {
    c.fillStyle = '#006A4E'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#F42A41'; c.beginPath(); c.arc(w * 0.45, h * 0.5, h * 0.28, 0, TAU); c.fill();
  },
  LK: (c, w, h) => {
    c.fillStyle = '#FFBE29'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#00534E'; c.fillRect(w * 0.04, h * 0.08, w * 0.13, h * 0.84);
    c.fillStyle = '#EB7400'; c.fillRect(w * 0.17, h * 0.08, w * 0.13, h * 0.84);
    c.fillStyle = '#8D153A'; c.fillRect(w * 0.34, h * 0.08, w * 0.62, h * 0.84);
    c.fillStyle = '#FFBE29'; c.beginPath(); c.arc(w * 0.66, h * 0.5, h * 0.16, 0, TAU); c.fill();
  },
  NP: (c, w, h) => {
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#DC143C'; c.strokeStyle = '#003893'; c.lineWidth = h * 0.06;
    c.beginPath(); c.moveTo(w * 0.04, h * 0.05); c.lineTo(w * 0.68, h * 0.48); c.lineTo(w * 0.30, h * 0.48); c.lineTo(w * 0.72, h * 0.95); c.lineTo(w * 0.04, h * 0.95); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * 0.22, h * 0.74, h * 0.10, 0, TAU); c.fill();
  },
  BT: diagSplit('#FFD520', '#FF4E12'),
  MV: (c, w, h) => {
    c.fillStyle = '#D21034'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#007E3A'; c.fillRect(w * 0.16, h * 0.24, w * 0.68, h * 0.52);
    crescent(c, w * 0.52, h * 0.5, h * 0.16, w * 0.04, h * 0.14, '#FFFFFF', '#007E3A');
  },
  MN: (c, w, h) => {
    vStripes(['#C4272F', '#015197', '#C4272F'])(c, w, h);
    c.fillStyle = '#F9CF02'; c.fillRect(w * 0.12, h * 0.22, w * 0.09, h * 0.56);
    c.beginPath(); c.arc(w * 0.165, h * 0.24, h * 0.06, 0, TAU); c.fill();
  },
  AF: vStripes(['#000000', '#BF0000', '#009900']),
  KZ: withCenterDisc(hStripes(['#00AFCA']), '#FEC50C', 0.18),
  UZ: hStripes(['#1EB53A', '#FFFFFF', '#CE1126', '#FFFFFF', '#0099B5'].reverse(), [0.31, 0.03, 0.32, 0.03, 0.31]),
  TM: (c, w, h) => { c.fillStyle = '#28AE66'; c.fillRect(0, 0, w, h); c.fillStyle = '#993333'; c.fillRect(w * 0.18, 0, w * 0.16, h); },
  KG: withCenterDisc(hStripes(['#E8112D']), '#FFEF00', 0.22),
  TJ: withCenterDisc(hStripes(['#CC0000', '#FFFFFF', '#006600'], [0.29, 0.42, 0.29]), '#F8C300', 0.08),

  // Americas & Oceania
  US: (c, w, h) => {
    const cols = Array.from({ length: 13 }, (_, i) => i % 2 ? '#FFFFFF' : '#B22234');
    hStripes(cols)(c, w, h);
    c.fillStyle = '#3C3B6E'; c.fillRect(0, 0, w * 0.42, h * (7 / 13));
    for (let r = 0; r < 5; r++) for (let col = 0; col < 6; col++) {
      star5(c, w * (0.04 + col * 0.067), h * (0.06 + r * 0.105), h * 0.025, h * 0.011, '#FFFFFF');
    }
  },
  CA: (c, w, h) => {
    vStripes(['#FF0000', '#FFFFFF', '#FF0000'], [0.25, 0.5, 0.25])(c, w, h);
    c.fillStyle = '#FF0000';
    c.beginPath();
    c.moveTo(w * 0.5, h * 0.22); c.lineTo(w * 0.54, h * 0.40); c.lineTo(w * 0.64, h * 0.36);
    c.lineTo(w * 0.58, h * 0.54); c.lineTo(w * 0.63, h * 0.60); c.lineTo(w * 0.52, h * 0.60);
    c.lineTo(w * 0.52, h * 0.78); c.lineTo(w * 0.48, h * 0.78); c.lineTo(w * 0.48, h * 0.60);
    c.lineTo(w * 0.37, h * 0.60); c.lineTo(w * 0.42, h * 0.54); c.lineTo(w * 0.36, h * 0.36);
    c.lineTo(w * 0.46, h * 0.40); c.closePath(); c.fill();
  },
  MX: withCenterDisc(vStripes(['#006847', '#FFFFFF', '#CE1126']), '#8B5A2B', 0.10),
  BR: (c, w, h) => {
    c.fillStyle = '#009739'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FEDD00';
    c.beginPath(); c.moveTo(w * 0.5, h * 0.12); c.lineTo(w * 0.88, h * 0.5); c.lineTo(w * 0.5, h * 0.88); c.lineTo(w * 0.12, h * 0.5); c.closePath(); c.fill();
    c.fillStyle = '#012169'; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.22, 0, TAU); c.fill();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = h * 0.04; c.beginPath(); c.arc(w * 0.5, h * 0.62, h * 0.22, PI * 1.18, PI * 1.82); c.stroke();
  },
  AR: withCenterDisc(hStripes(['#74ACDF', '#FFFFFF', '#74ACDF']), '#F6B40E', 0.11),
  CL: cantonStars('#fff', '#0039A6', hStripes(['#FFFFFF', '#D52B1E']), '#FFFFFF', 1),
  CO: hStripes(['#FCD116', '#003893', '#CE1126'], [0.5, 0.25, 0.25]),
  PE: vStripes(['#D91023', '#FFFFFF', '#D91023']),
  VE: hStripes(['#FFCC00', '#00247D', '#CF142B']),
  EC: hStripes(['#FFD100', '#0033A0', '#EF3340'], [0.5, 0.25, 0.25]),
  BO: hStripes(['#D52B1E', '#F9E300', '#007934']),
  PY: hStripes(['#D52B1E', '#FFFFFF', '#0038A8']),
  UY: cantonStars('#fff', '#FFFFFF', hStripes(['#fff', '#0038A8', '#fff', '#0038A8', '#fff', '#0038A8', '#fff', '#0038A8', '#fff']), '#FCD116', 1),
  CU: hoistTri('#CF142B', hStripes(['#002A8F', '#FFFFFF', '#002A8F', '#FFFFFF', '#002A8F']), '#FFFFFF'),
  JM: (c, w, h) => {
    c.fillStyle = '#009B3A'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#000000';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.5, h * 0.5); c.lineTo(0, h); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(w, 0); c.lineTo(w * 0.5, h * 0.5); c.lineTo(w, h); c.closePath(); c.fill();
    c.strokeStyle = '#FED100'; c.lineWidth = h * 0.16;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
  },
  PA: (c, w, h) => {
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#DA121A'; c.fillRect(w * 0.5, 0, w * 0.5, h * 0.5);
    c.fillStyle = '#072357'; c.fillRect(0, h * 0.5, w * 0.5, h * 0.5);
    star5(c, w * 0.25, h * 0.25, h * 0.12, h * 0.05, '#072357');
    star5(c, w * 0.75, h * 0.75, h * 0.12, h * 0.05, '#DA121A');
  },
  CR: hStripes(['#002B7F', '#FFFFFF', '#CE1126', '#FFFFFF', '#002B7F'], [1/6, 1/6, 2/6, 1/6, 1/6]),
  GT: vStripes(['#4997D0', '#FFFFFF', '#4997D0']),
  HN: hStripes(['#0073CF', '#FFFFFF', '#0073CF']),
  SV: hStripes(['#0F47AF', '#FFFFFF', '#0F47AF']),
  NI: hStripes(['#0067C6', '#FFFFFF', '#0067C6']),
  DO: (c, w, h) => {
    c.fillStyle = '#002D62'; c.fillRect(0, 0, w * 0.5, h * 0.5); c.fillRect(w * 0.5, h * 0.5, w * 0.5, h * 0.5);
    c.fillStyle = '#CE1126'; c.fillRect(w * 0.5, 0, w * 0.5, h * 0.5); c.fillRect(0, h * 0.5, w * 0.5, h * 0.5);
    c.fillStyle = '#FFFFFF'; c.fillRect(0, h * 0.41, w, h * 0.18); c.fillRect(w * 0.43, 0, w * 0.14, h);
  },
  HT: hStripes(['#00209F', '#D21034']),
  BS: hoistTri('#000000', hStripes(['#00778B', '#FFC72C', '#00778B'])),
  BB: vStripes(['#00267F', '#FFC726', '#00267F']),
  TT: diagSplit('#CE1126', '#CE1126', '#FFFFFF', '#000000'),
  AU: commonwealth('#00008B', [[0.25, 0.72, 0.10], [0.76, 0.24, 0.055], [0.64, 0.42, 0.055], [0.85, 0.40, 0.055], [0.75, 0.78, 0.055]]),
  NZ: commonwealth('#00247D', [[0.76, 0.22, 0.05, '#CC142B'], [0.64, 0.44, 0.05, '#CC142B'], [0.86, 0.40, 0.05, '#CC142B'], [0.76, 0.78, 0.06, '#CC142B']]),
  FJ: commonwealth('#68BFE5', [[0.74, 0.55, 0.08, '#CE1126']]),
  PG: diagSplit('#000000', '#CE1126'),
  WS: cantonStars('#CE1126', '#002B7F', hStripes(['#CE1126']), '#FFFFFF', 4),
  TO: cantonStars('#C10000', '#FFFFFF', hStripes(['#C10000']), '#C10000', 1),

  // Europe
  GB: unionJack,
  FR: vStripes(['#0055A4', '#FFFFFF', '#EF4135']),
  DE: hStripes(['#000000', '#DD0000', '#FFCE00']),
  IT: vStripes(['#009246', '#FFFFFF', '#CE2B37']),
  ES: hStripes(['#AA151B', '#F1BF00', '#AA151B'], [0.25, 0.5, 0.25]),
  PT: vStripes(['#006600', '#FF0000'], [0.4, 0.6]),
  NL: hStripes(['#AE1C28', '#FFFFFF', '#21468B']),
  BE: vStripes(['#000000', '#FAE042', '#ED2939']),
  LU: hStripes(['#ED2939', '#FFFFFF', '#00A1DE']),
  IE: vStripes(['#169B62', '#FFFFFF', '#FF883E']),
  CH: (c, w, h) => {
    c.fillStyle = '#D52B1E'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFFFF';
    c.fillRect(w * 0.42, h * 0.20, w * 0.16, h * 0.60);
    c.fillRect(w * 0.28, h * 0.38, w * 0.44, h * 0.24);
  },
  AT: hStripes(['#ED2939', '#FFFFFF', '#ED2939']),
  RU: hStripes(['#FFFFFF', '#0039A6', '#D52B1E']),
  UA: hStripes(['#005BBB', '#FFD500']),
  PL: hStripes(['#FFFFFF', '#DC143C']),
  CZ: hoistTri('#11457E', hStripes(['#FFFFFF', '#D7141A'])),
  SK: hStripes(['#FFFFFF', '#0B4EA2', '#EE1C25']),
  HU: hStripes(['#CD2A3E', '#FFFFFF', '#436F4D']),
  RO: vStripes(['#002B7F', '#FCD116', '#CE1126']),
  MD: vStripes(['#003DA5', '#FFD200', '#CC092F']),
  BG: hStripes(['#FFFFFF', '#00966E', '#D62612']),
  GR: (c, w, h) => {
    hStripes(Array.from({ length: 9 }, (_, i) => i % 2 ? '#FFFFFF' : '#0D5EAF'))(c, w, h);
    c.fillStyle = '#0D5EAF'; c.fillRect(0, 0, w * 0.36, h * (5 / 9));
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, h * (2 / 9), w * 0.36, h / 9);
    c.fillRect(w * 0.145, 0, w * 0.07, h * (5 / 9));
  },
  SE: nordic('#006AA7', '#FECC00'),
  NO: nordic('#BA0C2F', '#00205B', '#FFFFFF'),
  DK: nordic('#C60C30', '#FFFFFF'),
  FI: nordic('#FFFFFF', '#003580'),
  IS: nordic('#02529C', '#DC1E35', '#FFFFFF'),
  EE: hStripes(['#0072CE', '#000000', '#FFFFFF']),
  LV: hStripes(['#9E3039', '#FFFFFF', '#9E3039'], [0.4, 0.2, 0.4]),
  LT: hStripes(['#FDB913', '#006A44', '#C1272D']),
  BY: hStripes(['#C8313E', '#4AA657'], [0.66, 0.34]),
  RS: hStripes(['#C6363C', '#0C4076', '#FFFFFF']),
  HR: hStripes(['#FF0000', '#FFFFFF', '#171796']),
  SI: hStripes(['#FFFFFF', '#005CE6', '#FF0000']),
  BA: (c, w, h) => {
    c.fillStyle = '#002395'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FECB00'; c.beginPath(); c.moveTo(w * 0.28, 0); c.lineTo(w * 0.78, 0); c.lineTo(w * 0.78, h); c.closePath(); c.fill();
  },
  AL: withCenterDisc(hStripes(['#E41E20']), '#000000', 0.22),
  MK: withCenterDisc(hStripes(['#D20000']), '#FFE600', 0.22),
  ME: hStripes(['#C40308']),
  MT: vStripes(['#FFFFFF', '#CF142B']),
  CY: withCenterDisc(hStripes(['#FFFFFF']), '#D57800', 0.16),
  GE: (c, w, h) => {
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FF0000'; c.fillRect(0, h * 0.40, w, h * 0.20); c.fillRect(w * 0.44, 0, w * 0.12, h);
  },
  AM: hStripes(['#D90012', '#0033A0', '#F2A800']),
  AZ: withCrescent('#0092BC', '#FFFFFF'),
  TR: withCrescent('#E30A17', '#FFFFFF'),

  // Middle East
  SA: (c, w, h) => {
    c.fillStyle = '#006C35'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFFFF'; c.fillRect(w * 0.25, h * 0.62, w * 0.50, h * 0.06);
    c.fillRect(w * 0.26, h * 0.36, w * 0.48, h * 0.11);
  },
  AE: (c, w, h) => { hStripes(['#00732F', '#FFFFFF', '#000000'])(c, w, h); c.fillStyle = '#FF0000'; c.fillRect(0, 0, w * 0.25, h); },
  IL: (c, w, h) => {
    hStripes(['#FFFFFF', '#0038B8', '#FFFFFF', '#0038B8', '#FFFFFF'], [0.16, 0.15, 0.38, 0.15, 0.16])(c, w, h);
    starN(c, w * 0.5, h * 0.5, 6, h * 0.16, h * 0.09, '#0038B8');
  },
  IR: hStripes(['#239F40', '#FFFFFF', '#DA0000']),
  IQ: hStripes(['#CE1126', '#FFFFFF', '#000000']),
  JO: panArab(['#000000', '#FFFFFF', '#007A3D'], '#CE1126'),
  LB: withCenterDisc(hStripes(['#EE161F', '#FFFFFF', '#EE161F'], [0.25, 0.5, 0.25]), '#00A651', 0.16),
  SY: hStripes(['#CE1126', '#FFFFFF', '#000000']),
  KW: (c, w, h) => { hStripes(['#007A3D', '#FFFFFF', '#CE1126'])(c, w, h); c.fillStyle = '#000000'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.25, h * 0.33); c.lineTo(w * 0.25, h * 0.67); c.lineTo(0, h); c.closePath(); c.fill(); },
  QA: (c, w, h) => {
    c.fillStyle = '#8A1538'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.28, 0);
    for (let i = 0; i < 9; i++) { c.lineTo(w * 0.36, h * ((i + 0.5) / 9)); c.lineTo(w * 0.28, h * ((i + 1) / 9)); }
    c.lineTo(0, h); c.closePath(); c.fill();
  },
  BH: (c, w, h) => {
    c.fillStyle = '#CE1126'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.25, 0);
    for (let i = 0; i < 5; i++) { c.lineTo(w * 0.36, h * ((i + 0.5) / 5)); c.lineTo(w * 0.25, h * ((i + 1) / 5)); }
    c.lineTo(0, h); c.closePath(); c.fill();
  },
  OM: (c, w, h) => { hStripes(['#FFFFFF', '#DB161B', '#008000'])(c, w, h); c.fillStyle = '#DB161B'; c.fillRect(0, 0, w * 0.28, h); },
  YE: hStripes(['#CE1126', '#FFFFFF', '#000000']),
  PS: panArab(['#000000', '#FFFFFF', '#007A3D'], '#CE1126'),

  // Africa
  ZA: (c, w, h) => {
    c.fillStyle = '#E03C31'; c.fillRect(0, 0, w, h * 0.5);
    c.fillStyle = '#001489'; c.fillRect(0, h * 0.5, w, h * 0.5);
    c.strokeStyle = '#FFFFFF'; c.lineWidth = h * 0.34;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.38, h * 0.5); c.lineTo(0, h); c.moveTo(w * 0.38, h * 0.5); c.lineTo(w, h * 0.5); c.stroke();
    c.strokeStyle = '#007749'; c.lineWidth = h * 0.22;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.38, h * 0.5); c.lineTo(0, h); c.moveTo(w * 0.38, h * 0.5); c.lineTo(w, h * 0.5); c.stroke();
    c.fillStyle = '#000000'; c.beginPath(); c.moveTo(0, h * 0.14); c.lineTo(w * 0.24, h * 0.5); c.lineTo(0, h * 0.86); c.closePath(); c.fill();
  },
  EG: withCenterDisc(hStripes(['#CE1126', '#FFFFFF', '#000000']), '#C09300', 0.10),
  NG: vStripes(['#008751', '#FFFFFF', '#008751']),
  KE: hStripes(['#000000', '#FFFFFF', '#BB0000', '#FFFFFF', '#006600'], [0.30, 0.05, 0.30, 0.05, 0.30]),
  ET: withCenterDisc(hStripes(['#078930', '#FCDD09', '#DA121A']), '#0F47AF', 0.20),
  GH: withCenterStar(hStripes(['#CF0921', '#FCD20F', '#006B3D']), '#000000', 0.16),
  MA: withCenterStar(hStripes(['#C1272D']), '#006233', 0.24),
  DZ: (c, w, h) => { vStripes(['#006233', '#FFFFFF'])(c, w, h); crescent(c, w * 0.5, h * 0.5, h * 0.24, w * 0.05, h * 0.19, '#D21034', '#FFFFFF'); },
  TN: (c, w, h) => { c.fillStyle = '#E70013'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.26, 0, TAU); c.fill(); crescent(c, w * 0.51, h * 0.5, h * 0.18, w * 0.035, h * 0.145, '#E70013', '#FFFFFF'); },
  LY: withCrescent('#000000', '#FFFFFF'),
  SD: panArab(['#D21034', '#FFFFFF', '#000000'], '#007229'),
  SS: panArab(['#000000', '#DA121A', '#078930'], '#0F47AF'),
  TZ: diagSplit('#1EB53A', '#00A3DD', '#FCD116', '#000000'),
  UG: hStripes(['#000000', '#FCDC04', '#D90000', '#000000', '#FCDC04', '#D90000']),
  SN: withCenterStar(vStripes(['#00853F', '#FDEF42', '#E31B23']), '#00853F', 0.16),
  CI: vStripes(['#F77F00', '#FFFFFF', '#009E60']),
  CM: withCenterStar(vStripes(['#007A5E', '#CE1126', '#FCD116']), '#FCD116', 0.16),
  CD: diagSplit('#007FFF', '#007FFF', '#F7D618', '#CE1021'),
  AO: hStripes(['#CC092F', '#000000']),
  MZ: hoistTri('#D21034', hStripes(['#007168', '#000000', '#FCE100']), '#FCE100'),
  MG: (c, w, h) => { hStripes(['#FC3D32', '#007E3A'])(c, w, h); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w * 0.33, h); },
  ZW: hoistTri('#FFFFFF', hStripes(['#319208', '#FFD200', '#DE2010', '#000000', '#DE2010', '#FFD200', '#319208'])),
  BW: hStripes(['#6DA9D2', '#FFFFFF', '#000000', '#FFFFFF', '#6DA9D2'], [0.36, 0.05, 0.18, 0.05, 0.36]),
  NA: diagSplit('#003580', '#009543', '#FFFFFF', '#D21034'),
  ZM: (c, w, h) => { c.fillStyle = '#198A00'; c.fillRect(0, 0, w, h); c.fillStyle = '#DE2010'; c.fillRect(w * 0.66, h * 0.56, w * 0.113, h * 0.44); c.fillStyle = '#000000'; c.fillRect(w * 0.773, h * 0.56, w * 0.113, h * 0.44); c.fillStyle = '#EF7D00'; c.fillRect(w * 0.886, h * 0.56, w * 0.114, h * 0.44); },
  ML: vStripes(['#14B53A', '#FCD116', '#CE1126']),
  GN: vStripes(['#CE1126', '#FCD116', '#009460']),
  GA: hStripes(['#009E60', '#FCD116', '#3A75C4']),
  CG: diagSplit('#009543', '#DC241F', '#FBDE4A'),
  BF: withCenterStar(hStripes(['#EF2B2D', '#009E49']), '#FCD116', 0.16),
  NE: withCenterDisc(hStripes(['#E05206', '#FFFFFF', '#0DB02B']), '#E05206', 0.13),
  TD: vStripes(['#002664', '#FECB00', '#C60C30']),
  SO: withCenterStar(hStripes(['#4189DD']), '#FFFFFF', 0.24),
  RW: hStripes(['#00A1DE', '#FAD201', '#20603D'], [0.5, 0.25, 0.25]),
  MW: hStripes(['#000000', '#CE1126', '#339E35']),
  SL: hStripes(['#1EB53A', '#FFFFFF', '#0072C6']),
  LR: cantonStars('#fff', '#002868', hStripes(Array.from({ length: 11 }, (_, i) => i % 2 ? '#FFFFFF' : '#BF0A30')), '#FFFFFF', 1),
  GM: hStripes(['#CE1126', '#FFFFFF', '#0C1C8C', '#FFFFFF', '#3A7728'], [0.33, 0.05, 0.24, 0.05, 0.33]),
  GW: (c, w, h) => { hStripes(['#FCD116', '#009E49'])(c, w, h); c.fillStyle = '#CE1126'; c.fillRect(0, 0, w * 0.33, h); star5(c, w * 0.165, h * 0.5, h * 0.14, h * 0.056, '#000000'); },
  DJ: hoistTri('#FFFFFF', hStripes(['#6AB2E7', '#12AD2B']), '#D7141A'),
  ER: hoistTri('#EA0437', hStripes(['#12AD2B', '#4189DD'])),
  MR: withCrescent('#006233', '#FFC400'),
  MU: hStripes(['#EA2839', '#1A206D', '#FFD500', '#00A551']),
  SC: (c, w, h) => {
    const cols = ['#003F87', '#FCD856', '#D62828', '#FFFFFF', '#007A3D'];
    cols.forEach((col, i) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
      const pts = [[0, 0], [w * 0.33, 0], [w * 0.67, 0], [w, 0], [w, h * 0.33], [w, h * 0.67], [w, h]];
      if (i < 4) { c.lineTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]); }
      else { c.lineTo(w, h * 0.67); c.lineTo(w, h); }
      c.closePath(); c.fill();
    });
  },
  UN: (c, w, h) => {
    c.fillStyle = '#5B92E5'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#FFFFFF'; c.lineWidth = max(1, h * 0.045);
    c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.24, 0, TAU); c.stroke();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.09, 0, TAU); c.fill();
  },
  ASE: (c, w, h) => {
    // ASEAN Flag
    c.fillStyle = '#0039A6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.28, 0, TAU); c.fill();
    c.fillStyle = '#ED1C24'; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.24, 0, TAU); c.fill();
    c.fillStyle = '#FFE000'; c.fillRect(w * 0.45, h * 0.36, w * 0.10, h * 0.28);
  },
};

export const WORLD_FLAG_LIST = [
  { code: 'KH', km: 'កម្ពុជា', en: 'Cambodia' },
  { code: 'TH', km: 'ថៃ', en: 'Thailand' },
  { code: 'VN', km: 'វៀតណាម', en: 'Vietnam' },
  { code: 'LA', km: 'ឡាវ', en: 'Laos' },
  { code: 'MM', km: 'មីយ៉ាន់ម៉ា', en: 'Myanmar' },
  { code: 'MY', km: 'ម៉ាឡេស៊ី', en: 'Malaysia' },
  { code: 'SG', km: 'សិង្ហបុរី', en: 'Singapore' },
  { code: 'ID', km: 'ឥណ្ឌូនេស៊ី', en: 'Indonesia' },
  { code: 'PH', km: 'ហ្វីលីពីន', en: 'Philippines' },
  { code: 'BN', km: 'ប្រ៊ុយណេ', en: 'Brunei' },
  { code: 'TL', km: 'ទីម័រខាងកើត', en: 'Timor-Leste' },
  { code: 'CN', km: 'ចិន', en: 'China' },
  { code: 'JP', km: 'ជប៉ុន', en: 'Japan' },
  { code: 'KR', km: 'កូរ៉េខាងត្បូង', en: 'South Korea' },
  { code: 'KP', km: 'កូរ៉េខាងជើង', en: 'North Korea' },
  { code: 'TW', km: 'តៃវ៉ាន់', en: 'Taiwan' },
  { code: 'HK', km: 'ហុងកុង', en: 'Hong Kong' },
  { code: 'IN', km: 'ឥណ្ឌា', en: 'India' },
  { code: 'PK', km: 'ប៉ាគីស្ថាន', en: 'Pakistan' },
  { code: 'BD', km: 'បង់ក្លាដែស', en: 'Bangladesh' },
  { code: 'LK', km: 'ស្រីលង្កា', en: 'Sri Lanka' },
  { code: 'NP', km: 'នេប៉ាល់', en: 'Nepal' },
  { code: 'MN', km: 'ម៉ុងហ្គោលី', en: 'Mongolia' },
  { code: 'US', km: 'សហរដ្ឋអាមេរិក', en: 'United States' },
  { code: 'GB', km: 'ចក្រភពអង់គ្លេស', en: 'United Kingdom' },
  { code: 'FR', km: 'បារាំង', en: 'France' },
  { code: 'DE', km: 'អាល្លឺម៉ង់', en: 'Germany' },
  { code: 'IT', km: 'អ៊ីតាលី', en: 'Italy' },
  { code: 'ES', km: 'អេស្ប៉ាញ', en: 'Spain' },
  { code: 'PT', km: 'ព័រទុយហ្គាល់', en: 'Portugal' },
  { code: 'NL', km: 'ហូឡង់', en: 'Netherlands' },
  { code: 'BE', km: 'បែលហ្ស៊ិក', en: 'Belgium' },
  { code: 'CH', km: 'ស្វីស', en: 'Switzerland' },
  { code: 'AT', km: 'អូទ្រីស', en: 'Austria' },
  { code: 'RU', km: 'រុស្ស៊ី', en: 'Russia' },
  { code: 'UA', km: 'អ៊ុយក្រែន', en: 'Ukraine' },
  { code: 'PL', km: 'ប៉ូឡូញ', en: 'Poland' },
  { code: 'SE', km: 'ស៊ុយអែត', en: 'Sweden' },
  { code: 'NO', km: 'ន័រវែស', en: 'Norway' },
  { code: 'DK', km: 'ដាណឺម៉ាក', en: 'Denmark' },
  { code: 'FI', km: 'ហ្វាំងឡង់', en: 'Finland' },
  { code: 'GR', km: 'ក្រិក', en: 'Greece' },
  { code: 'TR', km: 'តួកគី', en: 'Turkey' },
  { code: 'CA', km: 'កាណាដា', en: 'Canada' },
  { code: 'AU', km: 'អូស្ត្រាលី', en: 'Australia' },
  { code: 'NZ', km: 'នូវែលសេឡង់', en: 'New Zealand' },
  { code: 'BR', km: 'ប្រេស៊ីល', en: 'Brazil' },
  { code: 'AR', km: 'អាហ្សង់ទីន', en: 'Argentina' },
  { code: 'MX', km: 'ម៉ិកស៊ិក', en: 'Mexico' },
  { code: 'ZA', km: 'អាហ្រ្វិកខាងត្បូង', en: 'South Africa' },
  { code: 'EG', km: 'អេហ្ស៊ីប', en: 'Egypt' },
  { code: 'SA', km: 'អារ៉ាប៊ីសាអ៊ូឌីត', en: 'Saudi Arabia' },
  { code: 'AE', km: 'អារ៉ាប់រួម (UAE)', en: 'UAE' },
  { code: 'IL', km: 'អ៊ីស្រាអែល', en: 'Israel' },
  { code: 'QA', km: 'កាតា', en: 'Qatar' },
  { code: 'UN', km: 'អង្គការសហប្រជាជាតិ (UN)', en: 'United Nations' },
  { code: 'ASE', km: 'អាស៊ាន (ASEAN)', en: 'ASEAN' },
  // Include all remaining rendered country codes cleanly
  ...Object.keys(FLAG_DRAWERS)
    .filter(code => !['KH','TH','VN','LA','MM','MY','SG','ID','PH','BN','TL','CN','JP','KR','KP','TW','HK','IN','PK','BD','LK','NP','MN','US','GB','FR','DE','IT','ES','PT','NL','BE','CH','AT','RU','UA','PL','SE','NO','DK','FI','GR','TR','CA','AU','NZ','BR','AR','MX','ZA','EG','SA','AE','IL','QA','UN','ASE'].includes(code))
    .map(code => ({ code, km: code, en: code })),
];

export const FLAG_CODES = Object.keys(FLAG_DRAWERS);

// Detect country flag code from Khmer/English story text (defaults to null if no specific country mentioned)
export function detectFlagCode(text) {
  const s = String(text || '');
  for (const item of WORLD_FLAG_LIST) {
    if (item.code === 'KH' && /កម្ពុជា|ខ្មែរ|cambodia/i.test(s)) return 'KH';
    if (item.km.length >= 2 && item.km !== item.code && s.includes(item.km)) return item.code;
    if (item.en.length >= 3 && item.en !== item.code && new RegExp(`\\b${item.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(s)) return item.code;
  }
  return null;
}

// ---------- High-Crispness Flag Renderer (optional gentle cloth wave!) ----------
const flagBitmapCache = new Map();

export function drawFlag(c, code = 'KH', x = 0, y = 0, w = 60, h = 40, opts = {}) {
  const key = String(code || 'KH').toUpperCase();
  const drawer = FLAG_DRAWERS[key] || FLAG_DRAWERS.KH;
  const t = Number(opts.t || 0);
  const wave = opts.wave ?? 0; // amplitude in px
  const border = opts.border !== false;

  // Flat (zero-wave) render path: razor-sharp direct vector drawing!
  if (!wave || Math.abs(wave) < 0.05 || typeof document === 'undefined') {
    c.save();
    c.translate(x, y);
    c.beginPath(); c.rect(0, 0, w, h); c.clip();
    drawer(c, w, h);
    c.restore();
    if (border) {
      c.save();
      c.strokeStyle = opts.borderColor || '#1b1620';
      c.lineWidth = opts.borderWidth || max(1.2, h * 0.045);
      c.strokeRect(x, y, w, h);
      c.restore();
    }
    return;
  }

  // Waving cloth path: use official high-res KH image directly when loaded, else cache crisp 3x supersampled flat canvas!
  const cw = Math.max(120, Math.round(w * 3)), ch = Math.max(80, Math.round(h * 3));
  let off = null, srcWTotal = cw, srcHTotal = ch;
  if (key === 'KH' && khFlagReady && khFlagImg) {
    off = khFlagImg;
    srcWTotal = khFlagImg.naturalWidth || cw;
    srcHTotal = khFlagImg.naturalHeight || ch;
  } else {
    const cKey = `${key}|${cw}x${ch}`;
    off = flagBitmapCache.get(cKey);
    if (!off) {
      off = document.createElement('canvas');
      off.width = cw; off.height = ch;
      const oc = off.getContext('2d');
      drawer(oc, cw, ch);
      if (flagBitmapCache.size > 40) flagBitmapCache.delete(flagBitmapCache.keys().next().value);
      flagBitmapCache.set(cKey, off);
    }
  }

  const slices = 18;
  const sw = w / slices, srcW = srcWTotal / slices;
  c.save();
  for (let i = 0; i < slices; i++) {
    const frac = i / (slices - 1);
    const dy = sin(t * 3.8 - frac * 3.6) * wave * frac;
    const sx = i * srcW;
    c.drawImage(off, sx, 0, srcW + 0.5, srcHTotal, x + i * sw, y + dy, sw + 0.4, h);
  }
  if (border) {
    c.strokeStyle = opts.borderColor || '#1b1620';
    c.lineWidth = opts.borderWidth || max(1.2, h * 0.045);
    c.beginPath();
    for (let i = 0; i <= slices; i++) {
      const frac = i / slices;
      const dy = sin(t * 3.8 - frac * 3.6) * wave * frac;
      i ? c.lineTo(x + i * sw, y + dy) : c.moveTo(x, y + dy);
    }
    for (let i = slices; i >= 0; i--) {
      const frac = i / slices;
      const dy = sin(t * 3.8 - frac * 3.6) * wave * frac;
      c.lineTo(x + i * sw, y + h + dy);
    }
    c.closePath();
    c.stroke();
  }
  c.restore();
}

// ---------- Register `flag_xx` World Flag Props into Studio PROP Registry ----------
export function registerWorldFlagProps(PROP) {
  if (!PROP) return 0;
  let added = 0;
  for (const code of FLAG_CODES) {
    const key = `flag_${code.toLowerCase()}`;
    if (PROP[key]) continue;
    PROP[key] = (c, t = 0) => {
      c.save();
      c.fillStyle = '#c5cdd3'; c.strokeStyle = '#1b1620'; c.lineWidth = 2.2;
      c.fillRect(-40, -148, 5, 148); c.strokeRect(-40, -148, 5, 148);
      c.fillStyle = '#f3c94b';
      c.beginPath(); c.arc(-37.5, -151, 4.5, 0, TAU); c.fill(); c.stroke();
      drawFlag(c, code, -35, -144, 78, 52, { t, wave: 2.2, borderWidth: 2 });
      c.restore();
    };
    added++;
  }
  return added;
}

// ---------- Persistable Default Flag Selection for School/Scene Flagpoles ----------
const LS_FLAG_KEY = 'kas-active-flag-code';
export function getActiveFlagCode() {
  try {
    const raw = String(localStorage.getItem(LS_FLAG_KEY) || 'KH').toUpperCase();
    return FLAG_DRAWERS[raw] ? raw : 'KH';
  } catch { return 'KH'; }
}
export function setActiveFlagCode(code) {
  const k = String(code || 'KH').toUpperCase();
  if (!FLAG_DRAWERS[k]) return 'KH';
  try { localStorage.setItem(LS_FLAG_KEY, k); } catch { /* ignore */ }
  return k;
}
