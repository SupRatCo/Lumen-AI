const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..", "..");
const dataDir = path.join(rootDir, "data");

const paths = {
  rootDir,
  rendererDir: path.join(rootDir, "renderer"),
  dataDir,
  notesDir: path.join(dataDir, "notes"),
  screenshotsDir: path.join(dataDir, "screenshots"),
  logsDir: path.join(dataDir, "logs"),
  memoryDir: path.join(dataDir, "memory"),
  envFile: path.join(rootDir, ".env")
};

function ensureDataDirs() {
  for (const key of ["dataDir", "notesDir", "screenshotsDir", "logsDir", "memoryDir"]) {
    fs.mkdirSync(paths[key], { recursive: true });
  }
}

module.exports = { paths, ensureDataDirs };
