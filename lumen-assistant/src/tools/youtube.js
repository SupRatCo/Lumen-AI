const { openUrl } = require("./browser");

async function searchYouTube(query) {
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery) return { ok: false, message: "Necesito saber qué quieres buscar en YouTube." };
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQuery)}`;
  const result = await openUrl(url, "YouTube con esa búsqueda");
  return { ...result, message: result.ok ? "Listo, abrí YouTube con esa búsqueda." : result.message };
}

module.exports = { searchYouTube };
