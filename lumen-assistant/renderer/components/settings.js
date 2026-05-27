export function renderSettings(container, state) {
  const memory = state.memory || {};
  const discordServers = memory.discord && memory.discord.servers ? memory.discord.servers : {};
  const apiLabel = state.apiConfigured ? `Configurada (${state.model})` : "No configurada";

  container.innerHTML = `
    <section class="panel-block">
      <h2>Configuración</h2>
      <label>Nombre de usuario<input id="settingUserName" value="${escapeHtml(memory.userName || "")}" /></label>
      <label>Tema<select id="settingTheme"><option value="dark">Oscuro</option><option value="contrast">Contraste</option></select></label>
      <label>Voz<select id="settingVoice"></select></label>
      <label>Volumen<input id="settingVolume" type="range" min="0" max="1" step="0.05" value="${memory.ttsVolume ?? 0.85}" /></label>
      <label>Velocidad<input id="settingRate" type="range" min="0.6" max="1.5" step="0.05" value="${memory.ttsRate ?? 1}" /></label>
      <label>Opacidad widget<input id="settingOpacity" type="range" min="0.45" max="1" step="0.05" value="${memory.widgetOpacity ?? 0.92}" /></label>
      <label>Esquina widget<select id="settingCorner">
        <option value="bottom-right">Abajo derecha</option>
        <option value="bottom-left">Abajo izquierda</option>
        <option value="top-right">Arriba derecha</option>
        <option value="top-left">Arriba izquierda</option>
      </select></label>
      <label>Modo Spotify<select id="settingSpotify"><option value="web">Web simple</option><option value="api">API futura</option></select></label>
      <label>API key<input disabled value="${apiLabel}" /></label>
      <label>Discord Project Side<input id="settingProjectSide" placeholder="discord://discord.com/channels/..." value="${escapeHtml(discordServers["Project Side"] || "")}" /></label>
      <div class="settings-actions"><button id="saveSettings" type="button">Guardar</button></div>
    </section>
  `;

  container.querySelector("#settingTheme").value = memory.theme || "dark";
  container.querySelector("#settingCorner").value = memory.widgetCorner || "bottom-right";
  container.querySelector("#settingSpotify").value = memory.spotifyMode || "web";
}

export function collectSettings(container, selectedVoice) {
  return {
    userName: container.querySelector("#settingUserName").value.trim() || "Jhon",
    theme: container.querySelector("#settingTheme").value,
    voiceName: selectedVoice || "",
    ttsVolume: Number(container.querySelector("#settingVolume").value),
    ttsRate: Number(container.querySelector("#settingRate").value),
    widgetOpacity: Number(container.querySelector("#settingOpacity").value),
    widgetCorner: container.querySelector("#settingCorner").value,
    spotifyMode: container.querySelector("#settingSpotify").value,
    discord: {
      servers: {
        "Project Side": container.querySelector("#settingProjectSide").value.trim()
      }
    }
  };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[char]);
}
