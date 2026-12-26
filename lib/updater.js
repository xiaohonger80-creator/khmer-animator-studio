// Shared GitHub Releases update checker & version endpoint for Web and Python Desktop App.
// Reads package.json version as single source of truth; caches GitHub responses to avoid rate limits.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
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
    if (redactDevLinks) {
      // Never expose GitHub URL, owner/repo name, notes, or developer asset links to regular desktop users!
      sendJson(res, 200, {
        ok: Boolean(result.ok),
        currentVersion: result.currentVersion,
        latestVersion: result.latestVersion,
        updateAvailable: Boolean(result.updateAvailable),
        checkedAt: result.checkedAt,
        hideDeveloperLinks: true,
      });
      return true;
    }
    sendJson(res, 200, { ...result, hideDeveloperLinks: false });
    return true;
  }
  return false;
}
