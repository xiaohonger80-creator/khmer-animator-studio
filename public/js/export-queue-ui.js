// 📦 Multi-Episode Export Queue (Sequential low-RAM MP4 batch renderer for multi-episode stories!)
// Purely additive modal — compiles each selected episode, generates voices, mixes audio, encodes MP4,
// and saves directly to the active profile folder (with Downloads fallback).
import { compile } from './stage.js';
import { loadVoices, mixAudio, clearAudioClipCache } from './audio.js';
import { exportMp4 } from './export.js';
import { trimAllStageCaches } from './perf-tabs.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);

function getExportHeaders() {
  let profile = 'chr_session';
  try {
    const isTab = sessionStorage.getItem('kas-export-scope-mode') === 'tab';
    const store = isTab ? sessionStorage : localStorage;
    const key = isTab ? 'kas-export-tab-id' : 'kas-export-profile-id';
    profile = store.getItem(key) || profile;
  } catch { /* ignore */ }
  return { 'X-KAS-Profile': profile };
}

function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// Build a standalone story view for episode number `ep` (0 = full story)
export function sliceStoryEpisode(story, ep) {
  if (!story || !ep) return story;
  const chapters = (story.chapters || []).filter(c => (c.ep || 1) === ep);
  const chIdxSet = new Set();
  (story.chapters || []).forEach((c, i) => { if ((c.ep || 1) === ep) chIdxSet.add(i); });
  const scenes = (story.scenes || []).filter(s => chIdxSet.has(s.chapter));
  if (!scenes.length) return story;
  const chRemap = new Map();
  const nextChapters = [];
  for (const s of scenes) {
    if (!chRemap.has(s.chapter)) {
      chRemap.set(s.chapter, nextChapters.length);
      nextChapters.push(story.chapters[s.chapter] || { km: `វគ្គ ${ep}`, en: `Ep ${ep}`, ep });
    }
  }
  return {
    ...story,
    id: `${story.id}_ep${ep}`,
    chapters: nextChapters,
    scenes: scenes.map(s => ({ ...s, chapter: chRemap.get(s.chapter) })),
    episode: { n: ep, total: listStoryEpisodes(story).length, title: chapters[0]?.title || story.title },
  };
}

export function listStoryEpisodes(story) {
  if (!story?.chapters?.length) return [0];
  const eps = [...new Set(story.chapters.map(c => c.ep || 1))].sort((a, b) => a - b);
  return eps.length > 1 ? eps : [0];
}

