import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  const body = await request.json();
  const text = body.text != null ? String(body.text).trim() : undefined;
  const message = await prisma.quickMessage.update({
    where: { id },
    data: { text: text || undefined, sortOrder: body.sortOrder != null ? Number(body.sortOrder) : undefined },
  });
  return NextResponse.json({ success: true, message });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  await prisma.quickMessage.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
