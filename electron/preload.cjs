const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("elisaDesktop", {
  isDesktop: true,
  openApp: (name) => ipcRenderer.invoke("elisa:open-app", name),
  openUrl: (url) => ipcRenderer.invoke("elisa:open-url", url),
  openYouTubeMini: (query) => ipcRenderer.invoke("elisa:youtube-mini-open", query),
  controlYouTubeMini: (action) => ipcRenderer.invoke("elisa:youtube-mini-control", action)
});
