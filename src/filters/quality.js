export function extractResolution(text) {
  const match = text.match(/\b(2160p|4K|1080p|720p|480p|360p)\b/i);
  return match ? match[1].toLowerCase() : "Direct";
}
