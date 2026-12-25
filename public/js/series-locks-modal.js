// Full Series Locks Manager Modal: View, Search, Inspect DNA Swatches, Toggle Lock,
// Rename, Apply to Current Story, Delete, and Import/Export JSON (synced across all workers & tabs).
import { drawActor, poseAt } from './rig.js';
import {
  deleteLockedSeries,
  listLockedSeries,
  syncLocksFromServer,
  withCharacterDna,
} from './char-lock.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

let modal = null;
let filterQuery = '';
let statusFilter = 'all'; // 'all' | 'locked' | 'unlocked'
let hooksRef = null;
let onChangeRef = null;

function drawMiniAvatar(canvas, look, dna) {
  canvas.width = 48;
  canvas.height = 48;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 48, 48);
  c.save();
  c.translate(24, 58);
  withCharacterDna(look, dna, () => {
    drawActor(c, { pose: poseAt('idle', 0), look, dir: 1, scale: 0.36, emo: 'happy', mouth: 0.1, t: 0.5, seed: dna?.faceSeed || 0, noShadow: 1 });
  });
  c.restore();
}

function fmtDate(ts) {
  if (!ts) return '';
  try { return new Date(ts).toLocaleString('km-KH', { dateStyle: 'short', timeStyle: 'short' }); }
  catch { return new Date(ts).toISOString().slice(0, 16).replace('T', ' '); }
}

function downloadJson(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}

function applySeriesToCurrentStory(entry) {
  const s = hooksRef?.getStory?.();
  if (!s?.cast || !entry?.cast) return false;
  s.seriesId = entry.id;
  s.castLocked = Boolean(entry.locked);
  for (const [role, rec] of Object.entries(entry.cast)) {
    if (!s.cast[role]) continue;
    if (rec.look) s.cast[role].look = rec.look;
    if (rec.gender) s.cast[role].gender = rec.gender;
    if (rec.dna) s.cast[role].dna = { ...rec.dna };
    if (rec.name?.km) s.cast[role].name = { ...s.cast[role].name, ...rec.name };
    s.cast[role].locked = rec.locked !== false;
  }
  try { localStorage.setItem('kas-story', JSON.stringify(s)); } catch { /* ignore */ }
  hooksRef?.edited?.(false);
  hooksRef?.paint?.();
  onChangeRef?.();
  return true;
}

function swatchDot(color, label) {
  if (!color) return null;
  const d = el('span', { className: 'kas-swatch', title: `${label}: ${color}` });
  d.style.background = color;
  return d;
}

