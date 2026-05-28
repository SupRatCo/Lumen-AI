require("dotenv").config();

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
let isQuitting = false;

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
  if (mainWindow && !mainWindow.isDestroyed()) return mainWindow;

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
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.showInactive();
    }
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  return mainWindow;
}

function createWidgetWindow() {
  if (widgetWindow && !widgetWindow.isDestroyed()) return widgetWindow;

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
  widgetWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      widgetWindow.hide();
    }
  });
  widgetWindow.on("closed", () => {
    widgetWindow = null;
  });
  widgetWindow.webContents.on("context-menu", () => {
    Menu.buildFromTemplate([
      { label: "Abrir Lumen", click: showMainWindow },
      { label: "Activar/Desactivar voz", click: () => sendToRenderers("lumen:shortcut", "toggle-voice") },
      { label: "Tomar captura", click: () => runMessage("toma una captura de pantalla") },
      { label: "Ocultar widget", click: () => widgetWindow.hide() },
      { type: "separator" },
      { label: "Salir", click: quitLumen }
    ]).popup({ window: widgetWindow });
  });

  return widgetWindow;
}

function showMainWindow() {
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

function switchToWidget() {
  currentMode = "widget";
  if (!widgetWindow || widgetWindow.isDestroyed()) createWidgetWindow();
  widgetWindow.setBounds(getWidgetBounds());
  widgetWindow.showInactive();
  widgetWindow.setAlwaysOnTop(true, "screen-saver");
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide();
  sendToRenderers("lumen:mode", "widget");
}

function hideMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide();
}

function hideAllWindows() {
  hideMainWindow();
  if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.hide();
}

function quitLumen() {
  isQuitting = true;
  app.quit();
}

function toggleMain() {
  if (mainWindow && mainWindow.isVisible()) {
    switchToWidget();
  } else {
    showMainWindow();
  }
}

async function runMessage(text, options = {}) {
  const result = await handleUserMessage(text, {
    history: options.history,
    setStatus,
    setMode: async (mode) => (mode === "widget" ? switchToWidget() : showMainWindow()),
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
    { label: "Abrir Lumen", click: showMainWindow },
    { label: "Mostrar widget", click: switchToWidget },
    { label: "Ocultar Lumen", click: hideAllWindows },
    { label: "Activar Micrófono", click: () => sendToRenderers("lumen:shortcut", "microphone") },
    { label: "Tomar Captura", click: () => runMessage("toma una captura de pantalla") },
    { label: "Configuración", click: () => { showMainWindow(); sendToRenderers("lumen:shortcut", "settings"); } },
    { type: "separator" },
    { label: "Salir", click: quitLumen }
  ]);
  tray.setContextMenu(menu);
  tray.on("click", showMainWindow);
}

function registerShortcuts() {
  globalShortcut.register("CommandOrControl+Shift+L", toggleMain);
  globalShortcut.register("Control+Shift+L", toggleMain);
  globalShortcut.register("CommandOrControl+Shift+M", () => sendToRenderers("lumen:shortcut", "microphone"));
  globalShortcut.register("CommandOrControl+Shift+S", () => runMessage("toma una captura de pantalla"));
  globalShortcut.register("CommandOrControl+Shift+W", () => (currentMode === "widget" ? showMainWindow() : switchToWidget()));
}

function toChatResponse(result) {
  const text = result.message || result.text || "No recibí respuesta.";
  const intent = result.intent && result.intent.intent ? result.intent.intent : "chat";
  return {
    ok: Boolean(result.ok),
    source: result.source || (intent === "chat" ? "openai" : "local"),
    text,
    message: text,
    intent: result.intent,
    risk: result.risk
  };
}

function registerIpc() {
  ipcMain.handle("lumen:chat", async (_event, payload = {}) => {
    try {
      const message = String(payload.message || "").trim();
      if (!message) {
        return { ok: false, source: "system", text: "No recibí ningún mensaje.", message: "No recibí ningún mensaje." };
      }
      return toChatResponse(await runMessage(message, { broadcast: false, history: payload.history || [] }));
    } catch (error) {
      console.error("[Lumen Chat Error]", error);
      return {
        ok: false,
        source: "system",
        text: "Ocurrió un error procesando tu mensaje.",
        message: "Ocurrió un error procesando tu mensaje."
      };
    }
  });
  ipcMain.handle("lumen:send-message", async (_event, text) => runMessage(text, { broadcast: false }));
  ipcMain.handle("lumen:run-command", async (_event, text) => runMessage(text, { broadcast: false }));
  ipcMain.handle("lumen:set-mode", async (_event, mode) => {
    mode === "widget" ? switchToWidget() : showMainWindow();
    return { ok: true, mode: currentMode };
  });
  ipcMain.handle("lumen:switch-to-widget", async () => {
    switchToWidget();
    return { ok: true };
  });
  ipcMain.handle("lumen:show-main-window", async () => {
    showMainWindow();
    return { ok: true };
  });
  ipcMain.handle("lumen:hide-main-window", async () => {
    hideMainWindow();
    return { ok: true };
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
  showMainWindow();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (isQuitting) app.quit();
});
