import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';
import { writeAdminAuditLog } from '@/lib/admin/writeAuditLog';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const exam = await prisma.managedExam.findUnique({
    where: { id },
    include: {
      examPacks: {
        orderBy: { sortOrder: 'asc' },
        include: { questionPack: true },
      },
      enrollments: { include: { student: { select: { id: true, name: true, phone: true, major: true, gradeKey: true } } } },
      results: {
        include: { student: { select: { id: true, name: true, phone: true } } },
        orderBy: { submittedAt: 'desc' },
      },
    },
  });
  if (!exam) return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });

  const packs = exam.examPacks.map((ep) => ({
    id: ep.id,
    packId: ep.questionPackId,
    title: ep.questionPack.title,
    lesson: ep.questionPack.lesson,
    grade: ep.questionPack.grade,
    questionCount: ep.questionPack.questionCount,
    durationMinutes: ep.durationOverrideMinutes ?? ep.questionPack.durationMinutes,
    bookletIndex: ep.bookletIndex,
  }));

  const totalQuestions = packs.reduce((s, p) => s + (p.questionCount || 0), 0);
  const totalMinutes = packs.reduce((s, p) => s + (p.durationMinutes || 0), 0);
  const bookletCount = new Set(packs.map((p) => p.bookletIndex)).size || 1;

  const ranked = exam.results
    .filter((r) => r.score != null)
    .map((r, idx) => ({
      rank: idx + 1,
      studentId: r.studentId,
      name: r.student.name || r.student.phone,
      score: r.score,
      startedAt: r.startedAt,
    }));

  return NextResponse.json({
    success: true,
    exam: {
      ...exam,
      status: resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt),
      packs,
      stats: {
        totalQuestions,
        totalMinutes,
        bookletCount,
        participantCount: exam.enrollments.length,
      },
    },
    results: ranked,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const exam = await prisma.managedExam.findUnique({ where: { id } });
  if (!exam) return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });

  const body = await request.json();
  const data: Record<string, unknown> = {};
  if (body.title != null) data.title = String(body.title).trim();
  if (body.audience != null) data.audience = String(body.audience).trim();
  if (body.startAt) data.startAt = new Date(body.startAt);
  if (body.endAt) data.endAt = new Date(body.endAt);
  if (body.status === 'draft') data.status = 'draft';
  if (body.status === 'scheduled') data.status = 'scheduled';

  const updated = await prisma.managedExam.update({ where: { id }, data });
  await writeAdminAuditLog({
    actorId: user.id,
    action: 'managed_exam.patch',
    entityType: 'managed_exam',
    entityId: id,
    payload: { fields: Object.keys(data) },
  });
  return NextResponse.json({ success: true, exam: updated });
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
  const exam = await prisma.managedExam.findUnique({
    where: { id },
    select: { id: true, title: true },
  });
  if (!exam) return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });

  await prisma.managedExam.delete({ where: { id } });
  await writeAdminAuditLog({
    actorId: user.id,
    action: 'managed_exam.delete',
    entityType: 'managed_exam',
    entityId: id,
    payload: { title: exam.title },
  });

  return NextResponse.json({ success: true });
}
