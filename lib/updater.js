// Shared GitHub Releases update checker & version endpoint for Web and Python Desktop App.
// Reads package.json version as single source of truth; caches GitHub responses to avoid rate limits.
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const GITHUB_OWNER = 'xiaohonger80-creator';
export const GITHUB_REPO = 'khmer-animator-studio';
export const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
export const MAIN_PACKAGE_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/package.json`;

const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedResult = null;
let cachedAt = 0;

export function readAppVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    return String(pkg.version || '0.0.0').trim();
  } catch {
    return '0.0.0';
  }
}

export function compareSemver(a, b) {
  const pa = String(a || '0.0.0').trim().replace(/^v/i, '').split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').trim().replace(/^v/i, '').split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

export function verifyFileSha256(filePath, expectedHex) {
  const expected = String(expectedHex || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(expected)) return false;
  const hash = createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex').toLowerCase() === expected;
}

function fetchJsonHttps(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: {
        'User-Agent': `KhmerAnimatorStudio/${readAppVersion()}`,
        Accept: 'application/vnd.github+json',
      },
      timeout: timeoutMs,
    }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
        } else {
          reject(new Error(`GitHub API HTTP ${res.statusCode}`));
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

export function formatReleasePayload(release, currentVersion = readAppVersion()) {
  const latestTag = String(release?.tag_name || release?.version || '').trim();
  const latestVersion = latestTag.replace(/^v/i, '') || currentVersion;
  const assets = Array.isArray(release?.assets)
    ? release.assets.map(a => ({
      name: String(a.name || ''),
      url: String(a.browser_download_url || ''),
      size: Number(a.size || 0),
    }))
    : [];
  return {
    ok: true,
    currentVersion,
    latestVersion,
    updateAvailable: Boolean(latestTag) && compareSemver(latestVersion, currentVersion) > 0,
    releaseUrl: String(release?.html_url || release?.notes_url || RELEASES_PAGE_URL),
    notes: String(release?.body || '').slice(0, 1200),
    publishedAt: String(release?.published_at || release?.released_at || ''),
    assets,
    checkedAt: new Date().toISOString(),
  };
}

export function formatPackageVersionPayload(pkg, currentVersion = readAppVersion()) {
  const latestVersion = String(pkg?.version || '').trim().replace(/^v/i, '') || currentVersion;
  return {
    ok: true,
    source: 'github-main',
    currentVersion,
    latestVersion,
    updateAvailable: Boolean(latestVersion) && compareSemver(latestVersion, currentVersion) > 0,
    releaseUrl: RELEASES_PAGE_URL,
    notes: '',
    publishedAt: '',
    assets: [],
    checkedAt: new Date().toISOString(),
  };
}

export async function checkForUpdates({ force = false } = {}) {
  const currentVersion = readAppVersion();
  if (!force && cachedResult && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedResult;
  }
  try {
    const rel = await fetchJsonHttps(RELEASES_API_URL);
    const out = { ...formatReleasePayload(rel, currentVersion), source: 'github-release' };
    cachedResult = out;
    cachedAt = Date.now();
    return out;
  } catch (relErr) {
    // Fallback to raw GitHub main/package.json when no Release asset exists yet (e.g. HTTP 404).
    try {
      const pkg = await fetchJsonHttps(`${MAIN_PACKAGE_URL}?t=${Date.now()}`);
      const out = formatPackageVersionPayload(pkg, currentVersion);
      cachedResult = out;
      cachedAt = Date.now();
      return out;
    } catch (pkgErr) {
      return {
        ok: false,
        currentVersion,
        latestVersion: currentVersion,
        updateAvailable: false,
        releaseUrl: RELEASES_PAGE_URL,
        error: pkgErr?.message || relErr?.message || String(relErr),
        checkedAt: new Date().toISOString(),
      };
    }
  }
}

const sendJson = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(body));
};

function getUpdatesDir() {
  if (process.env.KAS_UPDATES_DIR) return path.resolve(process.env.KAS_UPDATES_DIR);
  if (process.env.KAS_DATA_DIR) return path.join(path.resolve(process.env.KAS_DATA_DIR), 'updates');
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    return path.join(process.env.LOCALAPPDATA, 'KhmerAnimatorStudio', 'updates');
  }
  return path.join(os.tmpdir(), 'khmer-animator-updates');
}

function isAllowedReleaseAssetUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    if (u.protocol !== 'https:') return false;
    if (u.hostname === 'github.com' && u.pathname.startsWith(`/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/`)) return true;
    return /(^|\.)githubusercontent\.com$/i.test(u.hostname);
  } catch {
    return false;
  }
}

export function parseSha256Sums(text, fileName) {
  const target = String(fileName || '').toLowerCase();
  for (const line of String(text || '').split(/\r?\n/)) {
    const m = /^([a-fA-F0-9]{64})\s+\*?(.+)$/.exec(line.trim());
    if (!m) continue;
    if (path.basename(m[2].trim()).toLowerCase() === target) return m[1].toLowerCase();
  }
  return '';
}

function fetchTextHttps(url, timeoutMs = 15_000, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5 || !isAllowedReleaseAssetUrl(url)) return reject(new Error('Disallowed update URL'));
    const req = https.get(url, { headers: { 'User-Agent': `KhmerAnimatorStudio/${readAppVersion()}` }, timeout: timeoutMs }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchTextHttps(res.headers.location, timeoutMs, redirects + 1));
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      let out = '';
      res.setEncoding('utf8');
      res.on('data', d => { out += d; });
      res.on('end', () => resolve(out));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function downloadFileHttps(url, destPath, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5 || !isAllowedReleaseAssetUrl(url)) return reject(new Error('Disallowed download URL'));
    const req = https.get(url, { headers: { 'User-Agent': `KhmerAnimatorStudio/${readAppVersion()}` }, timeout: 120_000 }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(downloadFileHttps(res.headers.location, destPath, onProgress, redirects + 1));
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`Download HTTP ${res.statusCode}`));
      }
      const total = Number(res.headers['content-length'] || 0);
      let received = 0;
      const tmp = `${destPath}.part`;
      const out = fs.createWriteStream(tmp);
      res.on('data', chunk => {
        received += chunk.length;
        onProgress?.(total > 0 ? Math.min(0.99, received / total) : 0, received, total);
      });
      res.pipe(out);
      out.on('finish', () => {
        out.close(() => {
          fs.renameSync(tmp, destPath);
          resolve({ received, total });
        });
      });
      out.on('error', err => { try { fs.unlinkSync(tmp); } catch {} reject(err); });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Download timeout')); });
  });
}

let dlState = {
  status: 'idle', // idle | downloading | verified | error
  version: '',
  progress: 0,
  received: 0,
  total: 0,
  sha256Ok: false,
  fileName: '',
  filePath: '',
  error: '',
};

async function startVerifiedDownload() {
  const rel = await checkForUpdates({ force: true });
  if (!rel.ok || !rel.updateAvailable) {
    throw new Error('មិនទាន់មានកំណែ Update ថ្មីទេ');
  }
  const exeAsset = (rel.assets || []).find(a => /\.exe$/i.test(a.name) && /setup|installer/i.test(a.name));
  const sumsAsset = (rel.assets || []).find(a => a.name.toLowerCase() === 'sha256sums.txt');
  const manifestAsset = (rel.assets || []).find(a => a.name.toLowerCase() === 'latest.json');
  if (!exeAsset || (!sumsAsset && !manifestAsset)) {
    throw new Error('មិនទាន់មានកញ្ចប់ Installer + SHA256 សម្រាប់ទាញយកស្វ័យប្រវត្តិទេ');
  }
  const safeName = path.basename(exeAsset.name).replace(/[^a-zA-Z0-9._-]/g, '_');
  const updatesDir = getUpdatesDir();
  fs.mkdirSync(updatesDir, { recursive: true });
  const destPath = path.join(updatesDir, safeName);
  dlState = {
    status: 'downloading',
    version: rel.latestVersion,
    progress: 0.01,
    received: 0,
    total: exeAsset.size || 0,
    sha256Ok: false,
    fileName: safeName,
    filePath: '',
    error: '',
  };

  setImmediate(async () => {
    try {
      let expectedHash = '';
      if (sumsAsset) {
        const txt = await fetchTextHttps(sumsAsset.url);
        expectedHash = parseSha256Sums(txt, exeAsset.name);
      }
      if (!expectedHash && manifestAsset) {
        const man = JSON.parse(await fetchTextHttps(manifestAsset.url));
        expectedHash = String(man?.python?.sha256 || '').toLowerCase();
      }
      if (!/^[a-f0-9]{64}$/.test(expectedHash)) {
        throw new Error('រកមិនឃើញ SHA-256 checksum សម្រាប់ផ្ទៀងផ្ទាត់');
      }
      await downloadFileHttps(exeAsset.url, destPath, (p, recv, tot) => {
        dlState.progress = p;
        dlState.received = recv;
        if (tot) dlState.total = tot;
      });
      if (!verifyFileSha256(destPath, expectedHash)) {
        try { fs.unlinkSync(destPath); } catch {}
        throw new Error('SHA-256 checksum មិនត្រូវគ្នា — លុបឯកសារដើម្បីសុវត្ថិភាព');
      }
      dlState.status = 'verified';
      dlState.progress = 1;
      dlState.sha256Ok = true;
      dlState.filePath = destPath;
    } catch (e) {
      dlState.status = 'error';
      dlState.error = e?.message || 'Download failed';
    }
  });
}

export async function handleUpdatesApi(req, res, pathname, url, { redactDevLinks = false } = {}) {
  if (req.method === 'GET' && pathname === '/api/version') {
    if (redactDevLinks) {
      sendJson(res, 200, {
        name: 'Khmer Animator AI Studio',
        version: readAppVersion(),
        mode: 'desktop',
        hardwareProfile: process.env.KAS_HARDWARE_PROFILE || 'auto',
        hideDeveloperLinks: true,
      });
      return true;
    }
    sendJson(res, 200, {
      name: 'Khmer Animator AI Studio',
      version: readAppVersion(),
      mode: process.env.KAS_RUNTIME_MODE || 'web',
      hardwareProfile: process.env.KAS_HARDWARE_PROFILE || 'auto',
      repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
      releasesUrl: RELEASES_PAGE_URL,
      hideDeveloperLinks: false,
    });
    return true;
  }
  if (req.method === 'GET' && pathname === '/api/updates/check') {
    const force = url.searchParams.get('force') === '1' || url.searchParams.get('force') === 'true';
    const result = await checkForUpdates({ force });
    const hasInstaller = Boolean(
      (result.assets || []).some(a => /\.exe$/i.test(a.name) && /setup|installer/i.test(a.name)) &&
      (result.assets || []).some(a => ['sha256sums.txt', 'latest.json'].includes(a.name.toLowerCase()))
    );
    if (redactDevLinks) {
      // Never expose GitHub URL, owner/repo name, notes, or developer asset links to regular desktop users!
      sendJson(res, 200, {
        ok: Boolean(result.ok),
        currentVersion: result.currentVersion,
        latestVersion: result.latestVersion,
        updateAvailable: Boolean(result.updateAvailable),
        hasInstaller,
        checkedAt: result.checkedAt,
        hideDeveloperLinks: true,
      });
      return true;
    }
    sendJson(res, 200, { ...result, hasInstaller, hideDeveloperLinks: false });
    return true;
  }
  if (req.method === 'GET' && pathname === '/api/updates/download/status') {
    const { filePath, ...pub } = dlState;
    sendJson(res, 200, { ...pub, readyToInstall: dlState.status === 'verified' && Boolean(filePath) });
    return true;
  }
  if (req.method === 'POST' && pathname === '/api/updates/download') {
    if (dlState.status === 'downloading') {
      sendJson(res, 202, { ok: true, status: 'downloading' });
      return true;
    }
    try {
      await startVerifiedDownload();
      sendJson(res, 202, { ok: true, status: 'downloading', version: dlState.version });
    } catch (e) {
      sendJson(res, 400, { ok: false, error: e?.message || 'Cannot start update download' });
    }
    return true;
  }
  if (req.method === 'POST' && pathname === '/api/updates/install') {
    if (process.platform !== 'win32' || dlState.status !== 'verified' || !dlState.sha256Ok || !dlState.filePath || !fs.existsSync(dlState.filePath)) {
      sendJson(res, 400, { ok: false, error: 'មិនទាន់មានឯកសារ Update ដែលបានផ្ទៀងផ្ទាត់ SHA-256 ទេ' });
      return true;
    }
    spawn(dlState.filePath, [], { detached: true, stdio: 'ignore' }).unref();
    sendJson(res, 200, { ok: true, launched: true });
    return true;
  }
  return false;
}