function renderList() {
  if (!modal) return;
  const all = listLockedSeries();
  const q = filterQuery.trim().toLowerCase();
  const shown = all.filter(entry => {
    if (statusFilter === 'locked' && !entry.locked) return false;
    if (statusFilter === 'unlocked' && entry.locked) return false;
    if (!q) return true;
    const hay = [
      entry.id,
      entry.titleKm,
      entry.titleEn,
      ...Object.entries(entry.cast || {}).flatMap(([r, c]) => [r, c?.name?.km, c?.name?.en, c?.look]),
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });

  const lockedCount = all.filter(x => x.locked).length;
  const totalChars = all.reduce((sum, x) => sum + Object.keys(x.cast || {}).length, 0);
  modal.stats.textContent = `សរុប ${all.length} រឿង · ចាក់សោរ ${lockedCount} · តួអង្គសរុប ${totalChars} នាក់`;

  if (!shown.length) {
    modal.list.replaceChildren(el('p', {
      className: 'kas-slm-empty',
      textContent: all.length ? 'រកមិនឃើញរឿងដែលត្រូវនឹងការស្វែងរក។' : 'មិនទាន់មានសោររឿងភាគរក្សាទុកទេ។',
    }));
    return;
  }

  modal.list.replaceChildren(...shown.map(entry => {
    const card = el('div', { className: `kas-slm-card ${entry.locked ? 'is-locked' : ''}` });
    const top = el('div', { className: 'kas-slm-card-top' });
    const titleWrap = el('div', { className: 'kas-slm-title' },
      el('strong', { textContent: entry.titleKm || entry.titleEn || entry.id }),
      el('small', { textContent: `${entry.id} · ${entry.locked ? '🔒 ចាក់សោរ' : '🔓 ដោះសោ'} · ${fmtDate(entry.updatedAt)}` }),
    );
    const acts = el('div', { className: 'kas-slm-acts' });

    const applyBtn = el('button', {
      type: 'button', className: 'kas-mini-btn', textContent: '✨ ដាក់ប្រើ',
      title: 'យកមុខ និងសម្លៀកបំពាក់ទាំងអស់នេះទៅដាក់ក្នុងរឿងកំពុងបើក',
      onclick: () => {
        if (applySeriesToCurrentStory(entry)) {
          modal.msg.textContent = `បានដាក់តួអង្គ «${entry.titleKm || entry.id}» ចូលរឿងបច្ចុប្បន្ន!`;
        } else {
          modal.msg.textContent = 'សូមបើករឿងមួយសិន មុននឹងដាក់ប្រើ។';
        }
      },
    });
    const toggleBtn = el('button', {
      type: 'button', className: 'kas-mini-btn',
      textContent: entry.locked ? '🔓' : '🔒',
      title: entry.locked ? 'ដោះសោរឿងនេះ' : 'ចាក់សោរឿងនេះ',
      onclick: async () => {
        try {
          await fetch('/api/series-locks/' + encodeURIComponent(entry.id), {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ locked: !entry.locked }),
          });
          entry.locked = !entry.locked;
          entry.updatedAt = Date.now();
          await syncLocksFromServer();
          onChangeRef?.();
          renderList();
        } catch (e) { modal.msg.textContent = e.message; }
      },
    });
    const renameBtn = el('button', {
      type: 'button', className: 'kas-mini-btn', textContent: '✏️',
      title: 'ប្តូរឈ្មោះរឿង',
      onclick: async () => {
        const nextTitle = prompt('ប្តូរឈ្មោះរឿងភាគ៖', entry.titleKm || entry.titleEn || '');
        if (nextTitle === null) return;
        await fetch('/api/series-locks/' + encodeURIComponent(entry.id), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ titleKm: nextTitle.trim() }),
        }).catch(() => {});
        await syncLocksFromServer();
        onChangeRef?.();
        renderList();
      },
    });
    const expBtn = el('button', {
      type: 'button', className: 'kas-mini-btn', textContent: '⬇️',
      title: 'Export JSON រឿងនេះ',
      onclick: () => downloadJson(entry, `series-lock-${entry.id}.json`),
    });
    const delBtn = el('button', {
      type: 'button', className: 'kas-mini-btn kas-danger-btn', textContent: '🗑️',
      title: 'លុបសោរឿងនេះ',
      onclick: () => {
        if (!confirm(`តើពិតជាចង់លុបសោរ «${entry.titleKm || entry.id}» មែនទេ?`)) return;
        deleteLockedSeries(entry.id);
        onChangeRef?.();
        renderList();
      },
    });

    acts.append(applyBtn, toggleBtn, renameBtn, expBtn, delBtn);
    top.append(titleWrap, acts);

    const castGrid = el('div', { className: 'kas-slm-cast' });
    for (const [role, c] of Object.entries(entry.cast || {})) {
      const av = el('canvas', { className: 'kas-avatar' });
      try { drawMiniAvatar(av, c.look || 'boy', c.dna); } catch { /* ignore */ }
      const dna = c.dna || {};
      const swatches = el('div', { className: 'kas-swatches' },
        ...[
          swatchDot(dna.skin, 'Skin'),
          swatchDot(dna.hair, 'Hair'),
          swatchDot(dna.shirt, 'Shirt'),
          swatchDot(dna.pants, 'Pants'),
          swatchDot(dna.krama, 'Krama'),
        ].filter(Boolean),
      );
      const chip = el('div', { className: 'kas-slm-char' },
        av,
        el('div', { className: 'kas-slm-char-meta' },
          el('strong', { textContent: c.name?.km || c.name?.en || 'តួអង្គ' }),
          swatches,
        ),
      );
      castGrid.append(chip);
    }

    card.append(top, castGrid);
    return card;
  }));
}

