import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const body = await request.json();
  const book = await prisma.studyBook.update({
    where: { id },
    data: {
      title: body.title != null ? String(body.title) : undefined,
      defaultDurationHours:
        body.defaultDurationHours != null ? Number(body.defaultDurationHours) : undefined,
    },
    include: { items: { orderBy: { sortOrder: 'asc' } } },
  });
  return NextResponse.json({ success: true, book });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  await prisma.studyBook.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
