import { NextResponse } from 'next/server';
import { validateOTP, getBypassPhones } from '@/lib/otp';
import { generateJWT } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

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
    const { phone, code } = body;

    if (!phone || !code) {
      return NextResponse.json(
        { error: 'شماره موبایل و کد تأیید الزامی است' },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhoneNumber(phone);

    const isValid = await validateOTP(normalizedPhone, code);
    
    if (!isValid) {
      return NextResponse.json(
        { error: 'کد تأیید نامعتبر یا منقضی شده است' },
        { status: 401 }
      );
    }

    const isBypassAdmin = getBypassPhones().includes(normalizedPhone);
    const roleForUser = isBypassAdmin ? 'admin' : undefined;

    let user = await prisma.user.findUnique({
      where: { phone: normalizedPhone },
    });

    if (user && user.isActive === false) {
      return NextResponse.json(
        { error: 'این حساب غیرفعال شده است. با پشتیبانی تماس بگیرید.' },
        { status: 403 },
      );
    }

    if (!user) {
      user = await prisma.user.create({
        data: {
          phone: normalizedPhone,
          isVerified: true,
          lastLoginAt: new Date(),
          ...(roleForUser && { role: roleForUser }),
        },
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          lastLoginAt: new Date(),
          ...(roleForUser && { role: roleForUser }),
        },
      });
    }

    const token = await generateJWT(user.id, user.phone, user.role);

    const response = NextResponse.json({
      success: true,
      message: 'ورود موفقیت‌آمیز بود',
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        isVerified: user.isVerified,
        role: user.role,
      },
    });

    const isProduction = process.env.NODE_ENV === 'production';
    const cookieOptions: any = {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax' as const,
      maxAge: 60 * 60 * 24 * 30, // 30 days in seconds
      path: '/',
    };

    response.cookies.set('auth_token', token, cookieOptions);

    return response;
  } catch (error: any) {
    console.error('Error verifying OTP:', error);
    return NextResponse.json(
      { error: 'خطا در تأیید کد', message: error.message },
      { status: 500 }
    );
  }
}

