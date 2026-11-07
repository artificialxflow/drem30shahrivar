import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';
import { getManagedExamGrading } from '@/lib/managedExam/loadGrading';
import { scoreStudentAnswers } from '@/lib/managedExam/answerKey';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'student') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const { id } = await params;
  const grading = await getManagedExamGrading(id);
  const exam = grading?.exam;
  if (!exam) {
    return NextResponse.json({ error: 'آزمون یافت نشد' }, { status: 404 });
  }

  const status = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt);
  if (status !== 'ongoing') {
    return NextResponse.json({ error: 'زمان شرکت در این آزمون نیست' }, { status: 400 });
  }

  const existing = await prisma.managedExamResult.findUnique({
    where: { managedExamId_studentId: { managedExamId: id, studentId: user.id } },
  });
  if (existing && exam.preventRetake) {
    return NextResponse.json({ error: 'پاسخ قبلاً ثبت شده است' }, { status: 400 });
  }

  const body = await request.json();
  const answers = Array.isArray(body.answers) ? body.answers.map(String) : [];
  const score =
    scoreStudentAnswers(grading?.mergedJson ?? null, grading?.legacyKey ?? exam.answerKey, answers) ??
    (typeof body.score === 'number' ? body.score : null);

  const payload = {
    answers,
    score,
    status: 'completed' as const,
    submittedAt: new Date(),
    answersDraft: answers,
    currentQuestionIndex: answers.length,
  };

  const result = existing
    ? await prisma.managedExamResult.update({
        where: { id: existing.id },
        data: payload,
      })
    : await prisma.managedExamResult.create({
        data: {
          managedExamId: id,
          studentId: user.id,
          ...payload,
        },
      });

  return NextResponse.json({ success: true, result });
}
