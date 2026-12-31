// Auto Retention QC Score & 15s / 30s Viral Teaser Cutter (#11).
// Scores storytelling pacing, hook strength, subtitle length, emotion diversity, CTA & audio readiness,
// offers 1-click Auto-Fix, AND slices/exports the peak 15s or 30s vertical 9:16 teaser MP4!
import { cinemaConfig, saveCinemaConfig } from './cinema-config.js';

const { max, min, floor } = Math;

export function analyzeRetentionQc(tl, hasAudio = false) {
  const checks = [];
  let score = 0;

  if (!tl?.segs?.length) {
    return { score: 0, grade: 'D', checks: [{ ok: false, label: 'មិនទាន់មានសាច់រឿងសម្រាប់វិភាគ', pts: 0 }], fixes: [] };
  }

  const beats = (tl.beats || []).filter(b => b.who !== '-');
  const dur = Number(tl.dur || 0);

  // 1. Hook Speed & Fast Intro (20 pts)
  const titleSeg = tl.segs.find(s => s.kind === 'title');
  const hookFast = Boolean(cinemaConfig.enabled && cinemaConfig.fastHook) || (titleSeg ? (titleSeg.t1 - titleSeg.t0) <= 2.5 : true);
  checks.push({ ok: hookFast, label: hookFast ? 'Hook ៣ វិនាទីដំបូងទាក់ទាញលឿន' : 'Title Card ដើមវែង/ងងឹត — គួរបើក #1 Fast Hook', pts: hookFast ? 20 : 8 });
  score += hookFast ? 20 : 8;

  // 2. Pacing & Cut Variety — flag beats staying static > 8s (20 pts)
  const slowBeats = beats.filter(b => (b.t1 - b.t0) > 8.5);
  const paceOk = slowBeats.length === 0;
  checks.push({ ok: paceOk, label: paceOk ? 'ចង្វាក់ឈុតរហ័ស (គ្មានប្រយោគយូរ > 8.5s)' : `មាន ${slowBeats.length} ប្រយោគវែងជាង 8.5s — គួរកាត់ខ្លី/បើក Pace លឿន`, pts: paceOk ? 20 : max(6, 20 - slowBeats.length * 4) });
  score += paceOk ? 20 : max(6, 20 - slowBeats.length * 4);

  // 3. Subtitle Readability (15 pts)
  const longSubs = beats.filter(b => (b.km || b.en || '').length > 90);
  const subOk = longSubs.length <= Math.ceil(beats.length * 0.15);
  checks.push({ ok: subOk, label: subOk ? 'អក្សររត់ខ្លីងាយអានគ្រប់វ័យ' : `មាន ${longSubs.length} អក្សររត់វែង (>90 តួ)`, pts: subOk ? 15 : 8 });
  score += subOk ? 15 : 8;

  // 4. Emotion & Action Diversity (15 pts)
  const emos = new Set();
  for (const b of beats) {
    for (const a of b.acts || []) if (a.emo && a.emo !== 'neutral') emos.add(a.emo);
  }
  const emoOk = emos.size >= 2 || beats.length < 4;
  checks.push({ ok: emoOk, label: emoOk ? `អារម្មណ៍តួអង្គចម្រុះ (${emos.size} អារម្មណ៍)` : 'អារម្មណ៍តិចពេក — គួរបន្ថែមរំភើប/សើច/ភ្ញាក់', pts: emoOk ? 15 : 7 });
  score += emoOk ? 15 : 7;

  // 5. Retention Tools Enabled (Karaoke + Progress Bar + Silence Drop) (15 pts)
  const toolsOn = [cinemaConfig.karaokeSubs, cinemaConfig.storyProgressBar, cinemaConfig.silenceDrop].filter(Boolean).length;
  const toolsPts = cinemaConfig.enabled ? toolsOn * 5 : 0;
  checks.push({ ok: toolsPts >= 10, label: toolsPts >= 10 ? `បើក Retention FX (${toolsOn}/3: Karaoke, Bar, Silence)` : 'មិនទាន់បើក Karaoke/Progress Bar/Silence Drop', pts: toolsPts });
  score += toolsPts;

  // 6. Moral Lesson / CTA & Audio Readiness (15 pts)
  const hasCta = Boolean(cinemaConfig.enabled && cinemaConfig.moralCard);
  const endPts = (hasCta ? 8 : 2) + (hasAudio && dur >= 5 ? 7 : 3);
  checks.push({ ok: hasCta && hasAudio, label: hasCta && hasAudio ? 'មាន Moral/CTA ចុងវីដេអូ & សម្លេងរួចរាល់' : !hasAudio ? 'មិនទាន់ Generate សម្លេងរួចរាល់' : 'គួរបើក #6 Moral Card + Follow CTA', pts: endPts });
  score += endPts;

  score = min(100, max(0, score));
  const grade = score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 50 ? 'C' : 'D';
  return { score, grade, checks, durationSec: dur, totalBeats: beats.length };
}

export function applyRetentionAutoFix() {
  Object.assign(cinemaConfig, {
    enabled: true,
    fastHook: true,
    karaokeSubs: true,
    storyProgressBar: true,
    silenceDrop: true,
    moralCard: true,
    speakerBadges: true,
    cameraChoreo: true,
    microActing: true,
    pace: 'fast',
  });
  saveCinemaConfig();
  return cinemaConfig;
}

