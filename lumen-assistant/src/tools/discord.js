const { shell } = require("electron");
const { openApp } = require("./apps");
const { normalizeText } = require("../utils/validators");

async function openDiscord(settings = {}, serverName = "") {
  const cleanServer = String(serverName || "").trim();
  if (!cleanServer) return openApp("discord");

  const servers = settings.discord && settings.discord.servers ? settings.discord.servers : {};
  const matchKey = Object.keys(servers).find((name) => {
    return normalizeText(name) === normalizeText(cleanServer) && String(servers[name] || "").trim();
  });

  if (!matchKey) {
    await openApp("discord");
    return {
      ok: false,
      message: `Puedo abrir Discord, pero para ir directamente al servidor ${cleanServer} necesito que configures su enlace o ID de canal.`
    };
  }

  try {
    await shell.openExternal(servers[matchKey]);
    return { ok: true, message: `Abriendo Discord en ${matchKey}.` };
  } catch (error) {
    return { ok: false, message: `No pude abrir el enlace guardado de ${matchKey}.`, error: error.message };
  }
}

module.exports = { openDiscord };
