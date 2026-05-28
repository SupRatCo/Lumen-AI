import { appendMessage } from "./components/chat.js";
import { renderCommandList } from "./components/commandList.js";
import { renderSettings, collectSettings } from "./components/settings.js";
import { setWidgetStatus } from "./components/widget.js";

const params = new URLSearchParams(window.location.search);
const view = params.get("view") || "main";

const els = {
  mainView: document.querySelector("#mainView"),
  widgetView: document.querySelector("#widgetView"),
  statusText: document.querySelector("#statusText"),
  widgetStatus: document.querySelector("#widgetStatus"),
  chatLog: document.querySelector("#chatLog"),
  chatForm: document.querySelector("#chatForm"),
  chatInput: document.querySelector("#chatInput"),
  micBtn: document.querySelector("#micBtn"),
  voiceBtn: document.querySelector("#voiceBtn"),
  clearBtn: document.querySelector("#clearBtn"),
  widgetBtn: document.querySelector("#widgetBtn"),
  settingsBtn: document.querySelector("#settingsBtn"),
  settingsPanel: document.querySelector("#settingsPanel"),
  commandList: document.querySelector("#commandList"),
  apiState: document.querySelector("#apiState"),
  voiceState: document.querySelector("#voiceState"),
  widgetOrb: document.querySelector("#widgetOrb")
};

const state = {
  status: "Esperando",
  memory: {},
  apiConfigured: false,
  voices: [],
  selectedVoice: "",
  voiceEnabled: true,
  recognizing: false,
  recognition: null,
  history: []
};

function applyViewMode(mode) {
  const isWidget = mode === "widget";
  document.body.classList.toggle("is-widget", isWidget);
  els.mainView.classList.toggle("hidden", isWidget);
  els.widgetView.classList.toggle("hidden", !isWidget);
}

function setStatus(status) {
  state.status = status || "Esperando";
  if (els.statusText) els.statusText.textContent = state.status;
  setWidgetStatus(state.status);
}

function setVoiceUi() {
  els.voiceState.textContent = state.voiceEnabled ? "Voz activa" : "Voz apagada";
  els.voiceBtn.textContent = state.voiceEnabled ? "Voz" : "Silencio";
}

function applyMemory(memory) {
  state.memory = memory || {};
  state.voiceEnabled = state.memory.voiceEnabled !== false;
  document.documentElement.style.setProperty("--widget-opacity", String(state.memory.widgetOpacity ?? 0.92));
  document.body.dataset.theme = state.memory.theme || "dark";
  setVoiceUi();
}

function populateVoices() {
  state.voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  const select = document.querySelector("#settingVoice");
  if (!select) return;
  select.innerHTML = "";
  for (const voice of state.voices) {
    const option = document.createElement("option");
    option.value = voice.name;
    option.textContent = `${voice.name} (${voice.lang})`;
    select.appendChild(option);
  }
  if (state.memory.voiceName) select.value = state.memory.voiceName;
}

function speak(text) {
  if (!state.voiceEnabled || !window.speechSynthesis) return;
  const clean = String(text || "").trim();
  if (!clean || clean.length > 700) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  const voiceName = state.memory.voiceName || state.selectedVoice;
  const voice = state.voices.find((item) => item.name === voiceName);
  if (voice) utterance.voice = voice;
  utterance.volume = Number(state.memory.ttsVolume ?? 0.85);
  utterance.rate = Number(state.memory.ttsRate ?? 1);
  utterance.lang = "es-UY";
  window.speechSynthesis.speak(utterance);
}

async function sendCommand(text, options = {}) {
  const clean = String(text || "").trim();
  if (!clean) return;
  if (!options.silentUser) appendMessage(els.chatLog, "user", clean);
  setStatus("Pensando");
  els.chatInput.value = "";
  state.history.push({ role: "user", content: clean });
  state.history = state.history.slice(-20);
  const thinkingElement = appendMessage(els.chatLog, "assistant", "Pensando...");
  const thinkingBody = thinkingElement.querySelector(".message-body");

  try {
    const result = await window.lumenAPI.chat(clean, state.history);
    const reply = result.text || result.message || "No recibí respuesta.";
    thinkingBody.textContent = reply;
    state.history.push({ role: "assistant", content: reply });
    state.history = state.history.slice(-20);
    speak(reply);
    setStatus(result.ok ? "Esperando" : "Error");
  } catch (error) {
    const message = "Tuve un problema procesando ese comando.";
    thinkingBody.textContent = message;
    window.lumen.logRendererError(error.message);
    setStatus("Error");
  }
}

function configureSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    els.micBtn.title = "Micrófono no disponible en este entorno";
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = "es-UY";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.onstart = () => {
    state.recognizing = true;
    setStatus("Escuchando");
    els.micBtn.classList.add("active");
  };
  recognition.onerror = () => {
    state.recognizing = false;
    setStatus("Error");
    els.micBtn.classList.remove("active");
  };
  recognition.onend = () => {
    state.recognizing = false;
    els.micBtn.classList.remove("active");
    if (state.status === "Escuchando") setStatus("Esperando");
  };
  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join(" ")
      .trim();
    els.chatInput.value = transcript;
    document.querySelector("#widgetLine").textContent = transcript || "Escuchando";
    if (event.results[event.results.length - 1].isFinal) sendCommand(transcript);
  };
  state.recognition = recognition;
}

function toggleMic() {
  if (!state.recognition) {
    appendMessage(els.chatLog, "assistant", "El micrófono no está disponible aquí. Dejé el módulo listo para Whisper u otra API.");
    return;
  }
  if (state.recognizing) state.recognition.stop();
  else state.recognition.start();
}

function bindEvents() {
  els.chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sendCommand(els.chatInput.value);
  });

  els.micBtn.addEventListener("click", toggleMic);
  els.voiceBtn.addEventListener("click", () => {
    state.voiceEnabled = !state.voiceEnabled;
    state.memory.voiceEnabled = state.voiceEnabled;
    window.lumen.updateSettings({ voiceEnabled: state.voiceEnabled });
    setVoiceUi();
  });
  els.clearBtn.addEventListener("click", async () => {
    await window.lumen.clearChat();
    els.chatLog.innerHTML = "";
    appendMessage(els.chatLog, "assistant", "Chat limpio. Sigo listo.");
  });
  els.widgetBtn.addEventListener("click", () => window.lumenAPI.switchToWidget());
  els.settingsBtn.addEventListener("click", () => els.settingsPanel.classList.toggle("hidden"));
  els.widgetOrb.addEventListener("click", () => window.lumenAPI.showMainWindow());

  document.addEventListener("click", (event) => {
    const command = event.target && event.target.dataset ? event.target.dataset.command : "";
    if (!command) return;
    els.chatInput.value = command;
    sendCommand(command);
  });

  els.widgetView.addEventListener("mouseenter", () => {
    els.widgetView.classList.add("passthrough");
    window.lumen.setWidgetPassthrough(true);
  });
  els.widgetView.addEventListener("mouseleave", () => {
    els.widgetView.classList.remove("passthrough");
    window.lumen.setWidgetPassthrough(false);
  });

  window.addEventListener("beforeunload", () => window.lumen.setWidgetPassthrough(false));

  window.lumen.on("lumen:status", setStatus);
  window.lumen.on("lumen:message", (message) => {
    appendMessage(els.chatLog, message.role || "assistant", message.content || "");
    speak(message.content || "");
  });
  window.lumen.on("lumen:mode", applyViewMode);
  window.lumen.on("lumen:settings-changed", (memory) => {
    applyMemory(memory);
  });
  window.lumen.on("lumen:shortcut", (shortcut) => {
    if (shortcut === "microphone") toggleMic();
    if (shortcut === "toggle-voice") {
      state.voiceEnabled = !state.voiceEnabled;
      window.lumen.updateSettings({ voiceEnabled: state.voiceEnabled });
      setVoiceUi();
    }
    if (shortcut === "settings") els.settingsPanel.classList.remove("hidden");
  });
}

async function initSettings() {
  const appState = await window.lumen.getSettings();
  applyMemory(appState.memory || {});
  state.apiConfigured = appState.apiConfigured;
  state.selectedVoice = state.memory.voiceName || "";
  setStatus(appState.status || "Esperando");
  els.apiState.textContent = state.apiConfigured ? `IA online: ${appState.model}` : "IA online sin configurar";

  for (const message of appState.history || []) {
    if (message.role === "user" || message.role === "assistant") {
      appendMessage(els.chatLog, message.role, message.content);
      state.history.push({ role: message.role, content: message.content });
    }
  }
  state.history = state.history.slice(-20);
  if (!els.chatLog.children.length) {
    appendMessage(els.chatLog, "assistant", "Hola, soy Lumen. Puedo ayudarte por texto, voz o comandos locales.");
  }

  renderSettings(els.settingsPanel, appState);
  populateVoices();
  const voiceSelect = document.querySelector("#settingVoice");
  if (voiceSelect) {
    voiceSelect.addEventListener("change", () => {
      state.selectedVoice = voiceSelect.value;
    });
  }
  document.querySelector("#saveSettings").addEventListener("click", async () => {
    const partial = collectSettings(els.settingsPanel, document.querySelector("#settingVoice").value);
    const updated = await window.lumen.updateSettings(partial);
    state.memory = updated;
    state.voiceEnabled = updated.voiceEnabled !== false;
    setVoiceUi();
    appendMessage(els.chatLog, "assistant", "Configuración guardada.");
  });
}

renderCommandList(els.commandList);
applyViewMode(view);
bindEvents();
configureSpeechRecognition();
if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = populateVoices;
initSettings().catch((error) => {
  window.lumen.logRendererError(error.message);
  appendMessage(els.chatLog, "assistant", "No pude cargar la configuración inicial.");
});
