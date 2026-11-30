const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  readStore: () => ipcRenderer.invoke('store:read'),
  writeStore: text => ipcRenderer.invoke('store:write', text),
  openSyx: () => ipcRenderer.invoke('syx:open'),
  saveSyx: (name, data) => ipcRenderer.invoke('syx:save', name, data)
});
