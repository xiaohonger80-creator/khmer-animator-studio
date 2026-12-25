// Vehicles that people really sit on. Units are the rider's own: feet at y 0, hips at x 0, facing right.
// back() is drawn behind the riders, front() over them. m = { roll: distance travelled, go: 0..1 speed, t, riders }.
import { blob, shape, limb, INK } from './rig.js';
const { sin, cos, PI, abs, min } = Math;

const line = (c, pts, w, col) => limb(c, pts, w, col);
function wheel(c, x, y, r, roll, { tyre = '#2c2a30', rim = '#c9d0d6', spokes = 8, wood } = {}) {
  blob(c, x, y, r, r, tyre, 2.4); blob(c, x, y, r * .7, r * .7, rim, 1.8);
  c.save(); c.translate(x, y); c.rotate(roll / r); c.strokeStyle = wood || 'rgba(60,62,72,.75)'; c.lineWidth = wood ? 5 : 1.8; c.lineCap = 'round';
  for (let i = 0; i < spokes; i++) { const a = i / spokes * PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * r * .68, sin(a) * r * .68); c.stroke(); }
  c.restore(); blob(c, x, y, r * .18, r * .18, wood || '#7d868f', 1.6);
}
// A thin cycle wheel: you can see through it.
function thinWheel(c, x, y, r, roll) {
  c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = '#4a4850'; c.lineWidth = 3; c.stroke();
  c.save(); c.translate(x, y); c.rotate(roll / r); c.strokeStyle = 'rgba(225,230,235,.9)'; c.lineWidth = 1.3; for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * r * .92, sin(a) * r * .92); c.stroke(); } c.restore(); blob(c, x, y, 3.6, 3.6, '#c9d0d6', 1.4);
}
const puff = (c, x, y, m, col = '225,225,230') => { if (m.parked) return; for (let i = 0; i < 4; i++) { const k = (m.t * (1.1 + m.go) + i / 4) % 1; c.fillStyle = `rgba(${col},${.5 * (1 - k)})`; c.beginPath(); c.arc(x - k * (26 + m.go * 40), y - k * 16, 3 + k * 9, 0, 7); c.fill(); } };
const dust = (c, x, m) => { if (m.go < .1) return; for (let i = 0; i < 5; i++) { const k = (m.t * 1.6 + i / 5) % 1; c.fillStyle = `rgba(214,170,128,${.42 * m.go * (1 - k)})`; c.beginPath(); c.ellipse(x - k * 66, -3 - k * 15, 6 + k * 17, 4 + k * 9, 0, 0, 7); c.fill(); } };
const beam = (c, x, y, m) => { if (!m.dark) return; const g = c.createLinearGradient(x, 0, x + 250, 0); g.addColorStop(0, 'rgba(255,240,180,.62)'); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 250, y - 38); c.lineTo(x + 250, y + 70); c.lineTo(x, y + 7); c.closePath(); c.fill(); };
const shadow = (c, a, b) => { c.fillStyle = 'rgba(24,14,30,.26)'; c.beginPath(); c.ellipse((a + b) / 2, 2, (b - a) / 2, 8, 0, 0, 7); c.fill(); };
const bounce = m => m.parked ? 0 : sin(m.t * 34) * .5 + sin(m.roll * .045) * 1.5 * m.go;
const trailerBounce = m => m.parked ? 0 : sin(m.t * 34 - .5) * .4 + sin(m.roll * .045 - .85) * 1.8 * m.go;

