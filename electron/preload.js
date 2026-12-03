const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('secure', {
  get: () => ipcRenderer.invoke('cred:get'),
  set: (nazwa, password) => ipcRenderer.invoke('cred:set', nazwa, password),
  clear: () => ipcRenderer.invoke('cred:clear'),
});
