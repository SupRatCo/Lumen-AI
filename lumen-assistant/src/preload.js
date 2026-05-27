const { contextBridge, ipcRenderer } = require("electron");

const validSendEvents = new Set([
  "lumen:status",
  "lumen:message",
  "lumen:tool-result",
  "lumen:settings-changed",
  "lumen:shortcut",
  "lumen:mode"
]);

contextBridge.exposeInMainWorld("lumen", {
  sendMessage: (text) => ipcRenderer.invoke("lumen:send-message", text),
  runCommand: (text) => ipcRenderer.invoke("lumen:run-command", text),
  setMode: (mode) => ipcRenderer.invoke("lumen:set-mode", mode),
  getSettings: () => ipcRenderer.invoke("lumen:get-settings"),
  updateSettings: (partial) => ipcRenderer.invoke("lumen:update-settings", partial),
  listNotes: () => ipcRenderer.invoke("lumen:list-notes"),
  openFolder: (folder) => ipcRenderer.invoke("lumen:open-folder", folder),
  confirmAction: (action) => ipcRenderer.invoke("lumen:confirm-action", action),
  clearChat: () => ipcRenderer.invoke("lumen:clear-chat"),
  setWidgetPassthrough: (enabled) => ipcRenderer.send("lumen:widget-passthrough", Boolean(enabled)),
  logRendererError: (payload) => ipcRenderer.send("lumen:log-renderer-error", payload),
  on: (channel, callback) => {
    if (!validSendEvents.has(channel)) return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  }
});
