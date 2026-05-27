const speechToTextInfo = {
  provider: "Web Speech API",
  status: "renderer-only",
  note: "Electron no garantiza reconocimiento de voz en todos los equipos. El renderer usa Web Speech API si está disponible y este módulo queda listo para reemplazar por Whisper."
};

module.exports = { speechToTextInfo };
