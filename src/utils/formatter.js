import { extractResolution } from "../filters/quality.js";
import { extractAudio, extractSubs } from "../filters/language.js";
import { extractEpisode, getInternalSource } from "../filters/release.js";

export function formatStreamCustom(stream, addonName) {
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
  const line1 = [titleLine, seasonEpisode].filter(Boolean).join("  ");

  const internalSource = getInternalSource(stream);
  const indexer = internalSource || (
    /telegram/i.test(rawDesc) ? "Telegram" : addonName
  );
  const line2 = `Source: ${indexer}`;

  const audioMatch = rawDesc.match(/Audio:\s*([^\n]+)/i);
  const audioText = audioMatch ? audioMatch[1] : fullText;
  const audios = extractAudio(audioText);
  const audioLine = audios.length
    ? `Audio: ${audios.join(", ")}`
    : "";

  const subMatch = rawDesc.match(/Sub(?:titles)?:\s*([^\n]+)/i);
  const subText = subMatch ? subMatch[1] : fullText;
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
