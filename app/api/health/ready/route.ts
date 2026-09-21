import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      success: true,
      status: 'ready',
      checks: {
        database: 'ok',
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        status: 'not-ready',
        checks: {
          database: 'failed',
          error: error instanceof Error ? error.message : 'unknown',
        },
      },
      { status: 503 }
    );
  }
}
