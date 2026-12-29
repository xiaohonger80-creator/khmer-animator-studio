// Realistic Contextual Furniture/Seating & True Water/Boat Driving (non-destructive).
// 1. Automatically places chairs, school desks, office work desks, café/restaurant tables,
//    library study desks, hospital chairs, and park benches cleanly behind & in front of seated/typing/reading/writing actors!
// 2. Upgrades boat driving (`row`) on `river` & `lake` with submerged hull reflection, V-shaped bow wake,
//    foam trails, bob/pitch wave physics, and adds motorized wooden longtail boat (`motorboat`)!
import { Stage } from './stage.js';
import { RIDES } from './vehicles.js';
import { blob, shape, limb, INK, shade, lifting, propWeightClass } from './rig.js';
import { ACTIONS } from './catalog.js';
import { findThings } from './names.js';
const { sin, cos, abs, max, min, PI } = Math;

const box = (c, col, x, y, w, h, r = 3, lw = 2.2) => shape(c, col, c => c.roundRect(x, y, w, h, r), lw);

// ---------- 1. Realistic Contextual Seated Furniture (Chair Behind -> Actor -> Desk/Table In Front) ----------
const SEAT_ACTIONS = new Set(['sit', 'type', 'read', 'write', 'eat', 'drink', 'think', 'talk']);
const ALWAYS_DESK_ACTIONS = new Set(['type', 'read', 'write', 'eat', 'drink']);

const FURNITURE_THEME = {
  classroom:   { kind: 'school',     chair: '#b87d46', frame: '#4a525e', desk: '#cf9b5a', leg: '#4f5866', top: 'book' },
  school:      { kind: 'school',     chair: '#b87d46', frame: '#4a525e', desk: '#cf9b5a', leg: '#4f5866', top: 'book' },
  office:      { kind: 'office',     chair: '#2f3a4a', frame: '#242b36', desk: '#b98d5e', leg: '#4d5460', top: 'laptop' },
  apartment:   { kind: 'office',     chair: '#46546a', frame: '#2a303c', desk: '#c4a27c', leg: '#4a525e', top: 'laptop' },
  library:     { kind: 'library',    chair: '#8a5a38', frame: '#5e3c24', desk: '#9c6b43', leg: '#6b4228', top: 'books' },
  cafe:        { kind: 'cafe',       chair: '#8f5d3b', frame: '#4c382c', desk: '#c99764', leg: '#3a3430', top: 'coffee' },
  restaurant:  { kind: 'restaurant', chair: '#9a3a38', frame: '#5c2424', desk: '#f2e4ce', leg: '#6e4228', top: 'bowl' },
  hospital:    { kind: 'hospital',   chair: '#58a8b8', frame: '#7f8c98', desk: '#eef3f5', leg: '#8a96a0', top: 'chart' },
  home:        { kind: 'home',       chair: '#a86442', frame: '#6e4228', desk: '#b98656', leg: '#7c4f35', top: 'cup' },
  bedroom:     { kind: 'home',       chair: '#b87898', frame: '#6b4258', desk: '#d8b68c', leg: '#7c5a44', top: 'book' },
  palace_hall: { kind: 'palace',     chair: '#b82834', frame: '#e2b23c', desk: '#d9a430', leg: '#b8821c', top: 'scroll' },
  park:        { kind: 'bench',      chair: '#b97e4a', frame: '#4a525e', desk: null, top: null },
  playground:  { kind: 'bench',      chair: '#e2983b', frame: '#3a628a', desk: null, top: null },
  mall:        { kind: 'cafe',       chair: '#687898', frame: '#465066', desk: '#dfe6ec', leg: '#59616b', top: 'coffee' },
  station:     { kind: 'bench',      chair: '#3d76b8', frame: '#333a44', desk: null, top: null },
};

function needsSeatFurniture(place, pose, act) {
  if (!FURNITURE_THEME[place]) return false;
  if (!pose) return false;
  const raw = String(act || pose.act || '');
  if (raw === 'sleep' || raw === 'swim' || raw === 'walk' || raw === 'run' || raw === 'jump' || raw === 'dance' || raw === 'climb' || raw === 'row' || raw === 'motorboat') return false;
  if (pose.rot) return false;
  const seated = Boolean(pose.seat) || (pose.bob || 0) >= 34 || raw === 'sit' || raw === 'type';
  if (seated && SEAT_ACTIONS.has(raw)) return true;
  if ((raw === 'sit' || raw === 'type') && seated) return true;
  return false;
}

