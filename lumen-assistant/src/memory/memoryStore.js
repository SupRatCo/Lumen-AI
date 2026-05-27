const fs = require("fs");
const path = require("path");
const { paths, ensureDataDirs } = require("../utils/paths");

const memoryFile = path.join(paths.memoryDir, "memory.json");

const defaults = {
  userName: "Jhon",
  assistantName: "Lumen",
  favoriteBrowser: "default",
  spotifyMode: "web",
  voiceEnabled: true,
  theme: "dark",
  ttsVolume: 0.85,
  ttsRate: 1,
  widgetOpacity: 0.92,
  widgetCorner: "bottom-right",
  logsEnabled: true,
  discord: {
    servers: {}
  }
};

function readMemory() {
  ensureDataDirs();
  if (!fs.existsSync(memoryFile)) {
    writeMemory(defaults);
    return { ...defaults };
  }
  try {
    return { ...defaults, ...JSON.parse(fs.readFileSync(memoryFile, "utf8")) };
  } catch {
    writeMemory(defaults);
    return { ...defaults };
  }
}

function writeMemory(nextMemory) {
  ensureDataDirs();
  fs.writeFileSync(memoryFile, JSON.stringify(nextMemory, null, 2), "utf8");
  return nextMemory;
}

function updateMemory(partial) {
  const current = readMemory();
  const next = {
    ...current,
    ...partial,
    discord: {
      ...current.discord,
      ...(partial.discord || {}),
      servers: {
        ...(current.discord && current.discord.servers ? current.discord.servers : {}),
        ...(partial.discord && partial.discord.servers ? partial.discord.servers : {})
      }
    }
  };
  return writeMemory(next);
}

module.exports = { readMemory, writeMemory, updateMemory, defaults };
