import { randomUUID } from 'crypto';
import prisma from '@/lib/prisma';
import { gapGptEmbed } from '@/lib/ai/gapgpt';
import { splitTextIntoChunks, vectorToPgLiteral } from '@/lib/ai/rag/chunk';
import { getResolvedAiConfig } from '@/lib/ai/settings';

export type RagSourceType = 'faq' | 'pack' | 'curriculum';

export async function deleteChunksForSource(
  sourceType: RagSourceType,
  sourceId: string,
): Promise<void> {
  await prisma.ragChunk.deleteMany({ where: { sourceType, sourceId } });
}

export async function ingestTextChunks(params: {
  sourceType: RagSourceType;
  sourceId: string;
  text: string;
  metadata?: Record<string, unknown>;
  faqEntryId?: string;
}): Promise<number> {
  const cfg = await getResolvedAiConfig();
  if (!cfg.gapgpt.enabled) return 0;

  const parts = splitTextIntoChunks(params.text);
  if (!parts.length) return 0;

  await deleteChunksForSource(params.sourceType, params.sourceId);
  const embeddings = await gapGptEmbed(parts, undefined, cfg);

  for (let i = 0; i < parts.length; i++) {
    const id = randomUUID();
    const meta = { ...(params.metadata || {}), chunkIndex: i };
    await prisma.ragChunk.create({
      data: {
        id,
        sourceType: params.sourceType,
        sourceId: params.sourceId,
        content: parts[i],
        metadata: meta,
        faqEntryId: params.faqEntryId ?? null,
      },
    });
    const vec = vectorToPgLiteral(embeddings[i]);
    await prisma.$executeRawUnsafe(
      `UPDATE rag_chunks SET embedding = $1::vector WHERE id = $2`,
      vec,
      id,
    );
  }
  return parts.length;
}

export async function ingestFaqEntry(faqId: string): Promise<number> {
  const faq = await prisma.faqEntry.findUnique({ where: { id: faqId } });
  if (!faq || !faq.published) return 0;
  const text = `سؤال: ${faq.question}\nپاسخ: ${faq.answer}`;
  await prisma.ragChunk.deleteMany({ where: { faqEntryId: faqId } });
  return ingestTextChunks({
    sourceType: 'faq',
    sourceId: faqId,
    text,
    faqEntryId: faqId,
    metadata: { scope: faq.scope },
  });
}
