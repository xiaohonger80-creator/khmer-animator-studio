// Batch Export (Preset-Aware!):
// Follows active Brand Preset's `exportOutputs` (e.g. 9:16 MP4, 16:9 MP4, Cover PNG, .srt, Post Kit)
// Sequentially renders low-RAM directly into the active brand's isolated export folder!
import { exportMp4 } from './export.js';
import { srt } from './stage.js';
import { drawThumb, toJpeg, scopes, moments, thumbTimeline } from './thumb.js';
import {
  DEFAULT_EXPORT_OUTPUTS,
  getActiveBrandId,
  getActiveBrandPreset,
  onBrandPresetChange,
} from './brand-presets-ui.js';
import { renderCoverCanvas, pickBestCoverMoment, detectEpBadge } from './cover-picker-ui.js';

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

function resolveExportPlan() {
  const preset = getActiveBrandPreset();
  const out = { ...DEFAULT_EXPORT_OUTPUTS, ...(preset?.exportOutputs || {}) };
  const steps = [];
  if (out.mp4_16x9) steps.push('mp4_16x9');
  if (out.mp4_9x16) steps.push('mp4_9x16');
  if (out.cover_9x16) steps.push('cover_9x16');
  if (out.cover_16x9) steps.push('cover_16x9');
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
  if (out.cover_9x16 && out.cover_16x9) parts.push('Cover បញ្ឈរ/ផ្តេក');
  else if (out.cover_9x16) parts.push('Cover បញ្ឈរ');
  else if (out.cover_16x9) parts.push('Cover ផ្តេក');
  if (out.thumb_jpg) parts.push('Thumb');
  if (out.srt) parts.push('SRT');
  if (out.postkit) parts.push('PostKit');
  const tag = preset?.name ? `${preset.name}: ` : '';
  return `📦 Batch (${tag}${parts.join(' + ') || 'គ្មាន'})`;
}

export async function runBatchExport({ onStatus, cancelled }) {
  const st = window.studio;
  if (!st?.tl || !st?.audio) {
    throw new Error('សូមចុចចាក់រឿងដើម្បីបង្កើតសម្លេងឱ្យចប់សិន មុនពេល Batch Export!');
  }
  const { steps } = resolveExportPlan();
  if (!steps.length) {
    throw new Error('Preset នេះមិនទាន់បានជ្រើស Export Output ទេ — សូមបើក ⚙️ កំណត់ ក្នុង Brand Preset!');
  }

  const baseName = ($('exportName')?.value?.trim() || st.story?.title?.km || 'khmer-video').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const subs = st.set?.subs || 'km';
  const lang = st.set?.lang || 'km';
  const total = steps.length;
  let stepNo = 0;
  const results = [];

  const nextProg = frac => (stepNo - 1 + frac) / total;

  const bestCover = (steps.includes('cover_9x16') || steps.includes('cover_16x9')) ? pickBestCoverMoment(st.tl) : null;
  const coverTitle = st.story?.title?.km || st.story?.title?.en || baseName;
  const coverBadge = detectEpBadge(st.story);
  const renderCoverBlob = async ratio => {
    const cv = document.createElement('canvas');
    renderCoverCanvas(cv, st.tl, {
      t: bestCover.t,
      ratio,
      title: coverTitle,
      badge: coverBadge,
      badgeColor: 'gold',
      fullRes: true,
    });
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (!blob) throw new Error(`បង្កើត Cover ${ratio} PNG មិនបាន`);
    return blob;
  };

  for (const kind of steps) {
    if (cancelled()) return results;
    stepNo++;

    const rawQuality = $('exportQuality')?.value || st.set?.exportQuality || '1080p';
    const quality = rawQuality === '720p' ? '720p' : '1080p';

    if (kind === 'mp4_16x9') {
      const mp4Name = `${baseName} 16x9`;
      onStatus(`${stepNo}/${total} · កំពុង Export 16:9 MP4 ${quality} (0%)...`, nextProg(0.05));
      const r16 = await exportMp4({
        tl: st.tl, audio: st.audio, ratio: '16:9', subs, quality,
        streamSave: { name: mp4Name, headers: getExportHeaders() },
        cancelled,
        onProgress: k => onStatus(`${stepNo}/${total} · កំពុង Export 16:9 MP4 ${quality} (${Math.round(k * 100)}%)...`, nextProg(k)),
      });
      if (!r16 || cancelled()) return results;
      results.push(r16.streamed ? r16.name : (await putExport(mp4Name, r16)).name);
    } else if (kind === 'mp4_9x16') {
      const mp4Name = `${baseName} 9x16`;
      onStatus(`${stepNo}/${total} · កំពុង Export 9:16 MP4 ${quality} (0%)...`, nextProg(0.05));
      const r9 = await exportMp4({
        tl: st.tl, audio: st.audio, ratio: '9:16', subs, quality,
        streamSave: { name: mp4Name, headers: getExportHeaders() },
        cancelled,
        onProgress: k => onStatus(`${stepNo}/${total} · កំពុង Export 9:16 MP4 ${quality} (${Math.round(k * 100)}%)...`, nextProg(k)),
      });
      if (!r9 || cancelled()) return results;
      results.push(r9.streamed ? r9.name : (await putExport(mp4Name, r9)).name);
    } else if (kind === 'cover_9x16') {
      onStatus(`${stepNo}/${total} · កំពុងបង្កើត Cover បញ្ឈរ 9:16 (Auto)...`, nextProg(0.3));
      const c9Blob = await renderCoverBlob('9:16');
      results.push((await putExport(`${baseName} Cover 9x16`, c9Blob, 'png')).name);
    } else if (kind === 'cover_16x9') {
      onStatus(`${stepNo}/${total} · កំពុងបង្កើត Cover ផ្តេក 16:9 (Auto)...`, nextProg(0.3));
      const c16Blob = await renderCoverBlob('16:9');
      results.push((await putExport(`${baseName} Cover 16x9`, c16Blob, 'png')).name);
    } else if (kind === 'thumb_jpg') {
      onStatus(`${stepNo}/${total} · កំពុងបង្កើត Thumbnail JPG...`, nextProg(0.4));
      const thTl = thumbTimeline(st.story, lang);
      const sc = scopes(st.story, lang)[0];
      const pick = moments(thTl, sc.has, 1)[0];
      if (pick) {
        const cv = document.createElement('canvas');
        drawThumb(cv, thTl, { pick, title: sc.title, sub: sc.sub, ratio: st.set?.ratio || '9:16', lang });
        const jpg = await toJpeg(cv);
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
  if (!exportForm || !exportGo || $('kasBatchExportBtn')) return;
  installed = true;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'kasBatchExportBtn';
  btn.className = 'kas-batch-btn';
  const syncLabel = () => { btn.textContent = labelForPlan(); };
  syncLabel();
  btn.title = 'Batch Export ធ្វើតាម Brand Preset ដែលកំពុងជ្រើស (កំណត់ក្នុង ⚙️ កំណត់ របស់ Brand Preset)';
  onBrandPresetChange(syncLabel);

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