export function initExportQueueUi(studioHooks) {
  if (typeof document === 'undefined' || $('exportQueueBtn')) return;
  const topActions = document.querySelector('.top-actions');
  if (!topActions) return;

  let dlg = null;
  let running = false;
  let stopReq = false;

  const ensureDlg = () => {
    if (dlg) return dlg;
    dlg = el('dialog', { id: 'exportQueueModal', className: 'kas-modal' });
    dlg.style.maxWidth = '620px';
    dlg.innerHTML = `
      <div class="kas-slm-head">
        <h3>📦 Multi-Episode Export Queue</h3>
        <button type="button" id="eqClose" class="kas-mini-btn">✕ បិទ</button>
      </div>
      <div style="display:grid;gap:10px;padding:12px 16px 16px;">
        <p class="hint" style="margin:0;">ជ្រើសវគ្គ/ភាគ និងទំហំ — កម្មវិធីនឹង Render ម្ដងមួយៗដោយស្វ័យប្រវត្តិ (សន្សំ RAM!)។</p>
        <div id="eqList" style="display:grid;gap:6px;max-height:260px;overflow:auto;"></div>
        <label class="kas-exp-field">
          <span>ទំហំ Export</span>
          <select id="eqRatioMode" class="kas-cg-input">
            <option value="9:16">9:16 (TikTok / Reels / Shorts)</option>
            <option value="16:9">16:9 (YouTube / Facebook)</option>
            <option value="both">ទាំងពីរ (9:16 + 16:9)</option>
          </select>
        </label>
        <div class="kas-cfx-inputs">
          <label class="kas-exp-field">
            <span>គុណភាព & ល្បឿន</span>
            <select id="eqQuality" class="kas-cg-input">
              <option value="2160p">4K Ultra HD 30fps (ច្បាស់កំពូល · 28 Mbps)</option>
              <option value="1440p">2K QHD 30fps (ច្បាស់ខ្ពស់ · 14 Mbps)</option>
              <option value="1080p" selected>1080p Full HD 30fps (ច្បាស់បំផុត · 7.5 Mbps)</option>
              <option value="1080p24">1080p Turbo 24fps (លឿន +25% · 6.5 Mbps)</option>
              <option value="720p">720p HD 30fps (លឿន ~2.5x · ស្រាល)</option>
              <option value="720p24">720p Turbo 24fps (លឿនបំផុត ~3.5x)</option>
            </select>
          </label>
          <label class="hint" style="display:flex;gap:7px;align-items:center;padding-top:18px;cursor:pointer;">
            <input type="checkbox" id="eqEco">
            <span>⚡ របៀបស្រាល (Eco)</span>
          </label>
        </div>
        <div class="kas-pk-actions">
          <button type="button" id="eqStart" class="kas-primary-btn">▶ ចាប់ផ្តើម Export Queue</button>
          <button type="button" id="eqStop" class="kas-cg-btn-sm" disabled>⏹ បញ្ឈប់</button>
        </div>
        <p id="eqMsg" class="kas-slm-msg"></p>
      </div>
    `;
    document.body.append(dlg);
    $('eqClose').onclick = () => { if (!running) dlg.close(); };
    $('eqStop').onclick = () => { stopReq = true; $('eqMsg').textContent = '⏳ កំពុងបញ្ឈប់ក្រោយជំហាននេះ...'; };
    return dlg;
  };

  const renderRows = story => {
    const eps = listStoryEpisodes(story);
    const box = $('eqList');
    box.replaceChildren(...eps.map(ep => {
      const label = ep === 0 ? `${story.title?.km || 'រឿង'} (ទាំងមូល)` : `${story.title?.km || 'រឿង'} · វគ្គ ${kmNum(ep)}`;
      const cb = el('input', { type: 'checkbox', checked: true });
      cb.dataset.ep = String(ep);
      const stLbl = el('small', { textContent: '⏳ រង់ចាំ', style: 'margin-left:auto;color:#cbd5e1;' });
      const row = el('label', {
        style: 'display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.06);cursor:pointer;',
      }, cb, el('span', { textContent: label, style: 'font-weight:600;' }), stLbl);
      row._cb = cb; row._st = stLbl; row._ep = ep; row._label = label;
      return row;
    }));
  };

  const runQueue = async () => {
    const story = studioHooks?.getStory?.();
    if (!story || running) return;
    const rows = [...$('eqList').children].filter(r => r._cb?.checked);
    if (!rows.length) { $('eqMsg').textContent = '⚠ សូមជ្រើសយ៉ាងតិច ១ វគ្គ!'; return; }
    const rm = $('eqRatioMode').value;
    const ratios = rm === 'both' ? ['9:16', '16:9'] : [rm];
    const lang = window.studio?.set?.lang || 'km';
    const narrator = window.studio?.set?.narrator || 'f';
    const subs = window.studio?.set?.subs || 'km';
    const music = window.studio?.set?.music ?? 0.8;
    const sfx = window.studio?.set?.sfx ?? 0.8;

    running = true; stopReq = false;
    $('eqStart').disabled = true; $('eqStop').disabled = false; $('eqClose').disabled = true;
    let doneCount = 0;

    try {
      for (const row of rows) {
        if (stopReq) break;
        const epStory = sliceStoryEpisode(story, row._ep);
        row._st.textContent = '🎙️ កំពុងបង្កើតសម្លេង...';
        row._st.style.color = '#fde68a';
        const v = await loadVoices(epStory, lang, narrator, (_k, a, b) => {
          row._st.textContent = `🎙️ ${kmNum(a)}/${kmNum(b)}`;
        }, () => stopReq, msg => {
          row._st.textContent = msg;
        });
        if (stopReq) break;
        if (v.failed?.length) {
          row._st.textContent = `⚠ ខ្វះសម្លេង ${kmNum(v.failed.length)}`;
          row._st.style.color = '#fb7185';
          continue;
        }
        const tl = compile(epStory, v.clips, { lang });
        row._st.textContent = '🎵 លាយភ្លេង...';
        const audio = await mixAudio(tl, v.clips, { music, sfx }, () => {});
        if (stopReq) break;

        for (const ratio of ratios) {
          if (stopReq) break;
          const rTag = ratio.replace(':', 'x');
          const base = `${row._label} ${rTag}`.replace(/[\\/:*?"<>|]+/g, ' ').trim();
          const rawQ = $('eqQuality')?.value || window.studio?.set?.exportQuality || '1080p';
          const quality = ['2160p', '1440p', '1080p', '1080p24', '720p', '720p24'].includes(rawQ) ? rawQ : '1080p';
          const eco = Boolean($('eqEco')?.checked);
          row._st.textContent = `🎬 ${ratio} ${quality}${eco ? ' Eco' : ''} (0%)`;
          const res = await exportMp4({
            tl, audio, ratio, subs, quality, eco,
            streamSave: { name: base, headers: getExportHeaders() },
            cancelled: () => stopReq,
            onProgress: (k, meta) => { row._st.textContent = `🎬 ${ratio} ${quality} (${Math.round(k * 100)}%${meta?.fps ? ` · ${meta.fps}fps` : ''})`; },
          });
          if (!res || stopReq) break;
          if (!res.streamed) {
            try {
              const r = await fetch(`/api/export/${encodeURIComponent(base)}`, { method: 'PUT', headers: getExportHeaders(), body: res });
              if (!r.ok) throw new Error('HTTP ' + r.status);
            } catch {
              downloadBlob(res, `${base}.mp4`);
            }
          }
          trimAllStageCaches(false);
        }
        if (rows.length > 1) {
          try { clearAudioClipCache(); } catch { /* ignore */ }
        }
        await new Promise(r => setTimeout(r, 25));
        if (!stopReq) {
          row._st.textContent = '✅ រួចរាល់';
          row._st.style.color = '#4ade80';
          doneCount++;
        }
      }
      $('eqMsg').textContent = stopReq
        ? `⏹ បានបញ្ឈប់ (រួច ${kmNum(doneCount)}/${kmNum(rows.length)})`
        : `✅ Export Queue រួចរាល់ (${kmNum(doneCount)}/${kmNum(rows.length)} វគ្គ)!`;
    } catch (e) {
      $('eqMsg').textContent = `⚠ ${e.message}`;
    } finally {
      running = false;
      $('eqStart').disabled = false; $('eqStop').disabled = true; $('eqClose').disabled = false;
    }
  };

  const open = () => {
    const story = studioHooks?.getStory?.();
    if (!story) return studioHooks?.notice?.('សូមបង្កើតរឿងសិន!');
    const d = ensureDlg();
    renderRows(story);
    const savedQ = window.studio?.set?.exportQuality;
    if ($('eqQuality')) $('eqQuality').value = ['2160p', '1440p', '1080p', '1080p24', '720p', '720p24'].includes(savedQ) ? savedQ : '1080p';
    if ($('eqEco')) $('eqEco').checked = Boolean(window.studio?.set?.exportEco);
    $('eqStart').onclick = runQueue;
    $('eqMsg').textContent = '';
    if (!d.open) d.showModal();
  };

  const btn = el('button', {
    id: 'exportQueueBtn', type: 'button', textContent: '📦 Queue',
    title: 'Multi-Episode Export Queue (Render វគ្គច្រើនបន្តបន្ទាប់ស្វ័យប្រវត្តិ)',
    onclick: open,
  });
  const expBtn = $('export');
  if (expBtn) expBtn.before(btn);
  else topActions.append(btn);
  if (window.studio) window.studio.exportQueue = { open };
}
