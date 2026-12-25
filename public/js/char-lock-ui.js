// Compact UI Card for Random Character Faces & Series Character Lock (non-destructive).
// Renders inside the left Setup sidebar (right below #cast) with live 2D face avatar previews.
import { drawActor, poseAt } from './rig.js';
import {
  ensureStoryCharacterDna,
  getLockedSeries,
  lockSeriesCast,
  randomizeOneCharacter,
  withCharacterDna,
  syncLocksFromServer,
  listLockedSeries,
  deleteLockedSeries,
} from './char-lock.js';
import { openSeriesLocksModal } from './series-locks-modal.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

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

export function initCharLockUi(studioHooks) {
  if (typeof document === 'undefined' || document.getElementById('charLockCard')) return;
  const castBox = document.getElementById('cast');
  if (!castBox) return;

  let lastStoryId = null;
  const card = el('div', { id: 'charLockCard', className: 'kas-lock-card' });
  const header = el('div', { className: 'kas-lock-head' });
  const lockBtn = el('button', { type: 'button', id: 'kasLockToggle', className: 'kas-lock-btn' });
  const randBtn = el('button', { type: 'button', id: 'kasRandFaces', className: 'kas-rand-btn', textContent: '🎲 Random មុខថ្មី' });
  const list = el('div', { className: 'kas-lock-list' });
  const manageBtn = el('button', {
    type: 'button',
    id: 'kasManageLocksBtn',
    className: 'kas-manage-locks-btn',
    textContent: '📚 គ្រប់គ្រងសោររឿងភាគទាំងអស់ (Export/Import)',
    onclick: () => openSeriesLocksModal(studioHooks, render),
  });
  const status = el('p', { className: 'hint kas-lock-hint' });
  header.append(lockBtn, randBtn);
  card.append(header, list, manageBtn, status);
  castBox.after(card);

  const persistStory = () => {
    const s = studioHooks?.getStory?.();
    if (!s) return;
    try { localStorage.setItem('kas-story', JSON.stringify(s)); } catch { /* ignore */ }
    studioHooks?.edited?.(false);
    studioHooks?.paint?.();
  };

  function render() {
    const s = studioHooks?.getStory?.();
    if (!s?.cast) {
      status.textContent = 'បង្កើតរឿង ដើម្បីចាក់សោរ ឬ Random មុខតួអង្គ។';
      list.replaceChildren();
      lockBtn.textContent = '🔒 ចាក់សោរ';
      lockBtn.disabled = randBtn.disabled = true;
      return;
    }

    // Automatically ensure fresh auto-drawn AI character look + DNA on new story / apply locked cast on series
    if (s.id !== lastStoryId) {
      lastStoryId = s.id;
      ensureStoryCharacterDna(s);
      studioHooks?.paint?.();
    }

    const lockedRec = getLockedSeries(s);
    const isLocked = Boolean(s.castLocked || lockedRec?.locked);
    lockBtn.disabled = randBtn.disabled = false;
    lockBtn.textContent = isLocked ? '🔒 ចាក់សោររឿងភាគ: បើក' : '🔓 ចាក់សោររឿងភាគ: បិទ';
    lockBtn.classList.toggle('is-locked', isLocked);

    list.replaceChildren(...Object.entries(s.cast).map(([role, c]) => {
      const av = el('canvas', { className: 'kas-avatar' });
      try { drawMiniAvatar(av, c.look, c.dna); } catch { /* ignore in mock DOM */ }
      const item = el('div', { className: 'kas-lock-item' });
      const displayName = c.name?.km || c.name?.en || 'តួអង្គ';
      const info = el('div', { className: 'kas-lock-info' },
        el('strong', { textContent: displayName }),
      );
      const roleLock = el('button', {
        type: 'button',
        className: 'kas-mini-btn',
        textContent: c.locked ? '🔒' : '🔓',
        title: c.locked ? 'ដោះសោតួនេះ' : 'ចាក់សោតួនេះ',
        onclick: () => {
          c.locked = !c.locked;
          if (isLocked) lockSeriesCast(s, true);
          render();
        },
      });
      const roleRand = el('button', {
        type: 'button',
        className: 'kas-mini-btn',
        textContent: '🎲',
        title: 'ប្តូរមុខ & សំលៀកបំពាក់ថ្មី',
        onclick: () => {
          randomizeOneCharacter(s, role);
          persistStory();
          render();
        },
      });
      item.append(av, info, roleLock, roleRand);
      return item;
    }));

    const totalSaved = listLockedSeries().filter(x => x.locked).length;
    status.textContent = isLocked
      ? `តួអង្គរឿងភាគនេះត្រូវបានចាក់សោរ (${totalSaved} រឿង) — មិនច្រឡំមុខនៅភាគបន្ត។`
      : `រឿងថ្មីចាប់មុខ Random ស្វ័យប្រវត្តិ · រក្សាទុកសោរ ${totalSaved} រឿង។`;
  }

  lockBtn.onclick = () => {
    const s = studioHooks?.getStory?.();
    if (!s) return;
    const next = !(s.castLocked || getLockedSeries(s)?.locked);
    lockSeriesCast(s, next);
    persistStory();
    render();
  };

  randBtn.onclick = () => {
    const s = studioHooks?.getStory?.();
    if (!s) return;
    ensureStoryCharacterDna(s, { forceRandom: true, onlyUnlocked: true });
    if (s.castLocked) lockSeriesCast(s, true);
    persistStory();
    render();
  };

  // Watch title/story switches seamlessly (fast 450ms detection so new stories auto-draw instantly!)
  setInterval(() => {
    const s = studioHooks?.getStory?.();
    if (s && s.id !== lastStoryId) render();
  }, 450);

  window.addEventListener('kas:series-locks-updated', () => {
    syncLocksFromServer().then(render).catch(() => {});
  });

  syncLocksFromServer().then(render).catch(render);
  render();

  if (window.studio) {
    window.studio.charLock = {
      lock: lockSeriesCast,
      randomizeAll: () => { const s = studioHooks?.getStory?.(); if (s) { ensureStoryCharacterDna(s, { forceRandom: true, onlyUnlocked: true }); persistStory(); render(); } },
      list: listLockedSeries,
      remove: deleteLockedSeries,
      refresh: render,
    };
  }
}
