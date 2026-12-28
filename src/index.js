
/*
 * Waguri Worker
 * Version: 1.8.0
 *
 * Fix:
 * - Preserve original internal source (Arctic, Miruro, 4KHDHub, etc.)
 * - Never overwrite source with Waguri
 * - Preserve original stream metadata
 * - Improve audio and subtitle extraction
 * - Improve stream deduplication
 * - Improve title and episode parsing
 *
 * Required Cloudflare Secrets:
 * PENGU_MANIFEST_URL
 * CNCVERSE_MANIFEST_URL
 * PENCARIMOVIE_MANIFEST_URL
 */

const VERSION = "1.8.0";

function getAddons(env) {
  return [
    { manifestUrl: env.PENGU_MANIFEST_URL || "" },
    { manifestUrl: env.CNCVERSE_MANIFEST_URL || "" },
    { manifestUrl: env.PENCARIMOVIE_MANIFEST_URL || "" }
  ].filter(addon => addon.manifestUrl);
}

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
  "buy me a coffee"
];

const BLOCKED_URL_DOMAINS = [
  "pengu.uk/donate",
  "ko-fi.com",
  "patreon.com",
  "trakteer.id",
  "saweria.co"
];

const COMBINED_MANIFEST = {
  id: "com.custom.waguri.wrapper",
  version: VERSION,
  name: "Waguri",
  description: "Waguri Stream Aggregator",
  logo: "https://raw.githubusercontent.com/N4pxyz/Gambar/main/KaorukoWaguri.gif",
  resources: ["stream"],
  types: ["movie", "series", "anime"],
  idPrefixes: ["tt", "tmdb", "kitsu", "anilist"],
  catalogs: []
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8"
    }
  });
}

// ======================================================
// STREAM VALIDATION
// ======================================================

function isAllowedStream(stream) {
  if (!stream || typeof stream.url !== "string" || !stream.url) {
    return false;
  }

  const streamUrl = stream.url.toLowerCase();

  if (BLOCKED_URL_DOMAINS.some(domain => streamUrl.includes(domain))) {
    return false;
  }

  const text = [
    stream.name,
    stream.title,
    stream.description
  ].filter(Boolean).join(" ").toLowerCase();

  return !BLOCKED_KEYWORDS.some(keyword => text.includes(keyword));
}

// ======================================================
// SOURCE DETECTION
// ======================================================

function cleanSource(value) {
  if (typeof value !== "string") return "";

  return value
    .replace(/^[\s:|•·-]+|[\s:|•·-]+$/g, "")
    .trim();
}

function getOriginalSource(stream) {
  // Check explicit metadata fields first.
  const fields = [
    stream.source,
    stream.provider,
    stream.site,
    stream.service,
    stream.providerName,
    stream.sourceName
  ];

  for (const value of fields) {
    if (typeof value === "string" && cleanSource(value)) {
      return cleanSource(value);
    }
  }

  // Check source information in name, description and title.
  const texts = [
    stream.description,
    stream.name,
    stream.title
  ].filter(value => typeof value === "string");

  for (const text of texts) {
    const match = text.match(
      /(?:^|\n)\s*(?:source|provider|site)\s*:\s*([^\r\n]+)/i
    );

    if (match && cleanSource(match[1])) {
      return cleanSource(match[1]);
    }
  }

  // No source found: do not invent one.
  return "";
}

// ======================================================
// METADATA EXTRACTION
// ======================================================

function extractAudio(text) {
  const result = [];

  if (/\b(japanese|jpn|jap)\b/i.test(text)) {
    result.push("Japanese");
  }

  if (/\b(indonesian|indo)\b/i.test(text)) {
    result.push("Indonesian");
  }

  if (/\b(multi|dual)\b/i.test(text)) {
    result.push("Multi");
  }

  if (/\b(english|eng)\b/i.test(text)) {
    result.push("English");
  }

  return [...new Set(result)];
}

function extractSubtitles(text) {
  const result = [];

  if (/\b(indonesian|bahasa indonesia|indo)\b/i.test(text)) {
    result.push("Indonesian");
  }

  if (/\b(english|eng)\b/i.test(text)) {
    result.push("English");
  }

  if (/\bmulti\b/i.test(text)) {
    result.push("Multi");
  }

  return [...new Set(result)];
}

function extractResolution(text) {
  const match = text.match(
    /\b(2160p|4K|1080p|720p|480p|360p)\b/i
  );

  if (!match) return "Direct";

  return match[1].toLowerCase();
}

function extractEpisode(text) {
  const match = text.match(
    /\bS(\d{1,2})\s*E(\d{1,3})\b/i
  );

  if (!match) return "";

  return `S${match[1].padStart(2, "0")} E${match[2].padStart(2, "0")}`;
}

