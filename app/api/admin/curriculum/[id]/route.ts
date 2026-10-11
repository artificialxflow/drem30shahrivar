import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

async function deleteSubtree(id: string): Promise<void> {
  const children = await prisma.curriculumItem.findMany({ where: { parentId: id }, select: { id: true } });
  for (const child of children) {
    await deleteSubtree(child.id);
  }
  await prisma.curriculumItem.delete({ where: { id } });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const body = await request.json();
  const title = body.title != null ? String(body.title).trim() : undefined;
  if (title !== undefined && !title) {
    return NextResponse.json({ error: 'عنوان نامعتبر است' }, { status: 400 });
  }
  const item = await prisma.curriculumItem.update({
    where: { id },
    data: {
      title: title ?? undefined,
      gradeKey: body.gradeKey != null ? String(body.gradeKey) : undefined,
    },
  });
  return NextResponse.json({ success: true, item });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  await deleteSubtree(id);
  return NextResponse.json({ success: true });
}
