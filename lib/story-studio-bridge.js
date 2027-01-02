// Isolated integration bridge for `story-studio` (from story-studio.zip, MIT License).
// Lives isolated under `.agents/skills/story-studio/` (shares `cartoon-shorts-kit/node_modules` via junction;
// never pollutes root package.json or Desktop auto-update!).
// Features: 24 handcrafted 3D sets, 53 3D props, 1,595 Fluent Emoji SVG stickers, 56 motions, 27 cameras,
// 49 synthesized SFX (`sfx.py`), 7 music moods, 3,686,400 human combos, AND `reel-maker` 3D blocky engine!
import { createReadStream, existsSync } from 'node:fs';
import { cp, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { speakEdgeTts } from './edge-tts-service.js';
import { resolveFfmpeg } from './voxcpm-audio.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SS_DIR = path.join(ROOT, '.agents', 'skills', 'story-studio');
const CLI_PATH = path.join(SS_DIR, 'studio', 'cli.mjs');
const OUT_DIR = path.join(SS_DIR, 'out');
const TTS_CACHE = path.join(OUT_DIR, 'tts_cache');
const META_PATH = path.join(OUT_DIR, 'story_studio_meta.json');
const REEL_SAMPLE = path.join(SS_DIR, 'studio', 'engines', 'reel-maker', 'starter', 'reel.json');

let activeTask = null; // { kind, startedAt, status, exitCode, progress, logs[] }
let activeChild = null;
let activeCancelled = false;
let cachedCatalog = null;
let cachedPyNumpy = null;

function sendJson(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readJson(req, limit = 8_000_000) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Request body too large');
    chunks.push(c);
  }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}

function getPyBin() {
  return process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
}

function hasPythonNumpy() {
  if (cachedPyNumpy !== null) return cachedPyNumpy;
  try {
    const r = spawnSync(getPyBin(), ['-c', 'import numpy'], { windowsHide: true, timeout: 4000 });
    cachedPyNumpy = r.status === 0;
  } catch {
    cachedPyNumpy = false;
  }
  return cachedPyNumpy;
}

function hasFfprobe() {
  try {
    const r = spawnSync('ffprobe', ['-version'], { windowsHide: true, timeout: 3000 });
    return r.status === 0;
  } catch {
    return false;
  }
}

function hasChrome() {
  if (process.env.CHROME || process.env.STUDIO_BROWSER) return true;
  if (process.platform === 'win32') {
    return existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
      || existsSync('C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe');
  }
  return true;
}

const KH_PLACE_TO_STUDIO_SET = Object.freeze({
  angkor: 'temple',
  bayon: 'temple',
  taprohm: 'temple',
  preahvihear: 'temple',
  watphnom: 'temple',
  kohrong: 'beach',
  kep: 'beach',
  tonlesap: 'river',
  kratie: 'river',
  yeaklaom: 'river',
  chaktomuk: 'river',
  bokor: 'mountain',
  mondulkiri: 'mountain',
  kulen: 'forest',
  cardamom: 'forest',
  indep: 'road',
  pubstreet: 'nightmarket',
  kampot: 'farm',
  battambang: 'field',
  kohdach: 'village',
});

/** Map Khmer Animator `wp_kh_*` landmarks onto valid Story Studio `SETS` keys so scenes render with 0 fallback warnings. */
export function mapKhmerPlaceForStoryStudio(place) {
  const key = String(place || 'village').trim();
  const m = /^wp_kh_([a-z0-9_]+?)(?:_(?:dawn|golden|mystic|neon|stormy))?$/i.exec(key);
  if (!m) return key || 'village';
  return KH_PLACE_TO_STUDIO_SET[m[1].toLowerCase()] || 'village';
}

