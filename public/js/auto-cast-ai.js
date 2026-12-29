// Built-In Automatic AI Character Artist (Zero API Key, Zero Manual Clicks!).
// Whenever a new story introduces a character name that needs a fresh appearance — or detects a gender/age/role
// mismatch — this engine profiles the character from ALL dialogue & narration lines (male/female, child/young/adult/elder,
// occupation/theme) and automatically draws & registers a unique thick-outlined 2D puppet look (`LOOK['auto_...']`)
// compatible with IK walking, lip-sync, vehicles, props, thumbnails, Series Locks, and MP4 export.
import { LOOKS } from './catalog.js';
import { LOOK, INK } from './rig.js';
import { LOOK_KM } from './paste.js';
import { syncCustomLook } from './people.js';
import { analyzeKhmerName, analyzeDialogueForCharacter } from './khmer-identity.js';

const LS_KEY = 'kas-auto-chars-v1';
const { PI, sin, cos } = Math;

const NON_HUMAN_LOOKS = new Set([
  'rabbit', 'monkey', 'tiger', 'lion', 'elephant', 'bear', 'panda', 'wolf', 'fox', 'dog', 'cat',
  'ox', 'buffalo', 'horse', 'zebra', 'leopard', 'pig', 'goat', 'deer', 'giraffe', 'camel', 'rhino',
  'hippo', 'mouse', 'squirrel', 'crocodile', 'turtle', 'frog', 'snake', 'crow', 'bird', 'parrot',
  'owl', 'chicken', 'duck', 'ghost', 'robot', 'robot_mech', 'robot_nano', 'robot_cyber', 'robot_gold',
  'ap', 'preta', 'prey', 'bananaghost', 'kanto_kh', 'sorcerer', 'taihong', 'banyanghost',
  'mummy', 'mummy_queen', 'zombie', 'vampire', 'skeleton', 'franken', 'wellghost', 'clown_scary', 'ugly_witch', 'plague_doc',
  'asian_dragon', 'khmer_naga', 'euro_dragon', 'ice_dragon', 'phoenix_myth', 'unicorn_myth', 'griffin_myth', 'kitsune_myth', 'kingkong', 'godzilla',
  'hero_iron', 'hero_cap', 'hero_spider', 'hero_thor', 'hero_hulk', 'hero_panther', 'hero_strange',
  'hero_bat', 'hero_super', 'hero_wonder', 'hero_flash', 'hero_aqua', 'hero_saiyan', 'hero_ultra',
]);

const SKIN_PALETTE = ['#c98d63', '#d49a6f', '#dc9f74', '#e4b085', '#ebb990', '#c2855c'];
const HAIR_DARK = ['#1b1414', '#241a18', '#2c1f1c', '#18141c', '#33241f', '#211820'];
const HAIR_ELDER = ['#e7e2da', '#dcd5cc', '#cfc8bf', '#c4bdb4', '#f0ebe2'];
const SHIRT_F = ['#e05d86', '#2f9b96', '#d87a4a', '#9c56a0', '#4f88c6', '#c9546e', '#3c9678', '#df9b34', '#7564b8', '#e26f5b'];
const SHIRT_M = ['#3b7d5e', '#3f6fb0', '#c97b36', '#5e768f', '#b85442', '#2d8b84', '#7b5fa0', '#d89b2f', '#4e6f56', '#3d5a80'];
const PANTS_POOL = ['#2c3a52', '#3a4660', '#4a3568', '#284b54', '#383d48', '#563c50', '#3f5240', '#5a4438', '#2e3858', '#6a384c'];
const KRAMA_POOL = ['#c8343a', '#3a62a8', '#3f8f7d', '#e8b23a', '#b8404a', '#4f7f4a'];
const BOW_POOL = ['#f3c94b', '#ff6b9d', '#38bdf8', '#fb7185', '#4ade80', '#f97316', '#f472b6'];

const AGE_KM = { child: 'កុមារ', young: 'យុវវ័យ', adult: 'មនុស្សធំ', elder: 'ចាស់ទុំ' };
const GENDER_KM = { f: 'ស្រី', m: 'ប្រុស' };

