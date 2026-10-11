import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const [examCount, submissionCount, exams] = await Promise.all([
    prisma.managedExam.count(),
    prisma.managedExamResult.count(),
    prisma.managedExam.findMany({
      select: { answerKey: true },
    }),
  ]);

  let estimatedQuestions = 0;
  for (const e of exams) {
    if (e.answerKey) estimatedQuestions += e.answerKey.trim().length;
  }

  const studentCount = await prisma.user.count({ where: { role: 'student' } });

  return NextResponse.json({
    success: true,
    stats: {
      examCount,
      submissionCount,
      estimatedQuestions,
      studentCount,
      absentTrackingEnabled: false,
    },
  });
}
