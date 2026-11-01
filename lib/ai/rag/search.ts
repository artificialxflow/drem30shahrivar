import prisma from '@/lib/prisma';
import { gapGptEmbed } from '@/lib/ai/gapgpt';
import { vectorToPgLiteral } from '@/lib/ai/rag/chunk';
import { getResolvedAiConfig } from '@/lib/ai/settings';

export type RagSearchFilter = {
  scopes?: string[];
  excludeSourceTypes?: string[];
  studentId?: string;
};

type RagHit = {
  id: string;
  content: string;
  sourceType: string;
  sourceId: string | null;
  score: number;
};

export async function searchRag(
  query: string,
  filter: RagSearchFilter = {},
): Promise<RagHit[]> {
  const cfg = await getResolvedAiConfig();
  if (!cfg.ragEnabled || !query.trim()) return [];

  const topK = Number(process.env.RAG_TOP_K || 6);
  const minScore = Number(process.env.RAG_MIN_SCORE || 0.5);

  const [embedding] = await gapGptEmbed([query.slice(0, 2000)], undefined, cfg);
  const vec = vectorToPgLiteral(embedding);

  const exclude = filter.excludeSourceTypes?.length
    ? filter.excludeSourceTypes
    : ['exam_live'];

  const rows = await prisma.$queryRawUnsafe<RagHit[]>(
    `
    SELECT id, content, "sourceType" as "sourceType", "sourceId" as "sourceId",
           1 - (embedding <=> $1::vector) AS score
    FROM rag_chunks
    WHERE embedding IS NOT NULL
      AND "sourceType" != ALL($2::text[])
    ORDER BY embedding <=> $1::vector
    LIMIT $3
    `,
    vec,
    exclude,
    topK,
  );

  return rows.filter((r) => r.score >= minScore);
}

export async function countRagChunks(): Promise<number> {
  return prisma.ragChunk.count();
}

export async function checkPgVectorReady(): Promise<boolean> {
  try {
    const rows = await prisma.$queryRaw<{ ext: string }[]>`
      SELECT extname AS ext FROM pg_extension WHERE extname = 'vector'
    `;
    return rows.length > 0;
  } catch {
    return false;
  }
}

export function formatRagContext(hits: RagHit[]): string {
  if (!hits.length) return '';
  return hits
    .map((h, i) => `[${i + 1}] (${h.sourceType}) ${h.content}`)
    .join('\n\n');
}

export type RagCitation = {
  index: number;
  sourceType: string;
  excerpt: string;
};

export function formatRagCitationList(hits: RagHit[]): RagCitation[] {
  return hits.map((h, i) => ({
    index: i + 1,
    sourceType: h.sourceType,
    excerpt: h.content.length > 140 ? `${h.content.slice(0, 140)}…` : h.content,
  }));
}
