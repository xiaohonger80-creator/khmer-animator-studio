// Where finished videos & thumbnails are saved — isolated PER Chrome profile / tab via X-KAS-Profile.
// Stored in shared SQLite WAL kv_store so ALL workers in cluster-server.js see the exact same folder per profile!
// Security: the browser can NEVER send a filesystem path; only the native Windows folder dialog sets it.
import path from 'node:path';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dbGetKv, dbSetKv } from './shared-db.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT = path.join(ROOT, 'exports');
const SETTINGS = path.join(ROOT, 'settings.json');

let legacyDefault = DEFAULT;
try {
  const s = JSON.parse(await readFile(SETTINGS, 'utf8'));
  if (typeof s.exportDir === 'string' && path.isAbsolute(s.exportDir)) legacyDefault = s.exportDir;
} catch { /* first run */ }

let picking = null;

export function sanitizeProfileId(raw) {
  const s = String(raw || '').trim();
  if (!s || s === 'default') return 'default';
  const clean = s.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return clean.length >= 2 ? clean : 'default';
}

export function profileFromReq(req, url = null) {
  return sanitizeProfileId(
    req?.headers?.['x-kas-profile'] ||
    url?.searchParams?.get('profile') ||
    'default'
  );
}

const kvKey = profileId => `export_dir:${sanitizeProfileId(profileId)}`;
const lastKvKey = profileId => `export_last:${sanitizeProfileId(profileId)}`;

async function writable(d) {
  const probe = path.join(d, `.kas-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.tmp`);
  try {
    if (d === DEFAULT) await mkdir(d, { recursive: true });
    await writeFile(probe, '', { flag: 'wx' });
    await rm(probe, { force: true });
    return true;
  } catch {
    return false;
  }
}

export function exportDir(profileId = 'default') {
  const pid = sanitizeProfileId(profileId);
  const stored = dbGetKv(kvKey(pid));
  if (typeof stored === 'string' && path.isAbsolute(stored)) return stored;
  if (pid === 'default') return legacyDefault;
  return legacyDefault;
}

export function rememberLastExport(profileId, filePath) {
  const pid = sanitizeProfileId(profileId);
  if (filePath && path.isAbsolute(filePath)) {
    dbSetKv(lastKvKey(pid), filePath);
  }
}

export function lastExportDir(profileId = 'default') {
  const pid = sanitizeProfileId(profileId);
  const lastFile = dbGetKv(lastKvKey(pid));
  if (typeof lastFile === 'string' && path.isAbsolute(lastFile)) {
    return path.dirname(lastFile);
  }
  return exportDir(pid);
}

async function saveProfileDir(profileId, dir) {
  const pid = sanitizeProfileId(profileId);
  if (dir === DEFAULT) {
    dbSetKv(kvKey(pid), null);
    if (pid === 'default') {
      legacyDefault = DEFAULT;
      await writeFile(SETTINGS, JSON.stringify({}, null, 2));
    }
    return;
  }
  dbSetKv(kvKey(pid), dir);
  if (pid === 'default') {
    legacyDefault = dir;
    await writeFile(SETTINGS, JSON.stringify({ exportDir: dir }, null, 2));
  }
}

export async function folderState(profileId = 'default') {
  const pid = sanitizeProfileId(profileId);
  const dir = exportDir(pid);
  const isDefault = dir === DEFAULT;
  return {
    profile: pid,
    dir: isDefault ? 'exports' : dir,
    isDefault,
    ok: await writable(dir),
  };
}

export async function resetFolder(profileId = 'default') {
  await saveProfileDir(profileId, DEFAULT);
  return folderState(profileId);
}

