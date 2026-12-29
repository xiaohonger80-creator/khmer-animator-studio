// Unified Roadmap Power Tools UI ("🛠️ Pro Suite").
// Exposes Story Structure QC, Continuity Audit, Unknown English Scan, Voice Consistency,
// CPS Readability, Global Find & Replace, Styled .ass Export, Upload Metadata CSV/JSON,
// MP4 Integrity Checker, Story Recipe, Film Grain, Poll End Card & Progress Bar Themes.
import {
  CAPTION_PRESETS, PROGRESS_BAR_THEMES,
  validateStoryStructure, polishKhmerDialogue, splitLongBeatText,
  auditCameraContinuity, detectUnknownEnglishWords, checkVoiceConsistency,
  detectComedyCueBeats, exportAssSubtitles, scoreSubtitleCps,
  checkSeamlessLoop, globalReplaceStoryText, buildStoryRecipe,
  estimateExportEta, buildUploadMetadataBundle, verifyMp4Bytes,
} from './roadmap-power-tools.js';
import { roadmapFxConfig, saveRoadmapFxConfig } from './film-grain-fx.js';
import { cinemaConfig } from './cinema-config.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

function downloadText(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

let installed = false;
let modal = null;

export function initRoadmapSuiteUi(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  const topActions = document.querySelector('header .top-actions');
  if (topActions && !$('kasRoadmapBtn')) {
    const btn = el('button', {
      id: 'kasRoadmapBtn',
      type: 'button',
      textContent: '🛠️ Pro QC',
      title: 'ពិនិត្យសាច់រឿង/សម្លេង/កាមេរ៉ា, Find & Replace, .ass Subtitles, Metadata & Film Grain',
      onclick: () => openModal(),
    });
    const ref = $('cinemaFxBtn') || $('postKitBtn') || $('thumb');
    if (ref) ref.after(btn);
    else topActions.append(btn);
  }

  function getCtx() {
    const st = window.studio || {};
    const tl = st.tl || studioHooks?.getTimeline?.() || null;
    const story = tl?.story || st.story || null;
    const lang = tl?.lang || 'km';
    return { st, tl, story, lang };
  }

  function repaint() {
    try { studioHooks?.paint?.(); } catch { /* ignore */ }
  }

  function setStory(next) {
    const st = window.studio;
    if (!st) return;
    if (typeof st.loadStory === 'function') st.loadStory(next);
    else st.story = next;
    repaint();
  }

  function buildAuditHtml(story, tl, lang) {
    const wrap = el('div', { style: 'display:grid;gap:8px;' });
    const row = (ok, label, detail = '') => el('div', {
      style: `padding:8px 10px;border-radius:8px;background:${ok ? 'rgba(22,163,74,.14)' : 'rgba(245,158,11,.14)'};border:1px solid ${ok ? 'rgba(74,222,128,.35)' : 'rgba(251,191,36,.4)'};font-size:12.5px;`,
    }, el('b', { textContent: `${ok ? '✅' : '⚠️'} ${label}` }), detail ? el('div', { style: 'color:#cbd5e1;margin-top:2px;', textContent: detail }) : '');

    if (!story) {
      wrap.append(row(false, 'មិនទាន់មានសាច់រឿង', 'សូម Generate ឬបើកគម្រោងសិន។'));
      return wrap;
    }
    const ss = validateStoryStructure(story);
    wrap.append(row(ss.score >= 80, `រចនាសម្ព័ន្ធសាច់រឿង: ${ss.score}/100`,
      `Hook:${ss.hasHook ? '✓' : '✗'} · Conflict:${ss.hasConflict ? '✓' : '✗'} · Twist:${ss.hasTwist ? '✓' : '✗'} · End:${ss.hasResolution ? '✓' : '✗'} · ប្រយោគវែង>180: ${ss.longBeats}`));

    const unk = detectUnknownEnglishWords(story);
    wrap.append(row(unk.length === 0, unk.length ? `ពាក្យអង់គ្លេសមិនស្គាល់: ${unk.length}` : 'ពាក្យអង់គ្លេសស្អាត (គ្មានពាក្យចម្លែក)',
      unk.slice(0, 8).map(u => `${u.word}(×${u.count})`).join(', ')));

    const lp = checkSeamlessLoop(story);
    wrap.append(row(lp.loopable, lp.loopable ? 'អាចធ្វើ Seamless Loop បាន' : 'Ending មិនទាន់ភ្ជាប់នឹង Hook ដើម',
      lp.sharedWords.length ? `ពាក្យភ្ជាប់: ${lp.sharedWords.join(', ')}` : ''));

    if (tl) {
      const cam = auditCameraContinuity(tl);
      wrap.append(row(cam.ok, cam.ok ? 'Camera & 180° Continuity ល្អ' : `Camera Warnings: static>6s=${cam.staticLong}, 180°flip=${cam.flips}`,
        cam.issues.slice(0, 3).map(x => x.msg).join(' | ')));
      const vc = checkVoiceConsistency(tl);
      wrap.append(row(vc.consistent, vc.consistent ? 'សម្លេងតួអង្គស្ថិតស្ថេរពេញរឿង' : `ប្រទះការប្តូរសម្លេង: ${vc.warnings.length} កន្លែង`));
      const cps = scoreSubtitleCps(tl, lang);
      wrap.append(row(cps.ok, `ល្បឿនអក្សររត់ CPS អតិបរមា: ${cps.maxCps} តួ/វិ`, cps.tooFastCount ? `មាន ${cps.tooFastCount} ប្រយោគលឿនពេក (>18 CPS)` : 'អានស្រួលគ្រប់វ័យ'));
      const cues = detectComedyCueBeats(tl);
      wrap.append(row(true, `ចំណុចកំប្លែង Auto Rimshot: ${cues.length} កន្លែង`));
      const eta = estimateExportEta(tl.dur, { width: 1080, height: 1920, eco: false, hasGpu: false });
      wrap.append(row(true, `ប៉ាន់ស្មាន Export (1080p): ~${eta.estSec}s · ~${eta.estMb} MB`, eta.encoderBadge));
    }
    return wrap;
  }

  function renderBody() {
    const body = $('kasRmBody');
    if (!body) return;
    body.replaceChildren();
    const { tl, story, lang } = getCtx();
    const status = el('div', { style: 'font-size:12px;color:#fde68a;min-height:18px;' });

    // 1. Audit panel
    const auditBox = buildAuditHtml(story, tl, lang);
    body.append(
      el('h4', { style: 'margin:0 0 6px;color:#f3c94b;font-size:13.5px;', textContent: '🔍 ពិនិត្យគុណភាពពេញ (Story · Voice · Camera · CPS · Loop)' }),
      auditBox,
    );

    // 2. Story polish & Find/Replace
    const findInp = el('input', { className: 'kas-cg-input', placeholder: 'ស្វែងរកពាក្យ/ឈ្មោះតួ...' });
    const repInp = el('input', { className: 'kas-cg-input', placeholder: 'ជំនួសដោយ...' });
    body.append(
      el('h4', { style: 'margin:12px 0 6px;color:#f3c94b;font-size:13.5px;', textContent: '✨ កែសម្រួលសាច់រឿង & Find/Replace' }),
      el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;' },
        el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '✨ សម្រួលពាក្យខ្មែរធម្មជាតិ',
          onclick: () => {
            if (!story) return;
            const next = structuredClone(story);
            let changed = 0;
            for (const sc of next.scenes || []) {
              for (const b of sc.beats || []) {
                if (typeof b.km !== 'string') continue;
                const p = polishKhmerDialogue(b.km);
                if (p !== b.km) { b.km = p; changed++; }
              }
            }
            setStory(next);
            status.textContent = `✅ បានសម្រួល ${changed} ប្រយោគឱ្យស្តាប់ធម្មជាតិជាងមុន!`;
            renderBody();
          },
        }),
        el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '✂️ បំបែកប្រយោគវែង (>160 តួ)',
          onclick: () => {
            if (!story) return;
            const next = structuredClone(story);
            let splits = 0;
            for (const sc of next.scenes || []) {
              const outBeats = [];
              for (const b of sc.beats || []) {
                const parts = b.who !== '-' && (b.km || '').length > 160 ? splitLongBeatText(b.km, 160) : [b.km];
                if (parts.length > 1) {
                  splits += parts.length - 1;
                  parts.forEach(pt => outBeats.push({ ...b, km: pt }));
                } else outBeats.push(b);
              }
              sc.beats = outBeats;
            }
            setStory(next);
            status.textContent = `✅ បានបំបែកប្រយោគវែងចំនួន ${splits} កន្លែង!`;
          },
        }),
      ),
      el('div', { style: 'display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-top:6px;' },
        findInp, repInp,
        el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '🔁 ជំនួសទាំងរឿង',
          onclick: () => {
            if (!story || !findInp.value) return;
            const res = globalReplaceStoryText(story, findInp.value, repInp.value);
            if (res.count > 0) setStory(res.story);
            status.textContent = res.count > 0 ? `✅ បានជំនួស ${res.count} កន្លែង!` : 'មិនប្រទះពាក្យដែលស្វែងរកទេ។';
          },
        }),
      ),
    );

    // 3. New Visual FX controls
    const capSel = el('select', { className: 'kas-cg-input' });
    for (const p of Object.values(CAPTION_PRESETS)) capSel.append(el('option', { value: p.id, textContent: p.km, selected: roadmapFxConfig.captionPreset === p.id }));
    capSel.onchange = () => { roadmapFxConfig.captionPreset = capSel.value; saveRoadmapFxConfig(); };

    const progSel = el('select', { className: 'kas-cg-input' });
    for (const th of Object.values(PROGRESS_BAR_THEMES)) progSel.append(el('option', { value: th.id, textContent: th.km, selected: roadmapFxConfig.progressTheme === th.id }));
    progSel.onchange = () => { roadmapFxConfig.progressTheme = progSel.value; saveRoadmapFxConfig(); repaint(); };

    const grainChk = el('input', { type: 'checkbox', checked: Boolean(roadmapFxConfig.filmGrain), onchange: () => { roadmapFxConfig.filmGrain = grainChk.checked; saveRoadmapFxConfig(); repaint(); } });
    const pollChk = el('input', { type: 'checkbox', checked: Boolean(roadmapFxConfig.pollEndCard), onchange: () => { roadmapFxConfig.pollEndCard = pollChk.checked; saveRoadmapFxConfig(); repaint(); } });

    const marginInp = el('input', {
      type: 'number', className: 'kas-cg-input', min: 5, max: 32, value: String(roadmapFxConfig.safeMarginPct || 14),
      oninput: () => { roadmapFxConfig.safeMarginPct = Math.max(5, Math.min(32, Number(marginInp.value) || 14)); saveRoadmapFxConfig(); },
    });

    body.append(
      el('h4', { style: 'margin:12px 0 6px;color:#f3c94b;font-size:13.5px;', textContent: '🎨 FX & Style ថ្មី (Grain · Poll · Progress · .ass Preset)' }),
      el('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;' },
        el('label', { className: 'kas-exp-field' }, el('span', { textContent: 'Caption Style Preset (.ass)' }), capSel),
        el('label', { className: 'kas-exp-field' }, el('span', { textContent: 'Progress Bar Theme' }), progSel),
        el('label', { className: 'kas-cfx-chk' }, grainChk, el('span', {}, el('b', { textContent: '🎞️ Subtle Film Grain (Tile 128px)' }))),
        el('label', { className: 'kas-cfx-chk' }, pollChk, el('span', {}, el('b', { textContent: '🗳️ Poll End Card (A/B Comment)' }))),
        el('label', { className: 'kas-exp-field' }, el('span', { textContent: 'Safe-Margin % (.ass Bottom)' }), marginInp),
      ),
    );

    // 4. Exports & Integrity tools
    const mp4Inp = el('input', {
      type: 'file', accept: 'video/mp4,.mp4', style: 'display:none;',
      onchange: async () => {
        const f = mp4Inp.files?.[0];
        if (!f) return;
        const head = new Uint8Array(await f.slice(0, 64).arrayBuffer());
        const r = verifyMp4Bytes({ buffer: head.buffer, byteOffset: 0, byteLength: head.byteLength });
        status.textContent = r.ok ? `✅ MP4 ត្រឹមត្រូវ (${r.brand}, ${(f.size / 1048576).toFixed(2)} MB)` : `⚠️ MP4 មានបញ្ហា: ${r.reason}`;
      },
    });
    const baseName = (story?.title?.km || 'khmer-story').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 40);
    body.append(
      el('h4', { style: 'margin:12px 0 6px;color:#f3c94b;font-size:13.5px;', textContent: '📦 Export & Verification' }),
      el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;' },
        el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '💾 Export .ass Subtitles',
          onclick: () => {
            if (!tl) return;
            const ass = exportAssSubtitles(tl, lang, roadmapFxConfig.captionPreset, { safeMarginPct: roadmapFxConfig.safeMarginPct });
            downloadText(`${baseName}.ass`, ass, 'text/plain;charset=utf-8');
            status.textContent = '✅ បានទាញយក .ass Styled Subtitles!';
          },
        }),
        el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '📊 Metadata CSV (YouTube Chapters)',
          onclick: () => {
            if (!tl) return;
            const m = buildUploadMetadataBundle(tl, lang);
            downloadText(`${baseName}-metadata.csv`, '\uFEFF' + m.csv, 'text/csv;charset=utf-8');
            status.textContent = `✅ បានទាញយក CSV (${m.chapters.length} chapters)!`;
          },
        }),
        el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '📋 Story Recipe JSON',
          onclick: () => {
            if (!story) return;
            const rec = buildStoryRecipe(story, { ...cinemaConfig, ...roadmapFxConfig });
            downloadText(`${baseName}-recipe.json`, JSON.stringify(rec, null, 2), 'application/json');
            status.textContent = '✅ បានទាញយក Template Recipe JSON!';
          },
        }),
        el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '🧪 ពិនិត្យ MP4 ខូច/ល្អ',
          onclick: () => mp4Inp.click(),
        }),
        mp4Inp,
      ),
      el('div', { style: 'margin-top:8px;' }, status),
    );
  }

  function openModal() {
    if (!modal) {
      modal = el('div', {
        id: 'kasRoadmapModal',
        style: 'position:fixed;inset:0;z-index:1250;background:rgba(7,10,18,.74);display:none;align-items:center;justify-content:center;padding:14px;',
      },
      el('div', { style: 'width:min(740px,96vw);max-height:88vh;overflow:auto;background:#141926;color:#eef2ff;border:1px solid #334155;border-radius:16px;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,.6);' },
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;' },
          el('h3', { style: 'margin:0;color:#ffe27a;font-size:16px;', textContent: '🛠️ Studio Pro QC & Roadmap Tools' }),
          el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: 'បិទ', onclick: () => { modal.style.display = 'none'; } }),
        ),
        el('div', { id: 'kasRmBody' }),
      ));
      modal.addEventListener('click', e => { if (e.target === modal) modal.style.display = 'none'; });
      document.body.append(modal);
    }
    renderBody();
    modal.style.display = 'flex';
  }
}
