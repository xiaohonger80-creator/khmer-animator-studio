// Traditional & Ancient Khmer Costumes, Roles & Artifacts Pack
// 16 Detailed Ancient Khmer Characters:
//   - តាបស / ឥសី (tapos, tapos_elder)
//   - អ្នកកាន់សីល / ឧបាសក / ឧបាសិកា / ដូនជី (sil_man, sil_woman, don_chee)
//   - មាណព / មាណពបណ្ឌិត / នាងកញ្ញាបុរាណ (meanop, meanop_scholar, neang_kanya)
//   - លោកអាចារ្យវត្ត / គ្រូខ្មែរបុរាណ / ព្រាហ្មណ៍បាគូ (acha_wat, kru_khmer, brahmin)
//   - ទាហានអង្គរ / មេទ័ពអង្គរ / អ្នករាំអប្សរា / ព្រះមហេសីអង្គរ / អ្នកនិពន្ធសាស្ត្រា
// 16 Authentic Ancient Khmer Objects & Artifacts (hand-carryable + scene props!)
// Pure Canvas2D cel-shaded vector art, ZERO blur filters, thick ink outlines, 100% acyclic ESM.
import { blob, shape, limb, INK, shade } from './rig.js';

const { sin, cos, PI } = Math;
const TAU = PI * 2;

export const KHMER_ANCIENT_META = {
  tapos:           { km: 'តាបស / ឥសី',              en: 'Forest Hermit (Tapos)',     g: 'm' },
  tapos_elder:     { km: 'ឥសីព្រឹទ្ធាចារ្យ',          en: 'Elder Mountain Sage',       g: 'm' },
  sil_man:         { km: 'អ្នកកាន់សីលប្រុស (ឧបាសក)', en: 'Male Precept Layman',       g: 'm' },
  sil_woman:       { km: 'អ្នកកាន់សីលស្រី (ឧបាសិកា)', en: 'Female Precept Laywoman',   g: 'f' },
  don_chee:        { km: 'ដូនជី',                     en: 'Buddhist Nun (Don Chee)',   g: 'f' },
  meanop:          { km: 'មាណព',                      en: 'Noble Youth (Meanop)',      g: 'm' },
  meanop_scholar:  { km: 'មាណពបណ្ឌិត',                en: 'Ancient Scholar Youth',     g: 'm' },
  neang_kanya:     { km: 'នាងកញ្ញាបុរាណ',             en: 'Ancient Khmer Maiden',      g: 'f' },
  acha_wat:        { km: 'លោកអាចារ្យវត្ត',            en: 'Temple Ceremonial Elder',   g: 'm' },
  kru_khmer:       { km: 'គ្រូខ្មែរបុរាណ',             en: 'Traditional Khmer Healer',  g: 'm' },
  brahmin:         { km: 'ព្រាហ្មណ៍បាគូ',             en: 'Royal Angkor Brahmin',      g: 'm' },
  angkor_warrior:  { km: 'ទាហានអង្គរ',                en: 'Angkor Warrior',            g: 'm' },
  angkor_general:  { km: 'មេទ័ពអង្គរ',                en: 'Angkor War General',        g: 'm' },
  apsara_dancer:   { km: 'អ្នករាំអប្សរា',             en: 'Royal Apsara Dancer',       g: 'f' },
  angkor_queen:    { km: 'ព្រះមហេសីអង្គរ',            en: 'Angkor Royal Queen',        g: 'f' },
  angkor_scholar:  { km: 'អ្នកនិពន្ធសាស្ត្រាស្លឹករឹត', en: 'Palm-Leaf Scribe',         g: 'm' },
};
export const KHMER_ANCIENT_LOOK_KEYS = Object.keys(KHMER_ANCIENT_META);

