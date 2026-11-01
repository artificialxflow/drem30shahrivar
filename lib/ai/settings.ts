import prisma from '@/lib/prisma';
import {
  SETTINGS_KEY,
  decryptSettingsJson,
  encryptSettingsJson,
  maskApiKey,
} from '@/lib/crypto/settingsCipher';
import type { AiProvider } from '@/lib/ai/config';

export type AiSettingsData = {
  defaultProvider: AiProvider;
  aiEnabled: boolean;
  ragEnabled: boolean;
  gapgptApiKey?: string;
  gapgptBaseUrl?: string;
  gapgptChatModel?: string;
  gapgptEmbeddingModel?: string;
  googleApiKey?: string;
  googleChatModel?: string;
};

export type ResolvedAiConfig = {
  defaultProvider: AiProvider;
  aiEnabled: boolean;
  ragEnabled: boolean;
  gapgpt: {
    apiKey: string;
    baseUrl: string;
    chatModel: string;
    embeddingModel: string;
    enabled: boolean;
  };
  google: {
    apiKey: string;
    chatModel: string;
    enabled: boolean;
  };
  source: 'db' | 'env' | 'mixed';
};

const CACHE_TTL_MS = 30_000;
let cache: ResolvedAiConfig | null = null;
let cacheAt = 0;

function fromEnv(): AiSettingsData {
  return {
    defaultProvider:
      process.env.AI_DEFAULT_PROVIDER === 'google' ? 'google' : 'gapgpt',
    aiEnabled: process.env.AI_ENABLED !== 'false',
    ragEnabled: process.env.RAG_ENABLED === 'true',
    gapgptApiKey:
      process.env.GAPGPT_API_KEY?.trim() ||
      process.env.GAPGPT_API_KEY_SECRET?.trim() ||
      undefined,
    gapgptBaseUrl:
      process.env.GAPGPT_BASE_URL?.trim() || 'https://api.gapgpt.app/v1',
    gapgptChatModel: process.env.GAPGPT_CHAT_MODEL?.trim() || 'gpt-4o',
    gapgptEmbeddingModel:
      process.env.GAPGPT_EMBEDDING_MODEL?.trim() || 'text-embedding-3-small',
    googleApiKey:
      process.env.GOOGLE_GENAI_API_KEY?.trim() ||
      process.env.API_KEY?.trim() ||
      undefined,
    googleChatModel:
      process.env.GOOGLE_GENAI_CHAT_MODEL?.trim() || 'gemini-2.0-flash',
  };
}

function mergeDbOverEnv(db: AiSettingsData | null): AiSettingsData {
  const env = fromEnv();
  if (!db) return env;
  return {
    defaultProvider: db.defaultProvider ?? env.defaultProvider,
    aiEnabled: db.aiEnabled ?? env.aiEnabled,
    ragEnabled: db.ragEnabled ?? env.ragEnabled,
    gapgptApiKey: db.gapgptApiKey ?? env.gapgptApiKey,
    gapgptBaseUrl: db.gapgptBaseUrl ?? env.gapgptBaseUrl,
    gapgptChatModel: db.gapgptChatModel ?? env.gapgptChatModel,
    gapgptEmbeddingModel: db.gapgptEmbeddingModel ?? env.gapgptEmbeddingModel,
    googleApiKey: db.googleApiKey ?? env.googleApiKey,
    googleChatModel: db.googleChatModel ?? env.googleChatModel,
  };
}

export async function loadAiSettingsRawFromDb(): Promise<AiSettingsData | null> {
  try {
    const row = await prisma.appSetting.findUnique({ where: { key: SETTINGS_KEY } });
    if (!row) return null;
    return decryptSettingsJson<AiSettingsData>(row.valueEncrypted);
  } catch {
    return null;
  }
}

