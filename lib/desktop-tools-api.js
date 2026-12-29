// Desktop & Studio Tools API: Disk Space Check, Zero-Secret Diagnostics, Backup/Restore Bundle, Admin Announcements.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { backupDatabaseSnapshot, dbGetKv, dbSetKv } from './shared-db.js';
import { scopedKvKey } from './request-ctx.js';
import { readAppVersion } from './updater.js';
import { exportDir } from './folder.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KV_PRESETS = 'brand_presets_v1';
const KV_DRAFTS = 'studio_drafts_v1';
const KV_DICT = 'tts_custom_dict';
const REMOVED_ADMIN_PRESET_IDS = new Set(['compost', 'twenty4']);

const sendJson = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};

async function readBody(req, limit = 8_000_000) {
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

function getCacheRoot() {
  return process.env.KAS_CACHE_DIR ? path.resolve(process.env.KAS_CACHE_DIR) : path.join(ROOT, 'cache');
}

function getDiskInfo(targetPath) {
  const safePath = fs.existsSync(targetPath) ? targetPath : path.dirname(targetPath);
  if (typeof fs.statfsSync !== 'function') {
    return { ok: false, path: safePath, freeGB: null, totalGB: null, lowSpace: false };
  }
  try {
    const s = fs.statfsSync(safePath);
    const freeBytes = Number(s.bavail) * Number(s.bsize);
    const totalBytes = Number(s.blocks) * Number(s.bsize);
    const freeGB = Number((freeBytes / (1024 ** 3)).toFixed(2));
    const totalGB = Number((totalBytes / (1024 ** 3)).toFixed(2));
    return { ok: true, path: safePath, freeGB, totalGB, lowSpace: freeGB < 1.5 };
  } catch (e) {
    return { ok: false, path: safePath, freeGB: null, totalGB: null, lowSpace: false, error: e?.message || 'statfs failed' };
  }
}

async function scanCacheMB() {
  let bytes = 0;
  for (const sub of ['tts-voxcpm', 'tts-gemini', 'tts']) {
    const dir = path.join(getCacheRoot(), sub);
    let list = [];
    try { list = await readdir(dir); } catch { continue; }
    for (const name of list) {
      if (!/\.(mp3|wav|ogg|m4a)$/i.test(name)) continue;
      const st = await stat(path.join(dir, name)).catch(() => null);
      if (st?.isFile()) bytes += st.size;
    }
  }
  return Number((bytes / 1e6).toFixed(2));
}

function checkCmd(bin, args) {
  return new Promise(resolve => {
    execFile(bin, args, { timeout: 3500, windowsHide: true }, (err, stdout, stderr) => {
      if (err) return resolve({ ok: false, detail: err.code === 'ENOENT' ? 'not found' : 'unavailable' });
      const line = String(stdout || stderr || '').split(/\r?\n/)[0].trim().slice(0, 72);
      resolve({ ok: true, detail: line || 'OK' });
    });
  });
}

function sanitizeBackupPresets(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(p => p && typeof p === 'object' && p.id && !(REMOVED_ADMIN_PRESET_IDS.has(p.id) && p.builtin !== false))
    .slice(0, 40);
}

function sanitizeBackupDrafts(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(d => d && typeof d === 'object' && d.id).slice(0, 60);
}

function sanitizeBackupDict(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = {};
  for (const [k, v] of Object.entries(obj).slice(0, 400)) {
    const kk = String(k || '').trim().slice(0, 80);
    const vv = String(v || '').trim().slice(0, 160);
    if (kk && vv) out[kk] = vv;
  }
  return out;
}

export function buildBackupBundle() {
  const presets = sanitizeBackupPresets(dbGetKv(scopedKvKey(KV_PRESETS)) || []);
  const drafts = sanitizeBackupDrafts(dbGetKv(scopedKvKey(KV_DRAFTS)) || []);
  const customDict = sanitizeBackupDict(dbGetKv(scopedKvKey(KV_DICT)) || {});
  return {
    format: 'khmer-animator-backup-v1',
    version: readAppVersion(),
    exportedAt: new Date().toISOString(),
    brandPresets: presets,
    drafts,
    customDict,
  };
}

export function restoreBackupBundle(bundle = {}) {
  if (!bundle || typeof bundle !== 'object') {
    throw new Error('Invalid backup JSON');
  }
  let presetsAdded = 0;
  let draftsAdded = 0;
  let dictAdded = 0;

  if (Array.isArray(bundle.brandPresets)) {
    const cur = sanitizeBackupPresets(dbGetKv(scopedKvKey(KV_PRESETS)) || []);
    const map = new Map(cur.map(p => [p.id, p]));
    for (const p of sanitizeBackupPresets(bundle.brandPresets)) {
      map.set(p.id, p);
      presetsAdded++;
    }
    dbSetKv(scopedKvKey(KV_PRESETS), [...map.values()].slice(0, 40));
  }
  if (Array.isArray(bundle.drafts)) {
    const cur = sanitizeBackupDrafts(dbGetKv(scopedKvKey(KV_DRAFTS)) || []);
    const map = new Map(cur.map(d => [d.id, d]));
    for (const d of sanitizeBackupDrafts(bundle.drafts)) {
      map.set(d.id, d);
      draftsAdded++;
    }
    const merged = [...map.values()].sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0)).slice(0, 60);
    dbSetKv(scopedKvKey(KV_DRAFTS), merged);
  }
  if (bundle.customDict && typeof bundle.customDict === 'object' && !Array.isArray(bundle.customDict)) {
    const cur = sanitizeBackupDict(dbGetKv(scopedKvKey(KV_DICT)) || {});
    const incoming = sanitizeBackupDict(bundle.customDict);
    dictAdded = Object.keys(incoming).length;
    dbSetKv(scopedKvKey(KV_DICT), { ...cur, ...incoming });
  }
  return { ok: true, presetsAdded, draftsAdded, dictAdded };
}

