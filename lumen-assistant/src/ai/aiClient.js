const OpenAI = require("openai");
const { LUMEN_SYSTEM_PROMPT } = require("./systemPrompt");

function hasOpenAIKey() {
  return Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() && process.env.OPENAI_API_KEY !== "put_your_key_here");
}

function createClient() {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

async function askLumen(message, history = []) {
  if (!hasOpenAIKey()) {
    return {
      ok: false,
      source: "local",
      text: "No tengo una API key de OpenAI configurada. Agrega OPENAI_API_KEY en el archivo .env para activar el chat con IA."
    };
  }

  try {
    const recentHistory = Array.isArray(history) ? history.slice(-12) : [];
    const formattedHistory = recentHistory
      .filter((msg) => msg && msg.content)
      .map((msg) => {
        const role = msg.role === "user" ? "Usuario" : "Lumen";
        return `${role}: ${msg.content}`;
      })
      .join("\n");

    const response = await createClient().responses.create({
      model: process.env.AI_MODEL || "gpt-5.5",
      instructions: LUMEN_SYSTEM_PROMPT,
      input: `
Historial reciente:
${formattedHistory || "Sin historial reciente."}

Mensaje actual del usuario:
${message}
      `.trim()
    });

    return {
      ok: true,
      source: "openai",
      text: response.output_text || "No recibí una respuesta válida del modelo."
    };
  } catch (error) {
    console.error("[OpenAI Error]", error);

    return {
      ok: false,
      source: "openai",
      text: "Tuve un problema conectándome con OpenAI. Revisa tu API key, tu conexión a internet o la consola del proyecto."
    };
  }
}

async function askAI(messages = []) {
  const history = Array.isArray(messages) ? messages.slice(0, -1) : [];
  const last = Array.isArray(messages) ? messages[messages.length - 1] : null;
  const response = await askLumen(last && last.content ? last.content : "", history);
  return {
    ok: response.ok,
    source: response.source,
    message: response.text,
    text: response.text
  };
}

module.exports = {
  askLumen,
  hasOpenAIKey,
  askAI,
  isConfigured: hasOpenAIKey
};