function drawChairBehind(c, theme, t) {
  const { kind, chair, frame } = theme;
  c.save();
  if (kind === 'bench') {
    for (const x of [-42, 42]) limb(c, [[x, 0], [x, -38]], 5.5, frame);
    box(c, chair, -50, -74, 100, 14, 3);
    box(c, chair, -50, -56, 100, 12, 3);
    box(c, chair, -54, -36, 108, 10, 3);
    c.restore(); return;
  }
  if (kind === 'office') {
    // Ergonomic rolling office chair behind actor
    limb(c, [[0, -6], [0, -32]], 6, frame);
    limb(c, [[-24, -4], [24, -4]], 4.5, frame);
    for (const wx of [-24, 0, 24]) blob(c, wx, -3, 4.5, 4.5, '#22262e', 1.4);
    box(c, chair, -24, -92, 48, 56, 10);
    box(c, chair, -26, -38, 52, 11, 5);
    c.restore(); return;
  }
  if (kind === 'palace') {
    box(c, frame, -30, -108, 60, 74, 10);
    box(c, chair, -22, -98, 44, 58, 7, 1.8);
    box(c, frame, -30, -36, 60, 12, 4);
    for (const x of [-24, 24]) limb(c, [[x, -26], [x, 0]], 6, frame);
    c.restore(); return;
  }
  // Classic wooden/school/café/hospital chair
  limb(c, [[-24, -2], [-28, -94]], 5.5, frame);
  limb(c, [[22, -2], [22, -34]], 5.5, frame);
  box(c, chair, -32, -88, 10, 32, 3);
  box(c, chair, -28, -38, 54, 10, 3);
  c.restore();
}

function drawDeskInFront(c, theme, t, pose) {
  if (!theme.desk) return;
  // Don't draw a second desk if actor isn't interacting with desk actions on a pure bench/sit in home
  const act = String(pose?.act || '');
  const showDesk = ALWAYS_DESK_ACTIONS.has(act) || ['classroom', 'school', 'office', 'library', 'cafe', 'restaurant'].includes(theme.kind);
  if (!showDesk) return;

  c.save();
  // Placed nicely forward of the seated actor (+x direction when facing right)
  const dx = 36;
  for (const lx of [dx - 28, dx + 38]) limb(c, [[lx, 0], [lx, -56]], 6, theme.leg || '#4d5460');
  if (theme.kind === 'school' || theme.kind === 'library') {
    box(c, shade(theme.desk, -.14), dx - 26, -54, 62, 16, 2, 1.6);
  }
  box(c, theme.desk, dx - 34, -64, 82, 12, 3, 2.2);

  // Contextual tabletop prop matching location/action
  if (theme.top === 'laptop' || act === 'type') {
    shape(c, '#363d4a', c => { c.moveTo(dx - 8, -64); c.lineTo(dx + 18, -64); c.lineTo(dx + 28, -92); c.lineTo(dx + 2, -92); c.closePath(); }, 2);
    box(c, '#8fe2f8', dx + 5, -88, 18, 20, 2, 1.2);
    box(c, '#cfd6dc', dx - 18, -67, 36, 5, 2, 1.4);
  } else if (theme.top === 'book' || theme.top === 'books' || act === 'read' || act === 'write') {
    box(c, '#f8f5ec', dx - 16, -70, 38, 7, 2, 1.6);
    limb(c, [[dx + 3, -70], [dx + 3, -64]], 2, '#c8483a');
    if (act === 'write') limb(c, [[dx + 16, -70], [dx + 26, -86]], 3, '#f3c23b');
  } else if (theme.top === 'coffee') {
    shape(c, '#f8f5ef', c => { c.moveTo(dx - 6, -64); c.lineTo(dx + 10, -64); c.lineTo(dx + 8, -82); c.lineTo(dx - 4, -82); c.closePath(); }, 1.8);
    limb(c, [[dx + 2, -82], [dx + 5, -94]], 2.5, '#e84878');
  } else if (theme.top === 'bowl') {
    shape(c, '#f8f5ef', c => { c.moveTo(dx - 14, -74); c.lineTo(dx + 18, -74); c.quadraticCurveTo(dx + 12, -62, dx + 2, -62); c.quadraticCurveTo(dx - 8, -62, dx - 14, -74); }, 1.8);
    blob(c, dx + 2, -75, 13, 4, '#e2a032', 1.3);
  } else if (theme.top === 'chart') {
    box(c, '#cfe8f2', dx - 14, -70, 32, 6, 2, 1.5);
  }
  c.restore();
}

