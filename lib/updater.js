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
export const MAIN_CHANGELOG_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/public/changelog.json`;
export const MAIN_TARBALL_URL = `https://codeload.github.com/${GITHUB_OWNER}/${GITHUB_REPO}/tar.gz/refs/heads/main`;

const ALLOWLIST_ROOT_FILES = ['package.json', 'server.js', 'cluster-server.js', 'worker-jobs.js'];
const ALLOWLIST_DIRS = ['lib', 'public'];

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

export function sanitizePublicNotes(raw = '') {
  return String(raw || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b(?:github\.com|githubusercontent\.com|xiaohonger80-creator|khmer-animator-studio)\b\S*/gi, '')
    .replace(/\S+@\S+\.\S+/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 1800);
}

function normalizeChangelogList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(item => item && item.version)
    .slice(0, 12)
    .map(item => ({
      version: String(item.version).trim().replace(/^v/i, ''),
      date: sanitizePublicNotes(item.date || '').slice(0, 20),
      title: sanitizePublicNotes(item.title || '').slice(0, 160),
      added: Array.isArray(item.added) ? item.added.map(s => sanitizePublicNotes(s)).filter(Boolean).slice(0, 15) : [],
      fixed: Array.isArray(item.fixed) ? item.fixed.map(s => sanitizePublicNotes(s)).filter(Boolean).slice(0, 15) : [],
    }));
}

export function readLocalChangelog() {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'changelog.json'), 'utf8'));
    return normalizeChangelogList(raw);
  } catch {
    return [];
  }
}

export function formatChangelogEntryText(entry) {
  if (!entry) return '';
  const lines = [];
  if (entry.title) lines.push(`📌 ${entry.title}`);
  if (entry.added?.length) {
    lines.push('➕ បន្ថែមថ្មី៖');
    for (const a of entry.added) lines.push(`• ${a}`);
  }
  if (entry.fixed?.length) {
    lines.push('🛠 កែសម្រួល៖');
    for (const f of entry.fixed) lines.push(`• ${f}`);
  }
  return lines.join('\n');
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
  const localChangelog = readLocalChangelog();
  let remoteChangelog = [];
  try {
    const cl = await fetchJsonHttps(`${MAIN_CHANGELOG_URL}?t=${Date.now()}`, 5000);
    remoteChangelog = normalizeChangelogList(cl);
  } catch { /* fallback to local changelog */ }
  const changelog = remoteChangelog.length ? remoteChangelog : localChangelog;
  const pickNotes = (ver, fallbackBody = '') => {
    const hit = changelog.find(e => e.version === String(ver || '').replace(/^v/i, ''));
    return hit ? formatChangelogEntryText(hit) : sanitizePublicNotes(fallbackBody);
  };
  try {
    const rel = await fetchJsonHttps(RELEASES_API_URL);
    const base = formatReleasePayload(rel, currentVersion);
    const out = {
      ...base,
      source: 'github-release',
      notes: base.notes || pickNotes(base.latestVersion),
      whatsNew: sanitizePublicNotes(pickNotes(base.latestVersion, base.notes)),
      changelog,
    };
    cachedResult = out;
    cachedAt = Date.now();
    return out;
  } catch (relErr) {
    // Fallback to raw GitHub main/package.json when no Release asset exists yet (e.g. HTTP 404).
    try {
      const pkg = await fetchJsonHttps(`${MAIN_PACKAGE_URL}?t=${Date.now()}`);
      const base = formatPackageVersionPayload(pkg, currentVersion);
      const wn = pickNotes(base.latestVersion);
      const out = { ...base, notes: wn, whatsNew: wn, changelog };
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
        whatsNew: pickNotes(currentVersion),
        changelog,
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

function getDataDir() {
  if (process.env.KAS_DATA_DIR) return path.resolve(process.env.KAS_DATA_DIR);
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    return path.join(process.env.LOCALAPPDATA, 'KhmerAnimatorStudio');
  }
  return path.join(os.tmpdir(), 'khmer-animator-studio');
}

function getUpdatesDir() {
  if (process.env.KAS_UPDATES_DIR) return path.resolve(process.env.KAS_UPDATES_DIR);
  return path.join(getDataDir(), 'updates');
}

function isAllowedReleaseAssetUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    if (u.protocol !== 'https:') return false;
    if (u.hostname === 'github.com' && u.pathname.startsWith(`/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/`)) return true;
    if (u.hostname === 'codeload.github.com' && u.pathname === `/${GITHUB_OWNER}/${GITHUB_REPO}/tar.gz/refs/heads/main`) return true;
    return /(^|\.)githubusercontent\.com$/i.test(u.hostname);
  } catch {
    return false;
  }
}

