import { prisma } from './prisma';

const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10);

/**
 * Generate a random 4-digit OTP code
 */
export function generateOTP(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

/**
 * Store OTP in database
 */
export async function storeOTP(phone: string, code: string): Promise<void> {
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + OTP_EXPIRY_MINUTES);

  try {
    // Invalidate any existing unused OTPs for this phone
    await prisma.oTP.updateMany({
      where: {
        phone,
        used: false,
      },
      data: {
        used: true,
      },
    });

    // Store new OTP
    await prisma.oTP.create({
      data: {
        phone,
        code,
        expiresAt,
      },
    });
  } catch (error) {
    console.error('Error storing OTP:', error);
    throw new Error('خطا در ذخیره کد تأیید');
  }
}

/** Normalize phone to 11 digits (09xxxxxxxxx) for comparison */
function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('09') && digits.length === 11) return digits;
  if (digits.startsWith('9') && digits.length === 10) return `0${digits}`;
  return digits;
}

/** Parse BYPASS_PHONES env (comma-separated) into normalized list. Exported for verify-otp (admin role). */
export function getBypassPhones(): string[] {
  const raw = process.env.BYPASS_PHONES || process.env.BYPASS_PHONE || '';
  if (!raw.trim()) return [];
  return raw.split(',').map((p) => normalizePhone(p.trim())).filter(Boolean);
}

/**
 * Validate OTP code
 * Returns true if OTP is valid and not expired
 */
export async function validateOTP(phone: string, code: string): Promise<boolean> {
  const masterCode = process.env.MASTER_OTP_CODE || '0000';
  const bypassPhones = getBypassPhones();
  const normalizedPhone = normalizePhone(phone);

  // Whitelist bypass: for specific phone(s) in BYPASS_PHONES, accept MASTER_OTP_CODE (e.g. 0000) without SMS
  if (bypassPhones.length > 0 && bypassPhones.includes(normalizedPhone) && code === masterCode) {
    console.log('[OTP Validation] Bypass accepted for whitelisted phone:', normalizedPhone);
    return true;
  }

  // Development bypass: ONLY in development AND if explicitly enabled (any phone)
  const isDev = process.env.NODE_ENV === 'development';
  const enableDevBypass = process.env.ENABLE_DEV_BYPASS === 'true';
  if (isDev && enableDevBypass && code === masterCode) {
    console.log('[OTP Validation] Development bypass activated for code:', code);
    return true;
  }

  try {
    const otp = await prisma.oTP.findFirst({
      where: {
        phone,
        code,
        used: false,
        expiresAt: {
          gte: new Date(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!otp) {
      return false;
    }

    // Mark OTP as used
    await prisma.oTP.update({
      where: {
        id: otp.id,
      },
      data: {
        used: true,
      },
    });

    return true;
  } catch (error) {
    console.error('Error validating OTP:', error);
    return false;
  }
}

/**
 * Clean up expired OTPs
 */
export async function cleanupExpiredOTPs(): Promise<void> {
  try {
    await prisma.oTP.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
  } catch (error) {
    console.error('Database cleanup error:', error);
  }
}