const hashStr = s => {
  let h = 2166136261;
  const txt = String(s || '');
  for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const prng = seed => {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
const khNum = s => +String(s).replace(/[០-៩]/g, d => String(d.charCodeAt(0) - 0x17E0));
const escRe = s => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const LOOK_IS_FEMALE = new Set([
  'girl', 'girl2', 'kidf', 'sportyf', 'woman', 'woman2', 'mother', 'grandma', 'grandma2',
  'doctorf', 'officef', 'teacher', 'princess', 'singer', 'angelf', 'yakf',
]);
const LOOK_AGE = {
  kid: 'child', kidf: 'child',
  boy: 'young', girl: 'young', girl2: 'young', sporty: 'young', sportyf: 'young', prince: 'young', princess: 'young', singer: 'young',
  man: 'adult', man2: 'adult', woman: 'adult', woman2: 'adult', father: 'adult', mother: 'adult',
  farmer: 'adult', office: 'adult', officef: 'adult', chef: 'adult', worker: 'adult', delivery: 'adult',
  doctor: 'adult', doctorf: 'adult', police: 'adult', teacher: 'adult', monk: 'adult', king: 'adult',
  angel: 'adult', angelf: 'adult', yak: 'adult', yakf: 'adult',
  grandpa: 'elder', grandpa2: 'elder', grandma: 'elder', grandma2: 'elder',
};

const OCCUPATION_RULES = [
  ['yak',      /យក្ស|យក្ខិនី|អសុរ|giant|yaksha|ogre/i],
  ['angel',    /ទេវតា|ទេពអប្សរ|អប្សរា|ទេពធីតា|angel|apsara|goddess|fairy/i],
  ['royal',    /ព្រះរាជា|ស្តេច|ស្ដេច|ព្រះនាង|ព្រះអង្គម្ចាស់|មហាក្សត្រ|prince|princess|king|queen/i],
  ['monk',     /ព្រះសង្ឃ|លោកសង្ឃ|ព្រះតេជគុណ|monk/i],
  ['doctor',   /គ្រូពេទ្យ|វេជ្ជបណ្ឌិត|គិលានុបដ្ឋ|ពេទ្យ|doctor|nurse|hospital|clinic/i],
  ['police',   /ប៉ូលិស|ប៉ូលីស|នគរបាល|ទាហាន|police|soldier|officer/i],
  ['chef',     /ចុងភៅ|មេចុងភៅ|chef|cook|kitchen|restaurant/i],
  ['delivery', /ដឹកជញ្ជូន|អ្នកដឹក|រត់ការ|delivery|courier|rider|parcel/i],
  ['worker',   /កម្មករ|ជាងសំណង់|សំណង់|វិស្វករ|worker|builder|engineer|construction/i],
  ['teacher',  /លោកគ្រូ|អ្នកគ្រូ|គ្រូបង្រៀន|teacher|professor/i],
  ['student',  /សិស្ស|កូនសិស្ស|ថ្នាក់រៀន|សាលារៀន|student|school|classroom|homework/i],
  ['office',   /ការិយាល័យ|ក្រុមហ៊ុន|បុគ្គលិក|នាយក|លេខា|manager|office|boss|secretary|meeting/i],
  ['singer',   /តារាចម្រៀង|អ្នកចម្រៀង|តារា|singer|idol|concert|song/i],
  ['market',   /អ្នកលក់|លក់ដូរ|លក់|ផ្សារ|vendor|seller|market|shop/i],
  ['farmer',   /កសិករ|អ្នកស្រែ|ស្រែ|ចម្ការ|ជីកំប៉ុស|ដាំ|farmer|rice field|compost|harvest/i],
  ['sporty',   /កីឡា|រត់ប្រណាំង|បាល់ទាត់|ហាត់ប្រាណ|gym|sport|football|soccer|athlete/i],
];

const LOOK_TO_OCC = {
  farmer: 'farmer', doctor: 'doctor', doctorf: 'doctor', police: 'police', chef: 'chef',
  worker: 'worker', delivery: 'delivery', office: 'office', officef: 'office',
  teacher: 'teacher', singer: 'singer', sporty: 'sporty', sportyf: 'sporty',
  monk: 'monk', king: 'royal', prince: 'royal', princess: 'royal',
  angel: 'angel', angelf: 'angel', yak: 'yak', yakf: 'yak',
};

// Reads ALL scenes/beats + name + title to infer gender, ageTier, and occupation accurately!
export function profileCharacterFromStory(story, role, c = {}) {
  const nameKm = String(c?.name?.km || c?.name_km || '').trim();
  const nameEn = String(c?.name?.en || c?.name_en || '').trim();
  const look = String(c?.look || '').trim();

  const flatBeats = [];
  const ownLines = [];
  const mentionLines = [];
  const placesOfChar = [];
  for (const sc of story?.scenes || []) {
    const here = sc.actors?.some(a => a.role === role) || sc.beats?.some(b => b.who === role);
    if (here && sc.place) placesOfChar.push(sc.place);
    for (const b of sc.beats || []) {
      const txt = String(b.km || b.en || '').trim();
      if (!txt) continue;
      flatBeats.push({
        who: b.who,
        name: story?.cast?.[b.who]?.name?.km || '',
        text: txt,
        isDialogue: b.who !== 'n',
      });
      if (b.who === role) ownLines.push(txt);
      else if (nameKm && txt.includes(nameKm)) mentionLines.push(txt);
    }
  }

  const nameInfo = analyzeKhmerName(nameKm, nameEn);
  const dlg = analyzeDialogueForCharacter({ name: nameKm, role, beats: flatBeats });
  const reasons = [...(dlg.reasons || [])];

  // 1. Gender resolution: explicit dialogue (ចាស/បាទ) > Khmer name > kinship title > existing female look > existing c.gender
  let gender = null;
  if (dlg.gender) { gender = dlg.gender; reasons.push(`dlg_gender:${dlg.gender}`); }
  else if (nameInfo.gender) { gender = nameInfo.gender; reasons.push(`name_gender:${nameInfo.gender}`); }
  else if (c.gender === 'f' || c.gender === 'm') { gender = c.gender; reasons.push(`cast_gender:${c.gender}`); }
  else if (LOOK_IS_FEMALE.has(look)) { gender = 'f'; reasons.push(`look_gender:f`); }
  else gender = 'm';

  // 2. Explicit age numbers in text near the character's name ("អាយុ ៧០ ឆ្នាំ" / "age 8")
  let explicitAge = 0;
  const nearText = [...mentionLines, ...ownLines].join(' ។ ');
  if (nameKm && nameKm.length >= 2) {
    const re = new RegExp(`${escRe(nameKm)}[^។!?]{0,28}?(?:អាយុ|age[d]?)\\D{0,6}([០-៩\\d]{1,3})`, 'i');
    const m = re.exec(nearText);
    if (m) explicitAge = khNum(m[1]);
  }
  if (!explicitAge) {
    const mSelf = /(?:ខ្ញុំ|ចៅ|កូន)[^។!?]{0,16}?អាយុ\D{0,6}([០-៩\d]{1,3})/.exec(ownLines.join(' ។ '));
    if (mSelf) explicitAge = khNum(mSelf[1]);
  }

  // 3. Age tier: explicit age > dialogue context > name/title > existing look age > default young/adult
  let ageTier = 'young';
  if (explicitAge > 0) {
    ageTier = explicitAge >= 55 ? 'elder' : explicitAge >= 25 ? 'adult' : explicitAge >= 13 ? 'young' : 'child';
    reasons.push(`explicit_age:${explicitAge}`);
  } else if (dlg.ageHint) {
    ageTier = dlg.ageHint;
    reasons.push(`dlg_age:${dlg.ageHint}`);
  } else if (nameInfo.isElderF || nameInfo.isElderM) {
    ageTier = 'elder';
    reasons.push('name_elder');
  } else if (nameInfo.isChild) {
    ageTier = 'child';
    reasons.push('name_child');
  } else if (nameInfo.isYoung) {
    ageTier = 'young';
    reasons.push('name_young');
  } else if (nameInfo.isAdult) {
    ageTier = 'adult';
    reasons.push('name_adult');
  } else if (LOOK_AGE[look]) {
    ageTier = LOOK_AGE[look];
    reasons.push(`look_age:${ageTier}`);
  } else if (role === 'e') {
    ageTier = 'elder';
  }

  // 4. Occupation / theme detection (own name + description + own lines + mention lines + place fallback)
  let occupation = 'casual';
  const strongTxt = `${nameKm} ${nameEn} ${mentionLines.slice(0, 6).join(' ')}`;
  if (dlg.roleHint && dlg.roleHint !== 'student') {
    occupation = dlg.roleHint;
    reasons.push(`dlg_role:${occupation}`);
  } else if (dlg.roleHint === 'student' && (ageTier === 'child' || ageTier === 'young')) {
    occupation = 'student';
    reasons.push('dlg_role:student');
  } else {
    for (const [occ, re] of OCCUPATION_RULES) {
      if (re.test(strongTxt)) {
        // Avoid calling someone a teacher just because they talked about school, unless named/described as teacher
        if (occ === 'teacher' && !/លោកគ្រូ|អ្នកគ្រូ|គ្រូបង្រៀន|teacher/i.test(`${nameKm} ${nameEn} ${mentionLines.join(' ')}`)) continue;
        if (occ === 'student' && ageTier === 'elder') continue;
        if (occ === 'royal' && !/ព្រះ|ស្តេច|ស្ដេច|prince|princess|king|queen/i.test(nameKm + ' ' + nameEn)) continue;
        occupation = occ;
        reasons.push(`kw_occ:${occ}`);
        break;
      }
    }
  }
  if (occupation === 'casual' && LOOK_TO_OCC[look]) {
    occupation = LOOK_TO_OCC[look];
    reasons.push(`look_occ:${occupation}`);
  }
  if (occupation === 'casual' && placesOfChar.length) {
    const firstP = placesOfChar[0];
    if (firstP === 'classroom' || firstP === 'school') {
      if (ageTier === 'child' || ageTier === 'young') occupation = 'student';
    } else if (firstP === 'hospital' && ageTier === 'adult') {
      if (/ពិនិត្យ|ព្យាបាល|ថ្នាំ|ជំងឺ|doctor|patient/.test(ownLines.join(' '))) occupation = 'doctor';
    } else if (firstP === 'market' && /លក់|ទិញ|តម្លៃ|រៀល|sell|buy/.test(ownLines.join(' '))) {
      occupation = 'market';
    }
  }

  return {
    nameKm,
    nameEn,
    gender,
    ageTier,
    occupation,
    isElder: ageTier === 'elder',
    isChild: ageTier === 'child',
    isKnownNonHuman: NON_HUMAN_LOOKS.has(look) || look.startsWith('ai_'),
    reasons,
  };
}

// ---------- Pure Procedural Vector Deco Overlay (Thick-Outline Khmer 2D Cartoon Style!) ----------
function buildHeadDecoFn(deco) {
  if (!deco) return undefined;
  const hasAny = deco.lashes || deco.hairPin || deco.earring || deco.wrinkle || deco.bowColor;
  if (!hasAny) return undefined;
  return (c) => {
    c.save();
    // Crisp cute eyelashes on upper-outer eye rims for female characters
    if (deco.lashes) {
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.lineCap = 'round';
      // Left eye outer lashes
      c.beginPath();
      c.moveTo(-11, -7); c.lineTo(-15, -10);
      c.moveTo(-8, -9); c.lineTo(-11, -12.5);
      // Right eye outer lashes
      c.moveTo(21, -7); c.lineTo(25, -10);
      c.moveTo(18, -9); c.lineTo(21, -12.5);
      c.stroke();
    }
    // Delicate Khmer hair bow or lotus flower pin (top-back side of head)
    if (deco.hairPin === 'bow' && deco.bowColor) {
      c.save();
      c.translate(-17, -23);
      c.rotate(-0.35);
      c.fillStyle = deco.bowColor;
      c.strokeStyle = INK;
      c.lineWidth = 1.9;
      c.beginPath(); c.ellipse(-5.5, 0, 5.5, 3.6, 0.25, 0, PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(5.5, 0, 5.5, 3.6, -0.25, 0, PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fff5cc';
      c.beginPath(); c.arc(0, 0, 2.7, 0, PI * 2); c.fill(); c.stroke();
      c.restore();
    } else if (deco.hairPin === 'flower' && deco.bowColor) {
      c.save();
      c.translate(-16, -21);
      c.fillStyle = deco.bowColor;
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        const a = (i * PI * 2) / 5;
        c.beginPath(); c.ellipse(cos(a) * 4.5, sin(a) * 4.5, 3.2, 2.4, a, 0, PI * 2); c.fill(); c.stroke();
      }
      c.fillStyle = '#fde047';
      c.beginPath(); c.arc(0, 0, 2.6, 0, PI * 2); c.fill(); c.stroke();
      c.restore();
    }
    // Subtle gold/pearl earring
    if (deco.earring) {
      c.fillStyle = '#facc15';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath(); c.arc(-22, 9, 2.6, 0, PI * 2); c.fill(); c.stroke();
    }
    // Warm elder forehead smile lines (gentle age signifier!)
    if (deco.wrinkle) {
      c.strokeStyle = 'rgba(72,44,36,.35)';
      c.lineWidth = 1.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-6, -15); c.quadraticCurveTo(3, -17.5, 13, -15);
      c.moveTo(-4, -19); c.quadraticCurveTo(3, -20.8, 10, -19);
      c.stroke();
    }
    c.restore();
  };
}

function buildFrontDecoFn(deco) {
  if (!deco || (!deco.apronColor && !deco.badge && !deco.lanyard && !deco.brooch)) return undefined;
  return (c, _st, hip, lean) => {
    c.save();
    c.translate(hip[0], hip[1]);
    c.rotate(lean);
    // Vendor / Chef front apron with pocket
    if (deco.apronColor) {
      c.fillStyle = deco.apronColor;
      c.strokeStyle = INK;
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(-13, -34); c.lineTo(13, -34); c.lineTo(15, 2); c.quadraticCurveTo(0, 7, -15, 2); c.closePath();
      c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)';
      c.lineWidth = 1.5;
      c.strokeRect(-7, -16, 14, 10);
    }
    // School / Delivery / Worker chest badge
    if (deco.badge) {
      c.fillStyle = deco.badge;
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.beginPath(); c.roundRect(4, -40, 8, 9, 2); c.fill(); c.stroke();
    }
    // Office ID lanyard
    if (deco.lanyard) {
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(-6, -50); c.lineTo(2, -31); c.lineTo(10, -50); c.stroke();
      c.fillStyle = '#f8fafc';
      c.strokeStyle = INK;
      c.lineWidth = 1.3;
      c.beginPath(); c.roundRect(-2, -31, 9, 11, 1.5); c.fill(); c.stroke();
    }
    // Singer / Royal brooch sparkle
    if (deco.brooch) {
      c.fillStyle = '#facc15';
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.beginPath(); c.arc(2, -40, 4, 0, PI * 2); c.fill(); c.stroke();
    }
    c.restore();
  };
}

// Builds a unique, serialized, deterministic 2D rig spec tailored to (gender, ageTier, occupation, name).
export function buildAutoCharacterSpec(profile, { seed = null, usedShirts = new Set(), role = 'h' } = {}) {
  const { nameKm, nameEn, gender, ageTier, occupation } = profile;
  const isF = gender === 'f';
  const baseKeyStr = `${nameKm || nameEn || role}|${gender}|${ageTier}|${occupation}`;
  const h = hashStr(baseKeyStr).toString(36).slice(0, 6);
  const key = `auto_${gender}_${ageTier}_${occupation}_${h}`;
  const r = prng(seed ?? hashStr(baseKeyStr));

  const skin = pick(SKIN_PALETTE, r);
  const hair = ageTier === 'elder' ? pick(HAIR_ELDER, r) : pick(HAIR_DARK, r);
  const shirtPool = isF ? SHIRT_F : SHIRT_M;
  let shirt = pick(shirtPool.filter(col => !usedShirts.has(col)), r) || pick(shirtPool, r);
  usedShirts.add(shirt);
  let pants = pick(PANTS_POOL, r);
  let style = ageTier === 'elder'
    ? (isF ? pick(['bun', 'bob'], r) : pick(['bald', 'short'], r))
    : isF
      ? pick(ageTier === 'child' ? ['bob', 'pony'] : ['pony', 'long', 'bob', 'bun'], r)
      : pick(ageTier === 'child' ? ['spiky', 'short'] : ['short', 'spiky'], r);

  const scale = ageTier === 'child' ? (isF ? 0.64 : 0.66)
    : ageTier === 'young' ? (isF ? 0.89 : 0.91)
    : ageTier === 'elder' ? (isF ? 0.89 : 0.93)
    : (isF ? 0.95 : 1.0);
  const big = ageTier === 'child' ? 1.26 : 0;
  const stoop = ageTier === 'elder' ? (isF ? 0.12 : 0.10) : 0;

  const rig = {
    skin, hair, style, shirt, sleeve: 0, pants, bottom: '', shorts: 0,
    krama: '', hat: '', vest: '', jacket: '', tie: '', scarf: '', collar: '',
    armor: '', scope: 0, glasses: 0, band: '', beard: '', tache: '',
    scale, wide: 1, big, stoop, glow: 0,
  };
  const deco = {
    lashes: isF,
    hairPin: '',
    bowColor: '',
    earring: isF && ageTier !== 'child' && r() < 0.55,
    wrinkle: ageTier === 'elder',
    apronColor: '',
    badge: '',
    lanyard: 0,
    brooch: 0,
  };

  if (isF) {
    if (ageTier === 'child') { deco.hairPin = 'bow'; deco.bowColor = pick(BOW_POOL, r); }
    else if (r() < 0.65) { deco.hairPin = r() < 0.5 ? 'bow' : 'flower'; deco.bowColor = pick(BOW_POOL, r); }
    if (ageTier === 'elder' || ageTier === 'adult') rig.bottom = r() < 0.65 ? 'sarong' : '';
    else rig.bottom = r() < 0.5 ? 'skirt' : '';
  } else {
    if (ageTier === 'child') rig.shorts = 1;
    if (ageTier === 'elder') { rig.beard = hair; rig.krama = pick(KRAMA_POOL, r); rig.sleeve = 1; if (r() < 0.5) rig.bottom = 'sarong'; }
    else if (ageTier === 'adult' && r() < 0.35) rig.tache = hair;
  }

  // Occupation-specific authentic uniforms (drawn correctly in BOTH genders!)
  switch (occupation) {
    case 'delivery':
      rig.shirt = isF ? '#1da9a0' : '#1ea896';
      rig.sleeve = 1; rig.hat = 'cap_teal'; rig.vest = '#f2a93b'; rig.pants = '#2b394a';
      rig.bottom = '';
      if (isF) { rig.style = 'pony'; deco.hairPin = ''; deco.badge = '#ffffff'; }
      break;
    case 'worker':
      rig.shirt = isF ? '#3d7999' : '#3f6a8a';
      rig.sleeve = 1; rig.hat = 'hardhat'; rig.vest = '#f29f24'; rig.pants = '#35455a';
      rig.bottom = '';
      if (isF) { rig.style = 'pony'; deco.hairPin = ''; }
      break;
    case 'doctor':
      rig.shirt = '#f6f8fa'; rig.sleeve = 1; rig.scope = 1;
      rig.pants = isF ? '#5697a8' : '#406078';
      rig.bottom = isF ? 'skirt' : '';
      deco.badge = '#ef4444';
      break;
    case 'teacher':
      rig.shirt = isF ? '#f2e5ce' : '#dbeafe'; rig.sleeve = 1; rig.glasses = 1;
      rig.pants = isF ? '#4f3a6b' : '#2c3a52';
      rig.bottom = isF ? 'sarong' : '';
      if (!isF) rig.tie = '#b91c1c';
      break;
    case 'student':
      rig.shirt = '#f8fafc'; rig.sleeve = 0; rig.pants = '#1e3a5f';
      rig.bottom = isF ? 'skirt' : ''; rig.shorts = isF ? 0 : 1;
      deco.badge = '#facc15';
      if (isF) { deco.hairPin = 'bow'; deco.bowColor = '#2563eb'; }
      break;
    case 'office':
      rig.shirt = isF ? '#fdf2f6' : '#eef2f6'; rig.sleeve = 1;
      rig.jacket = isF ? '#3c4b68' : '#2f3c52';
      rig.tie = isF ? '#db4f7a' : '#c8343a';
      rig.pants = '#2b3342';
      rig.bottom = isF ? 'skirt' : '';
      deco.lanyard = 1;
      break;
    case 'chef':
      rig.shirt = '#faf8f2'; rig.sleeve = 1; rig.hat = 'chef'; rig.scarf = '#d8413a';
      rig.pants = '#343b46'; rig.bottom = '';
      deco.apronColor = '#f1f5f9';
      break;
    case 'farmer':
      rig.hat = 'palm'; rig.krama = pick(KRAMA_POOL, r); rig.sleeve = 1;
      rig.bottom = isF ? 'sarong' : '';
      break;
    case 'market':
      rig.krama = pick(KRAMA_POOL, r);
      deco.apronColor = isF ? '#fde68a' : '#cbd5e1';
      if (isF) rig.bottom = 'sarong';
      break;
    case 'police':
      rig.shirt = '#6f86a0'; rig.sleeve = 1; rig.hat = 'cap'; rig.pants = '#2c3a52';
      rig.bottom = ''; deco.badge = '#facc15';
      break;
    case 'singer':
      rig.shirt = isF ? '#b64392' : '#4338ca'; rig.sleeve = 1;
      rig.bottom = isF ? 'skirt' : ''; deco.brooch = 1;
      if (isF) { rig.style = 'pony'; deco.hairPin = 'flower'; deco.bowColor = '#fde047'; }
      break;
    case 'sporty':
      rig.band = pick(['#c8343a', '#f3c94b', '#2f78b7', '#2f9a94'], r);
      rig.bottom = ''; rig.shorts = isF ? 0 : 1;
      if (isF) rig.style = 'pony';
      break;
    case 'royal':
      rig.hat = isF ? 'tiara' : 'crown';
      rig.shirt = isF ? '#e36494' : '#e0ad38';
      rig.collar = '#f5cf64'; rig.bottom = 'sarong';
      rig.pants = isF ? '#b53f74' : '#7e263c'; deco.brooch = 1;
      break;
    case 'angel':
      rig.hat = isF ? 'apsara' : 'mukot'; rig.collar = '#f8de7e';
      rig.wings = 'angel'; rig.halo = 1; rig.glow = 1;
      rig.glowCol = isF ? 'rgba(255,212,155,.52)' : 'rgba(255,228,125,.52)';
      rig.bottom = 'sarong'; rig.scale = isF ? 1.02 : 1.08;
      break;
    case 'yak':
      rig.head = 'yak'; rig.skin = isF ? '#86669c' : '#589448'; rig.inner = isF ? '#e05868' : '#d9483b';
      rig.hat = 'yak_crown'; rig.collar = '#f3c342'; rig.armor = '#d49a28';
      rig.tusks = 1; rig.yakBrow = 1; rig.scale = isF ? 2.86 : 2.98; rig.wide = isF ? 1.18 : 1.24; rig.big = 1.04;
      rig.bottom = isF ? 'sarong' : '';
      deco.lashes = false; deco.hairPin = ''; deco.earring = false;
      break;
    case 'monk':
      rig.style = 'shaved'; rig.shirt = '#e0902c'; rig.pants = '#d07a1e'; rig.bottom = 'sarong';
      deco.lashes = false; deco.hairPin = ''; deco.earring = false;
      break;
    default:
      if (ageTier === 'young' && !isF && r() < 0.25) rig.band = pick(['#c8343a', '#2f78b7'], r);
      if (ageTier === 'adult' && r() < 0.25) rig.glasses = 1;
      break;
  }

  return {
    key,
    nameKm: nameKm || nameEn || role,
    nameEn: nameEn || nameKm || role,
    gender,
    ageTier,
    occupation,
    rig,
    deco,
    badgeKm: `${GENDER_KM[gender] || gender} · ${AGE_KM[ageTier] || ageTier}`,
  };
}

// ---------- Persistence & Registration into LOOK ----------
let memStore = {};
function loadStore() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      if (raw && typeof raw === 'object') memStore = raw;
    }
  } catch { /* ignore */ }
  return memStore;
}
function saveStore() {
  try {
    if (typeof localStorage !== 'undefined') {
      const keys = Object.keys(memStore);
      if (keys.length > 180) for (const k of keys.slice(0, keys.length - 180)) delete memStore[k];
      localStorage.setItem(LS_KEY, JSON.stringify(memStore));
    }
  } catch { /* ignore */ }
}