export const KHMER_ANCIENT_OBJECT_INFO = {
  sastra_leaf:    { kind: 'thing', km: ['សាស្ត្រាស្លឹករឹត', 'សាស្ត្រា'], en: ['palm-leaf manuscript', 'sastra'], w: 34, h: 16, hand: true },
  bay_sei:        { kind: 'thing', km: ['បាយសី', 'បាយសីប៉ាកឆាម'], en: ['bay sei', 'banana-leaf offering'], w: 32, h: 72, hand: true },
  krala_water:    { kind: 'thing', km: ['ក្អមទឹកបុរាណ', 'ក្អមទឹក'], en: ['clay water jar', 'terracotta pot'], w: 28, h: 42, hand: true },
  popil:          { kind: 'thing', km: ['ពពិល', 'បង្វិលពពិល'], en: ['popil candle holder', 'popil'], w: 22, h: 38, hand: true },
  khmer_incense:  { kind: 'thing', km: ['ជើងធូប', 'កំប៉ុងធូប'], en: ['incense burner', 'khmer incense'], w: 24, h: 44, hand: true },
  prayer_beads:   { kind: 'thing', km: ['ខ្សែផ្គាំ', 'ផ្គាំ'], en: ['prayer beads', 'rosary beads'], w: 20, h: 34, hand: true },
  alms_bowl:      { kind: 'thing', km: ['បាត្រ', 'បាត្រព្រះសង្ឃ'], en: ['alms bowl', 'monk bowl'], w: 26, h: 30, hand: true },
  conch_shell:    { kind: 'thing', km: ['ស័ង្ខរាជវាំង', 'ស័ង្ខ'], en: ['royal conch', 'conch shell'], w: 26, h: 28, hand: true },
  katha_amulet:   { kind: 'thing', km: ['កថា', 'យ័ន្ត', 'ខ្សែកថា'], en: ['katha amulet', 'khmer talisman'], w: 20, h: 28, hand: true },
  hermit_staff:   { kind: 'thing', km: ['ឈើច្រត់ឥសី', 'ឈើច្រត់តាបស'], en: ['hermit staff', 'sage staff'], w: 16, h: 126, hand: true },
  royal_umbrella: { kind: 'thing', km: ['ស្វេតច្ឆត្រ', 'ឆ័ត្ររាជវាំង'], en: ['royal umbrella', 'tiered parasol'], w: 46, h: 124, hand: true },
  chapei_prop:    { kind: 'thing', km: ['ចាប៉ីដងវែង', 'ចាប៉ី'], en: ['chapei dong veng', 'chapei'], w: 28, h: 98, hand: true },
  roneat_prop:    { kind: 'thing', km: ['រនាតឯក', 'រនាត'], en: ['roneat ek', 'khmer xylophone'], w: 72, h: 52, back: true },
  stele_stone:    { kind: 'thing', km: ['សិលាចារឹក', 'ផ្ទាំងសិលាអង្គរ'], en: ['angkor stele', 'carved stone stele'], w: 44, h: 108, back: true },
  lotus_offering: { kind: 'thing', km: ['ផ្កាឈូកថ្វាយព្រះ', 'ផ្កាឈូក'], en: ['lotus offering', 'sacred lotus'], w: 24, h: 46, hand: true },
  oil_lamp_kh:    { kind: 'thing', km: ['ចង្កៀងប្រេងដូង', 'ចង្កៀងបុរាណ'], en: ['bronze oil lamp', 'ancient oil lamp'], w: 22, h: 48, hand: true },
};
export const KHMER_ANCIENT_OBJECT_KEYS = Object.keys(KHMER_ANCIENT_OBJECT_INFO);
export const KHMER_ANCIENT_HAND_KEYS = KHMER_ANCIENT_OBJECT_KEYS.filter(k => KHMER_ANCIENT_OBJECT_INFO[k].hand);

// ---------- Shared Layered Traditional Khmer Garment Helpers ----------
function drawSbai(c, hip, lean, col = '#ffffff', trim = '#e5be58', flip = 1) {
  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(lean);
  shape(c, col, cc => {
    cc.moveTo(-19 * flip, -56);
    cc.lineTo(-4 * flip, -56);
    cc.lineTo(22 * flip, 22);
    cc.lineTo(6 * flip, 26);
    cc.closePath();
  }, 1.8);
  if (trim) {
    c.strokeStyle = trim;
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(-17 * flip, -53); c.lineTo(7 * flip, 23);
    c.moveTo(-5 * flip, -53); c.lineTo(20 * flip, 20);
    c.stroke();
  }
  c.restore();
}

function drawGoldCollar(c, hip, lean, col = '#f3c342', gem = '#d6364c') {
  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(lean);
  shape(c, col, cc => {
    cc.moveTo(-21, -55);
    cc.quadraticCurveTo(0, -34, 21, -55);
    cc.quadraticCurveTo(0, -47, -21, -55);
    cc.closePath();
  }, 1.8);
  for (const [gx, gy] of [[-11, -47], [0, -43], [11, -47]]) {
    blob(c, gx, gy, 2.5, 2.5, gem, 1.0);
  }
  c.restore();
}