/** Normalize Khmer Animator Studio internal story OR Twenty4 JSON into Story Studio's exact format. */
export function toTwenty4Story(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw.story && typeof raw.story === 'object' ? raw.story : raw;
  const rawScenes = Array.isArray(src.scenes) ? src.scenes : [];
  if (!rawScenes.length) return null;

  let castArr = [];
  if (Array.isArray(src.cast)) {
    castArr = src.cast.map(c => ({ role: c.role || c.id || 'h', look: String(c.look || 'farmer') }));
  } else if (src.cast && typeof src.cast === 'object') {
    castArr = Object.entries(src.cast).map(([role, c]) => ({
      role,
      look: String(c?.look || 'farmer'),
    }));
  }

  const scenes = rawScenes.map((s, idx) => {
    const props = (Array.isArray(s.props) ? s.props : []).map((p, pi) => {
      if (typeof p === 'string') return { name: p, x: pi % 2 === 0 ? -0.95 : 0.95 };
      return { ...p, name: p.name || p.type || 'rock', x: typeof p.x === 'number' ? p.x : (pi % 2 === 0 ? -0.95 : 0.95) };
    });
    const actors = (Array.isArray(s.actors) ? s.actors : []).map((a, ai) => ({
      ...a,
      role: a.role || a.id || 'h',
      x: typeof a.x === 'number' ? a.x : (ai === 0 ? -0.5 : 0.5),
    }));
    const beats = (Array.isArray(s.beats) ? s.beats : []).map(b => {
      const rawActs = Array.isArray(b.actions) ? b.actions : (Array.isArray(b.acts) ? b.acts : []);
      const actions = rawActs.map(a => {
        if (typeof a === 'string') {
          const m = /^([hfex]):([a-z_]+)(?:!([a-z_]+))?$/i.exec(a.trim());
          if (m) return { role: m[1], action: m[2], emotion: m[3] || 'neutral', move_to: null };
          return { role: 'h', action: a, emotion: 'neutral', move_to: null };
        }
        return {
          role: a.role || a.id || 'h',
          action: a.action || 'idle',
          emotion: a.emotion || 'neutral',
          move_to: a.move_to ?? a.to ?? null,
        };
      });
      return {
        who: b.who || 'n',
        km: b.km ?? b.text ?? '',
        en: b.en ?? b.text ?? '',
        ...(typeof b.duration === 'number' ? { duration: b.duration } : {}),
        actions,
      };
    });
    return {
      place: mapKhmerPlaceForStoryStudio(s.place || 'village'),
      time: s.time || 'day',
      weather: s.weather || 'clear',
      mood: s.mood || 'calm',
      cut: s.cut || 'cut',
      ...(s.camera ? { camera: s.camera } : {}),
      ...(typeof s.seed === 'number' ? { seed: s.seed } : {}),
      ...(typeof s.duration === 'number' ? { duration: s.duration } : {}),
      ...(Array.isArray(s.sfx) ? { sfx: s.sfx } : {}),
      actors,
      props,
      beats,
      title_km: s.title?.km || s.title_km || `ឈុត ${idx + 1}`,
    };
  });

  const titleKm = String(src.title?.km || src.title_km || src.title || 'Story Studio Short').slice(0, 80);
  const titleEn = String(src.title?.en || src.title_en || titleKm).slice(0, 80);
  return {
    title: titleKm,
    title_km: titleKm,
    title_en: titleEn,
    music: src.music || 'auto',
    cast: castArr,
    scenes,
  };
}

