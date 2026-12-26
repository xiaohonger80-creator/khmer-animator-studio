// Free Online VoxCPM-Khmer (VoxPocket-TTS-Demo on Hugging Face ZeroGPU) TTS Client.
// Zero extra dependencies (uses built-in Node fetch + SSE streaming).
// Note: Public Hugging Face ZeroGPU Space is significantly slower (~10–30s/clip)
// than Google Gemini TTS and Edge TTS, so callers should surface a clear speed warning
// and keep concurrency at 1.
import { normalizeKhmerForTts, numberToKhmerWords } from './khmer-tts-normalizer.js';
import { normalizeTechTermsForTts } from './tech-lang-tts.js';

const DEFAULT_SPACE_URL = 'https://muyleanging-voxpocket-tts-demo.hf.space';
const SPACE_URL = (() => {
  const raw = String(process.env.VOXCPM_SPACE_URL || DEFAULT_SPACE_URL).trim().replace(/\/+$/, '');
  try {
    const u = new URL(raw);
    if (u.protocol === 'https:' && /\.hf\.space$/i.test(u.hostname)) return u.origin;
  } catch { /* fallback to default */ }
  return DEFAULT_SPACE_URL;
})();

const DEFAULT_CFG = Math.max(1.0, Math.min(4.0, Number(process.env.VOXCPM_CFG) || 2.4));
const DEFAULT_STEPS = Math.max(4, Math.min(20, Math.round(Number(process.env.VOXCPM_STEPS) || 10)));
const REQUEST_TIMEOUT_MS = Math.max(20_000, Math.min(120_000, Number(process.env.VOXCPM_TIMEOUT_MS) || 65_000));

// Exact 5 voice descriptions exposed by muyleanging-voxpocket-tts-demo /gradio_api/call/design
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

export function resolveVoxCpmVoiceDesc(voiceName = 'Aoede', isNarrator = false) {
  const v = String(voiceName || 'Aoede').trim();
  if (isNarrator) {
    return (YOUNG_F_VOICES.has(v) || ADULT_F_VOICES.has(v))
      ? VOXCPM_VOICE_DESCS.adult_f
      : VOXCPM_VOICE_DESCS.adult_m;
  }
  if (YOUNG_F_VOICES.has(v)) return VOXCPM_VOICE_DESCS.young_f;
  if (ADULT_F_VOICES.has(v)) return VOXCPM_VOICE_DESCS.adult_f;
  if (YOUNG_M_VOICES.has(v)) return VOXCPM_VOICE_DESCS.young_m;
  if (ELDER_M_VOICES.has(v)) return VOXCPM_VOICE_DESCS.elder_m;
  return VOXCPM_VOICE_DESCS.adult_m;
}

export function isAllowedHfUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    return u.protocol === 'https:' && /\.hf\.space$/i.test(u.hostname);
  } catch {
    return false;
  }
}

export function sanitizeHfToken(raw) {
  const tok = String(raw || '').trim().replace(/[\r\n\t]+/g, '');
  if (!tok || tok.length < 10 || tok.length > 400 || /\s/.test(tok)) return '';
  return tok;
}

export function buildHfAuthHeaders(rawToken, targetUrl = SPACE_URL) {
  const tok = sanitizeHfToken(rawToken);
  if (!tok || !isAllowedHfUrl(targetUrl)) return {};
  return { Authorization: `Bearer ${tok}` };
}

