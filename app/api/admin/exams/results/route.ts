import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const managedExamId = request.nextUrl.searchParams.get('managedExamId');

  const results = await prisma.managedExamResult.findMany({
    where: managedExamId ? { managedExamId } : undefined,
    include: {
      student: { select: { id: true, name: true, phone: true } },
      managedExam: {
        select: {
          id: true,
          title: true,
          audience: true,
          answerKey: true,
          examPacks: { include: { questionPack: { select: { questionCount: true } } } },
        },
      },
    },
    orderBy: { submittedAt: 'desc' },
    take: 200,
  });

  const rows = results.map((r) => ({
    id: r.id,
    examId: r.managedExamId,
    examTitle: r.managedExam.title,
    audience: r.managedExam.audience,
    studentId: r.studentId,
    studentName: r.student.name || r.student.phone,
    score: r.score,
    questionCount:
      r.managedExam.examPacks.reduce((s, ep) => s + (ep.questionPack.questionCount || 0), 0) ||
      r.managedExam.answerKey?.trim().length ||
      0,
    submittedAt: r.submittedAt,
  }));

  return NextResponse.json({ success: true, rows });
}
