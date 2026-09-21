import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ childId: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || (user.role !== 'parent' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { childId } = await params;
  await prisma.parentChild.delete({
    where: { parentId_childId: { parentId: user.id, childId } },
  });
  return NextResponse.json({ success: true });
}
