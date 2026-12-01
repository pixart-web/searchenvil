const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("searchAnvilDesktop", {
  selectAIModel: () => ipcRenderer.invoke("searchanvil:ai-select"),
  generateAuditDraft: (input) => ipcRenderer.invoke("searchanvil:ai-generate", input),
  status: () => ipcRenderer.invoke("searchanvil:status"),
});
