// Direct VoxCPM2-Khmer Online Cloud GPU Pool Client (Zero Port 7860, Zero Extra npm Dependencies).
// Clones the full Khmer Voice Studio workflow directly into Khmer Animator AI Studio (Web + Python Desktop App):
//   - Multi-endpoint pool (sumnim/ravuthz/nphearum Flash/openbmb/VoxPocket) with auto-failover & cooldown
//   - Unified Khmer + English normalizer (phones in ខ្ទង់រយ, ៛/$/%, ៗ exceptions, [tune] tags)
//   - 16 Reading Tune / Emotion modes + per-line prefix/inline/trailing `[tag]` switching
//   - Auto Single-Voice Lock in Design mode + auto `ultimate -> reference` on styled/short VoxCPM2 lines
//   - Zero-Noise Studio FFmpeg denoising (cached ref.wav pre-denoise + post-compressor noise gate + micro-fades)
//   - Private Voice Profiles (local `voices/` dir, encrypted API tokens via secret-box.js)
import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  dbGetKv, dbSetKv, dbGetTtsCache, dbRecordTtsCache,
  dbReleaseLease, dbRenewLease, dbTryAcquireLease, dbTtsCacheStats,
} from './shared-db.js';
import { getObject, isRemoteObjectStoreEnabled, putObject } from './object-store.js';
import { decryptSecret, encryptSecret } from './secret-box.js';
import { scopedKvKey } from './request-ctx.js';
import { TUNE_PRESETS, resolveTune, resolveStoryEmotionPrompt, storyEmotionToTuneId, inferEmotionFromText } from './voxcpm-tunes.js';
import { normalizeKhmer, parseTunedScriptLines, stripTuneTags } from './khmer-normalizer.js';
import {
  TARGET_SR,
  concatWavSegments,
  denoiseReferenceFile,
  denoiseWavBufferOnce,
  measureBufferDurationAndRms,
  postprocessWavBuffer,
  resolveFfmpeg,
  saveCleanReferenceWav,
} from './voxcpm-audio.js';
import { callFreeHfDesign, getFreeHfHealth, prewarmFreeHfSpace, probeFreeHfSpace } from './voxcpm-hf-free.js';

export { inferEmotionFromText, TUNE_PRESETS };

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const resolveCacheRoot = () => (process.env.KAS_CACHE_DIR ? path.resolve(process.env.KAS_CACHE_DIR) : path.join(ROOT, 'cache'));
const CACHE_DIR = path.join(resolveCacheRoot(), 'tts-voxcpm');
const CLEAN_REF_CACHE_DIR = path.join(resolveCacheRoot(), 'voxcpm-clean-refs');
const ROLE_ANCHOR_DIR = path.join(resolveCacheRoot(), 'voxcpm-role-anchors');
const LEGACY_CACHE_DIRS = [path.join(resolveCacheRoot(), 'tts-gemini'), path.join(resolveCacheRoot(), 'tts')];

export function resolveVoicesDir() {
  if (process.env.KAS_VOICES_DIR) return path.resolve(process.env.KAS_VOICES_DIR);
  if (process.env.KAS_DATA_DIR) return path.join(path.resolve(process.env.KAS_DATA_DIR), 'voices');
  return path.join(ROOT, 'voices');
}

const KV_POOL_KEY = 'voxcpm_pool_config_v1';
const KV_DICT_KEY = 'tts_custom_dict';

export const VOXCPM_MODEL_PRESETS = [
  { id: 'sumnim/VoxCPM2-Khmer', label: 'sumnim/VoxCPM2-Khmer (2B · 48kHz)', arch: 'voxcpm2', defaultSteps: 12, defaultCfg: 2.0 },
  { id: 'ravuthz/VoxCPM2-khmer', label: 'ravuthz/VoxCPM2-khmer (2B · 48kHz)', arch: 'voxcpm2', defaultSteps: 12, defaultCfg: 2.0 },
  { id: 'openbmb/VoxCPM2', label: 'openbmb/VoxCPM2 Official (2B · 48kHz)', arch: 'voxcpm2', defaultSteps: 12, defaultCfg: 2.0 },
  { id: 'nphearum/VoxCPM2-Flash', label: 'nphearum/VoxCPM2-Flash (Fast · 4 steps)', arch: 'voxcpm2', defaultSteps: 4, defaultCfg: 2.0 },
  { id: 'muyleanging/VoxPocket-TTS-Khmer', label: 'muyleanging/VoxPocket-TTS-Khmer (0.8B · 44.1kHz)', arch: 'voxcpm', defaultSteps: 16, defaultCfg: 2.6 },
  { id: 'INGMUYLEANG/VoxPocket-v5', label: 'INGMUYLEANG/VoxPocket-v5 (0.8B · 44.1kHz)', arch: 'voxcpm', defaultSteps: 16, defaultCfg: 2.6 },
];

function defaultEndpoints() {
  return [
    { id: 'ep_sumnim', name: 'Primary · Colab (sumnim/VoxCPM2-Khmer)', modelId: 'sumnim/VoxCPM2-Khmer', serverUrl: '', apiTokenEnc: '', enabled: true, priority: 1 },
    { id: 'ep_ravuthz', name: 'Backup 1 · ravuthz/VoxCPM2-khmer', modelId: 'ravuthz/VoxCPM2-khmer', serverUrl: '', apiTokenEnc: '', enabled: true, priority: 2 },
    { id: 'ep_flash', name: 'Backup 2 · nphearum/VoxCPM2-Flash', modelId: 'nphearum/VoxCPM2-Flash', serverUrl: '', apiTokenEnc: '', enabled: true, priority: 3 },
    { id: 'ep_voxpocket', name: 'Backup 3 · VoxPocket-TTS-Khmer', modelId: 'muyleanging/VoxPocket-TTS-Khmer', serverUrl: '', apiTokenEnc: '', enabled: true, priority: 4 },
  ];
}

function loadCustomDict() {
  const d = dbGetKv(scopedKvKey(KV_DICT_KEY));
  return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {};
}

function dictSig(d) {
  const keys = Object.keys(d || {}).sort();
  if (!keys.length) return '';
  return createHash('sha256').update(JSON.stringify(keys.map(k => [k, d[k]]))).digest('hex').slice(0, 8);
}

