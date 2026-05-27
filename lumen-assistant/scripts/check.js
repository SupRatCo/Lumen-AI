const assert = require("assert");
const { routeIntent } = require("../src/ai/intentRouter");
const { getDateTimeNow } = require("../src/tools/datetime");

const cases = [
  ["Abre el bloc de notas", "open_app"],
  ["Abre la calculadora", "open_app"],
  ["Abre Pinterest", "open_url"],
  ["Busca tutoriales de cómo jugar al Catán en YouTube", "search_youtube"],
  ["Pon Charlie's Inferno en Spotify", "spotify_search"],
  ["Abre Discord y ve al servidor Project Side", "discord_open"],
  ["Toma una captura de pantalla", "take_screenshot"],
  ["Crea una nota que diga revisar el proyecto de Lumen", "create_note"],
  ["Muéstrame mis notas", "list_notes"],
  ["Abre la carpeta de capturas", "open_screenshots_folder"],
  ["Cambia a modo widget", "switch_mode"],
  ["Vuelve a ventana completa", "switch_mode"]
];

for (const [input, expected] of cases) {
  const routed = routeIntent(input);
  assert.strictEqual(routed.intent, expected, `${input} => ${routed.intent}, expected ${expected}`);
}

assert.strictEqual(getDateTimeNow().ok, true);
console.log("Lumen checks passed.");
