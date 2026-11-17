import { SignJWT, jwtVerify } from 'jose';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRY_DAYS = 30;

export interface JWTPayload {
  userId: string;
  phone: string;
  role: string;
  iat: number;
  exp: number;
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(JWT_SECRET);
}

export async function generateJWT(
  userId: string,
  phone: string,
  role: string = 'student',
): Promise<string> {
  const secretKey = getSecretKey();
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({
    userId,
    phone,
    role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(now + JWT_EXPIRY_DAYS * 24 * 60 * 60)
    .sign(secretKey);
}

/** بدون وابستگی به next/headers — امن برای server.ts و signaling */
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