function copyFilteredDir(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const name = entry.name;
    // Never overwrite or copy private keys, caches, admin tooling, or pycache
    if (/private.*\.pem$/i.test(name) || name === '__pycache__' || name === 'cache' || name === 'admin-keys' || name === 'license-manager') continue;
    const sPath = path.join(srcDir, name);
    const dPath = path.join(dstDir, name);
    if (entry.isDirectory()) {
      copyFilteredDir(sPath, dPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(sPath, dPath);
    }
  }
}

export function stageExtractedRepoToAppServer(extractedRepoDir, stagedDir, currentAppRoot = ROOT) {
  if (!fs.existsSync(path.join(extractedRepoDir, 'server.js')) || !fs.existsSync(path.join(extractedRepoDir, 'public', 'index.html'))) {
    throw new Error('Invalid update package structure');
  }
  fs.rmSync(stagedDir, { recursive: true, force: true });
  fs.mkdirSync(stagedDir, { recursive: true });

  for (const f of ALLOWLIST_ROOT_FILES) {
    const src = path.join(extractedRepoDir, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(stagedDir, f));
  }
  for (const d of ALLOWLIST_DIRS) {
    const src = path.join(extractedRepoDir, d);
    if (fs.existsSync(src)) copyFilteredDir(src, path.join(stagedDir, d));
  }

  // Always preserve existing public verification key so licensing keeps working seamlessly
  const curPubKey = path.join(currentAppRoot, 'lib', 'keys', 'license-public.pem');
  const dstPubKey = path.join(stagedDir, 'lib', 'keys', 'license-public.pem');
  if (fs.existsSync(curPubKey) && !fs.existsSync(dstPubKey)) {
    fs.mkdirSync(path.dirname(dstPubKey), { recursive: true });
    fs.copyFileSync(curPubKey, dstPubKey);
  }

  // Verify npm dependencies did not change incompatibly during an in-place hot-update
  try {
    const curPkg = JSON.parse(fs.readFileSync(path.join(currentAppRoot, 'package.json'), 'utf8'));
    const nextPkg = JSON.parse(fs.readFileSync(path.join(stagedDir, 'package.json'), 'utf8'));
    const curDeps = curPkg.dependencies || {};
    const nextDeps = nextPkg.dependencies || {};
    for (const [dep, spec] of Object.entries(nextDeps)) {
      if (!curDeps[dep]) {
        throw new Error(`New dependency "${dep}" (${spec}) requires full installer update`);
      }
    }
  } catch (e) {
    if (/requires full installer update/i.test(e?.message || '')) throw e;
  }

  // Reuse existing runtime node_modules (fast junction on Windows; fallback to copy)
  const curMods = path.join(currentAppRoot, 'node_modules');
  const dstMods = path.join(stagedDir, 'node_modules');
  if (fs.existsSync(curMods) && !fs.existsSync(dstMods)) {
    try {
      fs.symlinkSync(curMods, dstMods, process.platform === 'win32' ? 'junction' : 'dir');
    } catch {
      fs.cpSync(curMods, dstMods, { recursive: true, force: true });
    }
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(stagedDir, 'package.json'), 'utf8'));
  return String(pkg.version || '').trim();
}

