import { NextResponse } from 'next/server';
import { resolveChatProviderAsync, getResolvedAiConfig } from '@/lib/ai/settings';
import { checkPgVectorReady, countRagChunks } from '@/lib/ai/rag/search';

export async function GET() {
  const provider = await resolveChatProviderAsync();
  const cfg = await getResolvedAiConfig();
  const vectorOk = await checkPgVectorReady();
  const chunkCount = await countRagChunks().catch(() => 0);

  return NextResponse.json({
    success: true,
    aiEnabled: cfg.aiEnabled,
    activeProvider: provider,
    ragEnabled: cfg.ragEnabled,
    pgvector: vectorOk,
    ragChunkCount: chunkCount,
    configSource: cfg.source,
  });
}
