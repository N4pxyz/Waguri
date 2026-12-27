
/*
 * Waguri Worker
 * Version: 1.7.0
 *
 * Required Cloudflare Secrets:
 * PENGU_MANIFEST_URL
 * CNCVERSE_MANIFEST_URL
 * PENCARIMOVIE_MANIFEST_URL
 */

const VERSION = "1.7.0";

function getAddons(env) {
  return [
    {
      manifestUrl: env.PENGU_MANIFEST_URL || ""
    },
    {
      manifestUrl: env.CNCVERSE_MANIFEST_URL || ""
    },
    {
      manifestUrl: env.PENCARIMOVIE_MANIFEST_URL || ""
    }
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

function isAllowedStream(stream) {
  if (!stream || typeof stream.url !== "string" || !stream.url) {
    return false;
  }

  const streamUrl = stream.url.toLowerCase();

  if (BLOCKED_URL_DOMAINS.some(domain => streamUrl.includes(domain))) {
    return false;
  }

  const text = (
    `${stream.name || ""} ${stream.title || ""} ${stream.description || ""}`
  ).toLowerCase();

  return !BLOCKED_KEYWORDS.some(keyword => text.includes(keyword));
}

function formatStreamCustom(stream) {
  const rawName = stream.name || "";
  const rawDesc = stream.description || stream.title || "";
  const fullText = `${rawName} ${rawDesc}`;

  const resMatch = fullText.match(
    /\b(2160p|4K|1080p|720p|480p|360p)\b/i
  );

  const resolution = resMatch
    ? resMatch[1].toLowerCase()
    : "Direct";

  let titleLine = rawDesc
    .split("\n")
    .find(line => line.trim() && !/^(source|audio|sub(?:titles)?):/i.test(line))
    || "";

  titleLine = titleLine
    .replace(/^[^\w\s(\[]+\s*/, "")
    .replace(/\s*-\s*Episode\s*\d+.*$/i, "")
    .replace(/[\s•·.-]*S\d{1,2}E\d{1,3}.*$/i, "")
    .replace(/\(\d{4}\).*$/, "")
    .replace(/\.(mp4|mkv|avi)$/i, "")
    .replace(/\./g, " ")
    .trim();

  if (titleLine.length > 35) {
    titleLine = titleLine.substring(0, 35).trim() + "...";
  }

  const seMatch = fullText.match(/\bS(\d{1,2})E(\d{1,3})\b/i);

  const seasonEpisode = seMatch
    ? `S${seMatch[1].padStart(2, "0")} E${seMatch[2].padStart(2, "0")}`
    : "";

  const line1 = [titleLine, seasonEpisode]
    .filter(Boolean)
    .join("  ");

  const audioMatch = rawDesc.match(/Audio:[^\n]+/i);
  const audioText = audioMatch ? audioMatch[0] : fullText;
  const audios = [];

  if (/\b(japanese|jpn|jap)\b/i.test(audioText)) {
    audios.push("Japanese");
  }

  if (/\b(indonesian|indo|ind)\b/i.test(audioText)) {
    audios.push("Indonesian");
  }

  if (/\b(multi|dual)\b/i.test(audioText)) {
    audios.push("Multi");
  }

  const subMatch = rawDesc.match(/Sub(?:titles)?:[^\n]+/i);
  const subText = subMatch ? subMatch[0] : fullText;
  const subs = [];

  if (/\b(indonesian|bahasa indonesia|indo|ind)\b/i.test(subText)) {
    subs.push("Indonesian");
  }

  if (/\bmulti\b/i.test(subText)) {
    subs.push("Multi");
  }

  const description = [
    line1,
    "Source: Waguri",
    audios.length ? `Audio: ${audios.join(", ")}` : "",
    subs.length ? `Sub: ${subs.join(", ")}` : ""
  ].filter(Boolean).join("\n");

  return {
    ...stream,
    name: resolution,
    description,
    title: undefined
  };
}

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

async function fetchOnePath(addon, path) {
  let timeoutId;

  try {
    const targetUrl = buildStreamUrl(addon.manifestUrl, path);
    const controller = new AbortController();

    timeoutId = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        "Accept": "application/json"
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
  } catch {
    return [];
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function fetchAddonStreams(addon, path) {
  const animeMatch = path.match(/^\/stream\/anime\/(.+)$/i);

  if (animeMatch) {
    const animeStreams = await fetchOnePath(addon, path);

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

function removeDuplicateStreams(streams) {
  const seen = new Set();

  return streams.filter(stream => {
    const key = stream.url;

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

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

    if (path === "/" || path === "/manifest.json") {
      return jsonResponse(COMBINED_MANIFEST);
    }

    if (path === "/health") {
      const addons = getAddons(env);

      return jsonResponse({
        status: "ok",
        addonCount: addons.length,
        version: VERSION
      });
    }

    if (path.startsWith("/stream/")) {
      const addons = getAddons(env);

      const results = await Promise.all(
        addons.map(addon => fetchAddonStreams(addon, path))
      );

      const streams = removeDuplicateStreams(results.flat());

      return jsonResponse({ streams });
    }

    return jsonResponse(
      { error: "Not Found" },
      404
    );
  }
};