// Draws real story cargo props inside a trailer, truck, oxcart, boat or bike basket — or a classic Khmer farm harvest load when hauling generically.
function drawCargoLoad(c, items, slots, t, fallbackFarm = false) {
  if (items && items.length) {
    slots.forEach(([x, y, maxW, maxH], i) => {
      const it = items[i % items.length];
      if (!it?.fn) return;
      const w = Math.max(18, it.w || 36), h = Math.max(22, it.h || 50);
      const s = min(1.05, maxW / (w * 2), maxH / h);
      c.save(); c.translate(x, y); c.scale(s, s); it.fn(c, t, { go: 0 }); c.restore();
    });
    return;
  }
  if (!fallbackFarm) return;
  // Classic Cambodian harvest load: rice sacks + watermelon + pumpkin + banana bunch
  for (const [x, y, col] of [[-244, -74, '#f2efe6'], [-194, -74, '#e7d9b8'], [-218, -108, '#efe6cc']]) {
    shape(c, col, c => c.roundRect(x - 24, y - 34, 48, 36, 12), 2.2);
    c.strokeStyle = '#c8483a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 18, y - 26); c.lineTo(x + 18, y - 26); c.stroke();
  }
  // Watermelon & pumpkin piled on the front half of the trailer
  blob(c, -142, -90, 21, 15, '#3f9a4a', 2.2);
  blob(c, -118, -86, 15, 14, '#ee9438', 2.2);
  blob(c, -138, -110, 14, 10, '#f6d23c', 2);
}

// ---------- shared motorbike (a classic step-through, the everyday bike of Cambodia) ----------
function motoBack(c, m, col) {
  shadow(c, -74, 82); dust(c, -56, m); puff(c, -70, -20, m);
  wheel(c, -46, -23, 23, m.roll, { spokes: 10 });
  line(c, [[-66, -22], [-14, -26]], 6, '#aeb6bd'); // exhaust
  shape(c, '#3b3a42', c => c.roundRect(-22, -42, 34, 26, 7)); // engine
}
function motoFront(c, m, col, light) {
  wheel(c, 56, -23, 23, m.roll, { spokes: 10 }); line(c, [[56, -23], [44, -66], [38, -92]], 5, '#8d969e');
  shape(c, col, c => { c.moveTo(38, -50); c.quadraticCurveTo(62, -60, 82, -38); c.lineTo(72, -38); c.quadraticCurveTo(58, -50, 42, -40); c.closePath(); }, 2); // front mudguard
  shape(c, col, c => { c.moveTo(-78, -56); c.quadraticCurveTo(-58, -68, -20, -60); c.lineTo(14, -46); c.lineTo(10, -30); c.lineTo(-22, -34); c.quadraticCurveTo(-52, -52, -76, -46); c.closePath(); }); // body
  shape(c, light, c => { c.moveTo(30, -88); c.quadraticCurveTo(46, -82, 44, -62); c.quadraticCurveTo(40, -36, 26, -18); c.lineTo(14, -18); c.quadraticCurveTo(28, -44, 30, -88); }); // leg shield
  line(c, [[8, -17], [30, -17]], 5, '#55525c'); // footrest
  shape(c, '#2c2a30', c => c.roundRect(-66, -70, 74, 11, 5)); // seat
  shape(c, col, c => { c.moveTo(27, -104); c.lineTo(44, -106); c.quadraticCurveTo(56, -100, 52, -88); c.lineTo(32, -86); c.closePath(); });
  blob(c, 52, -96, 5, 7, m.dark ? '#fff3b4' : '#f4f1e2', 2); blob(c, -78, -52, 4, 5, '#e0402f', 1.6); line(c, [[40, -104], [33, -100]], 4.5, '#2c2a30'); line(c, [[36, -104], [30, -124]], 2, '#9aa3ab'); blob(c, 29, -127, 7, 5, '#bfe0ea', 1.8, -.2); beam(c, 56, -96, m);
}

function glass(c, pts) { c.fillStyle = 'rgba(190,228,240,.1)'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(pts[0][0] + 16, pts[0][1] - 14); c.lineTo(pts[1][0] + 18, pts[1][1] + 12); c.stroke(); }

