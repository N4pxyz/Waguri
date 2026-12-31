export function extractAudio(text) {
  const audios = [];

  if (/\b(japanese|jpn|jap)\b/i.test(text)) audios.push("Japanese");
  if (/\b(indonesian|indo|ind)\b/i.test(text)) audios.push("Indonesian");
  if (/\b(multi|dual)\b/i.test(text)) audios.push("Multi");

  return [...new Set(audios)];
}

export function extractSubs(text) {
  const subs = [];

  if (/\b(indonesian|bahasa indonesia|indo|ind)\b/i.test(text)) {
    subs.push("Indonesian");
  }

  if (/\bmulti\b/i.test(text)) subs.push("Multi");

  return [...new Set(subs)];
}