function normalizeUrl(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    return u.origin + u.pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function loadPoolConfig() {
  const raw = dbGetKv(scopedKvKey(KV_POOL_KEY)) || {};
  const endpoints = Array.isArray(raw.endpoints) && raw.endpoints.length
    ? raw.endpoints.map((ep, i) => ({
        id: String(ep.id || `ep_${i + 1}`).replace(/[^A-Za-z0-9_-]/g, ''),
        name: String(ep.name || ep.modelId || `Endpoint ${i + 1}`).slice(0, 80),
        modelId: String(ep.modelId || ep.model_id || 'sumnim/VoxCPM2-Khmer'),
        serverUrl: normalizeUrl(ep.serverUrl ?? ep.server_url ?? ''),
        apiTokenEnc: String(ep.apiTokenEnc || ''),
        enabled: ep.enabled !== false,
        priority: Number(ep.priority) || (i + 1),
      }))
    : defaultEndpoints();

  return {
    autoFailover: raw.autoFailover !== false,
    voiceConsistency: raw.voiceConsistency !== false,
    useStyleTag: raw.useStyleTag !== false,
    cleanRefNoise: raw.cleanRefNoise !== false,
    defaultCloneMode: ['ultimate', 'reference', 'design'].includes(raw.defaultCloneMode) ? raw.defaultCloneMode : 'reference',
    defaultVoiceId: String(raw.defaultVoiceId || '__design__'),
    defaultMastering: ['cinema', 'studio_clean', 'clarity', 'broadcast', 'trim', 'none'].includes(raw.defaultMastering) ? raw.defaultMastering : 'cinema',
    emotionStyleMode: ['strict', 'gentle', 'expressive'].includes(raw.emotionStyleMode) ? raw.emotionStyleMode : 'strict',
    defaultSteps: Math.max(4, Math.min(32, Math.round(Number(raw.defaultSteps) || 12))),
    defaultCfg: Math.max(1.0, Math.min(4.0, Number(raw.defaultCfg) || 2.0)),
    connectTimeoutSec: Math.max(3, Math.min(30, Number(raw.connectTimeoutSec) || 7)),
    timeoutSec: Math.max(20, Math.min(240, Number(raw.timeoutSec) || 120)),
    cooldownSec: Math.max(5, Math.min(300, Number(raw.cooldownSec) || 45)),
    activeEndpointId: String(raw.activeEndpointId || ''),
    roleVoices: (raw.roleVoices && typeof raw.roleVoices === 'object') ? { ...raw.roleVoices } : {},
    endpoints: endpoints.sort((a, b) => a.priority - b.priority),
  };
}

function epToken(ep) {
  return ep?.apiTokenEnc ? String(decryptSecret(ep.apiTokenEnc) || '').trim() : '';
}

export function publicPoolConfig(cfg = loadPoolConfig()) {
  const { endpoints, ...rest } = cfg;
  return {
    engine: 'voxcpm2-khmer-cloud',
    provider: 'voxcpm',
    mode: 'voxcpm',
    model: endpoints[0]?.modelId || 'sumnim/VoxCPM2-Khmer',
    modelId: endpoints[0]?.modelId || 'sumnim/VoxCPM2-Khmer',
    models: VOXCPM_MODEL_PRESETS,
    tunes: TUNE_PRESETS,
    ...rest,
    endpoints: endpoints.map(ep => {
      const rt = getRuntime(ep.id);
      const hasUrl = Boolean(ep.serverUrl);
      const coolingRem = Math.max(0, Math.round((rt.cooldownUntil - Date.now()) / 1000));
      const status = !hasUrl ? 'no_url' : (!ep.enabled ? 'disabled' : (coolingRem > 0 ? 'degraded' : rt.status));
      return {
        id: ep.id,
        name: ep.name,
        modelId: ep.modelId,
        serverUrl: ep.serverUrl,
        hasToken: Boolean(ep.apiTokenEnc),
        enabled: ep.enabled,
        priority: ep.priority,
        status,
        cooldownRemainingSec: coolingRem,
        latencyMs: rt.latencyMs,
        gpu: rt.gpu,
        loaded: rt.loaded,
        lastError: rt.lastError,
      };
    }),
  };
}

export function savePoolConfig(patch = {}) {
  const cur = loadPoolConfig();
  const prevById = new Map(cur.endpoints.map(e => [e.id, e]));
  const next = { ...cur };

  if (typeof patch.autoFailover === 'boolean') next.autoFailover = patch.autoFailover;
  if (typeof patch.voiceConsistency === 'boolean') next.voiceConsistency = patch.voiceConsistency;
  if (typeof patch.useStyleTag === 'boolean') next.useStyleTag = patch.useStyleTag;
  if (typeof patch.cleanRefNoise === 'boolean') next.cleanRefNoise = patch.cleanRefNoise;
  if (['ultimate', 'reference', 'design'].includes(patch.defaultCloneMode)) next.defaultCloneMode = patch.defaultCloneMode;
  if (typeof patch.defaultVoiceId === 'string') next.defaultVoiceId = patch.defaultVoiceId.trim().slice(0, 80) || '__design__';
  if (['cinema', 'studio_clean', 'clarity', 'broadcast', 'trim', 'none'].includes(patch.defaultMastering)) next.defaultMastering = patch.defaultMastering;
  if (['strict', 'gentle', 'expressive'].includes(patch.emotionStyleMode)) next.emotionStyleMode = patch.emotionStyleMode;
  if (patch.defaultSteps !== undefined) next.defaultSteps = Math.max(4, Math.min(32, Math.round(Number(patch.defaultSteps) || 12)));
  if (patch.defaultCfg !== undefined) next.defaultCfg = Math.max(1.0, Math.min(4.0, Number(patch.defaultCfg) || 2.0));
  if (patch.connectTimeoutSec !== undefined) next.connectTimeoutSec = Math.max(3, Math.min(30, Number(patch.connectTimeoutSec) || 7));
  if (patch.timeoutSec !== undefined) next.timeoutSec = Math.max(20, Math.min(240, Number(patch.timeoutSec) || 120));
  if (patch.cooldownSec !== undefined) next.cooldownSec = Math.max(5, Math.min(300, Number(patch.cooldownSec) || 45));
  if (typeof patch.activeEndpointId === 'string') next.activeEndpointId = patch.activeEndpointId.trim();
  if (patch.roleVoices && typeof patch.roleVoices === 'object') {
    next.roleVoices = { ...cur.roleVoices, ...patch.roleVoices };
  }

  if (Array.isArray(patch.endpoints)) {
    next.endpoints = patch.endpoints.map((ep, i) => {
      const id = String(ep.id || `ep_${randomUUID().slice(0, 6)}`).replace(/[^A-Za-z0-9_-]/g, '');
      const prev = prevById.get(id);
      let apiTokenEnc = prev?.apiTokenEnc || '';
      const rawTok = ep.apiToken ?? ep.api_token;
      if (rawTok === '__CLEAR__') apiTokenEnc = '';
      else if (typeof rawTok === 'string' && rawTok.trim() && !/^[•*]+$/.test(rawTok.trim())) {
        apiTokenEnc = encryptSecret(rawTok.trim());
      }
      return {
        id,
        name: String(ep.name || ep.modelId || `GPU ${i + 1}`).slice(0, 80),
        modelId: String(ep.modelId || ep.model_id || 'sumnim/VoxCPM2-Khmer'),
        serverUrl: normalizeUrl(ep.serverUrl ?? ep.server_url ?? prev?.serverUrl ?? ''),
        apiTokenEnc,
        enabled: ep.enabled !== false,
        priority: Number(ep.priority) || (i + 1),
      };
    });
  }
  dbSetKv(scopedKvKey(KV_POOL_KEY), next);
  return loadPoolConfig();
}

// ---------- Runtime Failover State ----------
const epRuntime = new Map();
let failoverCount = 0;
let lastFailoverEvent = null;

function getRuntime(id) {
  if (!epRuntime.has(id)) {
    epRuntime.set(id, { status: 'unknown', cooldownUntil: 0, latencyMs: null, gpu: {}, loaded: false, lastError: '' });
  }
  return epRuntime.get(id);
}

function markEpSuccess(ep, data = null, latencyMs = null) {
  const rt = getRuntime(ep.id);
  rt.status = data?.loaded === false ? 'unloaded' : 'ready';
  rt.cooldownUntil = 0;
  rt.lastError = '';
  if (latencyMs !== null) rt.latencyMs = latencyMs;
  if (data?.gpu) rt.gpu = data.gpu;
  if (typeof data?.loaded === 'boolean') rt.loaded = data.loaded;
}

function markEpFailure(ep, errMsg, cooldownSec = 45) {
  const rt = getRuntime(ep.id);
  rt.status = 'error';
  rt.lastError = String(errMsg || '').slice(0, 200);
  rt.cooldownUntil = Date.now() + Math.max(5, cooldownSec) * 1000;
}

function orderedCandidates(cfg = loadPoolConfig()) {
  const usable = cfg.endpoints.filter(e => e.enabled && e.serverUrl);
  if (!usable.length) return [];
  const now = Date.now();
  const active = usable.find(e => e.id === cfg.activeEndpointId);
  const sorted = [...usable].sort((a, b) => a.priority - b.priority);
  if (active) {
    const rest = sorted.filter(e => e.id !== active.id);
    sorted.splice(0, sorted.length, active, ...rest);
  }
  const healthy = sorted.filter(e => getRuntime(e.id).cooldownUntil <= now);
  const cooling = sorted.filter(e => getRuntime(e.id).cooldownUntil > now);
  return cfg.autoFailover ? [...healthy, ...cooling] : [sorted[0]];
}

export async function probeEndpoint(serverUrl, apiToken = '', { epId = '', timeoutMs = 6000 } = {}) {
  const url = normalizeUrl(serverUrl);
  if (!url) return { connected: false, status: 'no_url', lastError: 'No Server URL configured' };
  const t0 = Date.now();
  try {
    const headers = apiToken ? { Authorization: `Bearer ${apiToken}` } : {};
    const r = await fetch(`${url}/health`, { headers, signal: AbortSignal.timeout(timeoutMs) });
    const lat = Date.now() - t0;
    if (!r.ok) {
      const msg = `HTTP ${r.status}`;
      if (epId) markEpFailure({ id: epId }, msg, loadPoolConfig().cooldownSec);
      return { connected: false, status: 'error', latencyMs: lat, lastError: msg };
    }
    const data = await r.json().catch(() => ({}));
    if (epId) markEpSuccess({ id: epId }, data, lat);
    return { connected: true, latencyMs: lat, status: data.loaded ? 'ready' : 'unloaded', ...data };
  } catch (err) {
    const msg = err?.name === 'TimeoutError' ? 'Timeout' : (err?.message || 'Network error');
    if (epId) markEpFailure({ id: epId }, msg, loadPoolConfig().cooldownSec);
    return { connected: false, status: 'offline', latencyMs: null, lastError: msg };
  }
}

export async function probeVoxCpmPoolStatus() {
  const cfg = loadPoolConfig();
  const cands = orderedCandidates(cfg);
  if (!cands.length) {
    if (process.env.VOXCPM_DISABLE_HF_FREE !== '1') {
      prewarmFreeHfSpace();
      const hf = await probeFreeHfSpace();
      if (hf.online) {
        return {
          online: true,
          ready: true,
          engine: 'voxcpm-khmer-hf-free',
          provider: 'voxcpm',
          mode: 'hf-free',
          isVoxCpm: true,
          hasEndpoint: true,
          activeEndpoint: { id: hf.id, name: hf.name, modelId: hf.modelId },
          activeModel: hf.modelId,
          gpu: { provider: 'Hugging Face ZeroGPU (Free · No Token)' },
          latencyMs: hf.latencyMs,
          failoverCount,
          lastFailover: lastFailoverEvent,
          hfHealth: getFreeHfHealth(),
          endpoints: publicPoolConfig(cfg).endpoints,
          recommendedConcurrency: 2,
          detail: `VoxCPM-Khmer Free រួចរាល់ · ${hf.name} (${hf.latencyMs}ms · មិនបាច់ Link/API/Token!)`,
          cache: dbTtsCacheStats?.() || {},
        };
      }
    }
    return {
      online: false,
      ready: false,
      engine: 'voxcpm-khmer-hf-free',
      provider: 'voxcpm',
      mode: 'hf-free',
      isVoxCpm: true,
      hasEndpoint: false,
      activeEndpoint: null,
      failoverCount,
      lastFailover: lastFailoverEvent,
      hfHealth: getFreeHfHealth(),
      endpoints: publicPoolConfig(cfg).endpoints,
      recommendedConcurrency: 2,
      detail: 'VoxCPM-Khmer Free កំពុងរវល់/Offline — សាកម្តងទៀត ឬដាក់ Colab URL (Optional, មិនចាំ Token)',
      cache: dbTtsCacheStats?.() || {},
    };
  }
  const activeEp = cands[0];
  const probe = await probeEndpoint(activeEp.serverUrl, epToken(activeEp), { epId: activeEp.id, timeoutMs: cfg.connectTimeoutSec * 1000 });
  if (probe.connected) {
    return {
      online: true,
      ready: true,
      engine: 'voxcpm2-khmer-cloud',
      provider: 'voxcpm',
      mode: 'voxcpm',
      isVoxCpm: true,
      hasEndpoint: true,
      activeEndpoint: { id: activeEp.id, name: activeEp.name, modelId: probe.model_id || activeEp.modelId },
      activeModel: probe.model_id || activeEp.modelId,
      gpu: probe.gpu || {},
      latencyMs: probe.latencyMs,
      failoverCount,
      lastFailover: lastFailoverEvent,
      endpoints: publicPoolConfig(cfg).endpoints,
      recommendedConcurrency: 2,
      detail: `☁ VoxCPM2-Khmer រួចរាល់ · ${activeEp.name} (${probe.latencyMs}ms)`,
      cache: dbTtsCacheStats?.() || {},
    };
  }
  // Try backup endpoints if primary is down
  for (let i = 1; i < cands.length; i++) {
    const bp = await probeEndpoint(cands[i].serverUrl, epToken(cands[i]), { epId: cands[i].id, timeoutMs: cfg.connectTimeoutSec * 1000 });
    if (bp.connected) {
      failoverCount++;
      lastFailoverEvent = { from: activeEp.name, to: cands[i].name, reason: probe.lastError, at: Date.now() };
      savePoolConfig({ activeEndpointId: cands[i].id });
      return {
        online: true,
        ready: true,
        engine: 'voxcpm2-khmer-cloud',
        provider: 'voxcpm',
        mode: 'voxcpm',
        isVoxCpm: true,
        hasEndpoint: true,
        activeEndpoint: { id: cands[i].id, name: cands[i].name, modelId: bp.model_id || cands[i].modelId },
        activeModel: bp.model_id || cands[i].modelId,
        gpu: bp.gpu || {},
        latencyMs: bp.latencyMs,
        failoverCount,
        lastFailover: lastFailoverEvent,
        endpoints: publicPoolConfig(loadPoolConfig()).endpoints,
        recommendedConcurrency: 2,
        detail: `☁ Auto-Switched → ${cands[i].name} (${bp.latencyMs}ms)`,
        cache: dbTtsCacheStats?.() || {},
      };
    }
  }
  return {
    online: false,
    ready: false,
    engine: 'voxcpm2-khmer-cloud',
    provider: 'voxcpm',
    mode: 'voxcpm',
    isVoxCpm: true,
    hasEndpoint: true,
    activeEndpoint: null,
    failoverCount,
    lastFailover: lastFailoverEvent,
    endpoints: publicPoolConfig(cfg).endpoints,
    recommendedConcurrency: 1,
    detail: `⚠ ភ្ជាប់ Cloud GPU មិនបាន (${probe.lastError || 'Offline'}) — ប្រើ HF Free បណ្តោះអាសន្ន ឬពិនិត្យ URL`,
    cache: dbTtsCacheStats?.() || {},
  };
}

// ---------- Local Private Voice Profiles (`voices/` — gitignored) ----------
function slugifyName(name) {
  const s = String(name || 'voice').trim().replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  return s || `voice_${Date.now()}`;
}

export async function listVoiceProfiles() {
  const dir = resolveVoicesDir();
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const out = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const pj = path.join(dir, ent.name, 'profile.json');
    const rw = path.join(dir, ent.name, 'ref.wav');
    if (!existsSync(pj) || !existsSync(rw)) continue;
    try {
      const meta = JSON.parse(await readFile(pj, 'utf8'));
      out.push({
        id: ent.name,
        name: String(meta.name || ent.name),
        refText: String(meta.ref_text || meta.refText || ''),
        refWav: rw,
        refUrl: `/api/voxcpm/voices/${encodeURIComponent(ent.name)}/ref`,
        durationSec: Number(meta.duration_sec || meta.durationSec || 0),
        cfgValue: Number(meta.cfg_value || meta.cfgValue || 2.0),
        steps: Number(meta.inference_timesteps || meta.steps || 12),
        notes: String(meta.notes || ''),
      });
    } catch { /* skip broken profile */ }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getVoiceProfile(voiceId) {
  const id = String(voiceId || '').trim();
  if (!id || id === '__design__' || id === 'design') return null;
  const list = await listVoiceProfiles();
  return list.find(p => p.id === id) || null;
}

export async function createVoiceProfile({ name, refText = '', audioBuffer, filename = 'ref.wav', denoise = true, startSec = 0, endSec = 0, cfgValue = 2.0, steps = 12 }) {
  if (!audioBuffer?.length) throw new Error('Audio clip is required.');
  const dir = resolveVoicesDir();
  await mkdir(dir, { recursive: true });
  let slug = slugifyName(name);
  let i = 2;
  while (existsSync(path.join(dir, slug))) slug = `${slugifyName(name)}_${i++}`;
  const folder = path.join(dir, slug);
  const refWav = path.join(folder, 'ref.wav');
  const dur = await saveCleanReferenceWav(audioBuffer, refWav, { filename, denoise, startSec, endSec });
  const meta = {
    name: String(name || slug).trim(),
    ref_wav: refWav,
    ref_text: String(refText || '').trim(),
    duration_sec: Number(dur.toFixed(2)),
    cfg_value: Number(cfgValue) || 2.0,
    inference_timesteps: Math.round(Number(steps) || 12),
    engine: 'voxcpm2-khmer-cloud',
    created_at: Date.now() / 1000,
  };
  await writeFile(path.join(folder, 'profile.json'), JSON.stringify(meta, null, 2), 'utf8');
  return getVoiceProfile(slug);
}

export async function deleteVoiceProfile(voiceId) {
  const safe = String(voiceId || '').replace(/[^A-Za-z0-9_-]/g, '');
  if (!safe) throw new Error('Invalid profile id');
  const target = path.resolve(resolveVoicesDir(), safe);
  if (path.dirname(target) !== path.resolve(resolveVoicesDir())) throw new Error('Forbidden');
  await rm(target, { recursive: true, force: true });
}

// ---------- Cloud Pool Generate with Zero-Config HF Free Auto-Fallback ----------
async function postGenerateToPool({
  text,
  refWavBuf = null,
  refName = 'ref.wav',
  refText = '',
  cloneMode = 'reference',
  style = '',
  cfgValue = 2.0,
  steps = 12,
  loraId = '',
  personaPrompt = '',
  voice = 'Aoede',
  isNarrator = false,
  anchorKey = '',
}) {
  const cfg = loadPoolConfig();
  const cands = orderedCandidates(cfg);
  const errors = [];
  const failoverFrom = [];
  if (!cands.length) {
    if (process.env.VOXCPM_DISABLE_HF_FREE === '1') {
      const e = new Error('មិនទាន់មាន Google Colab GPU URL — ចុច ⚙️ ដើម្បីដាក់ URL (Optional)!');
      e.statusCode = 400;
      throw e;
    }
    const hfFastSteps = steps >= 16 ? 10 : 6;
    return await callFreeHfDesign({
      text,
      personaOrVoice: personaPrompt || style || voice,
      isNarrator,
      anchorKey,
      cfgValue,
      steps: hfFastSteps,
      timeoutMs: Math.max(40_000, Math.min(60_000, cfg.timeoutSec * 1000)),
    });
  }
  for (let i = 0; i < cands.length; i++) {
    const ep = cands[i];
    const epSteps = /flash/i.test(ep.modelId) && steps > 6 ? 4 : steps;
    const form = new FormData();
    form.set('text', text);
    form.set('ref_text', refText ? normalizeKhmer(refText) : '');
    form.set('clone_mode', cloneMode);
    form.set('cfg_value', String(cfgValue));
    form.set('steps', String(epSteps));
    form.set('style', style || '');
    form.set('lora_id', loraId || '');
    form.set('retry_badcase', 'true');
    if (refWavBuf && cloneMode !== 'design') {
      form.set('ref_audio', new Blob([refWavBuf], { type: 'audio/wav' }), refName || 'ref.wav');
    }
    const headers = epToken(ep) ? { Authorization: `Bearer ${epToken(ep)}` } : {};
    const t0 = Date.now();
    try {
      const r = await fetch(`${ep.serverUrl}/generate`, {
        method: 'POST',
        headers,
        body: form,
        signal: AbortSignal.timeout(cfg.timeoutSec * 1000),
      });
      if (!r.ok) {
        const bodyTxt = await r.text().catch(() => '');
        throw new Error(`HTTP ${r.status}: ${bodyTxt.slice(0, 160)}`);
      }
      const arr = Buffer.from(await r.arrayBuffer());
      if (arr.length < 256) throw new Error('Empty audio returned');
      markEpSuccess(ep, null, Date.now() - t0);
      if (i > 0) {
        failoverCount++;
        lastFailoverEvent = { from: cands[0].name, to: ep.name, reason: errors[errors.length - 1], at: Date.now() };
      }
      return { wavBuf: arr, endpointName: ep.name, modelId: ep.modelId, failoverFrom };
    } catch (err) {
      const msg = err?.name === 'TimeoutError' ? 'Timeout' : String(err?.message || err).slice(0, 180);
      errors.push(`${ep.name}: ${msg}`);
      failoverFrom.push(ep.name);
      markEpFailure(ep, msg, cfg.cooldownSec);
    }
  }
  // If all user Colab endpoints failed, seamlessly try Free Public HF ZeroGPU (NO API / NO Token!)
  if (process.env.VOXCPM_DISABLE_HF_FREE !== '1') {
    try {
      const hfRes = await callFreeHfDesign({
        text,
        personaOrVoice: personaPrompt || style || voice,
        isNarrator,
        anchorKey,
        cfgValue,
        steps: steps >= 16 ? 10 : 6,
        timeoutMs: Math.max(40_000, Math.min(60_000, cfg.timeoutSec * 1000)),
      });
      return { ...hfRes, failoverFrom: [...failoverFrom, ...(hfRes.failoverFrom || [])] };
    } catch (hfErr) {
      errors.push(hfErr?.message || String(hfErr));
    }
  }
  const e = new Error('All Online GPU endpoints failed → ' + errors.join(' | '));
  e.statusCode = 502;
  throw e;
}

// ---------- Cache (64 MB LRU RAM + Disk + optional R2) ----------
const MAX_MEM_BYTES = Math.max(8, Number(process.env.TTS_MEM_CACHE_MB) || 64) * 1024 * 1024;
const memCache = new Map();
let memBytes = 0;

function memGet(k) {
  const rec = memCache.get(k);
  if (!rec) return null;
  memCache.delete(k);
  memCache.set(k, rec);
  return { buffer: rec.buffer, contentType: 'audio/wav', ext: 'wav', cacheKey: k, engineUsed: 'voxcpm-ram-cache' };
}

function memSet(k, buf) {
  if (!buf?.length || buf.length > 10 * 1024 * 1024) return;
  const prev = memCache.get(k);
  if (prev) { memCache.delete(k); memBytes -= prev.buffer.length; }
  while (memBytes + buf.length > MAX_MEM_BYTES && memCache.size > 0) {
    const oldK = memCache.keys().next().value;
    memBytes -= memCache.get(oldK)?.buffer?.length || 0;
    memCache.delete(oldK);
  }
  memCache.set(k, { buffer: buf });
  memBytes += buf.length;
}

async function readDiskCache(key) {
  const mem = memGet(key);
  if (mem) return mem;
  const p = path.join(CACHE_DIR, `${key}.wav`);
  try {
    const buf = await readFile(p);
    if (buf.length > 200) {
      memSet(key, buf);
      return { buffer: buf, contentType: 'audio/wav', ext: 'wav', cacheKey: key, engineUsed: 'voxcpm-disk-cache' };
    }
  } catch { /* miss */ }
  if (isRemoteObjectStoreEnabled()) {
    const rec = dbGetTtsCache(key);
    if (rec?.storageKey) {
      const obj = await getObject(rec.storageKey).catch(() => null);
      if (obj?.buffer?.length > 200) {
        memSet(key, obj.buffer);
        return { buffer: obj.buffer, contentType: 'audio/wav', ext: 'wav', cacheKey: key, engineUsed: 'voxcpm-r2-cache' };
      }
    }
  }
  return null;
}

async function writeDiskCache(key, buf, engine = 'voxcpm2-khmer-cloud') {
  memSet(key, buf);
  await mkdir(CACHE_DIR, { recursive: true });
  const target = path.join(CACHE_DIR, `${key}.wav`);
  const tmp = `${target}.${process.pid}.${Date.now()}.part`;
  await writeFile(tmp, buf);
  await rename(tmp, target).catch(async () => { await rm(tmp, { force: true }).catch(() => {}); });
  dbRecordTtsCache({ hash: key, filePath: target, contentType: 'audio/wav', ext: 'wav', size: buf.length, engine });
  if (isRemoteObjectStoreEnabled()) putObject(`tts-voxcpm/${key}.wav`, buf, 'audio/wav').catch(() => {});
}

// ---------- Persistent Role Voice Anchor Store (locks Narrator / Child / Elder / Male / Female across ALL beats!) ----------
const roleAnchorMem = new Map();

function sanitizeAnchorId(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  return createHash('sha256').update(s).digest('hex').slice(0, 24);
}

async function readRoleAnchor(anchorKey) {
  const id = sanitizeAnchorId(anchorKey);
  if (!id) return null;
  if (roleAnchorMem.has(id)) return roleAnchorMem.get(id);
  const wavPath = path.join(ROLE_ANCHOR_DIR, `${id}.wav`);
  const metaPath = path.join(ROLE_ANCHOR_DIR, `${id}.json`);
  try {
    const [wavBuf, metaRaw] = await Promise.all([readFile(wavPath), readFile(metaPath, 'utf8')]);
    if (wavBuf?.length > 400) {
      const meta = JSON.parse(metaRaw);
      const entry = { wavBuf, text: String(meta.text || ''), mode: meta.mode === 'ultimate' ? 'ultimate' : 'reference', personaPrompt: String(meta.personaPrompt || '') };
      roleAnchorMem.set(id, entry);
      return entry;
    }
  } catch { /* miss */ }
  return null;
}

async function writeRoleAnchor(anchorKey, { wavBuf, text = '', mode = 'reference', personaPrompt = '' }) {
  const id = sanitizeAnchorId(anchorKey);
  if (!id || !wavBuf?.length) return null;
  const entry = { wavBuf, text: String(text || ''), mode: mode === 'ultimate' ? 'ultimate' : 'reference', personaPrompt: String(personaPrompt || '') };
  roleAnchorMem.set(id, entry);
  await mkdir(ROLE_ANCHOR_DIR, { recursive: true });
  const wavPath = path.join(ROLE_ANCHOR_DIR, `${id}.wav`);
  const metaPath = path.join(ROLE_ANCHOR_DIR, `${id}.json`);
  const tmpW = `${wavPath}.${process.pid}.${Date.now()}.part`;
  await writeFile(tmpW, wavBuf);
  await rename(tmpW, wavPath).catch(async () => { await rm(tmpW, { force: true }).catch(() => {}); });
  await writeFile(metaPath, JSON.stringify({
    anchorKey: String(anchorKey).slice(0, 120),
    text: entry.text,
    mode: entry.mode,
    personaPrompt: entry.personaPrompt,
    createdAt: Date.now(),
  }), 'utf8');
  return entry;
}

export async function clearRoleAnchors() {
  let removed = roleAnchorMem.size;
  roleAnchorMem.clear();
  const list = await readdir(ROLE_ANCHOR_DIR).catch(() => []);
  for (const name of list) {
    await unlink(path.join(ROLE_ANCHOR_DIR, name)).catch(() => {});
    removed++;
  }
  return removed;
}

function estimateSpokenUnits(text) {
  return String(text || '').replace(/[\u200B-\u200D\u2060\uFEFF\u17D2\s។៕៖,!?;…"'«»]+/g, '').length;
}

export function validateGeneratedWavStats(stats, spokenText) {
  const dur = Number(stats?.dur) || 0;
  const rms = Number(stats?.rms) || 0;
  const units = estimateSpokenUnits(spokenText);
  if (dur < 0.22 || rms < 0.004) return { ok: false, reason: 'silent_or_empty' };
  const minDur = Math.max(0.28, units * 0.030);
  const maxDur = Math.max(4.0, units * 0.30 + 2.5);
  if (units >= 8 && dur < minDur) return { ok: false, reason: 'truncated' };
  if (units >= 8 && dur > maxDur) return { ok: false, reason: 'runaway' };
  if (stats?.isMuffled && dur >= 0.8) return { ok: false, reason: 'muffled' };
  return { ok: true, reason: 'ok' };
}

export function computeVoxCpmCacheKey(payload = {}) {
  const cfg = loadPoolConfig();
  const isNarrator = Boolean(payload.isNarrator);
  const emotionMode = ['strict', 'gentle', 'expressive'].includes(payload.emotionStyleMode) ? payload.emotionStyleMode : cfg.emotionStyleMode;
  const norm = {
    v: 'voxcpm2-lock-v4',
    text: String(payload.text || '').trim(),
    voice: String(payload.voiceId || payload.voice || cfg.defaultVoiceId || '__design__'),
    anchor: String(payload.anchorKey || '').trim(),
    persona: String(payload.personaPrompt || '').trim(),
    cm: String(payload.cloneMode || cfg.defaultCloneMode),
    tune: String(payload.tune || ''),
    em: emotionMode,
    style: isNarrator ? '' : String(payload.emotionStyle || payload.stylePrompt || payload.style || '').trim(),
    nar: isNarrator ? 1 : 0,
    mast: String(payload.mastering || cfg.defaultMastering),
    tag: payload.useStyleTag ?? cfg.useStyleTag ? 1 : 0,
    steps: Number(payload.steps) || cfg.defaultSteps,
    cfg: Number(payload.cfgValue) || cfg.defaultCfg,
    ro: Number(payload.rateOffset) || 0,
    d: dictSig(loadCustomDict()),
  };
  return createHash('sha256').update(JSON.stringify(norm)).digest('hex').slice(0, 32);
}

export async function tryReadVoxCpmCache(payload = {}) {
  if (!String(payload.text || '').trim()) return null;
  return readDiskCache(computeVoxCpmCacheKey(payload));
}

// ---------- Main Synthesis Entrypoint (All Story Beats + Voice Studio Tests) ----------
export async function speakVoxCpm(payload = {}) {
  const cfg = loadPoolConfig();
  const rawText = String(payload.text || '').trim();
  if (!rawText) {
    const e = new Error('អត្ថបទទទេ (Empty text)');
    e.statusCode = 400;
    throw e;
  }

  const useCache = payload.useCache !== false && payload.use_cache !== false;
  const cacheKey = computeVoxCpmCacheKey(payload);
  if (useCache) {
    const hit = await readDiskCache(cacheKey);
    if (hit) return hit;
  }

  const owner = `vcm_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
  let acquired = false;
  for (let i = 0; i < 20; i++) {
    acquired = dbTryAcquireLease(`tts:${cacheKey}`, owner, 120_000);
    if (acquired) break;
    await new Promise(r => setTimeout(r, 60));
    if (useCache) {
      const hit = await readDiskCache(cacheKey);
      if (hit) return hit;
    }
  }
  const renew = acquired ? setInterval(() => dbRenewLease(`tts:${cacheKey}`, owner, 120_000), 25_000) : null;

  try {
    const customDict = loadCustomDict();
    const isNarrator = Boolean(payload.isNarrator);
    const reqVoiceId = String(payload.voiceId || payload.voice || cfg.defaultVoiceId || '__design__').trim();
    const profile = await getVoiceProfile(reqVoiceId);
    let cloneMode = profile ? String(payload.cloneMode || cfg.defaultCloneMode || 'reference') : 'design';
    if (!['ultimate', 'reference', 'design'].includes(cloneMode)) cloneMode = profile ? 'reference' : 'design';

    const cleanNoise = payload.cleanRefNoise ?? cfg.cleanRefNoise;
    const useStyleTag = payload.useStyleTag ?? cfg.useStyleTag;
    const mastering = String(payload.mastering || cfg.defaultMastering || 'cinema');
    const effMastering = (cfg.voiceConsistency && mastering === 'none') ? 'cinema' : mastering;
    const rateTempo = Math.max(0.75, Math.min(1.35, 1 + (Number(payload.rateOffset) || 0) / 100));
    const userTempo = Number(payload.tempo) || rateTempo;
    const steps = Math.max(4, Math.min(32, Math.round(Number(payload.steps) || cfg.defaultSteps)));
    const baseCfg = Math.max(1.0, Math.min(4.0, Number(payload.cfgValue) || cfg.defaultCfg));
    const anchorKey = (!profile && cloneMode === 'design') ? String(payload.anchorKey || '').trim().slice(0, 120) : '';
    const personaPrompt = String(payload.personaPrompt || '').trim().slice(0, 140);
    // Strict Voice Lock (default!) matches the rock-solid narrator lock on EVERY character:
    //   - zero speaker-overriding (style) prompt on locked character beats
    //   - zero pitch_st / eq_fx jumping per beat
    //   - ultimate (prompt_wav + prompt_text + reference_wav) when anchor text exists & line > 16 chars
    //   - natural emotion carried safely via punctuation (!/?), subtle tempo, and gentle dynamics!
    const emotionMode = ['strict', 'gentle', 'expressive'].includes(payload.emotionStyleMode)
      ? payload.emotionStyleMode
      : cfg.emotionStyleMode;
    const rawStyleInput = isNarrator ? '' : (payload.emotionStyle || payload.stylePrompt || payload.style || '');
    const explicitEmotionStyle = isNarrator ? '' : resolveStoryEmotionPrompt(rawStyleInput, emotionMode);

    // Resolve default tune from explicit `tune`, or from story emotion `stylePrompt`
    let defaultTuneId = 'normal';
    if (payload.tune && payload.tune !== 'auto') defaultTuneId = resolveTune(payload.tune).id;
    else if (!isNarrator && rawStyleInput) defaultTuneId = storyEmotionToTuneId(rawStyleInput);
    else if (!isNarrator && !rawStyleInput) {
      const inferred = inferEmotionFromText(rawText);
      if (inferred) defaultTuneId = storyEmotionToTuneId(inferred);
    }

    const hasColabEndpoints = orderedCandidates(cfg).length > 0;
    const segments = parseTunedScriptLines(rawText, {
      defaultTune: defaultTuneId,
      autoSplit: payload.autoSplit !== false,
      maxChars: hasColabEndpoints ? 70 : 220,
      customDict,
    });
    if (!segments.length) {
      const e = new Error('គ្មានអក្សរអាចអានបាន (No speakable text)');
      e.statusCode = 400;
      throw e;
    }

    // Prepare cached denoised reference WAV bytes once (never alters original ref.wav!)
    let refWavBuf = null;
    let refName = 'ref.wav';
    let refText = '';
    if (profile && cloneMode !== 'design') {
      refName = path.basename(profile.refWav);
      refText = profile.refText || '';
      refWavBuf = cleanNoise
        ? await denoiseReferenceFile(profile.refWav, CLEAN_REF_CACHE_DIR, { strength: 'studio_clean' }).catch(() => readFile(profile.refWav))
        : await readFile(profile.refWav);
    }

    const activeEpModel = String(orderedCandidates(cfg)[0]?.modelId || '');
    const isVoxCpm2 = hasColabEndpoints && !/voxpocket/i.test(activeEpModel);

    // Cross-beat Persistent Role Anchor (used on Colab GPU endpoints; HF Free uses deterministic seed!)
    let designAnchorBuf = null;
    let designAnchorText = '';
    let designAnchorMode = 'reference';
    let anchorLeaseOwner = '';
    const anchorLeaseKey = (hasColabEndpoints && anchorKey) ? `anchor:${sanitizeAnchorId(anchorKey)}` : '';
    if (hasColabEndpoints && anchorKey) {
      let savedAnchor = await readRoleAnchor(anchorKey);
      if (!savedAnchor && anchorLeaseKey) {
        anchorLeaseOwner = `anc_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
        // Wait briefly if another worker is actively generating the first clip for this exact role
        for (let w = 0; w < 60; w++) {
          if (dbTryAcquireLease(anchorLeaseKey, anchorLeaseOwner, 120_000)) break;
          await new Promise(r => setTimeout(r, 250));
          savedAnchor = await readRoleAnchor(anchorKey);
          if (savedAnchor) { anchorLeaseOwner = ''; break; }
        }
      }
      if (savedAnchor) {
        designAnchorBuf = savedAnchor.wavBuf;
        designAnchorText = savedAnchor.text;
        designAnchorMode = savedAnchor.mode;
        if (anchorLeaseOwner && anchorLeaseKey) {
          dbReleaseLease(anchorLeaseKey, anchorLeaseOwner);
          anchorLeaseOwner = '';
        }
      }
    }
    const rendered = [];
    let lastEndpoint = '';
    let lastModel = '';
    const allFailovers = [];
    try {
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        const tObj = seg.tune;
        const allowLockedStyle = seg.hasExplicitTag || emotionMode !== 'strict';
        const rawEmotion = seg.hasExplicitTag
          ? (tObj.style_tag || '')
          : (explicitEmotionStyle || (allowLockedStyle && useStyleTag ? resolveStoryEmotionPrompt(tObj.id, emotionMode) : ''));
        // Narrator obeys only the selected narrator tune (never per-beat random emotions)
        const emotionStyle = isNarrator ? (useStyleTag ? tObj.style_tag : '') : (useStyleTag && allowLockedStyle ? rawEmotion : '');
        // Keep CFG >= 2.2 on locked character beats so ref_audio timbre dominates cleanly (never drops to 1.85!)
        const isLockedChar = !isNarrator && Boolean(designAnchorBuf || (profile && cloneMode !== 'design'));
        const segCfg = isLockedChar
          ? Math.max(baseCfg, emotionStyle ? 2.3 : 2.15)
          : ((tObj.id === 'normal' && !emotionStyle) ? baseCfg : Number(tObj.cfg_suggest || baseCfg));
        // Gentle tempo preserves speaker identity while conveying energy/pacing cleanly
        const segTempo = Math.max(0.75, Math.min(1.40, userTempo * (Number(tObj.tempo) || 1.0)));
        // In strict/gentle lock mode, keep pitch_st=0 & eqFx='' on character dialogue so speaker formants never shift!
        const keepPureTimbre = isLockedChar && emotionMode !== 'expressive' && !seg.hasExplicitTag;

        let chunkRefBuf = refWavBuf;
        let chunkRefText = refText;
        let chunkMode = cloneMode;
        let segStyle = '';

        if (designAnchorBuf) {
          // Locked role voice: prefer ultimate (prompt_wav + prompt_text + reference_wav) on lines > 16 chars
          // with empty/gentle style for maximum VoxCPM2 speaker lock; fall back to reference on short or expressive lines!
          chunkRefBuf = designAnchorBuf;
          const useUltimateLock = Boolean(designAnchorText.trim()) && seg.spoken.length > 16 && (!emotionStyle || emotionMode === 'strict');
          if (useUltimateLock) {
            chunkMode = 'ultimate';
            chunkRefText = designAnchorText;
          } else {
            chunkMode = 'reference';
            chunkRefText = '';
          }
          segStyle = emotionStyle;
        } else if (profile && cloneMode !== 'design') {
          const useUltimateProf = cloneMode === 'ultimate' && Boolean(refText.trim()) && seg.spoken.length > 16 && (!emotionStyle || emotionMode === 'strict');
          chunkMode = useUltimateProf ? 'ultimate' : 'reference';
          chunkRefText = useUltimateProf ? refText : '';
          segStyle = emotionStyle;
        } else {
          // First design clip establishes the character's age/gender/timbre persona cleanly (no wild emotion distortion on anchor!)
          segStyle = (anchorKey && !isNarrator && emotionMode !== 'expressive')
            ? personaPrompt
            : [personaPrompt, emotionStyle].filter(Boolean).join(', ');
        }

        let res = await postGenerateToPool({
          text: seg.spoken,
          refWavBuf: chunkRefBuf,
          refName,
          refText: chunkRefText,
          cloneMode: chunkMode,
          style: segStyle,
          cfgValue: segCfg,
          steps,
          loraId: String(payload.loraId || ''),
          personaPrompt,
          voice: payload.edgeFallbackVoice || reqVoiceId,
          isNarrator,
          anchorKey,
        });
        let stats = await measureBufferDurationAndRms(res.wavBuf);
        let qualityCheck = validateGeneratedWavStats(stats, seg.spoken);
        // Automatic clarity/integrity retry: if Cloud GPU returns silent, truncated, runaway, noisy, or muffled audio,
        // strip stylized/heavy emotion prompt and fall back to a crystal-clear studio voice prompt!
        if (!qualityCheck.ok && hasColabEndpoints) {
          const cleanRetryStyle = chunkRefBuf
            ? ''
            : (/female|woman|girl|grandmother/i.test(personaPrompt)
              ? 'clear warm natural adult Cambodian female voice, studio microphone'
              : 'clear warm natural adult Cambodian male voice, studio microphone');
          const retryRes = await postGenerateToPool({
            text: seg.spoken,
            refWavBuf: chunkRefBuf,
            refName,
            refText: chunkRefText,
            cloneMode: chunkMode,
            style: cleanRetryStyle,
            cfgValue: Math.min(2.6, Math.max(2.15, segCfg + 0.2)),
            steps: Math.max(14, steps),
            loraId: String(payload.loraId || ''),
            personaPrompt,
            voice: payload.edgeFallbackVoice || reqVoiceId,
            isNarrator,
            anchorKey,
          }).catch(() => null);
          if (retryRes) {
            const retryStats = await measureBufferDurationAndRms(retryRes.wavBuf);
            const retryCheck = validateGeneratedWavStats(retryStats, seg.spoken);
            if (retryCheck.ok || (retryStats.rms > stats.rms && !retryStats.isMuffled)) {
              res = retryRes;
              stats = retryStats;
              qualityCheck = retryCheck;
            }
          }
        }
        lastEndpoint = res.endpointName;
        lastModel = res.modelId;
        allFailovers.push(...(res.failoverFrom || []));

        // Lock Design-mode role permanently across ALL future beats (Colab endpoints only!)
        if (hasColabEndpoints && cloneMode === 'design' && !designAnchorBuf && (anchorKey || segments.length > 1)) {
          if (stats.dur >= 0.8 && stats.rms >= 0.008 && !stats.isMuffled && qualityCheck.ok) {
            const anchorWav = stats.dur <= 10.0
              ? (cleanNoise ? await denoiseWavBufferOnce(res.wavBuf) : res.wavBuf)
              : await denoiseWavBufferOnce(res.wavBuf, { maxSec: 8.0 });
            const hasFullText = stats.dur <= 10.0 && Boolean(seg.spoken.trim());
            const aMode = hasFullText ? 'ultimate' : 'reference';
            const aText = hasFullText ? seg.spoken.trim() : '';
            designAnchorBuf = anchorWav;
            designAnchorText = aText;
            designAnchorMode = aMode;
            if (anchorKey) {
              await writeRoleAnchor(anchorKey, { wavBuf: anchorWav, text: aText, mode: aMode, personaPrompt });
            }
          }
        }

        rendered.push({
          wavBuf: res.wavBuf,
          tempo: segTempo,
          pitchSt: keepPureTimbre ? 0 : (Number(tObj.pitch_st) || 0),
          eqFx: keepPureTimbre ? '' : String(tObj.eq_fx || ''),
          gapSec: Number(tObj.gap_sec) || 0.16,
        });
      }
    } finally {
      if (anchorLeaseOwner && anchorLeaseKey) {
        dbReleaseLease(anchorLeaseKey, anchorLeaseOwner);
      }
    }

    const finalBuf = await concatWavSegments(rendered, { mastering: effMastering });
    if (useCache) await writeDiskCache(cacheKey, finalBuf, `voxcpm2:${lastModel || 'cloud'}`);
    return {
      buffer: finalBuf,
      contentType: 'audio/wav',
      ext: 'wav',
      cacheKey,
      engineUsed: `voxcpm2:${lastModel || 'cloud'}`,
      endpointName: lastEndpoint,
      failoverFrom: [...new Set(allFailovers)],
      lineTunes: segments.map(s => s.tuneId),
      anchored: Boolean(profile || designAnchorBuf),
    };
  } finally {
    if (renew) clearInterval(renew);
    if (acquired) dbReleaseLease(`tts:${cacheKey}`, owner);
  }
}

