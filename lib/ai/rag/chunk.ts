const MAX_CHUNK = 1200;
const OVERLAP = 120;

export function splitTextIntoChunks(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  if (normalized.length <= MAX_CHUNK) return [normalized];
  const chunks: string[] = [];
  let start = 0;
  while (start < normalized.length) {
    const end = Math.min(start + MAX_CHUNK, normalized.length);
    chunks.push(normalized.slice(start, end));
    if (end >= normalized.length) break;
    start = end - OVERLAP;
  }
  return chunks;
}

export function vectorToPgLiteral(values: number[]): string {
  return `[${values.join(',')}]`;
}
