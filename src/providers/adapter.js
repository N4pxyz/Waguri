// Upstream request adapters. Provider sources remain combined in one Waguri addon.
import { isAllowedStream } from "../filters/spam.js";
import { formatStreamCustom } from "../utils/formatter.js";

const REQUEST_TIMEOUT_MS = 12000;
const STREAM_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Stremio";

function getBaseUrl(manifestUrl) {
  return manifestUrl
    .replace(/\/manifest\.json\/?$/, "")
    .replace(/\/+$/, "");
}

async function fetchJson(addon, path, userAgent = STREAM_USER_AGENT) {
  let timeoutId;

  try {
    const targetUrl = `${getBaseUrl(addon.manifestUrl)}${path}`;
    const controller = new AbortController();

    timeoutId = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": userAgent,
        "Accept": "application/json"
      }
    });

    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export async function fetchAddonStreams(addon, path) {
  const data = await fetchJson(addon, path);

  if (!data || !Array.isArray(data.streams)) {
    return [];
  }

  return data.streams
    .filter(isAllowedStream)
    .map(stream => formatStreamCustom(stream, addon.name));
}

export async function fetchAddonWithFallback(addon, path) {
  const animeMatch = path.match(/^\/stream\/anime\/(.+)$/i);

  if (animeMatch) {
    const animeStreams = await fetchAddonStreams(addon, path);

    if (animeStreams.length > 0) {
      return animeStreams;
    }

    return fetchAddonStreams(
      addon,
      `/stream/series/${animeMatch[1]}`
    );
  }

  return fetchAddonStreams(addon, path);
}

export async function fetchSubSenseSubtitles(addon, path) {
  const data = await fetchJson(addon, path, "Mozilla/5.0");

  if (!data || !Array.isArray(data.subtitles)) {
    return [];
  }

  return data.subtitles.filter(
    subtitle =>
      subtitle &&
      typeof subtitle.url === "string" &&
      subtitle.url
  );
}
