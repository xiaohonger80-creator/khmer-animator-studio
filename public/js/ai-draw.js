// Client-side registry & Canvas renderer for AI-drawn objects, locations, and characters.
// Plugs dynamically into PLACES/SETS, PROPS/INFO/PROP/inHand/ACTIONS, and LOOKS/LOOK/LOOK_KM
// without modifying any built-in studio asset or behavior.
import { PLACES, PROPS, LOOKS, ACTIONS } from './catalog.js';
import { syncCustomThing } from './names.js';
import { SETS, PROP, INDOOR } from './places.js';
import { LOOK, inHand } from './rig.js';
import { PLACE } from './cuts.js';
import { LOOK_KM } from './paste.js';
import { syncCustomLook } from './people.js';

const { sin, cos, abs, min, max, PI } = Math;
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const state = {
  assets: [],
  byKey: new Map(),
  engines: {},
  config: {},
  loaded: false,
  listeners: new Set(),
};

export const getAiState = () => state;
export const getAiAssets = () => state.assets;
export const onAiAssetsChange = fn => { state.listeners.add(fn); return () => state.listeners.delete(fn); };
const emit = () => { for (const fn of state.listeners) { try { fn(state); } catch (e) { console.error(e); } } };

// ---------- image loading & smart white/solid background cutout ----------
function loadImage(src) {
  return new Promise((ok, no) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      try { if (img.decode) await img.decode(); } catch { /* already loaded */ }
      ok(img);
    };
    img.onerror = () => no(new Error('អានរូបភាពមិនបាន'));
    img.src = src;
  });
}

function makeCutoutCanvas(img) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (!w || !h) return img;
  const maxDim = 768, sc = min(1, maxDim / max(w, h));
  const cw = max(1, Math.round(w * sc)), ch = max(1, Math.round(h * sc));
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, cw, ch);
  const im = ctx.getImageData(0, 0, cw, ch), d = im.data;
  // Detect uniform corner background color (typical for AI raster image generators)
  const sample = (x, y) => { const i = (y * cw + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
  const corners = [sample(1, 1), sample(cw - 2, 1), sample(1, ch - 2), sample(cw - 2, ch - 2)];
  // Already transparent? Keep as is!
  if (corners.every(c => c[3] < 40)) return cv;
  const bg = corners[0];
  const dist = (r, g, b) => abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]);
  // Require at least 3 corners to match the backdrop so we never eat into full-bleed art
  const matchCorners = corners.filter(c => c[3] > 200 && dist(c[0], c[1], c[2]) < 75).length;
  if (matchCorners < 3) return cv;

  // BFS flood-fill from image border only (preserves white eyes/shirts inside the silhouette!)
  const seen = new Uint8Array(cw * ch);
  const q = new Int32Array(cw * ch);
  let head = 0, tail = 0;
  const push = (x, y) => {
    const idx = y * cw + x;
    if (seen[idx]) return;
    const p = idx * 4, dd = dist(d[p], d[p + 1], d[p + 2]);
    if (d[p + 3] < 20 || dd < 82) { seen[idx] = 1; q[tail++] = idx; }
  };
  for (let x = 0; x < cw; x++) { push(x, 0); push(x, ch - 1); }
  for (let y = 0; y < ch; y++) { push(0, y); push(cw - 1, y); }
  while (head < tail) {
    const idx = q[head++], x = idx % cw, y = (idx - x) / cw;
    const p = idx * 4, dd = dist(d[p], d[p + 1], d[p + 2]);
    d[p + 3] = dd < 48 ? 0 : Math.round(((dd - 48) / 34) * d[p + 3]);
    if (x > 0) push(x - 1, y);
    if (x < cw - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < ch - 1) push(x, y + 1);
  }
  ctx.putImageData(im, 0, 0);
  return cv;
}

const fileUrl = (name, ver) => `/api/ai-assets/file/${encodeURIComponent(name)}?v=${encodeURIComponent(ver || '')}`;

async function loadDrawable(name, ver, { cutout = false, inline } = {}) {
  if (!name) return null;
  let src = fileUrl(name, ver);
  if (inline && inline[name]) {
    const val = inline[name];
    src = val.startsWith('data:') ? val : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(val);
  }
  const img = await loadImage(src);
  return cutout ? makeCutoutCanvas(img) : img;
}

