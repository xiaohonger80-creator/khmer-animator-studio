// Zero-Noise Studio FFmpeg Audio Pipeline for VoxCPM2-Khmer (48 kHz mono PCM16 WAV).
// Denoises reference clips BEFORE sending to Cloud GPU (cached, never alters original ref.wav)
// and cleans/masters generated clips with post-compressor noise gate + micro-fades + emotion FX.
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const WINGET_FFMPEG = 'C:\\Users\\KOLDER\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.1.2-full_build\\bin\\ffmpeg.exe';
const WINGET_FFPROBE = 'C:\\Users\\KOLDER\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.1.2-full_build\\bin\\ffprobe.exe';

export const TARGET_SR = 48000;

export function resolveFfmpeg() {
  if (process.env.FFMPEG_BIN && existsSync(process.env.FFMPEG_BIN)) return process.env.FFMPEG_BIN;
  const bundled = path.join(ROOT, '..', 'ffmpeg', 'ffmpeg.exe');
  if (existsSync(bundled)) return bundled;
  if (existsSync(WINGET_FFMPEG)) return WINGET_FFMPEG;
  return 'ffmpeg';
}

export function resolveFfprobe() {
  if (process.env.FFPROBE_BIN && existsSync(process.env.FFPROBE_BIN)) return process.env.FFPROBE_BIN;
  const bundled = path.join(ROOT, '..', 'ffmpeg', 'ffprobe.exe');
  if (existsSync(bundled)) return bundled;
  if (existsSync(WINGET_FFPROBE)) return WINGET_FFPROBE;
  return 'ffprobe';
}

const FFMPEG = resolveFfmpeg();
const FFPROBE = resolveFfprobe();

function measureWavNoiseFloor(buf) {
  try {
    if (!buf || buf.length < 44 || buf.slice(0, 4).toString('ascii') !== 'RIFF') return { p10: -80, snr: 60 };
    const sr = buf.readUInt32LE(24) || TARGET_SR;
    const ch = buf.readUInt16LE(22) || 1;
    let off = 12;
    while (off + 8 <= buf.length) {
      const id = buf.slice(off, off + 4).toString('ascii');
      const sz = buf.readUInt32LE(off + 4);
      if (id === 'data') {
        const dataStart = off + 8;
        const dataEnd = Math.min(buf.length, dataStart + sz);
        const totalSamples = Math.floor((dataEnd - dataStart) / 2);
        const frameSamples = Math.max(1, Math.floor(sr * 0.02) * ch);
        const nFrames = Math.floor(totalSamples / frameSamples);
        if (nFrames < 5) return { p10: -80, snr: 60 };
        const dbs = [];
        for (let f = 0; f < nFrames; f++) {
          let sumSq = 0;
          const base = dataStart + f * frameSamples * 2;
          const step = Math.max(1, Math.floor(frameSamples / 64));
          let cnt = 0;
          for (let i = 0; i < frameSamples; i += step) {
            const s = buf.readInt16LE(base + i * 2) / 32768;
            sumSq += s * s;
            cnt++;
          }
          const rms = cnt ? Math.sqrt(sumSq / cnt) : 0;
          dbs.push(20 * Math.log10(Math.max(rms, 1e-6)));
        }
        dbs.sort((a, b) => a - b);
        const p10 = dbs[Math.floor((dbs.length - 1) * 0.1)];
        const p75 = dbs[Math.floor((dbs.length - 1) * 0.75)];
        // Resample-invariant normalized 1-diff ratio at ~16 kHz detects heavily muffled/band-limited voices (< 2.9 kHz)
        const stride = Math.max(1, Math.round(sr / 16000)) * ch;
        const maxChecks = Math.min(48000, Math.floor((totalSamples * ch) / stride) - 1);
        let sumS = 0;
        let sumD = 0;
        let prev = maxChecks > 0 ? buf.readInt16LE(dataStart) / 32768 : 0;
        for (let k = 1; k <= maxChecks; k++) {
          const s = buf.readInt16LE(dataStart + k * stride * 2) / 32768;
          const d = s - prev;
          sumS += s * s;
          sumD += d * d;
          prev = s;
        }
        const diffRatio = sumS > 1e-8 ? Math.sqrt(sumD / sumS) : 1.0;
        return { p10, snr: Math.max(0, p75 - p10), isMuffled: diffRatio < 0.25 };
      }
      off += 8 + sz + (sz % 2);
    }
  } catch { /* fallback */ }
  return { p10: -80, snr: 60, isMuffled: false };
}