export async function pickFolder(profileId = 'default') {
  const pid = sanitizeProfileId(profileId);
  if (process.platform !== 'win32') throw new Error('ការជ្រើស Folder ប្រើបានតែលើ Windows');
  if (picking) throw new Error('ផ្ទាំងជ្រើស Folder បើករួចហើយ។ សូមមើលនៅលើអេក្រង់។');
  const startDir = exportDir(pid);
  picking = new Promise((ok, no) => execFile(
    'powershell.exe',
    ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-File', path.join(ROOT, 'lib', 'pick-folder.ps1')],
    { windowsHide: true, encoding: 'utf8', env: { ...process.env, KAS_START: startDir, KAS_TITLE: 'ជ្រើសរើស Folder សម្រាប់ដាក់វីដេអូ និង Thumbnail' } },
    (e, out, err) => {
      if (e) { console.error('[folder]', err || e.message); no(new Error('បើកផ្ទាំងជ្រើស Folder មិនបាន')); }
      else ok(out.trim());
    }
  ));
  try {
    const p = await picking;
    if (!p) return { ...await folderState(pid), cancelled: true };
    if (!await writable(p)) throw new Error('Folder នេះមិនអនុញ្ញាតឱ្យរក្សាទុកទេ។ សូមជ្រើស Folder ផ្សេង។');
    await saveProfileDir(pid, p);
    return folderState(pid);
  } finally {
    picking = null;
  }
}

const EXPORT_FORMATS = {
  mp4: { ext: '.mp4', mime: 'video/mp4' },
  png: { ext: '.png', mime: 'image/png' },
  jpg: { ext: '.jpg', mime: 'image/jpeg' },
  jpeg: { ext: '.jpg', mime: 'image/jpeg' },
  webp: { ext: '.webp', mime: 'image/webp' },
  srt: { ext: '.srt', mime: 'text/plain; charset=utf-8' },
  txt: { ext: '.txt', mime: 'text/plain; charset=utf-8' },
};

const CONTENT_TYPE_FORMATS = {
  'image/png': EXPORT_FORMATS.png,
  'image/jpeg': EXPORT_FORMATS.jpg,
  'image/jpg': EXPORT_FORMATS.jpg,
  'image/webp': EXPORT_FORMATS.webp,
  'video/mp4': EXPORT_FORMATS.mp4,
  'text/plain': EXPORT_FORMATS.txt,
};

export function resolveExportFormat(reqExt, contentType = '', rawName = '') {
  const cleanedExt = String(reqExt || '').trim().toLowerCase().replace(/^\./, '');
  if (cleanedExt) return EXPORT_FORMATS[cleanedExt] || null;
  const ct = String(contentType || '').split(';', 1)[0].trim().toLowerCase();
  const m = /\.(png|jpe?g|webp|srt|txt|mp4)$/i.exec(String(rawName || '').trim());
  if (m && ct === 'text/plain' && m[1].toLowerCase() === 'srt') return EXPORT_FORMATS.srt;
  if (ct && CONTENT_TYPE_FORMATS[ct]) return CONTENT_TYPE_FORMATS[ct];
  if (m) return EXPORT_FORMATS[m[1].toLowerCase()] || null;
  return EXPORT_FORMATS.mp4;
}

// Keeps Khmer names, drops what Windows forbids, preserves export suffixes, and never overwrites an existing file.
export async function freeFile(raw, ext = '.mp4', profileId = 'default') {
  const dir = exportDir(profileId);
  await mkdir(dir, { recursive: true }).catch(() => {});
  let base = String(raw || '')
    .replace(/\.(?:mp4|png|jpe?g|webp|srt|txt)$/i, '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ')
    .replace(/\.{2,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '')
    .replace(/^\.+/, '');
  if (base.length > 100) {
    const sufMatch = /((?:\s+(?:Cover\s+(?:9x16|16x9|1x1)|Thumbnail\s+(?:9x16|16x9|1x1)|thumb|9x16|16x9|1x1|teaser-\d+s))|-post-kit|\.(?:km|en))$/i.exec(base);
    if (sufMatch && sufMatch[1].length < 40) {
      const suf = sufMatch[1];
      base = base.slice(0, Math.max(10, 100 - suf.length)).replace(/[. -]+$/, '').trim() + suf;
    } else {
      base = base.slice(0, 100);
    }
  }
  base = base.replace(/[. ]+$/, '').replace(/^\.+/, '');
  if (!base || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(base)) base = 'khmer-story';
  for (let i = 1; ; i++) {
    const f = path.join(dir, base + (i > 1 ? ` (${i})` : '') + ext);
    if (!await stat(f).catch(() => null)) return f;
  }
}
