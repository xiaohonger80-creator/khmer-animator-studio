// Automated Live UI Guide Walkthrough (activates ONLY with ?autodemo=1)
// Highlights real buttons, clicks through every tab of Pro Tools & UX Suite, and shows Khmer callouts synced to master-voiceover.mp3.
const STEPS = [
  { dur: 13632, badge: '1/20', title: 'បើកកម្មវិធីលើ Windows', sub: 'start-app-window.bat · Desktop Shortcut · គ្មាន Smart App Control', act: () => closeAll() },
  { dur: 8280,  badge: '2/20', title: 'សរសេរ ឬ Drag & Drop Script', sub: 'ទម្លាក់ .txt, .md, ឬ .kas.json ចូលអេក្រង់ផ្ទាល់', act: () => { closeAll(); spot('textarea', 'ប្រអប់សាច់រឿង / Script Input'); } },
  { dur: 18504, badge: '3/20', title: 'Whole-Sentence Piseth & Sreymom', sub: '! = ភ័យ/ខឹង/ភ្ញាក់ផ្អើល · ? = ចម្ងល់ · ?! = ភ្ញាក់+ចម្ងល់ · ... = ស្រពោន', act: () => { clearSpot(); } },
  { dur: 8520,  badge: '4/20', title: 'Quick Action Dock (ខាងស្តាំក្រោម)', sub: '⚡ Pro Tools · ✨ UX Suite · ⌘ Ctrl+K Command Palette', act: () => spot('#kasUxDock', 'ប៊ូតុងសំខាន់ៗ ៣') },
  { dur: 8328,  badge: '5/20', title: '⚡ Pro Tools → 🎙️ ស្តាប់/កែ Tune', sub: 'កែអារម្មណ៍ Rate (-20%..+20%) & Pitch (-18Hz..+18Hz) + Preview', act: () => openProTab('audition') },
  { dur: 11256, badge: '6/20', title: '⚡ Pro Tools → 📖 កែការអានពាក្យ', sub: 'បន្ថែមពាក្យបច្ចេកទេស/អង់គ្លេស (ChatGPT → ឆាតជីភីធី) + Preview', act: () => openProTab('dict') },
  { dur: 7632,  badge: '7/20', title: '⚡ Pro Tools → 🧹 Voice Cache', sub: 'មើលទំហំ RAM / Disk & សម្អាត Cache ដោយចុចតែម្តង', act: () => openProTab('cache') },
  { dur: 9888,  badge: '8/20', title: '⚡ Pro Tools → 💾 Project Backup', sub: 'Export/Import .kas.json + Auto-Backup រៀងរាល់ 5 នាទី', act: () => openProTab('project') },
  { dur: 12480, badge: '9/20', title: '⚡ Pro Tools → ✅ Audio QC', sub: 'LUFS · Peak · Clipping · Retention Score · Auto-Normalize -14 LUFS', act: () => openProTab('qc') },
  { dur: 8256,  badge: '10/20', title: '⚡ Pro Tools → 🩺 Health & Update', sub: 'ពិនិត្យ Node, FFmpeg, Python, edge-tts & GitHub Auto-Update', act: () => openProTab('health') },
  { dur: 10992, badge: '11/20', title: '✨ UX Suite → 🎨 Theme & Presets', sub: 'Dark / Light / Cinema · Mood Presets · TikTok Safe-Zone · Mini Player', act: () => openSuiteTab('presets') },
  { dur: 8904,  badge: '12/20', title: '✨ UX Suite → 〰 Timeline & Wave', sub: 'ឈុតពណ៌តាម Mood + ចុចលោតពេលវេលា + Audio Waveform', act: () => openSuiteTab('timeline') },
  { dur: 7152,  badge: '13/20', title: '✨ UX Suite → 📜 Teleprompter', sub: 'អានអក្សរខ្មែរធំៗ Auto-Scroll ពិនិត្យមុន Generate', act: () => openSuiteTab('prompter') },
  { dur: 8880,  badge: '14/20', title: '✨ UX Suite → 🔎 Spell & Hooks', sub: 'ពិនិត្យប្រយោគវែង/សញ្ញាជាន់ + Viral Hook 3 វិនាទីដំបូង', act: () => openSuiteTab('spell') },
  { dur: 7200,  badge: '15/20', title: '✨ UX Suite → 📚 Series & Cast', sub: 'Multi-Episode Series Dashboard & Favorite Characters', act: () => openSuiteTab('series') },
  { dur: 6264,  badge: '16/20', title: '✨ UX Suite → ⚖ Before / After', sub: 'អូសបន្ទាត់ប្រៀបធៀប Raw Preview vs Full Studio FX', act: () => openSuiteTab('compare') },
  { dur: 7392,  badge: '17/20', title: '✨ UX Suite → 📦 Export & Estimate', sub: 'ពេល Render ប៉ាន់ស្មាន · ទំហំ MP4 · Storage · Export History', act: () => openSuiteTab('exports') },
  { dur: 8760,  badge: '18/20', title: '⌘ Command Palette (Ctrl+K) & Shortcuts', sub: 'Ctrl+K · ? · Alt+T (Theme) · Alt+Z (Safe-Zone) · Esc', act: () => { closeAll(); window.kasOpenCommandPalette?.(); } },
  { dur: 8136,  badge: '19/20', title: 'Electron System Tray & Auto-Update', sub: 'Open · Check for Updates · Restart Server · Quit', act: () => { closeAll(); window.kasToggleSafeZone?.(true); } },
  { dur: 10656, badge: '20/20', title: 'Push & Release ឡើង GitHub (push_to_git.bat)', sub: 'Bump Version · Tag v* · GitHub Actions Release · សូមអរគុណ!', act: () => { closeAll(); window.kasToggleSafeZone?.(false); } },
];

