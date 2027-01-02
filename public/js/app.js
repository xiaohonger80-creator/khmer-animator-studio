import { GENRES } from './stories.js';
import { PLACES, TIMES, WEATHERS, MOODS, ACTIONS, CUTS, VIEWS } from './catalog.js';
import { buildStory, createStory, extendStory, checkStory, importAi, openProject, defaultCast, arcsLeft, lastEp, asEpisode, episodeView } from './story.js';
import { Stage, compile, srt, SIZES } from './stage.js';
import { loadVoices, mixAudio, RATE } from './audio.js';
import { exportMp4 } from './export.js';
import { parseText, castText, textToStories, LOOK_KM } from './paste.js';
import { storiesLeft } from './newstory.js';
import { storyPrompt } from './prompt.js';
import { scopes, thumbTimeline, moments, drawThumb, thumbSize, toJpeg } from './thumb.js';
import { loadAiAssets, initAiDraw } from './ai-draw-ui.js';
import { createStoryForMinutes, mountMinutePicker } from './story-minutes.js';
import { getActiveThumbConfig, saveBrandThumbSettings } from './brand-presets-ui.js';
import { cinemaConfig, saveCinemaConfig } from './cinema-config.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const kmNum = n => String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const ROLE = { h: 'តួឯក', f: 'មិត្ត', e: 'ចាស់ទុំ', x: 'ភ្ញៀវ', n: 'អ្នកនិទាន' };
const LENGTHS = [[2, '៣+ នាទី'], [4, '៥+ នាទី'], [7, '៨+ នាទី']];

const set = Object.assign({ genre: 'farm', arcs: 2, lang: 'km', narrator: 'f', subs: 'km', ratio: '16:9', music: .8, sfx: .8, worldMix: false, names: {} }, read('kas-settings'));
let curEp = 0; const view = () => episodeView(story, curEp);
let story = null, tl = null, audio = null, clips = new Map(), song = null, dirty = false, busy = null, pos = 0, playing = null, curScene = -1, curBeat = null, thumbJob = 0, failedVoices = 0, failedBeatIds = new Set(), silentPreview = false;
const stage = new Stage($('stage')), thumbs = new Stage(document.createElement('canvas'));
let ctx = null;

function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }
const persist = () => { try { localStorage.setItem('kas-settings', JSON.stringify(set)); if (story) localStorage.setItem('kas-story', JSON.stringify(story)); } catch { /* storage full or blocked: the session still works */ } };
// every story made here, so the next one is always another one
const made = read('kas-made'), saveMade = () => { try { localStorage.setItem('kas-made', JSON.stringify(made)); } catch { /* this session still remembers */ } };
function notice(text, ...actions) {
  const n = $('notice');
  n.replaceChildren(el('span', { textContent: text }));
  for (const action of actions) if (action) n.append(el('button', { type: 'button', textContent: action[0], onclick: action[1] }));
  n.hidden = !text;
}

// ---------- setup panel ----------
function radio(box, items, value, pick) {
  box.replaceChildren(...items.map(([v, label, icon]) => { const b = el('button', { onclick: () => pick(v) }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(v === value)); if (icon) b.append(el('i', { textContent: icon })); b.append(label); return b; }));
}
function castInputs() {
  if (set.genre === 'ai') { $('cast').replaceChildren(el('p', { className: 'hint', textContent: 'AI នឹងបង្កើតតួអង្គតាមគំនិតរឿងរបស់អ្នក។' })); return; }
  const base = defaultCast(set.genre), names = set.names[set.genre] ||= {};
  $('cast').replaceChildren(...Object.entries(base).filter(([r]) => r !== 'x').map(([r]) => {
    const n = names[r] ||= {}, sex = () => ({ m: 'ប្រុស', f: 'ស្រី' }[n.gender] || 'ប្រុស/ស្រី');
    const input = el('input', { type: 'text', value: n.km || '', placeholder: 'ឈ្មោះថ្មីរាល់រឿង', maxLength: 24, onchange: () => { const v = input.value.replace(/[{}|]/g, '').trim(); n.km = n.en = input.value = v; persist(); } });
    input.setAttribute('aria-label', 'ឈ្មោះ' + ROLE[r]);
    const row = el('div', { className: 'person' }, ROLE[r], input);
    row.append(el('button', { textContent: sex(), onclick: e => { n.gender = { m: 'f', f: '' }[n.gender] ?? 'm'; e.target.textContent = sex(); persist(); } }));
    return row;
  }));
}
function renderSetup() {
  radio($('genres'), [...Object.entries(GENRES).map(([k, g]) => [k, g.km, g.icon]), ['ai', 'រឿងថ្មីដោយ AI', '✍️']], set.genre, v => { set.genre = v; persist(); renderSetup(); if (v === 'ai') openAi(); });
  $('logline').textContent = set.genre === 'ai'
    ? 'សរសេរគំនិតរបស់អ្នក ហើយ AI បង្កើតរឿងថ្មីទាំងមូល។'
    : `ចុច Generate ម្តង បានរឿងថ្មីមួយ។ នៅសល់ ${kmNum(storiesLeft(set.genre, made))} រឿងក្នុងប្រភេទនេះ ដែលមិនទាន់បង្កើត។`;
  castInputs();
  radio($('length'), LENGTHS, set.arcs, v => { set.arcs = v; persist(); renderSetup(); });
  radio($('ratio'), [['16:9', '16:9 YouTube'], ['9:16', '9:16 TikTok'], ['1:1', '1:1']], set.ratio, v => { set.ratio = v; persist(); renderSetup(); applyRatio(); });
  for (const k of ['lang', 'narrator', 'subs', 'music', 'sfx']) $(k).value = set[k];
  if ($('worldMix')) $('worldMix').checked = Boolean(set.worldMix);
}
if ($('worldMix')) $('worldMix').onchange = e => { set.worldMix = Boolean(e.target.checked); persist(); };
$('subs').onchange = e => { set.subs = e.target.value; persist(); paint(); };
for (const k of ['lang', 'narrator']) $(k).onchange = e => { set[k] = e.target.value; persist(); if (story) { pause(); audio = null; clips = new Map(); recompile(); markDirty(); } };
for (const k of ['music', 'sfx']) $(k).onchange = async e => { set[k] = +e.target.value; persist(); if (audio && !busy) { const was = !!playing; pause(); await remix(); if (was) play(); } };
$('song').onclick = () => $('songFile').click();
$('songFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { song = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await f.arrayBuffer()); $('song').textContent = f.name; $('songClear').hidden = false; if (audio && !busy) { pause(); await remix(); } } catch { notice('អានឯកសារចម្រៀងនេះមិនបាន។ សូមសាក MP3 ឬ WAV។'); }
};
$('songClear').onclick = async () => { song = null; $('song').textContent = 'ប្រើចម្រៀងផ្ទាល់ខ្លួន'; $('songClear').hidden = true; if (audio && !busy) { pause(); await remix(); } };

function applyRatio() { const [w, h] = SIZES[set.ratio]; document.documentElement.style.setProperty('--ar', w / h); document.body.classList.toggle('tall', h > w); stage.setRatio(set.ratio, 1); thumbs.setRatio('16:9', .16); paint(); drawStrip(); }