export function resolveFromData(data: AiSettingsData, hadDb: boolean): ResolvedAiConfig {
  const env = fromEnv();
  const gapKey = data.gapgptApiKey?.trim() || '';
  const googleKey = data.googleApiKey?.trim() || '';
  const gapEnabled = data.aiEnabled && gapKey.length > 0;
  const googleEnabled = data.aiEnabled && googleKey.length > 0;

  let source: ResolvedAiConfig['source'] = hadDb ? 'db' : 'env';
  if (hadDb && (data.gapgptApiKey === env.gapgptApiKey || !data.gapgptApiKey)) {
    source = 'mixed';
  }

  return {
    defaultProvider: data.defaultProvider === 'google' ? 'google' : 'gapgpt',
    aiEnabled: data.aiEnabled,
    ragEnabled: data.ragEnabled && gapEnabled,
    gapgpt: {
      apiKey: gapKey,
      baseUrl: data.gapgptBaseUrl?.trim() || 'https://api.gapgpt.app/v1',
      chatModel: data.gapgptChatModel?.trim() || 'gpt-4o',
      embeddingModel:
        data.gapgptEmbeddingModel?.trim() || 'text-embedding-3-small',
      enabled: gapEnabled,
    },
    google: {
      apiKey: googleKey,
      chatModel: data.googleChatModel?.trim() || 'gemini-2.0-flash',
      enabled: googleEnabled,
    },
    source,
  };
}

export async function getResolvedAiConfig(): Promise<ResolvedAiConfig> {
  if (cache && Date.now() - cacheAt < CACHE_TTL_MS) return cache;
  const dbRaw = await loadAiSettingsRawFromDb();
  const merged = mergeDbOverEnv(dbRaw);
  cache = resolveFromData(merged, Boolean(dbRaw));
  cacheAt = Date.now();
  return cache;
}

export function invalidateAiSettingsCache(): void {
  cache = null;
  cacheAt = 0;
}

export async function saveAiSettingsToDb(
  partial: Partial<AiSettingsData>,
  updatedById: string,
): Promise<void> {
  const existing = (await loadAiSettingsRawFromDb()) ?? fromEnv();
  const next: AiSettingsData = {
    ...existing,
    ...partial,
    defaultProvider:
      partial.defaultProvider === 'google' ? 'google' : partial.defaultProvider === 'gapgpt' ? 'gapgpt' : existing.defaultProvider,
  };
  if (partial.gapgptApiKey === '') delete next.gapgptApiKey;
  if (partial.googleApiKey === '') delete next.googleApiKey;

  const encrypted = encryptSettingsJson(next);
  await prisma.appSetting.upsert({
    where: { key: SETTINGS_KEY },
    create: { key: SETTINGS_KEY, valueEncrypted: encrypted, updatedById },
    update: { valueEncrypted: encrypted, updatedById },
  });
  invalidateAiSettingsCache();
}

export async function resolveChatProviderAsync(): Promise<AiProvider> {
  const cfg = await getResolvedAiConfig();
  if (!cfg.aiEnabled) return 'none';
  if (cfg.defaultProvider === 'gapgpt' && cfg.gapgpt.enabled) return 'gapgpt';
  if (cfg.defaultProvider === 'google' && cfg.google.enabled) return 'google';
  if (cfg.gapgpt.enabled) return 'gapgpt';
  if (cfg.google.enabled) return 'google';
  return 'none';
}

export async function getAiSettingsPublicView() {
  const dbRaw = await loadAiSettingsRawFromDb();
  const merged = mergeDbOverEnv(dbRaw);
  const resolved = resolveFromData(merged, Boolean(dbRaw));
  return {
    defaultProvider: merged.defaultProvider === 'google' ? 'google' : 'gapgpt',
    aiEnabled: merged.aiEnabled,
    ragEnabled: merged.ragEnabled,
    gapgptBaseUrl: merged.gapgptBaseUrl,
    gapgptChatModel: merged.gapgptChatModel,
    gapgptEmbeddingModel: merged.gapgptEmbeddingModel,
    googleChatModel: merged.googleChatModel,
    hasGapGptKey: Boolean(merged.gapgptApiKey?.trim()),
    hasGoogleKey: Boolean(merged.googleApiKey?.trim()),
    gapGptKeyMask: maskApiKey(merged.gapgptApiKey),
    googleKeyMask: maskApiKey(merged.googleApiKey),
    activeProvider: await resolveChatProviderAsync(),
    configSource: resolved.source,
  };
}

export { maskApiKey };
