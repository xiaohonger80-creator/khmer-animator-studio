// Electron Main Process for Khmer Animator AI Studio (Windows Desktop App)
const { app, BrowserWindow, Menu, Tray, dialog, shell, nativeImage, ipcMain } = require('electron');
const { spawn } = require('node:child_process');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');
const fs = require('node:fs');

const GITHUB_OWNER = 'xiaohonger80-creator';
const GITHUB_REPO = 'khmer-animator-studio';
const RELEASES_PAGE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch { /* fallback to GitHub Releases API checker */ }

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 4173;
const APP_URL = `http://${HOST}:${PORT}`;

const isPackaged = app.isPackaged;
const APP_ROOT = isPackaged ? path.join(process.resourcesPath, 'app-server') : path.resolve(__dirname, '..');
const ICON_PATH = path.join(APP_ROOT, 'public', 'icon.png');
const USE_CLUSTER = process.env.KAS_CLUSTER === '1';
const ENTRY_SCRIPT = path.join(APP_ROOT, USE_CLUSTER ? 'cluster-server.js' : 'server.js');

let mainWindow = null;
let tray = null;
let serverProc = null;
let isQuitting = false;

// Ensure only one desktop instance runs at a time
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

function checkServerReady(timeoutMs = 1000) {
  return new Promise(resolve => {
    const req = http.get(APP_URL, { timeout: timeoutMs }, res => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

async function waitForServer(maxWaitMs = 25000) {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    if (await checkServerReady()) return true;
    await new Promise(r => setTimeout(r, 250));
  }
  return false;
}

function stopServer() {
  if (!serverProc) return;
  const proc = serverProc;
  serverProc = null;
  try {
    if (process.platform === 'win32' && proc.pid) {
      spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
    } else {
      proc.kill('SIGTERM');
    }
  } catch { /* ignore */ }
}

function startServer() {
  stopServer();
  if (!fs.existsSync(ENTRY_SCRIPT)) {
    throw new Error(`Server script not found: ${ENTRY_SCRIPT}`);
  }

  // Prefer system `node` when available in dev; fall back to Electron's built-in Node runtime!
  const nodeBin = isPackaged ? process.execPath : 'node';
  const env = {
    ...process.env,
    HOST,
    PORT: String(PORT),
    TTS_CONCURRENCY: process.env.TTS_CONCURRENCY || '16',
    TTS_MEM_CACHE_MB: process.env.TTS_MEM_CACHE_MB || '64',
    ...(isPackaged ? { ELECTRON_RUN_AS_NODE: '1' } : {}),
  };

  serverProc = spawn(nodeBin, [ENTRY_SCRIPT], {
    cwd: APP_ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  serverProc.stdout?.on('data', d => process.stdout.write(`[server] ${d}`));
  serverProc.stderr?.on('data', d => process.stderr.write(`[server] ${d}`));
  serverProc.on('exit', code => {
    if (!isQuitting && code !== 0) {
      console.warn(`[electron] Backend server exited with code ${code}`);
    }
  });
}

function splashDataUrl() {
  const html = `<!doctype html><html lang="km"><head><meta charset="utf-8"><style>
    body{margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;
      background:#0e1220;color:#eef2ff;font-family:"Kantumruy Pro","Segoe UI",sans-serif;}
    .spin{width:42px;height:42px;border:4px solid #2b3554;border-top-color:#ffe97a;border-radius:50%;
      animation:s .9s linear infinite;margin-bottom:18px;}
    @keyframes s{to{transform:rotate(360deg)}}
    h2{margin:0 0 6px;font-size:20px;color:#ffe97a}
    p{margin:0;font-size:13px;color:#94a3b8}
  </style></head><body><div class="spin"></div><h2>Khmer Animator AI Studio</h2><p>កំពុងបើកប្រព័ន្ធ...</p></body></html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

function createWindow() {
  const icon = fs.existsSync(ICON_PATH) ? nativeImage.createFromPath(ICON_PATH) : undefined;
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 980,
    minHeight: 640,
    title: 'Khmer Animator AI Studio',
    icon,
    backgroundColor: '#0e1220',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());
  mainWindow.loadURL(splashDataUrl());

  // Open external links in the user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(APP_URL) || url.startsWith('blob:') || url.startsWith('data:')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('close', e => {
    if (!isQuitting && tray) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

function fetchJsonHttps(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: { 'User-Agent': `KhmerAnimatorStudio/${app.getVersion()}`, Accept: 'application/vnd.github+json' },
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

async function checkForUpdates(silent = false) {
  const curVersion = app.getVersion();
  // Use electron-updater when packaged with app-update.yml
  if (autoUpdater && app.isPackaged && fs.existsSync(path.join(process.resourcesPath, 'app-update.yml'))) {
    try {
      const result = await autoUpdater.checkForUpdates();
      const latest = result?.updateInfo?.version;
      if (latest && compareSemver(latest, curVersion) > 0) {
        return { updateAvailable: true, currentVersion: curVersion, latestVersion: latest, url: RELEASES_PAGE_URL };
      }
      if (!silent && mainWindow) {
        dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'ពិនិត្យកំណែថ្មី',
          message: `អ្នកកំពុងប្រើកំណែថ្មីបំផុត (v${curVersion})!`,
        });
      }
      return { updateAvailable: false, currentVersion: curVersion, latestVersion: latest || curVersion };
    } catch { /* fall through to GitHub API check */ }
  }

  try {
    const rel = await fetchJsonHttps(RELEASES_API_URL);
    const latestTag = String(rel?.tag_name || '').trim();
    const latestVer = latestTag.replace(/^v/i, '');
    const htmlUrl = rel?.html_url || RELEASES_PAGE_URL;
    if (latestVer && compareSemver(latestVer, curVersion) > 0) {
      if (mainWindow) {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'មានកំណែថ្មី! (Update Available)',
          message: `Khmer Animator AI Studio v${latestVer} បានចេញហើយ!`,
          detail: `កំណែបច្ចុប្បន្ន: v${curVersion}\nកំណែថ្មី: v${latestVer}\n\n${String(rel?.body || '').slice(0, 300)}`,
          buttons: ['ទាញយកកំណែថ្មី', 'ពេលក្រោយ'],
          defaultId: 0,
          cancelId: 1,
        });
        if (res.response === 0) shell.openExternal(htmlUrl);
      }
      return { updateAvailable: true, currentVersion: curVersion, latestVersion: latestVer, url: htmlUrl };
    }
    if (!silent && mainWindow) {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'ពិនិត្យកំណែថ្មី',
        message: `អ្នកកំពុងប្រើកំណែថ្មីបំផុត (v${curVersion})!`,
      });
    }
    return { updateAvailable: false, currentVersion: curVersion, latestVersion: latestVer || curVersion };
  } catch (err) {
    if (!silent && mainWindow) {
      dialog.showMessageBox(mainWindow, {
        type: 'warning',
        title: 'ពិនិត្យកំណែថ្មី',
        message: 'មិនអាចភ្ជាប់ទៅ GitHub Releases បានទេ (ឬមិនទាន់មាន Release)។',
        detail: err?.message || String(err),
      });
    }
    return { updateAvailable: false, currentVersion: curVersion, error: err?.message || String(err) };
  }
}

ipcMain.handle('kas:check-updates', () => checkForUpdates(false));
ipcMain.handle('kas:get-version', () => app.getVersion());

function createTray() {
  if (!fs.existsSync(ICON_PATH)) return;
  try {
    const icon = nativeImage.createFromPath(ICON_PATH).resize({ width: 16, height: 16 });
    tray = new Tray(icon);
    tray.setToolTip(`Khmer Animator AI Studio v${app.getVersion()}`);
    const menu = Menu.buildFromTemplate([
      {
        label: 'បើកផ្ទាំងកម្មវិធី (Open)',
        click: () => {
          if (!mainWindow) createWindow();
          mainWindow.show();
          mainWindow.focus();
        },
      },
      {
        label: 'ពិនិត្យកំណែថ្មី (Check for Updates)',
        click: () => checkForUpdates(false),
      },
      {
        label: 'បើកក្នុង Browser',
        click: () => shell.openExternal(APP_URL),
      },
      {
        label: 'Restart Server',
        click: async () => {
          if (mainWindow) mainWindow.loadURL(splashDataUrl());
          startServer();
          await waitForServer();
          if (mainWindow) mainWindow.loadURL(APP_URL);
        },
      },
      { type: 'separator' },
      {
        label: 'ចាកចេញ (Quit)',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(menu);
    tray.on('double-click', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (e) {
    console.warn('[electron] Tray init skipped:', e.message);
  }
}

app.whenReady().then(async () => {
  createWindow();
  createTray();

  try {
    const alreadyRunning = await checkServerReady(500);
    if (!alreadyRunning) startServer();
    const ok = await waitForServer(25000);
    if (!ok) {
      dialog.showErrorBox(
        'Khmer Animator AI Studio',
        `មិនអាចភ្ជាប់ទៅ local server (${APP_URL}) បានទេ។ សូមពិនិត្យថា Node.js ឬ port ${PORT} មិនជាប់កម្មវិធីផ្សេង!`
      );
      return;
    }
    if (mainWindow) mainWindow.loadURL(APP_URL);
    setTimeout(() => { checkForUpdates(true).catch(() => {}); }, 4500);
  } catch (err) {
    dialog.showErrorBox('Startup Error', err?.message || String(err));
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  stopServer();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !tray) {
    isQuitting = true;
    app.quit();
  }
});