const imgSize = d => ({
  w: d.naturalWidth || d.width || 240,
  h: d.naturalHeight || d.height || 240,
});

// ---------- ambient live effects for AI locations ----------
function drawPlaceFx(c, S, fx) {
  if (!fx || fx === 'none') return;
  const { W, H, u, h, g, t } = S;
  c.save();
  if (fx === 'fireflies' || fx === 'sparkles') {
    const col = fx === 'sparkles' ? '#fff6c2' : '#ffe98a';
    for (let i = 0; i < 18; i++) {
      const a = max(0, sin(t * (1.2 + (i % 3) * 0.45) + i * 2.1));
      c.globalAlpha = a * (fx === 'sparkles' ? 0.9 : 0.75);
      const x = ((i * 97.3) % 100) / 100 * W + sin(t * 0.6 + i) * 26 * u;
      const y = h * 0.25 + ((i * 53.7) % 100) / 100 * (g - h * 0.2) + cos(t * 0.8 + i) * 16 * u;
      if (fx === 'sparkles') {
        const r = (4 + (i % 3) * 3) * u * a;
        c.strokeStyle = col; c.lineWidth = 2 * u;
        c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
      } else {
        const gr = c.createRadialGradient(x, y, 0, x, y, 13 * u);
        gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gr; c.fillRect(x - 13 * u, y - 13 * u, 26 * u, 26 * u);
      }
    }
  } else if (fx === 'ripples') {
    c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 2.4 * u; c.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const y = h + 14 * u + ((i * 37) % 70) / 100 * (g - h - 24 * u);
      const x = ((((i * 173) % 100) / 100 * W + t * (16 + (i % 4) * 7) * u) % (W + 80)) - 40;
      const w = (20 + (i % 4) * 10) * u;
      c.globalAlpha = 0.28 + 0.45 * abs(sin(t * 1.4 + i));
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 4 * u, x + w, y); c.stroke();
    }
  } else if (fx === 'petals' || fx === 'snow') {
    const n = fx === 'snow' ? 36 : 18;
    for (let i = 0; i < n; i++) {
      const k = (t * (0.09 + (i % 4) * 0.025) + i * 0.173) % 1;
      const x = (((i * 137.5) % 100) / 100 * W + sin(t * 1.4 + i) * 34 * u + t * 18 * u) % (W + 40) - 20;
      const y = k * (H + 40) - 20;
      c.save(); c.translate(x, y); c.rotate(t * 1.6 + i);
      c.fillStyle = fx === 'snow' ? 'rgba(255,255,255,.85)' : ['#f8b8cc', '#ffd9e4', '#ffe998'][i % 3];
      c.beginPath();
      if (fx === 'snow') c.arc(0, 0, (2.5 + (i % 3) * 1.5) * u, 0, PI * 2);
      else c.ellipse(0, 0, 7 * u, 3.6 * u, 0, 0, PI * 2);
      c.fill(); c.restore();
    }
  } else if (fx === 'bubbles') {
    for (let i = 0; i < 20; i++) {
      const k = (t * (0.12 + (i % 4) * 0.03) + i * 0.21) % 1;
      const x = ((i * 89.3) % 100) / 100 * W + sin(t * 2 + i) * 14 * u;
      const y = H - k * (H + 40);
      const r = (4 + (i % 4) * 3) * u;
      c.strokeStyle = 'rgba(210,250,255,.65)'; c.lineWidth = 1.8 * u;
      c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.stroke();
    }
  } else if (fx === 'lanterns') {
    const n = max(4, Math.round(W / (170 * u)));
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n * W, y = (100 + (i % 2) * 30 + sin(t * 1.4 + i) * 6) * u;
      const gr = c.createRadialGradient(x, y, 0, x, y, 60 * u);
      gr.addColorStop(0, `rgba(255,210,120,${0.48 + 0.1 * sin(t * 3 + i)})`);
      gr.addColorStop(1, 'rgba(255,210,120,0)');
      c.fillStyle = gr; c.fillRect(x - 60 * u, y - 60 * u, 120 * u, 120 * u);
    }
  } else if (fx === 'steam') {
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3 * u; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.35 + i / 6) % 1;
      const x = W * (0.45 + (i % 3) * 0.08) + sin(t * 2 + i) * 6 * u;
      const y = h - 40 * u - k * 55 * u;
      c.globalAlpha = sin(k * PI) * 0.65;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8 * u, y - 14 * u, x, y - 28 * u); c.stroke();
    }
  }
  c.restore();
}

