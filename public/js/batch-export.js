// Batch Multi-Format Export (#22 + Auto Vertical/Horizontal Covers):
// 1 click exports sequentially (low RAM!): 16:9 MP4 + 9:16 MP4 + Cover 9:16 PNG + Cover 16:9 PNG + Thumbnail JPG + .srt + Post Kit .txt
// directly into the active brand's isolated export folder!
import { exportMp4 } from './export.js';
import { srt } from './stage.js';
import { drawThumb, toJpeg, scopes, moments, thumbTimeline } from './thumb.js';
import { getActiveBrandId } from './brand-presets-ui.js';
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

async function putExport(name, blob, ext = '') {
  const qs = ext ? `?ext=${encodeURIComponent(ext)}` : '';
  const r = await fetch(`/api/export/${encodeURIComponent(name)}${qs}`, {
    method: 'PUT',
    headers: getExportHeaders(),
    body: blob,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}

export async function runBatchExport({ onStatus, cancelled }) {
  const st = window.studio;
  if (!st?.tl || !st?.audio) {
    throw new Error('សូមចុចចាក់រឿងដើម្បីបង្កើតសម្លេងឱ្យចប់សិន មុនពេល Batch Export!');
  }
  const baseName = ($('exportName')?.value?.trim() || st.story?.title?.km || 'khmer-video').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const subs = st.set?.subs || 'km';
  const lang = st.set?.lang || 'km';
  const results = [];

  // 1. 16:9 Full HD MP4
  onStatus('1/7 · កំពុង Export 16:9 MP4 (0%)...', 0.05);
  const b16 = await exportMp4({
    tl: st.tl, audio: st.audio, ratio: '16:9', subs, cancelled,
    onProgress: k => onStatus(`1/7 · កំពុង Export 16:9 MP4 (${Math.round(k * 100)}%)...`, k * 0.36),
  });
  if (!b16 || cancelled()) return results;
  results.push((await putExport(`${baseName} 16x9`, b16)).name);

  // 2. 9:16 Vertical Full HD MP4
  onStatus('2/7 · កំពុង Export 9:16 MP4 (0%)...', 0.38);
  const b9 = await exportMp4({
    tl: st.tl, audio: st.audio, ratio: '9:16', subs, cancelled,
    onProgress: k => onStatus(`2/7 · កំពុង Export 9:16 MP4 (${Math.round(k * 100)}%)...`, 0.38 + k * 0.36),
  });
  if (!b9 || cancelled()) return results;
  results.push((await putExport(`${baseName} 9x16`, b9)).name);

  // Auto-select the most visually attractive & engaging moment for both Covers
  const bestCover = pickBestCoverMoment(st.tl);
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

  // 3. Vertical Cover 9:16 PNG (Auto attractive frame)
  onStatus('3/7 · កំពុងបង្កើត Cover បញ្ឈរ 9:16 (Auto)...', 0.77);
  const c9Blob = await renderCoverBlob('9:16');
  results.push((await putExport(`${baseName} Cover 9x16`, c9Blob, 'png')).name);
  if (cancelled()) return results;

  // 4. Horizontal Cover 16:9 PNG (Auto attractive frame)
  onStatus('4/7 · កំពុងបង្កើត Cover ផ្តេក 16:9 (Auto)...', 0.83);
  const c16Blob = await renderCoverBlob('16:9');
  results.push((await putExport(`${baseName} Cover 16x9`, c16Blob, 'png')).name);
  if (cancelled()) return results;

  // 5. Thumbnail JPG (matching active Thumbnail Style!)
  onStatus('5/7 · កំពុងបង្កើត Thumbnail JPG...', 0.88);
  const thTl = thumbTimeline(st.story, lang);
  const sc = scopes(st.story, lang)[0];
  const pick = moments(thTl, sc.has, 1)[0];
  if (pick) {
    const cv = document.createElement('canvas');
    drawThumb(cv, thTl, { pick, title: sc.title, sub: sc.sub, ratio: st.set?.ratio || '16:9', lang });
    const jpg = await toJpeg(cv);
    results.push((await putExport(`${baseName} thumb`, jpg, 'jpg')).name);
  }
  if (cancelled()) return results;

  // 6. Subtitles .srt
  onStatus('6/7 · កំពុងរក្សាទុក .srt...', 0.93);
  const sLang = subs === 'en' ? 'en' : 'km';
  const srtBlob = new Blob([srt(st.tl, sLang)], { type: 'text/plain;charset=utf-8' });
  results.push((await putExport(`${baseName}.${sLang}`, srtBlob, 'srt')).name);

  // 7. Post Kit .txt (Title, Description, Hashtags, Pinned Comment)
  onStatus('7/7 · កំពុងបង្កើត Post Kit (.txt)...', 0.97);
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
  btn.textContent = '📦 Batch (16:9 + 9:16 + Cover បញ្ឈរ/ផ្តេក + Thumb + SRT + PostKit)';
  btn.title = 'ចុចម្តង ផលិតទាំងវីដេអូ 16:9, 9:16, Cover បញ្ឈរ 9:16 & ផ្តេក 16:9 (Auto កន្លែងទាក់ទាញ), Thumbnail, .srt និង Post Kit ក្នុង Folder តែមួយ';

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
