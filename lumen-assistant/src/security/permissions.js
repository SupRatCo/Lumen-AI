const SAFE_ACTIONS = new Set([
  "chat",
  "datetime_now",
  "open_app",
  "open_url",
  "search_youtube",
  "spotify_search",
  "discord_open",
  "take_screenshot",
  "create_note",
  "list_notes",
  "open_notes_folder",
  "open_screenshots_folder",
  "switch_mode"
]);

const SENSITIVE_ACTIONS = new Set([
  "create_file",
  "read_text_file",
  "move_file",
  "rename_file",
  "delete_file",
  "run_safe_command",
  "open_unknown_url",
  "send_online_data",
  "control_mouse",
  "control_keyboard"
]);

const BLOCKED_ACTIONS = new Set([
  "format_disk",
  "disable_antivirus",
  "steal_passwords",
  "read_saved_passwords",
  "install_malware",
  "run_unknown_script",
  "mass_delete",
  "delete_system_folder"
]);

const blockedPatterns = [
  /\bformat\b/i,
  /\bdel\s+\/s\b/i,
  /\brm\s+-rf\b/i,
  /\bshutdown\b/i,
  /\breg\s+delete\b/i,
  /\bdesactivar\s+antivirus\b/i,
  /\bcontrase(n|ñ)as?\b.*\b(guardadas?|robar|leer)\b/i
];

function classifyAction(intent, rawText = "") {
  if (BLOCKED_ACTIONS.has(intent) || blockedPatterns.some((pattern) => pattern.test(rawText))) {
    return { risk: "blocked", needsConfirmation: false };
  }
  if (SENSITIVE_ACTIONS.has(intent)) {
    return { risk: "sensitive", needsConfirmation: true };
  }
  if (SAFE_ACTIONS.has(intent)) {
    return { risk: "safe", needsConfirmation: false };
  }
  return { risk: "sensitive", needsConfirmation: true };
}

function blockedMessage() {
  return "No puedo ayudar con esa acción porque podría dañar el sistema o comprometer datos privados.";
}

module.exports = { classifyAction, blockedMessage, SAFE_ACTIONS, SENSITIVE_ACTIONS, BLOCKED_ACTIONS };
