// Compact Story Motion FX Control Panel (`story-motion-ui.js`).
// Lets users toggle Sunrise/Sunset Arc, Thought Bubble Video, Emotion Pops, Atmosphere, and Speed Lines cleanly!
import { getStoryMotionPrefs, setStoryMotionPrefs } from './story-motion-fx.js';

const ITEMS = [
  ['enabled',      'បើក Story Motion ទាំងអស់'],
  ['skyArc',       '🌅 ព្រះអាទិត្យរះ/លិច + ផ្កាយធ្លាក់ + បក្សី'],
  ['thoughtVideo', '💭 ពពកការគិត + វីដេអូតូចខាងក្នុង'],
  ['emotionPops',  '💢 សញ្ញាអារម្មណ៍លោត (❤️ 💢 💧 ♪ !)'],
  ['atmosphere',   '✨ អំពិលអំពែកយប់ & ផ្ការសាត់'],
  ['speedLines',   '⚡ បន្ទាត់ល្បឿនពេលភ្ញាក់/ខឹង/ចម្បាំង'],
];

export function initStoryMotionUi(studioHooks) {
  if (typeof document === 'undefined') return;
  const rows = document.querySelector('#setup .rows');
  if (!rows || document.getElementById('kasMotionPanel')) return;

  const box = document.createElement('details');
  box.id = 'kasMotionPanel';
  box.style.cssText = 'margin-top:4px;border:1px solid rgba(251,191,36,0.28);border-radius:8px;padding:6px 8px;background:rgba(24,18,32,0.45);';

  const sum = document.createElement('summary');
  sum.textContent = '✨ ចលនា Story Motion FX';
  sum.style.cssText = 'cursor:pointer;font-size:12.5px;font-weight:700;color:#fde68a;';
  box.append(sum);

  const prefs = getStoryMotionPrefs();
  for (const [key, label] of ITEMS) {
    const lbl = document.createElement('label');
    lbl.style.cssText = 'display:flex;align-items:center;gap:7px;font-size:12px;margin-top:5px;cursor:pointer;';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(prefs[key]);
    cb.onchange = () => {
      setStoryMotionPrefs({ [key]: cb.checked });
      if (key === 'skyArc' || key === 'enabled') studioHooks?.stage?.reset?.();
      studioHooks?.paint?.();
    };
    const span = document.createElement('span');
    span.textContent = label;
    lbl.append(cb, span);
    box.append(lbl);
  }
  rows.append(box);
}
