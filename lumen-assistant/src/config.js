const dotenv = require("dotenv");
const { paths, ensureDataDirs } = require("./utils/paths");

ensureDataDirs();
dotenv.config({ path: paths.envFile });

const config = {
  ai: {
    apiKey: process.env.OPENAI_API_KEY || "",
    model: process.env.AI_MODEL || "gpt-4.1-mini"
  },
  features: {
    voice: process.env.ENABLE_VOICE !== "false",
    webSearch: process.env.ENABLE_WEB_SEARCH === "true",
    spotify: process.env.ENABLE_SPOTIFY === "true"
  },
  spotify: {
    clientId: process.env.SPOTIFY_CLIENT_ID || "",
    clientSecret: process.env.SPOTIFY_CLIENT_SECRET || "",
    redirectUri: process.env.SPOTIFY_REDIRECT_URI || "http://localhost:3000/callback"
  },
  defaultBrowser: process.env.DEFAULT_BROWSER || "",
  paths
};

module.exports = config;