// Pick the highest-energy window [t0, t1] of length targetSec (15s or 30s)
export function findPeakTeaserWindow(tl, targetSec = 15) {
  const dur = Number(tl?.dur || 0);
  if (dur <= targetSec) return { t0: 0, t1: dur };
  const scenes = (tl?.segs || []).filter(s => s.scene);
  if (!scenes.length) return { t0: 0, t1: min(dur, targetSec) };

  let best = { score: -1, t0: scenes[0].t0, t1: min(dur, scenes[0].t0 + targetSec) };
  for (const sg of scenes) {
    const t0 = max(0, sg.t0);
    const t1 = min(dur, t0 + targetSec);
    if (t1 - t0 < min(targetSec * 0.6, dur)) continue;
    let sc = { funny: 4, tense: 4.5, epic: 5, happy: 3, sad: 2, calm: 1 }[sg.mood] || 1;
    for (const b of tl.beats || []) {
      if (b.t1 < t0 || b.t0 > t1) continue;
      if (/[!?]/.test(b.km || '')) sc += 1.5;
      if ((b.acts || []).some(a => a.emo && a.emo !== 'neutral')) sc += 1.2;
      if ((b.acts || []).some(a => ['shock', 'laugh', 'run', 'cheer', 'cry'].includes(a.action))) sc += 1.4;
    }
    if (sc > best.score) best = { score: sc, t0, t1 };
  }
  return { t0: best.t0, t1: best.t1, score: best.score };
}

// Slice a stereo AudioBuffer window [t0, t1] safely without mutating the source buffer
export function sliceTimelineAndAudio(tl, audioBuf, t0, t1) {
  const lenSec = max(0.5, t1 - t0);
  const subSegs = (tl.segs || [])
    .filter(s => s.t1 > t0 && s.t0 < t1)
    .map(s => ({
      ...s,
      t0: max(0, s.t0 - t0),
      t1: min(lenSec, s.t1 - t0),
      beats: (s.beats || []).filter(b => b.t1 > t0 && b.t0 < t1).map(b => ({
        ...b,
        t0: max(0, b.t0 - t0),
        t1: min(lenSec, b.t1 - t0),
        v0: max(0, b.v0 - t0),
        v1: min(lenSec, b.v1 - t0),
      })),
    }));
  const subBeats = (tl.beats || []).filter(b => b.t1 > t0 && b.t0 < t1).map(b => ({
    ...b,
    t0: max(0, b.t0 - t0),
    t1: min(lenSec, b.t1 - t0),
    v0: max(0, b.v0 - t0),
    v1: min(lenSec, b.v1 - t0),
  }));
  const subTl = { ...tl, segs: subSegs, beats: subBeats, dur: lenSec };

  if (!audioBuf) return { subTl, subAudio: null };
  const sr = audioBuf.sampleRate || 48000;
  const s0 = floor(t0 * sr);
  const n = max(1, min(audioBuf.length - s0, floor(lenSec * sr)));
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  if (audioBuf.isVirtualAudio && typeof audioBuf.renderRange === 'function') {
    audioBuf.renderRange(s0, n, L, R);
  } else {
    const L0 = audioBuf.getChannelData(0);
    const R0 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : L0;
    L.set(L0.subarray(s0, s0 + n));
    R.set(R0.subarray(s0, s0 + n));
  }
  const fade = min(floor(sr * 0.2), floor(n / 4));
  for (let i = 0; i < n; i++) {
    const f = fade > 0 ? min(1, i / fade, (n - 1 - i) / fade) : 1;
    L[i] *= f;
    R[i] *= f;
  }
  const subAudio = {
    sampleRate: sr,
    numberOfChannels: 2,
    length: n,
    duration: n / sr,
    getChannelData: ch => (ch === 0 ? L : R),
  };
  return { subTl, subAudio };
}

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

export async function exportViralTeaser(seconds = 15, { onProgress, cancelled } = {}) {
  const st = window.studio;
  if (!st?.tl || !st?.audio) {
    throw new Error('សូម Generate សម្លេងរឿងឱ្យចប់សិន មុនកាត់ Teaser!');
  }
  const win = findPeakTeaserWindow(st.tl, seconds);
  const { subTl, subAudio } = sliceTimelineAndAudio(st.tl, st.audio, win.t0, win.t1);
  const name = `${(st.story?.title?.km || 'khmer-teaser').replace(/[\\/:*?"<>|]+/g, ' ').trim()} teaser-${seconds}s`;
  const { exportMp4 } = await import('./export.js');
  const res = await exportMp4({
    tl: subTl, audio: subAudio, ratio: '9:16', subs: st.set?.subs || 'km',
    quality: ['2160p', '1440p', '1080p', '1080p24', '720p', '720p24'].includes(st.set?.exportQuality) ? st.set.exportQuality : '1080p',
    eco: Boolean(st.set?.exportEco),
    streamSave: { name, headers: getExportHeaders() },
    cancelled: cancelled || (() => false),
    onProgress: onProgress || (() => {}),
  });
  if (!res) return null;
  if (res.streamed) return { name: res.name, url: res.url, window: win };
  const r = await fetch(`/api/export/${encodeURIComponent(name)}`, {
    method: 'PUT',
    headers: getExportHeaders(),
    body: res,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return { name: j.name, url: j.url, window: win };
}
