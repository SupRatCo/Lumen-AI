const { normalizeText, isHttpUrl } = require("../utils/validators");

const appAliases = {
  "bloc de notas": "notepad",
  "notas": "notepad",
  "notepad": "notepad",
  "quiero escribir algo": "notepad",
  "calculadora": "calc",
  "calculator": "calc",
  "calc": "calc",
  "explorador": "explorer",
  "explorador de archivos": "explorer",
  "archivos": "explorer",
  "cmd": "cmd",
  "simbolo del sistema": "cmd",
  "powershell": "powershell",
  "discord": "discord",
  "spotify": "spotify",
  "chrome": "chrome",
  "edge": "edge",
  "vscode": "code",
  "visual studio code": "code",
  "paint": "mspaint"
};

const urlAliases = {
  pinterest: "https://www.pinterest.com/",
  youtube: "https://www.youtube.com/",
  google: "https://www.google.com/",
  github: "https://github.com/",
  chatgpt: "https://chatgpt.com/",
  "spotify web": "https://open.spotify.com/",
  "discord web": "https://discord.com/app"
};

function base(intent, payload = {}) {
  return { intent, payload };
}

function stripWakeWords(text) {
  return text.replace(/^\s*(hey\s+lumen|oye\s+lumen|lumen)[,:\s]*/i, "").trim();
}

function extractAfter(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) return match[1].trim();
  }
  return "";
}

function routeIntent(input) {
  const original = String(input || "").trim();
  const text = stripWakeWords(original);
  const normalized = normalizeText(text);

  if (!text) return base("chat", { text });
  if (/^(hola|buenas|hey)\b/.test(normalized)) return base("chat", { text });
  if (/que puedes hacer|comandos|ayuda/.test(normalized)) return base("help");

  if (/modo widget|cambia a widget|pas(a|ar) a widget|widget flotante/.test(normalized)) {
    return base("switch_mode", { mode: "widget" });
  }
  if (/ventana completa|vuelve a ventana|abre lumen|modo ventana/.test(normalized)) {
    return base("switch_mode", { mode: "main" });
  }

  if (/fecha|hora exacta|que hora es|dime la hora/.test(normalized)) {
    return base("datetime_now");
  }

  if (/captura|screenshot|pantallazo/.test(normalized)) {
    if (/carpeta|abre/.test(normalized)) return base("open_screenshots_folder");
    return base("take_screenshot");
  }

  if (/muestrame mis notas|mostrar notas|lista mis notas|listar notas/.test(normalized)) {
    return base("list_notes");
  }
  if (/abre.*carpeta.*notas|abre.*notas/.test(normalized) && /carpeta/.test(normalized)) {
    return base("open_notes_folder");
  }
  const noteText = extractAfter(text, [
    /(?:crea|crear|guarda|guardar)\s+una\s+nota\s+(?:que\s+diga|con|:)?\s*(.+)$/i,
    /nota\s*:\s*(.+)$/i
  ]);
  if (noteText) return base("create_note", { text: noteText });

  const youtubeQuery = extractAfter(text, [
    /busca(?:me)?(?:\s+tutoriales\s+de)?\s+(.+?)\s+en\s+youtube/i,
    /busca\s+en\s+youtube\s+(.+)/i,
    /pon\s+videos?\s+sobre\s+(.+)/i,
    /quiero\s+ver\s+videos?\s+de\s+(.+)/i
  ]);
  if (youtubeQuery) {
    const query = /busca(?:me)?\s+tutoriales\s+de/i.test(text) ? `tutoriales de ${youtubeQuery}` : youtubeQuery;
    return base("search_youtube", { query });
  }

  const spotifyQuery = extractAfter(text, [
    /(?:pon|busca|reproduce)\s+(.+?)\s+en\s+spotify/i,
    /reproduce\s+(.+)$/i
  ]);
  if (spotifyQuery && !/youtube/i.test(text)) return base("spotify_search", { query: spotifyQuery });

  const discordServer = extractAfter(text, [
    /abre\s+discord\s+y\s+(?:ve|ir|anda)\s+al\s+servidor\s+(.+)/i,
    /discord\s+.*servidor\s+(.+)/i
  ]);
  if (discordServer) return base("discord_open", { serverName: discordServer });
  if (/abre\s+discord|abrir\s+discord/.test(normalized)) return base("discord_open", {});

  for (const [alias, url] of Object.entries(urlAliases)) {
    if (new RegExp(`\\babre\\s+(el\\s+|la\\s+)?${normalizeText(alias)}\\b`).test(normalized)) {
      return base("open_url", { name: alias, url });
    }
  }
  if (/^abre\s+https?:\/\//i.test(text)) {
    const url = text.replace(/^abre\s+/i, "").trim();
    return base(isHttpUrl(url) ? "open_url" : "open_unknown_url", { url });
  }

  for (const [alias, app] of Object.entries(appAliases)) {
    const safeAlias = normalizeText(alias).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const appPattern = new RegExp(`\\b(abr(e|ir|ime)|abre)\\s+(el\\s+|la\\s+)?${safeAlias}\\b`);
    if (appPattern.test(normalized)) {
      return base("open_app", { app, label: alias });
    }
  }

  return base("chat", { text });
}

module.exports = { routeIntent, appAliases, urlAliases };
