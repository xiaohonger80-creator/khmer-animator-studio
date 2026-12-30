// Studio Pro Tools — Additive panel for:
//   #1 Per-Beat Voice Audition & Emotion/Rate/Pitch Override
//   #6 Quick Custom Pronunciation Dictionary (+ live normalize preview)
//   #7 Voice Cache Inspector & 1-Click Cleanup
//   #8 Project Export / Import (.kas.json)
//   #10 Pre-Export Audio QC & LUFS Meter
import { EMOTION_LIST, funnySettings, saveFunnySettings } from './funny-emotion-audio.js';
import { analyzeRetentionQc } from './retention-qc.js';

const TUNE_LS_KEY = 'kas-beat-tune-v1';

function loadBeatTunes() {
  try { return JSON.parse(localStorage.getItem(TUNE_LS_KEY)) || {}; } catch { return {}; }
}
function saveBeatTunes(obj) {
  try { localStorage.setItem(TUNE_LS_KEY, JSON.stringify(obj)); } catch { /* ignore */ }
}

export function getBeatTune(beatId) {
  const all = loadBeatTunes();
  return all[beatId] || { rateOffset: 0, pitchOffset: 0 };
}

export function setBeatTune(beatId, tune) {
  const all = loadBeatTunes();
  if (!tune || (!tune.rateOffset && !tune.pitchOffset)) delete all[beatId];
  else all[beatId] = { rateOffset: Number(tune.rateOffset) || 0, pitchOffset: Number(tune.pitchOffset) || 0 };
  saveBeatTunes(all);
}

// Compute peak, RMS, clipping count & estimated integrated loudness (approx LUFS) on an AudioBuffer or VirtualAudioTrack
export function analyzeAudioBufferQc(audioBuf, tl = null) {
  if (!audioBuf || !audioBuf.length) {
    return { ok: false, error: 'មិនទាន់មាន Audio — សូមចុចចាក់រឿងដើម្បី Generate សម្លេងជាមុនសិន!' };
  }
  let peak = 0, sumSq = 0, clips = 0, count = 0;
  if (audioBuf.isVirtualAudio && typeof audioBuf.renderRange === 'function') {
    const sr = audioBuf.sampleRate || 48000;
    const winN = Math.min(sr, audioBuf.length);
    const windows = Math.min(12, Math.max(1, Math.floor(audioBuf.length / winN)));
    const wL = new Float32Array(winN), wR = new Float32Array(winN);
    for (let w = 0; w < windows; w++) {
      const s0 = Math.floor((w / Math.max(1, windows)) * Math.max(0, audioBuf.length - winN));
      audioBuf.renderRange(s0, winN, wL, wR);
      for (let i = 0; i < winN; i += 4) {
        const l = Math.abs(wL[i]), r = Math.abs(wR[i]), m = Math.max(l, r);
        if (m > peak) peak = m;
        if (m >= 0.99) clips++;
        sumSq += (l * l + r * r) * 0.5;
        count++;
      }
    }
  } else {
    const ch0 = audioBuf.getChannelData(0);
    const ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : ch0;
    const step = Math.max(1, Math.floor(ch0.length / 250000));
    for (let i = 0; i < ch0.length; i += step) {
      const l = Math.abs(ch0[i]);
      const r = Math.abs(ch1[i]);
      const m = Math.max(l, r);
      if (m > peak) peak = m;
      if (m >= 0.99) clips++;
      sumSq += (l * l + r * r) * 0.5;
      count++;
    }
  }
  const rms = Math.sqrt(sumSq / Math.max(1, count));
  const peakDb = peak > 0 ? 20 * Math.log10(peak) : -99;
  const rmsDb = rms > 0 ? 20 * Math.log10(rms) : -99;
  const approxLufs = Math.max(-70, Math.min(0, rmsDb - 0.691));
  const beats = (tl?.beats || []).filter(b => b.who !== '-');
  const unvoiced = beats.filter(b => !b.clip).length;
  const retQc = tl ? analyzeRetentionQc(tl, true) : null;
  const targetDiff = approxLufs - (-14);
  return {
    ok: true,
    durationSec: Number(audioBuf.duration.toFixed(1)),
    peakDb: Number(peakDb.toFixed(1)),
    rmsDb: Number(rmsDb.toFixed(1)),
    approxLufs: Number(approxLufs.toFixed(1)),
    targetDiff: Number(targetDiff.toFixed(1)),
    clips,
    totalBeats: beats.length,
    unvoiced,
    retScore: retQc?.score ?? null,
    retGrade: retQc?.grade ?? '',
    checks: retQc?.checks || [],
  };
}