// Empirical preprocessing for VoxPocket / VoxCPM-Khmer:
// - Strip inline Gemini [emotion] tags so they are never spoken aloud
// - Expand ៗ, abbreviations, currency, %, units, and Khmer digits (which VoxPocket weakly reads raw)
// - Clean tricky tokens (.srt, 1w, 9:16, 16:9) and stray quotes
export function prepareVoxCpmText(rawText, customDict = null) {
  let s = String(rawText || '')
    .replace(/\[[^\]]{2,42}\]\s*/g, '')
    .replace(/\.srt\b/gi, ' SRT')
    .replace(/\b1w\b/gi, '1 week')
    .replace(/\b1m\b/gi, '1 month')
    .replace(/\b3m\b/gi, '3 months')
    .replace(/\b6m\b/gi, '6 months')
    .replace(/\b9:16\b/g, 'ប្រាំបួន ដប់ប្រាំមួយ')
    .replace(/\b16:9\b/g, 'ដប់ប្រាំមួយ ប្រាំបួន')
    .replace(/\b1:1\b/g, 'មួយ មួយ')
    .trim();

  s = normalizeKhmerForTts(s, customDict);
  s = normalizeTechTermsForTts(s);

  // Convert any remaining Khmer digits into spoken Khmer words so VoxPocket reads numbers clearly
  s = s.replace(/[០-៩]+/g, m => ` ${numberToKhmerWords(m)} `);
  s = s.replace(/[«»“”"'()]/g, ' ');
  s = s.replace(/\s+([។!?.,;])/g, '$1');
  s = s.replace(/[ \t]{2,}/g, ' ').trim();
  // Exclude Khmer punctuation range (U+17D4–U+17DB: ។ ៕ ៖ ៗ ៘ ៙ ៚ ៛) when checking for speakable characters
  if (!/[\u1780-\u17D3\u17DC\u17DDa-zA-Z0-9]/.test(s)) return '';
  return s;
}

// Pure SSE parser for Gradio 5 `/gradio_api/call/<fn>/<event_id>` event streams.
// Returns `{ ok, audioUrl, info }` or `{ ok: false, error }` or `null` if incomplete.
export function parseGradioSse(sseText) {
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
        lastError = rawData || 'VoxCPM-Khmer Space error';
      }
      return { ok: false, error: String(lastError).slice(0, 260) };
    }
    if (eventName === 'complete' && rawData) {
      let arr;
      try { arr = JSON.parse(rawData); } catch { return { ok: false, error: 'Invalid JSON from VoxCPM-Khmer Space' }; }
      const fileObj = Array.isArray(arr) ? arr[0] : null;
      const url = fileObj?.url || (fileObj?.path ? `${SPACE_URL}/gradio_api/file=${fileObj.path}` : '');
      const info = Array.isArray(arr) && typeof arr[1] === 'string' ? arr[1] : '';
      if (!url) return { ok: false, error: 'VoxCPM-Khmer Space returned no audio URL' };
      return { ok: true, audioUrl: url, info };
    }
  }
  return lastError ? { ok: false, error: lastError } : null;
}

async function readGradioSseStream(response) {
  const reader = response.body?.getReader?.();
  if (!reader) {
    const txt = await response.text();
    return parseGradioSse(txt) || { ok: false, error: 'VoxCPM-Khmer stream ended without result' };
  }
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    // Inspect completed event blocks as soon as `\n\n` arrives
    const normalized = buf.replace(/\r\n/g, '\n');
    const lastSep = normalized.lastIndexOf('\n\n');
    if (lastSep >= 0) {
      const doneChunk = normalized.slice(0, lastSep + 2);
      const parsed = parseGradioSse(doneChunk);
      if (parsed) {
        try { await reader.cancel(); } catch { /* ignore */ }
        return parsed;
      }
      buf = normalized.slice(lastSep + 2);
    }
  }
  return parseGradioSse(buf) || { ok: false, error: 'VoxCPM-Khmer stream closed before completion' };
}

async function callDesignOnce({ text, desc, cfg = DEFAULT_CFG, steps = DEFAULT_STEPS, seed = 0, hfToken = '' }) {
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const startUrl = `${SPACE_URL}/gradio_api/call/design`;
  const startRes = await fetch(startUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...buildHfAuthHeaders(hfToken, startUrl) },
    body: JSON.stringify({ data: [text, desc, cfg, steps, seed] }),
    signal,
  });
  if (!startRes.ok) {
    const errTxt = await startRes.text().catch(() => '');
    const isAuth = startRes.status === 401 || startRes.status === 403;
    const e = new Error(
      isAuth
        ? 'Hugging Face Token មិនត្រឹមត្រូវ ឬគ្មានសិទ្ធិ (HTTP ' + startRes.status + ') — សូមពិនិត្យ/ប្តូរ HF Token ក្នុងការកំណត់សម្លេង!'
        : `VoxCPM-Khmer HF Space HTTP ${startRes.status}: ${errTxt.slice(0, 180)}`
    );
    e.statusCode = isAuth ? 401 : (startRes.status === 429 ? 429 : 503);
    throw e;
  }
  const startJson = await startRes.json().catch(() => ({}));
  const eventId = String(startJson?.event_id || '').trim();
  if (!eventId) {
    const e = new Error('VoxCPM-Khmer HF Space returned no event_id');
    e.statusCode = 502;
    throw e;
  }

  const streamUrl = `${SPACE_URL}/gradio_api/call/design/${encodeURIComponent(eventId)}`;
  const streamRes = await fetch(streamUrl, {
    method: 'GET',
    headers: { Accept: 'text/event-stream', ...buildHfAuthHeaders(hfToken, streamUrl) },
    signal,
  });
  if (!streamRes.ok) {
    const e = new Error(`VoxCPM-Khmer stream HTTP ${streamRes.status}`);
    e.statusCode = 503;
    throw e;
  }
  const parsed = await readGradioSseStream(streamRes);
  if (!parsed?.ok) {
    const rawMsg = parsed?.error || 'VoxCPM-Khmer generation failed';
    const isQuota = /quota|limit|busy|queue|gpu/i.test(rawMsg);
    const hasTok = Boolean(sanitizeHfToken(hfToken));
    const e = new Error(
      isQuota
        ? `VoxCPM-Khmer Free Hugging Face Space កំពុងមមាញឹក ឬអស់ ZeroGPU Quota បណ្តោះអាសន្ន (${rawMsg}) — ${hasTok ? 'សូមសាកម្តងទៀតពេលក្រោយ ឬប្រើ Edge TTS / Google TTS!' : 'សូមដាក់ Free HF Token ផ្ទាល់ខ្លួនក្នុងការកំណត់សម្លេង ដើម្បីបាន Quota ច្រើនជាង!'}`
        : `VoxCPM-Khmer Error: ${rawMsg}`
    );
    e.statusCode = isQuota ? 429 : 503;
    e.code = isQuota ? 'VOXCPM_QUOTA' : 'VOXCPM_UNAVAILABLE';
    throw e;
  }

  if (!isAllowedHfUrl(parsed.audioUrl)) {
    const e = new Error('Blocked unexpected audio host from VoxCPM-Khmer Space');
    e.statusCode = 502;
    throw e;
  }

  const wavRes = await fetch(parsed.audioUrl, { headers: buildHfAuthHeaders(hfToken, parsed.audioUrl), signal });
  if (!wavRes.ok) {
    const e = new Error(`Failed to download VoxCPM-Khmer WAV (HTTP ${wavRes.status})`);
    e.statusCode = 502;
    throw e;
  }
  const buffer = Buffer.from(await wavRes.arrayBuffer());
  if (buffer.length < 1000 || buffer.slice(0, 4).toString('ascii') !== 'RIFF') {
    const e = new Error('VoxCPM-Khmer Space returned invalid WAV audio');
    e.statusCode = 502;
    throw e;
  }
  return { buffer, contentType: 'audio/wav', ext: 'wav', engineUsed: 'voxcpm-khmer-hf', info: parsed.info || '' };
}

