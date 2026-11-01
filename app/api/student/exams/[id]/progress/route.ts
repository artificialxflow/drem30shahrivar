import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'student') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const { id } = await params;
  const exam = await prisma.managedExam.findUnique({ where: { id } });
  if (!exam) {
    return NextResponse.json({ error: 'آزمون یافت نشد' }, { status: 404 });
  }

  const status = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt);
  if (status !== 'ongoing') {
    return NextResponse.json({ error: 'آزمون در جریان نیست' }, { status: 400 });
  }

  const enrollmentCount = await prisma.managedExamEnrollment.count({
    where: { managedExamId: id },
  });
  if (enrollmentCount > 0) {
    const ok = await prisma.managedExamEnrollment.findUnique({
      where: { managedExamId_studentId: { managedExamId: id, studentId: user.id } },
    });
    if (!ok) {
      return NextResponse.json({ error: 'شما در این آزمون ثبت‌نام نشده‌اید' }, { status: 403 });
    }
  }

  const body = await request.json();
  const now = new Date();
  const currentQuestionIndex =
    typeof body.currentQuestionIndex === 'number' ? body.currentQuestionIndex : 0;
  const answersDraft = Array.isArray(body.answers) ? body.answers : undefined;

  const existing = await prisma.managedExamResult.findUnique({
    where: { managedExamId_studentId: { managedExamId: id, studentId: user.id } },
  });

  if (existing?.submittedAt && exam.preventRetake) {
    return NextResponse.json({ error: 'پاسخ قبلاً ثبت شده' }, { status: 400 });
  }

  const data = {
    status: 'in_progress' as const,
    startedAt: existing?.startedAt ?? now,
    lastHeartbeatAt: now,
    currentQuestionIndex,
    answersDraft: answersDraft ?? existing?.answersDraft ?? null,
  };

  const result = existing
    ? await prisma.managedExamResult.update({
        where: { id: existing.id },
        data,
      })
    : await prisma.managedExamResult.create({
        data: {
          managedExamId: id,
          studentId: user.id,
          ...data,
        },
      });

  return NextResponse.json({ success: true, result });
}