// ---------- 2. Realistic Water/Boat Physics & Motorized Longtail Boat (`motorboat`) ----------
function drawWaterWake(c, m, len = 210, isMotor = false) {
  const spd = max(0.18, m.go || 0);
  c.save();
  // Soft hull reflection mirrored slightly beneath waterline
  c.fillStyle = 'rgba(18,52,72,.28)';
  c.beginPath(); c.ellipse(0, 36, len * .82, 10, 0, 0, 7); c.fill();

  // Animated V-shaped bow wave & trailing whitewater foam
  c.strokeStyle = 'rgba(255,255,255,.78)';
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const k = (m.t * (0.75 + spd * 1.1) + i / 6) % 1;
    const x0 = len * .65 - k * (len * 1.65 + (isMotor ? 80 : 30));
    const yOff = 24 + k * (isMotor ? 14 : 9) + sin(m.t * 5 + i) * 1.6;
    c.globalAlpha = (1 - k) * (0.55 + spd * 0.45);
    c.lineWidth = (isMotor ? 4.2 : 3.0) * (1 - k * 0.4);
    c.beginPath();
    c.moveTo(x0, yOff);
    c.quadraticCurveTo(x0 - 24, yOff + (i % 2 ? 3 : -2), x0 - 46 - k * 28, yOff + 1);
    c.stroke();
  }
  // Bow wave V-crest & splash droplets when moving!
  if (spd > 0.22) {
    c.globalAlpha = min(1, 0.45 + spd * 0.55);
    c.strokeStyle = 'rgba(235,250,255,0.92)';
    c.lineWidth = isMotor ? 4.4 : 3.2;
    c.beginPath();
    c.moveTo(len * 0.94, 18);
    c.quadraticCurveTo(len * 0.72, 10, len * 0.35, 24);
    c.stroke();
    for (let i = 0; i < (isMotor ? 6 : 5); i++) {
      const k = (m.t * (isMotor ? 3.4 : 2.6) + i / (isMotor ? 6 : 5)) % 1;
      c.globalAlpha = (1 - k) * min(1, spd * 1.15);
      const sx = len * 0.96 - k * (isMotor ? 42 : 28);
      const sy = 20 - sin(k * PI) * (isMotor ? 28 : 16) + (i % 2 ? 3 : -2);
      blob(c, sx, sy, (isMotor ? 4.8 : 3.8) - k * 1.8, (isMotor ? 5.6 : 4.4) - k * 2.1, '#f0fbff', 0);
    }
  }
  c.globalAlpha = 1;
  c.restore();
}