function measureAudioSec(filePath, ffmpegBin) {
  const r = spawnSync(ffmpegBin, ['-i', filePath, '-f', 'null', '-'], { encoding: 'utf8', windowsHide: true, timeout: 8000 });
  const m = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(String(r.stderr || ''));
  if (!m) return 2.8;
  return Math.max(0.5, Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
}

export function resolveSafeStoryStudioFile(relName) {
  const clean = String(relName || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!clean || clean.includes('..') || !/^[A-Za-z0-9._-]+\.(mp4|png|jpg|json)$/i.test(clean)) return null;
  const abs = path.resolve(OUT_DIR, clean);
  if (!abs.startsWith(path.resolve(OUT_DIR) + path.sep)) return null;
  return abs;
}

export function cancelStoryStudioTask() {
  if (!activeTask || activeTask.status !== 'running') return false;
  activeCancelled = true;
  activeTask.status = 'cancelled';
  activeTask.exitCode = -1;
  activeTask.logs.push('⏹ បានបោះបង់ដោយអ្នកប្រើ (Cancelled)');
  if (activeChild && !activeChild.killed) {
    try {
      if (process.platform === 'win32' && activeChild.pid) {
        spawnSync('taskkill', ['/PID', String(activeChild.pid), '/T', '/F'], { windowsHide: true });
      } else {
        activeChild.kill('SIGTERM');
      }
    } catch { /* ignore */ }
  }
  activeChild = null;
  return true;
}

export async function getStoryStudioStatus() {
  const installed = existsSync(CLI_PATH) && existsSync(path.join(SS_DIR, 'studio', 'Story.tsx'));
  const depsReady = existsSync(path.join(SS_DIR, 'node_modules', 'remotion'))
    && existsSync(path.join(SS_DIR, 'node_modules', 'three'));
  const pyNumpy = hasPythonNumpy();
  const ffprobeOk = hasFfprobe();
  const ffmpegOk = Boolean(resolveFfmpeg());
  const chromeOk = hasChrome();
  const latestMp4 = path.join(OUT_DIR, 'story_studio_latest.mp4');
  const hasMp4 = existsSync(latestMp4);
  let mp4MtimeMs = 0;
  let mp4Size = 0;
  let meta = null;
  if (hasMp4) {
    const st = await stat(latestMp4).catch(() => null);
    mp4MtimeMs = st ? Math.round(st.mtimeMs) : 0;
    mp4Size = st ? st.size : 0;
    try {
      if (existsSync(META_PATH)) meta = JSON.parse(await readFile(META_PATH, 'utf8'));
    } catch { /* ignore */ }
  }

  return {
    installed,
    depsReady,
    pyNumpy,
    ffmpegOk,
    ffprobeOk,
    chromeOk,
    readyToRender: installed && depsReady && pyNumpy && ffmpegOk && ffprobeOk,
    counts: {
      places: 24,
      mappedPlaceNames: 97,
      props3d: 54,
      stickers: 1595,
      animals: 35,
      motions: 79,
      cameras: 27,
      sfx: 49,
      musicMoods: 7,
      humanCombos: 3686400,
    },
    reelMakerReady: existsSync(REEL_SAMPLE),
    latestMp4Url: hasMp4 ? '/api/story-studio/file/story_studio_latest.mp4' : '',
    mp4MtimeMs,
    mp4Size,
    meta,
    activeTask: activeTask ? {
      kind: activeTask.kind,
      status: activeTask.status,
      exitCode: activeTask.exitCode,
      startedAt: activeTask.startedAt,
      progress: activeTask.progress || null,
      tail: activeTask.logs.slice(-26).join('\n'),
    } : null,
  };
}

function runCliJson(args, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI_PATH, ...args], {
      cwd: SS_DIR,
      windowsHide: true,
      env: { ...process.env },
    });
    const out = [];
    const err = [];
    const timer = setTimeout(() => { try { child.kill(); } catch { /* ignore */ } reject(new Error('CLI timeout')); }, timeoutMs);
    child.stdout.on('data', d => out.push(d));
    child.stderr.on('data', d => err.push(d));
    child.on('error', e => { clearTimeout(timer); reject(e); });
    child.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) reject(new Error(Buffer.concat(err).toString('utf8').slice(0, 300) || `exit ${code}`));
      else resolve(Buffer.concat(out).toString('utf8'));
    });
  });
}

