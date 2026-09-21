import { NextResponse } from 'next/server';
import { generateOTP, storeOTP } from '@/lib/otp';
import { sendOTP } from '@/lib/sms';
import { canRequestOtp } from '@/lib/rateLimit';

/**
 * Validate Iranian phone number format
 */
function validatePhoneNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return /^(09|9)\d{9}$/.test(digits);
}

/**
 * Normalize phone number to 11 digits (09xxxxxxxxx)
 */
function normalizePhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  
  if (digits.startsWith('09') && digits.length === 11) {
    return digits;
  }
  
  if (digits.startsWith('9') && digits.length === 10) {
    return `0${digits}`;
  }
  
  return digits;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { phone } = body;

    if (!phone) {
      return NextResponse.json(
        { error: 'شماره موبایل الزامی است' },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhoneNumber(phone);
    
    if (!validatePhoneNumber(normalizedPhone)) {
      return NextResponse.json(
        { error: 'شماره موبایل معتبر نیست' },
        { status: 400 }
      );
    }

    const isDevelopment = process.env.NODE_ENV === 'development';
    
    if (!isDevelopment) {
      const rateLimitCheck = await canRequestOtp(normalizedPhone);
      
      if (!rateLimitCheck.canRequest) {
        return NextResponse.json(
          {
            error: rateLimitCheck.error || 'تعداد درخواست‌های مجاز تمام شده است',
            timeUntilReset: rateLimitCheck.timeUntilReset,
          },
          { status: 429 }
        );
      }
    }

    const code = generateOTP();
    await storeOTP(normalizedPhone, code);

    console.log('[SendOTP] Production - Calling sendOTP for', normalizedPhone);

    const smsSent = await sendOTP(normalizedPhone, code);
    
    if (!smsSent) {
      console.error(`[SendOTP] Production - Failed to send OTP to ${normalizedPhone}, but OTP was stored`);
    } else {
      console.log(`[SendOTP] Production - OTP sent successfully to ${normalizedPhone}`);
    }

    return NextResponse.json({
      success: true,
      message: 'کد تأیید ارسال شد',
    });
  } catch (error: any) {
    console.error('[SendOTP] Production - Error sending OTP:', error);
    return NextResponse.json(
      { error: 'خطا در ارسال کد تأیید', message: error.message },
      { status: 500 }
    );
  }
}