function drawForegroundOar(c, m) {
  // Real wooden oar pivoted at the boat's outer rim oarlock, synced frame-for-frame with the rower's hands!
  const k = (m.t || 0) * 3.2;
  const pull = sin(k);     // -1 forward reach -> +1 pull back through water
  const dip = cos(k);      // +1 blade lifted -> -1 blade submerged in water!
  const pivotX = 12, pivotY = -26;
  // Handle tracks rower's hands above the rim; blade sweeps opposite side outside the hull into the water
  const handX = pivotX - 28 + pull * 24;
  const handY = pivotY - 46 + dip * 14;
  const bladeX = pivotX + 44 - pull * 48;
  const bladeY = pivotY + 60 - dip * 24; // dips below hull waterline (y >= 22) during pull stroke!

  // Animated water swirl vortex + splash rings + 6 parabolic droplets (`ទឹកខ្ទាត`) when blade slices/exits water!
  if (bladeY >= 12) {
    const depth = clamp((bladeY - 12) / 24, 0, 1);
    c.save();
    // Swirling whitewater vortex ribbon trailing behind the moving blade
    c.strokeStyle = 'rgba(220,248,255,0.72)';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(bladeX + pull * 10, 24, 14 + depth * 6, 0.2, PI * 1.1);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.9)';
    c.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      const rk = ((m.t * 1.9 + i * 0.33) % 1);
      c.globalAlpha = (1 - rk) * (0.45 + depth * 0.55);
      c.beginPath();
      c.ellipse(bladeX, 24, 12 + rk * 38, 3.5 + rk * 7, 0, 0, 7);
      c.stroke();
    }
    // 6 flying parabolic splash droplets fanning upward on pull & exit
    for (let i = 0; i < 6; i++) {
      const dk = ((m.t * 3.1 + i / 6) % 1);
      const ang = -PI * (0.18 + (i / 5) * 0.64);
      const vx = cos(ang) * (20 + (i % 3) * 10) * dk - pull * 10 * dk;
      const vy = sin(ang) * (28 + (i % 2) * 12) * dk + dk * dk * 22;
      c.globalAlpha = (1 - dk) * max(0.35, depth);
      blob(c, bladeX + vx, 22 + vy, 3.4 - dk * 1.5, 4.3 - dk * 1.8, '#f0fbff', 0);
    }
    c.restore();
  }

  // Oar shaft + carved paddle blade (drawn OUTSIDE the hull so it clearly rows the water!)
  c.save();
  limb(c, [[handX, handY], [bladeX, bladeY]], 6, '#b07a45');
  const ang = Math.atan2(bladeY - handY, bladeX - handX);
  c.translate(bladeX, bladeY);
  c.rotate(ang);
  shape(c, '#c99358', cc => {
    cc.moveTo(-4, -5); cc.quadraticCurveTo(18, -14, 32, -8);
    cc.lineTo(34, 8); cc.quadraticCurveTo(18, 14, -4, 5); cc.closePath();
  }, 2.4);
  // Subtle wet wood sheen on lower dipped blade
  if (bladeY >= 16) {
    c.fillStyle = 'rgba(42,146,188,0.42)';
    c.fillRect(6, -9, 26, 18);
  }
  c.restore();
  // Iron oarlock pin on hull rim
  blob(c, pivotX, pivotY, 4.5, 4.5, '#3b424d', 1.6);
}

const clamp = (v, a, b) => max(a, min(b, v));

