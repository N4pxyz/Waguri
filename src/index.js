
/*
 * Waguri Worker
 * Version: 1.8.3
 *
 * Cache Optimization
 *
 * Required Cloudflare Secrets:
 * PENGU_MANIFEST_URL
 * CNCVERSE_MANIFEST_URL
 * PENCARIMOVIE_MANIFEST_URL
 * SUBSENSE_MANIFEST_URL
 */

// =========================================================================
// CONFIGURATION
// =========================================================================

const VERSION = "1.8.3";

const CACHE_TTL = {
  manifest: 3600,
  streams: 300,
  subtitles: 900
};

// STREAM ADDONS
function getAddons(env) {
  return [
    {
      name: "CNCVerse",
      manifestUrl: env.CNCVERSE_MANIFEST_URL || ""
    },
    {
      name: "PenguPlay",
      manifestUrl: env.PENGU_MANIFEST_URL || ""
    },
    {
      name: "PencariMovie",
      manifestUrl: env.PENCARIMOVIE_MANIFEST_URL || ""
    }
  ].filter(addon => addon.manifestUrl);
}

// SUBTITLE ADDONS
function getSubtitleAddons(env) {
  return [
    {
      name: "SubSense",
      manifestUrl: env.SUBSENSE_MANIFEST_URL || ""
    }
  ].filter(addon => addon.manifestUrl);
}

// =========================================================================
// CACHE SYSTEM
// =========================================================================

async function withCache(request, ttl, handler) {
  const cache = caches.default;

  const cacheKey = new Request(request.url, {
    method: "GET"
  });

  // 1. CHECK CACHE
  try {
    const cached = await cache.match(cacheKey);

    if (cached) {
      return cached;
    }
  } catch (error) {
    // Continue without cache
  }

  // 2. FETCH FRESH DATA
  const response = await handler();

  // 3. SAVE SUCCESSFUL RESPONSE
  if (response.status === 200) {
    const headers = new Headers(response.headers);

    headers.set(
      "Cache-Control",
      `public, max-age=${ttl}`
    );

    const cacheableResponse = new Response(
      response.body,
      {
        status: response.status,
        statusText: response.statusText,
        headers
      }
    );

    try {
      await cache.put(
        cacheKey,
        cacheableResponse.clone()
      );
    } catch (error) {
      // Cache failure must not break the response
    }

    return cacheableResponse;
  }

  return response;
}

// =========================================================================
// SPAM FILTER
// =========================================================================

const BLOCKED_KEYWORDS = [
  "happy holidays",
  "enjoy free streaming",
  "support the project",
  "click to donate",
  "december goal",
  "supporters",
  "hide it in your profile",
  "help us index",
  "forward, upload",
  "telegram bot",
  "donate",
  "donasi",
  "support us",
  "ko-fi",
  "patreon",
  "trakteer",
  "saweria",
  "buy me a coffee",
  "discord",
  "dub",
  "h-sub"
];

const BLOCKED_URL_DOMAINS = [
  "pengu.uk/donate",
  "ko-fi.com",
  "patreon.com",
  "trakteer.id",
  "saweria.co",
  "t.me/"
];

// =========================================================================
// COMBINED MANIFEST
// =========================================================================