function drawBeadGarland(c, hip, lean, col = '#6f4226', count = 9) {
  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(lean);
  for (let i = 0; i < count; i++) {
    const a = (i / (count - 1)) * PI;
    const x = cos(a) * 16;
    const y = -50 + sin(a) * 26;
    blob(c, x, y, 3.3, 3.3, i % 2 ? col : shade(col, 0.22), 1.1);
  }
  c.restore();
}

function drawTigerWrap(c, hip, lean) {
  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(lean);
  // Draped tiger-skin sash diagonally over shoulder
  shape(c, '#e48d2d', cc => {
    cc.moveTo(-20, -56);
    cc.lineTo(-2, -56);
    cc.lineTo(20, -6);
    cc.lineTo(2, -4);
    cc.closePath();
  }, 1.9);
  c.strokeStyle = '#3c1e16';
  c.lineWidth = 2.6;
  for (const [x1, y1, x2, y2] of [[-14, -46, -4, -48], [-9, -36, 3, -38], [-3, -25, 9, -27], [3, -15, 14, -17]]) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  // Tiger-skin loincloth belt edge
  shape(c, '#d87f24', cc => {
    cc.moveTo(-20, -6); cc.lineTo(20, -6); cc.lineTo(23, 24);
    cc.lineTo(8, 19); cc.lineTo(0, 27); cc.lineTo(-10, 18); cc.lineTo(-22, 24); cc.closePath();
  }, 2.0);
  c.strokeStyle = '#3c1e16';
  c.lineWidth = 2.4;
  for (const [x1, y1, x2, y2] of [[-15, 2, -6, 6], [6, 3, 15, 1], [-12, 13, -3, 10], [4, 14, 14, 12]]) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  c.restore();
}

function drawBeltBuckle(c, hip, lean, col = '#f3c342', gem = '#25b58a') {
  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(lean);
  shape(c, col, cc => cc.roundRect(-21, -9, 42, 7.5, 3), 1.6);
  shape(c, col, cc => { cc.moveTo(0, -13); cc.lineTo(8, -5); cc.lineTo(0, 3); cc.lineTo(-8, -5); cc.closePath(); }, 1.6);
  blob(c, 0, -5, 3.0, 3.0, gem, 1.0);
  c.restore();
}

function drawChongKbenDrape(c, hip, lean, col = '#8c223c', trim = '#f0c44a') {
  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(lean);
  shape(c, col, cc => {
    cc.moveTo(-18, -4); cc.lineTo(18, -4);
    cc.quadraticCurveTo(22, 16, 15, 34);
    cc.lineTo(3, 28); cc.lineTo(-1, 37); cc.lineTo(-6, 28);
    cc.lineTo(-15, 34);
    cc.quadraticCurveTo(-22, 16, -18, -4);
    cc.closePath();
  }, 2.0);
  c.strokeStyle = trim; c.lineWidth = 2.1;
  c.beginPath(); c.moveTo(-4, -3); c.lineTo(-1, 34); c.stroke();
  c.beginPath(); c.moveTo(4, -3); c.lineTo(1, 30); c.stroke();
  c.restore();
}

function drawCapeBack(c, hip, lean, t, col = '#9c1f2e', trim = '#f3c342') {
  const sw = sin(t * 3.1) * 7;
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean);
  shape(c, col, cc => {
    cc.moveTo(-16, -54); cc.lineTo(14, -54);
    cc.quadraticCurveTo(32 + sw * 0.5, -2, 36 + sw, 44);
    cc.lineTo(-30 + sw, 44);
    cc.quadraticCurveTo(-26 + sw * 0.5, -2, -16, -54);
    cc.closePath();
  }, 2.2);
  c.strokeStyle = trim; c.lineWidth = 2.8;
  c.beginPath(); c.moveTo(-26 + sw, 38); c.lineTo(32 + sw, 38); c.stroke();
  c.restore();
}