function enhanceBoatRide() {
  if (!RIDES.row || RIDES.row._waterPlus) return;
  const origBack = RIDES.row.back;
  RIDES.row.speed = 0.44;
  RIDES.row.roll = 185;
  // Synced pose driven by m.t (prop: null hides old background stick oar — foreground oar replaces it!)
  RIDES.row.pose = m => {
    const k = (m.t || 0) * 3.2;
    return {
      bob: 41,
      lean: .12 + sin(k) * .26,
      fL: [26, -2],
      fR: [36, -2],
      hR: [30 + sin(k) * 15, 16 + cos(k) * 11],
      hL: [20 + sin(k) * 15, 19 + cos(k) * 11],
      prop: null,
      seat: 1,
    };
  };
  RIDES.row.back = (c, m) => {
    const bob = sin(m.t * 2.2) * 3.2;
    const pitch = sin(m.t * 1.6) * 0.026 + (m.go || 0) * -0.022;
    c.translate(0, bob);
    c.rotate(pitch);
    origBack(c, m);
  };
  RIDES.row.front = (c, m) => {
    const bob = sin(m.t * 2.2) * 3.2;
    const pitch = sin(m.t * 1.6) * 0.026 + (m.go || 0) * -0.022;
    c.translate(0, bob);
    c.rotate(pitch);
    // Crisp wooden hull
    shape(c, '#9c6b43', c => {
      c.moveTo(-214, -50); c.quadraticCurveTo(-158, -22, 0, -22);
      c.quadraticCurveTo(158, -22, 214, -50);
      c.quadraticCurveTo(172, 24, 74, 26); c.lineTo(-74, 26); c.quadraticCurveTo(-172, 24, -214, -50);
    }, 2.8);
    // Wet waterline darkening stain + painted Khmer trim stripe
    c.fillStyle = 'rgba(20,42,52,0.32)';
    c.beginPath(); c.moveTo(-176, 8); c.lineTo(176, 8); c.lineTo(140, 26); c.lineTo(-140, 26); c.closePath(); c.fill();
    c.strokeStyle = '#f3c94b'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-190, -24); c.quadraticCurveTo(0, -4, 190, -24); c.stroke();
    c.strokeStyle = 'rgba(40,20,10,.45)'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-176, 4); c.quadraticCurveTo(0, 16, 176, 4); c.stroke();
    drawWaterWake(c, { ...m, go: max(0.35, m.go || 0) }, 204, false);
    // Foreground wooden oar + water splash rings synchronized to rower's stroke!
    drawForegroundOar(c, m);
    // Translucent water crest lapping cleanly in front of lower hull edge (never looks pasted on dry ground!)
    c.fillStyle = 'rgba(46, 146, 186, .62)';
    c.beginPath();
    c.moveTo(-228, 22);
    for (let x = -228; x <= 228; x += 24) c.lineTo(x, 22 + sin(x * 0.05 + m.t * 4.5) * 3.2);
    c.lineTo(228, 36); c.lineTo(-228, 36); c.closePath();
    c.fill();
  };
  RIDES.row._waterPlus = true;

  // Add realistic Cambodian longtail motorboat (`motorboat` - កាណូត/ទូកម៉ាស៊ីន)
  if (!RIDES.motorboat) {
    RIDES.motorboat = {
      km: 'កាណូត/ទូកម៉ាស៊ីន',
      speed: 0.72,
      roll: 310,
      w: 220,
      water: true,
      sound: 'engine',
      pose: { bob: 10, lean: .04, fL: [20, -14], fR: [26, -14], hR: [34, 20], hL: [28, 22] },
      seats: [[-80, 42], [44, 42], [108, 40]],
      back(c, m) {
        c.translate(0, sin(m.t * 2.6) * 2.2);
        c.rotate(sin(m.t * 1.9) * 0.018 - (m.go || 0) * 0.035);
        // Sun canopy poles & roof
        for (const x of [-112, 92]) limb(c, [[x, -30], [x, -160]], 4.5, '#59616b');
        shape(c, '#2d76b8', c => { c.moveTo(-132, -160); c.quadraticCurveTo(-10, -182, 114, -160); c.lineTo(108, -148); c.lineTo(-124, -148); c.closePath(); }, 2.4);
        // Longtail engine shaft + churning whitewater rooster tail
        limb(c, [[-144, -46], [-248, 22]], 6, '#59616b');
        if ((m.go || 0) > 0.1 || !m.parked) {
          for (let i = 0; i < 6; i++) {
            const k = (m.t * 3.8 + i / 6) % 1;
            c.globalAlpha = (1 - k) * 0.85;
            blob(c, -242 - k * 66, 16 - sin(k * PI) * 24, 5 + k * 7, 4 + k * 5, '#eaf9ff', 0);
          }
          c.globalAlpha = 1;
        }
      },
      front(c, m) {
        c.translate(0, sin(m.t * 2.6) * 2.2);
        c.rotate(sin(m.t * 1.9) * 0.018 - (m.go || 0) * 0.035);
        shape(c, '#c8343a', c => {
          c.moveTo(-210, -48); c.lineTo(160, -46); c.quadraticCurveTo(222, -52, 240, -64);
          c.quadraticCurveTo(212, 22, 108, 26); c.lineTo(-152, 26); c.quadraticCurveTo(-200, 12, -210, -48);
        }, 2.8);
        shape(c, '#f3c94b', c => c.rect(-196, -32, 392, 10), 1.6);
        blob(c, -158, -56, 16, 16, '#3a404a', 2); // motor block
        drawWaterWake(c, m, 232, true);
        c.fillStyle = 'rgba(48,144,182,.55)'; c.beginPath(); c.ellipse(0, 27, 250, 11, 0, 0, 7); c.fill();
      },
    };
    ACTIONS.motorboat = 'បើកកាណូត/ទូកម៉ាស៊ីន';
  }
}

// Immovable giant props that a person cannot realistically lift overhead
const NON_LIFTABLE = new Set([
  'house', 'tree', 'mango', 'plane', 'bus', 'car', 'truck', 'tractor', 'oxcart', 'tuktuk',
  'motorbike', 'bicycle', 'bridge', 'brokenbridge', 'skyscraper', 'fountain', 'busstop',
  'crane', 'streetlight', 'well', 'tent', 'boat', 'ship', 'fire', 'sign',
]);
const GYM_LIFT_RE = /ដុំដែក|លើកដែក|លើកទម្ងន់|ហាត់ប្រាណ|កីឡា|gym|barbell|dumbbell|weightlift/i;