// Softly normalize a stereo AudioBuffer or VirtualAudioTrack toward target LUFS (-14 LUFS for YouTube/TikTok/Reels) with peak limiting
export function normalizeAudioBufferLufs(audioBuf, targetLufs = -14) {
  if (!audioBuf || !audioBuf.length) return { ok: false, gainDb: 0 };
  const qc = analyzeAudioBufferQc(audioBuf);
  if (!qc.ok || qc.approxLufs <= -65) return { ok: false, gainDb: 0 };
  const diffDb = Math.max(-12, Math.min(12, targetLufs - qc.approxLufs));
  const gain = Math.pow(10, diffDb / 20);
  if (audioBuf.isVirtualAudio) {
    audioBuf.gainScale = Math.max(0.2, Math.min(4, (Number(audioBuf.gainScale) || 1) * gain));
    return { ok: true, gainDb: Number(diffDb.toFixed(1)) };
  }
  const ceil = 0.94;
  for (let ch = 0; ch < audioBuf.numberOfChannels; ch++) {
    const data = audioBuf.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      let v = data[i] * gain;
      if (v > ceil) v = ceil;
      else if (v < -ceil) v = -ceil;
      data[i] = v;
    }
  }
  return { ok: true, gainDb: Number(diffDb.toFixed(1)) };
}

let previewAudio = null;