// ---------- production ----------
function startBusy(text) { const job = { stop: false }; busy = job; $('busy').hidden = false; $('bigPlay').hidden = true; step(text, 0); buttons(); return job; }
function step(text, k) { if (text) $('busyText').textContent = text; $('busyBar').style.width = Math.round(k * 100) + '%'; }
function endBusy() { busy = null; $('busy').hidden = true; buttons(); }
function isExportReady() {
  return Boolean(story && audio && !dirty && failedVoices === 0 && !busy);
}
function isPlaybackReady() {
  return Boolean(story && !busy && (isExportReady() || silentPreview));
}
function buttons() {
  const ready = isPlaybackReady();
  const exportOk = isExportReady();
  for (const id of ['generate', 'more', 'export', 'apply', 'open', 'song', 'songClear', 'lang', 'narrator', 'music', 'sfx', 'play']) $(id).disabled = !!busy;
  for (const id of ['more', 'export', 'thumb', 'save', 'srt', 'play', 'seek']) if (!story) $(id).disabled = true; else if (!busy) $(id).disabled = false;
  if (!busy && story && !exportOk) $('export').disabled = true;
  if (!busy && story && !ready) {
    $('seek').disabled = true;
    $('play').title = failedVoices ? `នៅខ្វះសម្លេង ${kmNum(failedVoices)} ប្រយោគ — ចុចដើម្បីបញ្ចូល ឬមើលស្ងាត់` : 'ចុចដើម្បីបញ្ចូលសម្លេងឲ្យចប់សិន';
  } else if (silentPreview && failedVoices > 0) {
    $('play').title = `កំពុងមើលស្ងាត់ (ខ្វះសម្លេង ${kmNum(failedVoices)} ប្រយោគ · Export ត្រូវបានបិទ)`;
  } else {
    $('play').title = 'ចាក់ ឬ ផ្អាក';
  }
  for (const x of document.querySelectorAll('#scenes select,#scenes textarea,#scenes button,#eps button')) x.disabled = !!busy;
  const bp = $('bigPlay');
  // Hide the center red play button once voices are ready so the stage stays completely unobstructed
  bp.hidden = !!busy || !!playing || !story || ready;
  bp.classList.toggle('is-locked-voice', Boolean(story && !ready));
  bp.title = ready ? 'ចាក់រឿង' : (failedVoices ? `បញ្ចូលសម្លេងឲ្យចប់សិន (ខ្វះ ${kmNum(failedVoices)} ប្រយោគ)` : 'បញ្ចូលសម្លេងឲ្យចប់សិន');
  bp.setAttribute('aria-label', bp.title);
  bp.innerHTML = ready
    ? '<svg viewBox="0 0 24 24" width="38" height="38"><path d="M7 4l14 8-14 8z" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 24 24" width="36" height="36"><path d="M12 2a4 4 0 0 0-4 4v2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-2V6a4 4 0 0 0-4-4zm-2 6V6a2 2 0 1 1 4 0v2h-4z" fill="currentColor"/></svg>';
  $('applyBox').hidden = (!dirty && !failedVoices) || !!busy;
}
$('cancel').onclick = () => { if (busy) busy.stop = true; };

const recompile = () => { tl = compile(view(), clips, { lang: set.lang }); stage.reset(); pos = Math.min(pos, tl.dur - .01); drawStrip(); paint(); };
async function remix() {
  const job = startBusy('កំពុងលាយភ្លេង និងសម្លេង');
  try { audio = await mixAudio(tl, clips, { music: set.music, sfx: set.sfx, song }, k => step('', k)); return !job.stop; }
  catch (e) { console.error(e); notice('លាយសម្លេងមិនបាន៖ ' + e.message); return false; } finally { endBusy(); paint(); }
}
function startSilentPreview() {
  if (!story || busy) return;
  silentPreview = true;
  buttons();
  play(pos);
}
// Voices, timing, music and effects in one go. Nothing is added by hand afterwards.
async function produce({ retryOnly = false } = {}) {
  pause(); notice(''); const job = startBusy(retryOnly ? 'កំពុងសាកបញ្ចូលតែប្រយោគដែលខ្វះ' : 'កំពុងបង្កើតសម្លេងនិយាយ');
  try {
    let lastVoiceK = 0;
    const opts = retryOnly && failedBeatIds.size > 0 ? { existingClips: clips, retryIds: failedBeatIds } : {};
    const v = await loadVoices(
      view(),
      set.lang,
      set.narrator,
      (k, a, b) => { lastVoiceK = k * .75; step(`កំពុងបង្កើតសម្លេងនិយាយ ${kmNum(a)}/${kmNum(b)}`, lastVoiceK); },
      () => job.stop,
      msg => step(msg, lastVoiceK),
      opts,
    );
    if (job.stop) return false;
    clips = v.clips; failedVoices = v.failed.length; failedBeatIds = new Set(v.failed.map(b => b.id)); recompile();
    if (failedVoices > 0) {
      // Allow silent preview using estimated durations, but keep MP4 export strictly blocked while voices are missing.
      audio = null;
      dirty = true;
      const sampleLines = v.failed.slice(0, 3).map(b => `«${(b[set.lang] || b.km || b.en || '').slice(0, 28)}»`).join(' · ');
      const kind = v.permanentError ? 'Error អចិន្ត្រៃយ៍៖ ' : v.quotaExhausted ? 'អស់ Quota៖ ' : '';
      notice(
        `⚠ ខ្វះសម្លេង ${kmNum(failedVoices)} ប្រយោគ (Export MP4 ត្រូវបានបិទ) — ${kind}${v.lastError ? v.lastError.slice(0, 140) : 'ភ្ជាប់សេវាសម្លេងមិនបាន'}${sampleLines ? ` · ប្រយោគខ្វះ៖ ${sampleLines}${failedVoices > 3 ? '…' : ''}` : ''}`,
        ['សាកបញ្ចូលតែប្រយោគខ្វះ', () => produce({ retryOnly: true })],
        ['មើលវីដេអូស្ងាត់សិន', () => startSilentPreview()],
      );
      return false;
    }
    silentPreview = false;
    failedBeatIds.clear();
    step('កំពុងបង្កើតភ្លេង និងសម្លេងបរិយាកាស', .78);
    audio = await mixAudio(tl, clips, { music: set.music, sfx: set.sfx, song }, k => step('', .78 + k * .22));
    dirty = false;
    return true;
  } catch (e) { console.error(e); audio = null; dirty = true; notice('បង្កើតសម្លេងមិនបាន៖ ' + e.message, ['ព្យាយាមម្តងទៀត', () => produce()], ['មើលវីដេអូស្ងាត់សិន', () => startSilentPreview()]); return false; }
  finally { endBusy(); renderScript(); paint(); }
}
// `from` is the first new scene when a story was continued.
function useStory(s, from = 0) {
  pause(); story = s; curEp = lastEp(s) > 1 ? s.chapters[s.scenes[from || s.scenes.length - 1].chapter].ep || 1 : 0; audio = null; failedVoices = 0; failedBeatIds.clear(); silentPreview = false; pos = 0; curScene = -1; dirty = false; recompile(); pos = startOf(from); renderScript(); persist(); buttons(); paint();
}
// a new episode starts at its title card, a new chapter at its first scene
const startOf = from => { const sg = from && tl.segs.find(x => x.scene === story.scenes[from]); return sg && sg.index ? sg.t0 : 0; };
function showEpisode(n) { if (busy || n === curEp) return; pause(); curEp = n; audio = null; clips = new Map(); failedVoices = 0; failedBeatIds.clear(); silentPreview = false; pos = 0; curScene = -1; recompile(); renderScript(); paint(); }
function renderEps() { const n = lastEp(story); $('eps').hidden = n < 2; if (n > 1) radio($('eps'), [...Array.from({ length: n }, (_, i) => [i + 1, `វគ្គ ${kmNum(i + 1)}`]), [0, 'ទាំងអស់']], curEp, showEpisode); }

