// Cross-Episode Voice Casting Memory (Zero DOM Required, Safe localStorage Persistence, Acyclic ESM)
// Keeps every recurring character's TTS voice, persona, pitch, rate & seed consistent from Episode 1 to Episode 100+.

const LS_KEY = 'kas-voice-memory-v1';
let memCache = null;

function normKey(nameOrRole = '', look = '') {
  const s = String(nameOrRole || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const lk = String(look || '').trim().toLowerCase();
  return s || lk || '';
}

function loadStore() {
  if (memCache) return memCache;
  memCache = {};
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      if (raw && typeof raw === 'object') memCache = { ...raw };
    }
  } catch { /* ignore */ }
  return memCache;
}

function saveStore(obj) {
  memCache = obj;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LS_KEY, JSON.stringify(obj));
  } catch { /* ignore */ }
}

export function rememberCharacterVoice(nameOrRole, meta = {}, look = '', gender = '') {
  const key = normKey(nameOrRole, look);
  if (!key || !meta || typeof meta !== 'object') return null;
  const g = String(gender || meta.gender || '').toLowerCase();
  const store = { ...loadStore() };
  const entry = {
    voice: String(meta.voice || ''),
    persona: String(meta.persona || ''),
    pitch: Number.isFinite(Number(meta.pitch)) ? Number(meta.pitch) : 0,
    rate: Number.isFinite(Number(meta.rate)) ? Number(meta.rate) : 0,
    seed: Number.isFinite(Number(meta.seed)) ? Number(meta.seed) : 0,
    look: String(look || meta.look || ''),
    gender: g === 'f' || g === 'm' ? g : '',
    updatedAt: Date.now(),
  };
  store[key] = entry;
  // Also store a look-level fallback so recurring unnamed/renamed roles of the same look keep a consistent voice
  const lk = normKey('', look || meta.look || '');
  if (lk) {
    const lkey = `look:${lk}`;
    if (!store[lkey]) store[lkey] = entry;
  }
  // Bound store to prevent unbounded growth (max 300 recurring characters)
  const keys = Object.keys(store);
  if (keys.length > 300) {
    keys.sort((a, b) => (store[a].updatedAt || 0) - (store[b].updatedAt || 0));
    for (const old of keys.slice(0, keys.length - 300)) delete store[old];
  }
  saveStore(store);
  return entry;
}

export function getRememberedVoice(nameOrRole, look = '', gender = '') {
  const store = loadStore();
  const g = String(gender || '').toLowerCase();
  const k1 = normKey(nameOrRole);
  if (k1 && store[k1]) return store[k1];
  const k2 = normKey('', look);
  const hit = k2 ? (store[`look:${k2}`] || store[k2]) : null;
  if (hit && g && hit.gender && hit.gender !== g) return null; // avoid cross-gender fallback mismatch
  return hit || null;
}

export function listRememberedVoices() {
  return Object.entries(loadStore()).filter(([key]) => !key.startsWith('look:')).map(([key, v]) => ({ key, ...v }));
}

export function clearVoiceMemory() {
  memCache = {};
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_KEY);
  } catch { /* ignore */ }
}
