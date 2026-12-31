// Batch Export (Preset-Aware!):
// Follows active Brand Preset's `exportOutputs` (e.g. 9:16 MP4, 16:9 MP4, Thumbnail JPG, .srt, Post Kit)
// Sequentially renders low-RAM directly into the active brand's isolated export folder!
import { exportMp4 } from './export.js';
import { srt } from './stage.js';
import { drawThumb, toJpeg, scopes, moments, thumbTimeline, clearThumbWorkCanvases } from './thumb.js';
import { trimAllStageCaches } from './perf-tabs.js';
import { cinemaConfig } from './cinema-config.js';
import {
  DEFAULT_EXPORT_OUTPUTS,
  normalizeExportOutputs,
  getActiveBrandId,
  getActiveBrandPreset,
  getActiveThumbConfig,
  saveBrandThumbSettings,
  onBrandPresetChange,
} from './brand-presets-ui.js';

const $ = id => document.getElementById(id);

function getExportHeaders(extra = {}) {
  let profile = 'chr_session';
  try {
    const isTab = sessionStorage.getItem('kas-export-scope-mode') === 'tab';
    const store = isTab ? sessionStorage : localStorage;
    const key = isTab ? 'kas-export-tab-id' : 'kas-export-profile-id';
    profile = store.getItem(key) || profile;
  } catch { /* ignore */ }
  return { 'X-KAS-Profile': profile, ...extra };
}

