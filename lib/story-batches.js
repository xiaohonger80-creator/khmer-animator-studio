// Atomic batch checkpointing for long AI stories (10 scenes per batch with summary, cast & last lines handoff).
// Saved under data/story-batches/<id>.json so an interrupted run can resume without losing finished batches.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

export const STORY_BATCH_SIZE = 10;
export const MAX_STORY_SCENES = 600;
const BATCH_DIR = path.resolve(process.cwd(), 'data', 'story-batches');

export function sanitizeBatchId(id) {
  const s = String(id || '').trim();
  return /^[a-zA-Z0-9_-]{4,64}$/.test(s) ? s : '';
}

export function createBatchId(prefix = 'sb') {
  return `${prefix}_${Date.now().toString(36)}_${randomBytes(4).toString('hex')}`;
}

function batchFile(batchId) {
  const safe = sanitizeBatchId(batchId);
  if (!safe) return null;
  const full = path.resolve(BATCH_DIR, `${safe}.json`);
  return full.startsWith(BATCH_DIR + path.sep) ? full : null;
}

export function loadBatchState(batchId) {
  const f = batchFile(batchId);
  if (!f || !fs.existsSync(f)) return null;
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    return (j && Array.isArray(j.scenes)) ? j : null;
  } catch {
    return null;
  }
}

export function saveBatchState(batchId, state) {
  const f = batchFile(batchId);
  if (!f) throw new Error('Invalid batchId');
  fs.mkdirSync(BATCH_DIR, { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }, null, 2), 'utf8');
  fs.renameSync(tmp, f);
  return f;
}

export function deleteBatchState(batchId) {
  const f = batchFile(batchId);
  if (!f) return;
  try { fs.unlinkSync(f); } catch { /* already gone */ }
}

export function buildBatchHandoff({ titleKm = '', titleEn = '', cast = [], scenes = [] }) {
  const recent = scenes.slice(-12);
  const summary = recent.map((s, idx) => {
    const num = scenes.length - recent.length + idx + 1;
    const t = s.title_en || s.title?.en || s.title_km || s.title?.km || `Scene ${num}`;
    return `${num}. ${t} (${s.place || 'village'}@${s.time || 'day'})`;
  }).join('; ');
  const tailLines = (scenes.at(-1)?.beats || [])
    .slice(-3)
    .map(b => `${b.who || 'n'}: ${b.km || b.en || ''}`)
    .filter(Boolean);
  return {
    title: { km: titleKm, en: titleEn },
    cast: Array.isArray(cast)
      ? cast.reduce((acc, c) => {
          acc[c.role] = { name: { km: c.name_km || c.name?.km || '', en: c.name_en || c.name?.en || '' }, gender: c.gender || 'm', look: c.look || 'boy' };
          return acc;
        }, {})
      : (cast || {}),
    scenes: scenes.slice(-2).map(s => ({
      title: { km: s.title_km || s.title?.km || '', en: s.title_en || s.title?.en || '' },
      place: s.place || 'village',
      time: s.time || 'day',
      weather: s.weather || 'clear',
      mood: s.mood || 'calm',
      beats: (s.beats || []).slice(-3).map(b => ({ who: b.who || 'n', km: b.km || '', en: b.en || '' })),
    })),
    batchSummary: summary,
    lastLines: tailLines,
  };
}
