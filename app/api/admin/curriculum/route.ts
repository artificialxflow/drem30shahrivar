import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { buildCurriculumTree } from '@/lib/curriculum/buildTree';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const items = await prisma.curriculumItem.findMany({ orderBy: { createdAt: 'asc' } });
  const tree = buildCurriculumTree(items);
  return NextResponse.json({ success: true, items, tree });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const body = await request.json();
  const title = String(body.title || '').trim();
  const type = String(body.type || '').trim();
  if (!title || !['grade', 'subject', 'chapter'].includes(type)) {
    return NextResponse.json({ error: 'ورودی نامعتبر است' }, { status: 400 });
  }
  const parentId = body.parentId ? String(body.parentId) : null;
  let gradeKey = body.gradeKey ? String(body.gradeKey) : null;
  if (type === 'grade') {
    gradeKey = gradeKey || `grade-${Date.now()}`;
  } else if (type === 'subject' && parentId) {
    const parent = await prisma.curriculumItem.findUnique({ where: { id: parentId } });
    gradeKey = parent?.gradeKey ?? gradeKey;
  } else if (type === 'chapter' && parentId) {
    const parent = await prisma.curriculumItem.findUnique({ where: { id: parentId } });
    gradeKey = parent?.gradeKey ?? gradeKey;
  }

  const item = await prisma.curriculumItem.create({
    data: {
      title,
      type,
      parentId,
      gradeKey,
    },
  });
  return NextResponse.json({ success: true, item }, { status: 201 });
}
