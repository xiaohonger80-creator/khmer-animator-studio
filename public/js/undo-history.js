// ↩️ Undo / Redo (Ctrl+Z / Ctrl+Y) + Auto-Snapshot History (last 15 states)
// Strictly additive — zero edits to app.js. Watches live story snapshots cleanly and restores on demand!

const MAX_SNAPSHOTS = 15;
const LS_UNDO_KEY = 'kas-undo-v1';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export class UndoHistoryManager {
  constructor(max = MAX_SNAPSHOTS) {
    this.max = max;
    this.stack = [];
    this.idx = -1;
    this.restoring = false;
  }

  capture(obj) {
    if (this.restoring || !obj) return false;
    let json;
    try { json = JSON.stringify(obj); } catch { return false; }
    if (!json || json === this.stack[this.idx]) return false;
    // Drop redo branch on new edit
    if (this.idx < this.stack.length - 1) this.stack = this.stack.slice(0, this.idx + 1);
    this.stack.push(json);
    if (this.stack.length > this.max) this.stack.shift();
    this.idx = this.stack.length - 1;
    this.persistSafe();
    return true;
  }

  canUndo() { return this.idx > 0; }
  canRedo() { return this.idx >= 0 && this.idx < this.stack.length - 1; }

  undo() {
    if (!this.canUndo()) return null;
    this.idx--;
    return this._parseCurrent();
  }

  redo() {
    if (!this.canRedo()) return null;
    this.idx++;
    return this._parseCurrent();
  }

  _parseCurrent() {
    try { return JSON.parse(this.stack[this.idx]); } catch { return null; }
  }

  stats() {
    return { count: this.stack.length, index: this.idx, max: this.max, canUndo: this.canUndo(), canRedo: this.canRedo() };
  }

  persistSafe() {
    try {
      if (typeof localStorage === 'undefined') return;
      // Keep latest 5 snapshots on disk so quota stays healthy
      const tail = this.stack.slice(-5);
      const offset = this.stack.length - tail.length;
      localStorage.setItem(LS_UNDO_KEY, JSON.stringify({ tail, idx: Math.max(0, this.idx - offset) }));
    } catch { /* ignore quota */ }
  }

  loadSafe() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = JSON.parse(localStorage.getItem(LS_UNDO_KEY) || 'null');
      if (raw && Array.isArray(raw.tail) && raw.tail.length) {
        this.stack = raw.tail.slice(-this.max);
        this.idx = Math.min(this.stack.length - 1, Math.max(0, Number(raw.idx) || 0));
      }
    } catch { /* ignore */ }
  }
}

export function initUndoHistory(studioHooks) {
  if (typeof document === 'undefined' || document.getElementById('kasUndoBtn')) return;
  const topActions = document.querySelector('.top-actions');
  if (!topActions) return;

  const mgr = new UndoHistoryManager(MAX_SNAPSHOTS);
  mgr.loadSafe();

  const undoBtn = el('button', { id: 'kasUndoBtn', type: 'button', textContent: '↩', className: 'kas-cg-btn-sm' });
  const redoBtn = el('button', { id: 'kasRedoBtn', type: 'button', textContent: '↪', className: 'kas-cg-btn-sm' });
  undoBtn.style.padding = redoBtn.style.padding = '6px 9px';

  const refreshButtons = () => {
    const st = mgr.stats();
    undoBtn.disabled = !st.canUndo;
    redoBtn.disabled = !st.canRedo;
    undoBtn.title = `Undo (${st.index + 1}/${st.count} · Ctrl+Z)`;
    redoBtn.title = `Redo (${st.index + 1}/${st.count} · Ctrl+Y)`;
  };

  const applySnapshot = (snap, label) => {
    if (!snap) return;
    mgr.restoring = true;
    try {
      const next = studioHooks?.openProject ? studioHooks.openProject(snap) : snap;
      if (next && studioHooks?.useStory) {
        studioHooks.useStory(next);
        try { localStorage.setItem('kas-story', JSON.stringify(snap)); } catch { /* ignore */ }
        studioHooks?.notice?.(`${label} (${mgr.idx + 1}/${mgr.stack.length})`);
      }
    } catch (e) {
      console.warn('[undo]', e?.message || e);
    } finally {
      setTimeout(() => { mgr.restoring = false; refreshButtons(); }, 180);
    }
  };

  const doUndo = () => { if (mgr.canUndo()) applySnapshot(mgr.undo(), '↩️ បាន Undo'); };
  const doRedo = () => { if (mgr.canRedo()) applySnapshot(mgr.redo(), '↪️ បាន Redo'); };
  undoBtn.onclick = doUndo;
  redoBtn.onclick = doRedo;

  topActions.append(undoBtn, redoBtn);

  // Capture initial story state & watch lightweight changes every 900ms
  const initStory = studioHooks?.getStory?.();
  if (initStory) mgr.capture(initStory);
  refreshButtons();

  setInterval(() => {
    if (document.hidden) return;
    const s = studioHooks?.getStory?.();
    if (s && mgr.capture(s)) refreshButtons();
  }, 900);

  // Keyboard shortcuts (never hijack native typing undo inside input/textarea!)
  window.addEventListener('keydown', e => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = String(e.key || '').toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); doRedo(); }
    }
  });

  if (window.studio) {
    window.studio.undoHistory = { undo: doUndo, redo: doRedo, stats: () => mgr.stats(), capture: () => mgr.capture(studioHooks?.getStory?.()) };
  }
}