function buildModal() {
  if (modal) return modal;
  const dlg = el('dialog', { id: 'seriesLocksModal', className: 'kas-modal kas-slm-dialog' });
  const head = el('div', { className: 'kas-slm-head' },
    el('h3', { textContent: '📚 ផ្ទាំងគ្រប់គ្រងសោររឿងភាគ (Series Locks)' }),
    el('button', { type: 'button', className: 'kas-mini-btn', textContent: '✕ បិទ', onclick: () => dlg.close() }),
  );

  const search = el('input', {
    type: 'search',
    placeholder: '🔍 ស្វែងរកឈ្មោះរឿង ឬតួអង្គ...',
    className: 'kas-slm-search',
    oninput: e => { filterQuery = e.target.value; renderList(); },
  });
  const filterSel = el('select', {
    className: 'kas-slm-select',
    onchange: e => { statusFilter = e.target.value; renderList(); },
  },
    el('option', { value: 'all', textContent: 'ទាំងអស់' }),
    el('option', { value: 'locked', textContent: '🔒 កំពុងចាក់សោរ' }),
    el('option', { value: 'unlocked', textContent: '🔓 បានដោះសោ' }),
  );
  const syncBtn = el('button', {
    type: 'button', className: 'kas-mini-btn', textContent: '🔄 Sync',
    onclick: async () => { await syncLocksFromServer(); renderList(); msg.textContent = 'បាន Sync ពី Server រួចរាល់។'; },
  });
  const exportAllBtn = el('button', {
    type: 'button', className: 'kas-mini-btn', textContent: '⬇️ Export ទាំងអស់',
    onclick: () => {
      const locks = listLockedSeries();
      downloadJson({ exportedAt: new Date().toISOString(), count: locks.length, locks }, `khmer-animator-series-locks-${new Date().toISOString().slice(0, 10)}.json`);
      msg.textContent = `បាន Export ${locks.length} រឿង។`;
    },
  });
  const importInput = el('input', {
    type: 'file', accept: '.json,application/json', hidden: true,
    onchange: async e => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        const locks = Array.isArray(parsed) ? parsed : (parsed.locks || [parsed]);
        const r = await fetch('/api/series-locks/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ locks }),
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Import failed');
        await syncLocksFromServer();
        onChangeRef?.();
        renderList();
        msg.textContent = `បាន Import សោររឿងភាគ ${j.imported} រឿងដោយជោគជ័យ!`;
      } catch (err) {
        msg.textContent = 'Import មិនបាន៖ ' + err.message;
      }
    },
  });
  const importBtn = el('button', {
    type: 'button', className: 'kas-mini-btn', textContent: '⬆️ Import JSON',
    onclick: () => importInput.click(),
  });

  const bar = el('div', { className: 'kas-slm-toolbar' }, search, filterSel, syncBtn, exportAllBtn, importBtn, importInput);
  const stats = el('p', { className: 'hint kas-slm-stats' });
  const msg = el('p', { className: 'kas-slm-msg' });
  const list = el('div', { className: 'kas-slm-list' });
  dlg.append(head, bar, stats, msg, list);
  document.body.append(dlg);
  modal = { dlg, stats, msg, list };
  return modal;
}

export async function openSeriesLocksModal(studioHooks, onChange) {
  hooksRef = studioHooks;
  onChangeRef = onChange;
  const m = buildModal();
  m.msg.textContent = '';
  if (!m.dlg.open) m.dlg.showModal();
  renderList();
  await syncLocksFromServer().catch(() => {});
  renderList();
}
