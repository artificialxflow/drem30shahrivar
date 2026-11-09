import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getUserFromJWT } from '@/lib/auth';
import { capabilitiesForRole } from '@/lib/auth/capabilities';

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const tokenCookie = cookieStore.get('auth_token');
    let token = tokenCookie?.value;

    if (!token) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }
    
    if (!token) {
      return NextResponse.json(
        { error: 'توکن احراز هویت یافت نشد' },
        { status: 401 }
      );
    }

    const user = await getUserFromJWT(token);

    if (!user) {
      return NextResponse.json(
        { error: 'کاربر یافت نشد' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        isVerified: user.isVerified,
        role: user.role,
      },
      capabilities: capabilitiesForRole(user.role),
    });
  } catch (error: any) {
    console.error('Error getting user:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت اطلاعات کاربر', message: error.message },
      { status: 500 }
    );
  }
}