function denoiseChain(strength = 'studio_clean', noiseStats = null) {
  if (!['cinema', 'studio_clean', 'clarity', 'broadcast'].includes(strength)) return [];
  const hp = (strength === 'broadcast' || strength === 'cinema') ? 'highpass=f=75:poles=2' : 'highpass=f=80:poles=2';
  const chain = [hp, 'adeclick'];
  if (noiseStats && noiseStats.p10 > -48 && noiseStats.snr < 32) {
    const nr = (strength === 'studio_clean' || strength === 'cinema') ? 7 : 6;
    const nf = Math.max(-60, Math.min(-42, Math.round(noiseStats.p10 - 2)));
    chain.push(`afftdn=nr=${nr}:nf=${nf}:tn=0`);
  }
  return chain;
}

function masteringFilters(mastering = 'cinema', includeDenoise = false, noiseStats = null) {
  const pre = includeDenoise ? denoiseChain(mastering, noiseStats) : [];
  if (noiseStats && noiseStats.isMuffled && ['cinema', 'studio_clean', 'clarity', 'broadcast'].includes(mastering)) {
    return [
      ...pre,
      'highpass=f=95:poles=2',
      'equalizer=f=185:t=q:w=1.0:g=-3.0',
      'equalizer=f=360:t=q:w=1.1:g=-2.0',
      'aexciter=level_in=1:level_out=1:amount=1.6:drive=5.0:blend=0:freq=2300:ceil=10500:listen=0',
      'equalizer=f=2800:t=q:w=1.0:g=3.4',
      'treble=g=2.6:f=5000',
      'deesser=i=0.24:m=0.5:f=0.56:s=o',
      'acompressor=threshold=-20dB:ratio=1.7:attack=12:release=140:makeup=1.0',
      'loudnorm=I=-15:TP=-1.5:LRA=8',
    ];
  }
  if (mastering === 'cinema') {
    // Cinema-grade 48 kHz dialogue chain: warm chest clarity, crisp Khmer consonants, silky air, true -16 LUFS lock
    return [
      ...pre,
      'equalizer=f=220:t=q:w=1.15:g=-2.0',
      'equalizer=f=3150:t=q:w=1.05:g=2.5',
      'treble=g=1.8:f=6000',
      'deesser=i=0.22:m=0.5:f=0.55:s=o',
      'acompressor=threshold=-20dB:ratio=1.8:attack=13:release=140:makeup=1.0',
      'loudnorm=I=-16:TP=-1.5:LRA=8',
    ];
  }
  if (mastering === 'studio_clean') {
    return [
      ...pre,
      'equalizer=f=240:t=q:w=1.2:g=-1.8',
      'equalizer=f=3000:t=q:w=1.1:g=2.2',
      'treble=g=1.5:f=5500',
      'deesser=i=0.22:m=0.5:f=0.55:s=o',
      'acompressor=threshold=-20dB:ratio=1.6:attack=15:release=160:makeup=1.0',
      'loudnorm=I=-16:TP=-1.5:LRA=9',
    ];
  }
  if (mastering === 'clarity') {
    return [
      ...pre,
      'equalizer=f=250:t=q:w=1.2:g=-1.6',
      'equalizer=f=2900:t=q:w=1.1:g=2.0',
      'treble=g=1.2:f=5500',
      'deesser=i=0.22:m=0.5:f=0.55:s=o',
      'acompressor=threshold=-20dB:ratio=1.6:attack=15:release=160:makeup=1.0',
      'loudnorm=I=-16:TP=-1.5:LRA=9',
    ];
  }
  if (mastering === 'broadcast') {
    return [
      ...pre,
      'equalizer=f=260:t=q:w=1.2:g=-1.0',
      'equalizer=f=3000:t=q:w=1.1:g=1.8',
      'deesser=i=0.22:m=0.5:f=0.55:s=o',
      'loudnorm=I=-16:TP=-1.5:LRA=9',
    ];
  }
  return [];
}

