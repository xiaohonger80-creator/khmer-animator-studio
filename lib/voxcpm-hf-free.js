// Free Zero-Config VoxCPM-Khmer Client (Public Hugging Face ZeroGPU Spaces — NO Link, NO API Key, NO HF Token required!).
// Upgrades:
//   - Parallel Space probe race (`Promise.any`) picks the fastest online Space immediately
//   - Per-Space health tracking + automatic cooldown on 429/timeout/5xx (zero wasted waits!)
//   - Round-robin load balancing across healthy Spaces + in-flight request deduplication
//   - Faster default diffusion steps (6 steps) & adaptive failover timeout (28s primary -> 50s backup)
//   - Non-blocking background prewarm ping so sleeping Spaces wake up before Play
// Zero extra dependencies (uses built-in Node fetch + SSE streaming + strict *.hf.space allowlist).
import { createHash } from 'node:crypto';
import { normalizeKhmer } from './khmer-normalizer.js';

export const FREE_HF_SPACES = [
  {
    id: 'hf_voxpocket_v6',
    name: 'Free HF · VoxPocket v6 (No Token)',
    modelId: 'muyleanging/VoxPocket-v6',
    baseUrl: 'https://muyleanging-voxpocket-v6-demo.hf.space',
  },
  {
    id: 'hf_voxpocket_tts',
    name: 'Free HF · VoxPocket TTS Demo (No Token)',
    modelId: 'muyleanging/VoxPocket-TTS-Khmer',
    baseUrl: 'https://muyleanging-voxpocket-tts-demo.hf.space',
  },
];

export const DEFAULT_HF_FREE_STEPS = 6;
const RATE_LIMIT_COOLDOWN_MS = 90_000;
const ERROR_COOLDOWN_MS = 40_000;
const PRIMARY_FAILOVER_TIMEOUT_MS = 28_000;

// Exact 5 voice descriptions exposed by VoxPocket v6 / TTS Demo `/gradio_api/call/design`
export const VOXCPM_VOICE_DESCS = {
  young_f: 'A young woman, clear and bright voice, cheerful tone',
  adult_f: 'A woman in her thirties, soft voice, natural pace, warm and friendly tone',
  adult_m: 'A middle-aged man, deep voice, calm and relaxed tone',
  elder_m: 'An elderly man, warm voice, speaking slowly, calm and relaxed tone',
  young_m: 'A young man, clear and bright voice, speaking a little fast, excited and energetic',
};

const YOUNG_F_VOICES = new Set(['Leda', 'Zephyr', 'Autonoe', 'Laomedeia', 'Callirrhoe', 'Achernar']);
const ADULT_F_VOICES = new Set(['Aoede', 'Kore', 'Sulafat', 'Despina', 'Erinome', 'Vindemiatrix', 'Gacrux', 'Pulcherrima']);
const YOUNG_M_VOICES = new Set(['Achird', 'Puck', 'Fenrir', 'Sadachbia', 'Zubenelgenubi']);
const ELDER_M_VOICES = new Set(['Algenib', 'Enceladus', 'Schedar']);

// Per-space rolling health & latency stats for fast zero-wait routing
const spaceHealth = new Map();
let rrCursor = 0;
let lastPrewarmAt = 0;
const inFlightCalls = new Map();

function ensureHealth(sp) {
  let h = spaceHealth.get(sp.id);
  if (!h) {
    h = { id: sp.id, name: sp.name, okCount: 0, failCount: 0, avgLatencyMs: 0, cooldownUntil: 0, lastError: '', lastOkAt: 0 };
    spaceHealth.set(sp.id, h);
  }
  return h;
}

export function markFreeHfSuccess(spaceId, latencyMs = 0) {
  const sp = FREE_HF_SPACES.find(s => s.id === spaceId);
  if (!sp) return;
  const h = ensureHealth(sp);
  h.okCount++;
  h.failCount = 0;
  h.cooldownUntil = 0;
  h.lastError = '';
  h.lastOkAt = Date.now();
  const ms = Math.max(1, Number(latencyMs) || 0);
  h.avgLatencyMs = h.avgLatencyMs ? Math.round(h.avgLatencyMs * 0.65 + ms * 0.35) : Math.round(ms);
}

export function markFreeHfFailure(spaceId, errMsg = '', isRateLimit = false) {
  const sp = FREE_HF_SPACES.find(s => s.id === spaceId);
  if (!sp) return;
  const h = ensureHealth(sp);
  h.failCount++;
  h.lastError = String(errMsg || '').slice(0, 180);
  h.cooldownUntil = Date.now() + (isRateLimit ? RATE_LIMIT_COOLDOWN_MS : ERROR_COOLDOWN_MS);
}

