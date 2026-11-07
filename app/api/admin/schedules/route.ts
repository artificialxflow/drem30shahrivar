import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

function countByStatus(assignments: { status: string }[]) {
  const base = { overdue: 0, done: 0, inProgress: 0, pending: 0 };
  for (const a of assignments) {
    if (a.status === 'overdue') base.overdue += 1;
    else if (a.status === 'done') base.done += 1;
    else if (a.status === 'in_progress') base.inProgress += 1;
    else base.pending += 1;
  }
  return base;
}

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const view = request.nextUrl.searchParams.get('view');
  if (view === 'students') {
    const students = await prisma.user.findMany({
      where: { role: 'student' },
      select: { id: true, name: true, phone: true, gradeKey: true, major: true },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ success: true, students });
  }

  const plans = await prisma.studentStudyPlan.findMany({
    include: {
      student: { select: { id: true, name: true, phone: true, gradeKey: true } },
      assignments: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  const rows = plans.map((p) => ({
    id: p.id,
    studentId: p.studentId,
    studentName: p.student.name || p.student.phone,
    gradeKey: p.student.gradeKey,
    startAt: p.startAt.toISOString(),
    dueAt: p.dueAt.toISOString(),
    status: p.status,
    assignmentCounts: countByStatus(p.assignments),
  }));

  return NextResponse.json({ success: true, plans: rows });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const body = await request.json();
  const studentId = String(body.studentId || '').trim();
  const startAt = body.startAt ? new Date(body.startAt) : null;
  const dueAt = body.dueAt ? new Date(body.dueAt) : null;
  if (!studentId || !startAt || !dueAt) {
    return NextResponse.json({ error: 'studentId و تاریخ‌ها الزامی است' }, { status: 400 });
  }
  const topics: string[] = Array.isArray(body.topics)
    ? body.topics.map((x: unknown) => String(x)).filter((t: string) => t.trim())
    : String(body.topicsText || '')
        .split('\n')
        .map((t: string) => t.trim())
        .filter(Boolean);

  const plan = await prisma.studentStudyPlan.create({
    data: {
      studentId,
      major: body.major ? String(body.major) : null,
      gradeKey: body.gradeKey ? String(body.gradeKey) : null,
      startAt,
      dueAt,
      examNotes: body.examNotes ? String(body.examNotes) : null,
      teacherNotes: body.teacherNotes ? String(body.teacherNotes) : null,
      ...(topics.length
        ? {
            topics: {
              create: topics.map((title, sortOrder) => ({
                title,
                sortOrder,
                curriculumItemId: null,
              })),
            },
            assignments: {
              create: topics.map((title) => ({
                title,
                status: 'pending',
                dueAt,
              })),
            },
          }
        : {}),
    },
    include: { assignments: true, topics: true },
  });
  return NextResponse.json({ success: true, plan }, { status: 201 });
}