function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function putExport(name, blob, ext = '') {
  const qs = ext ? `?ext=${encodeURIComponent(ext)}` : '';
  const r = await fetch(`/api/export/${encodeURIComponent(name)}${qs}`, {
    method: 'PUT',
    headers: getExportHeaders(blob?.type ? { 'Content-Type': blob.type } : {}),
    body: blob,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  if (ext && ['png', 'jpg', 'jpeg', 'webp'].includes(ext.toLowerCase())) {
    const okRe = ext.toLowerCase() === 'jpg' || ext.toLowerCase() === 'jpeg' ? /\.jpe?g$/i : new RegExp(`\\.${ext}$`, 'i');
    if (!okRe.test(j.name || '')) {
      const safeName = `${name}.${ext.toLowerCase()}`;
      downloadBlob(blob, safeName);
      return { ...j, name: `${safeName} (Downloads)` };
    }
  }
  return j;
}

export function resolveExportPlan(presetOverride) {
  const preset = presetOverride !== undefined ? presetOverride : getActiveBrandPreset();
  const out = normalizeExportOutputs(preset?.exportOutputs, DEFAULT_EXPORT_OUTPUTS);
  const steps = [];
  if (out.mp4_16x9) steps.push('mp4_16x9');
  if (out.mp4_9x16) steps.push('mp4_9x16');
  if (out.thumb_jpg) steps.push('thumb_jpg');
  if (out.srt) steps.push('srt');
  if (out.postkit) steps.push('postkit');
  return { preset, out, steps };
}

function labelForPlan() {
  const { preset, out } = resolveExportPlan();
  const parts = [];
  if (out.mp4_16x9) parts.push('16:9');
  if (out.mp4_9x16) parts.push('9:16');
  if (out.thumb_jpg) parts.push('Thumb');
  if (out.srt) parts.push('SRT');
  if (out.postkit) parts.push('PostKit');
  const tag = preset?.name ? `${preset.name}: ` : '';
  return `📦 Batch (${tag}${parts.join(' + ') || 'គ្មាន'})`;
}

const STYLE_LABEL = { classic: 'Classic', vs: 'VS Split', closeup: 'Close-Up' };

function summarizeThumbConfig(cfg, story) {
  const ratio = !cfg.ratio || cfg.ratio === 'auto'
    ? `តាមវីដេអូ (${window.studio?.set?.ratio || '16:9'})`
    : cfg.ratio;
  const style = STYLE_LABEL[cfg.style] || cfg.style || 'Classic';
  const customForStory = Boolean(story?.id && cfg.storyId === story.id);
  const extra = customForStory
    ? `✓ បានកំណត់ផ្ទាល់ខ្លួន (${cfg.scopeKey === 'all' ? 'រឿងទាំងមូល' : cfg.scopeKey}${cfg.flip ? ' · Flip' : ''})`
    : 'Auto រើសឈុតល្អបំផុត';
  return `${ratio} · ${style} · ${extra}`;
}

export async function runBatchExport({ onStatus, cancelled }) {
  const st = window.studio;
  if (!st?.tl || !st?.audio) {
    throw new Error('សូមចុចចាក់រឿងដើម្បីបង្កើតសម្លេងឱ្យចប់សិន មុនពេល Batch Export!');
  }
  const { steps } = resolveExportPlan();
  if (!steps.length) {
    throw new Error('Preset នេះមិនទាន់បានជ្រើស Export Output ទេ — សូមបើក ⚙️ កំណត់ ក្នុង Brand Preset ឬបើក Thumbnail JPG!');
  }

  const baseName = ($('exportName')?.value?.trim() || st.story?.title?.km || 'khmer-video').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const subs = st.set?.subs || 'km';
  const lang = st.set?.lang || 'km';
  const total = steps.length;
  let stepNo = 0;
  const results = [];

  const nextProg = frac => (stepNo - 1 + frac) / total;

  for (const kind of steps) {
    if (cancelled()) return results;
    stepNo++;

    const rawQuality = $('exportQuality')?.value || st.set?.exportQuality || '1080p';
    const quality = ['2160p', '1440p', '1080p', '1080p24', '720p', '720p24'].includes(rawQuality) ? rawQuality : '1080p';
    const eco = Boolean($('exportEco')?.checked || st.set?.exportEco);

    if (kind === 'mp4_16x9') {
      trimAllStageCaches(false);
      const mp4Name = `${baseName} 16x9`;
      onStatus(`${stepNo}/${total} · កំពុង Export 16:9 MP4 ${quality}${eco ? ' Eco' : ''} (0%)...`, nextProg(0.05));
      const r16 = await exportMp4({
        tl: st.tl, audio: st.audio, ratio: '16:9', subs, quality, eco,
        streamSave: { name: mp4Name, headers: getExportHeaders() },
        cancelled,
        onProgress: k => onStatus(`${stepNo}/${total} · កំពុង Export 16:9 MP4 ${quality} (${Math.round(k * 100)}%)...`, nextProg(k)),
      });
      if (!r16 || cancelled()) return results;
      results.push(r16.streamed ? r16.name : (await putExport(mp4Name, r16)).name);
      trimAllStageCaches(false);
      await new Promise(r => setTimeout(r, eco ? 40 : 15));
    } else if (kind === 'mp4_9x16') {
      trimAllStageCaches(false);
      const mp4Name = `${baseName} 9x16`;
      onStatus(`${stepNo}/${total} · កំពុង Export 9:16 MP4 ${quality}${eco ? ' Eco' : ''} (0%)...`, nextProg(0.05));
      const r9 = await exportMp4({
        tl: st.tl, audio: st.audio, ratio: '9:16', subs, quality, eco,
        streamSave: { name: mp4Name, headers: getExportHeaders() },
        cancelled,
        onProgress: k => onStatus(`${stepNo}/${total} · កំពុង Export 9:16 MP4 ${quality} (${Math.round(k * 100)}%)...`, nextProg(k)),
      });
      if (!r9 || cancelled()) return results;
      results.push(r9.streamed ? r9.name : (await putExport(mp4Name, r9)).name);
      trimAllStageCaches(false);
      await new Promise(r => setTimeout(r, eco ? 40 : 15));
    } else if (kind === 'thumb_jpg') {
      onStatus(`${stepNo}/${total} · កំពុងបង្កើត Thumbnail JPG...`, nextProg(0.4));
      const cfg = getActiveThumbConfig();
      const thTl = thumbTimeline(st.story, lang);
      const allScopes = scopes(st.story, lang);
      const matchStory = Boolean(st.story?.id && cfg.storyId === st.story.id);
      const sc = (matchStory && allScopes.find(s => s.key === cfg.scopeKey)) || allScopes[0];
      const pickList = moments(thTl, sc.has, 8);
      const pick = (matchStory && pickList.find(m => m.id === cfg.pickId)) || pickList[0];
      if (pick) {
        const cv = document.createElement('canvas');
        const thumbRatio = cfg.ratio && cfg.ratio !== 'auto' ? cfg.ratio : (st.set?.ratio || '9:16');
        drawThumb(cv, thTl, {
          pick,
          title: matchStory && cfg.title ? cfg.title : sc.title,
          sub: matchStory ? cfg.sub : sc.sub,
          ep: matchStory ? cfg.ep : sc.ep,
          part: matchStory ? cfg.part : sc.part,
          flip: Boolean(cfg.flip),
          ratio: thumbRatio,
          thumbStyle: cfg.style || cinemaConfig?.thumbStyle || 'classic',
          lang,
        });
        const jpg = await toJpeg(cv);
        cv.width = 0; cv.height = 0;
        clearThumbWorkCanvases();
        results.push((await putExport(`${baseName} thumb`, jpg, 'jpg')).name);
      }
    } else if (kind === 'srt') {
      onStatus(`${stepNo}/${total} · កំពុងរក្សាទុក Captions (.srt)...`, nextProg(0.5));
      const sLang = subs === 'en' ? 'en' : 'km';
      const srtBlob = new Blob([srt(st.tl, sLang)], { type: 'text/plain;charset=utf-8' });
      results.push((await putExport(`${baseName}.${sLang}`, srtBlob, 'srt')).name);
    } else if (kind === 'postkit') {
      onStatus(`${stepNo}/${total} · កំពុងបង្កើត Post Kit / Captions (.txt)...`, nextProg(0.5));
      try {
        const r = await fetch('/api/post-kit/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            story: st.story,
            titleKm: st.story?.title?.km || baseName,
            titleEn: st.story?.title?.en || '',
            brandId: getActiveBrandId(),
            platform: 'FB',
          }),
        });
        const j = await r.json();
        const k = j.kit;
        if (k) {
          const text = `${k.title}\n\n${k.description}\n\n${k.hashtags}\n\n--- Pinned Comment ---\n${k.pinnedComment}\n`;
          results.push((await putExport(`${baseName}-post-kit`, new Blob([text], { type: 'text/plain;charset=utf-8' }), 'txt')).name);
        }
      } catch (e) {
        console.warn('[batch-export:postkit]', e?.message || e);
      }
    }
  }

  onStatus(`✅ រួចរាល់! បានរក្សាទុក ${results.length} ឯកសារ`, 1);
  return results;
}

