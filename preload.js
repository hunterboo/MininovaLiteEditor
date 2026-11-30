const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  readStore: () => ipcRenderer.invoke('store:read'),
  writeStore: text => ipcRenderer.invoke('store:write', text),
  openSyx: lang => ipcRenderer.invoke('syx:open', lang),
  saveSyx: (name, data, lang) => ipcRenderer.invoke('syx:save', name, data, lang)
});