export function getFreeHfHealth() {
  const now = Date.now();
  return FREE_HF_SPACES.map(sp => {
    const h = ensureHealth(sp);
    return {
      ...h,
      coolingDown: h.cooldownUntil > now,
      cooldownLeftSec: h.cooldownUntil > now ? Math.ceil((h.cooldownUntil - now) / 1000) : 0,
    };
  });
}

export function resetFreeHfHealth() {
  spaceHealth.clear();
  rrCursor = 0;
}

export function orderedFreeHfSpaces({ useRoundRobin = true } = {}) {
  const now = Date.now();
  const healthy = [];
  const cooling = [];
  for (const sp of FREE_HF_SPACES) {
    const h = ensureHealth(sp);
    if (h.cooldownUntil > now) cooling.push({ sp, h });
    else healthy.push({ sp, h });
  }
  if (healthy.length > 1 && useRoundRobin) {
    const shift = rrCursor++ % healthy.length;
    const rotated = [...healthy.slice(shift), ...healthy.slice(0, shift)];
    // Prefer meaningfully faster healthy peer (> 1.6x slower gets moved behind)
    rotated.sort((a, b) => {
      if (!a.h.avgLatencyMs || !b.h.avgLatencyMs) return 0;
      if (a.h.avgLatencyMs > b.h.avgLatencyMs * 1.6) return 1;
      if (b.h.avgLatencyMs > a.h.avgLatencyMs * 1.6) return -1;
      return 0;
    });
    return rotated.map(x => x.sp);
  }
  healthy.sort((a, b) => (a.h.avgLatencyMs || 99999) - (b.h.avgLatencyMs || 99999));
  cooling.sort((a, b) => a.h.cooldownUntil - b.h.cooldownUntil);
  return [...healthy.map(x => x.sp), ...cooling.map(x => x.sp)];
}

export function isAllowedHfUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    return u.protocol === 'https:' && /\.hf\.space$/i.test(u.hostname);
  } catch {
    return false;
  }
}

export function deterministicSeed(key = '') {
  const s = String(key || '').trim();
  if (!s) return 42;
  const h = createHash('sha256').update(s).digest();
  return ((h.readUInt32BE(0) % 900000) + 100);
}

export function resolveVoxCpmVoiceDesc(personaOrVoice = 'Aoede', isNarrator = false) {
  const raw = String(personaOrVoice || '').trim();
  if (raw.length > 20 || /\s/.test(raw)) {
    const low = raw.toLowerCase();
    const isFem = /\b(female|woman|girl|grandmother|mother)\b/.test(low);
    const isElder = /\b(elder|elderly|grandfather|grandmother|old)\b/.test(low);
    const isYoung = /\b(young|boy|girl|child|kid|teen)\b/.test(low);
    if (isNarrator) return isFem ? VOXCPM_VOICE_DESCS.adult_f : VOXCPM_VOICE_DESCS.adult_m;
    if (isElder && !isFem) return VOXCPM_VOICE_DESCS.elder_m;
    if (isYoung) return isFem ? VOXCPM_VOICE_DESCS.young_f : VOXCPM_VOICE_DESCS.young_m;
    return isFem ? VOXCPM_VOICE_DESCS.adult_f : VOXCPM_VOICE_DESCS.adult_m;
  }
  if (isNarrator) {
    return (YOUNG_F_VOICES.has(raw) || ADULT_F_VOICES.has(raw))
      ? VOXCPM_VOICE_DESCS.adult_f
      : VOXCPM_VOICE_DESCS.adult_m;
  }
  if (YOUNG_F_VOICES.has(raw)) return VOXCPM_VOICE_DESCS.young_f;
  if (ADULT_F_VOICES.has(raw)) return VOXCPM_VOICE_DESCS.adult_f;
  if (YOUNG_M_VOICES.has(raw)) return VOXCPM_VOICE_DESCS.young_m;
  if (ELDER_M_VOICES.has(raw)) return VOXCPM_VOICE_DESCS.elder_m;
  return VOXCPM_VOICE_DESCS.adult_f;
}

