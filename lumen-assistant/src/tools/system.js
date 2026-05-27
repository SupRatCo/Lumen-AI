const { openApp } = require("./apps");
const { openUrl } = require("./browser");

const allowedCommands = new Set(["notepad", "calc", "explorer", "mspaint"]);

async function runSafeCommand(command, args = []) {
  if (allowedCommands.has(command)) return openApp(command === "mspaint" ? "mspaint" : command);
  if (command === "start" && args[0]) return openUrl(args[0]);
  return {
    ok: false,
    message: "Ese comando no está permitido en esta versión de Lumen."
  };
}

module.exports = { runSafeCommand };