function ensureStyles() {
  if (document.getElementById('kasProToolsStyles')) return;
  const s = document.createElement('style');
  s.id = 'kasProToolsStyles';
  s.textContent = `
    #kasProFab {
      position: fixed; right: 16px; bottom: 16px; z-index: 950;
      border: 1px solid rgba(255,214,68,.55); border-radius: 999px;
      background: linear-gradient(135deg,#1d2438,#2b1f47); color: #ffe97a;
      font-weight: 700; font-size: 13px; padding: 9px 14px; cursor: pointer;
      box-shadow: 0 6px 20px rgba(0,0,0,.45); font-family: inherit;
    }
    #kasProFab:hover { filter: brightness(1.12); transform: translateY(-1px); }
    #kasProModal {
      position: fixed; inset: 0; z-index: 1200; background: rgba(7,10,18,.72);
      display: none; align-items: center; justify-content: center; padding: 14px;
    }
    #kasProModal.open { display: flex; }
    .kas-pro-card {
      width: min(760px, 96vw); max-height: 88vh; overflow: hidden;
      background: #141926; color: #eef2ff; border: 1px solid #303a56;
      border-radius: 16px; box-shadow: 0 18px 48px rgba(0,0,0,.6);
      display: flex; flex-direction: column;
    }
    .kas-pro-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 16px; border-bottom: 1px solid #26304a;
    }
    .kas-pro-head h3 { margin: 0; font-size: 15px; color: #ffe97a; }
    .kas-pro-close {
      background: transparent; color: #cbd5e1; border: 1px solid #334155;
      border-radius: 8px; padding: 4px 10px; cursor: pointer; font-size: 13px;
    }
    .kas-pro-tabs {
      display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 16px;
      border-bottom: 1px solid #26304a; background: #101420;
    }
    .kas-pro-tab {
      background: #1c2438; color: #cbd5e1; border: 1px solid #2e3b5c;
      border-radius: 8px; padding: 6px 11px; font-size: 12.5px; cursor: pointer;
    }
    .kas-pro-tab.active { background: #3b2d66; color: #ffe97a; border-color: #ffe97a; }
    .kas-pro-body { padding: 14px 16px; overflow-y: auto; font-size: 13px; }
    .kas-pro-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 10px; }
    .kas-pro-input, .kas-pro-select {
      background: #0d121d; color: #f8fafc; border: 1px solid #334155;
      border-radius: 8px; padding: 7px 10px; font-size: 13px; font-family: inherit;
    }
    .kas-pro-btn {
      background: #2563eb; color: #fff; border: 0; border-radius: 8px;
      padding: 7px 12px; font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .kas-pro-btn.warn { background: #d97706; }
    .kas-pro-btn.danger { background: #dc2626; }
    .kas-pro-btn.ok { background: #059669; }
    .kas-pro-btn.ghost { background: #1e293b; border: 1px solid #334155; }
    .kas-pro-msg { font-size: 12px; color: #93c5fd; margin-top: 6px; min-height: 18px; }
    .kas-pro-box {
      background: #0f1421; border: 1px solid #26304a; border-radius: 10px;
      padding: 10px 12px; margin-top: 8px;
    }
    .kas-pro-dict-item {
      display: flex; justify-content: space-between; align-items: center;
      padding: 5px 0; border-bottom: 1px dashed #24304a;
    }
  `;
  document.head.appendChild(s);
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function initStudioProTools() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('kasProFab')) return;
  ensureStyles();

  const fab = document.createElement('button');
  fab.id = 'kasProFab';
  fab.type = 'button';
  fab.title = 'Studio Pro Tools (Audition, Dict, Cache, Project Backup, Audio QC)';
  fab.textContent = '⚡ Pro Tools';
  document.body.appendChild(fab);

  const modal = document.createElement('div');
  modal.id = 'kasProModal';
  modal.innerHTML = `
    <div class="kas-pro-card" role="dialog" aria-label="Studio Pro Tools">
      <div class="kas-pro-head">
        <h3>⚡ Studio Pro Tools</h3>
        <button type="button" class="kas-pro-close" id="kasProClose">✕ បិទ</button>
      </div>
      <div class="kas-pro-tabs">
        <button type="button" class="kas-pro-tab active" data-tab="audition">🎙️ ស្តាប់/កែ Tune</button>
        <button type="button" class="kas-pro-tab" data-tab="dict">📖 កែការអានពាក្យ</button>
        <button type="button" class="kas-pro-tab" data-tab="cache">🧹 Voice Cache</button>
        <button type="button" class="kas-pro-tab" data-tab="project">💾 Project Backup</button>
        <button type="button" class="kas-pro-tab" data-tab="qc">✅ Audio QC</button>
        <button type="button" class="kas-pro-tab" data-tab="health">🩺 Health & Update</button>
      </div>
      <div class="kas-pro-body" id="kasProBody"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const body = modal.querySelector('#kasProBody');
  let activeTab = 'audition';

  const setTab = tab => {
    activeTab = tab;
    modal.querySelectorAll('.kas-pro-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    render();
  };

  async function renderAudition() {
    const story = window.studio?.story;
    const beats = [];
    for (const sc of story?.scenes || []) {
      for (const b of sc.beats || []) {
        if (b.who !== '-' && (b.km || b.en)) beats.push({ b, sc });
      }
    }
    if (!beats.length) {
      body.innerHTML = '<div class="kas-pro-box">មិនទាន់មានប្រយោគក្នុងរឿងទេ។ សូមបើក ឬបង្កើតរឿងជាមុនសិន!</div>';
      return;
    }
    const opts = beats.map(({ b }, i) => {
      const txt = String(b.km || b.en || '').slice(0, 56);
      const ov = funnySettings.overrides?.[b.id];
      return `<option value="${escapeHtml(b.id)}">#${i + 1} [${escapeHtml(b.who)}] ${ov ? '★' : ''} ${escapeHtml(txt)}</option>`;
    }).join('');
    const emoOpts = [
      '<option value="">(Auto តាមសញ្ញា & អត្ថន័យ)</option>',
      '<option value="none">(ធម្មតា / Neutral)</option>',
      ...EMOTION_LIST.map(e => `<option value="${e.key}">${e.icon} ${e.km} (${e.en})</option>`),
    ].join('');

    body.innerHTML = `
      <div class="kas-pro-row">
        <label>ជ្រើសប្រយោគ:</label>
        <select id="kpBeatSel" class="kas-pro-select" style="flex:1;min-width:220px;">${opts}</select>
      </div>
      <div id="kpBeatText" class="kas-pro-box" style="margin-bottom:10px;line-height:1.6;"></div>
      <div class="kas-pro-row">
        <label>អារម្មណ៍ / Tune:</label>
        <select id="kpEmoSel" class="kas-pro-select">${emoOpts}</select>
      </div>
      <div class="kas-pro-row">
        <label>ល្បឿន Rate: <strong id="kpRateVal">0%</strong></label>
        <input id="kpRate" type="range" min="-20" max="20" step="1" value="0" style="flex:1;">
      </div>
      <div class="kas-pro-row">
        <label>កម្ពស់ Pitch: <strong id="kpPitchVal">0Hz</strong></label>
        <input id="kpPitch" type="range" min="-18" max="18" step="1" value="0" style="flex:1;">
      </div>
      <div class="kas-pro-row">
        <button type="button" class="kas-pro-btn ok" id="kpPlay">▶ ស្តាប់សាក (Preview)</button>
        <button type="button" class="kas-pro-btn" id="kpSave">💾 រក្សាទុក Tune</button>
        <button type="button" class="kas-pro-btn ghost" id="kpReset">↺ Reset Auto</button>
      </div>
      <div class="kas-pro-msg" id="kpMsg"></div>
    `;

    const sel = body.querySelector('#kpBeatSel');
    const emoSel = body.querySelector('#kpEmoSel');
    const rateIn = body.querySelector('#kpRate');
    const pitchIn = body.querySelector('#kpPitch');
    const msg = body.querySelector('#kpMsg');

    const syncBeat = () => {
      const hit = beats.find(x => x.b.id === sel.value);
      if (!hit) return;
      body.querySelector('#kpBeatText').textContent = hit.b.km || hit.b.en || '';
      emoSel.value = funnySettings.overrides?.[hit.b.id] || '';
      const t = getBeatTune(hit.b.id);
      rateIn.value = String(t.rateOffset || 0);
      pitchIn.value = String(t.pitchOffset || 0);
      body.querySelector('#kpRateVal').textContent = `${t.rateOffset >= 0 ? '+' : ''}${t.rateOffset}%`;
      body.querySelector('#kpPitchVal').textContent = `${t.pitchOffset >= 0 ? '+' : ''}${t.pitchOffset}Hz`;
    };
    sel.onchange = syncBeat;
    rateIn.oninput = () => { const v = Number(rateIn.value); body.querySelector('#kpRateVal').textContent = `${v >= 0 ? '+' : ''}${v}%`; };
    pitchIn.oninput = () => { const v = Number(pitchIn.value); body.querySelector('#kpPitchVal').textContent = `${v >= 0 ? '+' : ''}${v}Hz`; };
    syncBeat();

    body.querySelector('#kpSave').onclick = () => {
      const id = sel.value;
      if (!emoSel.value) delete funnySettings.overrides[id];
      else funnySettings.overrides[id] = emoSel.value;
      saveFunnySettings();
      setBeatTune(id, { rateOffset: Number(rateIn.value), pitchOffset: Number(pitchIn.value) });
      msg.textContent = '✓ បានរក្សាទុក Tune សម្រាប់ប្រយោគនេះរួចរាល់!';
    };
    body.querySelector('#kpReset').onclick = () => {
      const id = sel.value;
      delete funnySettings.overrides[id];
      saveFunnySettings();
      setBeatTune(id, null);
      syncBeat();
      msg.textContent = '↺ បានប្តូរត្រឡប់ទៅ Auto វិញ!';
    };
    body.querySelector('#kpPlay').onclick = async () => {
      const hit = beats.find(x => x.b.id === sel.value);
      if (!hit) return;
      const text = hit.b.km || hit.b.en || '';
      msg.textContent = '⏳ កំពុងបង្កើតសម្លេង Preview...';
      try {
        const isNarrator = hit.b.who === 'n';
        const r = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voice: isNarrator ? (story?.narrator === 'm' ? 'Charon' : 'Aoede') : 'Puck',
            isNarrator,
            provider: 'unlimited',
            stylePrompt: emoSel.value && emoSel.value !== 'none' ? emoSel.value : '',
            rateOffset: Number(rateIn.value),
            pitchOffset: Number(pitchIn.value),
            useCache: false,
          }),
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        if (previewAudio) { previewAudio.pause(); }
        previewAudio = new Audio(url);
        await previewAudio.play();
        msg.textContent = `▶ កំពុងចាក់ (${r.headers.get('X-TTS-Engine') || 'TTS'})`;
      } catch (e) {
        msg.textContent = `⚠ បរាជ័យ៖ ${e.message}`;
      }
    };
  }

  async function renderDict() {
    body.innerHTML = `
      <div class="kas-pro-row">
        <input id="kpDictW" class="kas-pro-input" placeholder="ពាក្យដើម (ឧ. ChatGPT)" style="flex:1;min-width:140px;">
        <input id="kpDictS" class="kas-pro-input" placeholder="ឱ្យអានថា (ឧ. ឆាតជីភីធី)" style="flex:1;min-width:140px;">
        <button type="button" class="kas-pro-btn ok" id="kpDictAdd">+ បន្ថែម</button>
      </div>
      <div class="kas-pro-row">
        <input id="kpNormIn" class="kas-pro-input" placeholder="សាកមើលការអានប្រយោគ..." style="flex:1;">
        <button type="button" class="kas-pro-btn ghost" id="kpNormBtn">🔍 Preview</button>
      </div>
      <div id="kpNormOut" class="kas-pro-msg"></div>
      <div id="kpDictList" class="kas-pro-box">កំពុងផ្ទុក...</div>
    `;
    const loadList = async () => {
      const r = await fetch('/api/gemini-tts/dict');
      const j = await r.json().catch(() => ({ entries: {} }));
      const entries = Object.entries(j.entries || {});
      const box = body.querySelector('#kpDictList');
      if (!entries.length) {
        box.innerHTML = '<span style="color:#94a3b8;">មិនទាន់មានពាក្យកែការអានទេ។</span>';
        return;
      }
      box.innerHTML = entries.map(([w, s]) => `
        <div class="kas-pro-dict-item">
          <span><strong>${escapeHtml(w)}</strong> → ${escapeHtml(s)}</span>
          <button type="button" class="kas-pro-btn danger" data-del="${escapeHtml(w)}" style="padding:3px 8px;font-size:11px;">លុប</button>
        </div>
      `).join('');
      box.querySelectorAll('[data-del]').forEach(btn => {
        btn.onclick = async () => {
          await fetch('/api/gemini-tts/dict', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deleteWord: btn.dataset.del }),
          });
          loadList();
        };
      });
    };
    body.querySelector('#kpDictAdd').onclick = async () => {
      const word = body.querySelector('#kpDictW').value.trim();
      const speakAs = body.querySelector('#kpDictS').value.trim();
      if (!word || !speakAs) return;
      await fetch('/api/gemini-tts/dict', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word, speakAs }),
      });
      body.querySelector('#kpDictW').value = '';
      body.querySelector('#kpDictS').value = '';
      loadList();
    };
    body.querySelector('#kpNormBtn').onclick = async () => {
      const text = body.querySelector('#kpNormIn').value.trim();
      if (!text) return;
      const r = await fetch('/api/gemini-tts/normalize-preview', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const j = await r.json().catch(() => ({}));
      body.querySelector('#kpNormOut').textContent = `→ ${j.normalized || text}`;
    };
    await loadList();
  }

  async function renderCache() {
    body.innerHTML = '<div class="kas-pro-box">កំពុងពិនិត្យទំហំ Cache...</div>';
    const r = await fetch('/api/gemini-tts/cache-info');
    const j = await r.json().catch(() => null);
    if (!j) {
      body.innerHTML = '<div class="kas-pro-box">មិនអាចអានព័ត៌មាន Cache បានទេ។</div>';
      return;
    }
    body.innerHTML = `
      <div class="kas-pro-box">
        <div>🧠 <strong>RAM Cache:</strong> ${j.ramMB} MB (${j.ramEntries} clips)</div>
        <div>💾 <strong>cache/tts-gemini:</strong> ${j.gemini.mb} MB (${j.gemini.files} files)</div>
        <div>📦 <strong>cache/tts (legacy):</strong> ${j.legacy.mb} MB (${j.legacy.files} files)</div>
        <div style="margin-top:6px;color:#ffe97a;"><strong>សរុប:</strong> ${j.totalMB} MB (${j.totalFiles} files)</div>
      </div>
      <div class="kas-pro-row" style="margin-top:10px;">
        <button type="button" class="kas-pro-btn warn" id="kpClrMain">🧹 សម្អាត TTS Cache</button>
        <button type="button" class="kas-pro-btn danger" id="kpClrAll">🗑 សម្អាតទាំង Legacy</button>
        <button type="button" class="kas-pro-btn ghost" id="kpRefCache">↺ ពិនិត្យឡើងវិញ</button>
      </div>
      <div class="kas-pro-msg" id="kpCacheMsg"></div>
    `;
    const runClear = async all => {
      const msg = body.querySelector('#kpCacheMsg');
      msg.textContent = '⏳ កំពុងសម្អាត...';
      const cr = await fetch('/api/gemini-tts/cache-clear', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all }),
      });
      const cj = await cr.json().catch(() => ({}));
      window.studio?.audioCacheClear?.();
      await renderCache();
      const m2 = body.querySelector('#kpCacheMsg');
      if (m2) m2.textContent = `✓ បានសម្អាត ${cj.removed || 0} files (ទំនេរ ${cj.freedMB || 0} MB)!`;
    };
    body.querySelector('#kpClrMain').onclick = () => runClear(false);
    body.querySelector('#kpClrAll').onclick = () => runClear(true);
    body.querySelector('#kpRefCache').onclick = renderCache;
  }

  function renderProject() {
    body.innerHTML = `
      <div class="kas-pro-box">
        រក្សាទុក ឬនាំចូល Project ទាំងមូល (<strong>សាច់រឿង, Settings, Emotion & Beat Tune Overrides</strong>) ជា file <code>.kas.json</code> តែមួយ។
      </div>
      <div class="kas-pro-row" style="margin-top:10px;">
        <button type="button" class="kas-pro-btn ok" id="kpExpProj">⬇ Export .kas.json</button>
        <label class="kas-pro-btn" style="cursor:pointer;">
          ⬆ Import .kas.json
          <input type="file" id="kpImpProj" accept=".json,.kas.json" style="display:none;">
        </label>
      </div>
      <div class="kas-pro-msg" id="kpProjMsg"></div>
    `;
    const msg = body.querySelector('#kpProjMsg');
    body.querySelector('#kpExpProj').onclick = () => {
      const st = window.studio;
      const payload = {
        format: 'khmer-animator-studio-project-v1',
        exportedAt: new Date().toISOString(),
        story: st?.story || null,
        settings: st?.set || null,
        funnyOverrides: funnySettings.overrides || {},
        beatTunes: loadBeatTunes(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const title = String(st?.story?.title?.km || st?.story?.title?.en || 'khmer-story').replace(/[\\/:*?"<>|]+/g, ' ').trim();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${title}.kas.json`;
      a.click();
      msg.textContent = `✓ បានទាញយក ${title}.kas.json រួចរាល់!`;
    };
    body.querySelector('#kpImpProj').onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (data.funnyOverrides && typeof data.funnyOverrides === 'object') {
          Object.assign(funnySettings.overrides, data.funnyOverrides);
          saveFunnySettings();
        }
        if (data.beatTunes && typeof data.beatTunes === 'object') {
          saveBeatTunes(data.beatTunes);
        }
        if (data.story && window.studio) {
          if (typeof window.studio.loadStory === 'function') window.studio.loadStory(data.story);
          else window.studio.story = data.story;
        }
        msg.textContent = '✓ បាននាំចូល Project ជោគជ័យ! (Reload បើចាំបាច់)';
      } catch (err) {
        msg.textContent = `⚠ File មិនត្រឹមត្រូវ៖ ${err.message}`;
      }
    };
  }

  function renderQc() {
    const qc = analyzeAudioBufferQc(window.studio?.audio, window.studio?.tl);
    if (!qc.ok) {
      body.innerHTML = `<div class="kas-pro-box">⚠ ${escapeHtml(qc.error)}</div>`;
      return;
    }
    const lufsOk = qc.approxLufs >= -17 && qc.approxLufs <= -11;
    body.innerHTML = `
      <div class="kas-pro-box">
        <div>⏱ <strong>ប្រវែងសរុប:</strong> ${qc.durationSec}s · <strong>Beats:</strong> ${qc.totalBeats} (គ្មានសម្លេង: <strong style="color:${qc.unvoiced ? '#f87171' : '#34d399'}">${qc.unvoiced}</strong>)</div>
        <div>🔊 <strong>Est. Loudness:</strong> <strong style="color:${lufsOk ? '#34d399' : '#fbbf24'}">${qc.approxLufs} LUFS</strong> (Target -14 LUFS · diff ${qc.targetDiff >= 0 ? '+' : ''}${qc.targetDiff} dB)</div>
        <div>📈 <strong>Peak:</strong> ${qc.peakDb} dB · <strong>RMS:</strong> ${qc.rmsDb} dB · <strong>Clipping:</strong> <strong style="color:${qc.clips ? '#f87171' : '#34d399'}">${qc.clips}</strong></div>
        ${qc.retScore !== null ? `<div>🎯 <strong>Retention QC Score:</strong> <strong>${qc.retScore}/100 (Grade ${qc.retGrade})</strong></div>` : ''}
      </div>
      <div class="kas-pro-box">
        ${qc.checks.map(c => `<div style="padding:3px 0;color:${c.ok ? '#6ee7b7' : '#fcd34d'};">${c.ok ? '✓' : '⚠'} ${escapeHtml(c.label)} (${c.pts} pts)</div>`).join('')}
      </div>
      <div class="kas-pro-row" style="margin-top:10px;">
        <button type="button" class="kas-pro-btn ok" id="kpNormLufs">🔊 Auto-Normalize -14 LUFS</button>
        <span class="kas-pro-msg" id="kpLufsMsg" style="margin:0;"></span>
      </div>
    `;
    body.querySelector('#kpNormLufs').onclick = () => {
      const res = normalizeAudioBufferLufs(window.studio?.audio, -14);
      const m = body.querySelector('#kpLufsMsg');
      if (res.ok) {
        window.kasToast?.(`✓ Normalized Audio (${res.gainDb >= 0 ? '+' : ''}${res.gainDb} dB → -14 LUFS)`, 'ok');
        renderQc();
      } else if (m) {
        m.textContent = '⚠ មិនអាច normalize បានទេ';
      }
    };
  }

  async function renderHealth() {
    body.innerHTML = '<div class="kas-pro-box">កំពុងពិនិត្យស្ថានភាពប្រព័ន្ធ...</div>';
    let h = null;
    try {
      const r = await fetch('/api/gemini-tts/health');
      if (r.ok) h = await r.json();
    } catch { /* ignore */ }
    const desktopVer = window.pywebview?.api?.getVersion ? await window.pywebview.api.getVersion().catch(() => null) : null;
    const badge = (ok, label, detail) =>
      `<div style="padding:4px 0;color:${ok ? '#6ee7b7' : '#f87171'};">${ok ? '✅' : '❌'} <strong>${escapeHtml(label)}:</strong> ${escapeHtml(detail || (ok ? 'OK' : 'Missing'))}</div>`;

    body.innerHTML = `
      <div class="kas-pro-box">
        ${h ? `
          ${badge(true, 'Node.js', h.node)}
          ${badge(h.ffmpeg?.ok, 'FFmpeg', h.ffmpeg?.detail)}
          ${badge(h.python?.ok, 'Python', h.python?.detail)}
          ${badge(h.edgeTts?.ok, 'edge-tts', h.edgeTts?.detail)}
          ${badge(h.tts?.ready, 'TTS Engine', h.tts?.detail)}
        ` : '<div style="color:#f87171;">⚠ មិនអាចអាន /api/gemini-tts/health (សូម restart server)។</div>'}
      </div>
      <div class="kas-pro-row" style="margin-top:10px;">
        <span style="font-size:12.5px;color:#cbd5e1;">${desktopVer ? `🖥 Desktop App: <strong>v${escapeHtml(desktopVer)}</strong>` : '🌐 Browser / App-Window Mode'}</span>
        <button type="button" class="kas-pro-btn ok" id="kpCheckUpd">🔄 ពិនិត្យកំណែថ្មី (Update)</button>
        <button type="button" class="kas-pro-btn ghost" id="kpRefHealth">↺ ពិនិត្យឡើងវិញ</button>
      </div>
      <div class="kas-pro-msg" id="kpHealthMsg"></div>
    `;
    const msg = body.querySelector('#kpHealthMsg');
    body.querySelector('#kpRefHealth').onclick = renderHealth;
    body.querySelector('#kpCheckUpd').onclick = async () => {
      msg.textContent = '⏳ កំពុងពិនិត្យ GitHub Releases...';
      try {
        if (window.pywebview?.api?.checkForUpdates) {
          const res = await window.pywebview.api.checkForUpdates();
          msg.textContent = res?.updateAvailable
            ? `🎉 មានកំណែថ្មី v${res.latestVersion}!`
            : `✓ កំពុងប្រើកំណែថ្មីបំផុត (v${res?.currentVersion || desktopVer || '1.0.0'})!`;
          return;
        }
        const r = await fetch('/api/updates/check?force=1', { cache: 'no-store' });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const rel = await r.json();
        const hideLinks = Boolean(rel.hideDeveloperLinks || window.__KAS_HIDE_DEV_LINKS__);
        if (hideLinks) {
          msg.textContent = rel.ok
            ? (rel.updateAvailable
              ? `✨ មានកំណែថ្មី v${rel.latestVersion}! សូមទាក់ទង Admin។`
              : `✅ អ្នកកំពុងប្រើកំណែថ្មីបំផុត (v${rel.currentVersion || '1.0.0'})!`)
            : '⚠ មិនអាចពិនិត្យកំណែថ្មីបានទេនៅពេលនេះ។';
        } else {
          msg.innerHTML = rel.ok
            ? `Latest: <strong>v${escapeHtml(rel.latestVersion || 'N/A')}</strong> — <a href="${escapeHtml(rel.releaseUrl || '#')}" target="_blank" style="color:#ffe97a;">បើកទំព័រ Release</a>`
            : `⚠ មិនទាន់មាន Release ឬគ្មានអ៊ីនធឺណិត (${escapeHtml(rel.error || 'offline')})`;
        }
      } catch (e) {
        msg.textContent = `⚠ មិនទាន់មាន Release ឬគ្មានអ៊ីនធឺណិត (${e.message})`;
      }
    };
  }

  function render() {
    if (activeTab === 'audition') renderAudition();
    else if (activeTab === 'dict') renderDict();
    else if (activeTab === 'cache') renderCache();
    else if (activeTab === 'project') renderProject();
    else if (activeTab === 'qc') renderQc();
    else if (activeTab === 'health') renderHealth();
  }

  fab.onclick = () => { modal.classList.add('open'); render(); };
  modal.querySelector('#kasProClose').onclick = () => modal.classList.remove('open');
  modal.onclick = e => { if (e.target === modal) modal.classList.remove('open'); };
  modal.querySelectorAll('.kas-pro-tab').forEach(btn => {
    btn.onclick = () => setTab(btn.dataset.tab);
  });
}