// ---------- Custom Head Ornaments ----------
function drawTaposCrown(c, tiger = true) {
  const base = tiger ? '#e48d2d' : '#c67d3b';
  shape(c, base, cc => {
    cc.moveTo(-26, -18);
    cc.lineTo(-20, -34);
    cc.quadraticCurveTo(-8, -56, 2, -74);
    cc.quadraticCurveTo(10, -54, 21, -34);
    cc.lineTo(27, -18);
    cc.quadraticCurveTo(0, -25, -26, -18);
    cc.closePath();
  }, 2.2);
  if (tiger) {
    c.strokeStyle = '#3c1e16'; c.lineWidth = 2.4;
    for (const [x1, y1, x2, y2] of [[-16, -28, -5, -31], [4, -36, 15, -33], [-9, -44, 2, -47], [-4, -56, 5, -58]]) {
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
  }
  shape(c, '#f3c342', cc => cc.roundRect(-27, -23, 54, 7, 3), 1.6);
  blob(c, 1, -20, 3.6, 3.6, '#d9452d', 1.2);
}

function drawBrahminTopknot(c) {
  shape(c, '#f3c342', cc => {
    cc.moveTo(-12, -26); cc.lineTo(-7, -46); cc.quadraticCurveTo(1, -60, 9, -46); cc.lineTo(14, -26); cc.closePath();
  }, 1.9);
  blob(c, 1, -29, 3.6, 3.6, '#dc3545', 1.2);
  // Red forehead tilaka mark
  c.fillStyle = '#d62f2f';
  c.beginPath(); c.ellipse(7, -15, 2.2, 4.4, 0, 0, TAU); c.fill();
}

function drawAngkorHelmet(c, general = false) {
  shape(c, general ? '#d8a52c' : '#b27b42', cc => {
    cc.moveTo(-29, -14); cc.bezierCurveTo(-32, -46, 32, -46, 29, -14); cc.closePath();
  }, 2.2);
  shape(c, '#f3c342', cc => {
    cc.moveTo(-8, -32); cc.lineTo(1, general ? -68 : -54); cc.lineTo(10, -32); cc.closePath();
  }, 1.8);
  if (general) {
    shape(c, '#f3c342', cc => { cc.moveTo(-26, -24); cc.quadraticCurveTo(-40, -40, -32, -56); cc.quadraticCurveTo(-22, -42, -18, -28); cc.closePath(); }, 1.6);
    shape(c, '#f3c342', cc => { cc.moveTo(26, -24); cc.quadraticCurveTo(40, -40, 32, -56); cc.quadraticCurveTo(22, -42, 18, -28); cc.closePath(); }, 1.6);
  }
  blob(c, 1, -24, 4.2, 4.2, general ? '#d92f3e' : '#32a8b8', 1.2);
}

function drawApsaraTassels(c) {
  for (const s of [-1, 1]) {
    shape(c, '#f5cf64', cc => {
      cc.moveTo(s * 24, -10); cc.lineTo(s * 30, 8); cc.lineTo(s * 22, 10); cc.closePath();
    }, 1.4);
    blob(c, s * 25, -10, 4.2, 4.2, '#f57ba2', 1.2);
  }
}

function drawMaidenFlower(c) {
  const fx = -16, fy = -22;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    blob(c, fx + cos(a) * 5, fy + sin(a) * 5, 3.6, 3.6, '#fff5f8', 1.1);
  }
  blob(c, fx, fy, 3.0, 3.0, '#f3c342', 1.0);
}

