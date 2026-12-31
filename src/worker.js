import {
  VERSION,
  COMBINED_MANIFEST,
  CORS_HEADERS
} from "./config.js";

import {
  getAddons,
  getSubtitleAddons,
  fetchAddonWithFallback,
  fetchSubSenseSubtitles
} from "./providers/index.js";

import {
  removeDuplicateStreams,
  removeDuplicateSubtitles
} from "./filters/duplicate.js";

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: CORS_HEADERS
      });
    }

    if (request.method !== "GET") {
      return jsonResponse({ error: "Method Not Allowed" }, 405);
    }

    if (path === "/" || path === "/manifest.json") {
      return jsonResponse(COMBINED_MANIFEST);
    }

    if (path === "/health") {
      const addons = getAddons(env);
      const subtitleAddons = getSubtitleAddons(env);

      return jsonResponse({
        status: "ok",
        version: VERSION,
        addonCount: addons.length,
        subtitleAddonCount: subtitleAddons.length,
        subtitleProviders: subtitleAddons.map(addon => addon.name)
      });
    }

    if (path.startsWith("/subtitles/")) {
      const subtitleAddons = getSubtitleAddons(env);

      const results = await Promise.all(
        subtitleAddons.map(addon =>
          fetchSubSenseSubtitles(addon, path + url.search)
        )
      );

      return jsonResponse({
        subtitles: removeDuplicateSubtitles(results.flat())
      });
    }

    if (path.startsWith("/stream/")) {
      const addons = getAddons(env);

      const results = await Promise.all(
        addons.map(addon =>
          fetchAddonWithFallback(addon, path + url.search)
        )
      );

      return jsonResponse({
        streams: removeDuplicateStreams(results.flat())
      });
    }

    return jsonResponse({ error: "Not Found" }, 404);
  }
};