const COMBINED_MANIFEST = {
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

// =========================================================================
// SOURCE DETECTION
// =========================================================================

function getInternalSource(stream) {
  const fields = [
    stream.source,
    stream.provider,
    stream.site,
    stream.service,
    stream.providerName,
    stream.sourceName
  ];

  for (const value of fields) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  const texts = [
    stream.description,
    stream.title,
    stream.name
  ].filter(value => typeof value === "string");

  for (const text of texts) {
    const match = text.match(
      /(?:^|\n)\s*(?:Source|Provider|Indexer|Site)\s*:\s*([^\r\n•·]+)/i
    );

    if (match && match[1].trim()) {
      return match[1].trim();
    }
  }

  return "";
}

// =========================================================================
// METADATA HELPERS
// =========================================================================

function extractResolution(text) {
  const match = text.match(
    /\b(2160p|4K|1080p|720p|480p|360p)\b/i
  );

  return match ? match[1].toLowerCase() : "Direct";
}

function extractEpisode(text) {
  const match = text.match(/\bS(\d{1,2})E(\d{1,3})\b/i);

  return match
    ? `S${match[1].padStart(2, "0")} . E${match[2].padStart(2, "0")}`
    : "";
}

function extractAudio(text) {
  const audios = [];

  if (/\b(japanese|jpn|jap)\b/i.test(text)) {
    audios.push("Japanese");
  }

  if (/\b(indonesian|indo|ind)\b/i.test(text)) {
    audios.push("Indonesian");
  }

  if (/\b(multi|dual)\b/i.test(text)) {
    audios.push("Multi");
  }

  return [...new Set(audios)];
}

function extractSubs(text) {
  const subs = [];

  if (/\b(indonesian|bahasa indonesia|indo|ind)\b/i.test(text)) {
    subs.push("Indonesian");
  }

  if (/\bmulti\b/i.test(text)) {
    subs.push("Multi");
  }

  return [...new Set(subs)];
}

// =========================================================================
// STREAM FORMATTER
// =========================================================================

function formatStreamCustom(stream, addonName) {
  const rawName = stream.name || "";
  const rawDesc = stream.description || stream.title || "";

  const fullText = `${rawName} ${rawDesc}`;

  const resolution = extractResolution(fullText);

  let titleLine = rawDesc.split("\n")[0] || "";

  titleLine = titleLine
    .replace(/^[^\w\s(\[]+\s*/, "")
    .replace(/\s*-\s*Episode\s*\d+.*$/i, "")
    .replace(/[\s•·.-]*S\d{1,2}E\d{1,3}.*$/i, "")
    .replace(/\(\d{4}\).*$/, "")
    .replace(/\.(mp4|mkv|avi)$/i, "")
    .replace(/\./g, " ")
    .trim();

  if (titleLine.length > 25) {
    titleLine = titleLine.substring(0, 25).trim() + "...";
  }

  const seasonEpisode = extractEpisode(fullText);

  const line1 = [
    titleLine,
    seasonEpisode
  ].filter(Boolean).join("  ");

  const internalSource = getInternalSource(stream);

  const indexer = internalSource || (
    /telegram/i.test(rawDesc) ? "Telegram" : addonName
  );

  const line2 = `Source: ${indexer}`;

  const audioMatch = rawDesc.match(/Audio:\s*([^\n]+)/i);

  const audioText = audioMatch
    ? audioMatch[1]
    : fullText;

  const audios = extractAudio(audioText);

  const audioLine = audios.length
    ? `Audio: ${audios.join(", ")}`
    : "";

  const subMatch = rawDesc.match(/Sub(?:titles)?:\s*([^\n]+)/i);

  const subText = subMatch
    ? subMatch[1]
    : fullText;

  const subs = extractSubs(subText);

  const subLine = subs.length
    ? `Sub: ${subs.join(", ")}`
    : "";

  const description = [
    line1,
    line2,
    audioLine,
    subLine
  ].filter(Boolean).join("\n");

  return {
    ...stream,
    name: resolution,
    description,
    title: undefined
  };
}

// =========================================================================
// STREAM FILTER
// =========================================================================

function isAllowedStream(stream) {
  if (!stream || typeof stream.url !== "string" || !stream.url) {
    return false;
  }

  const streamUrl = stream.url.toLowerCase();

  if (
    BLOCKED_URL_DOMAINS.some(domain =>
      streamUrl.includes(domain)
    )
  ) {
    return false;
  }

  const text = [
    stream.name || "",
    stream.title || "",
    stream.description || ""
  ].join(" ").toLowerCase();

  return !BLOCKED_KEYWORDS.some(keyword =>
    text.includes(keyword)
  );
}

// =========================================================================
// STREAM DUPLICATE FILTER
// =========================================================================

function removeDuplicateStreams(streams) {
  const seen = new Set();

  return streams.filter(stream => {
    const key = [
      stream.url,
      stream.name || "",
      stream.description || ""
    ].join("|");

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

// =========================================================================
// FETCH STREAM ADDON
// =========================================================================

async function fetchAddonStreams(addon, path) {
  let timeoutId;

  try {
    const baseUrl = addon.manifestUrl.replace(
      /\/manifest\.json\/?$/,
      ""
    ).replace(/\/+$/, "");

    const targetUrl = `${baseUrl}${path}`;

    const controller = new AbortController();

    timeoutId = setTimeout(
      () => controller.abort(),
      12000
    );

    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Stremio",
        "Accept": "application/json"
      }
    });

    if (!response.ok) return [];

    const data = await response.json();

    if (!data || !Array.isArray(data.streams)) {
      return [];
    }

    return data.streams
      .filter(isAllowedStream)
      .map(stream => formatStreamCustom(stream, addon.name));

  } catch (error) {
    return [];

  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

// =========================================================================
// ANIME FALLBACK
// =========================================================================

async function fetchAddonWithFallback(addon, path) {
  const animeMatch = path.match(
    /^\/stream\/anime\/(.+)$/i
  );

  if (animeMatch) {
    const animeStreams = await fetchAddonStreams(
      addon,
      path
    );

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

// =========================================================================
// SUBTITLE PROVIDER
// =========================================================================

async function fetchSubSenseSubtitles(addon, path) {
  let timeoutId;

  try {
    const baseUrl = addon.manifestUrl.replace(
      /\/manifest\.json\/?$/,
      ""
    ).replace(/\/+$/, "");

    const targetUrl = `${baseUrl}${path}`;

    const controller = new AbortController();

    timeoutId = setTimeout(
      () => controller.abort(),
      12000
    );

    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/json"
      }
    });

    if (!response.ok) return [];

    const data = await response.json();

    if (!data || !Array.isArray(data.subtitles)) {
      return [];
    }

    return data.subtitles.filter(
      subtitle =>
        subtitle &&
        typeof subtitle.url === "string" &&
        subtitle.url
    );

  } catch (error) {
    return [];

  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

// =========================================================================
// SUBTITLE DUPLICATE FILTER
// =========================================================================

function removeDuplicateSubtitles(subtitles) {
  const seen = new Set();

  return subtitles.filter(subtitle => {
    const key = [
      subtitle.url,
      subtitle.lang || ""
    ].join("|");

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

// =========================================================================
// MAIN WORKER
// =========================================================================

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8"
    };

    // OPTIONS
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    // METHOD CHECK
    if (request.method !== "GET") {
      return new Response(
        JSON.stringify({ error: "Method Not Allowed" }),
        { status: 405, headers: corsHeaders }
      );
    }

    // MANIFEST
    if (path === "/" || path === "/manifest.json") {
      return withCache(
        request,
        CACHE_TTL.manifest,
        async () => new Response(
          JSON.stringify(COMBINED_MANIFEST),
          { headers: corsHeaders }
        )
      );
    }

    // HEALTH CHECK
    if (path === "/health") {
      return new Response(
        JSON.stringify({
          status: "ok",
          version: VERSION,
          addonCount: getAddons(env).length,
          subtitleAddonCount: getSubtitleAddons(env).length,
          subtitleProviders: getSubtitleAddons(env).map(
            addon => addon.name
          )
        }),
        { headers: corsHeaders }
      );
    }

    // SUBTITLES
    if (path.startsWith("/subtitles/")) {
      return withCache(
        request,
        CACHE_TTL.subtitles,
        async () => {
          const subtitleAddons = getSubtitleAddons(env);

          const results = await Promise.all(
            subtitleAddons.map(addon =>
              fetchSubSenseSubtitles(
                addon,
                path + url.search
              )
            )
          );

          const mergedSubtitles = removeDuplicateSubtitles(
            results.flat()
          );

          return new Response(
            JSON.stringify({
              subtitles: mergedSubtitles
            }),
            { headers: corsHeaders }
          );
        }
      );
    }

    // STREAMS
    if (path.startsWith("/stream/")) {
      return withCache(
        request,
        CACHE_TTL.streams,
        async () => {
          const ADDONS = getAddons(env);

          const results = await Promise.all(
            ADDONS.map(addon =>
              fetchAddonWithFallback(
                addon,
                path + url.search
              )
            )
          );

          const mergedStreams = removeDuplicateStreams(
            results.flat()
          );

          return new Response(
            JSON.stringify({
              streams: mergedStreams
            }),
            { headers: corsHeaders }
          );
        }
      );
    }

    // NOT FOUND
    return new Response(
      JSON.stringify({ error: "Not Found" }),
      { status: 404, headers: corsHeaders }
    );
  }
};
