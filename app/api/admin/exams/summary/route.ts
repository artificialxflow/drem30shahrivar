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
      select: {
        answerKey: true,
        examPacks: { include: { questionPack: { select: { questionCount: true } } } },
      },
    }),
  ]);

  let estimatedQuestions = 0;
  for (const e of exams) {
    const fromPacks = e.examPacks.reduce((s, ep) => s + (ep.questionPack.questionCount || 0), 0);
    estimatedQuestions += fromPacks || e.answerKey?.trim().length || 0;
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
