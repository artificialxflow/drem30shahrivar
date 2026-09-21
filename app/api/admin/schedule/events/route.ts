import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const events = await prisma.scheduleEvent.findMany({ orderBy: { startAt: 'asc' } });
  return NextResponse.json({ success: true, events });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const body = await request.json();
  const title = String(body.title || '').trim();
  const startAt = body.startAt ? new Date(body.startAt) : null;
  const endAt = body.endAt ? new Date(body.endAt) : null;
  if (!title || !startAt || !endAt || Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
    return NextResponse.json({ error: 'ورودی نامعتبر است' }, { status: 400 });
  }
  const event = await prisma.scheduleEvent.create({
    data: {
      title,
      classGroup: body.classGroup ? String(body.classGroup) : null,
      startAt,
      endAt,
      createdById: user.id,
    },
  });
  return NextResponse.json({ success: true, event }, { status: 201 });
}
