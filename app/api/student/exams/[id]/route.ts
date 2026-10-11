import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'student') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const { id } = await params;
  const exam = await prisma.managedExam.findUnique({ where: { id } });
  if (!exam) return NextResponse.json({ error: 'آزمون یافت نشد' }, { status: 404 });

  const status = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt);
  const result = await prisma.managedExamResult.findUnique({
    where: { managedExamId_studentId: { managedExamId: id, studentId: user.id } },
  });
  const hasSubmitted = Boolean(result);
  const canTake =
    status === 'ongoing' && (!hasSubmitted || !exam.preventRetake);
  const showAnswer =
    status === 'finished' && exam.showAnswerAfterEnd && Boolean(exam.answerPdfName);

  return NextResponse.json({
    success: true,
    exam: {
      id: exam.id,
      title: exam.title,
      startAt: exam.startAt,
      endAt: exam.endAt,
      status,
      questionCount: exam.answerKey?.trim().length || 0,
      questionPdfName: exam.questionPdfName,
      questionPdfUrl:
        status === 'ongoing' && exam.questionPdfName
          ? `/api/student/exams/file?examId=${encodeURIComponent(exam.id)}&kind=question`
          : null,
      answerPdfUrl: showAnswer
        ? `/api/student/exams/file?examId=${encodeURIComponent(exam.id)}&kind=answer`
        : null,
      showAnswerAfterEnd: exam.showAnswerAfterEnd,
      hasSubmitted,
      score: result?.score ?? null,
      canTake,
    },
  });
}
