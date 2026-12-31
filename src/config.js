export const VERSION = "1.8.2";

export function getAddons(env) {
  return [
    { name: "CNCVerse", manifestUrl: env.CNCVERSE_MANIFEST_URL || "" },
    { name: "PenguPlay", manifestUrl: env.PENGU_MANIFEST_URL || "" },
    { name: "PencariMovie", manifestUrl: env.PENCARIMOVIE_MANIFEST_URL || "" }
  ].filter(addon => addon.manifestUrl);
}

export function getSubtitleAddons(env) {
  return [
    { name: "SubSense", manifestUrl: env.SUBSENSE_MANIFEST_URL || "" }
  ].filter(addon => addon.manifestUrl);
}

export const COMBINED_MANIFEST = {
  id: "com.custom.waguri.wrapper",
  version: VERSION,
  name: "Waguri",
  description: "Waguri my bini 😻",
  logo: "https://raw.githubusercontent.com/N4pxyz/Gambar/main/KaorukoWaguri.gif",
  resources: ["stream", "subtitles"],
  types: ["movie", "series", "anime"],
  idPrefixes: ["tt", "tmdb", "kitsu", "anilist"],
  catalogs: []
};

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
};