// pose: how the driver sits. seats: where passengers sit (x, hip height).
export const RIDES = {
  motorbike: {
    km: 'ម៉ូតូ', speed: .8, roll: 430, w: 85, sound: 'engine', pose: { bob: 10, lean: .1, fL: [18, -15], fR: [24, -15], hR: [35, 24], hL: [31, 23] }, seats: [[-34, 70], [-58, 72]],
    back: (c, m) => { c.translate(0, bounce(m)); motoBack(c, m, '#c8343a'); if (!m.riders && m.cargoItems?.length) drawCargoLoad(c, m.cargoItems, [[-56, -70, 44, 42]], m.t); }, front: (c, m) => { c.translate(0, bounce(m)); motoFront(c, m, '#c8343a', '#f1ede2'); },
  },
  bicycle: {
    km: 'កង់', speed: .52, roll: 250, w: 80, sound: 'tick', pose: (m) => { const a = m.roll / 34; return { bob: -8, lean: .2, head: -.08, fR: [15 + cos(a) * 12, -14 + sin(a) * 12], fL: [15 - cos(a) * 12, -14 - sin(a) * 12], hR: [36, 34], hL: [33, 33] }; }, seats: [[-42, 70]],
    back(c, m) { shadow(c, -66, 78); thinWheel(c, -40, -31, 29, m.roll); thinWheel(c, 64, -31, 29, m.roll); line(c, [[-40, -31], [13, -26]], 3.5, '#2f7f8c'); line(c, [[-40, -31], [-6, -72]], 3.5, '#2f7f8c'); shape(c, '#8d969e', c => c.roundRect(-66, -68, 48, 5, 2), 1.8); line(c, [[-40, -33], [-58, -65]], 2.4, '#8d969e'); },
    front(c, m) {
      const a = m.roll / 34; line(c, [[13, -26], [-9, -80]], 4, '#37a0ad'); line(c, [[13, -26], [47, -76]], 4, '#37a0ad'); line(c, [[-5, -68], [46, -78]], 4, '#37a0ad'); line(c, [[64, -31], [45, -82], [42, -98]], 4, '#37a0ad');
      shape(c, '#2c2a30', c => { c.moveTo(-26, -86); c.quadraticCurveTo(-8, -90, 8, -83); c.quadraticCurveTo(-4, -78, -22, -78); c.closePath(); }, 2); line(c, [[42, -98], [34, -101]], 4.5, '#2c2a30');
      blob(c, 13, -26, 8, 8, '#c9d0d6', 2); line(c, [[13, -26], [13 + cos(a) * 12, -26 + sin(a) * 12]], 3, '#8d969e');
      shape(c, '#c99757', c => { c.moveTo(48, -98); c.lineTo(82, -98); c.lineTo(77, -74); c.lineTo(52, -74); c.closePath(); }, 2); c.strokeStyle = 'rgba(80,45,20,.55)'; c.lineWidth = 1.5; for (const y of [-91, -84]) { c.beginPath(); c.moveTo(50, y); c.lineTo(80, y); c.stroke(); }
      if (m.cargoItems?.length) {
        drawCargoLoad(c, m.cargoItems.slice(0, 1), [[65, -94, 30, 28]], m.t);
        if (!m.riders && m.cargoItems.length > 1) drawCargoLoad(c, m.cargoItems.slice(1, 2), [[-44, -68, 38, 34]], m.t);
      }
    },
  },
  car: {
    km: 'ឡាន', floor: [-40, -40], speed: .95, roll: 560, w: 180, sound: 'engine', pose: { bob: 22, lean: -.04, fL: [34, -16], fR: [40, -16], hR: [41, 29], hL: [38, 30] }, seats: [[-84, 56], [-58, 58], [-112, 58]],
    back(c, m) {
      const y = bounce(m); shadow(c, -205, 168); dust(c, -150, m); puff(c, -196, -26, m); c.translate(0, y);
      shape(c, '#4a5560', c => { c.moveTo(-146, -92); c.quadraticCurveTo(-128, -188, -88, -194); c.lineTo(24, -194); c.quadraticCurveTo(62, -186, 96, -92); c.closePath(); }); // cabin seen through the windows
      for (const x of [-30, -116]) shape(c, '#7c5a4a', c => c.roundRect(x, -140, 22, 60, 8), 2);
      c.strokeStyle = INK; c.lineWidth = 4.5; c.beginPath(); c.ellipse(46, -98, 5, 15, -.3, 0, 7); c.stroke();
    },
    front(c, m) {
      const col = '#2f78b7'; c.translate(0, bounce(m)); glass(c, [[-18, -98], [-18, -180], [22, -180], [78, -98]]); glass(c, [[-132, -98], [-112, -178], [-32, -180], [-32, -98]]);
      c.beginPath(); c.moveTo(-150, -92); c.quadraticCurveTo(-132, -192, -90, -200); c.lineTo(26, -200); c.quadraticCurveTo(66, -192, 100, -92); c.closePath(); // roof and pillars with two window holes
      c.moveTo(-18, -96); c.lineTo(82, -96); c.quadraticCurveTo(56, -178, 22, -182); c.lineTo(-18, -182); c.closePath(); c.moveTo(-32, -96); c.lineTo(-32, -182); c.lineTo(-84, -182); c.quadraticCurveTo(-116, -174, -134, -96); c.closePath();
      c.fillStyle = col; c.fill('evenodd'); c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke();
      shape(c, col, c => { c.moveTo(-198, -34); c.quadraticCurveTo(-204, -88, -180, -96); c.lineTo(98, -98); c.quadraticCurveTo(152, -90, 160, -66); c.quadraticCurveTo(166, -40, 158, -28); c.lineTo(-190, -26); c.closePath(); }, 2.8);
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-180, -88, 290, 7); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-194, -42, 350, 13);
      c.strokeStyle = 'rgba(20,20,40,.5)'; c.lineWidth = 2; for (const x of [-140, -26, 84]) { c.beginPath(); c.moveTo(x, -94); c.lineTo(x, -42); c.stroke(); } for (const x of [-58, 48]) shape(c, '#dfe5ea', c => c.roundRect(x, -78, 20, 6, 3), 1.5);
      blob(c, 150, -66, 9, 11, m.dark ? '#fff3b4' : '#fbf7e4', 2.2); blob(c, -193, -70, 5, 11, '#e0402f', 2); shape(c, '#8d969e', c => c.roundRect(138, -40, 34, 11, 5), 2); shape(c, '#8d969e', c => c.roundRect(-210, -40, 34, 11, 5), 2); beam(c, 158, -64, m);
      c.translate(0, -bounce(m)); for (const x of [-128, 92]) { blob(c, x, -32, 39, 38, '#23222a', 0); wheel(c, x, -29, 29, m.roll, { spokes: 5 }); } c.fillStyle = 'rgba(0,0,0,0)';
    },
  },
  tuktuk: {
    km: 'តុកតុក', floor: [0, -48], speed: .65, roll: 400, w: 160, sound: 'engine', pose: { bob: 10, lean: .06, fL: [18, -15], fR: [24, -15], hR: [35, 24], hL: [31, 23] }, seats: [[-118, 88], [-172, 88], [-146, 90]],
    back(c, m) {
      shadow(c, -236, 82); const y = bounce(m); c.translate(0, y); for (const x of [-218, -86]) line(c, [[x, -62], [x, -206]], 5, '#e2b23c');
      shape(c, '#8a3f34', c => c.roundRect(-212, -138, 118, 58, 8), 2); c.translate(0, -y); motoBack(c, m);
    },
    front(c, m) {
      const y = bounce(m); c.translate(0, y); motoFront(c, m, '#2f6b5c', '#f1ede2'); line(c, [[-50, -60], [-92, -50]], 6, '#55525c');
      shape(c, '#2f8f7a', c => { c.moveTo(-230, -92); c.lineTo(-82, -92); c.quadraticCurveTo(-74, -66, -84, -42); c.lineTo(-222, -42); c.closePath(); }, 2.8); c.strokeStyle = '#f3c94b'; c.lineWidth = 3; c.beginPath(); c.moveTo(-222, -82); c.lineTo(-90, -82); c.moveTo(-220, -52); c.lineTo(-90, -52); c.stroke(); for (let i = 0; i < 4; i++) blob(c, -204 + i * 33, -67, 7, 7, i % 2 ? '#f3c94b' : '#e8835a', 1.6);
      for (const x of [-230, -78]) line(c, [[x, -90], [x, -204]], 5, '#f3c94b');
      shape(c, '#c8343a', c => { c.moveTo(-250, -202); c.quadraticCurveTo(-236, -236, -154, -240); c.quadraticCurveTo(-72, -236, -58, -202); c.closePath(); }, 2.8); for (let i = 0; i < 12; i++) shape(c, i % 2 ? '#f3c94b' : '#fff5dc', c => { const x = -250 + i * 16; c.moveTo(x, -202); c.lineTo(x + 16, -202); c.lineTo(x + 8, -187 + sin(m.t * 4 + i) * 1.5); c.closePath(); }, 1.3);
      c.translate(0, -y); wheel(c, -152, -28, 28, m.roll, { spokes: 8 });
    },
  },
  truck: {
    km: 'ឡានដឹកទំនិញ', floor: [-44, -62], speed: .75, roll: 480, w: 200, sound: 'truck', pose: { bob: -6, y: -26, lean: -.04, fL: [30, -20], fR: [36, -20], hR: [41, 29], hL: [38, 30] }, seats: [[-104, 118], [-158, 118], [-208, 118]],
    back(c, m) {
      shadow(c, -262, 132); dust(c, -200, m); puff(c, -250, -24, m, '120,118,124'); c.translate(0, bounce(m));
      shape(c, '#4a5560', c => { c.moveTo(-50, -100); c.lineTo(-50, -214); c.lineTo(54, -214); c.lineTo(92, -118); c.lineTo(92, -100); c.closePath(); }); shape(c, '#7c5a4a', c => c.roundRect(-40, -170, 20, 70, 8), 2); c.strokeStyle = INK; c.lineWidth = 4.5; c.beginPath(); c.ellipse(46, -126, 5, 15, -.3, 0, 7); c.stroke();
      for (const x of [-246, -64]) line(c, [[x, -92], [x, -146]], 5, '#7c4f35'); line(c, [[-246, -142], [-64, -142]], 5, '#9c6b43');
      if (!m.riders && m.cargoItems?.length) drawCargoLoad(c, m.cargoItems, [[-214, -96, 56, 56], [-156, -96, 58, 58], [-100, -96, 54, 56]], m.t);
      else if (!m.riders) for (const [x, y, q] of [[-214, -92, 0], [-160, -92, 1], [-106, -92, 2], [-188, -130, 2], [-132, -130, 0]]) shape(c, ['#f2efe6', '#e7d9b8', '#dfe6d2'][q], c => c.roundRect(x - 27, y - 38, 54, 40, 13), 2.2);
    },
    front(c, m) {
      const y = bounce(m), col = '#e2a032'; c.translate(0, y); glass(c, [[-20, -124], [-20, -202], [44, -202], [76, -124]]);
      c.beginPath(); c.moveTo(-58, -100); c.lineTo(-58, -222); c.lineTo(56, -222); c.lineTo(98, -120); c.lineTo(98, -100); c.closePath(); c.moveTo(-32, -122); c.lineTo(80, -122); c.lineTo(46, -206); c.lineTo(-32, -206); c.closePath(); c.fillStyle = col; c.fill('evenodd'); c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke();
      shape(c, col, c => { c.moveTo(-58, -112); c.lineTo(98, -116); c.quadraticCurveTo(128, -108, 130, -80); c.lineTo(130, -36); c.lineTo(-58, -36); c.closePath(); }, 2.8); c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(-56, -52, 184, 14); c.strokeStyle = 'rgba(60,30,10,.5)'; c.lineWidth = 2; c.strokeRect(-38, -106, 92, 60); shape(c, '#dfe5ea', c => c.roundRect(-30, -90, 20, 6, 3), 1.5);
      shape(c, '#b07a45', c => c.rect(-256, -110, 194, 46), 2.8); c.strokeStyle = 'rgba(70,35,15,.6)'; c.lineWidth = 2.4; for (const q of [-95, -80]) { c.beginPath(); c.moveTo(-254, q); c.lineTo(-64, q); c.stroke(); } for (const x of [-208, -160, -110]) { c.beginPath(); c.moveTo(x, -110); c.lineTo(x, -64); c.stroke(); } shape(c, '#3b3a42', c => c.rect(-256, -64, 200, 14), 2);
      blob(c, 124, -74, 7, 10, m.dark ? '#fff3b4' : '#fbf7e4', 2); shape(c, '#8d969e', c => c.roundRect(104, -44, 36, 12, 5), 2); blob(c, -256, -70, 4, 7, '#e0402f', 1.6); beam(c, 130, -72, m);
      c.translate(0, -y); for (const x of [-206, -140, 66]) { blob(c, x, -34, 38, 36, '#23222a', 0); wheel(c, x, -30, 30, m.roll, { spokes: 6 }); }
    },
  },
  tractor: {
    km: 'ត្រាក់ទ័រ', speed: .32, roll: 190, w: 120, sound: 'truck', pose: { bob: -4, y: -34, lean: .04, fL: [32, 2], fR: [37, 2], hR: [39, 24], hL: [35, 25] }, seats: [[-142, 100], [-188, 100], [-234, 100]],
    back(c, m) {
      const hasTrailer = Boolean(m.trailer || m.riders > 0 || m.cargoItems?.length);
      shadow(c, hasTrailer ? -286 : -70, 148);
      dust(c, hasTrailer ? -235 : -40, m);
      if (hasTrailer) {
        const tb = trailerBounce(m);
        wheel(c, -196, -34, 30, m.roll, { rim: '#e2b23c', spokes: 6 });
        line(c, [[-54, -48 + bounce(m)], [-102, -56 + tb]], 6, '#44424c'); // iron hitch drawbar
        blob(c, -66, -50 + bounce(m), 4, 4, '#2c2a30', 1.6);
        c.save(); c.translate(0, tb);
        for (const x of [-272, -104]) line(c, [[x, -74], [x, -112]], 5, '#7c4f35');
        line(c, [[-274, -108], [-102, -108]], 5, '#9c6b43');
        shape(c, '#8a5a38', c => c.rect(-274, -102, 172, 34), 2);
        if (!m.riders) drawCargoLoad(c, m.cargoItems, [[-242, -74, 52, 54], [-188, -74, 54, 56], [-134, -74, 52, 54]], m.t, true);
        else if (m.cargoItems?.length) drawCargoLoad(c, m.cargoItems.slice(0, 1), [[-120, -74, 42, 46]], m.t);
        c.restore();
      }
      c.translate(0, bounce(m)); line(c, [[92, -92], [92, -146]], 6, '#55525c'); puff(c, 92, -146, m, '110,108,114'); shape(c, '#55525c', c => c.roundRect(-34, -70, 140, 26, 6)); wheel(c, -24, -44, 40, m.roll, { rim: '#e2b23c', spokes: 6 });
    },
    front(c, m) {
      const hasTrailer = Boolean(m.trailer || m.riders > 0 || m.cargoItems?.length);
      if (hasTrailer) {
        const tb = trailerBounce(m);
        c.save(); c.translate(0, tb);
        shape(c, '#b07a45', c => c.rect(-278, -104, 178, 44), 2.6);
        c.strokeStyle = 'rgba(70,35,15,.58)'; c.lineWidth = 2.2;
        for (const q of [-90, -76]) { c.beginPath(); c.moveTo(-276, q); c.lineTo(-102, q); c.stroke(); }
        for (const x of [-234, -188, -142]) { c.beginPath(); c.moveTo(x, -104); c.lineTo(x, -60); c.stroke(); }
        shape(c, '#3b3a42', c => c.rect(-278, -62, 180, 12), 2); // steel chassis bar
        blob(c, -278, -68, 4, 6, '#e0402f', 1.6); // red tail reflector
        c.restore();
        wheel(c, -184, -33, 33, m.roll, { rim: '#e2b23c', spokes: 6 });
      }
      c.translate(0, bounce(m)); shape(c, '#c8343a', c => { c.moveTo(34, -60); c.lineTo(34, -100); c.quadraticCurveTo(90, -108, 132, -94); c.lineTo(136, -54); c.lineTo(34, -52); c.closePath(); }, 2.8); c.strokeStyle = 'rgba(60,10,15,.6)'; c.lineWidth = 2.4; for (const x of [98, 108, 118]) { c.beginPath(); c.moveTo(x, -90); c.lineTo(x, -64); c.stroke(); } blob(c, 134, -80, 6, 8, m.dark ? '#fff3b4' : '#fbf7e4', 2);
      line(c, [[34, -90], [44, -124]], 4, '#55525c'); c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.ellipse(44, -126, 13, 6, .4, 0, 7); c.stroke(); shape(c, '#2c2a30', c => c.roundRect(-34, -106, 44, 9, 4), 2); line(c, [[-34, -102], [-40, -138]], 6, '#2c2a30');
      c.translate(0, -bounce(m)); c.save(); c.translate(-12, -50); c.rotate(m.roll / 50); c.strokeStyle = INK; c.lineWidth = 12; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; c.beginPath(); c.moveTo(cos(a) * 44, sin(a) * 44); c.lineTo(cos(a + .12) * 53, sin(a + .12) * 53); c.stroke(); } c.restore(); wheel(c, -12, -50, 48, m.roll, { rim: '#e2b23c', spokes: 6 }); wheel(c, 112, -27, 27, m.roll, { rim: '#e2b23c', spokes: 6 });
      shape(c, '#c8343a', c => { c.moveTo(-66, -84); c.quadraticCurveTo(-14, -126, 40, -84); c.lineTo(34, -78); c.quadraticCurveTo(-14, -112, -58, -78); c.closePath(); }, 2.4);
    },
  },
  oxcart: {
    km: 'រទេះគោ', speed: .26, roll: 170, w: 215, sound: 'hoof', pose: { bob: -8, lean: .05, fL: [26, -34], fR: [32, -30], hR: [38, 22], hL: [32, 26] }, seats: [[-56, 92], [-104, 92], [-80, 94]],
    back(c, m) {
      shadow(c, -150, 288); const s = m.roll / 26; wheel(c, -50, -46, 42, m.roll, { tyre: '#6b4630', rim: '#d8ae72', spokes: 8, wood: '#6b4630' }); line(c, [[10, -74], [196, -92]], 6, '#7c4f35');
      if (m.cargoItems?.length && m.riders < 2) drawCargoLoad(c, m.cargoItems, [[-116, -86, 46, 48], [-64, -86, 48, 50]], m.t);
      c.save(); c.translate(206, 0); walkingOx(c, m, s); c.restore();
    },
    front(c, m) {
      const s = m.roll / 26; c.strokeStyle = '#5b3b28'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(40, -108 + sin(s) * 1.5); c.quadraticCurveTo(140, -94, 262, -92 + sin(s) * 3); c.stroke();
      for (const x of [-136, -92, -48, -6]) line(c, [[x, -80], [x - 3, -112]], 4, '#8a5a38'); line(c, [[-142, -110], [-2, -110]], 5, '#a9764a'); shape(c, '#b07a45', c => { c.moveTo(-148, -88); c.lineTo(34, -88); c.lineTo(28, -68); c.lineTo(-140, -68); c.closePath(); }, 2.6);
      wheel(c, -62, -46, 46, m.roll, { tyre: '#7c4f35', rim: '#e0ba80', spokes: 8, wood: '#7c4f35' });
    },
  },
  row: {
    km: 'ទូក', speed: .3, roll: 120, w: 190, water: true, seats: [[-84, 36], [86, 36], [-128, 34]],
    back(c, m) { c.translate(0, sin(m.t * 1.8) * 2); c.fillStyle = '#6b4630'; c.beginPath(); c.ellipse(0, -24, 180, 13, 0, 0, 7); c.fill(); if (m.cargoItems?.length && m.riders < 2) drawCargoLoad(c, m.cargoItems, [[84, -22, 48, 44], [-108, -22, 44, 42]], m.t); },
    front(c, m) {
      c.translate(0, sin(m.t * 1.8) * 2); shape(c, '#9c6b43', c => { c.moveTo(-214, -50); c.quadraticCurveTo(-158, -22, 0, -22); c.quadraticCurveTo(158, -22, 214, -50); c.quadraticCurveTo(172, 26, 74, 28); c.lineTo(-74, 28); c.quadraticCurveTo(-172, 26, -214, -50); }, 2.8); c.strokeStyle = 'rgba(40,20,10,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-180, -6); c.quadraticCurveTo(0, 12, 180, -6); c.stroke();
      c.fillStyle = 'rgba(86,164,190,.96)'; c.beginPath(); c.ellipse(0, 33, 250, 15, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { const k = (m.t * .5 + i / 4) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.moveTo(-150 - k * 80, 26 + i * 2); c.lineTo(-190 - k * 90, 27 + i * 2); c.stroke(); } c.globalAlpha = 1;
    },
  },
};