function pitchTempoFilters(tempo = 1.0, pitchSt = 0.0, srcSr = TARGET_SR) {
  const effTempo = Math.max(0.65, Math.min(1.55, Number(tempo) || 1.0));
  const st = Math.max(-1.5, Math.min(1.5, Number(pitchSt) || 0.0));
  if (Math.abs(st) < 0.05) {
    return Math.abs(effTempo - 1.0) <= 0.01 ? [] : [`atempo=${effTempo.toFixed(4)}`];
  }
  const factor = Math.pow(2, st / 12);
  let comp = effTempo / factor;
  const parts = [`asetrate=${Math.round(srcSr * factor)}`, `aresample=${srcSr}`];
  while (comp < 0.5) { parts.push('atempo=0.5'); comp /= 0.5; }
  while (comp > 2.0) { parts.push('atempo=2.0'); comp /= 2.0; }
  if (Math.abs(comp - 1.0) > 0.01) parts.push(`atempo=${comp.toFixed(4)}`);
  return parts;
}

function wavHeaderSampleRate(buf) {
  try {
    if (buf && buf.length >= 28 && buf.slice(0, 4).toString('ascii') === 'RIFF') {
      const sr = buf.readUInt32LE(24);
      if (sr >= 8000 && sr <= 96000) return sr;
    }
  } catch { /* fallback */ }
  return TARGET_SR;
}

async function runFfmpeg(args) {
  await execFileAsync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...args], {
    timeout: 60_000,
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  });
}

