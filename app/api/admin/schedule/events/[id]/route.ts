import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  const body = await request.json();
  const updated = await prisma.scheduleEvent.update({
    where: { id },
    data: {
      title: body.title ?? undefined,
      classGroup: body.classGroup ?? undefined,
      startAt: body.startAt ? new Date(body.startAt) : undefined,
      endAt: body.endAt ? new Date(body.endAt) : undefined,
      status: body.status ?? undefined,
    },
  });
  return NextResponse.json({ success: true, event: updated });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  await prisma.scheduleEvent.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