export async function speakVoxCpmKhmerTts({ text, voice = 'Aoede', isNarrator = false, customDict = null, cfg = DEFAULT_CFG, steps = DEFAULT_STEPS, seed = 0, hfToken = '' }) {
  const prepared = prepareVoxCpmText(text, customDict);
  if (!prepared) {
    const e = new Error('អត្ថបទទទេ (Empty text)');
    e.statusCode = 400;
    throw e;
  }
  const desc = resolveVoxCpmVoiceDesc(voice, isNarrator);
  const token = sanitizeHfToken(hfToken || process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN || '');
  const startedAt = Date.now();
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await callDesignOnce({ text: prepared, desc, cfg, steps, seed, hfToken: token });
    } catch (e) {
      lastErr = e;
      if (e.statusCode === 401 || e.statusCode === 403) break;
      const retryable = e.statusCode === 502 || e.statusCode === 503 || e.name === 'TypeError';
      const haveTime = Date.now() - startedAt < 35_000;
      if (attempt === 0 && retryable && haveTime && !/quota/i.test(e.message || '')) {
        await new Promise(r => setTimeout(r, 1200));
        continue;
      }
      break;
    }
  }
  const err = lastErr || new Error('VoxCPM-Khmer HF Space unavailable');
  err.code ||= 'VOXCPM_UNAVAILABLE';
  throw err;
}

// Lightweight cached health probe (30s TTL, never blocks UI startup)
let probeCache = { ts: 0, value: null };
export async function probeVoxCpmStatus({ force = false } = {}) {
  const now = Date.now();
  if (!force && probeCache.value && now - probeCache.ts < 30_000) return probeCache.value;
  try {
    const r = await fetch(`${SPACE_URL}/gradio_api/info`, {
      method: 'GET',
      signal: AbortSignal.timeout(4500),
    });
    const ok = r.ok;
    const value = {
      online: ok,
      spaceHost: new URL(SPACE_URL).hostname,
      latencyHint: 'slow (~10–30s/ប្រយោគ)',
      detail: ok ? 'Free Online Hugging Face Space រួចរាល់ (យឺតជាង Google/Edge TTS)' : `Space HTTP ${r.status}`,
    };
    probeCache = { ts: now, value };
    return value;
  } catch (e) {
    const value = {
      online: false,
      spaceHost: new URL(SPACE_URL).hostname,
      latencyHint: 'slow (~10–30s/ប្រយោគ)',
      detail: e?.name === 'TimeoutError' ? 'HF Space ឆ្លើយយឺត/កំពុងដាស់' : 'មិនអាចភ្ជាប់ HF Space បានទេ',
    };
    probeCache = { ts: now, value };
    return value;
  }
}

export const VOXCPM_SPACE_INFO = {
  id: 'voxcpm',
  label: 'VoxCPM-Khmer (Free Online · Hugging Face)',
  speedNoteKm: 'យឺតជាង Google TTS និង Edge TTS (~10–30 វិនាទី/ប្រយោគ)',
};
