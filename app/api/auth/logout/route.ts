import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const response = NextResponse.json({
      success: true,
      message: 'خروج موفقیت‌آمیز بود',
    });

    const isProduction = process.env.NODE_ENV === 'production';
    response.cookies.set('auth_token', '', {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Error logging out:', error);
    return NextResponse.json(
      { error: 'خطا در خروج', message: error.message },
      { status: 500 }
    );
  }
}