$('generate').onclick = async () => {
  if (set.genre === 'ai') return openAi();
  const names = set.names[set.genre] || {};
  useStory(set.minutes ? createStoryForMinutes({ genre: set.genre, cast: names, minutes: set.minutes, memory: made, lang: set.lang, worldMix: Boolean(set.worldMix) }) : createStory({ genre: set.genre, cast: names, arcs: set.arcs, memory: made, worldMix: Boolean(set.worldMix) })); saveMade(); renderSetup();
  if (await produce()) play(0);
};
$('more').onclick = () => openAi(true);
async function addLibrary() {
  const from = story.scenes.length, ch = story.chapters.length, ep = set.asEp !== '0'; $('ai').close();
  let s = extendStory(story, ep ? 4 : 3, made, { worldMix: Boolean(set.worldMix) }); saveMade(); if (ep) s = asEpisode(s, ch); useStory(s, from); if (await produce()) play(startOf(from));
}
$('apply').onclick = async () => { const at = pos; if (await produce()) play(at); };
function markDirty() { dirty = true; audio = null; persist(); buttons(); showCheck(); }

// ---------- playback ----------
const ICON = { play: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 4l13 8-13 8z" fill="currentColor"/></svg>', pause: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 4h5v16H6zM14 4h5v16h-5z" fill="currentColor"/></svg>' };
async function play(from = pos) {
  if (busy || !story) return;
  const useSilent = silentPreview && (!audio || dirty || failedVoices > 0);
  if (!useSilent && (!audio || dirty || failedVoices > 0) && !(await produce())) return;
  if (!useSilent && (failedVoices > 0 || !audio)) return;
  pause(); if (from >= tl.dur - .1) from = 0;
  pos = from; buttons(); $('play').innerHTML = ICON.pause;
  let run;
  if (useSilent) {
    run = { mode: 'silent', t0: performance.now() / 1000 - from };
    playing = run;
    const frame = () => { if (playing !== run) return; pos = performance.now() / 1000 - run.t0; if (pos >= tl.dur) { pause(); pos = 0; paint(); return; } paint(); requestAnimationFrame(frame); }; frame();
    return;
  }
  ctx ||= new AudioContext(); await ctx.resume();
  if (audio.isVirtualAudio && typeof audio.createAudioBuffer === 'function') {
    const sr = audio.sampleRate || 48000;
    const chunkFrames = sr * 4;
    const sources = new Set();
    run = { mode: 'stream', t0: ctx.currentTime - from, nextSample: Math.max(0, Math.floor(from * sr)), sources, stopped: false, timer: null };
    const pump = () => {
      if (playing !== run || run.stopped) return;
      const nowElapsed = ctx.currentTime - run.t0;
      const aheadSec = 6;
      while (run.nextSample < audio.length && run.nextSample / sr < nowElapsed + aheadSec) {
        const frames = Math.min(chunkFrames, audio.length - run.nextSample);
        const buf = audio.createAudioBuffer(run.nextSample, frames, ctx);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        const when = Math.max(ctx.currentTime, run.t0 + run.nextSample / sr);
        sources.add(src);
        src.onended = () => sources.delete(src);
        src.start(when);
        run.nextSample += frames;
      }
      if (run.nextSample < audio.length) run.timer = setTimeout(pump, 350);
    };
    playing = run;
    pump();
  } else {
    const src = ctx.createBufferSource(); src.buffer = audio; src.connect(ctx.destination); src.start(0, from);
    run = { src, t0: ctx.currentTime - from };
    playing = run;
  }
  const frame = () => { if (playing !== run) return; pos = ctx.currentTime - run.t0; if (pos >= tl.dur) { pause(); pos = 0; paint(); return; } paint(); requestAnimationFrame(frame); }; frame();
}
function pause() {
  if (playing) {
    const p = playing; playing = null; p.stopped = true;
    if (p.timer) clearTimeout(p.timer);
    if (p.sources) { for (const s of p.sources) { try { s.stop(); } catch { /* already ended */ } } p.sources.clear(); }
    if (p.src) { try { p.src.stop(); } catch { /* already ended */ } }
  }
  $('play').innerHTML = ICON.play; buttons();
}
const toggle = () => playing ? (pause(), paint()) : play();
$('play').onclick = $('bigPlay').onclick = toggle; $('stage').onclick = () => { if (playing) toggle(); };
$('seek').oninput = e => { if (!isPlaybackReady()) return; const t = e.target.value * tl.dur; if (playing) play(t); else { pos = t; paint(); } };
document.addEventListener('keydown', e => { if (e.code === 'Space' && !/^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|VIDEO|A)$/.test(e.target.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); toggle(); } });
const go = t => playing ? play(t) : (pos = t, paint());

function paint() {
  if (!tl) return; const sg = stage.draw(tl, pos, { subs: set.subs });
  $('seek').value = pos / tl.dur; $('time').textContent = `${fmt(pos)} / ${fmt(tl.dur)}`;
  const i = sg.index ?? -1, b = sg.beats?.find(x => pos < x.t1)?.id ?? null;
  if (i !== curScene) {
    curScene = i; for (const x of $('strip').children) { const on = +x.dataset.i === i; x.setAttribute('aria-current', on); if (on && playing) $('strip').scrollTo({ left: x.offsetLeft - $('strip').clientWidth / 3, behavior: 'smooth' }); }
    for (const x of $('scenes').children) { const on = +x.dataset.i === i; x.classList.toggle('now', on); if (on && playing) { x.open = true; } else if (playing) x.open = false; }
  }
  if (b !== curBeat) { curBeat = b; for (const x of $('scenes').querySelectorAll('.beat')) { const on = x.dataset.b === b; x.classList.toggle('now', on); if (on && playing) { const box = $('scenes'); if (box.scrollHeight > box.clientHeight) box.scrollTo({ top: x.offsetTop - box.offsetTop - 90, behavior: 'smooth' }); } } }
}

// ---------- film strip ----------
async function drawStrip() {
  if (!tl) return; const job = ++thumbJob;
  $('strip').replaceChildren(...tl.segs.filter(s => s.scene).map(s => {
    const b = el('button', { title: s.scene.title.km, onclick: () => go(s.t0 + .6) }, el('span', { textContent: `${kmNum(s.index + 1)}. ${s.scene.title.km}` }));
    b.dataset.i = s.index; b.style.width = Math.max(84, (s.t1 - s.t0) * 5.4) + 'px'; if (s.newChapter) b.className = 'ch'; b.setAttribute('aria-current', s.index === curScene); return b;
  }));
  const cells = [...$('strip').children], segs = tl.segs.filter(s => s.scene), at = tl; thumbs.reset();
  for (let i = 0; i < segs.length; i++) { await new Promise(r => setTimeout(r, 12)); if (job !== thumbJob) return; thumbs.c.setTransform(thumbs.px, 0, 0, thumbs.px, 0, 0); thumbs.drawScene(segs[i], segs[i].beats[0].t1 - .3, at, { plain: true, wide: true }); cells[i].style.backgroundImage = `url(${thumbs.canvas.toDataURL('image/jpeg', .8)})`; }
}

