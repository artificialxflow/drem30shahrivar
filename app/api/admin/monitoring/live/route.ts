import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const now = new Date();
  const exams = await prisma.managedExam.findMany({
    orderBy: { startAt: 'desc' },
    take: 20,
  });

  const ongoing = exams.filter(
    (e) => resolveManagedExamStatus(e.status, e.startAt, e.endAt, now) === 'ongoing',
  );

  const exam = ongoing[0] ?? null;
  if (!exam) {
    return NextResponse.json({
      success: true,
      exam: null,
      rows: [],
      message: 'اکنون آزمون با وضعیت «در حال برگزاری» در پایگاه داده نیست.',
    });
  }

  const results = await prisma.managedExamResult.findMany({
    where: { managedExamId: exam.id },
    include: { student: { select: { id: true, name: true, phone: true } } },
    orderBy: { submittedAt: 'desc' },
  });

  const maxScore = exam.answerKey?.length || 1;
  const endMs = exam.endAt.getTime();
  const remainingSec = Math.max(0, Math.floor((endMs - now.getTime()) / 1000));
  const totalSec = Math.max(1, Math.floor((endMs - exam.startAt.getTime()) / 1000));

  const formatTime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
  };

  const rows = results.map((r) => {
    const progress =
      r.score != null && maxScore > 0
        ? Math.min(100, Math.round((r.score / maxScore) * 100))
        : 0;
    return {
      id: r.studentId,
      name: r.student.name || r.student.phone,
      audience: exam.audience,
      status: r.submittedAt ? 'finished' as const : 'running' as const,
      progress,
      remaining: formatTime(remainingSec),
      total: formatTime(totalSec),
    };
  });

  return NextResponse.json({
    success: true,
    exam: {
      id: exam.id,
      title: exam.title,
      audience: exam.audience,
      endAt: exam.endAt.toISOString(),
    },
    rows,
    message:
      rows.length === 0
        ? 'آزمون فعال است؛ هنوز هیچ ارسالی در نتایج ثبت نشده.'
        : null,
  });
}