export async function probeDurationSec(filePath) {
  try {
    const { stdout } = await execFileAsync(
      FFPROBE,
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { timeout: 10_000, windowsHide: true },
    );
    const v = parseFloat(String(stdout || '').trim());
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

export async function denoiseReferenceFile(srcPath, cacheDir, { strength = 'studio_clean', maxSec = 0 } = {}) {
  const st = await stat(srcPath);
  const sig = createHash('sha1').update(`${path.resolve(srcPath)}|${st.mtimeMs}|${st.size}|${strength}|${maxSec}|v6`).digest('hex').slice(0, 16);
  await mkdir(cacheDir, { recursive: true });
  const outPath = path.join(cacheDir, `${sig}.wav`);
  if (!existsSync(outPath)) {
    const srcBuf = await readFile(srcPath).catch(() => null);
    const af = denoiseChain(strength, measureWavNoiseFloor(srcBuf));
    const args = ['-i', srcPath];
    if (maxSec > 0.2) args.push('-t', maxSec.toFixed(3));
    if (af.length) args.push('-af', af.join(','));
    args.push('-ac', '1', '-ar', String(TARGET_SR), '-c:a', 'pcm_s16le', outPath);
    await runFfmpeg(args);
  }
  return readFile(outPath);
}

export async function saveCleanReferenceWav(srcBuffer, outPath, { filename = 'upload.wav', denoise = true, startSec = 0, endSec = 0 } = {}) {
  const tmpDir = path.join(os.tmpdir(), `kas-ref-${process.pid}-${Date.now()}`);
  await mkdir(tmpDir, { recursive: true });
  const ext = path.extname(filename).toLowerCase() || '.wav';
  const rawPath = path.join(tmpDir, `in${ext}`);
  try {
    await writeFile(rawPath, srcBuffer);
    await mkdir(path.dirname(outPath), { recursive: true });
    const args = [];
    if (startSec > 0) args.push('-ss', Number(startSec).toFixed(3));
    args.push('-i', rawPath);
    if (endSec > startSec + 0.2) args.push('-t', (endSec - startSec).toFixed(3));
    const af = denoise ? [...denoiseChain('studio_clean', measureWavNoiseFloor(srcBuffer))] : ['highpass=f=85:poles=2'];
    af.push('silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.08,areverse');
    args.push('-af', af.join(','), '-ac', '1', '-ar', String(TARGET_SR), '-c:a', 'pcm_s16le', outPath);
    await runFfmpeg(args);
    return await probeDurationSec(outPath);
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function postprocessWavBuffer(rawWavBuf, { tempo = 1.0, pitchSt = 0.0, eqFx = '', mastering = 'studio_clean' } = {}) {
  if (!rawWavBuf || rawWavBuf.length < 100) return rawWavBuf;
  if (mastering === 'none' && Math.abs(tempo - 1) <= 0.01 && Math.abs(pitchSt) < 0.05 && !eqFx) return rawWavBuf;
  const tmpDir = path.join(os.tmpdir(), `kas-pp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  await mkdir(tmpDir, { recursive: true });
  const inPath = path.join(tmpDir, 'in.wav');
  const outPath = path.join(tmpDir, 'out.wav');
  try {
    await writeFile(inPath, rawWavBuf);
    const srcSr = wavHeaderSampleRate(rawWavBuf);
    const nStats = measureWavNoiseFloor(rawWavBuf);
    const af = [
      ...denoiseChain(mastering, nStats),
      ...(mastering !== 'none'
        ? ['silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.07,areverse']
        : []),
      ...pitchTempoFilters(tempo, pitchSt, srcSr),
      ...(eqFx ? [eqFx] : []),
      ...masteringFilters(mastering, false, nStats),
    ];
    const args = ['-i', inPath];
    if (af.length) args.push('-af', af.join(','));
    args.push('-ac', '1', '-ar', String(TARGET_SR), '-c:a', 'pcm_s16le', outPath);
    await runFfmpeg(args);
    return await readFile(outPath);
  } catch (err) {
    console.warn('[voxcpm-audio] FFmpeg postprocess skipped:', err.message);
    return rawWavBuf;
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function concatWavSegments(segments, { mastering = 'studio_clean', leadSec = 0.08, tailSec = 0.14 } = {}) {
  // segments: [{ wavBuf, tempo, pitchSt, eqFx, gapSec }]
  if (!segments.length) return Buffer.alloc(0);
  if (segments.length === 1) {
    const s = segments[0];
    return postprocessWavBuffer(s.wavBuf, { tempo: s.tempo, pitchSt: s.pitchSt, eqFx: s.eqFx, mastering });
  }
  const tmpDir = path.join(os.tmpdir(), `kas-cc-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  await mkdir(tmpDir, { recursive: true });
  try {
    const makeSilence = async (name, dur) => {
      const p = path.join(tmpDir, name);
      await runFfmpeg(['-f', 'lavfi', '-i', `anullsrc=r=${TARGET_SR}:cl=mono`, '-t', Math.max(0.02, dur).toFixed(3), '-c:a', 'pcm_s16le', p]);
      return p;
    };
    const parts = [];
    if (leadSec > 0.01) parts.push(await makeSilence('lead.wav', leadSec));
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      const inP = path.join(tmpDir, `in_${i}.wav`);
      const outP = path.join(tmpDir, `seg_${i}.wav`);
      await writeFile(inP, s.wavBuf);
      const srcSr = wavHeaderSampleRate(s.wavBuf);
      const af = [
        ...denoiseChain(mastering, measureWavNoiseFloor(s.wavBuf)),
        'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.06,areverse',
        'afade=t=in:st=0:d=0.012,areverse,afade=t=in:st=0:d=0.018,areverse',
        ...pitchTempoFilters(s.tempo ?? 1.0, s.pitchSt ?? 0.0, srcSr),
        ...(s.eqFx ? [s.eqFx] : []),
      ];
      await runFfmpeg(['-i', inP, '-af', af.join(','), '-ac', '1', '-ar', String(TARGET_SR), '-c:a', 'pcm_s16le', outP]);
      parts.push(outP);
      if (i < segments.length - 1 && (s.gapSec ?? 0.16) > 0.01) {
        parts.push(await makeSilence(`gap_${i}.wav`, s.gapSec ?? 0.16));
      }
    }
    if (tailSec > 0.01) parts.push(await makeSilence('tail.wav', tailSec));
    const listTxt = path.join(tmpDir, 'list.txt');
    await writeFile(listTxt, parts.map(p => `file '${p.replace(/\\/g, '/')}'`).join('\n') + '\n', 'utf8');
    const outPath = path.join(tmpDir, 'final.wav');
    const segStats = segments.map(s => (s?.wavBuf ? measureWavNoiseFloor(s.wavBuf) : null)).filter(Boolean);
    const anyMuffled = segStats.some(st => st.isMuffled);
    const aggStats = segStats.length ? { ...segStats[0], isMuffled: anyMuffled } : null;
    const mf = masteringFilters(mastering, false, aggStats);
    const args = ['-f', 'concat', '-safe', '0', '-i', listTxt];
    if (mf.length) args.push('-af', mf.join(','));
    args.push('-ac', '1', '-ar', String(TARGET_SR), '-c:a', 'pcm_s16le', outPath);
    await runFfmpeg(args);
    return await readFile(outPath);
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function denoiseWavBufferOnce(wavBuf, { strength = 'studio_clean', maxSec = 0 } = {}) {
  const tmpDir = path.join(os.tmpdir(), `kas-anc-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  await mkdir(tmpDir, { recursive: true });
  const inP = path.join(tmpDir, 'in.wav');
  const outP = path.join(tmpDir, 'out.wav');
  try {
    await writeFile(inP, wavBuf);
    const args = ['-i', inP];
    if (maxSec > 0.2) args.push('-t', maxSec.toFixed(3));
    args.push('-af', denoiseChain(strength, measureWavNoiseFloor(wavBuf)).join(','), '-ac', '1', '-ar', String(TARGET_SR), '-c:a', 'pcm_s16le', outP);
    await runFfmpeg(args);
    return await readFile(outP);
  } catch {
    return wavBuf;
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function measureBufferDurationAndRms(wavBuf) {
  try {
    if (!wavBuf || wavBuf.length < 44 || wavBuf.slice(0, 4).toString('ascii') !== 'RIFF') return { dur: 0, rms: 0, isMuffled: false };
    const sr = wavBuf.readUInt32LE(24) || TARGET_SR;
    const ch = wavBuf.readUInt16LE(22) || 1;
    let off = 12;
    while (off + 8 <= wavBuf.length) {
      const id = wavBuf.slice(off, off + 4).toString('ascii');
      const sz = wavBuf.readUInt32LE(off + 4);
      if (id === 'data') {
        const end = Math.min(wavBuf.length, off + 8 + sz);
        const samples = Math.floor((end - (off + 8)) / 2);
        let sum = 0;
        const step = Math.max(1, Math.floor(samples / 4000));
        let n = 0;
        for (let i = 0; i < samples; i += step) {
          const s = wavBuf.readInt16LE(off + 8 + i * 2) / 32768;
          sum += s * s;
          n++;
        }
        const nf = measureWavNoiseFloor(wavBuf);
        return { dur: samples / (sr * ch), rms: n ? Math.sqrt(sum / n) : 0, isMuffled: Boolean(nf.isMuffled), p10: nf.p10, snr: nf.snr };
      }
      off += 8 + sz + (sz % 2);
    }
  } catch { /* ignore */ }
  return { dur: 0, rms: 0, isMuffled: false };
}
