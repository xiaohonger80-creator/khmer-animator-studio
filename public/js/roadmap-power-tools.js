// Roadmap Power Tools Suite — pure, zero-DOM, testable helpers covering high-impact items across all 10 categories:
//   Cat 1 (#1,#2,#3,#8): Story Structure Validator, Anti-Cliché Scan, Khmer Dialogue Polisher, Long-Beat Splitter
//   Cat 2 (#14,#15):     180-Degree & Eye-Line Continuity Auditor
//   Cat 3 (#26,#29):     Unknown English Word Detector & Voice Consistency Checker
//   Cat 4 (#34,#38,#39): Spatial Stereo Panning & Comedy Rimshot Cue Detector
//   Cat 5 (#41,#48,#50): 4 Styled Caption Presets, .ass SubStation Alpha Exporter & CPS Readability Scorer
//   Cat 6 (#58,#60):     Time-of-Day Color Harmony & Harmonious Character Outfit Palette Generator
//   Cat 7 (#62,#63,#70): Pattern-Interrupt (>6s) Timer, Seamless Loop Checker & Progress Bar Themes
//   Cat 8 (#79,#80):     Global Khmer Find & Replace & Template Story Recipe Builder
//   Cat 9 (#83,#89,#90): Pre-Export ETA/Encoder Estimator, Upload Metadata CSV/JSON + Chapters & MP4 Integrity Verifier

const segKm = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('km', { granularity: 'word' })
  : null;

const { max, min, round, floor, abs } = Math;
const clamp = (v, a, b) => max(a, min(b, v));

// ---------- Cat 1: Story Quality & Khmer Dialogue Polish ----------
const CLICHE_PHRASES = [
  'កាលពីព្រេងនាយ', 'រស់នៅដោយសុខសាន្តជារៀងរហូត', 'ចុងបញ្ចប់គាត់បានភ្ញាក់ពីគេង',
  'once upon a time', 'happily ever after', 'it was all a dream',
];
const CONFLICT_RE = /បញ្ហា|ឈ្លោះ|ភ័យ|គ្រោះ|បាត់|បរាជ័យ|ខឹង|សាកល្បង|យំ|ស្ទើរ|conflict|problem|danger|lost|fear|angry|fail/i;
const TWIST_RE = /ស្រាប់តែ|ប៉ុន្តែ|តែមិននឹកស្មាន|តាមពិត|អាថ៌កំបាំង|suddenly|but|secret|truth|twist|actually|turns out/i;
const RESOLVE_RE = /ទីបំផុត|ដោះស្រាយ|យល់ព្រម|សុំទោស|អរគុណ|មេរៀន|ចងចាំ|finally|solved|lesson|thank|sorry|remember/i;

export function validateStoryStructure(story) {
  const scenes = Array.isArray(story?.scenes) ? story.scenes : [];
  const allBeats = scenes.flatMap(s => (s.beats || []).filter(b => b.who !== '-'));
  const allText = allBeats.map(b => `${b.km || ''} ${b.en || ''}`).join(' ');
  const firstText = allBeats.slice(0, 2).map(b => `${b.km || ''} ${b.en || ''}`).join(' ');
  const midText = allBeats.slice(floor(allBeats.length * 0.25), max(1, floor(allBeats.length * 0.85))).map(b => `${b.km || ''} ${b.en || ''}`).join(' ');
  const endText = allBeats.slice(max(0, allBeats.length - 4)).map(b => `${b.km || ''} ${b.en || ''}`).join(' ');

  const hasHook = firstText.trim().length >= 8 && (/[!?…]/.test(firstText) || scenes.length >= 2);
  const hasConflict = CONFLICT_RE.test(midText) || CONFLICT_RE.test(allText);
  const hasTwist = TWIST_RE.test(midText) || TWIST_RE.test(endText);
  const hasResolution = RESOLVE_RE.test(endText);
  const cliches = CLICHE_PHRASES.filter(p => allText.toLowerCase().includes(p.toLowerCase()));
  const longBeats = allBeats.filter(b => (b.km || '').length > 180).length;

  let score = 20;
  if (hasHook) score += 20;
  if (hasConflict) score += 20;
  if (hasTwist) score += 20;
  if (hasResolution) score += 20;
  score -= min(20, cliches.length * 8 + longBeats * 3);

  return {
    score: clamp(score, 0, 100),
    hasHook, hasConflict, hasTwist, hasResolution,
    cliches,
    longBeats,
    totalScenes: scenes.length,
    totalBeats: allBeats.length,
  };
}

