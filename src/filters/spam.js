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

export function isAllowedStream(stream) {
  if (!stream || typeof stream.url !== "string" || !stream.url) {
    return false;
  }

  const streamUrl = stream.url.toLowerCase();

  if (BLOCKED_URL_DOMAINS.some(domain => streamUrl.includes(domain))) {
    return false;
  }

  const text = [
    stream.name || "",
    stream.title || "",
    stream.description || ""
  ].join(" ").toLowerCase();

  return !BLOCKED_KEYWORDS.some(keyword => text.includes(keyword));
}