export function pickLiftPropForScene(scene, beat) {
  const txt = `${beat?.km || ''} ${beat?.en || ''}`;
  if (GYM_LIFT_RE.test(txt)) return 'barbell';
  // 1. Prefer a liftable object explicitly mentioned in the current line!
  for (const [, k] of findThings(txt)) {
    if (k && !NON_LIFTABLE.has(k)) return k;
  }
  // 2. Otherwise pick a liftable prop already placed in the scene!
  for (const p of scene?.props || []) {
    if (p?.name && !NON_LIFTABLE.has(p.name)) return p.name;
  }
  // 3. Fallback: everyday box (medium), NOT a gym barbell!
  return 'box';
}

// ---------- 3. Attach Safely to Stage.prototype ----------
let installed = false;
export function installSceneRealismPlus() {
  if (installed) return;
  installed = true;
  enhanceBoatRide();

  // Track active scene place & beat so drawRide() can place boats cleanly ON the river water!
  const prevDrawScene = Stage.prototype.drawScene;
  Stage.prototype.drawScene = function (sg, t, tl, opts = {}) {
    const prevP = this._activePlace;
    const prevS = this._activeScene;
    const prevB = this._activeBeat;
    this._activePlace = sg?.scene?.place || null;
    this._activeScene = sg?.scene || null;
    this._activeBeat = sg?.beats?.find(b => t < b.t1) || sg?.beats?.at(-1) || null;
    try {
      return prevDrawScene.call(this, sg, t, tl, opts);
    } finally {
      this._activePlace = prevP;
      this._activeScene = prevS;
      this._activeBeat = prevB;
    }
  };

  // Shift boats/motorboats UP onto the blue river/lake water zone so hull + bow wake + oar stay 100% IN water!
  const prevDrawRide = Stage.prototype.drawRide;
  Stage.prototype.drawRide = function (S, name, x, dir, look, pose, st, m, guests) {
    const onRiver = (name === 'row' || name === 'motorboat') && this._activePlace === 'river';
    const onLake = (name === 'row' || name === 'motorboat') && this._activePlace === 'lake';
    if (!onRiver && !onLake) return prevDrawRide.call(this, S, name, x, dir, look, pose, st, m, guests);
    const c = this.c;
    c.save();
    c.translate(0, (onRiver ? -112 : -68) * S.u);
    try {
      return prevDrawRide.call(this, S, name, x, dir, look, pose, st, m, guests);
    } finally {
      c.restore();
    }
  };

  // Wrap _beforeActor / _afterActor cleanly (chaining with any other plugin like char-lock!)
  const prevBefore = Stage.prototype._beforeActor;
  const prevAfter = Stage.prototype._afterActor;
  let activeSeatTheme = null;

  Stage.prototype._beforeActor = function (c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
    if (prevBefore) prevBefore.call(this, c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);

    // Contextual real-world weight lifting: swap generic bare `lift` from hardcoded barbell to the ACTUAL prop in the scene/line!
    if (pose && pose.act === 'lift' && !ctxInfo?.inRide) {
      const target = pickLiftPropForScene(ctxInfo?.scene || this._activeScene, this._activeBeat);
      const next = lifting(target, lt);
      pose.bob = next.bob;
      pose.lean = next.lean;
      pose.head = next.head;
      pose.hL = next.hL;
      pose.hR = next.hR;
      pose.fL = next.fL;
      pose.fR = next.fR;
      pose.prop = next.prop;
      pose.holdMode = next.holdMode;
      pose.strain = next.strain;
      pose.weightClass = next.weightClass;
      if (next.emo) pose.emo = next.emo;
    }

    const place = ctxInfo?.scene?.place;
    activeSeatTheme = null;
    if (place && !ctxInfo?.inRide && needsSeatFurniture(place, pose, pose?.act)) {
      const theme = FURNITURE_THEME[place];
      activeSeatTheme = theme;
      c.save();
      c.translate(ax, ay);
      c.scale(sc * dir, sc);
      drawChairBehind(c, theme, lt);
      c.restore();
    }
  };

  Stage.prototype._afterActor = function (c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo) {
    if (activeSeatTheme) {
      const theme = activeSeatTheme;
      activeSeatTheme = null;
      c.save();
      c.translate(ax, ay);
      c.scale(sc * dir, sc);
      drawDeskInFront(c, theme, lt, pose);
      c.restore();
    }
    if (prevAfter) prevAfter.call(this, c, actor, pose, ax, ay, dir, sc, look, lt, ctxInfo);
  };
}