let cachedAnnouncementsRaw = null;
let announcementsAt = 0;
const ANNOUNCEMENTS_TTL_MS = 15 * 60 * 1000;

function formatAnnouncements(list, redactLinks) {
  return {
    ok: true,
    items: list.map(it => {
      const { url, ...rest } = it;
      return (!redactLinks && url) ? { ...rest, url } : rest;
    }),
  };
}

function fetchAnnouncementsJson(url, timeoutMs = 4500) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: timeoutMs }, res => {
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', d => { body += d; });
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

export async function getAnnouncements({ redactLinks = false } = {}) {
  const remoteUrl = String(process.env.KAS_ANNOUNCEMENTS_URL || '').trim();
  if (!remoteUrl || !remoteUrl.startsWith('https://')) {
    return { ok: true, items: [] };
  }
  if (cachedAnnouncementsRaw && Date.now() - announcementsAt < ANNOUNCEMENTS_TTL_MS) {
    return formatAnnouncements(cachedAnnouncementsRaw, redactLinks);
  }
  try {
    const raw = await fetchAnnouncementsJson(remoteUrl);
    const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.items) ? raw.items : []);
    cachedAnnouncementsRaw = list
      .filter(it => it && typeof it === 'object' && it.id && it.message)
      .slice(0, 5)
      .map(it => ({
        id: String(it.id).slice(0, 48),
        level: ['info', 'warn', 'promo'].includes(it.level) ? it.level : 'info',
        title: String(it.title || '').slice(0, 90),
        message: String(it.message || '').slice(0, 320),
        date: String(it.date || '').slice(0, 32),
        ...(typeof it.url === 'string' && /^https:\/\//i.test(it.url) ? { url: it.url } : {}),
      }));
    announcementsAt = Date.now();
    return formatAnnouncements(cachedAnnouncementsRaw, redactLinks);
  } catch {
    return { ok: true, items: [] };
  }
}

function getDataDirForRollback() {
  if (process.env.KAS_DATA_DIR) return path.resolve(process.env.KAS_DATA_DIR);
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    return path.join(process.LOCALAPPDATA, 'KhmerAnimatorStudio');
  }
  return '';
}

function getRollbackStatus() {
  const dataDir = getDataDirForRollback();
  if (!dataDir) return { ok: true, available: false, prevVersion: '' };
  const prevDir = path.join(dataDir, 'app-server-prev');
  const srvFile = path.join(prevDir, 'server.js');
  const pkgFile = path.join(prevDir, 'package.json');
  if (!fs.existsSync(srvFile) || !fs.existsSync(pkgFile)) {
    return { ok: true, available: false, prevVersion: '' };
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
    return { ok: true, available: true, prevVersion: String(pkg.version || '').trim() };
  } catch {
    return { ok: true, available: false, prevVersion: '' };
  }
}

