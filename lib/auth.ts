import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import prisma from './prisma';
import { generateJWT, verifyJWT, type JWTPayload } from '@/lib/auth/jwtCore';

export type { JWTPayload };
export { generateJWT, verifyJWT };

/**
 * Get user from JWT token (stateless - no session in DB)
 * @param token JWT token string or NextRequest
 * @returns User object or null if not found
 */
export async function getUserFromJWT(tokenOrRequest: string | NextRequest) {
  let token: string | undefined;

  if (typeof tokenOrRequest === 'string') {
    token = tokenOrRequest;
  } else {
    const cookieStore = await cookies();
    const tokenCookie = cookieStore.get('auth_token');
    token = tokenCookie?.value;

    if (!token) {
      const authHeader = tokenOrRequest.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }
  }

  if (!token) {
    return null;
  }

  const payload = await verifyJWT(token);

  if (!payload) {
    return null;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (user && user.isActive === false) {
      return null;
    }

    return user;
  } catch (error) {
    console.error('Error getting user from JWT:', error);
    return null;
  }
}