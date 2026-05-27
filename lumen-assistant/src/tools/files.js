const fs = require("fs");
const path = require("path");
const { shell } = require("electron");
const { paths, ensureDataDirs } = require("../utils/paths");
const { cleanFileName } = require("../utils/validators");

const allowedRoots = [paths.notesDir, paths.screenshotsDir, paths.memoryDir];

function isAllowed(filePath) {
  const resolved = path.resolve(filePath);
  return allowedRoots.some((root) => resolved.startsWith(path.resolve(root)));
}

async function openFolder(folderPath) {
  const target = folderPath || paths.dataDir;
  if (!isAllowed(target) && path.resolve(target) !== path.resolve(paths.dataDir)) {
    return { ok: false, message: "Por seguridad solo puedo abrir carpetas internas de Lumen en esta versión." };
  }
  ensureDataDirs();
  await shell.openPath(target);
  return { ok: true, message: "Abrí la carpeta solicitada.", data: { folder: target } };
}

function readTextFile(filePath) {
  if (!isAllowed(filePath) || path.extname(filePath).toLowerCase() !== ".txt") {
    return { ok: false, message: "Solo puedo leer archivos .txt dentro de carpetas permitidas de Lumen." };
  }
  return { ok: true, message: fs.readFileSync(filePath, "utf8"), data: { filePath } };
}

function createTextFile(folderPath, fileName, content) {
  if (!isAllowed(folderPath)) {
    return { ok: false, message: "Solo puedo crear archivos dentro de carpetas permitidas de Lumen." };
  }
  const safeName = `${cleanFileName(fileName)}.txt`;
  const filePath = path.join(folderPath, safeName);
  if (fs.existsSync(filePath)) {
    return { ok: false, message: "Ese archivo ya existe. Para sobrescribirlo necesito confirmación explícita." };
  }
  fs.writeFileSync(filePath, String(content || ""), "utf8");
  return { ok: true, message: "Creé el archivo de texto.", data: { filePath } };
}

module.exports = { allowedRoots, isAllowed, openFolder, readTextFile, createTextFile };
