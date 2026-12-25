// Remembers every story the built-in AI has written, so new ones do not repeat them.
import path from 'node:path';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'story-memory.json');
const STOP = new Set('a an and are as at be but by for from has have he her him his i in into is it its me my of on or our she so that the their them then they this to was we were will with you your'.split(' '));
const words = s => new Set(String(s).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/(ing|ed|es|s)$/, '')));

// 0 = nothing in common, 1 = the same words.
export function similarity(a, b) {
  const A = words(a), B = words(b); if (!A.size || !B.size) return 0;
  let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / (A.size + B.size - n);
}
export const closest = (text, list) => list.reduce((best, x) => { const k = similarity(text, x); return k > best.k ? { k, text: x } : best; }, { k: 0, text: '' });

export async function recall() { try { const m = JSON.parse(await readFile(FILE, 'utf8')); return Array.isArray(m) ? m : []; } catch { return []; } }
export async function remember(entry) {
  const all = [...await recall(), entry].slice(-300), tmp = FILE + '.tmp';
  await writeFile(tmp, JSON.stringify(all)); await rename(tmp, FILE);
}
