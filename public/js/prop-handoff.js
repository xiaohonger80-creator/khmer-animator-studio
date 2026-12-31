// Universal Prop Auto-Carry & Hand-to-Hand Passing Engine (Zero shadowBlur, Acyclic ESM!)
//   1. Automatically equips any stranded carryable prop in `scene.props` (e.g. `bag`, `lantern`, `phone`,
//      `books`, `flowers`, `umbrella`, `basket`, etc.) into the nearest actor's hand — so portable items
//      never stay awkwardly abandoned on a wooden stool on the far side of the frame!
//   2. Animates REAL hand-to-hand object passing (`ហុចឲ្យគ្នា`): both actors face each other, giver
//      extends the object, receiver opens both hands to accept, the object travels along a graceful
//      arc from Giver's palm to Receiver's palm, and Receiver persistently holds it on following beats!
import { infoOf, inUse, HELD_TOO, WEARABLE, SHOULDERABLE, HEADABLE, findThings } from './names.js';
import { LOOK, inHand } from './rig.js';
import { KHMER_ANCIENT_HAND_KEYS } from './khmer-ancient-pack.js';

const { sin, cos, abs, max, min, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

const NEVER_CARRY = new Set([
  'table', 'bed', 'chair', 'bench', 'sofa', 'desk', 'shelf', 'wardrobe', 'fridge', 'stove',
  'tv', 'computer', 'well', 'fire', 'compost', 'tree', 'mango', 'palm', 'house', 'rock',
  'bridge', 'brokenbridge', 'tent', 'sign', 'lamp', 'streetlight', 'trafficlight', 'atm',
  'vending', 'fountain', 'busstop', 'crane', 'throne', 'piano', 'blackboard', 'mirror',
  'trashbin', 'mailbox', 'hydrant', 'target', 'armor', 'trap', 'mortar', 'sewing', 'wheel',
  'plough', 'fishingnet', 'fishtrap', 'telescope', 'drone', 'balloon', 'haystack', 'fence',
  'cage', 'pagoda', 'stall', 'statue', 'skyscraper', 'cloudseat', 'coffeemaker', 'shoppingcart',
  'mat', 'mosquitonet', 'fan', 'roneat', 'gong', 'bus', 'plane', 'car', 'truck', 'tuktuk',
  'tractor', 'oxcart', 'motorbike', 'bicycle', 'boat', 'ship', 'sailship', 'train', 'helicopter',
  'rocket', 'ambulance', 'cyclo', 'cannon', 'tank',
]);

const SURFACE_ANCHOR_RE = /នៅលើ(?:តុ|កៅអី|គ្រែ|ដី|ធ្នើ|កន្ទេល|បង់)|ដាក់(?:នៅ)?លើ|ទុក(?:នៅ)?លើ|លើតុ|លើកៅអី|on the (?:table|desk|chair|floor|ground|bed|stool|shelf|bench)/i;
const PASS_VERB_RE = /ហុច|ប្រគល់|ជូន(?:ដល់|ទៅ|មក)?|បោះ(?:ឲ្យ|ឱ្យ)|ឲ្យ(?:គ្នា|ទៅ|មក)|ឱ្យ(?:គ្នា|ទៅ|មក)|\b(?:hands?|passes?|gives?|gave|offers?)\b(?:\s+(?:it|this|that|over|to))?/i;
const BUSY_ACTIONS = new Set(['sleep', 'swim', 'climb', 'row', 'motorboat', 'car', 'truck', 'tuktuk', 'tractor', 'oxcart', 'motorbike', 'bicycle', 'ride', 'horse', 'warhorse', 'elephant', 'warelephant', 'camel', 'buffalo', 'ox']);
const FREE_ACTIONS = new Set(['idle', 'talk', 'walk', 'run', 'sneak', 'nod', 'think', 'wave', 'point', 'sit', 'stand', 'happy', 'sad', 'scared', 'angry', 'shock', 'laugh']);

const EXTRA_HAND_PROPS = new Set([
  'lantern', 'umbrella', 'flute', 'drum', 'rod', 'brush', 'wallet', 'purse',
  'books', 'flowers', 'basket', 'money', 'trophy', 'gift', 'bag', 'backpack',
  'suitcase', 'briefcase', 'shoppingbag', 'birthday', 'radio', 'ball', 'jar',
  'chest', 'ricesack', 'sack', 'log', 'chapei', 'bamboo', 'ladder',
  ...KHMER_ANCIENT_HAND_KEYS,
]);

export function isCarryableProp(name) {
  const k = String(name || '').trim();
  if (!k || NEVER_CARRY.has(k)) return false;
  if (EXTRA_HAND_PROPS.has(k)) return true;
  const o = infoOf(k);
  if (o) {
    if (o.kind === 'animal' || o.out || o.back || o.sea || o.air) return false;
    if (o.hand) return true;
  }
  if (Object.hasOwn(HELD_TOO, k) || Object.hasOwn(WEARABLE, k) || Object.hasOwn(SHOULDERABLE, k) || Object.hasOwn(HEADABLE, k)) return true;
  if (inHand[k]) return true;
  return Boolean(o && o.kind !== 'animal' && (o.h || 0) <= 96);
}

export function defaultCarryAction(name) {
  const k = String(name || '').trim();
  if (!k) return 'idle';
  if (k === 'backpack') return 'wear:backpack';
  if (k === 'glasses') return 'wear:glasses';
  if (k === 'hat' || k === 'helmet' || k === 'crown') return 'wear:' + k;
  if (k === 'ricesack' || k === 'sack' || k === 'log' || k === 'bamboo') return 'shoulder:' + k;
  // Handbags (`bag`), shopping bags, briefcases, suitcases & all everyday objects are held right in hand!
  return 'hold:' + k;
}

export function isPropAnchoredToSurface(sceneText = '') {
  return SURFACE_ANCHOR_RE.test(String(sceneText || ''));
}

// Compute a deterministic per-scene carry & handover plan (memoized on `sg` by beat/actor signature).
export function computeScenePropPlan(sg, cast = {}) {
  const scene = sg?.scene;
  if (!scene || !Array.isArray(scene.actors) || !scene.actors.length) {
    return { hiddenProps: new Set(), handoffs: [], ownerAt: () => null, handoffAt: () => null };
  }
  const beats = sg.beats || [];
  const roles = scene.actors.map(a => a.role);
  const startX = Object.fromEntries(scene.actors.map(a => [a.role, a.x ?? 0]));
  const isHuman = r => !LOOK[cast[r]?.look]?.quadruped && LOOK[cast[r]?.look]?.head !== 'beast';
  const sceneText = beats.map(b => `${b?.km || ''} ${b?.en || ''}`).join(' ');
  const anchored = isPropAnchoredToSurface(sceneText);

  // Collect props already explicitly used by any actor action in this scene
  const explicitUsed = new Set();
  for (const r of roles) {
    for (const step of (sg.tracks?.[r] || [])) {
      const u = inUse(step.action || '');
      if (u && u !== step.action) explicitUsed.add(u);
      else if (step.action && /^(?:hold|wear|shoulder|head|lift|give|receive):/.test(step.action)) {
        explicitUsed.add(step.action.split(':')[1]);
      } else if (u) {
        explicitUsed.add(u);
      }
    }
  }

  // Step 1: Auto-equip stranded carryable props in `scene.props` onto the nearest free actor!
  const initialCarry = {}; // role -> carryAction
  const hiddenProps = new Set();
  const busyRoles = new Set(roles.filter(r => (sg.tracks?.[r] || []).some(s => BUSY_ACTIONS.has(s.action))));

  if (!anchored) {
    const takenRoles = new Set();
    for (const q of (scene.props || [])) {
      const name = q?.name;
      if (!name || explicitUsed.has(name) || !isCarryableProp(name)) continue;
      // Pick closest non-busy actor (prefer human over animal like monkey/tiger!)
      const candidates = roles
        .filter(r => !busyRoles.has(r) && !takenRoles.has(r))
        .sort((a, b) => {
          const hb = (isHuman(b) ? 1 : 0) - (isHuman(a) ? 1 : 0);
          if (hb !== 0) return hb;
          return abs((startX[a] ?? 0) - (q.x ?? 0)) - abs((startX[b] ?? 0) - (q.x ?? 0));
        });
      const owner = candidates[0];
      if (!owner) continue;
      initialCarry[owner] = defaultCarryAction(name);
      takenRoles.add(owner);
      hiddenProps.add(name);
    }
  }

  // Step 2: Walk through beats deterministically to detect hand-to-hand passes (`give` / `give:<item>` / `ហុច`)
  // and propagate persistent ownership so the RECEIVER keeps holding the item on subsequent beats!
  const stateByBeat = []; // array indexed by bi: Map<role, carryAction>
  const handoffs = [];    // { bi, t0, t1, giver, receiver, item, carryAction }
  const held = new Map(Object.entries(initialCarry));

  for (let bi = 0; bi < beats.length; bi++) {
    const b = beats[bi];
    const txt = `${b?.km || ''} ${b?.en || ''}`;
    const acts = b?.acts || [];

    // Update explicit pickups on this beat
    for (const a of acts) {
      if (a.action && /^(?:hold|wear|shoulder|head|lift):/.test(a.action)) {
        held.set(a.role, a.action);
        const item = a.action.split(':')[1];
        if (item) hiddenProps.add(item);
      }
    }

    // Check for explicit `give` / `give:<item>` OR passing verb in beat text when >= 2 actors exist
    const explicitGive = acts.find(a => a.action === 'give' || String(a.action || '').startsWith('give:'));
    const textPass = !explicitGive && PASS_VERB_RE.test(txt) && roles.length >= 2;
    let beatHandoff = null;

    if ((explicitGive || textPass) && roles.length >= 2) {
      let giver = explicitGive?.role || (b?.who && b.who !== '-' && b.who !== 'n' && roles.includes(b.who) ? b.who : null);
      if (!giver) giver = roles.find(r => held.has(r) && !busyRoles.has(r)) || roles[0];

      // Determine passed item: explicit `give:<item>` > carried item > item mentioned in beat > 'gift'
      let item = null;
      if (explicitGive?.action?.startsWith('give:')) item = explicitGive.action.slice(5);
      if (!item && held.has(giver)) item = held.get(giver).split(':')[1];
      if (!item) {
        const mentioned = findThings(txt).find(([, k]) => isCarryableProp(k));
        if (mentioned) item = mentioned[1];
      }
      if (!item && hiddenProps.size) item = [...hiddenProps][0];
      if (!item && explicitGive) item = 'gift';

      // Receiver: closest OTHER visible free actor
      if (item && giver && !busyRoles.has(giver)) {
        const recvCandidates = roles
          .filter(r => r !== giver && !busyRoles.has(r))
          .sort((a, b2) => {
            const hb = (isHuman(b2) ? 1 : 0) - (isHuman(a) ? 1 : 0);
            if (hb !== 0) return hb;
            return abs((startX[a] ?? 0) - (startX[giver] ?? 0)) - abs((startX[b2] ?? 0) - (startX[giver] ?? 0));
          });
        const receiver = recvCandidates[0];
        if (receiver) {
          const carryAction = defaultCarryAction(item);
          beatHandoff = {
            bi,
            t0: b.t0 ?? sg.t0 ?? 0,
            t1: max((b.t0 ?? sg.t0 ?? 0) + 1.2, b.t1 ?? sg.t1 ?? 2),
            giver,
            receiver,
            item,
            carryAction,
          };
          handoffs.push(beatHandoff);
          hiddenProps.add(item);
        }
      }
    }

    // Snapshot ownership at start of beat bi
    stateByBeat.push(new Map(held));

    // After the handoff beat completes, ownership transfers cleanly from giver -> receiver!
    if (beatHandoff) {
      held.delete(beatHandoff.giver);
      held.set(beatHandoff.receiver, beatHandoff.carryAction);
    }
  }

  return {
    hiddenProps,
    handoffs,
    ownerAt(role, bi, t) {
      if (bi < 0 || bi >= stateByBeat.length) return null;
      const h = handoffs.find(x => x.bi === bi);
      if (h) {
        const k = clamp((t - h.t0) / max(0.8, h.t1 - h.t0), 0, 1);
        if (role === h.giver) return k < 0.28 ? h.carryAction : null;
        if (role === h.receiver) return k >= 0.72 ? h.carryAction : null;
      }
      return stateByBeat[bi].get(role) || null;
    },
    handoffAt(bi) {
      return handoffs.find(x => x.bi === bi) || null;
    },
    isFreeForAutoCarry(act) {
      return FREE_ACTIONS.has(String(act || 'idle'));
    },
  };
}

// Compute exact world coordinates of an actor's active hand (matching rig.js shoulder + IK target)
export function actorHandWorld(footX, footY, pose, look, dir, sc) {
  const L = LOOK[look] || LOOK.boy;
  const asc = sc * (L.scale || 1);
  const hipY = -78 + (pose?.bob || 0);
  const lean = (pose?.lean || 0) + (L.stoop || 0);
  const shX = sin(lean) * 50, shY = hipY - cos(lean) * 50;
  const hand = pose?.hR || [28, 18];
  const lx = shX + hand[0];
  const ly = shY + hand[1];
  return { x: footX + lx * asc * dir, y: footY + ly * asc };
}

// Draw the actual carried object gracefully arcing from Giver's extended hand -> Receiver's open hand!
export function drawActiveHandoff(c, h, gWorld, rWorld, t, sc, propMap = null) {
  if (!h || !gWorld || !rWorld) return false;
  const k = clamp((t - h.t0) / max(0.8, h.t1 - h.t0), 0, 1);
  if (k < 0.28 || k >= 0.72) return false;
  const u = (k - 0.28) / (0.72 - 0.28);
  const e = u * u * (3 - 2 * u);
  const x = lerp(gWorld.x, rWorld.x, e);
  const y = lerp(gWorld.y, rWorld.y, e) - sin(e * PI) * 28 * sc;

  const info = infoOf(h.item);
  const spec = inHand[h.item] || (propMap?.[h.item] ? { f: propMap[h.item], h: info?.h || 42, w: info?.w || 32 } : null);
  const fn = spec?.f;
  if (typeof fn !== 'function') return false;
  const s = min(0.88, 56 / max(24, (spec.w || 32) * 1.9), 50 / max(24, spec.h || 42)) * sc;

  c.save();
  c.translate(x, y);
  c.rotate((e - 0.5) * 0.28);
  // Subtle golden handoff sparkle glints (zero shadowBlur!)
  c.fillStyle = 'rgba(255,244,168,0.85)';
  for (let i = 0; i < 3; i++) {
    const a = t * 5 + i * (PI * 2 / 3);
    c.beginPath(); c.arc(cos(a) * 22 * sc, -14 * sc + sin(a) * 14 * sc, 2.6 * sc, 0, PI * 2); c.fill();
  }
  c.scale(s, s);
  c.translate(0, (spec.h || 42) * 0.35);
  fn(c, t);
  c.restore();
  return true;
}
