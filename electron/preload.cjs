const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("elisaDesktop", {
  isDesktop: true,
  openApp: (name) => ipcRenderer.invoke("elisa:open-app", name),
  openUrl: (url) => ipcRenderer.invoke("elisa:open-url", url)
});
