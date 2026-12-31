export function extractEpisode(text) {
  const match = text.match(/\bS(\d{1,2})E(\d{1,3})\b/i);

  return match
    ? `S${match[1].padStart(2, "0")} . E${match[2].padStart(2, "0")}`
    : "";
}

export function getInternalSource(stream) {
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
