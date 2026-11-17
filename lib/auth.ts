import { SignJWT, jwtVerify } from 'jose';
import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import prisma from './prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRY_DAYS = 30;

export interface JWTPayload {
  userId: string;
  phone: string;
  role: string;
  iat: number;
  exp: number;
}

// Convert secret string to Uint8Array for jose
function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(JWT_SECRET);
}

/**
 * Generate JWT token for user (Edge Runtime compatible)
 * @param userId User ID
 * @param phone User phone number
 * @param role User role
 * @returns JWT token string
 */
export async function generateJWT(userId: string, phone: string, role: string = 'student'): Promise<string> {
  const secretKey = getSecretKey();
  const now = Math.floor(Date.now() / 1000);
  
  const token = await new SignJWT({
    userId,
    phone,
    role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(now + JWT_EXPIRY_DAYS * 24 * 60 * 60)
    .sign(secretKey);

  return token;
}

/**
 * Verify JWT token (Edge Runtime compatible)
 * @param token JWT token string
 * @returns Decoded payload or null if invalid
 */
export async function verifyJWT(token: string): Promise<JWTPayload | null> {
  try {
    const secretKey = getSecretKey();
    const { payload } = await jwtVerify(token, secretKey);
    
    return {
      userId: payload.userId as string,
      phone: payload.phone as string,
      role: (payload.role as string) || 'student',
      iat: payload.iat as number,
      exp: payload.exp as number,
    };
  } catch {
    return null;
  }
}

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
    // Extract token from request
    const cookieStore = await cookies();
    const tokenCookie = cookieStore.get('auth_token');
    token = tokenCookie?.value;

    // Fallback to Authorization header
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
    // Get user from database using userId from JWT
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

