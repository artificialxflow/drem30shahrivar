import prisma from '@/lib/prisma';

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();

export function checkAiRateLimit(userId: string): { ok: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const list = (hits.get(userId) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) {
    const oldest = list[0];
    return { ok: false, retryAfterSec: Math.ceil((WINDOW_MS - (now - oldest)) / 1000) };
  }
  list.push(now);
  hits.set(userId, list);
  return { ok: true };
}

export async function logAiUsage(params: {
  userId: string;
  endpoint: string;
  provider: string;
}): Promise<void> {
  try {
    await prisma.aiUsageLog.create({
      data: {
        userId: params.userId,
        endpoint: params.endpoint,
        provider: params.provider,
      },
    });
  } catch {
    // non-blocking
  }
}
