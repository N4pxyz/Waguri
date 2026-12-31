export function removeDuplicateStreams(streams) {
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

export function removeDuplicateSubtitles(subtitles) {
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
