import prisma from '@/lib/prisma';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';
import { getManagedExamGrading } from '@/lib/managedExam/loadGrading';
import {
  computeMonitorProgressPercent,
  countAnsweredInDraft,
  formatMonitorTime,
  resolveMonitorStatus,
} from '@/lib/managedExam/monitorProgress';

export type LiveMonitorRow = {
  id: string;
  name: string;
  audience: string;
  status: 'running' | 'finished' | 'absent' | 'idle';
  progress: number;
  progressPercent: number;
  answeredCount: number;
  questionCount: number;
  remaining: string;
  total: string;
  bookletIndex: number;
  bookletTotal: number;
  bookletLabel: string;
  lastHeartbeatAt: string | null;
  violationCount: number;
};

export type LiveMonitorSummary = {
  enrolled: number;
  submitted: number;
  running: number;
  idle: number;
  absent: number;
  avgAnswerProgress: number;
  submittedPercent: number;
};

export type LiveMonitorPayload = {
  success: true;
  exam: {
    id: string;
    title: string;
    audience: string;
    endAt: string;
    startAt: string;
  } | null;
  ongoingExams: { id: string; title: string; audience: string }[];
  rows: LiveMonitorRow[];
  summary: LiveMonitorSummary | null;
  recentViolations: {
    id: string;
    kind: string;
    studentName: string;
    at: string;
  }[];
  message: string | null;
};

export async function listOngoingExams(now = new Date()) {
  const exams = await prisma.managedExam.findMany({
    where: { status: { notIn: ['draft', 'cancelled'] }, isTest: false },
    orderBy: { startAt: 'desc' },
    take: 40,
  });
  return exams.filter((e) => resolveManagedExamStatus(e.status, e.startAt, e.endAt, now) === 'ongoing');
}

export async function buildLiveMonitorPayload(
  requestedExamId: string | null,
  now = new Date(),
): Promise<LiveMonitorPayload> {
  const ongoingExams = await listOngoingExams(now);
  const ongoingList = ongoingExams.map((e) => ({
    id: e.id,
    title: e.title,
    audience: e.audience,
  }));

  let exam =
    (requestedExamId ? ongoingExams.find((e) => e.id === requestedExamId) : null) ??
    ongoingExams[0] ??
    null;

  if (!exam) {
    return {
      success: true,
      exam: null,
      ongoingExams: ongoingList,
      rows: [],
      summary: null,
      recentViolations: [],
      message: 'اکنون آزمون با وضعیت «در حال برگزاری» در پایگاه داده نیست.',
    };
  }

  const examPackMeta = await prisma.managedExamPack.findMany({
    where: { managedExamId: exam.id },
    orderBy: { sortOrder: 'asc' },
  });
  const bookletTotal = examPackMeta.length
    ? new Set(examPackMeta.map((p) => p.bookletIndex)).size
    : exam.multiBooklet
      ? 2
      : 1;

  const gradingCtx = await getManagedExamGrading(exam.id);
  const questionCount = Math.max(1, gradingCtx?.questionCount ?? 0);

  const results = await prisma.managedExamResult.findMany({
    where: { managedExamId: exam.id },
    include: { student: { select: { id: true, name: true, phone: true } } },
  });

  const enrollments = await prisma.managedExamEnrollment.findMany({
    where: { managedExamId: exam.id },
    include: { student: { select: { id: true, name: true, phone: true } } },
  });

  const violationCounts = await prisma.managedExamSessionEvent.groupBy({
    by: ['studentId'],
    where: {
      managedExamId: exam.id,
      kind: { in: ['tab_hidden', 'window_blur'] },
    },
    _count: { _all: true },
  });
  const violationsByStudent = new Map(
    violationCounts.map((v) => [v.studentId, v._count._all]),
  );

  const endMs = exam.endAt.getTime();
  const remainingSec = Math.max(0, Math.floor((endMs - now.getTime()) / 1000));
  const totalSec = Math.max(1, Math.floor((endMs - exam.startAt.getTime()) / 1000));
  const remaining = formatMonitorTime(remainingSec);
  const total = formatMonitorTime(totalSec);

  const resultByStudent = new Map(results.map((r) => [r.studentId, r]));
  const studentIds = new Set<string>();
  const roster: { student: { id: string; name: string | null; phone: string } }[] = [];

  for (const e of enrollments) {
    if (!studentIds.has(e.studentId)) {
      studentIds.add(e.studentId);
      roster.push({ student: e.student });
    }
  }
  for (const r of results) {
    if (r.startedAt && !studentIds.has(r.studentId)) {
      studentIds.add(r.studentId);
      roster.push({ student: r.student });
    }
  }

  const examLike = {
    startAt: exam.startAt,
    endAt: exam.endAt,
    entranceDeadlineMinutes: exam.entranceDeadlineMinutes,
    audience: exam.audience,
    multiBooklet: exam.multiBooklet,
  };

  const rows: LiveMonitorRow[] = roster.map(({ student }) => {
    const r = resultByStudent.get(student.id);
    const status = resolveMonitorStatus(r, examLike, now);
    const progressPercent = computeMonitorProgressPercent(r, questionCount);
    const answeredCount = r
      ? countAnsweredInDraft(r.answersDraft, r.answers, questionCount)
      : 0;
    const bookletIndex = r?.currentBookletIndex ?? 1;
    return {
      id: student.id,
      name: student.name || student.phone,
      audience: exam.audience,
      status,
      progress: progressPercent,
      progressPercent,
      answeredCount,
      questionCount,
      remaining,
      total,
      bookletIndex,
      bookletTotal,
      bookletLabel: `دفترچه ${bookletIndex} از ${bookletTotal}`,
      lastHeartbeatAt: r?.lastHeartbeatAt?.toISOString() ?? null,
      violationCount: violationsByStudent.get(student.id) ?? 0,
    };
  });

  const summary: LiveMonitorSummary = {
    enrolled: roster.length,
    submitted: rows.filter((r) => r.status === 'finished').length,
    running: rows.filter((r) => r.status === 'running').length,
    idle: rows.filter((r) => r.status === 'idle').length,
    absent: rows.filter((r) => r.status === 'absent').length,
    avgAnswerProgress:
      rows.length > 0
        ? Math.round(
            rows.reduce((s, row) => s + (row.status === 'finished' ? 100 : row.progressPercent), 0) /
              rows.length,
          )
        : 0,
    submittedPercent:
      roster.length > 0
        ? Math.round((rows.filter((r) => r.status === 'finished').length / roster.length) * 100)
        : 0,
  };

  const recentViolations = await prisma.managedExamSessionEvent.findMany({
    where: {
      managedExamId: exam.id,
      kind: { in: ['tab_hidden', 'window_blur'] },
    },
    orderBy: { createdAt: 'desc' },
    take: 15,
    include: { student: { select: { name: true, phone: true } } },
  });

  return {
    success: true,
    exam: {
      id: exam.id,
      title: exam.title,
      audience: exam.audience,
      endAt: exam.endAt.toISOString(),
      startAt: exam.startAt.toISOString(),
    },
    ongoingExams: ongoingList,
    rows,
    summary,
    recentViolations: recentViolations.map((e) => ({
      id: e.id,
      kind: e.kind,
      studentName: e.student.name || e.student.phone,
      at: e.createdAt.toISOString(),
    })),
    message: rows.length === 0 ? 'آزمون فعال است؛ هنوز شرکت‌کننده‌ای شروع نکرده.' : null,
  };
}