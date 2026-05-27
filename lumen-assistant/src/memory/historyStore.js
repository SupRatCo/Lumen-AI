const fs = require("fs");
const path = require("path");
const { paths, ensureDataDirs } = require("../utils/paths");

const historyFile = path.join(paths.memoryDir, "history.json");

function readHistory() {
  ensureDataDirs();
  if (!fs.existsSync(historyFile)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(historyFile, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeHistory(messages) {
  ensureDataDirs();
  fs.writeFileSync(historyFile, JSON.stringify(messages.slice(-100), null, 2), "utf8");
}

function addHistoryMessage(role, content, meta = {}) {
  const messages = readHistory();
  const message = { role, content, meta, at: new Date().toISOString() };
  messages.push(message);
  writeHistory(messages);
  return message;
}

function clearHistory() {
  writeHistory([]);
}

module.exports = { readHistory, writeHistory, addHistoryMessage, clearHistory };
