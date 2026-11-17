import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

async function isStudentEligible(examId: string, studentId: string): Promise<boolean> {
  const count = await prisma.managedExamEnrollment.count({
    where: { managedExamId: examId },
  });
  if (count === 0) return true;
  const enrolled = await prisma.managedExamEnrollment.findUnique({
    where: { managedExamId_studentId: { managedExamId: examId, studentId } },
  });
  return Boolean(enrolled);
}

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'student') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const now = new Date();
  const exams = await prisma.managedExam.findMany({
    where: {
      status: { notIn: ['draft', 'cancelled'] },
    },
    orderBy: { startAt: 'desc' },
    take: 50,
  });

  const results = await prisma.managedExamResult.findMany({
    where: { studentId: user.id },
  });
  const resultMap = new Map(results.map((r) => [r.managedExamId, r]));

  const list = [];
  for (const exam of exams) {
    const eligible = await isStudentEligible(exam.id, user.id);
    if (!eligible) continue;

    const status = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt, now);
    const result = resultMap.get(exam.id);
    const hasSubmitted = Boolean(result?.submittedAt);
    const showAnswer =
      status === 'finished' && exam.showAnswerAfterEnd && Boolean(exam.answerPdfName);
    const statusFa =
      status === 'scheduled'
        ? 'زمان‌بندی شده'
        : status === 'ongoing'
          ? 'در حال برگزاری'
          : status === 'finished'
            ? 'پایان یافته'
            : status;

    list.push({
      id: exam.id,
      title: exam.title,
      audience: exam.audience,
      startAt: exam.startAt,
      endAt: exam.endAt,
      status,
      statusLabel: statusFa,
      questionPdfName: exam.questionPdfName,
      answerPdfUrl: showAnswer
        ? `/api/student/exams/file?examId=${encodeURIComponent(exam.id)}&kind=answer`
        : null,
      hasSubmitted,
      score: result?.score ?? null,
      canTake: status === 'ongoing' && (!hasSubmitted || !exam.preventRetake),
      showAnswerAfterEnd: exam.showAnswerAfterEnd,
    });
  }

  const statusOrder: Record<string, number> = { ongoing: 0, scheduled: 1, finished: 2 };
  list.sort((a, b) => {
    const oa = statusOrder[a.status] ?? 9;
    const ob = statusOrder[b.status] ?? 9;
    if (oa !== ob) return oa - ob;
    return new Date(b.startAt).getTime() - new Date(a.startAt).getTime();
  });

  return NextResponse.json({ success: true, exams: list });
}
