function sanitizeUnicode(text: string): string {
  return text
    .replace(
      /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
      "\uFFFD",
    )
    .replace(/\u0000/g, "");
}

export function chunkText(
  text: string,
  chunkSize = 1000,
  overlap = 200,
): string[] {
  const cleaned = sanitizeUnicode(text).replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    const slice = sanitizeUnicode(cleaned.slice(start, end)).trim();
    if (slice) {
      chunks.push(slice);
    }

    if (end === cleaned.length) break;
    start += chunkSize - overlap;
  }

  return chunks;
}
