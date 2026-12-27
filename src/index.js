/*
 * Waguri Worker
 * Version: 1.6.1
 *
 * Required Cloudflare Secret:
 *   PENGU_MANIFEST_URL
 */

const VERSION = "1.6.1";

function getAddons(env) {
  return [
    {
      name: "PenguPlay",
      manifestUrl: env.PENGU_MANIFEST_URL || ""
    },
    {
      name: "CNCVerse",
      manifestUrl: "https://cncverse.dpdns.org/u/p_3ab7x5qpcomr/manifest.json"
    },
    {
      name: "PencariMovie",
      manifestUrl: "https://stream1.pencarimovie.com/eyJ2IjoxLCJjIjowfQ/manifest.json"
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
  "buy me a coffee",
  "discord"
];

const BLOCKED_URL_DOMAINS = [
  "pengu.uk/donate",
  "ko-fi.com",
  "patreon.com",
  "trakteer.id",
  "saweria.co",
  "t.me/"
];

const COMBINED_MANIFEST = {
  id: "com.custom.waguri.wrapper",
  version: VERSION,
  name: "Waguri",
  description: "Gabungan PenguPlay, CNCVerse Bridge, dan PencariMovie",
  logo: "https://raw.githubusercontent.com/N4pxyz/Gambar/main/KaorukoWaguri.gif",
  resources: ["stream"],
  types: ["movie", "series", "anime"],
  idPrefixes: ["tt", "tmdb", "kitsu", "anilist"],
  catalogs: []
};

function formatStreamCustom(stream, addonName) {
  const rawName = stream.name || "";
  const rawDesc = stream.description || stream.title || "";
  const fullText = `${rawName} ${rawDesc}`;

  const resMatch = fullText.match(/\b(2160p|4K|1080p|720p|480p|360p)\b/i);
  const resolution = resMatch ? resMatch[1].toLowerCase() : "Direct";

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

  const seMatch = fullText.match(/\bS(\d{1,2})E(\d{1,3})\b/i);
  const seasonEpisode = seMatch
    ? `S${seMatch[1].padStart(2, "0")} . E${seMatch[2].padStart(2, "0")}`
    : "";

  const line1 = [titleLine, seasonEpisode].filter(Boolean).join("  ");

  let indexer = "";
  const sourceMatch = rawDesc.match(/Source:\s*([^\n•·]+)/i);
  if (sourceMatch) {
    indexer = sourceMatch[1].trim();
  } else if (/telegram/i.test(rawDesc)) {
    indexer = "Telegram";
  }

  const line2 = indexer
    ? `Source: ${addonName}  ${indexer}`
    : `Source: ${addonName}`;

  const audioSectionMatch = rawDesc.match(/Audio:[^\n]+/i);
  const audioText = audioSectionMatch ? audioSectionMatch[0] : fullText;
  const audios = [];

  if (/\b(japanese|jpn|jap)\b/i.test(audioText)) audios.push("Japanese");
  if (/\b(indonesian|indo|ind)\b/i.test(audioText)) audios.push("Indonesian");
  if (/\b(multi|dual)\b/i.test(audioText)) audios.push("Multi");

  const audioLine = audios.length ? `Audio: ${audios.join(", ")}` : "";

  const subSectionMatch = rawDesc.match(/Sub(?:titles)?:[^\n]+/i);
  const subText = subSectionMatch ? subSectionMatch[0] : fullText;
  const subs = [];

  if (/\b(indonesian|bahasa indonesia|indo|ind)\b/i.test(subText)) {
    subs.push("Indonesian");
  }
  if (/\bmulti\b/i.test(subText)) subs.push("Multi");

  const subLine = subs.length ? `Sub: ${subs.join(", ")}` : "";
  const description = [line1, line2, audioLine, subLine]
    .filter(Boolean)
    .join("\n");

  return {
    ...stream,
    name: resolution,
    description,
    title: undefined
  };
}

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

  const streamUrlLower = stream.url.toLowerCase();
  if (BLOCKED_URL_DOMAINS.some(domain => streamUrlLower.includes(domain))) {
    return false;
  }

  const textToCheck =
    `${stream.name || ""} ${stream.title || ""} ${stream.description || ""}`.toLowerCase();

  return !BLOCKED_KEYWORDS.some(keyword => textToCheck.includes(keyword));
}

async function fetchAddonStreams(addon, path) {
  let timeoutId;

  try {
    const baseUrl = addon.manifestUrl.replace(/\/manifest\.json\/?$/, "");
    const targetUrl = `${baseUrl.replace(/\\/+$/, "")}${path}`;

    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; Waguri/1.6.1; Stremio)"
      }
    });

    if (!response.ok) return [];

    const data = await response.json();
    if (!data || !Array.isArray(data.streams)) return [];

    return data.streams
      .filter(isAllowedStream)
      .map(stream => formatStreamCustom(stream, addon.name));
  } catch {
    return [];
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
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
      return jsonResponse({ error: "Method Not Allowed" }, 405);
    }

    if (path === "/" || path === "/manifest.json") {
      return jsonResponse(COMBINED_MANIFEST);
    }

    if (path.startsWith("/stream/")) {
      const addons = getAddons(env);
      const results = await Promise.all(
        addons.map(addon => fetchAddonStreams(addon, path))
      );

      return jsonResponse({ streams: results.flat() });
    }

    return jsonResponse({ error: "Not Found" }, 404);
  }
};
