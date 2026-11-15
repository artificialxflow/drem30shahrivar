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
    where: { startAt: { lte: now } },
    orderBy: { startAt: 'desc' },
    take: 20,
    select: {
      id: true,
      title: true,
      startAt: true,
      endAt: true,
      status: true,
      preventRetake: true,
    },
  });

  const results = await prisma.managedExamResult.findMany({
    where: { studentId: user.id },
    select: { managedExamId: true, submittedAt: true },
  });
  const resultMap = new Map(results.map((r) => [r.managedExamId, r]));

  const items = [];
  for (const exam of exams) {
    if (!(await isStudentEligible(exam.id, user.id))) continue;
    const status = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt, now);
    const result = resultMap.get(exam.id);
    const hasSubmitted = Boolean(result?.submittedAt);
    const canTake = status === 'ongoing' && (!hasSubmitted || !exam.preventRetake);
    if (status === 'ongoing' && canTake) {
      items.push({
        id: exam.id,
        title: exam.title,
        endAt: exam.endAt,
        status: 'ongoing' as const,
      });
    }
  }

  return NextResponse.json({ success: true, activeExams: items });
}