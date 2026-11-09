import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';
import { getManagedExamGrading } from '@/lib/managedExam/loadGrading';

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
  const examPackMeta = exam
    ? await prisma.managedExamPack.findMany({
        where: { managedExamId: exam.id },
        orderBy: { sortOrder: 'asc' },
      })
    : [];
  const bookletTotal = examPackMeta.length
    ? new Set(examPackMeta.map((p) => p.bookletIndex)).size
    : exam?.multiBooklet
      ? 2
      : 1;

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

  const gradingCtx = await getManagedExamGrading(exam.id);
  const maxScore = gradingCtx?.questionCount || exam.answerKey?.length || 5;
  const endMs = exam.endAt.getTime();
  const remainingSec = Math.max(0, Math.floor((endMs - now.getTime()) / 1000));
  const totalSec = Math.max(1, Math.floor((endMs - exam.startAt.getTime()) / 1000));

  const enrollments = await prisma.managedExamEnrollment.findMany({
    where: { managedExamId: exam.id },
    include: { student: { select: { id: true, name: true, phone: true } } },
  });

  const formatTime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
  };

  const resultByStudent = new Map(results.map((r) => [r.studentId, r]));

  const studentRows =
    enrollments.length > 0
      ? enrollments.map((e) => ({ student: e.student }))
      : results.map((r) => ({ student: r.student }));

  const rows = studentRows.map(({ student }) => {
    const r = resultByStudent.get(student.id);
    const progress = r?.submittedAt && r.score != null && maxScore > 0
      ? Math.min(100, Math.round((r.score / maxScore) * 100))
      : r?.startedAt
        ? Math.min(100, Math.round(((r.currentQuestionIndex || 0) / maxScore) * 100))
        : 0;
    const entranceMs = (exam.entranceDeadlineMinutes || 15) * 60 * 1000;
    const pastEntrance = now.getTime() > exam.startAt.getTime() + entranceMs;
    const status = r?.submittedAt
      ? ('finished' as const)
      : r?.startedAt
        ? ('running' as const)
        : pastEntrance
          ? ('absent' as const)
          : ('idle' as const);
    const bookletIndex = r?.currentBookletIndex ?? 1;
    return {
      id: student.id,
      name: student.name || student.phone,
      audience: exam.audience,
      status,
      progress,
      remaining: formatTime(remainingSec),
      total: formatTime(totalSec),
      bookletIndex,
      bookletTotal,
      bookletLabel: `دفترچه ${bookletIndex} از ${bookletTotal}`,
    };
  });

  const recentViolations = await prisma.managedExamSessionEvent.findMany({
    where: {
      managedExamId: exam.id,
      kind: { in: ['tab_hidden', 'window_blur'] },
    },
    orderBy: { createdAt: 'desc' },
    take: 15,
    include: { student: { select: { name: true, phone: true } } },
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
    recentViolations: recentViolations.map((e) => ({
      id: e.id,
      kind: e.kind,
      studentName: e.student.name || e.student.phone,
      at: e.createdAt.toISOString(),
    })),
    message:
      rows.length === 0
        ? 'آزمون فعال است؛ هنوز هیچ ارسالی در نتایج ثبت نشده.'
        : null,
  });
}
