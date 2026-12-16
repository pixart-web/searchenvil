const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("searchAnvilDesktop", {
  selectAIModel: () => ipcRenderer.invoke("searchanvil:ai-select"),
  generateAuditDraft: (input) => ipcRenderer.invoke("searchanvil:ai-generate", input),
  readResearch: (projectId, siteId) => ipcRenderer.invoke("searchanvil:research-read", projectId, siteId),
  writeResearch: (projectId, siteId, dataset) => ipcRenderer.invoke("searchanvil:research-write", projectId, siteId, dataset),
  status: () => ipcRenderer.invoke("searchanvil:status"),
});
