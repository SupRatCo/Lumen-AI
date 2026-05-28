const { routeIntent } = require("./intentRouter");
const { askAI, isConfigured } = require("./aiClient");
const { classifyAction, blockedMessage } = require("../security/permissions");
const { logAction } = require("../security/actionLog");
const { readHistory, addHistoryMessage } = require("../memory/historyStore");
const { readMemory } = require("../memory/memoryStore");
const { openApp } = require("../tools/apps");
const { openUrl } = require("../tools/browser");
const { searchYouTube } = require("../tools/youtube");
const { searchSpotify, openSpotify } = require("../tools/spotify");
const { openDiscord } = require("../tools/discord");
const { takeScreenshot, openScreenshotsFolder } = require("../tools/screenshots");
const { getDateTimeNow } = require("../tools/datetime");
const { createNote, listNotes, openNotesFolder } = require("../tools/notes");

function helpMessage() {
  return [
    "Puedo responder preguntas, abrir apps y sitios, buscar en YouTube o Spotify, tomar capturas, decir la fecha y hora, y crear notas rápidas.",
    "También tengo modo widget, voz básica, atajos globales, logs y confirmaciones para acciones delicadas."
  ].join(" ");
}

function fallbackChat(text) {
  const clean = String(text || "").trim();
  if (/^hola\b/i.test(clean)) return "Hola, soy Lumen. Estoy listo para ayudarte.";
  if (!isConfigured()) {
    return "Puedo ejecutar comandos locales, pero para responder preguntas generales con IA necesitas configurar OPENAI_API_KEY en .env.";
  }
  return "";
}

async function executeIntent(routed, context = {}) {
  const settings = readMemory();
  switch (routed.intent) {
    case "help":
      return { ok: true, message: helpMessage() };
    case "open_app":
      return openApp(routed.payload.app);
    case "open_url":
      return openUrl(routed.payload.url, routed.payload.name || "esa página");
    case "search_youtube":
      return searchYouTube(routed.payload.query);
    case "spotify_search":
      return routed.payload.query ? searchSpotify(routed.payload.query) : openSpotify();
    case "discord_open":
      return openDiscord(settings, routed.payload.serverName);
    case "take_screenshot":
      return takeScreenshot();
    case "open_screenshots_folder":
      return openScreenshotsFolder();
    case "datetime_now":
      return getDateTimeNow();
    case "create_note":
      return createNote(routed.payload.text);
    case "list_notes":
      return listNotes();
    case "open_notes_folder":
      return openNotesFolder();
    case "switch_mode":
      if (context.setMode) await context.setMode(routed.payload.mode);
      return {
        ok: true,
        message: routed.payload.mode === "widget" ? "Cambié a modo widget." : "Volví a la ventana completa.",
        data: { mode: routed.payload.mode }
      };
    case "chat": {
      const fallback = fallbackChat(routed.payload.text);
      if (fallback) return { ok: true, message: fallback };
      let history = Array.isArray(context.history)
        ? context.history.filter((message) => message.role === "user" || message.role === "assistant").slice(-12)
        : readHistory()
          .filter((message) => message.role === "user" || message.role === "assistant")
          .slice(-12);
      const lastHistoryItem = history[history.length - 1];
      if (lastHistoryItem && lastHistoryItem.role === "user" && lastHistoryItem.content === routed.payload.text) {
        history = history.slice(0, -1);
      }
      return askAI([...history, { role: "user", content: routed.payload.text }]);
    }
    default:
      return { ok: false, message: "Todavía no sé ejecutar ese tipo de acción." };
  }
}

async function handleUserMessage(text, context = {}) {
  const userText = String(text || "").trim();
  const routed = routeIntent(userText);
  const classification = classifyAction(routed.intent, userText);
  const startedAt = new Date().toISOString();

  addHistoryMessage("user", userText, { intent: routed.intent });

  if (context.setStatus) context.setStatus("Pensando");

  if (classification.risk === "blocked") {
    const message = blockedMessage();
    addHistoryMessage("assistant", message, { intent: routed.intent, risk: "blocked" });
    logAction({ userText, intent: routed.intent, risk: "blocked", ok: false, result: message, startedAt });
    return { intent: routed, ok: false, message, risk: "blocked" };
  }

  if (classification.needsConfirmation) {
    const allowed = context.confirmAction ? await context.confirmAction(routed) : false;
    if (!allowed) {
      const message = "Cancelé la acción. No hice ningún cambio.";
      addHistoryMessage("assistant", message, { intent: routed.intent, cancelled: true });
      logAction({ userText, intent: routed.intent, risk: "sensitive", ok: false, cancelled: true, startedAt });
      return { intent: routed, ok: false, message, cancelled: true };
    }
  }

  if (context.setStatus) context.setStatus(routed.intent === "chat" ? "Pensando" : "Ejecutando acción");
  const result = await executeIntent(routed, context);
  if (context.setStatus) context.setStatus(result.ok ? "Esperando" : "Error");

  addHistoryMessage("assistant", result.message, {
    intent: routed.intent,
    ok: result.ok,
    risk: classification.risk
  });

  logAction({
    userText,
    intent: routed.intent,
    payload: routed.payload,
    risk: classification.risk,
    requiredConfirmation: classification.needsConfirmation,
    ok: result.ok,
    result: result.message,
    error: result.error || "",
    startedAt
  });

  return { intent: routed, risk: classification.risk, ...result };
}

module.exports = { handleUserMessage, executeIntent, helpMessage };
