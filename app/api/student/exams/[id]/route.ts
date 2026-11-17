import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';
import { getManagedExamGrading } from '@/lib/managedExam/loadGrading';
import { buildAnswerCompare } from '@/lib/managedExam/compareAnswers';
import { parseAnswerKeyJson } from '@/lib/managedExam/answerKey';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'student') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const { id } = await params;
  const enrollmentCount = await prisma.managedExamEnrollment.count({ where: { managedExamId: id } });
  if (enrollmentCount > 0) {
    const enrolled = await prisma.managedExamEnrollment.findUnique({
      where: { managedExamId_studentId: { managedExamId: id, studentId: user.id } },
    });
    if (!enrolled) {
      return NextResponse.json({ error: 'شما در لیست شرکت‌کنندگان این آزمون نیستید' }, { status: 403 });
    }
  }
  const grading = await getManagedExamGrading(id);
  const exam = grading?.exam;
  if (!exam) return NextResponse.json({ error: 'آزمون یافت نشد' }, { status: 404 });
  if (exam.status === 'draft' || exam.status === 'cancelled') {
    return NextResponse.json({ error: 'آزمون در دسترس نیست' }, { status: 404 });
  }
  const questionCount = grading?.questionCount ?? 0;
  if (questionCount < 1) {
    return NextResponse.json(
      { error: 'آزمون ناقص است؛ با مدرسه تماس بگیرید' },
      { status: 409 },
    );
  }

  const status = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt);
  const result = await prisma.managedExamResult.findUnique({
    where: { managedExamId_studentId: { managedExamId: id, studentId: user.id } },
  });
  const hasSubmitted = Boolean(result?.submittedAt);
  const canTake =
    status === 'ongoing' && (!hasSubmitted || !exam.preventRetake);
  const showAnswer =
    status === 'finished' && exam.showAnswerAfterEnd && Boolean(exam.answerPdfName);
  const showWorkbookCorrect =
    hasSubmitted && (status === 'finished' ? exam.showAnswerAfterEnd : false);
  const mergedKey = grading?.mergedJson ?? {};
  const compare =
    hasSubmitted && result?.answers
      ? buildAnswerCompare(mergedKey, parseAnswerKeyJson(result.answers) ?? {})
      : null;

  return NextResponse.json({
    success: true,
    exam: {
      id: exam.id,
      title: exam.title,
      startAt: exam.startAt,
      endAt: exam.endAt,
      status,
      questionCount,
      answerFormat: 'options_1_4',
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
      compare,
      showWorkbookCorrect,
    },
  });
}