let installed = false;
export function initBatchExport() {
  if (installed || typeof document === 'undefined') return;
  const exportForm = $('exportForm');
  const exportGo = $('exportGo');
  const exportBox = $('exportBox');
  if (!exportForm || !exportGo || $('kasBatchExportBtn')) return;
  installed = true;

  // Outside Thumbnail JPG control panel right inside Export modal (saves directly to Batch!)
  const thumbPanel = document.createElement('div');
  thumbPanel.id = 'kasExpThumbBox';
  thumbPanel.className = 'kas-exp-thumb-box';
  thumbPanel.innerHTML = `
    <div class="kas-exp-thumb-top">
      <label class="kas-exp-thumb-chk">
        <input type="checkbox" id="kasExpThumbOn">
        <span>🖼️ Thumbnail JPG (រួមបញ្ចូលក្នុង Batch)</span>
      </label>
      <button type="button" id="kasExpThumbCfg" class="kas-cg-btn-sm">⚙️ កំណត់ Thumbnail</button>
    </div>
    <div class="kas-exp-thumb-row">
      <label class="kas-exp-thumb-ratio-lbl">ទំហំ
        <select id="kasExpThumbRatio" class="kas-exp-thumb-select">
          <option value="auto">តាមវីដេអូ</option>
          <option value="16:9">16:9</option>
          <option value="9:16">9:16</option>
          <option value="1:1">1:1</option>
        </select>
      </label>
      <small id="kasExpThumbMeta" class="kas-exp-thumb-meta"></small>
    </div>
  `;
  const exportMsg = $('exportMsg');
  if (exportMsg) exportMsg.before(thumbPanel);
  else exportForm.append(thumbPanel);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'kasBatchExportBtn';
  btn.className = 'kas-batch-btn';
  const syncThumbBox = () => {
    const { out } = resolveExportPlan();
    const cfg = getActiveThumbConfig();
    const chk = $('kasExpThumbOn');
    const sel = $('kasExpThumbRatio');
    const meta = $('kasExpThumbMeta');
    if (chk) chk.checked = Boolean(out.thumb_jpg);
    if (sel) sel.value = cfg.ratio || 'auto';
    if (meta) meta.textContent = out.thumb_jpg ? summarizeThumbConfig(cfg, window.studio?.story) : 'បានបិទពី Batch';
  };
  const syncLabel = () => {
    btn.textContent = labelForPlan();
    syncThumbBox();
  };
  syncLabel();
  btn.title = 'Batch Export ធ្វើតាម Brand Preset និងការកំណត់ Thumbnail JPG ពីខាងក្រៅ';
  onBrandPresetChange(syncLabel);
  window.addEventListener('kas-thumb-batch-updated', syncLabel);

  $('kasExpThumbOn').onchange = async e => {
    const r = await saveBrandThumbSettings({ enabled: e.target.checked });
    syncLabel();
    if ($('exportMsg')) {
      $('exportMsg').textContent = r.ok
        ? (e.target.checked ? '✓ បានបន្ថែម Thumbnail JPG ទៅ Batch!' : '✓ បានដក Thumbnail JPG ចេញពី Batch!')
        : `⚠ បានរក្សាទុកបណ្តោះអាសន្ន (${r.error || 'offline'})`;
    }
  };
  $('kasExpThumbRatio').onchange = async e => {
    const r = await saveBrandThumbSettings({ thumbConfig: { ratio: e.target.value } });
    syncLabel();
    if ($('exportMsg') && r.ok) {
      $('exportMsg').textContent = `✓ បានរក្សាទុកទំហំ Thumbnail (${e.target.value === 'auto' ? 'តាមវីដេអូ' : e.target.value}) ទៅ Batch!`;
    }
  };
  $('kasExpThumbCfg').onclick = () => {
    if (window.studio?.openThumbModal) window.studio.openThumbModal();
    else $('thumb')?.click();
  };

  if (exportBox && typeof MutationObserver === 'function') {
    new MutationObserver(() => {
      if (exportBox.open) syncLabel();
    }).observe(exportBox, { attributes: true, attributeFilter: ['open'] });
  }

  const statusWrap = document.createElement('div');
  statusWrap.id = 'kasBatchStatus';
  statusWrap.className = 'kas-batch-status';
  statusWrap.hidden = true;
  statusWrap.innerHTML = `<p id="kasBatchText" style="margin:0 0 4px;font-size:12px"></p><div class="bar"><i id="kasBatchBar"></i></div><button type="button" id="kasBatchCancel" class="kas-cg-btn-sm" style="margin-top:6px">បោះបង់</button>`;

  const row = exportGo.parentElement;
  if (row) {
    row.after(statusWrap);
    row.append(btn);
  } else {
    exportForm.append(btn, statusWrap);
  }

  let stop = false;
  $('kasBatchCancel').onclick = () => { stop = true; };

  btn.onclick = async () => {
    stop = false;
    btn.disabled = true;
    exportGo.disabled = true;
    statusWrap.hidden = false;
    try {
      const files = await runBatchExport({
        cancelled: () => stop,
        onStatus: (txt, p) => {
          $('kasBatchText').textContent = txt;
          $('kasBatchBar').style.width = `${Math.round((p || 0) * 100)}%`;
        },
      });
      if (files.length && !stop) {
        $('exportMsg').textContent = `✅ Batch Export រួចរាល់ (${files.length} ឯកសារ)៖ ${files.join(', ')}`;
      } else if (stop) {
        $('exportMsg').textContent = '⏹ បានបោះបង់ Batch Export';
      }
    } catch (e) {
      $('exportMsg').textContent = `⚠ Batch Export មានបញ្ហា៖ ${e?.message || e}`;
    } finally {
      btn.disabled = false;
      exportGo.disabled = false;
    }
  };
}
