/** GapGPT — OpenAI-compatible gateway (https://api.gapgpt.app/v1) */
export type AiProvider = 'gapgpt' | 'google' | 'none';

/** Sync env-only helpers (health warnings, legacy). Prefer getResolvedAiConfig() async. */
export function getGapGptConfigFromEnv() {
  const apiKey =
    process.env.GAPGPT_API_KEY?.trim() ||
    process.env.GAPGPT_API_KEY_SECRET?.trim() ||
    '';
  const baseUrl =
    process.env.GAPGPT_BASE_URL?.trim() || 'https://api.gapgpt.app/v1';
  const chatModel =
    process.env.GAPGPT_CHAT_MODEL?.trim() || 'gpt-4o';
  const embeddingModel =
    process.env.GAPGPT_EMBEDDING_MODEL?.trim() ||
    'text-embedding-3-small';
  const enabled = process.env.AI_ENABLED !== 'false' && apiKey.length > 0;
  return { apiKey, baseUrl, chatModel, embeddingModel, enabled };
}

export function getGapGptConfig() {
  return getGapGptConfigFromEnv();
}

export function getGoogleGenAiKey(): string {
  return (
    process.env.GOOGLE_GENAI_API_KEY?.trim() ||
    process.env.API_KEY?.trim() ||
    ''
  );
}

/** Sync fallback — use resolveChatProviderAsync in API routes. */
export function resolveChatProvider(): AiProvider {
  const gap = getGapGptConfigFromEnv();
  if (gap.enabled) return 'gapgpt';
  if (getGoogleGenAiKey()) return 'google';
  return 'none';
}

export function isRagEnabled(): boolean {
  return process.env.RAG_ENABLED === 'true' && getGapGptConfigFromEnv().enabled;
}