// ---------- 16 Authentic Ancient Khmer Objects & Artifacts ----------
export const KHMER_ANCIENT_OBJECTS = {
  sastra_leaf(c) {
    shape(c, '#d8b468', cc => cc.roundRect(-24, -11, 48, 9, 2), 1.8);
    shape(c, '#c59c4d', cc => cc.roundRect(-24, -17, 48, 9, 2), 1.8);
    c.strokeStyle = '#6c491c'; c.lineWidth = 1.2;
    for (let x = -17; x <= 17; x += 6) {
      c.beginPath(); c.moveTo(x, -14); c.lineTo(x + 3.5, -14); c.stroke();
    }
    shape(c, '#c82f3a', cc => cc.rect(-4, -18, 8, 17), 1.2);
    blob(c, 0, -9, 3, 3, '#f3c342', 1);
  },
  bay_sei(c) {
    shape(c, '#c89b3c', cc => { cc.moveTo(-22, 0); cc.lineTo(22, 0); cc.lineTo(15, -12); cc.lineTo(-15, -12); cc.closePath(); }, 1.8);
    for (const [w, y, h, col] of [[24, -12, 18, '#3f8f42'], [18, -28, 18, '#4fa84d'], [12, -44, 18, '#62bb5b']]) {
      shape(c, col, cc => {
        cc.moveTo(-w, y); cc.lineTo(-w + 4, y - h); cc.lineTo(0, y - h - 7); cc.lineTo(w - 4, y - h); cc.lineTo(w, y); cc.closePath();
      }, 1.7);
      c.strokeStyle = '#e8cf62'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(-w + 3, y - 3); c.lineTo(w - 3, y - 3); c.stroke();
    }
    blob(c, 0, -68, 5, 5, '#fff6e0', 1.4);
  },
  krala_water(c) {
    shape(c, '#b85c36', cc => {
      cc.moveTo(-10, -40); cc.lineTo(10, -40);
      cc.quadraticCurveTo(30, -24, 18, -3);
      cc.quadraticCurveTo(0, 3, -18, -3);
      cc.quadraticCurveTo(-30, -24, -10, -40);
      cc.closePath();
    }, 2.0);
    blob(c, 0, -40, 12, 4, '#8d3f22', 1.8);
    c.strokeStyle = '#f2cc84'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-19, -22); c.quadraticCurveTo(0, -16, 19, -22); c.stroke();
  },
  popil(c, t = 0) {
    shape(c, '#e8b93a', cc => {
      cc.moveTo(0, -34); cc.quadraticCurveTo(15, -22, 10, -8); cc.lineTo(0, -4); cc.lineTo(-10, -8); cc.quadraticCurveTo(-15, -22, 0, -34); cc.closePath();
    }, 1.8);
    limb(c, [[0, -4], [0, 0]], 3.5, '#c48f20');
    blob(c, 0, -22, 2.5, 5 + sin(t * 9), '#ffdf5e', 1);
  },
  khmer_incense(c, t = 0) {
    shape(c, '#b5842e', cc => { cc.moveTo(-12, 0); cc.lineTo(12, 0); cc.lineTo(16, -18); cc.lineTo(-16, -18); cc.closePath(); }, 1.9);
    for (const x of [-5, 0, 5]) {
      limb(c, [[x, -18], [x + x * 0.25, -42]], 1.8, '#8a3520');
      blob(c, x + x * 0.25, -43, 1.8, 1.8, '#ff7332', 0);
    }
    c.strokeStyle = 'rgba(235,235,245,0.62)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -44); c.quadraticCurveTo(sin(t * 2) * 8, -56, -sin(t * 1.6) * 10, -68); c.stroke();
  },
  prayer_beads(c) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      blob(c, cos(a) * 11, -17 + sin(a) * 13, 3.2, 3.2, i % 2 ? '#6e3f24' : '#9c6238', 1.2);
    }
    limb(c, [[0, -4], [0, 2]], 2.2, '#c82f3a');
  },
  alms_bowl(c) {
    shape(c, '#c4902c', cc => cc.roundRect(-16, -7, 32, 7, 3), 1.6);
    shape(c, '#2d2930', cc => {
      cc.moveTo(-20, -24); cc.quadraticCurveTo(-22, -6, 0, -5); cc.quadraticCurveTo(22, -6, 20, -24); cc.closePath();
    }, 2.1);
    shape(c, '#b88528', cc => cc.ellipse(0, -24, 20, 5.5, 0, 0, TAU), 1.8);
  },
  conch_shell(c) {
    shape(c, '#f6f1e6', cc => {
      cc.moveTo(-16, -4); cc.quadraticCurveTo(-18, -28, 6, -26); cc.quadraticCurveTo(22, -20, 12, -2); cc.closePath();
    }, 2.0);
    shape(c, '#e8b93a', cc => cc.roundRect(-19, -8, 10, 8, 2), 1.5);
    c.strokeStyle = '#c8a978'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(4, -14, 7, 0.3, PI * 1.6); c.stroke();
  },
  katha_amulet(c) {
    c.strokeStyle = '#c82f3a'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-9, -28); c.quadraticCurveTo(0, -8, 9, -28); c.stroke();
    shape(c, '#e5b838', cc => cc.roundRect(-11, -12, 22, 8, 4), 1.8);
    c.strokeStyle = '#6f4b14'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-5, -12); c.lineTo(-5, -4); c.moveTo(5, -12); c.lineTo(5, -4); c.stroke();
  },
  hermit_staff(c) {
    limb(c, [[0, 0], [-3, -52], [2, -98], [0, -116]], 5.5, '#6a4024');
    shape(c, '#d8a532', cc => cc.arc(0, -120, 9, 0, TAU), 2.0);
    blob(c, 0, -120, 4.2, 4.2, '#4ad8c0', 1.2);
  },
  royal_umbrella(c) {
    limb(c, [[0, 0], [0, -112]], 4.5, '#c48f20');
    for (const [w, y, h] of [[42, -68, 14], [32, -84, 13], [22, -99, 12], [12, -112, 10]]) {
      shape(c, '#fbf7ec', cc => { cc.moveTo(-w, y); cc.lineTo(0, y - h); cc.lineTo(w, y); cc.closePath(); }, 1.8);
      c.strokeStyle = '#e5b838'; c.lineWidth = 2.0;
      c.beginPath(); c.moveTo(-w + 2, y - 1); c.lineTo(w - 2, y - 1); c.stroke();
    }
    blob(c, 0, -123, 3.5, 5, '#e5b838', 1.2);
  },
  chapei_prop(c) {
    limb(c, [[0, -28], [0, -96]], 4.8, '#8a4a24');
    shape(c, '#b86c34', cc => cc.roundRect(-18, -32, 36, 30, 12), 2.1);
    blob(c, 0, -17, 6, 6, '#3a1f10', 1.2);
    c.strokeStyle = '#f2e0b6'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-2, -14); c.lineTo(-2, -94); c.moveTo(2, -14); c.lineTo(2, -94); c.stroke();
    blob(c, 0, -97, 5, 5, '#e5b838', 1.4);
  },
  roneat_prop(c) {
    shape(c, '#7c3f1c', cc => {
      cc.moveTo(-58, -42); cc.quadraticCurveTo(0, -10, 58, -42);
      cc.lineTo(44, -8); cc.lineTo(-44, -8); cc.closePath();
    }, 2.3);
    shape(c, '#c48f20', cc => cc.roundRect(-34, -8, 68, 8, 3), 1.7);
    for (let i = -5; i <= 5; i++) {
      shape(c, '#e8be62', cc => cc.roundRect(i * 9 - 3.5, -45 + Math.abs(i) * 0.8, 7, 13, 2), 1.1);
    }
  },
  stele_stone(c) {
    shape(c, '#9a9488', cc => {
      cc.moveTo(-28, 0); cc.lineTo(-26, -86); cc.quadraticCurveTo(0, -112, 26, -86); cc.lineTo(28, 0); cc.closePath();
    }, 2.3);
    c.strokeStyle = '#5c544a'; c.lineWidth = 1.7;
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.moveTo(-16, -72 + i * 11); c.lineTo(16 - (i % 2) * 4, -72 + i * 11); c.stroke();
    }
    blob(c, 0, -86, 5, 5, '#7a7064', 1.2);
  },
  lotus_offering(c) {
    limb(c, [[0, 0], [-4, -30]], 3.2, '#3d8242');
    limb(c, [[0, 0], [5, -28]], 3.2, '#3d8242');
    for (const [bx, by] of [[-4, -35], [5, -33], [0, -40]]) {
      shape(c, '#f47ca6', cc => { cc.moveTo(bx, by - 9); cc.quadraticCurveTo(bx + 8, by, bx, by + 7); cc.quadraticCurveTo(bx - 8, by, bx, by - 9); cc.closePath(); }, 1.5);
    }
    c.strokeStyle = '#c82f3a'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(-5, -10); c.lineTo(5, -10); c.stroke();
  },
  oil_lamp_kh(c, t = 0) {
    shape(c, '#b8862e', cc => { cc.moveTo(-14, 0); cc.lineTo(14, 0); cc.lineTo(5, -12); cc.lineTo(-5, -12); cc.closePath(); }, 1.8);
    limb(c, [[0, -12], [0, -34]], 4.5, '#d4a038');
    shape(c, '#e5b838', cc => { cc.moveTo(-14, -34); cc.quadraticCurveTo(0, -26, 14, -34); cc.lineTo(0, -40); cc.closePath(); }, 1.8);
    blob(c, 0, -44, 3.6, 6 + sin(t * 10), '#ffb830', 1.1);
    blob(c, 0, -43, 1.8, 3.2, '#fff8c8', 0);
  },
};