export function isVoxCpmProviderSelected(payload = {}) {
  return String(payload?.provider || '').trim().toLowerCase() === 'voxcpm';
}

// ---------- HTTP Router (/api/voxcpm/* and compat alias /api/gemini-tts/*) ----------
const sendJson = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};

async function readJson(req, limit = 26_000_000) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export async function handleVoxCpmTts(req, res, p) {
  const isNew = p.startsWith('/api/voxcpm/');
  const isAlias = p.startsWith('/api/gemini-tts/');
  if (!isNew && !isAlias) return false;
  const sub = isNew ? p.slice('/api/voxcpm'.length) : p.slice('/api/gemini-tts'.length);

  if (req.method === 'GET' && sub === '/status') {
    return sendJson(res, 200, await probeVoxCpmPoolStatus()), true;
  }
  if (req.method === 'GET' && sub === '/config') {
    return sendJson(res, 200, publicPoolConfig()), true;
  }
  if (req.method === 'POST' && sub === '/config') {
    try {
      const b = await readJson(req);
      const saved = savePoolConfig(b);
      return sendJson(res, 200, { ok: true, config: publicPoolConfig(saved), status: await probeVoxCpmPoolStatus() }), true;
    } catch (e) {
      return sendJson(res, e.statusCode || 400, { error: e.message || 'Invalid config' }), true;
    }
  }
  if (req.method === 'POST' && sub === '/pool/test') {
    const b = await readJson(req).catch(() => ({}));
    const cfg = loadPoolConfig();
    let tok = String(b.apiToken || b.api_token || '').trim();
    if ((!tok || /^[•*]+$/.test(tok)) && b.id) {
      const prev = cfg.endpoints.find(e => e.id === b.id);
      if (prev) tok = epToken(prev);
    }
    const r = await probeEndpoint(b.serverUrl || b.server_url || '', tok, { epId: b.id || '' });
    return sendJson(res, 200, r), true;
  }
  if (req.method === 'POST' && sub === '/pool/test-all') {
    const cfg = loadPoolConfig();
    const results = await Promise.all(cfg.endpoints.map(async ep => ({
      id: ep.id,
      name: ep.name,
      ...(await probeEndpoint(ep.serverUrl, epToken(ep), { epId: ep.id })),
    })));
    return sendJson(res, 200, { results, status: await probeVoxCpmPoolStatus() }), true;
  }
  if (req.method === 'GET' && sub === '/tunes') {
    return sendJson(res, 200, { tunes: TUNE_PRESETS }), true;
  }
  if (req.method === 'GET' && sub === '/voices') {
    const profiles = await listVoiceProfiles();
    return sendJson(res, 200, {
      engine: 'voxcpm2-khmer-cloud',
      models: VOXCPM_MODEL_PRESETS,
      tunes: TUNE_PRESETS,
      voices: [
        ...profiles.map(pr => ({ id: pr.id, name: `🎙 ${pr.name} (${pr.durationSec}s)`, refText: pr.refText, refUrl: pr.refUrl, durationSec: pr.durationSec, isProfile: true })),
        { id: '__design__', name: '✨ Voice Design (1 AI Voice · Auto-Locked)', isDesign: true },
      ],
    }), true;
  }
  if (req.method === 'POST' && sub === '/voices') {
    try {
      const b = await readJson(req, 32_000_000);
      const buf = Buffer.from(String(b.audio_b64 || ''), 'base64');
      const created = await createVoiceProfile({
        name: b.name || 'New_Voice',
        refText: b.refText || '',
        audioBuffer: buf,
        filename: b.filename || 'ref.wav',
        denoise: b.denoise !== false,
        cfgValue: b.cfgValue || 2.0,
        steps: b.steps || 12,
      });
      return sendJson(res, 200, { ok: true, profile: created }), true;
    } catch (e) {
      return sendJson(res, 400, { error: e.message || 'Failed to save voice profile' }), true;
    }
  }
  if (req.method === 'GET' && sub.startsWith('/voices/') && sub.endsWith('/ref')) {
    const id = decodeURIComponent(sub.slice('/voices/'.length, -'/ref'.length));
    const pr = await getVoiceProfile(id);
    if (!pr || !existsSync(pr.refWav)) return sendJson(res, 404, { error: 'Voice not found' }), true;
    const buf = await readFile(pr.refWav);
    res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': buf.length });
    res.end(buf);
    return true;
  }
  if (req.method === 'DELETE' && sub.startsWith('/voices/')) {
    const id = decodeURIComponent(sub.slice('/voices/'.length));
    await deleteVoiceProfile(id);
    return sendJson(res, 200, { ok: true }), true;
  }
  if (req.method === 'GET' && sub === '/dict') {
    return sendJson(res, 200, { entries: loadCustomDict() }), true;
  }
  if (req.method === 'POST' && sub === '/dict') {
    const b = await readJson(req);
    const cur = { ...loadCustomDict() };
    if (b.deleteWord) delete cur[String(b.deleteWord).trim()];
    else if (b.word && b.speakAs) cur[String(b.word).trim().slice(0, 80)] = String(b.speakAs).trim().slice(0, 160);
    else if (b.entries && typeof b.entries === 'object') {
      for (const [k, v] of Object.entries(b.entries)) if (k && v) cur[k.trim()] = String(v).trim();
    }
    dbSetKv(scopedKvKey(KV_DICT_KEY), cur);
    return sendJson(res, 200, { ok: true, entries: cur }), true;
  }
  if (req.method === 'POST' && sub === '/normalize-preview') {
    const b = await readJson(req);
    const { text: clean, count } = stripTuneTags(String(b.text || ''));
    const normalized = normalizeKhmer(clean, loadCustomDict());
    return sendJson(res, 200, { original: String(b.text || ''), normalized, tuneTags: count }), true;
  }
  if (req.method === 'GET' && sub === '/health') {
    const ff = resolveFfmpeg();
    const st = await probeVoxCpmPoolStatus();
    if (isAlias) {
      const { probeEdgeTtsHealth } = await import('./edge-tts-service.js');
      const eh = await probeEdgeTtsHealth({ force: true });
      return sendJson(res, 200, {
        ok: eh.ok || Boolean(st.online),
        node: process.version,
        platform: process.platform,
        ffmpeg: eh.ffmpeg || { ok: Boolean(ff), detail: ff },
        python: eh.python,
        edgeTts: eh.edgeTts,
        tts: { ready: true, detail: `Edge TTS (Default)${st.online ? ' + VoxCPM2-Khmer Online' : ' · VoxCPM2-Khmer Optional'}` },
        voxcpm: st,
      }), true;
    }
    return sendJson(res, 200, {
      ok: Boolean(st.online),
      node: process.version,
      platform: process.platform,
      ffmpeg: { ok: Boolean(ff), detail: ff },
      tts: st,
    }), true;
  }
  if (req.method === 'GET' && sub === '/cache-info') {
    const scanDir = async dir => {
      let files = 0, bytes = 0;
      const list = await readdir(dir).catch(() => []);
      for (const name of list) {
        if (!/\.(wav|mp3|ogg|m4a)$/i.test(name)) continue;
        const st = await stat(path.join(dir, name)).catch(() => null);
        if (st?.isFile()) { files++; bytes += st.size; }
      }
      return { files, bytes, mb: Number((bytes / 1e6).toFixed(2)) };
    };
    const vox = await scanDir(CACHE_DIR);
    return sendJson(res, 200, {
      ramMB: Number((memBytes / 1e6).toFixed(2)),
      ramEntries: memCache.size,
      voxcpm: vox,
      totalFiles: vox.files,
      totalMB: Number(((vox.bytes + memBytes) / 1e6).toFixed(2)),
    }), true;
  }
  if (req.method === 'POST' && sub === '/anchors/reset') {
    const removed = await clearRoleAnchors();
    return sendJson(res, 200, { ok: true, removed }), true;
  }
  if (req.method === 'POST' && sub === '/cache-clear') {
    let removed = 0, freedBytes = memBytes;
    memCache.clear();
    memBytes = 0;
    await clearRoleAnchors().catch(() => {});
    for (const dir of [CACHE_DIR, CLEAN_REF_CACHE_DIR, ...LEGACY_CACHE_DIRS]) {
      const list = await readdir(dir).catch(() => []);
      for (const name of list) {
        const fp = path.join(dir, name);
        const st = await stat(fp).catch(() => null);
        if (st?.isFile()) { await unlink(fp).catch(() => {}); removed++; freedBytes += st.size; }
      }
    }
    return sendJson(res, 200, { ok: true, removed, freedMB: Number((freedBytes / 1e6).toFixed(2)) }), true;
  }
  if (req.method === 'GET' && sub.startsWith('/cached/')) {
    const key = sub.slice('/cached/'.length).replace(/[^a-f0-9]/gi, '').slice(0, 64);
    const hit = await readDiskCache(key);
    if (!hit) return sendJson(res, 404, { error: 'cache miss' }), true;
    res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': hit.buffer.length, 'Cache-Control': 'public, max-age=3600', 'X-TTS-Engine': hit.engineUsed });
    res.end(hit.buffer);
    return true;
  }
  if (req.method === 'POST' && sub === '/cache-batch') {
    const b = await readJson(req);
    const items = Array.isArray(b.items) ? b.items : [];
    const checks = await Promise.all(items.map(async (it, i) => {
      const k = computeVoxCpmCacheKey(it);
      if (memCache.has(k)) return i;
      const stW = await stat(path.join(CACHE_DIR, `${k}.wav`)).catch(() => null);
      return (stW?.isFile() && stW.size > 200) ? i : -1;
    }));
    return sendJson(res, 200, { hits: checks.filter(i => i >= 0) }), true;
  }
  if (req.method === 'POST' && sub === '/word-timings') {
    return sendJson(res, 200, { words: [] }), true;
  }
  if (req.method === 'GET' && sub === '/refs') {
    return sendJson(res, 200, { refs: await listVoiceProfiles() }), true;
  }
  if (req.method === 'GET' && sub === '/cache-stats') {
    return sendJson(res, 200, dbTtsCacheStats?.() || {}), true;
  }
  return sendJson(res, 404, { error: 'not found' }), true;
}

