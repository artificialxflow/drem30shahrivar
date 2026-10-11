import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });

  const now = new Date();
  const events = await prisma.scheduleEvent.findMany({
    where: { endAt: { gte: now } },
    orderBy: { startAt: 'asc' },
    take: 50,
  });

  return NextResponse.json({ success: true, events });
}