export function installKhmerAncientPack({ LOOK, LOOK_KM, OBJECTS, PROP, inHand, INFO }) {
  if (LOOK) {
    Object.assign(LOOK, {
      tapos: {
        skin: '#c98e62', hair: '#ece6dc', style: 'bald', shirt: '#d48734', sleeve: 0, bottom: 'sarong', pants: '#b25e1f',
        beard: '#f2ede2', tache: '#ece6dc', scale: 0.98, stoop: 0.06,
        _frontLayer: (c, st, hip, lean) => { drawTigerWrap(c, hip, lean); drawBeadGarland(c, hip, lean, '#6b3a1f', 9); },
        _headLayer: (c) => drawTaposCrown(c, true),
      },
      tapos_elder: {
        skin: '#c6926b', hair: '#f4f0e8', style: 'bun', shirt: '#a85a24', sleeve: 1, bottom: 'sarong', pants: '#7e3a16',
        beard: '#f6f2ea', tache: '#f0ebe2', scale: 0.94, stoop: 0.12,
        _frontLayer: (c, st, hip, lean) => { drawSbai(c, hip, lean, '#b8682c', '#e5b838', 1); drawBeadGarland(c, hip, lean, '#593018', 11); },
        _headLayer: (c) => drawTaposCrown(c, false),
      },
      sil_man: {
        skin: '#d69c6f', hair: '#221814', style: 'short', shirt: '#f7f5ef', sleeve: 1, bottom: 'sarong', pants: '#ebe8e0',
        scale: 0.98,
        _frontLayer: (c, st, hip, lean) => { drawSbai(c, hip, lean, '#ffffff', '#dcd6c8', 1); drawBeadGarland(c, hip, lean, '#8b5e3c', 9); },
      },
      sil_woman: {
        skin: '#e0aa7e', hair: '#261a18', style: 'bun', shirt: '#faf8f2', sleeve: 1, bottom: 'sarong', pants: '#ece8df',
        scale: 0.95,
        _frontLayer: (c, st, hip, lean) => { drawSbai(c, hip, lean, '#ffffff', '#d8d0c0', -1); },
      },
      don_chee: {
        skin: '#c9936a', style: 'shaved', shirt: '#faf8f3', sleeve: 1, bottom: 'sarong', pants: '#efece4',
        scale: 0.91, stoop: 0.08,
        _frontLayer: (c, st, hip, lean) => { drawSbai(c, hip, lean, '#ffffff', '#d8d2c5', -1); drawBeadGarland(c, hip, lean, '#7c5334', 9); },
      },
      meanop: {
        skin: '#d69c6f', hair: '#1f1614', style: 'short', shirt: '#e6b234', sleeve: 1, bottom: 'sarong', pants: '#8c223c',
        scale: 1.0,
        _frontLayer: (c, st, hip, lean) => {
          drawChongKbenDrape(c, hip, lean, '#8c223c', '#f3c342');
          drawSbai(c, hip, lean, '#a82a42', '#f5cf64', 1);
          drawGoldCollar(c, hip, lean, '#f5cf64', '#26a878');
          drawBeltBuckle(c, hip, lean, '#f3c342', '#26a878');
        },
      },
      meanop_scholar: {
        skin: '#e0aa7e', hair: '#1f1614', style: 'short', shirt: '#2b4f7a', sleeve: 1, bottom: 'sarong', pants: '#5e2c4a',
        scale: 0.98,
        _frontLayer: (c, st, hip, lean) => {
          drawChongKbenDrape(c, hip, lean, '#5e2c4a', '#e8c058');
          drawSbai(c, hip, lean, '#d9b24c', '#fff2c2', 1);
          drawBeltBuckle(c, hip, lean, '#e8c058', '#d8384c');
        },
      },
      neang_kanya: {
        skin: '#e3ae83', hair: '#221618', style: 'long', shirt: '#e0628c', sleeve: 0, bottom: 'sarong', pants: '#23827a',
        scale: 0.94,
        _frontLayer: (c, st, hip, lean) => {
          drawSbai(c, hip, lean, '#e6b234', '#fff0b2', -1);
          drawGoldCollar(c, hip, lean, '#f5cf64', '#e04868');
          drawBeltBuckle(c, hip, lean, '#f5cf64', '#e04868');
        },
        _headLayer: (c) => drawMaidenFlower(c),
      },
      acha_wat: {
        skin: '#c6926b', hair: '#d8d2ca', style: 'short', shirt: '#f5f2ea', sleeve: 1, bottom: 'sarong', pants: '#6d442d',
        tache: '#d8d2ca', scale: 0.95, stoop: 0.08,
        _frontLayer: (c, st, hip, lean) => { drawSbai(c, hip, lean, '#e8dfc8', '#c8a658', 1); },
      },
      kru_khmer: {
        skin: '#c98e62', hair: '#2e2420', style: 'short', shirt: '#2b3e5e', sleeve: 1, bottom: 'sarong', pants: '#4d3a34',
        krama: '#c8343a', beard: '#c8c0b4', scale: 0.97,
        _frontLayer: (c, st, hip, lean) => { drawBeadGarland(c, hip, lean, '#a88438', 9); },
      },
      brahmin: {
        skin: '#d69c6f', hair: '#261c18', style: 'bun', shirt: '#fcfaf4', sleeve: 1, bottom: 'sarong', pants: '#f0ece0',
        scale: 0.99,
        _frontLayer: (c, st, hip, lean) => { drawSbai(c, hip, lean, '#f3c342', '#ffffff', 1); drawGoldCollar(c, hip, lean, '#f5cf64', '#d6364c'); },
        _headLayer: (c) => drawBrahminTopknot(c),
      },
      angkor_warrior: {
        skin: '#c98e62', hair: '#1d1716', style: 'short', shirt: '#8c5a32', sleeve: 0, bottom: 'sarong', pants: '#962834',
        scale: 1.03, wide: 1.12,
        _frontLayer: (c, st, hip, lean) => {
          drawChongKbenDrape(c, hip, lean, '#962834', '#d8a52c');
          drawGoldCollar(c, hip, lean, '#b57b3c', '#d8382e');
          drawBeltBuckle(c, hip, lean, '#c99636', '#d8382e');
        },
        _headLayer: (c) => drawAngkorHelmet(c, false),
      },
      angkor_general: {
        skin: '#c98e62', hair: '#1d1716', style: 'short', shirt: '#a82a34', sleeve: 1, bottom: 'sarong', pants: '#6e1e2b',
        tache: '#221814', scale: 1.06, wide: 1.16,
        _backLayer: (c, st, hip, lean) => drawCapeBack(c, hip, lean, st.t || 0, '#961e2e', '#f3c342'),
        _frontLayer: (c, st, hip, lean) => {
          drawChongKbenDrape(c, hip, lean, '#6e1e2b', '#f3c342');
          drawGoldCollar(c, hip, lean, '#f3c342', '#d82e3c');
          drawBeltBuckle(c, hip, lean, '#f3c342', '#26b89a');
        },
        _headLayer: (c) => drawAngkorHelmet(c, true),
      },
      apsara_dancer: {
        skin: '#e3ae83', hair: '#1f1417', style: 'long', shirt: '#e8b93a', sleeve: 0, bottom: 'sarong', pants: '#1f8872',
        hat: 'apsara', collar: '#f5cf64', scale: 0.96,
        _frontLayer: (c, st, hip, lean) => {
          drawChongKbenDrape(c, hip, lean, '#1f8872', '#f5cf64');
          drawGoldCollar(c, hip, lean, '#f5cf64', '#e84878');
          drawBeltBuckle(c, hip, lean, '#f5cf64', '#e84878');
        },
        _headLayer: (c) => drawApsaraTassels(c),
      },
      angkor_queen: {
        skin: '#e3ae83', hair: '#221618', style: 'long', shirt: '#c82848', sleeve: 1, bottom: 'sarong', pants: '#821c38',
        hat: 'apsara', collar: '#f5cf64', scale: 0.99,
        _backLayer: (c, st, hip, lean) => drawCapeBack(c, hip, lean, st.t || 0, '#9c1c3e', '#f5cf64'),
        _frontLayer: (c, st, hip, lean) => {
          drawSbai(c, hip, lean, '#e8b93a', '#fff2ba', -1);
          drawGoldCollar(c, hip, lean, '#f5cf64', '#d82842');
          drawBeltBuckle(c, hip, lean, '#f5cf64', '#26b89a');
        },
        _headLayer: (c) => drawApsaraTassels(c),
      },
      angkor_scholar: {
        skin: '#d69c6f', hair: '#241c1a', style: 'short', shirt: '#d48a28', sleeve: 1, bottom: 'sarong', pants: '#6d3e24',
        tache: '#2b201c', scale: 0.97,
        _frontLayer: (c, st, hip, lean) => {
          drawSbai(c, hip, lean, '#f2cf78', '#8a4c1e', 1);
          drawBeltBuckle(c, hip, lean, '#e5b838', '#8a4c1e');
        },
      },
    });
  }

  if (LOOK_KM) {
    for (const [k, m] of Object.entries(KHMER_ANCIENT_META)) {
      LOOK_KM[k] = `${m.km} (${m.en})`;
    }
  }

  if (OBJECTS) Object.assign(OBJECTS, KHMER_ANCIENT_OBJECTS);
  if (PROP) Object.assign(PROP, KHMER_ANCIENT_OBJECTS);
  if (INFO) Object.assign(INFO, KHMER_ANCIENT_OBJECT_INFO);
  if (inHand) {
    for (const k of KHMER_ANCIENT_HAND_KEYS) {
      inHand[k] = { f: KHMER_ANCIENT_OBJECTS[k], h: KHMER_ANCIENT_OBJECT_INFO[k].h };
    }
  }
}