export function polishKhmerDialogue(text) {
  let s = String(text || '').trim();
  if (!s) return s;
  // Smooth robotic literal translations into warm natural spoken Khmer
  s = s.replace(/តើអ្នកសុខសប្បាយជាទេ\s*\?/g, 'សុខសប្បាយអត់?');
  s = s.replace(/ខ្ញុំមានអារម្មណ៍ថា/g, 'ខ្ញុំមានអារម្មណ៍ថាម៉េចដឹងអត់ ');
  s = s.replace(/សូមអរគុណច្រើនសម្រាប់/g, 'អរគុណច្រើនណា ចំពោះ');
  s = s.replace(/មិនគួរឱ្យជឿទេ/g, 'មិនគួរឱ្យជឿសោះ');
  s = s.replace(/។។+/g, '។').replace(/!{2,}/g, '!').replace(/\?{2,}/g, '?');
  s = s.replace(/[ \t]{2,}/g, ' ').trim();
  return s;
}

export function splitLongBeatText(text, maxChars = 160) {
  const s = String(text || '').trim();
  if (s.length <= maxChars) return s ? [s] : [];
  const words = segKm && /[\u1780-\u17FF]/.test(s)
    ? [...segKm.segment(s)].map(x => x.segment)
    : s.split(/(\s+)/);
  const chunks = [];
  let buf = '';
  for (const w of words) {
    if (buf.length + w.length > maxChars && buf.trim()) {
      chunks.push(buf.trim());
      buf = w.trimStart();
    } else {
      buf += w;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks;
}

// ---------- Cat 2 & 7: Continuity, Eye-Line & 6s Pattern-Interrupt Audit ----------
export function auditCameraContinuity(tl) {
  const issues = [];
  let staticLong = 0;
  let flips = 0;
  for (const sg of tl?.segs || []) {
    if (!sg?.scene) continue;
    const shots = Array.isArray(sg.shots) ? sg.shots : [];
    for (let i = 0; i < shots.length; i++) {
      const t0 = shots[i].t ?? sg.t0;
      const t1 = i + 1 < shots.length ? (shots[i + 1].t ?? sg.t1) : sg.t1;
      if (t1 - t0 > 6.0) {
        staticLong++;
        issues.push({ type: 'pattern-interrupt', sec: Number((t1 - t0).toFixed(1)), msg: `ឈុត «${sg.scene.title?.km || sg.scene.place}» គ្មានការប្តូរមុំកាមេរ៉ា ${(t1 - t0).toFixed(1)}s (>6s)` });
      }
    }
    // Check 180-degree actor ordering stability inside a single dialogue scene
    const prevOrder = new Map();
    for (const role of Object.keys(sg.tracks || {})) {
      const tr = sg.tracks[role] || [];
      if (tr.length) prevOrder.set(role, tr[0].x0);
    }
    const roles = [...prevOrder.keys()];
    if (roles.length === 2) {
      const [a, b] = roles;
      const trA = sg.tracks[a] || [], trB = sg.tracks[b] || [];
      const initDiff = (trA[0]?.x0 ?? 0) - (trB[0]?.x0 ?? 0);
      const endDiff = (trA.at(-1)?.x1 ?? 0) - (trB.at(-1)?.x1 ?? 0);
      if (abs(initDiff) > 0.25 && abs(endDiff) > 0.25 && Math.sign(initDiff) !== Math.sign(endDiff)) {
        flips++;
        issues.push({ type: '180-rule', msg: `តួអង្គ ${a} ↔ ${b} ប្តូរខាងឆ្វេង-ស្តាំក្នុងឈុត «${sg.scene.title?.km || sg.scene.place}»` });
      }
    }
  }
  return { ok: issues.length === 0, staticLong, flips, issues: issues.slice(0, 12) };
}

// ---------- Cat 3: Unknown English Word Detector & Voice Consistency ----------
const COMMON_OK_EN = new Set([
  'ai', 'tts', 'srt', 'ass', 'mp4', 'mp3', 'wav', 'hd', 'fhd', 'ok', 'ui', 'ux', 'api', 'url',
  'app', 'pro', 'plus', 'live', 'like', 'share', 'follow', 'comment', 'video', 'audio', 'voice',
  'chatgpt', 'facebook', 'youtube', 'tiktok', 'telegram', 'instagram', 'google', 'wifi', 'khmer',
  'cambodia', 'studio', 'animator', 'online', 'offline', 'free', 'sale', 'promo', 'inbox',
  'email', 'link', 'page', 'click', 'file', 'folder', 'save', 'edit', 'test', 'smart', 'auto',
]);

export function detectUnknownEnglishWords(story, extraKnown = []) {
  const known = new Set([...COMMON_OK_EN, ...extraKnown.map(x => String(x).toLowerCase())]);
  const counts = new Map();
  for (const sc of story?.scenes || []) {
    for (const b of sc.beats || []) {
      if (b.who === '-') continue;
      const matches = String(b.km || '').match(/\b[A-Za-z][A-Za-z0-9'-]{2,}\b/g) || [];
      for (const w of matches) {
        const lw = w.toLowerCase();
        if (!known.has(lw)) counts.set(w, (counts.get(w) || 0) + 1);
      }
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([word, count]) => ({ word, count }));
}

export function checkVoiceConsistency(tl) {
  const seen = new Map();
  const warnings = [];
  for (const b of tl?.beats || []) {
    if (!b?.who || b.who === '-' || !b.clip) continue;
    const sig = `${b.clip.provider || ''}|${b.clip.voice || ''}|${b.clip.pitch || ''}`;
    if (!seen.has(b.who)) seen.set(b.who, sig);
    else if (seen.get(b.who) !== sig) {
      warnings.push({ role: b.who, expected: seen.get(b.who), got: sig });
    }
  }
  return { consistent: warnings.length === 0, warnings };
}

// ---------- Cat 4: Spatial Stereo Panning & Comedy Rimshot Auto-Cues ----------
export function computeStereoPan(actorX = 0) {
  return Number(clamp(Number(actorX || 0) * 0.38, -0.45, 0.45).toFixed(3));
}

const COMEDY_RE = /ហាហា|សើច|ហួសចិត្ត|ច្រឡំ|ភ្លេច|ចាញ់បោក|ដួល|ស្អី|កំប្លែង|haha|laugh|oops|prank|joke|slip|funny/i;
export function detectComedyCueBeats(tl) {
  const hits = [];
  for (const b of tl?.beats || []) {
    if (!b || b.who === '-') continue;
    if (COMEDY_RE.test(`${b.km || ''} ${b.en || ''}`) || (b.acts || []).some(a => a.action === 'laugh')) {
      hits.push({ id: b.id, t: Number((b.v0 ?? b.t0 ?? 0).toFixed(2)), kind: 'rimshot', text: String(b.km || b.en || '').slice(0, 48) });
    }
  }
  return hits;
}

// ---------- Cat 5: Caption Presets, .ass Export & CPS Readability Scorer ----------
export const CAPTION_PRESETS = {
  'classic-gold':   { id: 'classic-gold',   km: 'Khmer Gold (បុរាណ)',     font: 'Kantumruy Pro', size: 46, primary: '#FFFFFF', accent: '#FFE94D', outline: '#17101C', back: '#000000', borderStyle: 1, outlineW: 4, shadow: 1 },
  'tiktok-bold':    { id: 'tiktok-bold',    km: 'TikTok Bold Box',       font: 'Kantumruy Pro', size: 50, primary: '#FFFFFF', accent: '#FACC15', outline: '#0F172A', back: '#0F172A', borderStyle: 3, outlineW: 8, shadow: 0 },
  'minimal-shadow': { id: 'minimal-shadow', km: 'Minimal Shadow (កុន)',   font: 'Battambang',    size: 40, primary: '#F8FAFC', accent: '#7DD3FC', outline: '#0F172A', back: '#000000', borderStyle: 1, outlineW: 2, shadow: 2 },
  'kids-comic':     { id: 'kids-comic',     km: 'Kids Comic Bubble',     font: 'Hanuman',       size: 48, primary: '#FEF08A', accent: '#FB7185', outline: '#1E1B4B', back: '#312E81', borderStyle: 3, outlineW: 6, shadow: 1 },
};

function hexToAssColor(hex, alpha = 0) {
  const clean = String(hex || '#FFFFFF').replace('#', '').padEnd(6, 'F').slice(0, 6);
  const r = clean.slice(0, 2).toUpperCase();
  const g = clean.slice(2, 4).toUpperCase();
  const b = clean.slice(4, 6).toUpperCase();
  const a = clamp(round(alpha), 0, 255).toString(16).toUpperCase().padStart(2, '0');
  return `&H${a}${b}${g}${r}`;
}

function fmtAssTime(sec) {
  const cs = max(0, round(Number(sec || 0) * 100));
  const h = floor(cs / 360000);
  const m = floor(cs / 6000) % 60;
  const s = floor(cs / 100) % 60;
  const c = cs % 100;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}

export function exportAssSubtitles(tl, lang = 'km', presetId = 'classic-gold', { width = 1080, height = 1920, safeMarginPct = 14 } = {}) {
  const p = CAPTION_PRESETS[presetId] || CAPTION_PRESETS['classic-gold'];
  const marginV = max(36, round(height * clamp(safeMarginPct, 5, 32) / 100));
  const fontSize = round(p.size * (min(width, height) / 720));
  const primaryCol = hexToAssColor(p.primary, 0);
  const secCol = hexToAssColor(p.accent, 0);
  const outCol = hexToAssColor(p.outline, 0);
  const backCol = hexToAssColor(p.back, p.borderStyle === 3 ? 96 : 160);
  const title = String(tl?.story?.title?.[lang] || tl?.story?.title?.km || 'Khmer Animator Studio').replace(/\r?\n/g, ' ');

  const header = [
    '[Script Info]',
    `Title: ${title}`,
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'WrapStyle: 0',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,${p.font},${fontSize},${primaryCol},${secCol},${outCol},${backCol},-1,0,0,0,100,100,0,0,${p.borderStyle},${p.outlineW},${p.shadow},2,48,48,${marginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  const events = [];
  for (const b of tl?.beats || []) {
    if (!b || b.who === '-') continue;
    const raw = String(b[lang] || b.km || b.en || '').replace(/\r?\n/g, '\\N').replace(/[{}]/g, '').trim();
    if (!raw) continue;
    const t0 = b.t0 ?? b.v0 ?? 0;
    const t1 = max(t0 + 0.35, b.t1 ?? b.v1 ?? t0 + 1.5);
    const speaker = String(b.who || '').replace(/,/g, ' ');
    events.push(`Dialogue: 0,${fmtAssTime(t0)},${fmtAssTime(t1)},Default,${speaker},0,0,0,,${raw}`);
  }
  return '\uFEFF' + [...header, ...events, ''].join('\r\n');
}

export function scoreSubtitleCps(tl, lang = 'km') {
  const fast = [];
  let maxCps = 0;
  for (const b of tl?.beats || []) {
    if (!b || b.who === '-') continue;
    const txt = String(b[lang] || b.km || b.en || '').replace(/\s+/g, '');
    const dur = max(0.25, (b.v1 ?? b.t1 ?? 0) - (b.v0 ?? b.t0 ?? 0));
    const cps = txt.length / dur;
    if (cps > maxCps) maxCps = cps;
    if (cps > 18) fast.push({ id: b.id, cps: Number(cps.toFixed(1)), text: txt.slice(0, 40) });
  }
  return { ok: fast.length === 0, maxCps: Number(maxCps.toFixed(1)), tooFastCount: fast.length, fast: fast.slice(0, 8) };
}

// ---------- Cat 6: Time-of-Day Color Harmony & Character Palette Generator ----------
export function timeOfDayHarmony(time = 'day') {
  return {
    dawn:  { overlay: 'rgba(255, 204, 153, 0.08)', shadow: '#3b2434', accent: '#fde68a' },
    day:   { overlay: 'rgba(255, 255, 255, 0.00)', shadow: '#262030', accent: '#f3c94b' },
    dusk:  { overlay: 'rgba(251, 146, 60, 0.10)',  shadow: '#2b192c', accent: '#fb923c' },
    night: { overlay: 'rgba(30, 58, 138, 0.14)',   shadow: '#0c1222', accent: '#93c5fd' },
  }[time] || { overlay: 'rgba(255,255,255,0)', shadow: '#262030', accent: '#f3c94b' };
}

export function generateHarmoniousPalette(seed = 1) {
  const s = Math.abs(Math.floor(Number(seed) || 1));
  const baseHue = (s * 137.508) % 360;
  const hsl = (h, sat, lit) => `hsl(${Math.round((h + 360) % 360)}, ${sat}%, ${lit}%)`;
  return {
    primary: hsl(baseHue, 68, 52),
    secondary: hsl(baseHue + 150, 56, 46), // split-complementary harmony
    accent: hsl(baseHue + 32, 86, 64),
    dark: hsl(baseHue, 34, 20),
    light: hsl(baseHue, 32, 92),
  };
}

// ---------- Cat 7: Seamless Loop Check & Progress Bar Themes ----------
export const PROGRESS_BAR_THEMES = {
  'gold-fire':     { id: 'gold-fire',     km: '🔥 Gold Fire',     stops: ['#f59e0b', '#facc15', '#fef08a'] },
  'neon-cyan':     { id: 'neon-cyan',     km: '💎 Neon Cyan',     stops: ['#06b6d4', '#38bdf8', '#a5f3fc'] },
  'rainbow':       { id: 'rainbow',       km: '🌈 Rainbow',       stops: ['#f43f5e', '#facc15', '#22c55e', '#38bdf8'] },
  'minimal-white': { id: 'minimal-white', km: '⚪ Minimal White', stops: ['#e2e8f0', '#ffffff'] },
};

export function checkSeamlessLoop(story) {
  const beats = (story?.scenes || []).flatMap(s => s.beats || []).filter(b => b.who !== '-');
  if (beats.length < 2) return { loopable: false, sharedWords: [] };
  const tok = txt => new Set(
    (segKm ? [...segKm.segment(String(txt || ''))].map(x => x.segment) : String(txt || '').split(/\s+/))
      .map(x => x.trim()).filter(x => x.length >= 2),
  );
  const first = tok(`${beats[0].km || ''} ${beats[0].en || ''}`);
  const last = tok(`${beats.at(-1).km || ''} ${beats.at(-1).en || ''}`);
  const shared = [...first].filter(w => last.has(w));
  return { loopable: shared.length >= 2, sharedWords: shared.slice(0, 6) };
}

// ---------- Cat 8: Global Khmer Find & Replace & Template Recipe ----------
export function globalReplaceStoryText(story, find, replace) {
  const needle = String(find || '');
  const rep = String(replace ?? '');
  if (!story || !needle) return { count: 0, story };
  let count = 0;
  const swap = str => {
    if (typeof str !== 'string' || !str.includes(needle)) return str;
    const parts = str.split(needle);
    count += parts.length - 1;
    return parts.join(rep);
  };
  const next = structuredClone(story);
  if (next.title) { next.title.km = swap(next.title.km); next.title.en = swap(next.title.en); }
  if (next.cast && typeof next.cast === 'object') {
    for (const c of Object.values(next.cast)) {
      if (c?.name) { c.name.km = swap(c.name.km); c.name.en = swap(c.name.en); }
    }
  }
  for (const ch of next.chapters || []) {
    ch.km = swap(ch.km); ch.en = swap(ch.en);
  }
  for (const sc of next.scenes || []) {
    if (sc.title) { sc.title.km = swap(sc.title.km); sc.title.en = swap(sc.title.en); }
    for (const b of sc.beats || []) {
      b.km = swap(b.km); b.en = swap(b.en);
    }
  }
  return { count, story: next };
}

export function buildStoryRecipe(story, config = {}) {
  return {
    type: 'kas-story-recipe-v1',
    createdAt: new Date().toISOString(),
    genre: story?.genre || 'custom',
    mood: story?.scenes?.[0]?.mood || 'happy',
    cast: story?.cast || {},
    sceneCount: (story?.scenes || []).length,
    cinema: {
      pace: config.pace || 'normal',
      season: config.season || 'none',
      colorLut: config.colorLut || 'none',
      captionPreset: config.captionPreset || 'classic-gold',
      progressTheme: config.progressTheme || 'gold-fire',
    },
  };
}

// ---------- Cat 9: ETA Estimator, Upload Metadata Bundle & MP4 Integrity Verifier ----------
export function estimateExportEta(durationSec, { width = 1080, height = 1920, eco = false, hasGpu = false } = {}) {
  const dur = max(1, Number(durationSec) || 60);
  const mp = (width * height) / (1280 * 720);
  const speed = (hasGpu ? 2.4 : 1.05) * (eco ? 1.25 : 1.0) / max(0.75, Math.sqrt(mp));
  const estSec = max(4, round(dur / speed));
  const estMb = Number(((dur * (mp > 1.5 ? 4.2 : 2.4)) / 8).toFixed(1));
  return {
    estSec,
    estMb,
    encoderBadge: hasGpu ? '⚡ GPU H.264 (លឿន)' : '🖥️ CPU Safe Encoder',
  };
}

function fmtChapterTime(sec) {
  const s = max(0, floor(Number(sec) || 0));
  const h = floor(s / 3600);
  const m = floor(s / 60) % 60;
  const r = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function buildUploadMetadataBundle(tl, lang = 'km') {
  const title = String(tl?.story?.title?.[lang] || tl?.story?.title?.km || 'Khmer Cartoon Story').trim();
  const chapters = (tl?.segs || [])
    .filter(s => s?.scene)
    .map((s, i) => ({
      time: fmtChapterTime(i === 0 ? 0 : s.t0),
      label: String(s.scene?.title?.[lang] || s.scene?.title?.km || `Scene ${i + 1}`).trim(),
    }));
  const chapterLines = chapters.map(c => `${c.time} ${c.label}`).join('\n');
  const tags = ['KhmerCartoon', 'KhmerStory', '2DAnimation', 'រឿងនិទានខ្មែរ', 'តុក្កតាខ្មែរ', 'KhmerAnimatorStudio'];
  const description = `${title}\n\n${chapterLines}\n\n${tags.map(t => `#${t}`).join(' ')}`.trim();
  const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [
    ['title', 'description', 'tags', 'duration_sec', 'chapters_count'].join(','),
    [csvEsc(title), csvEsc(description), csvEsc(tags.join(', ')), round(tl?.dur || 0), chapters.length].join(','),
  ].join('\r\n');
  return { title, description, tags, chapters, durationSec: round(tl?.dur || 0), csv };
}

export function verifyMp4Bytes(buf) {
  const u8 = buf instanceof Uint8Array ? buf : (buf?.buffer ? new Uint8Array(buf.buffer, buf.byteOffset || 0, buf.byteLength || 0) : null);
  if (!u8 || u8.length < 16) return { ok: false, reason: 'File too small (<16 bytes)', size: u8?.length || 0 };
  const sig = String.fromCharCode(u8[4], u8[5], u8[6], u8[7]);
  if (sig !== 'ftyp') return { ok: false, reason: `Missing MP4 ftyp header (found "${sig}")`, size: u8.length };
  return { ok: true, sig, brand: String.fromCharCode(u8[8], u8[9], u8[10], u8[11]).trim(), size: u8.length };
}
