import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  await prisma.studentStudyPlan.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const action = request.nextUrl.searchParams.get('action');
  if (action !== 'duplicate') {
    return NextResponse.json({ error: 'action نامعتبر' }, { status: 400 });
  }
  const source = await prisma.studentStudyPlan.findUnique({
    where: { id },
    include: { assignments: true },
  });
  if (!source) return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });

  const copy = await prisma.studentStudyPlan.create({
    data: {
      studentId: source.studentId,
      major: source.major,
      gradeKey: source.gradeKey,
      startAt: source.startAt,
      dueAt: source.dueAt,
      status: 'active',
      assignments: {
        create: source.assignments.map((a) => ({
          title: a.title,
          status: a.status,
          dueAt: a.dueAt,
        })),
      },
    },
  });
  return NextResponse.json({ success: true, plan: copy }, { status: 201 });
}
