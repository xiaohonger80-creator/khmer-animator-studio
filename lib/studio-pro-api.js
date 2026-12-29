// Unified additive backend API for Studio Pro power features:
//   1. Brand Presets (1-click switching & Save Preset for user's own Logo/Watermark/Colors/Ratio/Voice/Folder)
//   2. Auto Caption & Hashtag Post Kit (FB / TikTok / YouTube / IG, generic Khmer templates)
//   3. Multi-Draft Project Library (persistent SQLite kv_store alongside existing /api/exports)
import { createHash, randomBytes } from 'node:crypto';
import { dbGetKv, dbSetKv } from './shared-db.js';
import { scopedKvKey } from './request-ctx.js';
import { generateFreeAiStory } from './free-ai-story.js';

const KV_PRESETS = 'brand_presets_v1';
const KV_DRAFTS = 'studio_drafts_v1';
const MAX_DRAFTS = 60;

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};
async function readBody(req, limit = 6_000_000) {
  const chunks = []; let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > limit) throw new Error('Payload too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

const FULL_EXPORT_OUTPUTS = {
  mp4_9x16: true,
  mp4_16x9: true,
  thumb_jpg: true,
  srt: true,
  postkit: true,
};

const VALID_THUMB_RATIOS = new Set(['auto', '16:9', '9:16', '1:1']);
const VALID_THUMB_STYLES = new Set(['classic', 'vs', 'closeup']);

export function normalizePresetExportOutputs(raw, fallback = FULL_EXPORT_OUTPUTS) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const base = fallback && typeof fallback === 'object' ? fallback : FULL_EXPORT_OUTPUTS;
  const out = {};
  for (const k of Object.keys(FULL_EXPORT_OUTPUTS)) {
    out[k] = k in src ? Boolean(src[k]) : Boolean(base[k] ?? FULL_EXPORT_OUTPUTS[k]);
  }
  return out;
}

export function sanitizeThumbConfig(tc, fallback = {}) {
  const src = tc && typeof tc === 'object' ? tc : {};
  const base = fallback && typeof fallback === 'object' ? fallback : {};
  const pickStr = (k, maxLen) => String(src[k] ?? base[k] ?? '').slice(0, maxLen);
  const ratio = VALID_THUMB_RATIOS.has(src.ratio) ? src.ratio : (VALID_THUMB_RATIOS.has(base.ratio) ? base.ratio : 'auto');
  const style = VALID_THUMB_STYLES.has(src.style) ? src.style : (VALID_THUMB_STYLES.has(base.style) ? base.style : 'classic');
  return {
    ratio,
    style,
    flip: Boolean(src.flip ?? base.flip ?? false),
    scopeKey: pickStr('scopeKey', 32) || 'all',
    storyId: pickStr('storyId', 96),
    pickId: pickStr('pickId', 96),
    title: pickStr('title', 90),
    sub: pickStr('sub', 90),
    ep: Math.max(0, Math.min(999, Math.trunc(Number(src.ep ?? base.ep) || 0))),
    part: Math.max(0, Math.min(999, Math.trunc(Number(src.part ?? base.part) || 0))),
  };
}

const DEFAULT_PRESETS = [
  {
    id: 'default',
    name: 'My Brand',
    icon: '🏷️',
    builtin: true,
    ratio: '9:16',
    voiceStyle: 'natural',
    speedMode: 'fast',
    folderProfile: 'brand_default',
    genreHint: '',
    accent: '#f3c94b',
    exportOutputs: { ...FULL_EXPORT_OUTPUTS },
    thumbConfig: sanitizeThumbConfig({}),
    sponsor: {
      enabled: false,
      mode: 'logo',
      style: 'clean',
      styleManual: false,
      position: 'top-right',
      x: 96,
      y: 4,
      size: 16,
      opacity: 0.94,
      label: '',
      image: '',
      imageName: '',
    },
    watermark: {
      enabled: false,
      kind: 'text',
      text: '',
      color: '#ffffff',
      position: 'bottom-right',
      x: 96,
      y: 96,
      size: 18,
      opacity: 0.72,
      style: 'shadow',
      rotation: 0,
      image: '',
      imageName: '',
    },
  },
];

const REMOVED_ADMIN_PRESET_IDS = new Set(['compost', 'twenty4']);

function loadPresets() {
  const saved = dbGetKv(scopedKvKey(KV_PRESETS));
  const map = new Map(DEFAULT_PRESETS.map(p => [p.id, structuredClone(p)]));
  if (Array.isArray(saved)) {
    for (const p of saved) {
      if (!p?.id) continue;
      if (REMOVED_ADMIN_PRESET_IDS.has(p.id) && p.builtin !== false) continue;
      const base = map.get(p.id);
      map.set(p.id, base ? {
        ...base,
        ...p,
        exportOutputs: normalizePresetExportOutputs(p.exportOutputs, base.exportOutputs || FULL_EXPORT_OUTPUTS),
        thumbConfig: sanitizeThumbConfig(p.thumbConfig, base.thumbConfig || {}),
        sponsor: { ...base.sponsor, ...(p.sponsor || {}) },
        watermark: { ...base.watermark, ...(p.watermark || {}) },
      } : {
        ...p,
        exportOutputs: normalizePresetExportOutputs(p.exportOutputs, FULL_EXPORT_OUTPUTS),
        thumbConfig: sanitizeThumbConfig(p.thumbConfig, {}),
      });
    }
  }
  return [...map.values()];
}