export function registerAutoLook(spec) {
  if (!spec?.key || !spec?.rig) return null;
  const entry = {
    ...spec.rig,
    _autoDrawn: true,
    _gender: spec.gender,
    _ageTier: spec.ageTier,
    _occupation: spec.occupation,
    _headLayer: buildHeadDecoFn(spec.deco),
    _frontLayer: buildFrontDecoFn(spec.deco),
  };
  LOOK[spec.key] = entry;
  if (!LOOKS.includes(spec.key)) LOOKS.push(spec.key);
  LOOK_KM[spec.key] = spec.nameKm || spec.nameEn || 'តួអង្គ';
  try {
    syncCustomLook(spec.key, [spec.nameKm, spec.nameEn].filter(Boolean), spec.gender === 'f');
  } catch { /* safe in partial Node mocks */ }
  return entry;
}

export function rehydrateAllAutoLooks() {
  const store = loadStore();
  let count = 0;
  for (const spec of Object.values(store)) {
    if (registerAutoLook(spec)) count++;
  }
  return count;
}

export function clearAutoCharacterCache() {
  for (const k of Object.keys(memStore)) {
    if (k.startsWith('auto_')) delete LOOK[k];
  }
  memStore = {};
  saveStore();
}

// ---------- Automatic Entry Point for Every New Story ----------
export function ensureAutoCharactersForStory(story, { forceRedraw = false, save = true } = {}) {
  if (!story?.cast) return { updated: [], total: 0 };
  const store = loadStore();
  const updated = [];
  const usedShirts = new Set();
  const seenBaseLooks = new Set();
  let total = 0;

  // Pass 1: re-hydrate any existing autoSpec already attached to the cast
  for (const c of Object.values(story.cast)) {
    if (!c) continue;
    if (c.autoSpec?.key) {
      registerAutoLook(c.autoSpec);
      if (c.autoSpec.rig?.shirt) usedShirts.add(c.autoSpec.rig.shirt);
    }
  }

  for (const [role, c] of Object.entries(story.cast)) {
    if (!c || typeof c !== 'object') continue;
    total++;
    const profile = profileCharacterFromStory(story, role, c);
    if (profile.isKnownNonHuman) continue;

    const currentLook = String(c.look || '');
    const isAuto = currentLook.startsWith('auto_');
    const lookGender = isAuto ? (c.autoSpec?.gender || c.gender) : (LOOK_IS_FEMALE.has(currentLook) ? 'f' : 'm');
    const lookAge = isAuto ? (c.autoSpec?.ageTier || 'young') : (LOOK_AGE[currentLook] || 'adult');
    const mismatchGender = lookGender !== profile.gender;
    const mismatchAge = (profile.ageTier === 'elder' && lookAge !== 'elder')
      || (profile.ageTier === 'child' && lookAge !== 'child')
      || (lookAge === 'elder' && profile.ageTier !== 'elder');
    const collidedLook = !isAuto && currentLook && seenBaseLooks.has(currentLook);

    const needsAutoDraw = forceRedraw
      || mismatchGender
      || mismatchAge
      || collidedLook
      || (!isAuto && !c.locked)
      || (isAuto && !LOOK[currentLook]);

    if (!needsAutoDraw) {
      if (currentLook) seenBaseLooks.add(currentLook);
      c.gender = profile.gender;
      c.autoProfile = { gender: profile.gender, ageTier: profile.ageTier, occupation: profile.occupation };
      continue;
    }

    // Reuse cached bespoke spec only when gender/age/occupation match cleanly and not forced to redraw
    const seedKey = `${profile.nameKm || profile.nameEn || role}|${profile.gender}|${profile.ageTier}|${profile.occupation}`;
    const candidateKey = `auto_${profile.gender}_${profile.ageTier}_${profile.occupation}_${hashStr(seedKey).toString(36).slice(0, 6)}`;
    let spec = (!forceRedraw && store[candidateKey] && store[candidateKey].gender === profile.gender && store[candidateKey].ageTier === profile.ageTier)
      ? store[candidateKey]
      : buildAutoCharacterSpec(profile, {
          seed: forceRedraw ? Math.floor(Math.random() * 1e9) : hashStr(`${story.seriesId || story.id || 's'}|${seedKey}`),
          usedShirts,
          role,
        });

    registerAutoLook(spec);
    store[spec.key] = spec;
    c.gender = profile.gender;
    c.look = spec.key;
    c.autoSpec = spec;
    c.autoProfile = { gender: profile.gender, ageTier: profile.ageTier, occupation: profile.occupation };
    // Sync base DNA fields so char-lock avatars & Randomize work seamlessly
    c.dna = {
      skin: spec.rig.skin,
      hair: spec.rig.hair,
      style: spec.rig.style,
      shirt: spec.rig.shirt,
      pants: spec.rig.pants,
      ...(spec.rig.krama ? { krama: spec.rig.krama } : {}),
      ...(spec.rig.band ? { band: spec.rig.band } : {}),
      ...(spec.rig.glasses ? { glasses: 1 } : {}),
      faceSeed: hashStr(spec.key),
    };
    updated.push({ role, name: profile.nameKm || profile.nameEn || role, key: spec.key, gender: profile.gender, ageTier: profile.ageTier, occupation: profile.occupation });
  }

  if (save && updated.length) saveStore();
  return { updated, total };
}
