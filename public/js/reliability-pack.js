// Reliability Pack:
//   #3 Auto-Backup Snapshot every 5 minutes (keeps last 8 rotating snapshots in localStorage)
//   #5 Global Error Handler + Friendly Khmer Toast (rate-limited so it never spams)
const BACKUP_KEY = 'kas-auto-backups-v1';
const MAX_BACKUPS = 8;
const BACKUP_INTERVAL_MS = 5 * 60 * 1000;

function loadBackups() {
  try {
    const arr = JSON.parse(localStorage.getItem(BACKUP_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveBackupSnapshot(reason = 'auto') {
  const story = window.studio?.story;
  if (!story?.scenes?.length) return false;
  try {
    const list = loadBackups();
    const snap = {
      at: new Date().toISOString(),
      reason,
      title: story.title?.km || story.title?.en || 'Untitled',
      story: JSON.parse(JSON.stringify(story)),
    };
    list.unshift(snap);
    localStorage.setItem(BACKUP_KEY, JSON.stringify(list.slice(0, MAX_BACKUPS)));
    return true;
  } catch {
    return false;
  }
}

export function listBackupSnapshots() {
  return loadBackups();
}

export function restoreLatestBackup() {
  const list = loadBackups();
  const latest = list[0];
  if (!latest?.story || !window.studio) {
    window.kasToast?.('មិនទាន់មាន Auto-Backup ទេ។', 'warn');
    return false;
  }
  if (typeof window.studio.loadStory === 'function') window.studio.loadStory(latest.story);
  else window.studio.story = latest.story;
  window.kasToast?.(`✓ បានស្ដារ Backup៖ ${latest.title} (${new Date(latest.at).toLocaleTimeString()})`, 'ok');
  return true;
}

export function initReliabilityPack() {
  if (typeof window === 'undefined') return;
  if (window.__kasReliabilityInit) return;
  window.__kasReliabilityInit = true;

  // Expose helpers for quick console/UI access
  window.kasBackupNow = () => {
    const ok = saveBackupSnapshot('manual');
    window.kasToast?.(ok ? '✓ បានរក្សាទុក Auto-Backup Snapshot!' : 'មិនទាន់មានសាច់រឿងសម្រាប់ Backup', ok ? 'ok' : 'warn');
    return ok;
  };
  window.kasRestoreLatestBackup = restoreLatestBackup;
  window.kasListBackups = listBackupSnapshots;

  // #3 Rotating 5-minute Auto-Backup timer
  setInterval(() => { saveBackupSnapshot('auto'); }, BACKUP_INTERVAL_MS);
  window.addEventListener('beforeunload', () => { saveBackupSnapshot('unload'); });

  // #5 Global Error Handler with friendly Khmer toast (rate-limited to 1 per 6s per message)
  let lastMsg = '', lastAt = 0;
  const notifyErr = raw => {
    const msg = String(raw || 'Unknown error').slice(0, 140);
    const now = Date.now();
    if (msg === lastMsg && now - lastAt < 6000) return;
    lastMsg = msg;
    lastAt = now;
    window.kasToast?.(`⚠ មានបញ្ហាបច្ចេកទេស៖ ${msg}`, 'err', 5000);
  };

  window.addEventListener('error', e => {
    if (!e?.message || /ResizeObserver/i.test(e.message)) return;
    notifyErr(e.message);
  });
  window.addEventListener('unhandledrejection', e => {
    const r = e?.reason;
    const msg = r?.message || String(r || '');
    if (!msg || /AbortError|cancelled/i.test(msg)) return;
    notifyErr(msg);
  });
}
