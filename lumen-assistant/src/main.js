const path = require("path");
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  ipcMain,
  globalShortcut,
  nativeImage
} = require("electron");
const config = require("./config");
const { paths, ensureDataDirs } = require("./utils/paths");
const { handleUserMessage } = require("./ai/toolCalling");
const { confirmAction } = require("./security/confirmations");
const { readMemory, updateMemory } = require("./memory/memoryStore");
const { readHistory, clearHistory } = require("./memory/historyStore");
const { listNotes } = require("./tools/notes");
const { openScreenshotsFolder } = require("./tools/screenshots");
const { openNotesFolder } = require("./tools/notes");
const { logAction } = require("./security/actionLog");

let mainWindow;
let widgetWindow;
let tray;
let currentMode = "main";
let currentStatus = "Esperando";

function trayIcon() {
  const svg = encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
      <rect width="64" height="64" rx="16" fill="#07111f"/>
      <circle cx="32" cy="32" r="20" fill="#35d5ff"/>
      <circle cx="32" cy="32" r="9" fill="#ffffff"/>
    </svg>
  `);
  return nativeImage.createFromDataURL(`data:image/svg+xml;charset=UTF-8,${svg}`);
}

function sendToRenderers(channel, payload) {
  for (const win of [mainWindow, widgetWindow]) {
    if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
  }
}

function setStatus(status) {
  currentStatus = status;
  sendToRenderers("lumen:status", status);
}

function getWidgetBounds() {
  const { screen } = require("electron");
  const display = screen.getPrimaryDisplay();
  const width = 260;
  const height = 128;
  const margin = 24;
  const corner = readMemory().widgetCorner || "bottom-right";
  const { x, y, width: sw, height: sh } = display.workArea;

  const positions = {
    "top-left": { x: x + margin, y: y + margin },
    "top-right": { x: x + sw - width - margin, y: y + margin },
    "bottom-left": { x: x + margin, y: y + sh - height - margin },
    "bottom-right": { x: x + sw - width - margin, y: y + sh - height - margin }
  };

  return { width, height, ...(positions[corner] || positions["bottom-right"]) };
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 760,
    minWidth: 860,
    minHeight: 620,
    backgroundColor: "#07111f",
    title: "Lumen",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(path.join(paths.rendererDir, "index.html"), { query: { view: "main" } });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("close", (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (currentMode !== "widget") showWidget();
    }
  });
}

function createWidgetWindow() {
  widgetWindow = new BrowserWindow({
    ...getWidgetBounds(),
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  widgetWindow.setAlwaysOnTop(true, "screen-saver");
  widgetWindow.loadFile(path.join(paths.rendererDir, "index.html"), { query: { view: "widget" } });
  widgetWindow.webContents.on("context-menu", () => {
    Menu.buildFromTemplate([
      { label: "Abrir Lumen", click: showMain },
      { label: "Activar/Desactivar voz", click: () => sendToRenderers("lumen:shortcut", "toggle-voice") },
      { label: "Tomar captura", click: () => runMessage("toma una captura de pantalla") },
      { label: "Ocultar widget", click: () => widgetWindow.hide() },
      { type: "separator" },
      { label: "Salir", click: () => { app.isQuitting = true; app.quit(); } }
    ]).popup({ window: widgetWindow });
  });
}

function showMain() {
  currentMode = "main";
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.setIgnoreMouseEvents(false);
    widgetWindow.hide();
  }
  if (!mainWindow || mainWindow.isDestroyed()) createMainWindow();
  mainWindow.show();
  mainWindow.focus();
  sendToRenderers("lumen:mode", "main");
}

function showWidget() {
  currentMode = "widget";
  if (!widgetWindow || widgetWindow.isDestroyed()) createWidgetWindow();
  widgetWindow.setBounds(getWidgetBounds());
  widgetWindow.showInactive();
  widgetWindow.setAlwaysOnTop(true, "screen-saver");
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide();
  sendToRenderers("lumen:mode", "widget");
}

function toggleMain() {
  if (mainWindow && mainWindow.isVisible()) {
    showWidget();
  } else {
    showMain();
  }
}

async function runMessage(text, options = {}) {
  const result = await handleUserMessage(text, {
    setStatus,
    setMode: async (mode) => (mode === "widget" ? showWidget() : showMain()),
    confirmAction: (action) => confirmAction(mainWindow || widgetWindow, action)
  });
  if (options.broadcast !== false) {
    sendToRenderers("lumen:message", { role: "assistant", content: result.message, result });
  }
  return result;
}

function createTray() {
  tray = new Tray(trayIcon());
  tray.setToolTip("Lumen");
  const menu = Menu.buildFromTemplate([
    { label: "Abrir Lumen", click: showMain },
    { label: "Mostrar/Ocultar Widget", click: () => (widgetWindow && widgetWindow.isVisible() ? widgetWindow.hide() : showWidget()) },
    { label: "Activar Micrófono", click: () => sendToRenderers("lumen:shortcut", "microphone") },
    { label: "Tomar Captura", click: () => runMessage("toma una captura de pantalla") },
    { label: "Configuración", click: () => { showMain(); sendToRenderers("lumen:shortcut", "settings"); } },
    { type: "separator" },
    { label: "Salir", click: () => { app.isQuitting = true; app.quit(); } }
  ]);
  tray.setContextMenu(menu);
  tray.on("click", showMain);
}

function registerShortcuts() {
  globalShortcut.register("CommandOrControl+Shift+L", toggleMain);
  globalShortcut.register("CommandOrControl+Shift+M", () => sendToRenderers("lumen:shortcut", "microphone"));
  globalShortcut.register("CommandOrControl+Shift+S", () => runMessage("toma una captura de pantalla"));
  globalShortcut.register("CommandOrControl+Shift+W", () => (currentMode === "widget" ? showMain() : showWidget()));
}

function registerIpc() {
  ipcMain.handle("lumen:send-message", async (_event, text) => runMessage(text, { broadcast: false }));
  ipcMain.handle("lumen:run-command", async (_event, text) => runMessage(text, { broadcast: false }));
  ipcMain.handle("lumen:set-mode", async (_event, mode) => {
    mode === "widget" ? showWidget() : showMain();
    return { ok: true, mode: currentMode };
  });
  ipcMain.handle("lumen:get-settings", async () => ({
    memory: readMemory(),
    history: readHistory(),
    status: currentStatus,
    apiConfigured: Boolean(config.ai.apiKey && config.ai.apiKey !== "put_your_key_here"),
    model: config.ai.model
  }));
  ipcMain.handle("lumen:update-settings", async (_event, partial) => {
    const next = updateMemory(partial || {});
    sendToRenderers("lumen:settings-changed", next);
    if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.setBounds(getWidgetBounds());
    return next;
  });
  ipcMain.handle("lumen:list-notes", async () => listNotes());
  ipcMain.handle("lumen:open-folder", async (_event, folder) => {
    if (folder === "screenshots") return openScreenshotsFolder();
    if (folder === "notes") return openNotesFolder();
    return { ok: false, message: "Solo puedo abrir carpetas internas conocidas." };
  });
  ipcMain.handle("lumen:confirm-action", async (_event, action) => confirmAction(mainWindow || widgetWindow, action));
  ipcMain.handle("lumen:clear-chat", async () => {
    clearHistory();
    return { ok: true };
  });
  ipcMain.on("lumen:widget-passthrough", (_event, enabled) => {
    if (!widgetWindow || widgetWindow.isDestroyed()) return;
    widgetWindow.setIgnoreMouseEvents(Boolean(enabled), { forward: true });
  });
  ipcMain.on("lumen:log-renderer-error", (_event, payload) => {
    logAction({ source: "renderer", ok: false, error: payload });
  });
}

app.whenReady().then(() => {
  ensureDataDirs();
  Menu.setApplicationMenu(null);
  createMainWindow();
  createWidgetWindow();
  createTray();
  registerIpc();
  registerShortcuts();
  setStatus("Esperando");
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  showMain();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {});
