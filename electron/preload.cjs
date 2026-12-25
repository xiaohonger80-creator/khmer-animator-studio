// Safe minimal preload bridge for Electron Desktop App
const { contextBridge, ipcRenderer, shell } = require('electron');

contextBridge.exposeInMainWorld('kasDesktop', {
  isElectron: true,
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('kas:get-version'),
  checkForUpdates: () => ipcRenderer.invoke('kas:check-updates'),
  openExternal: url => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      return shell.openExternal(url);
    }
  },
});
