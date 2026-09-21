import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const items = await prisma.curriculumItem.findMany({ orderBy: { createdAt: 'asc' } });
  return NextResponse.json({ success: true, items });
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
  const item = await prisma.curriculumItem.create({
    data: {
      title,
      type,
      parentId: body.parentId ? String(body.parentId) : null,
      gradeKey: body.gradeKey ? String(body.gradeKey) : null,
    },
  });
  return NextResponse.json({ success: true, item }, { status: 201 });
}
