const OpenAI = require("openai");
const config = require("../config");
const { systemPrompt } = require("./systemPrompt");

function isConfigured() {
  return Boolean(config.ai.apiKey && config.ai.apiKey !== "put_your_key_here");
}

async function askAI(messages = []) {
  if (!isConfigured()) {
    return {
      ok: false,
      message: "La IA online no está configurada todavía. Puedes agregar OPENAI_API_KEY en .env; mientras tanto sigo funcionando con comandos locales."
    };
  }

  try {
    const client = new OpenAI({ apiKey: config.ai.apiKey });
    const input = [
      { role: "system", content: systemPrompt },
      ...messages.map((message) => ({ role: message.role, content: message.content }))
    ];

    const response = await client.responses.create({
      model: config.ai.model,
      input
    });

    return {
      ok: true,
      message: response.output_text || "No recibí una respuesta útil del modelo."
    };
  } catch (error) {
    return {
      ok: false,
      message: "No pude conectarme con la IA online. Revisa tu API key o conexión.",
      error: error.message
    };
  }
}

module.exports = { askAI, isConfigured };
