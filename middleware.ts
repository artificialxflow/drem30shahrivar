import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJWT } from '@/lib/auth';

const publicRoutes = ['/', '/login'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public health/smoke endpoints (no auth)
  if (
    pathname === '/api/webrtc/health' ||
    pathname === '/api/webrtc/test-server' ||
    pathname === '/api/health/ready' ||
    pathname === '/api/ai/health'
  ) {
    return NextResponse.next();
  }

  // Allow static assets and API auth routes
  if (pathname.startsWith('/_next') || pathname.startsWith('/api/auth')) {
    return NextResponse.next();
  }

  // Check for authentication token in HttpOnly cookie
  const tokenCookie = request.cookies.get('auth_token');
  const token = tokenCookie?.value;

  // Allow static assets
  if (pathname.startsWith('/manifest.json') || pathname.match(/\.(svg|png|jpg|jpeg|gif|webp)$/)) {
    return NextResponse.next();
  }

  // If no token and trying to access protected route, redirect to login
  if (!token) {
    if (publicRoutes.includes(pathname)) {
      return NextResponse.next();
    }
    
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Verify JWT token
  const payload = await verifyJWT(token);
  
  // If user is authenticated and trying to access public routes, redirect to appropriate dashboard
  if (payload && (pathname === '/' || pathname === '/login')) {
    const dashboardPath = payload.role === 'admin' ? '/admin/dashboard'
      : payload.role === 'guard' ? '/admin/attendance'
      : payload.role === 'parent' ? '/parent/dashboard'
      : '/student/dashboard';
    return NextResponse.redirect(new URL(dashboardPath, request.url));
  }

  // Allow public routes only if user is NOT authenticated (or token is invalid)
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  if (!payload) {
    // Invalid token, redirect to login
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete('auth_token');
    return response;
  }

  // Check role-based access
  if (pathname.startsWith('/admin')) {
    // Skip if it's a static asset or API route
    if (pathname.startsWith('/admin/_next') || pathname.startsWith('/admin/api')) {
      return NextResponse.next();
    }
    
    const guardAttendanceOnly =
      payload.role === 'guard' &&
      (pathname === '/admin/attendance' || pathname.startsWith('/admin/attendance/'));
    if (payload.role !== 'admin' && !guardAttendanceOnly) {
      const dashboardPath =
        payload.role === 'parent'
          ? '/parent/dashboard'
          : payload.role === 'guard'
            ? '/admin/attendance'
            : '/student/dashboard';
      const dest = new URL(dashboardPath, request.url);
      dest.searchParams.set('access', 'admin_denied');
      return NextResponse.redirect(dest);
    }
    
    // Add user info to headers for admin routes
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', payload.userId);
    requestHeaders.set('x-user-phone', payload.phone);
    requestHeaders.set('x-user-role', payload.role);
    
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Check student routes
  if (pathname.startsWith('/student')) {
    if (payload.role !== 'student' && payload.role !== 'admin') {
      const dashboardPath = payload.role === 'parent' ? '/parent/dashboard' : '/admin/dashboard';
      return NextResponse.redirect(new URL(dashboardPath, request.url));
    }
  }

  // Check parent routes
  if (pathname.startsWith('/parent')) {
    if (payload.role !== 'parent' && payload.role !== 'admin') {
      const dashboardPath = payload.role === 'student' ? '/student/dashboard' : '/admin/dashboard';
      return NextResponse.redirect(new URL(dashboardPath, request.url));
    }
  }

  // For API routes, add user info to headers
  if (pathname.startsWith('/api/')) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', payload.userId);
    requestHeaders.set('x-user-phone', payload.phone);

    // Check admin access for /api/admin routes
    if (pathname.startsWith('/api/admin')) {
      const guardAttendanceApi =
        payload.role === 'guard' && pathname.startsWith('/api/admin/attendance');
      if (payload.role !== 'admin' && !guardAttendanceApi) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
      requestHeaders.set('x-user-role', payload.role);
    }

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