function walkingOx(c, m, s) {
  const col = '#c9a27c', n = sin(s) * 3; line(c, [[-62, -78], [-78, -42 + sin(m.t * 2.2) * 5]], 4, col);
  for (const [x, p] of [[-46, 0], [34, PI * .5], [-30, PI], [50, PI * 1.5]]) { const k = sin(s + p) * 15 * m.go, up = -Math.max(0, cos(s + p)) * 9 * m.go; line(c, [[x, -48], [x + k * .4, -26 + up * .4], [x + k, -4 + up]], 11, col); }
  blob(c, 0, -70 + n * .3, 66, 33, col); blob(c, 20, -100 + n * .3, 20, 13, col); line(c, [[40, -108], [48, -70]], 6, '#7c4f35'); blob(c, 74, -86 + n, 25, 19, col); blob(c, 92, -78 + n, 14, 12, '#ecd3ba');
  for (const q of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(66 + q * 7, -102 + n); c.quadraticCurveTo(60 + q * 20, -120 + n, 70 + q * 19, -130 + n); c.stroke(); c.strokeStyle = '#efe3cb'; c.lineWidth = 4; c.stroke(); } blob(c, 78, -90 + n, 3, 4, INK, 0); blob(c, 56, -92 + n, 13, 6, col, 2, .4);
}