function extractTitle(text) {
  const lines = text.split(/\r?\n/);

  let title = lines.find(line => {
    const value = line.trim();

    return value &&
      !/^(source|provider|site|audio|sub(?:titles)?):/i.test(value);
  }) || "";

  title = title
    .replace(/^[^\w\s(\[]+\s*/, "")
    .replace(/\s*-\s*Episode\s*\d+.*$/i, "")
    .replace(/\bS\d{1,2}\s*E\d{1,3}\b.*$/i, "")
    .replace(/\(\d{4}\).*$/, "")
    .replace(/\.(mp4|mkv|avi)$/i, "")
    .replace(/\./g, " ")
    .trim();

  if (title.length > 45) {
    title = title.substring(0, 45).trim() + "...";
  }

  return title;
}

// ======================================================
// STREAM FORMATTER
// ======================================================

function formatStreamCustom(stream) {
  const rawName = stream.name || "";
  const rawDesc = stream.description || "";
  const rawTitle = stream.title || "";

  const fullText = [
    rawName,
    rawDesc,
    rawTitle
  ].filter(Boolean).join("\n");

  const resolution = extractResolution(fullText);

  const source = getOriginalSource(stream);

  const titleLine = extractTitle(
    rawDesc || rawTitle || rawName
  );

  const episode = extractEpisode(fullText);

  const displayTitle = [
    titleLine,
    episode
  ].filter(Boolean).join("  ");

  // Extract audio only from explicit audio metadata
  const audioMatch = fullText.match(
    /Audio\s*:\s*([^\r\n]+)/i
  );

  const audios = audioMatch
    ? extractAudio(audioMatch[1])
    : [];

  // Extract subtitle only from explicit subtitle metadata
  const subMatch = fullText.match(
    /Sub(?:titles)?\s*:\s*([^\r\n]+)/i
  );

  const subtitles = subMatch
    ? extractSubtitles(subMatch[1])
    : [];

  const description = [
    displayTitle,
    source ? `Source: ${source}` : "",
    audios.length ? `Audio: ${audios.join(", ")}` : "",
    subtitles.length ? `Sub: ${subtitles.join(", ")}` : ""
  ].filter(Boolean).join("\n");

  return {
    ...stream,
    name: resolution,
    description
  };
}

// ======================================================
// URL BUILDER
// ======================================================

function buildStreamUrl(manifestUrl, path) {
  const base = new URL(manifestUrl);

  if (!base.pathname.endsWith("/manifest.json")) {
    throw new Error("Invalid addon manifest URL");
  }

  base.pathname = base.pathname.replace(
    /\/manifest\.json$/i,
    `${path}.json`
  );

  base.search = "";
  base.hash = "";

  return base.toString();
}

// ======================================================
// FETCH STREAMS
// ======================================================

async function fetchOnePath(addon, path) {
  let timeoutId;

  try {
    const targetUrl = buildStreamUrl(
      addon.manifestUrl,
      path
    );

    const controller = new AbortController();

    timeoutId = setTimeout(
      () => controller.abort(),
      12000
    );

    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        Accept: "application/json"
      },
      signal: controller.signal
    });

    if (!response.ok) return [];

    const data = await response.json();

    if (!data || !Array.isArray(data.streams)) {
      return [];
    }

    return data.streams
      .filter(isAllowedStream)
      .map(formatStreamCustom);

  } catch (error) {
    return [];

  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function fetchAddonStreams(addon, path) {
  const animeMatch = path.match(
    /^\/stream\/anime\/(.+)$/i
  );

  if (animeMatch) {
    const animeStreams = await fetchOnePath(
      addon,
      path
    );

    if (animeStreams.length > 0) {
      return animeStreams;
    }

    return fetchOnePath(
      addon,
      `/stream/series/${animeMatch[1]}`
    );
  }

  return fetchOnePath(addon, path);
}

// ======================================================
// DUPLICATE FILTER
// ======================================================

function removeDuplicateStreams(streams) {
  const seen = new Set();

  return streams.filter(stream => {
    if (!stream.url) return false;

    // Keep streams with different metadata separate.
    const key = [
      stream.url,
      stream.name || "",
      stream.description || ""
    ].join("|");

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

// ======================================================
// MAIN WORKER
// ======================================================

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    if (request.method !== "GET") {
      return jsonResponse(
        { error: "Method Not Allowed" },
        405
      );
    }

    if (
      path === "/" ||
      path === "/manifest.json"
    ) {
      return jsonResponse(COMBINED_MANIFEST);
    }

    if (path === "/health") {
      const addons = getAddons(env);

      return jsonResponse({
        status: "ok",
        name: "Waguri",
        version: VERSION,
        addonCount: addons.length
      });
    }

    if (path.startsWith("/stream/")) {
      const addons = getAddons(env);

      const results = await Promise.all(
        addons.map(addon =>
          fetchAddonStreams(addon, path)
        )
      );

      const streams = removeDuplicateStreams(
        results.flat()
      );

      return jsonResponse({
        streams
      });
    }

    return jsonResponse(
      { error: "Not Found" },
      404
    );
  }
};