export function parseGradioSse(sseText, baseUrl = FREE_HF_SPACES[0].baseUrl) {
  const normalized = String(sseText || '').replace(/\r\n/g, '\n');
  const blocks = normalized.split('\n\n');
  let lastError = '';
  for (const block of blocks) {
    if (!block.trim()) continue;
    let eventName = '';
    const dataLines = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
    }
    const rawData = dataLines.join('\n');
    if (eventName === 'error') {
      try {
        const parsed = JSON.parse(rawData);
        lastError = typeof parsed === 'string' ? parsed : (parsed?.message || parsed?.error || rawData);
      } catch {
        lastError = rawData || 'VoxCPM-Khmer Free Space error';
      }
      return { ok: false, error: String(lastError).slice(0, 260) };
    }
    if (eventName === 'complete' && rawData) {
      let arr;
      try { arr = JSON.parse(rawData); } catch { return { ok: false, error: 'Invalid JSON from VoxCPM-Khmer Space' }; }
      const fileObj = Array.isArray(arr) ? arr[0] : null;
      const url = fileObj?.url || (fileObj?.path ? `${baseUrl}/gradio_api/file=${fileObj.path}` : '');
      const info = Array.isArray(arr) && typeof arr[1] === 'string' ? arr[1] : '';
      if (!url) return { ok: false, error: 'VoxCPM-Khmer Space returned no audio URL' };
      return { ok: true, audioUrl: url, info };
    }
  }
  return lastError ? { ok: false, error: lastError } : null;
}

async function readGradioSseStream(response, baseUrl) {
  const reader = response.body?.getReader?.();
  if (!reader) {
    const txt = await response.text();
    return parseGradioSse(txt, baseUrl) || { ok: false, error: 'Stream ended without result' };
  }
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const normalized = buf.replace(/\r\n/g, '\n');
    const lastSep = normalized.lastIndexOf('\n\n');
    if (lastSep >= 0) {
      const parsed = parseGradioSse(normalized.slice(0, lastSep + 2), baseUrl);
      if (parsed) {
        try { await reader.cancel(); } catch { /* ignore */ }
        return parsed;
      }
      buf = normalized.slice(lastSep + 2);
    }
  }
  return parseGradioSse(buf, baseUrl) || { ok: false, error: 'Stream closed before completion' };
}

let probeCache = { at: 0, value: null };
export async function probeFreeHfSpace({ timeoutMs = 4000, force = false } = {}) {
  if (!force && probeCache.value && Date.now() - probeCache.at < 30_000) return probeCache.value;
  // Race ALL public Spaces in parallel so the fastest online Space wins immediately!
  const checks = FREE_HF_SPACES.map(async sp => {
    const t0 = Date.now();
    const r = await fetch(`${sp.baseUrl}/gradio_api/info`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) {
      markFreeHfFailure(sp.id, `HTTP ${r.status}`, r.status === 429);
      throw new Error(`HTTP ${r.status}`);
    }
    const latencyMs = Date.now() - t0;
    markFreeHfSuccess(sp.id, latencyMs);
    return {
      online: true,
      latencyMs,
      id: sp.id,
      name: sp.name,
      modelId: sp.modelId,
      baseUrl: sp.baseUrl,
    };
  });
  try {
    const fastest = await Promise.any(checks);
    probeCache = { at: Date.now(), value: fastest };
    return fastest;
  } catch {
    const value = { online: false, latencyMs: null, id: '', name: '', modelId: '', baseUrl: '' };
    probeCache = { at: Date.now(), value };
    return value;
  }
}

// Fire-and-forget wake-up ping so sleeping HF ZeroGPU Spaces start warming up early
export function prewarmFreeHfSpace() {
  if (Date.now() - lastPrewarmAt < 60_000) return;
  lastPrewarmAt = Date.now();
  probeFreeHfSpace({ timeoutMs: 4500, force: true }).catch(() => {});
}

