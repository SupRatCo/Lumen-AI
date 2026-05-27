const fs = require("fs");
const path = require("path");
const { paths, ensureDataDirs } = require("./paths");

function writeLog(fileName, entry) {
  ensureDataDirs();
  const line = JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n";
  fs.appendFileSync(path.join(paths.logsDir, fileName), line, "utf8");
}

function info(message, meta = {}) {
  writeLog("app.log", { level: "info", message, meta });
}

function error(message, meta = {}) {
  writeLog("app.log", { level: "error", message, meta });
}

module.exports = { info, error, writeLog };