// ---------- registration into live studio engine ----------
function removePlaceRegex(key) {
  for (let i = PLACE.length - 1; i >= 0; i--) {
    if (PLACE[i][1] === key) PLACE.splice(i, 1);
  }
}

export function unregisterAsset(key) {
  if (!key || !key.startsWith('ai_')) return;
  delete PLACES[key];
  delete SETS[key];
  INDOOR.delete(key);
  removePlaceRegex(key);

  const pi = PROPS.indexOf(key);
  if (pi >= 0) PROPS.splice(pi, 1);
  syncCustomThing(key, null);
  delete PROP[key];
  delete inHand[key];
  delete ACTIONS['hold:' + key];

  const li = LOOKS.indexOf(key);
  if (li >= 0) LOOKS.splice(li, 1);
  delete LOOK[key];
  delete LOOK_KM[key];
  syncCustomLook(key, null);

  state.byKey.delete(key);
}

export async function registerAsset(asset, inline = null) {
  if (!asset?.key || !asset.key.startsWith('ai_')) return;
  unregisterAsset(asset.key);
  const ver = asset.updatedAt || asset.createdAt || '1';

  if (asset.type === 'place') {
    const img = await loadDrawable(asset.file, ver, { inline });
    const { w: iw, h: ih } = imgSize(img);
    PLACES[asset.key] = asset.name_km || asset.name_en || asset.key;
    if (asset.indoor) INDOOR.add(asset.key); else INDOOR.delete(asset.key);

    const words = [...new Set([asset.name_km, ...(asset.words_km || []), asset.name_en, ...(asset.words_en || [])])]
      .map(s => String(s || '').trim()).filter(s => s.length >= 2)
      .sort((a, b) => b.length - a.length);
    if (words.length) {
      const pattern = words.map(w => (/[a-z]/i.test(w) && !/[ក-៿]/.test(w) ? `\\b${escRe(w)}\\b` : escRe(w))).join('|');
      PLACE.unshift([new RegExp(pattern, 'i'), asset.key]);
    }

    SETS[asset.key] = {
      back(c, S) {
        if (!asset.skyTransparent) {
          c.fillStyle = asset.groundColor || '#1d2230';
          c.fillRect(0, 0, S.W, S.H);
        }
        const sc = max(S.W / iw, S.H / ih);
        const dw = iw * sc, dh = ih * sc;
        const dx = (S.W - dw) / 2;
        // Align artwork's horizon (61% down) with stage horizon S.h without leaving any gap
        const dy = min(0, max(S.H - dh, S.h - dh * 0.61));
        c.drawImage(img, dx, dy, dw, dh);
      },
      live(c, S) { drawPlaceFx(c, S, asset.fx); },
    };
    state.byKey.set(asset.key, { asset, img });
    return;
  }

  if (asset.type === 'object') {
    const img = await loadDrawable(asset.file, ver, { cutout: Boolean(asset.cutout), inline });
    const { w: iw, h: ih } = imgSize(img);
    const w = Number(asset.w) || 60, h = Number(asset.h) || 85;
    if (!PROPS.includes(asset.key)) PROPS.push(asset.key);
    syncCustomThing(asset.key, {
      kind: asset.kind || 'thing',
      km: [...new Set([asset.name_km, ...(asset.words_km || [])].filter(Boolean))],
      en: [...new Set([asset.name_en, ...(asset.words_en || [])].filter(Boolean))],
      w, h,
      ...(asset.hand ? { hand: true } : {}),
      ...(asset.out ? { out: true } : {}),
      ...(asset.air ? { air: true } : {}),
      ...(asset.roam ? { roam: true } : {}),
      ...(asset.water ? { water: true } : {}),
      ...(asset.back ? { back: true } : {}),
    });

    const drawFn = (c, t = 0, m = {}) => {
      c.save();
      const anim = asset.anim || 'none';
      if (anim === 'bob') {
        c.translate(0, sin(t * 2.2) * 3.5);
        c.rotate(sin(t * 1.5) * 0.025);
      } else if (anim === 'sway') {
        c.rotate(sin(t * 1.8) * 0.05);
      } else if (anim === 'float') {
        c.translate(0, -14 + sin(t * 2.4) * 7);
      } else if (anim === 'pulse') {
        const s = 1 + sin(t * 3) * 0.03;
        c.scale(s, s);
      } else if (anim === 'glow' || anim === 'flicker') {
        const r = max(w, h) * 1.15;
        const a = anim === 'flicker' ? 0.42 + 0.12 * sin(t * 11) : 0.36 + 0.1 * sin(t * 2.8);
        const g = c.createRadialGradient(0, -h * 0.5, 4, 0, -h * 0.5, r);
        g.addColorStop(0, asset.glowColor || '#ffe28a');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.save(); c.globalAlpha = a; c.fillStyle = g;
        c.fillRect(-r, -h * 0.5 - r, r * 2, r * 2);
        c.restore();
        if (anim === 'glow') c.translate(0, sin(t * 2.2) * 3);
      }
      if (m?.go > 0.08) {
        c.translate(0, -abs(sin(t * 8)) * 5 * m.go);
      }
      const scale = min((w * 2) / iw, h / ih);
      const dw = iw * scale, dh = ih * scale;
      c.drawImage(img, -dw / 2, -dh, dw, dh);
      c.restore();
    };

    PROP[asset.key] = drawFn;
    if (asset.hand) {
      inHand[asset.key] = { f: drawFn, h };
      ACTIONS['hold:' + asset.key] = 'កាន់' + (asset.name_km || asset.name_en);
    }
    state.byKey.set(asset.key, { asset, img });
    return;
  }

  if (asset.type === 'character') {
    if (!LOOKS.includes(asset.key)) LOOKS.push(asset.key);
    LOOK_KM[asset.key] = asset.name_km || asset.name_en || asset.key;
    const words = [...new Set([asset.name_km, ...(asset.words_km || []), asset.name_en, ...(asset.words_en || [])].filter(Boolean))];
    syncCustomLook(asset.key, words, asset.gender === 'f');

    const baseRig = { ...(asset.rig || {}), scale: Number(asset.rig?.scale) || 0.96 };
    if (asset.renderMode === 'sprite' && asset.file) {
      const spriteImg = await loadDrawable(asset.file, ver, { cutout: Boolean(asset.cutout), inline });
      const { w: iw, h: ih } = imgSize(spriteImg);
      const targetH = 188, sc = targetH / ih, dw = iw * sc, dh = targetH;
      baseRig._customSprite = (c, st) => {
        const p = st.pose || {}, scAll = st.scale * baseRig.scale;
        c.save();
        if (!st.noShadow) {
          c.fillStyle = 'rgba(24,14,30,.24)';
          c.beginPath(); c.ellipse(0, 2, 36 * scAll, 8 * scAll, 0, 0, PI * 2); c.fill();
        }
        if (st.alpha !== undefined) c.globalAlpha = st.alpha;
        c.scale(scAll * st.dir, scAll);
        const talkPop = (st.mouth || 0) * 4.5;
        const breathe = sin((st.t || 0) * 2.4 + (st.seed || 0)) * 0.018;
        c.translate(0, (p.y || 0) + (p.bob || 0) * 0.35 - talkPop);
        if (p.rot) { c.translate(80, -24); c.rotate(p.rot); }
        else c.rotate((p.lean || 0) * 0.45);
        c.scale(1 - breathe * 0.5, 1 + breathe + (st.mouth || 0) * 0.03);
        c.drawImage(spriteImg, -dw / 2, -dh, dw, dh);
        // Emotion micro-cues
        const emo = st.emo || p.emo;
        if (emo === 'sad') {
          const d = ((st.t || 0) * 0.9 + (st.seed || 0)) % 1;
          c.fillStyle = `rgba(120,200,245,${0.9 - d * 0.6})`;
          c.beginPath(); c.ellipse(12, -dh * 0.72 + d * 24, 3, 4.5, 0, 0, PI * 2); c.fill();
        } else if (emo === 'angry') {
          c.strokeStyle = '#d8342f'; c.lineWidth = 3;
          c.beginPath(); c.moveTo(-26, -dh * 0.92); c.lineTo(-14, -dh * 0.84); c.moveTo(-14, -dh * 0.92); c.lineTo(-26, -dh * 0.84); c.stroke();
        }
        c.restore();
      };
      LOOK[asset.key] = baseRig;
      state.byKey.set(asset.key, { asset, img: spriteImg });
      return;
    }

    // Rigged puppet + custom AI SVG overlays (head / back / front)
    const [headImg, backImg, frontImg] = await Promise.all([
      loadDrawable(asset.headSvgFile, ver, { inline }).catch(() => null),
      loadDrawable(asset.backSvgFile, ver, { inline }).catch(() => null),
      loadDrawable(asset.frontSvgFile, ver, { inline }).catch(() => null),
    ]);
    if (headImg) {
      baseRig._headLayer = (c) => { c.drawImage(headImg, -60, -60, 120, 120); };
    }
    if (backImg) {
      baseRig._backLayer = (c, st, hip, lean) => {
        c.save();
        c.translate(hip[0], hip[1]);
        c.rotate(lean + sin((st.t || 0) * 2.5 + (st.seed || 0)) * 0.03);
        c.drawImage(backImg, -80, -105, 160, 160);
        c.restore();
      };
    }
    if (frontImg) {
      baseRig._frontLayer = (c, _st, hip, lean) => {
        c.save();
        c.translate(hip[0], hip[1]);
        c.rotate(lean);
        c.drawImage(frontImg, -60, -80, 120, 120);
        c.restore();
      };
    }
    LOOK[asset.key] = baseRig;
    state.byKey.set(asset.key, { asset, headImg, backImg, frontImg });
  }
}