async function callOneSpaceDesign(space, { text, desc, cfg, steps, seed, timeoutMs }) {
  const signal = AbortSignal.timeout(timeoutMs);
  const startUrl = `${space.baseUrl}/gradio_api/call/design`;
  const t0 = Date.now();
  const startRes = await fetch(startUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
    body: JSON.stringify({ data: [text, desc, cfg, steps, seed] }),
    signal,
  });
  if (!startRes.ok) {
    const errTxt = await startRes.text().catch(() => '');
    const e = new Error(`${space.name} HTTP ${startRes.status}: ${errTxt.slice(0, 140)}`);
    e.statusCode = startRes.status === 429 ? 429 : 503;
    throw e;
  }
  const startJson = await startRes.json().catch(() => ({}));
  const eventId = String(startJson?.event_id || '').trim();
  if (!eventId) throw new Error(`${space.name} returned no event_id`);

  const streamUrl = `${space.baseUrl}/gradio_api/call/design/${encodeURIComponent(eventId)}`;
  const streamRes = await fetch(streamUrl, {
    method: 'GET',
    headers: { Accept: 'text/event-stream', 'User-Agent': 'Mozilla/5.0' },
    signal,
  });
  if (!streamRes.ok) throw new Error(`${space.name} stream HTTP ${streamRes.status}`);

  const parsed = await readGradioSseStream(streamRes, space.baseUrl);
  if (!parsed?.ok) {
    const e = new Error(`${space.name}: ${parsed?.error || 'generation failed'}`);
    e.statusCode = /quota|limit|busy|queue|gpu/i.test(parsed?.error || '') ? 429 : 503;
    throw e;
  }
  if (!isAllowedHfUrl(parsed.audioUrl)) {
    throw new Error('Blocked unexpected audio host from HF Space');
  }
  const wavRes = await fetch(parsed.audioUrl, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal });
  if (!wavRes.ok) throw new Error(`Failed to download audio HTTP ${wavRes.status}`);
  const buffer = Buffer.from(await wavRes.arrayBuffer());
  if (buffer.length < 1000 || buffer.slice(0, 4).toString('ascii') !== 'RIFF') {
    throw new Error('HF Space returned invalid WAV audio');
  }
  const latencyMs = Date.now() - t0;
  markFreeHfSuccess(space.id, latencyMs);
  return {
    wavBuf: buffer,
    endpointName: space.name,
    modelId: space.modelId,
    latencyMs,
    info: parsed.info || '',
  };
}

export async function callFreeHfDesign({
  text,
  personaOrVoice = 'Aoede',
  isNarrator = true,
  anchorKey = '',
  cfgValue = 2.0,
  steps = DEFAULT_HF_FREE_STEPS,
  seed = null,
  timeoutMs = 50_000,
}) {
  const cleanText = normalizeKhmer(String(text || '').replace(/\[[^\]]{2,42}\]\s*/g, ' ').trim());
  if (!cleanText) {
    const e = new Error('គ្មានអក្សរអាចអានបាន (No speakable text)');
    e.statusCode = 400;
    throw e;
  }
  const desc = resolveVoxCpmVoiceDesc(personaOrVoice, isNarrator);
  const effCfg = Math.max(1.0, Math.min(3.5, Number(cfgValue) || 2.0));
  const effSteps = Math.max(4, Math.min(14, Math.round(Number(steps) || DEFAULT_HF_FREE_STEPS)));
  const effSeed = (seed !== null && seed !== undefined && Number.isFinite(Number(seed)))
    ? Math.max(0, Math.round(Number(seed)))
    : deterministicSeed(anchorKey || `${isNarrator ? 'n' : 'c'}_${desc}`);

  // Single-flight deduplication avoids hammering public ZeroGPU twice for identical simultaneous text
  const dedupKey = createHash('sha1').update(`${cleanText}|${desc}|${effCfg}|${effSteps}|${effSeed}`).digest('hex');
  if (inFlightCalls.has(dedupKey)) return await inFlightCalls.get(dedupKey);

  const jobPromise = (async () => {
    const candidates = orderedFreeHfSpaces({ useRoundRobin: true });
    const errors = [];
    const failoverFrom = [];
    for (let i = 0; i < candidates.length; i++) {
      const sp = candidates[i];
      const hasBackup = i < candidates.length - 1;
      const attemptTimeout = hasBackup ? Math.min(PRIMARY_FAILOVER_TIMEOUT_MS, timeoutMs) : timeoutMs;
      try {
        const out = await callOneSpaceDesign(sp, {
          text: cleanText,
          desc,
          cfg: effCfg,
          steps: effSteps,
          seed: effSeed,
          timeoutMs: attemptTimeout,
        });
        return { ...out, failoverFrom };
      } catch (err) {
        const msg = err?.name === 'TimeoutError' ? `Timeout (${Math.round(attemptTimeout / 1000)}s)` : (err?.message || String(err));
        const isRateLimit = err?.statusCode === 429 || /429|quota|limit|queue|busy/i.test(msg);
        markFreeHfFailure(sp.id, msg, isRateLimit);
        errors.push(`${sp.name}: ${msg}`);
        failoverFrom.push(sp.name);
      }
    }
    const e = new Error(`VoxCPM-Khmer Free (HF Public) unavailable → ${errors.join(' | ')}`);
    e.statusCode = 503;
    throw e;
  })().finally(() => {
    inFlightCalls.delete(dedupKey);
  });

  inFlightCalls.set(dedupKey, jobPromise);
  return await jobPromise;
}