function savePreset(patch = {}) {
  const id = String(patch.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || `brand_${randomBytes(3).toString('hex')}`;
  const list = loadPresets();
  const idx = list.findIndex(x => x.id === id);
  const prev = idx >= 0 ? list[idx] : { id, builtin: false };
  const next = {
    ...prev,
    id,
    name: String(patch.name || prev.name || id).slice(0, 48),
    icon: String(patch.icon || prev.icon || '🏷️').slice(0, 6),
    ratio: ['9:16', '16:9', '1:1'].includes(patch.ratio) ? patch.ratio : (prev.ratio || '9:16'),
    voiceStyle: ['natural', 'cinematic', 'warm'].includes(patch.voiceStyle) ? patch.voiceStyle : (prev.voiceStyle || 'natural'),
    speedMode: ['fast', 'balanced', 'studio'].includes(patch.speedMode) ? patch.speedMode : (prev.speedMode || 'fast'),
    folderProfile: String(patch.folderProfile || prev.folderProfile || `brand_${id}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48),
    genreHint: String(patch.genreHint || prev.genreHint || '').slice(0, 24),
    accent: /^#[0-9a-fA-F]{3,8}$/.test(patch.accent || '') ? patch.accent : (prev.accent || '#f3c94b'),
    exportOutputs: normalizePresetExportOutputs(patch.exportOutputs, prev.exportOutputs || FULL_EXPORT_OUTPUTS),
    thumbConfig: sanitizeThumbConfig(patch.thumbConfig, prev.thumbConfig || {}),
    sponsor: patch.sponsor && typeof patch.sponsor === 'object' ? { ...(prev.sponsor || {}), ...patch.sponsor } : (prev.sponsor || {}),
    watermark: patch.watermark && typeof patch.watermark === 'object' ? { ...(prev.watermark || {}), ...patch.watermark } : (prev.watermark || {}),
    updatedAt: Date.now(),
  };
  if (idx >= 0) list[idx] = next;
  else list.push(next);
  dbSetKv(scopedKvKey(KV_PRESETS), list);
  return { preset: next, presets: list };
}

function loadDrafts() {
  const arr = dbGetKv(scopedKvKey(KV_DRAFTS));
  return Array.isArray(arr) ? arr : [];
}

function buildPostKit({ titleKm = '', titleEn = '', summary = '', lines = [], platform = 'FB' }) {
  const cleanTitle = String(titleKm || 'រឿងថ្មី').trim().slice(0, 90);
  const firstLines = lines.map(s => String(s || '').trim()).filter(Boolean).slice(0, 3);
  const snippet = summary || firstLines.join(' ') || `ទស្សនាវីដេអូខ្លី «${cleanTitle}» ដែលមានខ្លឹមសារគួរឲ្យចាប់អារម្មណ៍ និងងាយយល់!`;

  const brandTags = ['#រឿងខ្មែរ', '#តុក្កតាខ្មែរ', '#KhmerAnimation', '#គំនិតអប់រំ', '#KhmerCreator'];

  const platTag = {
    FB: ['#FacebookReels', '#Cambodia'],
    TikTok: ['#TikTokCambodia', '#fyp', '#khmer'],
    YouTube: ['#Shorts', '#KhmerShorts'],
    IG: ['#ReelsCambodia', '#Cambodia'],
  }[platform] || ['#Cambodia'];

  const hashtags = [...new Set([...brandTags, ...platTag])].join(' ');
  const hookTitle = `🎬 ${cleanTitle}`;

  const desc = `${hookTitle}\n\n${snippet.slice(0, 260)}\n\n👉 កុំភ្លេចចុច Like, Share និង Follow ដើម្បីទស្សនារឿងថ្មីៗបន្តទៀត!\n\n${hashtags}`;
  const comment = '💬 អ្នកពេញចិត្តឈុតណាជាងគេ? Comment ប្រាប់ផង! ហើយកុំភ្លេច Follow ដើម្បីទស្សនាវគ្គថ្មី។';

  return {
    platform,
    title: hookTitle,
    titleEn: String(titleEn || '').trim(),
    description: desc,
    hashtags,
    pinnedComment: comment,
    allText: `${hookTitle}\n\n${desc}\n\n--- Pinned Comment ---\n${comment}`,
  };
}

export async function handleStudioProApi(req, res, p, url) {
  if (!p.startsWith('/api/brand-presets') && !p.startsWith('/api/post-kit') && !p.startsWith('/api/drafts')) {
    return false;
  }
  try {
    // --- Brand Presets ---
    if (req.method === 'GET' && p === '/api/brand-presets') {
      return json(res, 200, { presets: loadPresets() }), true;
    }
    if (req.method === 'POST' && p === '/api/brand-presets/save') {
      const b = await readBody(req, 4_000_000);
      return json(res, 200, { ok: true, ...savePreset(b) }), true;
    }
    if (req.method === 'DELETE' && p.startsWith('/api/brand-presets/')) {
      const id = decodeURIComponent(p.slice('/api/brand-presets/'.length));
      if (id === 'default') {
        const next = loadPresets().filter(x => x.id !== id);
        dbSetKv(scopedKvKey(KV_PRESETS), next);
        return json(res, 200, { ok: true, reset: true, presets: loadPresets() }), true;
      }
      const next = loadPresets().filter(x => x.id !== id);
      dbSetKv(scopedKvKey(KV_PRESETS), next);
      return json(res, 200, { ok: true, presets: next }), true;
    }

    // --- Auto Caption & Hashtag Post Kit ---
    if (req.method === 'POST' && p === '/api/post-kit/generate') {
      const b = await readBody(req, 500_000);
      const platform = ['FB', 'TikTok', 'YouTube', 'IG'].includes(b.platform) ? b.platform : 'FB';
      const kit = buildPostKit({
        titleKm: b.titleKm || b.story?.title?.km || '',
        titleEn: b.titleEn || b.story?.title?.en || '',
        summary: b.summary || '',
        lines: Array.isArray(b.lines)
          ? b.lines
          : (b.story?.scenes || []).flatMap(s => (s.beats || []).map(x => x.km)).filter(Boolean).slice(0, 4),
        brandId: b.brandId || '',
        platform,
      });
      return json(res, 200, { ok: true, kit }), true;
    }

    // --- Multi-Draft Project Library ---
    if (req.method === 'GET' && p === '/api/drafts') {
      const q = String(url?.searchParams?.get('q') || '').trim().toLowerCase();
      const tag = String(url?.searchParams?.get('tag') || '').trim().toLowerCase();
      const list = loadDrafts()
        .filter(d => {
          if (tag && String(d.tag || '').toLowerCase() !== tag) return false;
          if (q && !`${d.title_km || ''} ${d.title_en || ''} ${d.tag || ''}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .map(({ id, title_km, title_en, tag: dTag, sceneCount, ratio, hasExplainer, explainerMode, updatedAt }) => ({
          id, title_km, title_en, tag: dTag || '', sceneCount, ratio, hasExplainer, explainerMode, updatedAt,
        }));
      return json(res, 200, { drafts: list }), true;
    }
    if (req.method === 'GET' && p.startsWith('/api/drafts/')) {
      const id = decodeURIComponent(p.slice('/api/drafts/'.length));
      const found = loadDrafts().find(d => d.id === id);
      if (!found) return json(res, 404, { error: 'រក Draft នេះមិនឃើញ' }), true;
      return json(res, 200, { draft: found }), true;
    }
    if (req.method === 'POST' && p === '/api/drafts') {
      const b = await readBody(req, 5_000_000);
      const story = b.story;
      if (!story?.scenes?.length) return json(res, 400, { error: 'គ្មានសាច់រឿងសម្រាប់រក្សាទុកទេ' }), true;
      const titleKm = String(b.title_km || story.title?.km || 'គម្រោងថ្មី').slice(0, 90);
      const titleEn = String(b.title_en || story.title?.en || '').slice(0, 90);
      const id = String(b.id || `dr_${createHash('sha1').update(titleKm).digest('hex').slice(0, 8)}_${Date.now().toString(36)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
      const rec = {
        id,
        title_km: titleKm,
        title_en: titleEn,
        tag: String(b.tag || '').trim().slice(0, 40),
        sceneCount: story.scenes.length,
        ratio: String(b.ratio || '16:9'),
        hasExplainer: Boolean(b.explainer || story.explainer),
        explainerMode: (b.explainer || story.explainer)?.mode || '',
        explainer: b.explainer || story.explainer || null,
        story,
        updatedAt: Date.now(),
      };
      const list = loadDrafts().filter(d => d.id !== id);
      list.unshift(rec);
      if (list.length > MAX_DRAFTS) list.length = MAX_DRAFTS;
      dbSetKv(scopedKvKey(KV_DRAFTS), list);
      return json(res, 200, { ok: true, id: rec.id, count: list.length }), true;
    }
    if (req.method === 'DELETE' && p.startsWith('/api/drafts/')) {
      const id = decodeURIComponent(p.slice('/api/drafts/'.length));
      const next = loadDrafts().filter(d => d.id !== id);
      dbSetKv(scopedKvKey(KV_DRAFTS), next);
      return json(res, 200, { ok: true, count: next.length }), true;
    }

    return json(res, 405, { error: 'method' }), true;
  } catch (e) {
    console.error('[studio-pro-api]', e.message || e);
    return json(res, 500, { error: e.message || 'studio-pro-api error' }), true;
  }
}