function extractTarGz(tarPath, outDir) {
  const tarBin = process.platform === 'win32' && fs.existsSync('C:\\Windows\\System32\\tar.exe')
    ? 'C:\\Windows\\System32\\tar.exe'
    : 'tar';
  return new Promise((resolve, reject) => {
    fs.mkdirSync(outDir, { recursive: true });
    const proc = spawn(tarBin, ['-xzf', tarPath, '-C', outDir], { windowsHide: true });
    let errText = '';
    proc.stderr?.on('data', d => { errText += String(d); });
    proc.on('error', reject);
    proc.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`Extract failed (code ${code}): ${errText.slice(0, 180)}`));
    });
  });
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
  status: 'idle', // idle | downloading | extracting | verified | error
  mode: '', // installer | in-place
  version: '',
  progress: 0,
  received: 0,
  total: 0,
  sha256Ok: false,
  fileName: '',
  filePath: '',
  error: '',
};

function findInstallerAsset(assets = []) {
  return (assets || []).find(
    a => /\.exe$/i.test(a.name) && (/setup|installer/i.test(a.name) || /^khmer[-_ ]?animator[-_ ]?studio/i.test(a.name)) && !/license/i.test(a.name)
  ) || null;
}

async function startVerifiedDownload() {
  const rel = await checkForUpdates({ force: true });
  if (!rel.ok || !rel.updateAvailable) {
    throw new Error('មិនទាន់មានកំណែ Update ថ្មីទេ');
  }
  const exeAsset = findInstallerAsset(rel.assets);
  const sumsAsset = (rel.assets || []).find(a => a.name.toLowerCase() === 'sha256sums.txt');
  const manifestAsset = (rel.assets || []).find(a => a.name.toLowerCase() === 'latest.json');
  const updatesDir = getUpdatesDir();
  fs.mkdirSync(updatesDir, { recursive: true });

  // Mode A: SHA-256 verified Release Installer (.exe) when published on GitHub Releases
  if (exeAsset && (sumsAsset || manifestAsset)) {
    const safeName = path.basename(exeAsset.name).replace(/[^a-zA-Z0-9._-]/g, '_');
    const destPath = path.join(updatesDir, safeName);
    dlState = {
      status: 'downloading',
      mode: 'installer',
      version: rel.latestVersion,
      progress: 0.02,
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
          expectedHash = String(man?.desktop_python_windows?.sha256 || man?.python?.sha256 || '').toLowerCase();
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
    return;
  }

  // Mode B: Seamless in-place app-server hot-update directly from official main tarball (no Admin UAC needed!)
  const tarPath = path.join(updatesDir, `update-v${rel.latestVersion}.tar.gz`);
  const extractDir = path.join(updatesDir, `extract-v${rel.latestVersion}`);
  const dataDir = getDataDir();
  const stagedDir = path.join(dataDir, 'staged-app-server');
  dlState = {
    status: 'downloading',
    mode: 'in-place',
    version: rel.latestVersion,
    progress: 0.05,
    received: 0,
    total: 0,
    sha256Ok: false,
    fileName: `v${rel.latestVersion}`,
    filePath: '',
    error: '',
  };

  setImmediate(async () => {
    try {
      await downloadFileHttps(MAIN_TARBALL_URL, tarPath, (p, recv, tot) => {
        dlState.progress = tot > 0 ? Math.min(0.65, p * 0.65) : 0.35;
        dlState.received = recv;
        if (tot) dlState.total = tot;
      });
      dlState.status = 'extracting';
      dlState.progress = 0.72;
      fs.rmSync(extractDir, { recursive: true, force: true });
      await extractTarGz(tarPath, extractDir);

      const entries = fs.readdirSync(extractDir, { withFileTypes: true }).filter(e => e.isDirectory());
      const repoDir = entries.length === 1 ? path.join(extractDir, entries[0].name) : extractDir;
      dlState.progress = 0.88;
      const tarSha256 = createHash('sha256').update(fs.readFileSync(tarPath)).digest('hex');
      const stagedVer = stageExtractedRepoToAppServer(repoDir, stagedDir, ROOT);
      fs.writeFileSync(
        path.join(dataDir, 'staged-ready.json'),
        JSON.stringify({ version: stagedVer, tarSha256, stagedAt: new Date().toISOString() }, null, 2),
        'utf8'
      );
      try { fs.rmSync(extractDir, { recursive: true, force: true }); } catch {}
      try { fs.unlinkSync(tarPath); } catch {}
      dlState.status = 'verified';
      dlState.version = stagedVer || rel.latestVersion;
      dlState.progress = 1;
      dlState.sha256Ok = true;
      dlState.filePath = stagedDir;
    } catch (e) {
      dlState.status = 'error';
      dlState.error = e?.message || 'In-place update failed';
    }
  });
}

export function launchDetachedWindowsInstaller(installerPath, updatesDir = getUpdatesDir(), { dryRun = false, appExePath = '' } = {}) {
  const safeBase = path.resolve(updatesDir);
  const resolvedExe = path.resolve(String(installerPath || ''));
  if (!resolvedExe.toLowerCase().endsWith('.exe') || !resolvedExe.startsWith(safeBase + path.sep) || !fs.existsSync(resolvedExe)) {
    throw new Error('មិនទាន់មានឯកសារ Update Installer ដែលមានសុវត្ថិភាពទេ');
  }
  const dataDir = getDataDir();
  const logPath = path.join(dataDir, 'update.log');
  const innoLogPath = path.join(dataDir, 'inno-install.log');
  const defaultAppExe = path.join(process.env.LOCALAPPDATA || '', 'Programs', 'KhmerAnimatorStudio', 'KhmerAnimatorStudio.exe');
  const resolvedAppExe = appExePath
    ? path.resolve(String(appExePath))
    : (fs.existsSync(path.resolve(ROOT, '..', 'KhmerAnimatorStudio.exe'))
      ? path.resolve(ROOT, '..', 'KhmerAnimatorStudio.exe')
      : defaultAppExe);

  const esc = s => String(s || '').replace(/'/g, "''");
  const exeEsc = esc(resolvedExe);
  const scriptPath = path.join(safeBase, 'apply-update.ps1');
  const scriptEsc = esc(scriptPath);
  const logEsc = esc(logPath);
  const innoLogEsc = esc(innoLogPath);
  const appExeEsc = esc(resolvedAppExe);
  const appDirEsc = esc(path.dirname(resolvedAppExe));

  // Runs cleanly via WMI (parent = WmiPrvSE.exe, completely outside KhmerAnimatorStudio.exe's process tree!)
  // Waits for app exit, closes stale app-local node.exe only, runs Inno Setup with -Wait + /KAS_NO_RELAUNCH,
  // logs every step to update.log, and GUARANTEES relaunching KhmerAnimatorStudio.exe --wait-lock!
  const psBody = [
    '$ErrorActionPreference = "SilentlyContinue"',
    `$logFile = '${logEsc}'`,
    `function Write-UpdLog($m) { try { Add-Content -LiteralPath $logFile -Value ("[" + (Get-Date -Format "yyyy-MM-dd HH:mm:ss") + "] " + $m) -Encoding UTF8 } catch {} }`,
    `Write-UpdLog "=== Node detached updater start: ${exeEsc} ==="`,
    '$deadline = (Get-Date).AddSeconds(6)',
    'while ((Get-Process -Name KhmerAnimatorStudio -ErrorAction SilentlyContinue) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 300 }',
    'if (Get-Process -Name KhmerAnimatorStudio -ErrorAction SilentlyContinue) {',
    '  Write-UpdLog "Force stopping lingering KhmerAnimatorStudio.exe"',
    '  & taskkill.exe /F /IM KhmerAnimatorStudio.exe 2>$null | Out-Null',
    '  Start-Sleep -Milliseconds 600',
    '}',
    `$appDirPrefix = '${appDirEsc}'.TrimEnd('\\') + '\\'`,
    'Get-CimInstance Win32_Process -Filter "Name=\'node.exe\'" | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($appDirPrefix, [System.StringComparison]::OrdinalIgnoreCase) } | ForEach-Object {',
    '  Write-UpdLog ("Stopping app-local node.exe PID=" + $_.ProcessId)',
    '  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue',
    '}',
    'Start-Sleep -Milliseconds 600',
    `$argsList = @('/SP-','/SILENT','/SUPPRESSMSGBOXES','/NORESTART','/CLOSEAPPLICATIONS','/FORCECLOSEAPPLICATIONS','/KAS_NO_RELAUNCH','/LOG=${innoLogEsc}')`,
    `Write-UpdLog "Launching installer..."`,
    `$p = Start-Process -FilePath '${exeEsc}' -ArgumentList $argsList -WorkingDirectory (Split-Path -Parent '${exeEsc}') -Wait -PassThru`,
    '$exitCode = if ($p) { $p.ExitCode } else { -1 }',
    'Write-UpdLog ("Installer exited with code=" + $exitCode)',
    'Start-Sleep -Milliseconds 700',
    `$targetExe = '${appExeEsc}'`,
    `if (-not (Test-Path -LiteralPath $targetExe)) { $fallbackExe = Join-Path $env:LOCALAPPDATA 'Programs\\KhmerAnimatorStudio\\KhmerAnimatorStudio.exe'; if (Test-Path -LiteralPath $fallbackExe) { $targetExe = $fallbackExe } }`,
    'if ((Test-Path -LiteralPath $targetExe) -and -not (Get-Process -Name KhmerAnimatorStudio -ErrorAction SilentlyContinue)) {',
    '  Write-UpdLog ("Relaunching app: " + $targetExe)',
    '  Start-Process -FilePath $targetExe -ArgumentList @(\'--wait-lock\') -WorkingDirectory (Split-Path -Parent $targetExe)',
    '} else {',
    '  Write-UpdLog ("Skip relaunch (exists=" + (Test-Path -LiteralPath $targetExe) + ")")',
    '}',
    `Remove-Item -LiteralPath '${scriptEsc}' -Force -ErrorAction SilentlyContinue`,
  ].join('\r\n') + '\r\n';
  fs.writeFileSync(scriptPath, psBody, 'utf8');
  if (dryRun) return { scriptPath, resolvedExe, psBody };

  const fallbackCmd = () => {
    try {
      const cmd = spawn('cmd.exe', ['/c', 'start', '""', 'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', scriptPath], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      cmd.unref();
    } catch { /* non-fatal */ }
  };

  const psCmd = `try { $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "${scriptEsc}"' }; if ($r.ReturnValue -ne 0) { exit 2 } } catch { exit 1 }`;
  const wmi = spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psCmd], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  wmi.on('error', fallbackCmd);
  wmi.on('exit', code => { if (code && code !== 0) fallbackCmd(); });
  wmi.unref();
  return { scriptPath, resolvedExe };
}

async function readOptionalJson(req) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > 65536) break;
    chunks.push(c);
  }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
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
      findInstallerAsset(result.assets) &&
      (result.assets || []).some(a => ['sha256sums.txt', 'latest.json'].includes(a.name.toLowerCase()))
    );
    const isDesktop = process.env.KAS_RUNTIME_MODE === 'python-desktop';
    const canAutoUpdate = Boolean(result.ok && result.updateAvailable && (hasInstaller || isDesktop));
    if (redactDevLinks) {
      // Never expose GitHub URL, owner/repo name, or developer asset links to regular desktop users!
      // Only expose sanitized Khmer user-facing What's New changelog text.
      sendJson(res, 200, {
        ok: Boolean(result.ok),
        currentVersion: result.currentVersion,
        latestVersion: result.latestVersion,
        updateAvailable: Boolean(result.updateAvailable),
        hasInstaller,
        canAutoUpdate,
        updateMode: hasInstaller ? 'installer' : 'in-place',
        whatsNew: sanitizePublicNotes(result.whatsNew || ''),
        changelog: Array.isArray(result.changelog) ? result.changelog : readLocalChangelog(),
        checkedAt: result.checkedAt,
        hideDeveloperLinks: true,
      });
      return true;
    }
    sendJson(res, 200, {
      ...result,
      whatsNew: sanitizePublicNotes(result.whatsNew || result.notes || ''),
      changelog: Array.isArray(result.changelog) ? result.changelog : readLocalChangelog(),
      hasInstaller,
      canAutoUpdate,
      updateMode: hasInstaller ? 'installer' : 'in-place',
      hideDeveloperLinks: false,
    });
    return true;
  }
  if (req.method === 'GET' && pathname === '/api/updates/download/status') {
    const { filePath, ...pub } = dlState;
    sendJson(res, 200, { ...pub, readyToInstall: dlState.status === 'verified' && Boolean(filePath) });
    return true;
  }
  if (req.method === 'POST' && pathname === '/api/updates/download') {
    if (dlState.status === 'downloading' || dlState.status === 'extracting') {
      sendJson(res, 202, { ok: true, status: dlState.status, mode: dlState.mode });
      return true;
    }
    try {
      await startVerifiedDownload();
      sendJson(res, 202, { ok: true, status: dlState.status, mode: dlState.mode, version: dlState.version });
    } catch (e) {
      sendJson(res, 400, { ok: false, error: e?.message || 'Cannot start update download' });
    }
    return true;
  }
  if (req.method === 'POST' && pathname === '/api/updates/install') {
    if (dlState.status !== 'verified' || !dlState.sha256Ok || !dlState.filePath) {
      sendJson(res, 400, { ok: false, error: 'មិនទាន់មានកំណែ Update ដែលបានត្រៀមរួចរាល់ទេ' });
      return true;
    }
    if (dlState.mode === 'in-place') {
      const readyFile = path.join(getDataDir(), 'staged-ready.json');
      if (!fs.existsSync(readyFile)) {
        sendJson(res, 400, { ok: false, error: 'រកមិនឃើញ staged-ready.json' });
        return true;
      }
      sendJson(res, 200, { ok: true, mode: 'in-place', relaunch: true, version: dlState.version });
      return true;
    }
    if (process.platform !== 'win32' || !fs.existsSync(dlState.filePath)) {
      sendJson(res, 400, { ok: false, error: 'មិនទាន់មានឯកសារ Update Installer ទេ' });
      return true;
    }
    const reqBody = await readOptionalJson(req);
    const fileName = path.basename(dlState.filePath);
    if (process.env.KAS_RUNTIME_MODE === 'python-desktop') {
      // Preferred path (newer .exe): Python closes cleanly, kills node.exe, releases lock, then spawns installer!
      if (reqBody?.preferNativeBridge) {
        sendJson(res, 200, { ok: true, mode: 'installer', fileName, useNativeBridge: true, autoClosing: true });
        return true;
      }
      // Backwards-compatible path (existing frozen v1.0.7 .exe): spawn outside process tree via WMI!
      launchDetachedWindowsInstaller(dlState.filePath);
      sendJson(res, 200, { ok: true, mode: 'installer', fileName, launched: true, autoClosing: true });
      return true;
    }
    spawn(dlState.filePath, [], { detached: true, stdio: 'ignore' }).unref();
    sendJson(res, 200, { ok: true, mode: 'installer', fileName, launched: true });
    return true;
  }
  return false;
}