export async function handleDesktopToolsApi(req, res, pathname, url, { redactDevLinks = false } = {}) {
  if (req.method === 'GET' && pathname === '/api/system/disk-free') {
    const target = process.env.KAS_DATA_DIR || exportDir('default');
    return sendJson(res, 200, getDiskInfo(target)), true;
  }
  if (req.method === 'GET' && pathname === '/api/system/rollback-status') {
    return sendJson(res, 200, getRollbackStatus()), true;
  }
  if (req.method === 'POST' && pathname === '/api/system/rollback') {
    const st = getRollbackStatus();
    if (!st.available) return sendJson(res, 400, { ok: false, error: 'មិនមានកំណែមុនសម្រាប់ Rollback ទេ' }), true;
    const dataDir = getDataDirForRollback();
    fs.writeFileSync(
      path.join(dataDir, 'rollback-requested.json'),
      JSON.stringify({ requestedAt: new Date().toISOString(), prevVersion: st.prevVersion }, null, 2),
      'utf8'
    );
    return sendJson(res, 200, { ok: true, relaunch: true, prevVersion: st.prevVersion }), true;
  }
  if (req.method === 'POST' && pathname === '/api/db/backup') {
    try {
      const snap = backupDatabaseSnapshot({ maxKeep: 3 });
      return sendJson(res, 200, { ok: true, fileName: path.basename(snap.file), kept: snap.kept }), true;
    } catch (e) {
      return sendJson(res, 500, { ok: false, error: e?.message || 'Backup failed' }), true;
    }
  }
  if (req.method === 'GET' && pathname === '/api/system/diagnostics') {
    const target = process.env.KAS_DATA_DIR || exportDir('default');
    const embeddedEdge = process.env.KAS_EDGE_TTS_EMBEDDED === '1';
    const [ffmpeg, edgeCheck, cacheMB] = await Promise.all([
      checkCmd(process.env.FFMPEG_BIN || 'ffmpeg', ['-version']),
      embeddedEdge
        ? Promise.resolve({ ok: true, detail: 'embedded' })
        : checkCmd(process.env.PYTHON_BIN || 'python', ['-c', 'import edge_tts; print(getattr(edge_tts, "__version__", "ok"))']),
      scanCacheMB(),
    ]);
    const disk = getDiskInfo(target);
    // Strictly sanitized diagnostics — ZERO API keys, ZERO Colab tokens, ZERO license keys, ZERO repo links!
    return sendJson(res, 200, {
      ok: true,
      version: readAppVersion(),
      mode: process.env.KAS_RUNTIME_MODE || 'web',
      os: `${os.platform()} ${os.release()}`,
      arch: os.arch(),
      ramGB: Number((os.totalmem() / (1024 ** 3)).toFixed(1)),
      cpus: os.cpus()?.length || 1,
      hwProfile: process.env.KAS_HARDWARE_PROFILE || 'auto',
      node: process.version,
      ffmpeg: ffmpeg.ok ? ffmpeg.detail : 'missing',
      edgeTts: embeddedEdge ? 'embedded' : (edgeCheck.ok ? 'ok' : 'missing'),
      freeDiskGB: disk.freeGB,
      lowDiskSpace: disk.lowSpace,
      cacheMB,
      ttsProvider: 'hybrid',
      defaultNarratorEngine: 'voxcpm2-khmer-cloud',
      defaultCastEngine: 'edge-tts',
      voxcpmAvailable: true,
      rollbackAvailable: getRollbackStatus().available,
    }), true;
  }
  if (req.method === 'GET' && pathname === '/api/backup/export') {
    const bundle = buildBackupBundle();
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="khmer-animator-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-cache',
    });
    res.end(JSON.stringify(bundle, null, 2));
    return true;
  }
  if (req.method === 'POST' && pathname === '/api/backup/import') {
    try {
      const b = await readBody(req);
      return sendJson(res, 200, restoreBackupBundle(b)), true;
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: e?.message || 'Import failed' }), true;
    }
  }
  if (req.method === 'GET' && pathname === '/api/announcements') {
    return sendJson(res, 200, await getAnnouncements({ redactLinks: redactDevLinks })), true;
  }
  return false;
}
