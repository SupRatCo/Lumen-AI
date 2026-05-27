const { openApp } = require("./apps");
const { openUrl } = require("./browser");

async function openSpotify() {
  return openApp("spotify");
}

async function searchSpotify(query) {
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery) return openSpotify();
  const url = `https://open.spotify.com/search/${encodeURIComponent(cleanQuery)}`;
  const result = await openUrl(url, "Spotify con esa búsqueda");
  return {
    ...result,
    message: result.ok ? `Voy a abrir Spotify con la búsqueda de ${cleanQuery}.` : result.message
  };
}

module.exports = { openSpotify, searchSpotify };