function closeAll() {
  document.querySelectorAll('#kasProModal.open, .kas-ux-modal.open').forEach(el => el.classList.remove('open'));
  clearSpot();
}

function openProTab(tab) {
  closeAll();
  document.getElementById('kasProFab')?.click();
  setTimeout(() => {
    document.querySelector(`#kasProModal .kas-pro-tab[data-tab="${tab}"]`)?.click();
  }, 120);
}

function openSuiteTab(tab) {
  closeAll();
  document.getElementById('kasSuiteFab')?.click();
  setTimeout(() => {
    document.querySelector(`#kasSuiteModal .kas-ux-tab[data-t="${tab}"]`)?.click();
  }, 120);
}

let spotEl = null;
function clearSpot() { if (spotEl) { spotEl.remove(); spotEl = null; } }
function spot(selector) {
  clearSpot();
  const target = document.querySelector(selector);
  if (!target) return;
  const r = target.getBoundingClientRect();
  spotEl = document.createElement('div');
  spotEl.style.cssText = `
    position:fixed; left:${r.left - 8}px; top:${r.top - 8}px;
    width:${r.width + 16}px; height:${r.height + 16}px;
    border:3px solid #ffe97a; border-radius:14px;
    box-shadow:0 0 0 4px rgba(255,233,122,.28), 0 0 28px rgba(255,233,122,.55);
    pointer-events:none; z-index:2200; transition:all .35s ease;
  `;
  document.body.appendChild(spotEl);
}

function buildOverlay() {
  const bar = document.createElement('div');
  bar.id = 'kasDemoCallout';
  bar.style.cssText = `
    position:fixed; left:24px; bottom:24px; z-index:2300;
    background:rgba(11,16,32,.93); backdrop-filter:blur(14px);
    border:1.5px solid rgba(255,233,122,.72); border-radius:14px;
    padding:12px 18px; color:#f8fafc; max-width:680px;
    box-shadow:0 14px 36px rgba(0,0,0,.6); font-family:"Kantumruy Pro",sans-serif;
  `;
  bar.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;">
      <span id="kdBadge" style="background:#ffe97a;color:#0f172a;font-weight:800;font-size:12px;padding:3px 9px;border-radius:999px;">1/20</span>
      <strong id="kdTitle" style="font-size:17px;color:#ffe97a;"></strong>
    </div>
    <div id="kdSub" style="margin-top:5px;font-size:13px;color:#cbd5e1;"></div>
    <div style="margin-top:8px;height:4px;background:#1e293b;border-radius:99px;overflow:hidden;">
      <div id="kdProg" style="height:100%;width:0%;background:linear-gradient(90deg,#38bdf8,#ffe97a);"></div>
    </div>
  `;
  document.body.appendChild(bar);
  return bar;
}

export function startAutoDemo() {
  if (document.getElementById('kasDemoCallout')) return;
  const bar = buildOverlay();
  const badge = bar.querySelector('#kdBadge');
  const title = bar.querySelector('#kdTitle');
  const sub = bar.querySelector('#kdSub');
  const prog = bar.querySelector('#kdProg');
  const total = STEPS.reduce((s, x) => s + x.dur, 0);
  const GAP = 300;
  let elapsed = 0;

  let i = 0;
  const runNext = () => {
    if (i >= STEPS.length) {
      badge.textContent = 'DONE';
      title.textContent = 'Khmer Animator AI Studio — Full UI Guide';
      sub.textContent = 'រួចរាល់! សូមអរគុណសម្រាប់ការទស្សនា!';
      prog.style.width = '100%';
      clearSpot();
      return;
    }
    const step = STEPS[i++];
    badge.textContent = step.badge;
    title.textContent = step.title;
    sub.textContent = step.sub;
    elapsed += step.dur;
    prog.style.width = `${Math.min(100, (elapsed / total) * 100).toFixed(1)}%`;
    try { step.act(); } catch (e) { console.warn('[autodemo]', e); }
    setTimeout(runNext, step.dur + GAP);
  };
  setTimeout(runNext, 600);
}

// Auto-start cleanly once DOM & Studio Plus UI have mounted
if (typeof window !== 'undefined' && /(?:\?|&)autodemo=1(?:&|$)/.test(window.location.search)) {
  setTimeout(startAutoDemo, 1200);
}
