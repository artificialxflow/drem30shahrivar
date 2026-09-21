import { sendOtpSms } from './tabanSms';

/**
 * ارسال OTP با استفاده از سرویس تابان‌اس‌ام‌اس
 * در حالت توسعه اگر تنظیمات کامل نباشد فقط کد را لاگ می‌کنیم (در داخل sendOtpSms)
 * تا فلو لاگین متوقف نشود.
 */
export async function sendOTP(phone: string, code: string): Promise<boolean> {
  try {
    await sendOtpSms(phone, code);
    console.log('[SMS] Production - OTP sent successfully to', phone);
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    console.error('[SMS Error] Production - Failed to send OTP via Tabansms:', {
      phone,
      error: errorMessage,
      stack: errorStack,
    });
    
    return false;
  }
}

