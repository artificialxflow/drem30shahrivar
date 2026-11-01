import { readFile } from 'fs/promises';
import { join } from 'path';
import { getUploadBaseDir } from '@/lib/upload/baseDir';
import { ingestTextChunks } from '@/lib/ai/rag/ingest';

async function extractPdfText(filePath: string): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>;
    const buf = await readFile(filePath);
    const out = await pdfParse(buf);
    return out.text || '';
  } catch {
    return '';
  }
}

export async function ingestQuestionPackPdf(
  packId: string,
  fileName: string,
): Promise<number> {
  const base = getUploadBaseDir();
  if (!base || !fileName) return 0;
  const path = join(base, 'packs', fileName);
  const text = await extractPdfText(path);
  if (!text.trim()) return 0;
  return ingestTextChunks({
    sourceType: 'pack',
    sourceId: packId,
    text,
    metadata: { packId, fileName },
  });
}
