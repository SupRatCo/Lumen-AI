const { shell } = require("electron");
const { isHttpUrl } = require("../utils/validators");

async function openUrl(url, name = "esa página") {
  if (!isHttpUrl(url)) {
    return { ok: false, message: "Ese enlace no parece ser una URL web segura." };
  }
  try {
    await shell.openExternal(url);
    return { ok: true, message: `Claro, abriendo ${name}.`, data: { url } };
  } catch (error) {
    return { ok: false, message: `No pude abrir ${name}.`, error: error.message };
  }
}

module.exports = { openUrl };
