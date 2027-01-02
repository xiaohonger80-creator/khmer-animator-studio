// Story length in exact minutes (3–30) for the built-in story library ("Generate រឿង").
// Purely additive: it builds on createStory/extendStory and never changes them.
// A story is grown with whole new parts (same cast, a plot they have not lived yet) while the gap is large,
// then topped up with short library arcs, until the estimated film reaches the chosen minutes.
// Parts and arcs are never reused, so no scene repeats.
import { createStory, extendStory } from './story.js';
import { compile } from './stage.js';

export const MIN_MINUTES = 3, MAX_MINUTES = 30;
const PART_SEC = 190; // one new part adds ~2.5–3.7 minutes; smaller gaps are filled with arcs (~0.8 minute each)
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const storySeconds = (story, lang = 'km') => compile(story, new Map(), { lang }).dur;

export function createStoryForMinutes({ genre, cast, minutes, memory, lang = 'km', rand, worldMix = false }) {
  const target = clamp(Math.round(+minutes || MIN_MINUTES), MIN_MINUTES, MAX_MINUTES) * 60;
  const arcs = target <= 5 * 60 ? 2 : target <= 9 * 60 ? 4 : 7;
  let s = createStory({ genre, cast, arcs, memory, rand, worldMix }), d = storySeconds(s, lang);
  let partsDone = !s.plan, arcsDone = Boolean(s.plan); // plotted genres never pad with unrelated generic ARCS
  for (let guard = 0; d < target && guard < 80; guard++) {
    let next = null;
    if (!partsDone && (target - d > PART_SEC || arcsDone)) {
      const n = extendStory(s, 1, memory, { worldMix });
      if (n === s) partsDone = true; else next = n;
    }
    if (!next && !arcsDone) {
      const ext = extendStory({ ...s, plan: null }, 1);
      if (ext.chapters.length === s.chapters.length) arcsDone = true; else next = { ...ext, plan: s.plan };
    }
    if (!next) { if (partsDone && arcsDone) break; continue; }
    s = next; d = storySeconds(s, lang);
  }
  return s;
}

// A minutes picker under the "ប្រវែងរឿង" buttons. The preset buttons still work; picking one clears the minutes.
export function mountMinutePicker({ set, persist }) {
  const length = document.getElementById('length');
  if (!length || document.getElementById('lengthMinutes')) return;
  if (!document.querySelector('link[href="/story-minutes.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/story-minutes.css' }));

  const box = document.createElement('div'); box.className = 'minutes-pick';
  const label = document.createElement('label'); label.htmlFor = 'lengthMinutes'; label.textContent = 'ឬជ្រើសរើសនាទី';
  const sel = document.createElement('select'); sel.id = 'lengthMinutes';
  sel.append(new Option('តាមប៊ូតុងខាងលើ', '0'));
  for (let m = MIN_MINUTES; m <= MAX_MINUTES; m++) sel.append(new Option(`${kmNum(m)} នាទី`, String(m)));
  const quick = document.createElement('div'); quick.className = 'minutes-quick';
  for (const m of [10, 15, 20, 30]) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = `${kmNum(m)} នាទី`; b.dataset.m = m;
    b.onclick = () => pick(m); quick.append(b);
  }
  const hint = document.createElement('p'); hint.className = 'minutes-hint'; hint.setAttribute('aria-live', 'polite');
  box.append(label, sel, quick, hint);
  length.after(box);

  const sync = () => {
    const m = +set.minutes || 0, ai = set.genre === 'ai';
    sel.value = String(m); sel.disabled = ai;
    for (const b of quick.children) { b.disabled = ai; b.setAttribute('aria-pressed', String(+b.dataset.m === m)); }
    length.classList.toggle('by-minutes', m > 0 && !ai);
    if (m && !ai) for (const b of length.children) b.setAttribute('aria-checked', 'false');
    hint.textContent = ai ? 'រឿង AI៖ ចំនួនឈុតកំណត់នៅក្នុងផ្ទាំង AI។'
      : m ? `រឿងនឹងវែងប្រហែល ${kmNum(m)} នាទី (ចែកជាភាគៗ)។${m >= 15 ? ' រឿងវែង ត្រូវរង់ចាំបង្កើតសម្លេងយូរបន្តិច។' : ''}`
      : `ជ្រើសរើសប្រវែងពិតប្រាកដ ពី ${kmNum(MIN_MINUTES)} ដល់ ${kmNum(MAX_MINUTES)} នាទី។`;
  };
  const pick = m => { set.minutes = clamp(+m || 0, 0, MAX_MINUTES); persist(); sync(); };
  sel.onchange = () => pick(+sel.value);
  // a preset button clears the exact minutes (capture: runs before the app re-renders the buttons)
  length.addEventListener('click', e => { if (e.target.closest('button') && set.minutes) { set.minutes = 0; persist(); } }, true);
  // renderSetup() redraws the preset buttons on every change; keep them in step
  new MutationObserver(sync).observe(length, { childList: true });
  sync();
}