function startStoryStudioRender({ story, size = '720x1280', subtitles = 'line', lang = 'km', music = 'auto', preview = true, withVoice = true } = {}) {
  if (activeTask && activeTask.status === 'running') {
    throw new Error(`កំពុងដំណើរការ ${activeTask.kind} — សូមរង់ចាំឬចុច Cancel សិន!`);
  }
  const t24 = toTwenty4Story(story);
  if (!t24) throw new Error('គ្មានឈុតរឿងសម្រាប់ Render ទេ');

  const safeSize = /^\d{3,4}x\d{3,4}$/.test(size) ? size : '720x1280';
  const safeSubs = ['word', 'line', 'off'].includes(subtitles) ? subtitles : 'line';
  const safeLang = lang === 'en' ? 'en' : 'km';
  const safeMusic = /^[a-z]+$/.test(music) ? music : 'auto';
  const autoConc = Math.max(2, Math.min(8, Math.floor((os.cpus()?.length || 4) / 2)));

  const task = {
    kind: 'story-studio-mp4',
    startedAt: Date.now(),
    status: 'running',
    exitCode: null,
    progress: { stage: 'init', pct: 4, label: 'កំពុងរៀបចំ Story Studio...' },
    logs: [],
  };
  activeTask = task;
  activeCancelled = false;

  const setProg = (stage, pct, label) => {
    task.progress = { stage, pct: Math.max(0, Math.min(100, Math.round(pct))), label };
  };
  const pushLog = chunk => {
    for (const l of String(chunk || '').split(/\r?\n/).filter(Boolean)) {
      const m = /Rendered\s+(\d+)\s*\/\s*(\d+)/i.exec(l);
      if (m) {
        const done = Number(m[1]) || 0;
        const tot = Math.max(1, Number(m[2]) || 1);
        setProg('render', 32 + (done / tot) * 62, `Render ${done}/${tot} frames`);
      }
      task.logs.push(l.slice(0, 260));
      if (task.logs.length > 200) task.logs.shift();
    }
  };
  const runCmd = (bin, args, cwd = SS_DIR) => new Promise(resolve => {
    if (activeCancelled) return resolve(-1);
    const child = spawn(bin, args, { cwd, windowsHide: true, env: { ...process.env } });
    activeChild = child;
    child.stdout?.on('data', pushLog);
    child.stderr?.on('data', pushLog);
    child.on('error', err => { activeChild = null; pushLog(`ERR: ${err.message}`); resolve(1); });
    child.on('close', c => { if (activeChild === child) activeChild = null; resolve(activeCancelled ? -1 : (c ?? 1)); });
  });

  (async () => {
    await mkdir(OUT_DIR, { recursive: true });
    await mkdir(TTS_CACHE, { recursive: true });
    const storyPath = path.join(OUT_DIR, 'ss_active_story.json');
    const outMp4 = path.join(OUT_DIR, 'story_studio_latest.mp4');
    await writeFile(storyPath, JSON.stringify(t24, null, 2), 'utf8');

    let voicePath = '';
    if (withVoice) {
      const ffmpegBin = resolveFfmpeg() || 'ffmpeg';
      const lines = [];
      for (const sc of t24.scenes) {
        for (const b of sc.beats || []) {
          const txt = String(safeLang === 'km' ? (b.km || b.en) : (b.en || b.km)).trim();
          if (txt) lines.push({ who: b.who || 'n', text: txt });
        }
      }
      if (lines.length) {
        setProg('tts', 8, `Edge TTS 0/${lines.length}...`);
        pushLog(`🎙️ Parallel Edge TTS x6 (${lines.length} lines · ${safeLang})...`);
        const results = new Array(lines.length).fill(null);
        let next = 0;
        let done = 0;
        const worker = async () => {
          while (!activeCancelled) {
            const i = next++;
            if (i >= lines.length) break;
            const ln = lines[i];
            const voice = ln.who === 'f' ? 'Charon' : 'Aoede';
            const isNar = ln.who === 'n';
            const hash = crypto.createHash('sha1').update(`${safeLang}|${voice}|${isNar ? 1 : 0}|${ln.text}`).digest('hex').slice(0, 16);
            const cached = path.join(TTS_CACHE, `${hash}.mp3`);
            const tmp = path.join(OUT_DIR, `ss_ln_${i}.mp3`);
            try {
              if (existsSync(cached)) await cp(cached, tmp, { force: true });
              else {
                const tts = await speakEdgeTts({ text: ln.text, voice, isNarrator: isNar, languageCode: safeLang === 'km' ? 'km-KH' : 'en-US' });
                await writeFile(cached, tts.buffer);
                await writeFile(tmp, tts.buffer);
              }
              const dur = measureAudioSec(tmp, ffmpegBin);
              results[i] = { path: tmp, dur };
            } catch (e) {
              pushLog(`WARN TTS #${i + 1}: ${e.message}`);
            }
            done++;
            setProg('tts', 8 + (done / lines.length) * 18, `TTS ${done}/${lines.length}`);
          }
        };
        await Promise.all(Array.from({ length: Math.min(6, lines.length) }, () => worker()));
        if (activeCancelled) return;
        const okClips = results.filter(Boolean);
        if (okClips.length) {
          const listPath = path.join(OUT_DIR, 'ss_concat.txt');
          await writeFile(listPath, okClips.map(c => `file '${c.path.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
          voicePath = path.join(OUT_DIR, 'ss_voice.mp3');
          const cc = await runCmd(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c:a', 'libmp3lame', '-b:a', '128k', voicePath]);
          if (cc !== 0 || !existsSync(voicePath)) voicePath = '';
        }
      }
    }
    if (activeCancelled) return;

    setProg('render', 30, `Story Studio Render (x${autoConc} workers)...`);
    const cliArgs = [
      CLI_PATH, 'render', storyPath, outMp4,
      '--size', safeSize,
      '--subtitles', safeSubs,
      '--lang', safeLang,
      '--music', safeMusic,
      '--concurrency', String(autoConc),
    ];
    if (preview) cliArgs.push('--preview');
    if (voicePath) cliArgs.push('--voice', voicePath);

    pushLog(`> node studio/cli.mjs render ... --size ${safeSize}${preview ? ' --preview' : ''} --concurrency ${autoConc}`);
    const code = await runCmd(process.execPath, cliArgs);
    if (activeCancelled) return;
    if (code !== 0 || !existsSync(outMp4)) {
      task.status = 'error';
      task.exitCode = code;
      setProg('error', 0, `Render បរាជ័យ (exit ${code})`);
      return;
    }

    await writeFile(META_PATH, JSON.stringify({
      titleKm: t24.title_km,
      engine: 'story-studio',
      hasAudio: true,
      scenes: t24.scenes.length,
      renderedAt: Date.now(),
    }, null, 2), 'utf8').catch(() => {});

    const sec = Math.round((Date.now() - task.startedAt) / 1000);
    task.status = 'done';
    task.exitCode = 0;
    setProg('done', 100, `រួចរាល់ (${sec}s)`);
    pushLog(`DONE in ${sec}s: out/story_studio_latest.mp4`);
  })().catch(e => {
    if (activeCancelled) return;
    task.status = 'error';
    task.exitCode = 1;
    setProg('error', 0, e.message);
    pushLog(`ERR: ${e.message}`);
  });

  return task;
}

function startReelMakerRender({ reel = null, preview = true } = {}) {
  if (activeTask && activeTask.status === 'running') {
    throw new Error(`កំពុងដំណើរការ ${activeTask.kind} — សូមរង់ចាំឬចុច Cancel សិន!`);
  }
  const task = {
    kind: 'reel-maker-mp4',
    startedAt: Date.now(),
    status: 'running',
    exitCode: null,
    progress: { stage: 'reel', pct: 12, label: 'កំពុង Render Reel-Maker 3D...' },
    logs: [],
  };
  activeTask = task;
  activeCancelled = false;

  const pushLog = chunk => {
    for (const l of String(chunk || '').split(/\r?\n/).filter(Boolean)) {
      task.logs.push(l.slice(0, 260));
      if (task.logs.length > 200) task.logs.shift();
    }
  };

  (async () => {
    await mkdir(OUT_DIR, { recursive: true });
    const outMp4 = path.join(OUT_DIR, 'story_studio_latest.mp4');
    const args = [CLI_PATH, 'reel'];
    if (reel && typeof reel === 'object') {
      const rp = path.join(OUT_DIR, 'ss_reel_input.json');
      await writeFile(rp, JSON.stringify(reel, null, 2), 'utf8');
      args.push(rp);
    }
    args.push(outMp4);
    if (preview) args.push('--preview');

    pushLog(`> node studio/cli.mjs ${args.slice(1).join(' ')}`);
    const code = await new Promise(resolve => {
      const child = spawn(process.execPath, args, { cwd: SS_DIR, windowsHide: true, env: { ...process.env } });
      activeChild = child;
      child.stdout?.on('data', pushLog);
      child.stderr?.on('data', pushLog);
      child.on('error', e => { activeChild = null; pushLog(`ERR: ${e.message}`); resolve(1); });
      child.on('close', c => { if (activeChild === child) activeChild = null; resolve(activeCancelled ? -1 : (c ?? 1)); });
    });
    if (activeCancelled) return;
    if (code !== 0 || !existsSync(outMp4)) {
      task.status = 'error';
      task.exitCode = code;
      task.progress = { stage: 'error', pct: 0, label: `Reel render បរាជ័យ (exit ${code})` };
      return;
    }
    await writeFile(META_PATH, JSON.stringify({
      titleKm: reel?.title || 'Reel-Maker 3D',
      engine: 'reel-maker',
      hasAudio: true,
      renderedAt: Date.now(),
    }, null, 2), 'utf8').catch(() => {});
    const sec = Math.round((Date.now() - task.startedAt) / 1000);
    task.status = 'done';
    task.exitCode = 0;
    task.progress = { stage: 'done', pct: 100, label: `រួចរាល់ (${sec}s)` };
    pushLog(`DONE in ${sec}s: out/story_studio_latest.mp4`);
  })().catch(e => {
    if (activeCancelled) return;
    task.status = 'error';
    task.exitCode = 1;
    task.progress = { stage: 'error', pct: 0, label: e.message };
  });

  return task;
}

export async function handleStoryStudio(req, res, p) {
  if (!p.startsWith('/api/story-studio/')) return false;

  if (req.method === 'GET' && p === '/api/story-studio/status') {
    return sendJson(res, 200, await getStoryStudioStatus()), true;
  }

  if (req.method === 'GET' && p === '/api/story-studio/catalog') {
    try {
      if (!cachedCatalog) cachedCatalog = JSON.parse(await runCliJson(['list'], 15000));
      return sendJson(res, 200, cachedCatalog), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (req.method === 'GET' && p === '/api/story-studio/reel-sample') {
    try {
      if (!existsSync(REEL_SAMPLE)) return sendJson(res, 404, { error: 'reel.json missing' }), true;
      return sendJson(res, 200, JSON.parse(await readFile(REEL_SAMPLE, 'utf8'))), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (req.method === 'GET' && p === '/api/story-studio/random') {
    try {
      const u = new URL(req.url, 'http://127.0.0.1');
      const seed = String(u.searchParams.get('seed') || Math.floor(Math.random() * 99999)).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24) || '1';
      const scenes = Math.max(2, Math.min(24, Number(u.searchParams.get('scenes')) || 6));
      await mkdir(OUT_DIR, { recursive: true });
      const tmpOut = path.join(OUT_DIR, 'ss_random_latest.json');
      await runCliJson(['random', seed, tmpOut, '--scenes', String(scenes)], 15000);
      const story = JSON.parse(await readFile(tmpOut, 'utf8'));
      return sendJson(res, 200, { ok: true, seed, story }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (req.method === 'GET' && p.startsWith('/api/story-studio/file/')) {
    const rel = p.slice('/api/story-studio/file/'.length);
    const abs = resolveSafeStoryStudioFile(rel);
    if (!abs || !existsSync(abs)) return sendJson(res, 404, { error: 'File not found' }), true;
    const st = await stat(abs);
    const total = st.size;
    const type = abs.endsWith('.mp4') ? 'video/mp4' : abs.endsWith('.png') ? 'image/png' : 'application/json';
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
      if (!m) { res.writeHead(416, { 'Content-Range': `bytes */${total}` }); res.end(); return true; }
      const start = m[1] === '' ? Math.max(0, total - Number(m[2] || 0)) : Number(m[1]);
      const end = m[2] === '' ? total - 1 : Math.min(total - 1, Number(m[2]));
      if (start >= total || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${total}` }); res.end(); return true; }
      res.writeHead(206, {
        'Content-Type': type,
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Content-Length': end - start + 1,
      });
      createReadStream(abs, { start, end }).pipe(res);
      return true;
    }
    res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': total });
    createReadStream(abs).pipe(res);
    return true;
  }

  if (req.method === 'POST' && p === '/api/story-studio/check') {
    try {
      const b = await readJson(req);
      const t24 = toTwenty4Story(b?.story || b);
      if (!t24) return sendJson(res, 400, { error: 'គ្មានឈុតរឿងសម្រាប់ពិនិត្យទេ' }), true;
      await mkdir(OUT_DIR, { recursive: true });
      const checkFile = path.join(OUT_DIR, 'ss_check.json');
      await writeFile(checkFile, JSON.stringify(t24), 'utf8');
      const txt = await runCliJson(['check', checkFile], 15000);
      const lines = txt.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const summary = lines[0] || '';
      const warnings = lines.slice(1).filter(l => l.startsWith('WARN'));
      return sendJson(res, 200, { ok: true, summary, warnings, scenes: t24.scenes.length }), true;
    } catch (e) {
      return sendJson(res, 500, { error: e.message }), true;
    }
  }

  if (req.method === 'POST' && p === '/api/story-studio/render') {
    try {
      const b = await readJson(req);
      const task = startStoryStudioRender(b || {});
      return sendJson(res, 202, { ok: true, kind: task.kind, status: task.status }), true;
    } catch (e) {
      return sendJson(res, 409, { error: e.message }), true;
    }
  }

  if (req.method === 'POST' && p === '/api/story-studio/reel') {
    try {
      const b = await readJson(req);
      const task = startReelMakerRender(b || {});
      return sendJson(res, 202, { ok: true, kind: task.kind, status: task.status }), true;
    } catch (e) {
      return sendJson(res, 409, { error: e.message }), true;
    }
  }

  if (req.method === 'POST' && p === '/api/story-studio/cancel') {
    return sendJson(res, 200, { ok: true, cancelled: cancelStoryStudioTask() }), true;
  }

  return sendJson(res, 404, { error: 'Not found' }), true;
}