export async function pruneTtsCache({ maxBytes = 1024 * 1024 * 1024, maxAgeDays = 30, targetRatio = 0.85, dirs = [CACHE_DIR, ...LEGACY_CACHE_DIRS] } = {}) {
  const now = Date.now();
  const maxAgeMs = Math.max(1, Number(maxAgeDays) || 30) * 86_400_000;
  const files = [];
  let removed = 0, freedBytes = 0;
  for (const dir of dirs) {
    const entries = await readdir(dir).catch(() => []);
    for (const name of entries) {
      if (!/\.(wav|mp3|ogg|m4a|part)$/i.test(name)) continue;
      const fp = path.join(dir, name);
      const st = await stat(fp).catch(() => null);
      if (!st?.isFile()) continue;
      if (name.endsWith('.part') || now - st.mtimeMs > maxAgeMs) {
        await unlink(fp).catch(() => {}); removed++; freedBytes += st.size; continue;
      }
      files.push({ fp, size: st.size, mtimeMs: st.mtimeMs });
    }
  }
  let totalBytes = files.reduce((s, f) => s + f.size, 0);
  if (totalBytes > maxBytes) {
    const target = Math.floor(maxBytes * targetRatio);
    files.sort((a, b) => a.mtimeMs - b.mtimeMs);
    for (const f of files) {
      if (totalBytes <= target) break;
      await unlink(f.fp).catch(() => {}); totalBytes -= f.size; removed++; freedBytes += f.size;
    }
  }
  return { ok: true, removed, freedMB: Number((freedBytes / 1e6).toFixed(2)), remainingMB: Number((totalBytes / 1e6).toFixed(2)) };
}
