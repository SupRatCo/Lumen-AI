const { spawn } = require("child_process");
const { shell } = require("electron");

const appCommands = {
  notepad: { command: "notepad.exe", label: "el bloc de notas" },
  calc: { command: "calc.exe", label: "la calculadora" },
  explorer: { command: "explorer.exe", label: "el explorador de archivos" },
  cmd: { command: "cmd.exe", label: "cmd" },
  powershell: { command: "powershell.exe", label: "PowerShell" },
  chrome: { command: "chrome.exe", label: "Chrome" },
  edge: { command: "msedge.exe", label: "Edge" },
  code: { command: "code", label: "Visual Studio Code" },
  mspaint: { command: "mspaint.exe", label: "Paint" },
  discord: { protocol: "discord://", fallbackUrl: "https://discord.com/app", label: "Discord" },
  spotify: { protocol: "spotify://", fallbackUrl: "https://open.spotify.com/", label: "Spotify" }
};

async function openApp(app) {
  const target = appCommands[app];
  if (!target) {
    return { ok: false, message: `No tengo registrada esa aplicación todavía: ${app}.` };
  }

  if (target.protocol) {
    try {
      await shell.openExternal(target.protocol);
      return { ok: true, message: `Abriendo ${target.label}.` };
    } catch {
      await shell.openExternal(target.fallbackUrl);
      return { ok: true, message: `No pude abrir la app de ${target.label}, abrí la versión web.` };
    }
  }

  try {
    const child = spawn(target.command, [], { detached: true, stdio: "ignore", shell: false });
    child.unref();
    return { ok: true, message: `Abriendo ${target.label}.` };
  } catch (error) {
    return {
      ok: false,
      message: `No pude abrir ${target.label}. Puede que no esté instalado o no esté en el PATH.`,
      error: error.message
    };
  }
}

module.exports = { openApp, appCommands };