// ---------- Server API wrappers ----------
export async function loadAiAssets() {
  try {
    const r = await fetch('/api/ai-assets');
    if (!r.ok) return state;
    const j = await r.json();
    state.engines = j.engines || {};
    state.config = j.config || {};
    const list = Array.isArray(j.assets) ? j.assets : [];
    for (const old of state.assets) {
      if (!list.some(a => a.key === old.key)) unregisterAsset(old.key);
    }
    state.assets = list;
    await Promise.all(list.map(a => registerAsset(a).catch(e => console.error('[ai-draw load]', a.key, e))));
    state.loaded = true;
    emit();
  } catch (e) {
    console.error('[ai-draw] load failed:', e);
  }
  return state;
}

export async function requestAiDraw(params) {
  const r = await fetch('/api/ai-assets/draw', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'AI គូររូបមិនបាន');
  if (j.saved && j.asset) {
    await registerAsset(j.asset);
    const idx = state.assets.findIndex(a => a.id === j.asset.id);
    if (idx >= 0) state.assets[idx] = j.asset; else state.assets.push(j.asset);
    emit();
  }
  return j;
}

export async function requestAiUpload(params) {
  const r = await fetch('/api/ai-assets/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'រក្សាទុកមិនបាន');
  if (j.asset) {
    await registerAsset(j.asset);
    const idx = state.assets.findIndex(a => a.id === j.asset.id);
    if (idx >= 0) state.assets[idx] = j.asset; else state.assets.push(j.asset);
    emit();
  }
  return j;
}

export async function requestAiDelete(id) {
  const target = state.assets.find(a => a.id === id);
  const r = await fetch('/api/ai-assets/' + encodeURIComponent(id), { method: 'DELETE' });
  if (!r.ok) throw new Error('លុបមិនបាន');
  if (target) unregisterAsset(target.key);
  state.assets = state.assets.filter(a => a.id !== id);
  emit();
}

export async function requestDetectMissing(text, deep = false) {
  const r = await fetch('/api/ai-assets/detect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, deep }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'ពិនិត្យមិនបាន');
  return j.missing || [];
}

export async function saveAiConfig(patch) {
  const r = await fetch('/api/ai-assets/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'រក្សាទុកការកំណត់មិនបាន');
  state.config = j.config || {};
  state.engines = j.engines || {};
  emit();
  return j;
}