// Things a rider may do without getting off.
export const STAY_ON = new Set(['idle', 'talk', 'nod', 'think', 'point', 'laugh', 'shock', 'scared', 'angry', 'cheer', 'clap', 'sit', 'cry', 'hold', 'wave']);
export const isRide = a => Object.hasOwn(RIDES, a);
export function ridePose(name, m, gesture, t) {
  const r = RIDES[name], p = typeof r.pose === 'function' ? r.pose(m) : r.pose, o = { bob: 0, lean: 0, head: sin(t * 1.7) * .03, y: 0, rot: 0, prop: null, emo: null, ...p, seat: 1 };
  if (gesture === 'wave' || gesture === 'point' || gesture === 'cheer') o.hL = gesture === 'point' ? [48, -8] : [-18 + sin(t * 9) * 8, -40];
  if (gesture === 'laugh') o.head = -.14 + sin(t * 10) * .03; if (gesture === 'nod') o.head = .05 + abs(sin(t * 3.6)) * .14;
  return o;
}
// Passengers sit with knees forward and hold on.
export const passengerPose = (name, hip, gesture, t) => {
  const moto = name === 'motorbike' || name === 'bicycle', o = { bob: 78 - hip > 0 ? min(44, 78 - hip) : 0, lean: .02, head: sin(t * 1.4 + 1) * .05, y: hip > 78 ? -(hip - 78) : 0, rot: 0, prop: null, emo: null, seat: 1, fL: moto ? [16, -22] : [34, -(hip > 100 ? 4 : 10)], fR: moto ? [20, -22] : [40, -(hip > 100 ? 4 : 10)], hR: moto ? [31, 22] : [27, 32], hL: moto ? [28, 24] : [18, 36] };
  if (gesture === 'wave' || gesture === 'cheer') o.hR = [22 + sin(t * 9) * 11, -38]; if (gesture === 'point') o.hR = [50, -8]; if (gesture === 'laugh') o.head = -.14; return o;
};
