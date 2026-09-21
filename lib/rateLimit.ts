import prisma from './prisma';

const HOUR_IN_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_HOUR = 5;

/**
 * Check if a phone number can make an OTP request
 * @param phone Phone number to check
 * @param maxRequests Maximum requests allowed per hour (default: 5)
 * @param windowMs Time window in milliseconds (default: 1 hour)
 * @returns Object with canRequest boolean and timeUntilReset in seconds
 */
export async function canRequestOtp(
  phone: string,
  maxRequests: number = MAX_REQUESTS_PER_HOUR,
  windowMs: number = HOUR_IN_MS
): Promise<{ canRequest: boolean; timeUntilReset?: number; error?: string }> {
  const now = Date.now();
  const cutoffDate = new Date(now - windowMs);
  const recentOtps = await prisma.oTP.findMany({
    where: {
      phone,
      createdAt: { gte: cutoffDate },
    },
    orderBy: { createdAt: 'asc' },
    select: { createdAt: true },
    take: maxRequests + 1,
  });

  if (recentOtps.length >= maxRequests) {
    const oldestRequest = recentOtps[0]?.createdAt.getTime() ?? now;
    const timeUntilReset = Math.max(1, Math.ceil((oldestRequest + windowMs - now) / 1000));
    return {
      canRequest: false,
      timeUntilReset,
      error: `تعداد درخواست‌های مجاز در ساعت تمام شده است. لطفاً ${Math.ceil(timeUntilReset / 60)} دقیقه دیگر تلاش کنید.`,
    };
  }
  return { canRequest: true };
}

