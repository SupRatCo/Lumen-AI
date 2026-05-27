const path = require("path");
const screenshot = require("screenshot-desktop");
const { shell } = require("electron");
const { paths, ensureDataDirs } = require("../utils/paths");
const { timestampForFile } = require("../utils/validators");

async function takeScreenshot() {
  ensureDataDirs();
  const filePath = path.join(paths.screenshotsDir, `screenshot-${timestampForFile()}.png`);
  try {
    await screenshot({ filename: filePath });
    return { ok: true, message: "Listo, tomé la captura y la guardé.", data: { filePath } };
  } catch (error) {
    return { ok: false, message: "No pude tomar la captura de pantalla.", error: error.message };
  }
}

async function openScreenshotsFolder() {
  ensureDataDirs();
  await shell.openPath(paths.screenshotsDir);
  return { ok: true, message: "Abrí la carpeta de capturas.", data: { folder: paths.screenshotsDir } };
}

module.exports = { takeScreenshot, openScreenshotsFolder };