// ---------- script editor ----------
function showCheck() {
  if (!story) return; const p = checkStory(story), c = $('check'); c.classList.toggle('bad', !!p.length);
  c.textContent = p.length ? p.slice(0, 2).join(' · ') : `${kmNum(story.scenes.length)} ឈុត · ${lastEp(story) > 1 ? kmNum(lastEp(story)) + ' វគ្គ' : kmNum(story.chapters.length) + ' ភាគ'} · គ្មានឈុតជាន់គ្នា`;
}
const select = (items, value, fn, label) => { const s = el('select', { onchange: () => fn(s.value) }, ...Object.entries(items).map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = value; s.setAttribute('aria-label', label); return s; };
const edited = (timing = true) => { if (timing) { pause(); recompile(); markDirty(); } else { persist(); stage.reset(); drawStrip(); paint(); } };
function beatRow(scene, b) {
  const row = el('div', { className: 'beat' }); row.dataset.b = b.id; const top = el('div', { className: 'beat-top' });
  const roles = Object.fromEntries([['n', ROLE.n], ...Object.entries(story.cast).map(([r, c]) => [r, c.name.km])]);
  const speakerAct = () => b.who === 'n' || b.who === '-' ? b.acts[0] : b.acts.find(a => a.role === b.who);
  if (b.who !== '-') top.append(select(roles, b.who, v => { b.who = v; if (v !== 'n' && !scene.actors.some(a => a.role === v)) scene.actors.push({ role: v, x: scene.actors.length * .4 - .5 }); edited(); redraw(scene); }, 'អ្នកនិយាយ')); else top.append(el('span', { className: 'hint', textContent: 'សកម្មភាពគ្មានសម្តី' }));
  const a = speakerAct(), target = a?.role || (b.who !== 'n' && b.who !== '-' ? b.who : scene.actors[0]?.role);
  if (target) top.append(select({ '': 'សកម្មភាពដដែល', ...ACTIONS }, a?.action || '', v => { b.acts = b.acts.filter(x => x.role !== target); if (v) b.acts.push({ role: target, action: v }); edited(); }, 'សកម្មភាពរបស់ ' + story.cast[target].name.km));
  if (scene.cut) top.append(select({ '': 'រូបភាព៖ ស្វ័យប្រវត្តិ', ...VIEWS }, b.view || '', v => { if (v) b.view = v; else delete b.view; edited(); }, 'ទំហំរូបភាព'));
  if (scene.beats.indexOf(b) > 0) top.append(el('button', { textContent: 'កាត់ឈុតនៅទីនេះ', onclick: () => splitScene(scene, b) }));
  top.append(el('button', { textContent: 'លុប', onclick: () => { if (scene.beats.length < 2) return notice('ឈុតមួយត្រូវមានយ៉ាងតិចមួយប្រយោគ។'); scene.beats.splice(scene.beats.indexOf(b), 1); edited(); redraw(scene); } })); row.append(top);
  if (b.who !== '-') for (const [k, label] of [['km', 'ប្រយោគខ្មែរ'], ['en', 'English']]) { const t = el('textarea', { value: b[k], rows: 1, maxLength: 400, onchange: () => { b[k] = t.value.trim(); if (k === set.lang) edited(); else { persist(); recompile(); } } }); t.setAttribute('aria-label', label); row.append(t); }
  return row;
}
// Cutting by hand: start a new scene at a line, or put a scene back into the one before it.
function splitScene(scene, b) {
  const i = story.scenes.indexOf(scene), k = scene.beats.indexOf(b); if (i < 0 || k < 1) return; const x = Object.fromEntries(scene.actors.map(a => [a.role, a.x])); for (const q of scene.beats.slice(0, k)) for (const a of q.acts) if (a.to !== undefined) x[a.role] = a.to;
  const g = scene.grow[0] + (scene.grow[1] - scene.grow[0]) * k / scene.beats.length, next = { ...structuredClone(scene), id: 's' + crypto.randomUUID(), cut: 'cut', title: { km: b.km.split(/[។!?]/)[0].slice(0, 60), en: b.en.slice(0, 60) }, beats: scene.beats.splice(k), grow: [g, scene.grow[1]] };
  next.actors = next.actors.map(a => ({ ...a, x: x[a.role] })); scene.grow = [scene.grow[0], g]; story.scenes.splice(i + 1, 0, next); recut(next);
}
function joinScene(i) {
  const s = story.scenes[i], p = story.scenes[i - 1]; for (const a of s.actors) if (!p.actors.some(q => q.role === a.role)) p.actors.push(a); for (const q of s.props) if (p.props.length < 4 && !p.props.some(z => z.name === q.name)) p.props.push(q);
  p.grow = [p.grow[0], s.grow[1]]; p.beats.push(...s.beats); story.scenes.splice(i, 1); recut(p);
}
function recut(scene) { edited(); renderScript(); const d = [...$('scenes').children].find(x => x.dataset.id === scene.id); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest' }); } }
function sceneBody(scene) {
  const sets = el('div', { className: 'sc-set' }, ...[['place', PLACES, 'ទីកន្លែង'], ['time', TIMES, 'ពេលវេលា'], ['weather', WEATHERS, 'អាកាសធាតុ'], ['mood', MOODS, 'អារម្មណ៍ភ្លេង']].map(([k, items, label]) => select(items, scene[k], v => { scene[k] = v; edited(); }, label)));
  const at = story.scenes.indexOf(scene), prev = story.scenes[at - 1]; if (prev && prev.chapter === scene.chapter) sets.append(select({ ...(scene.cut ? {} : { '': 'របៀបប្តូរឈុត៖ ធម្មតា' }), ...CUTS }, scene.cut || '', v => { if (v) scene.cut = v; edited(); }, 'របៀបប្តូរឈុត'), el('button', { textContent: 'ភ្ជាប់ទៅឈុតមុន', onclick: () => joinScene(at) }));
  return [sets, ...scene.beats.map(b => beatRow(scene, b)), el('button', { className: 'add', textContent: 'បន្ថែមប្រយោគ', onclick: () => { scene.beats.push({ id: 'b' + crypto.randomUUID(), who: 'n', km: 'សរសេរប្រយោគថ្មីនៅទីនេះ។', en: 'Write a new line here.', acts: [] }); edited(); redraw(scene); } })];
}
const redraw = scene => { const d = [...$('scenes').children].find(x => x.dataset.id === scene.id); if (d) { d.replaceChildren(d.firstChild, ...sceneBody(scene)); } };
function renderScript() {
  if (!story) return; $('storyTitle').textContent = story.title.km; showCheck(); renderEps(); curBeat = null;
  const open = new Set([...$('scenes').children].filter(d => d.open).map(d => d.dataset.id));
  $('scenes').replaceChildren(...view().scenes.map((s, i) => {
    const sg = tl.segs.find(x => x.index === i), d = el('details', {}, el('summary', {}, el('b', { textContent: kmNum(i + 1) }), el('span', { textContent: s.title.km }), el('small', { textContent: fmt(sg.t0) }))); d.dataset.i = i; d.dataset.id = s.id;
    const fill = () => { if (d.open && d.children.length === 1) { d.append(...sceneBody(s)); buttons(); curBeat = null; } }; d.ontoggle = fill; if (open.has(s.id)) d.open = true; return d;
  }));
  curScene = -2; buttons();
}

// ---------- AI stories ----------
let aiNext = false, tab = 'ai';
const TABS = [['lib', 'បណ្ណាល័យ'], ['ai', 'AI ក្នុងម៉ាស៊ីន'], ['paste', 'បិទភ្ជាប់រឿង']];
function showTab(v) {
  tab = v; const can = aiNext && arcsLeft(story); radio($('aiTabs'), TABS.filter(x => x[0] !== 'lib' || aiNext), tab, showTab); $('aiMsg').textContent = '';
  for (const [k, id] of [['lib', 'tabLib'], ['ai', 'tabAi'], ['paste', 'tabPaste']]) $(id).hidden = k !== tab;
  $('aiLibrary').disabled = !can; $('libHint').textContent = can ? 'បន្តភ្លាមៗពីសាច់រឿងដែលមានស្រាប់ ដោយមិនប្រើឈុតចាស់ឡើងវិញ។' : 'សាច់រឿងក្នុងបណ្ណាល័យអស់ហើយ ឬតួអង្គមិនគ្រប់។ សូមប្រើ AI ឬបិទភ្ជាប់រឿង។';
  if (tab === 'paste') readPaste();
}
function openAi(next = false, want) {
  extra = []; picked = {};
  pause(); aiNext = next; $('aiTitle').textContent = next ? 'បន្តរឿង «' + story.title.km + '»' : 'រឿងថ្មី'; $('asEpRow').hidden = !next; $('asEp').value = set.asEp ?? '1'; $('ideaLabel').textContent = next ? 'ចង់ឱ្យមានអ្វីកើតឡើងបន្ទាប់? (ទុកទទេក៏បាន)' : 'គំនិតរឿងរបស់អ្នក (ទុកទទេក៏បាន)';
  showTab(want || (next && arcsLeft(story) && !['ai', 'paste'].includes(story.genre) ? 'lib' : 'ai')); aiHint(); $('ai').showModal(); watchAi();
}
$('asEp').onchange = e => { set.asEp = e.target.value; persist(); };
$('pasteOpen').onclick = () => openAi(false, 'paste');
$('aiLibrary').onclick = addLibrary;
function aiHint() { $('aiHint').textContent = `ឥតគិតថ្លៃ ដំណើរការលើកុំព្យូទ័រនេះតាម Ollama។ ប្រហែល ${kmNum(Math.round(+$('aiScenes').value * 3.5 + 3))} នាទី។ អ្នកអាចបិទផ្ទាំងនេះ ហើយបន្តធ្វើការសិន។`; }
$('aiScenes').onchange = aiHint;
const aiReq = () => ({ idea: $('idea').value.trim(), scenes: +$('aiScenes').value, previous: aiNext ? story : undefined });

// Adds one or more written parts to `base` (or starts a new story) and produces the film. Each part after the first is a new episode.
async function acceptParts(parts, base) {
  let s = base || null; const from = base ? base.scenes.length : 0; const warnings = [];
  parts.forEach((raw, i) => {
    const ch = s ? s.chapters.length : 0, next = importAi(raw, s);
    if (Array.isArray(next.importWarnings)) warnings.push(...next.importWarnings);
    s = s && (i || set.asEp !== '0') ? asEpisode(next, ch) : next;
  });
  if (!base && parts[0].film) s = { ...s, title: { km: parts[0].film.slice(0, 80), en: s.title.en && parts[0].film } };
  if ($('ai').open) $('ai').close(); useStory(s, from); if (!from && lastEp(s) > 1) { curEp = 1; recompile(); renderScript(); paint(); }
  if (warnings.length) {
    const sample = warnings.slice(0, 3).map(w => `${w.scene ? `ឈុត ${kmNum(w.scene)} ` : ''}${w.field}: «${w.original}» → «${w.replacement}»`).join(' · ');
    notice(`⚠ កត់សម្គាល់ Import ${kmNum(warnings.length)} ចំណុច៖ ${sample}${warnings.length > 3 ? '…' : ''}`);
  }
  if (await produce()) play(startOf(from));
}

// ---------- pasted stories ----------
let pasted = null, extra = [], picked = {};
function readPaste() {
  const t = $('aiJson').value.trim(), info = $('pasteInfo'); pasted = null; $('pasteCast').replaceChildren(); $('aiPaste').disabled = true; $('aiMsg').textContent = '';
  if (!t) { info.textContent = 'ប្រើបានទាំងអត្ថបទធម្មតា រឿងមានសន្ទនា និង JSON។'; return; }
  try {
    if (/"scenes"\s*:/.test(t)) { let j; try { j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch { throw new Error('JSON មិនពេញលេញ។ សូមចម្លងចម្លើយទាំងមូលម្តងទៀត។'); } const checked = importAi(j, aiNext ? story : null); const ws = checked.importWarnings || []; pasted = { parts: () => [j] }; info.textContent = `រកឃើញ ${kmNum(j.scenes.length)} ឈុត (JSON)។${ws.length ? ` ⚠ មាន ${kmNum(ws.length)} ចំណុចត្រូវជំនួស/កាត់៖ ${ws.slice(0, 3).map(w => `${w.scene ? `ឈុត ${kmNum(w.scene)} ` : ''}${w.field} «${w.original}»→«${w.replacement}»`).join(', ')}${ws.length > 3 ? '…' : ''}` : ''}`; }
    else {
      const known = [...(aiNext ? Object.values(story.cast).map(c => ({ name: c.name.km, look: c.look })) : []), ...extra.filter(x => t.includes(x.name))], p = parseText(t, known), { cast, left } = castText(p, aiNext ? story.cast : null);
      for (const c of Object.values(cast)) if (picked[c.name] && !c.fixed) c.look = picked[c.name];
      const parts = () => textToStories(p, cast, aiNext ? story.title.km : 'រឿងថ្មី'), cutsNow = parts().flatMap(x => x.scenes), n = cutsNow.length;
      const len = p.episodes.reduce((a, e) => a + e.scenes.reduce((b, s) => b + s.beats.reduce((c, x) => c + x.text.length / 13.5 + .6, 1.7), 0), 8);
      const unsure = Object.values(cast).filter(c => c.genderUncertain && !c.fixed).map(c => c.name);
      info.textContent = `រកឃើញ ${p.episodes.length > 1 ? kmNum(p.episodes.length) + ' វគ្គ ' : ''}${kmNum(n)} ឈុត ប្រហែល ${kmNum(fmt(len))} នាទី។${unsure.length ? ` ⚠ ភេទមិនច្បាស់៖ ${unsure.join(', ')} — សូមជ្រើសរូបរាងខាងក្រោម។` : ''}${left.length ? ` តួលើស ១០ នាក់៖ ${left.join(', ')} នឹងមិនបង្ហាញទេ។` : ''}${len < 180 ? ' រឿងនេះខ្លីជាង ៣ នាទី។' : ''}`;
      const mine = Object.values(cast).filter(c => !c.fixed); const name = el('input', { placeholder: 'បន្ថែមតួ៖ ឈ្មោះដូចក្នុងរឿង', maxLength: 24 }); name.setAttribute('aria-label', 'ឈ្មោះតួអង្គដែលចង់បន្ថែម');
      const addOne = () => { const n = name.value.trim(); if (!n) return; if (!t.includes(n)) { $('aiMsg').textContent = `រក «${n}» ក្នុងរឿងមិនឃើញ។ សូមសរសេរដូចក្នុងអត្ថបទ។`; return; } extra.push({ name: n }); readPaste(); }; name.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addOne(); } };
      const r = p.story, FEEL = { happy: 'សប្បាយ', epic: 'ជោគជ័យ', sad: 'សោក', funny: 'កំប្លែង', tense: 'តានតឹង', calm: 'ស្ងប់' }, about = [['ប្រភេទ', r.label], ['តួឯក', cast.h.name], ['កន្លែងសំខាន់', PLACES[r.home]], ...(r.lowText ? [['ពេលលំបាកបំផុត', '«' + r.lowText + '»']] : []), ['ចប់ដោយអារម្មណ៍', FEEL[r.end]]];
      $('pasteCast').replaceChildren(el('div', { className: 'read' }, el('strong', { textContent: 'យល់ពីរឿងទាំងមូល' }), ...about.map(([k, v]) => el('p', {}, el('span', { textContent: k + '៖ ' }), v))), el('strong', { textContent: `តួអង្គ ${kmNum(Object.keys(cast).length)} នាក់` }), ...mine.map(c => el('label', {}, el('span', { textContent: c.genderUncertain ? `${c.name} (⚠ ភេទមិនច្បាស់)` : c.name }), select({ ...LOOK_KM, off: 'កុំបង្ហាញ' }, c.look, v => { c.look = picked[c.name] = v; c.genderUncertain = false; }, 'រូបរាងរបស់ ' + c.name))), el('div', { className: 'addcast' }, name, el('button', { type: 'button', textContent: 'បន្ថែម', onclick: addOne })), el('details', {}, el('summary', { textContent: 'មើលការកាត់ឈុត' }), el('ol', {}, ...cutsNow.map(s => el('li', { textContent: `${PLACES[s.place]} · ${TIMES[s.time]}៖ ${s.title_km || s.title_en || s.beats[0].km || s.beats[0].en}` }))))); pasted = { parts };
    }
    $('aiPaste').disabled = false;
  } catch (e) { info.textContent = e.message; }
}
$('aiJson').oninput = readPaste;
$('aiPaste').onclick = async () => { if (!pasted || busy) return; try { const parts = pasted.parts(); if (!parts.some(p => p.scenes.some(s => s.beats.some(b => b.km)))) { set.lang = 'en'; set.subs = 'en'; renderSetup(); } $('aiJson').value = ''; await acceptParts(parts, aiNext ? story : null); } catch (e) { $('aiMsg').textContent = e.message; } };

// The local writer is slow, so it runs on the server: closing the dialog or the page does not stop it.
let aiTimer = 0;
const localCall = async opt => { const r = await fetch('/api/local-story', opt), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
function showJob(j) {
  const on = j?.state === 'running', ready = j?.state === 'done'; $('aiLocal').disabled = on; $('aiJob').hidden = !on; $('aiPill').hidden = !on && !ready;
  if (on) { $('aiJobText').textContent = j.text; $('aiJobBar').style.width = Math.round(j.k * 100) + '%'; $('aiPill').textContent = `AI កំពុងសរសេរ ${kmNum(Math.round(j.k * 100))}%`; }
  if (ready) $('aiPill').textContent = 'បើករឿងថ្មីពី AI'; $('aiPill').onclick = ready ? () => takeJob(j) : () => { if (!$('ai').open) openAi(j?.next); };
}
async function watchAi() {
  clearTimeout(aiTimer); let j; try { j = (await localCall()).job; } catch { aiTimer = setTimeout(watchAi, 5000); return; }
  showJob(j);
  if (j?.state === 'running') aiTimer = setTimeout(watchAi, 1500);
  else if (j?.state === 'error') { $('aiMsg').textContent = j.error; if (!$('ai').open) notice('AI៖ ' + j.error); localCall({ method: 'DELETE' }).catch(() => {}); }
  else if (j?.state === 'done' && $('ai').open && !busy) takeJob(j);
}
async function takeJob(j) {
  if (busy) return; const same = j.previous && story.title.km === j.previous.title.km && story.scenes.length === j.previous.scenes.length;
  const base = j.next ? (same ? story : openProject(j.previous)) : null;
  showJob(null); localCall({ method: 'DELETE' }).catch(() => {}); await acceptParts([j.result], base);
}
$('aiLocal').onclick = async () => { $('aiMsg').textContent = ''; $('aiLocal').disabled = true; try { const r = await localCall({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(aiReq()) }); if (r.weak) $('aiMsg').textContent = 'ម៉ូដែល AI ក្នុងម៉ាស៊ីននេះតូច ដូច្នេះភាសាខ្មែរអាចមិនរលូន។'; watchAi(); } catch (e) { $('aiMsg').textContent = e.message; $('aiLocal').disabled = false; } };
$('aiStop').onclick = async () => { try { await localCall({ method: 'DELETE' }); } catch { /* the next poll shows the real state */ } watchAi(); };
$('aiRun').onclick = async () => {
  $('aiRun').disabled = true; $('aiMsg').textContent = 'Claude កំពុងសរសេររឿង។ អាចចំណាយពេល ១ ទៅ ៣ នាទី។';
  try { const r = await fetch('/api/story', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(aiReq()) }), j = await r.json(); if (!r.ok) throw new Error(j.error); await acceptParts([j], aiNext ? story : null); } catch (e) { $('aiMsg').textContent = e.message; } finally { $('aiRun').disabled = false; }
};
$('aiCopy').onclick = async () => { const p = storyPrompt(aiReq()); try { await navigator.clipboard.writeText(p); $('aiMsg').textContent = 'ចម្លងរួចហើយ។ សូមបិទភ្ជាប់ក្នុង AI។'; } catch { $('aiJson').value = p; $('aiJson').select(); $('aiPaste').disabled = true; $('aiMsg').textContent = 'សូមចុច Ctrl+C ដើម្បីចម្លងអត្ថបទក្នុងប្រអប់។'; } };

// ---------- files ----------
const epName = () => curEp && lastEp(story) > 1 ? ` វគ្គទី${kmNum(curEp)}` : '';
const slug = () => (curEp && lastEp(story) > 1 ? `ep${curEp}-` : '') + (story.title.en.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'khmer-story');
function download(blob, name) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
$('save').onclick = () => download(new Blob([JSON.stringify(story)], { type: 'application/json' }), slug() + '.kas.json');
$('srt').onclick = () => { if (!audio) return notice('សូមចុចចាក់រឿងម្តងសិន ដើម្បីឱ្យពេលវេលាអក្សររត់ត្រូវនឹងសម្លេង។'); const l = set.subs === 'en' ? 'en' : 'km'; download(new Blob([srt(tl, l)], { type: 'text/plain' }), `${slug()}.${l}.srt`); };
$('open').onclick = () => $('openFile').click();
$('openFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { useStory(openProject(JSON.parse(await f.text()))); notice(''); } catch (x) { notice('បើកគម្រោងមិនបាន៖ ' + (x instanceof SyntaxError ? 'ឯកសារខូច' : x.message)); } };

// Isolated Save Folder per Chrome profile (or per tab when toggled) — never mixes exports across Chrome profiles!
const EXPORT_PROFILE_KEY = 'kas-export-profile-id';
const EXPORT_TAB_KEY = 'kas-export-tab-id';
const EXPORT_SCOPE_KEY = 'kas-export-scope-mode';
function getOrMakeId(store, key, prefix) {
  try {
    let id = store.getItem(key);
    if (!id || !/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
      id = `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      store.setItem(key, id);
    }
    return id;
  } catch {
    return `${prefix}_session`;
  }
}
function exportScopeMode() {
  try { return sessionStorage.getItem(EXPORT_SCOPE_KEY) === 'tab' ? 'tab' : 'profile'; } catch { return 'profile'; }
}
function exportScopeId() {
  return exportScopeMode() === 'tab'
    ? getOrMakeId(sessionStorage, EXPORT_TAB_KEY, 'tab')
    : getOrMakeId(localStorage, EXPORT_PROFILE_KEY, 'chr');
}
const exportHeaders = (extra = {}) => ({ 'X-KAS-Profile': exportScopeId(), ...extra });

// Name and folder are chosen before rendering, so the film can be left to finish alone.
let folderOk = false;
function showFolder(f) { folderOk = f.ok; $('exportDir').textContent = f.dir; $('resetDir').hidden = f.isDefault; $('exportGo').disabled = !f.ok; $('exportMsg').textContent = f.ok ? '' : 'រក Folder នេះមិនឃើញ ឬរក្សាទុកមិនបាន។ សូមជ្រើស Folder ផ្សេង។'; }
async function folderCall(opt = {}) { const r = await fetch('/api/export-folder', { ...opt, headers: exportHeaders(opt.headers || {}) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }
const folderPost = b => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
function ensureExportScopeToggle() {
  if ($('exportScopeWrap')) return;
  const resetBtn = $('resetDir');
  if (!resetBtn) return;
  const chk = el('input', { type: 'checkbox', id: 'exportTabOnly', checked: exportScopeMode() === 'tab' });
  chk.onchange = async () => {
    try { sessionStorage.setItem(EXPORT_SCOPE_KEY, chk.checked ? 'tab' : 'profile'); } catch { /* ignore */ }
    try { showFolder(await folderCall()); } catch (e) { $('exportMsg').textContent = e.message; }
  };
  const wrap = el('label', { id: 'exportScopeWrap', className: 'hint', style: 'display:flex;gap:7px;align-items:center;margin-top:4px;cursor:pointer' },
    chk,
    el('span', { textContent: 'Folder ដាច់ដោយឡែកសម្រាប់ផ្ទាំងនេះ (Tab តែមួយ) — បិទ = ដាច់តាម Chrome Profile' }),
  );
  resetBtn.after(wrap);
}
$('export').onclick = async () => {
  pause(); const d = new Date(), p = n => String(n).padStart(2, '0');
  ensureExportScopeToggle();
  $('exportName').value = `${story.title.km}${epName()} ${set.ratio.replace(':', 'x')} ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  if ($('exportQuality')) $('exportQuality').value = set.exportQuality || '1080p';
  if ($('exportEco')) $('exportEco').checked = Boolean(set.exportEco);
  try { showFolder(await folderCall()); $('exportBox').showModal(); } catch { notice('ភ្ជាប់ Server មិនបាន។ សូមបើក start-cluster.bat ម្តងទៀត។'); }
};
$('pickDir').onclick = async () => {
  $('pickDir').disabled = $('exportGo').disabled = true; $('exportMsg').textContent = 'សូមជ្រើស Folder ក្នុងផ្ទាំង Windows ដែលបើកឡើង។';
  try { showFolder(await folderCall(folderPost({}))); } catch (e) { $('exportMsg').textContent = e.message; $('exportGo').disabled = !folderOk; } finally { $('pickDir').disabled = false; }
};
$('resetDir').onclick = async () => { try { showFolder(await folderCall(folderPost({ reset: true }))); } catch (e) { $('exportMsg').textContent = e.message; } };
$('exportNo').onclick = () => $('exportBox').close();
$('exportForm').onsubmit = e => {
  e.preventDefault();
  if ($('exportGo').disabled) return;
  if ($('exportQuality')) { const qv = $('exportQuality').value; set.exportQuality = ['2160p', '1440p', '1080p', '1080p24', '720p', '720p24'].includes(qv) ? qv : '1080p'; persist(); }
  if ($('exportEco')) { set.exportEco = Boolean($('exportEco').checked); persist(); }
  $('exportBox').close();
  runExport($('exportName').value.trim() || slug());
};
function releaseDoneVideo() {
  const v = $('doneVideo');
  if (!v) return;
  try { v.pause(); } catch { /* ignore */ }
  v.removeAttribute('src');
  try { v.load(); } catch { /* ignore */ }
}
async function runExport(name) {
  if ((!audio || dirty) && !(await produce())) return; pause();
  if (failedVoices) return; // the notice already offers a retry; never export a film with missing voices
  const quality = ['2160p', '1440p', '1080p', '1080p24', '720p', '720p24'].includes(set.exportQuality) ? set.exportQuality : '1080p';
  const job = startBusy(`កំពុង Export វីដេអូ (${quality})`), started = performance.now();
  let res = null, doneMeta = null, errObj = null;
  try {
    res = await exportMp4({
      tl, audio, ratio: set.ratio, subs: set.subs, quality, eco: Boolean(set.exportEco),
      streamSave: { name, headers: exportHeaders() },
      cancelled: () => job.stop,
      onProgress: (k, meta) => {
        const left = meta?.etaSec || (k > .03 ? (performance.now() - started) / k * (1 - k) / 1000 : 0);
        const speed = meta?.fps ? ` · ${meta.fps} fps (${meta.encoder})` : '';
        step(`កំពុង Export ${quality} · ${kmNum(Math.round(k * 100))}%${speed}${left ? ` · នៅសល់ ${fmt(left)}` : ''}`, k);
      },
    });
    if (!res) return;
    if (res.streamed) {
      doneMeta = { j: res, size: res.size || 0 };
    } else {
      step('កំពុងរក្សាទុក', 1);
      const r = await fetch('/api/export/' + encodeURIComponent(name), { method: 'PUT', headers: exportHeaders(), body: res });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'រក្សាទុកមិនបាន');
      doneMeta = { j, size: res.size || 0 };
    }
  } catch (e) {
    errObj = e;
    console.error(e);
  } finally {
    endBusy();
    paint();
    requestAnimationFrame(() => paint());
  }
  if (errObj) {
    if (res instanceof Blob) download(res, slug() + '.mp4');
    notice(`Export មានបញ្ហា៖ ${errObj.message}។${res instanceof Blob ? ' វីដេអូត្រូវបានដាក់ក្នុង Downloads ជំនួស។' : ''}`);
    return;
  }
  if (doneMeta) {
    const { j, size } = doneMeta;
    const v = $('doneVideo');
    v.hidden = false;
    v.onerror = () => {
      v.hidden = true;
      $('doneInfo').textContent = `✅ រក្សាទុករួចរាល់! ${fmt(tl.dur)} · ${(size / 1e6).toFixed(1)} MB · ${$('exportDir').textContent}\\${j.name} (ចុច «បើក Folder» ដើម្បីចាក់មើល)`;
    };
    $('doneInfo').textContent = `${fmt(tl.dur)} · ${(size / 1e6).toFixed(1)} MB · ${quality} · ${$('exportDir').textContent}\\${j.name}`;
    $('doneLink').href = j.url + '?dl=1';
    $('doneLink').download = j.name;
    // Skip auto-loading huge >250 MB videos into WebView2's inline <video> decoder to prevent black/dark compositor resets
    if (size > 250 * 1e6) {
      releaseDoneVideo();
      v.hidden = true;
      $('doneInfo').textContent = `${fmt(tl.dur)} · ${(size / 1e6).toFixed(1)} MB · ${quality} · ${$('exportDir').textContent}\\${j.name} (វីដេអូធំ — ចុច «បើក Folder» ដើម្បីចាក់មើលដោយរលូន!)`;
    } else {
      v.src = j.url;
    }
    if (!$('done').open) $('done').showModal();
  }
}
$('doneFolder').onclick = () => fetch('/api/open-exports', { method: 'POST', headers: exportHeaders() });
$('done').onclose = () => {
  releaseDoneVideo();
  paint();
  requestAnimationFrame(() => paint());
};

// ---------- thumbnails ----------
// What was typed and picked is kept for each cover while the page is open.
const covers = new Map(); let th = null;
const cover = s => { const key = story.id + '|' + set.lang + '|' + s.key; let o = covers.get(key); if (!o) covers.set(key, o = { title: s.title, sub: s.sub, ep: s.ep, part: s.part, pick: null, flip: false }); o.list ??= null; if (o.tl !== th.tl) { o.tl = th.tl; o.list = moments(th.tl, s.has); } if (!o.list.some(m => m.id === o.pick)) o.pick = o.list[0]?.id; return o; };
const coverOpts = (o, more = {}) => ({ ...o, pick: o.list.find(m => m.id === o.pick), ratio: th.ratio, lang: set.lang, ...more });
const thumbName = o => `${story.title.km}${o.ep ? ` វគ្គទី${kmNum(o.ep)}` : ''}${o.part ? ` ភាគទី${kmNum(o.part)}` : ''} Thumbnail ${th.ratio.replace(':', 'x')}`;
function paintThumb() { const o = cover(th.now); if (o.pick) drawThumb($('thumbCanvas'), th.tl, coverOpts(o, { width: thumbSize(th.ratio)[0] / 2 })); }
let thumbWait = 0; const paintSoon = () => { cancelAnimationFrame(thumbWait); thumbWait = requestAnimationFrame(paintThumb); };
function showPicks() {
  const o = cover(th.now), pick = m => { o.pick = m.id; for (const b of $('thumbPicks').children) b.setAttribute('aria-checked', String(b.dataset.id === m.id)); paintThumb(); };
  $('thumbPicks').replaceChildren(...o.list.map((m, i) => { const c = document.createElement('canvas'); drawThumb(c, th.tl, coverOpts(o, { pick: m, ratio: '16:9', width: 200, plain: true })); const b = el('button', { type: 'button', title: m.sg.scene.title.km, onclick: () => pick(m) }, c); b.dataset.id = m.id; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `រូបទី ${kmNum(i + 1)}៖ ${m.sg.scene.title.km}`); b.setAttribute('aria-checked', String(m.id === o.pick)); return b; }));
}
function showCover(key) {
  th.now = th.list.find(s => s.key === key) || th.list[0]; const o = cover(th.now); $('thumbScope').value = th.now.key; $('thumbTitle').value = o.title; $('thumbSub').value = o.sub; $('thumbEp').value = o.ep || ''; $('thumbPart').value = o.part || ''; $('thumbMsg').textContent = ''; showPicks(); paintThumb();
}
function thumbRatio(r) { th.ratio = r; radio($('thumbRatio'), [['16:9', '16:9'], ['9:16', '9:16'], ['1:1', '1:1']], r, thumbRatio); for (const b of $('thumbRatio').children) b.type = 'button'; const [w, h] = thumbSize(r); $('thumbCanvas').style.setProperty('--ar', w / h); if (th.now) paintThumb(); }
function openThumbModal() {
  if (!story || busy) return;
  pause();
  const savedCfg = getActiveThumbConfig();
  if (savedCfg.style && cinemaConfig && ['classic', 'vs', 'closeup'].includes(savedCfg.style)) {
    cinemaConfig.thumbStyle = savedCfg.style;
    saveCinemaConfig();
  }
  const initialRatio = savedCfg.ratio && savedCfg.ratio !== 'auto' ? savedCfg.ratio : set.ratio;
  th = { tl: thumbTimeline(story, set.lang), list: scopes(story, set.lang), ratio: initialRatio, now: null };
  $('thumbScope').replaceChildren(...th.list.map(s => el('option', { value: s.key, textContent: s.label })));
  $('thumbAll').hidden = th.list.length < 2;
  $('thumbAll').textContent = `រក្សាទុកទាំងអស់ (${kmNum(th.list.length)} រូប)`;
  const ch = tl?.segs.find(s => s.scene && pos < s.t1)?.scene.chapter;
  let targetKey = pos > 5 && th.list.some(s => s.key === 'part' + ch) ? 'part' + ch : curEp && th.list.some(s => s.key === 'ep' + curEp) ? 'ep' + curEp : 'all';
  if (savedCfg.storyId === story.id && th.list.some(s => s.key === savedCfg.scopeKey)) {
    targetKey = savedCfg.scopeKey;
    const sc = th.list.find(s => s.key === targetKey);
    if (sc) {
      const o = cover(sc);
      if (savedCfg.title) o.title = savedCfg.title;
      o.sub = savedCfg.sub || '';
      o.ep = savedCfg.ep || 0;
      o.part = savedCfg.part || 0;
      o.flip = Boolean(savedCfg.flip);
      if (savedCfg.pickId && o.list.some(m => m.id === savedCfg.pickId)) o.pick = savedCfg.pickId;
    }
  }
  thumbRatio(initialRatio);
  if (!$('thumbBox').open) $('thumbBox').showModal();
  showCover(targetKey);
}
$('thumb').onclick = openThumbModal;
$('thumbScope').onchange = e => showCover(e.target.value);
for (const [id, k] of [['thumbTitle', 'title'], ['thumbSub', 'sub'], ['thumbEp', 'ep'], ['thumbPart', 'part']]) $(id).oninput = e => { const n = k === 'ep' || k === 'part', v = e.target.value; cover(th.now)[k] = n ? Math.max(0, Math.min(999, Math.trunc(+v) || 0)) : v.replace(/\s+/g, ' '); paintSoon(); };
$('thumbFlip').onclick = () => { const o = cover(th.now); o.flip = !o.flip; showPicks(); paintThumb(); };
$('thumbReset').onclick = () => { Object.assign(cover(th.now), { title: th.now.title, sub: th.now.sub, ep: th.now.ep, part: th.now.part }); showCover(th.now.key); };
$('thumbForm').onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); };
async function saveThumbs(list) {
  const off = v => { for (const id of ['thumbSave', 'thumbAll', 'thumbScope']) $(id).disabled = v; }, names = []; let lost = 0; off(true); $('thumbMsg').textContent = '';
  try {
    for (const s of list) {
      if (list.length > 1) { $('thumbMsg').textContent = `កំពុងរក្សាទុក ${kmNum(names.length + 1)}/${kmNum(list.length)}`; await new Promise(r => setTimeout(r, 20)); }
      const o = cover(s), c = document.createElement('canvas'); if (!o.pick) continue; drawThumb(c, th.tl, coverOpts(o)); const blob = await toJpeg(c), name = thumbName(o);
      try { const r = await fetch('/api/export/' + encodeURIComponent(name) + '?ext=jpg', { method: 'PUT', headers: exportHeaders({ 'Content-Type': blob.type || 'image/jpeg' }), body: blob }), j = await r.json(); if (!r.ok || !/\.jpe?g$/i.test(j.name || '')) throw new Error(j.error || 'unexpected extension'); names.push(j.name); } catch { lost++; download(blob, name + '.jpg'); names.push(name + '.jpg'); }
    }
    const dir = lost ? 'Downloads' : (await folderCall()).dir; $('thumbMsg').textContent = list.length > 1 ? `រក្សាទុក ${kmNum(names.length)} រូបរួចហើយ ក្នុង ${dir}` : `រក្សាទុករួចហើយ៖ ${dir}\\${names[0]}`;
  } catch (e) { console.error(e); $('thumbMsg').textContent = 'រក្សាទុកមិនបាន៖ ' + e.message; } finally { off(false); }
}
$('thumbSave').onclick = () => saveThumbs([th.now]); $('thumbAll').onclick = () => saveThumbs(th.list);
$('thumbSaveBatch').onclick = async () => {
  if (!th?.now || !story) return;
  const o = cover(th.now);
  const cfg = {
    ratio: ['16:9', '9:16', '1:1'].includes(th.ratio) ? th.ratio : 'auto',
    style: cinemaConfig?.thumbStyle || 'classic',
    flip: Boolean(o.flip),
    scopeKey: th.now.key || 'all',
    storyId: story.id || '',
    pickId: o.pick || '',
    title: o.title || '',
    sub: o.sub || '',
    ep: o.ep || 0,
    part: o.part || 0,
  };
  const b = $('thumbSaveBatch');
  b.disabled = true;
  try {
    const r = await saveBrandThumbSettings({ enabled: true, thumbConfig: cfg });
    window.dispatchEvent(new CustomEvent('kas-thumb-batch-updated', { detail: cfg }));
    $('thumbMsg').textContent = r.ok
      ? `💾 បាន Save ការកំណត់ Thumbnail (${cfg.ratio} · ${cfg.style}) ទៅ Batch រួចរាល់!`
      : `💾 បាន Save បណ្តោះអាសន្ន (${cfg.ratio} · ${cfg.style}) — ${r.error || 'offline'}`;
  } catch (e) {
    $('thumbMsg').textContent = `⚠ Save ទៅ Batch មិនបាន៖ ${e.message}`;
  } finally {
    b.disabled = false;
  }
};
$('thumbFolder').onclick = () => fetch('/api/open-exports', { method: 'POST', headers: exportHeaders() });

// ---------- start ----------
renderSetup(); mountMinutePicker({ set, persist }); $('play').innerHTML = ICON.play;
await Promise.all(['400 20px "Kantumruy Pro"', '600 20px "Kantumruy Pro"', '700 20px "Kantumruy Pro"', '400 20px "Moul"'].flatMap(f => [document.fonts.load(f, 'កខគ'), document.fonts.load(f, 'abc')]));
applyRatio();
await loadAiAssets();
let saved = null; try { const s = read('kas-story'); if (s.v) saved = openProject(s); } catch { /* ignore a damaged autosave */ }
useStory(saved || buildStory({ genre: set.genre === 'ai' ? 'farm' : set.genre, arcs: set.arcs, seed: 7 }));
watchAi();
window.studio = { get tl() { return tl; }, get story() { return story; }, get audio() { return audio; }, get playing() { return Boolean(playing); }, pause, stage, go, set, paint, drawStrip, openThumbModal };
initAiDraw({ getStory: () => story, getSceneIndex: () => curScene, edited, renderScript, readPaste, recompile, paint, drawStrip, useStory, openProject, notice, stage });
