import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import {
  bucketAverageScores,
  computeKpiTrend,
  computeRateTrend,
  parseStatsRange,
} from '@/lib/admin/dashboardStats';
import {
  buildAttentionItems,
  examIncompleteFromPacks,
  persianTodaySlash,
} from '@/lib/admin/dashboardAttention';
import PersianDate from 'persian-date';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

const PASS_THRESHOLD_LEGACY = 10;
const PASS_THRESHOLD_MANAGED = 50;

function periodBounds() {
  const now = new Date();
  const d30 = new Date(now.getTime() - 30 * 86400000);
  const d60 = new Date(now.getTime() - 60 * 86400000);
  return { now, d30, d60 };
}

async function passRateInRange(from: Date, to: Date): Promise<number | null> {
  const [legacy, managed] = await Promise.all([
    prisma.examResult.findMany({
      where: { createdAt: { gte: from, lt: to } },
      select: { score: true },
    }),
    prisma.managedExamResult.findMany({
      where: { submittedAt: { gte: from, lt: to }, score: { not: null } },
      select: { score: true },
    }),
  ]);
  const scores: { score: number; passed: boolean }[] = [
    ...legacy.map((r) => ({ score: r.score, passed: r.score >= PASS_THRESHOLD_LEGACY })),
    ...managed.map((r) => ({
      score: r.score ?? 0,
      passed: (r.score ?? 0) >= PASS_THRESHOLD_MANAGED,
    })),
  ];
  if (scores.length === 0) return null;
  const passed = scores.filter((s) => s.passed).length;
  return Math.round((passed / scores.length) * 100);
}

export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const range = parseStatsRange(request.nextUrl.searchParams.get('range'));
    const { d30, d60 } = periodBounds();
    const sinceChart = new Date();
    sinceChart.setMonth(sinceChart.getMonth() - range.months);

    const [
      studentCount,
      classCount,
      recordingCount,
      studentsLast30,
      studentsPrev30,
      classesLast30,
      classesPrev30,
      recordingsLast30,
      recordingsPrev30,
      legacyResultsAll,
      managedResultsAll,
      legacyChart,
      managedChart,
      managedExamRows,
      classRows,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'student' } }),
      prisma.class.count(),
      prisma.classRecording.count({ where: { status: 'completed' } }),
      prisma.user.count({ where: { role: 'student', createdAt: { gte: d30 } } }),
      prisma.user.count({ where: { role: 'student', createdAt: { gte: d60, lt: d30 } } }),
      prisma.class.count({ where: { createdAt: { gte: d30 } } }),
      prisma.class.count({ where: { createdAt: { gte: d60, lt: d30 } } }),
      prisma.classRecording.count({ where: { status: 'completed', createdAt: { gte: d30 } } }),
      prisma.classRecording.count({ where: { status: 'completed', createdAt: { gte: d60, lt: d30 } } }),
      prisma.examResult.findMany({ select: { score: true } }),
      prisma.managedExamResult.findMany({
        where: { score: { not: null } },
        select: { score: true },
      }),
      prisma.examResult.findMany({
        where: { createdAt: { gte: sinceChart } },
        select: { score: true, createdAt: true },
      }),
      prisma.managedExamResult.findMany({
        where: { submittedAt: { gte: sinceChart }, score: { not: null } },
        select: { score: true, submittedAt: true },
      }),
      prisma.managedExam.findMany({
        where: { isTest: false, status: { not: 'draft' } },
        include: {
          examPacks: { include: { questionPack: { select: { questionCount: true, durationMinutes: true } } } },
        },
        orderBy: { startAt: 'asc' },
        take: 50,
      }),
      prisma.class.findMany({
        select: { id: true, name: true, subject: true, date: true, time: true, status: true, duration: true, startTime: true },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
    ]);

    const allScores = [
      ...legacyResultsAll.map((r) => r.score),
      ...managedResultsAll.map((r) => r.score ?? 0),
    ];
    const passCount =
      legacyResultsAll.filter((r) => r.score >= PASS_THRESHOLD_LEGACY).length +
      managedResultsAll.filter((r) => (r.score ?? 0) >= PASS_THRESHOLD_MANAGED).length;
    const passRate = allScores.length > 0 ? Math.round((passCount / allScores.length) * 100) : 0;

    const passLast = await passRateInRange(d30, new Date());
    const passPrev = await passRateInRange(d60, d30);

    const chartSamples = [
      ...legacyChart.map((r) => ({ score: r.score, at: r.createdAt })),
      ...managedChart.map((r) => ({ score: r.score ?? 0, at: r.submittedAt! })),
    ];
    const overallAvg =
      allScores.length > 0
        ? Math.round((allScores.reduce((a, b) => a + b, 0) / allScores.length) * 10) / 10
        : 0;
    const chartData = bucketAverageScores(chartSamples, range.months, overallAvg);

    const todayPersian = persianTodaySlash();

    const liveExams = managedExamRows
      .filter((e) => {
        const resolved = resolveManagedExamStatus(e.status, e.startAt, e.endAt);
        return resolved === 'ongoing' || resolved === 'scheduled';
      })
      .slice(0, 6)
      .map((e) => {
        const resolved = resolveManagedExamStatus(e.status, e.startAt, e.endAt);
        const now = Date.now();
        let progress = 0;
        if (resolved === 'ongoing') {
          const span = e.endAt.getTime() - e.startAt.getTime();
          const elapsed = now - e.startAt.getTime();
          progress = span > 0 ? Math.min(100, Math.round((elapsed / span) * 100)) : 0;
        }
        return {
          id: e.id,
          title: e.title,
          class: e.audience,
          participants: '—',
          progress,
          status: resolved,
        };
      });

    const liveClasses = classRows
      .filter((c) => c.status === 'ongoing' || c.status === 'scheduled')
      .slice(0, 6)
      .map((c) => ({
        id: c.id,
        title: c.name,
        subject: c.subject,
        date: c.date,
        time: c.time,
        status: c.status,
      }));

    const todayClasses = classRows.filter((c) => c.date === todayPersian).slice(0, 8);
    const todayExams = managedExamRows
      .filter((e) => {
        const resolved = resolveManagedExamStatus(e.status, e.startAt, e.endAt);
        if (resolved === 'finished') return false;
        const p = new PersianDate(e.startAt);
        const pad = (n: number) => String(n).padStart(2, '0');
        const d = `${p.year()}/${pad(p.month())}/${pad(p.date())}`;
        return d === todayPersian;
      })
      .slice(0, 8)
      .map((e) => ({
        id: e.id,
        title: e.title,
        status: resolveManagedExamStatus(e.status, e.startAt, e.endAt),
      }));

    const examAttentionRows = managedExamRows.map((e) => {
      const packRows = e.examPacks.map((ep) => ({
        questionCount: ep.questionPack.questionCount,
        durationMinutes: ep.questionPack.durationMinutes,
        durationOverrideMinutes: ep.durationOverrideMinutes,
      }));
      const resolved = resolveManagedExamStatus(e.status, e.startAt, e.endAt);
      return {
        id: e.id,
        title: e.title,
        status: e.status,
        startAt: e.startAt,
        endAt: e.endAt,
        incomplete: examIncompleteFromPacks(packRows),
        resolvedStatus: resolved,
      };
    });

    const attention = buildAttentionItems(examAttentionRows, classRows, todayPersian);

    return NextResponse.json({
      success: true,
      meta: {
        updatedAt: new Date().toISOString(),
        latencyMs: Date.now() - startedAt,
        rangeLabel: range.label,
        range: range.key,
        todayPersian,
        passRateDefinition:
          'نرخ قبولی: نمره کلاسیک ≥۱۰ از ۲۰، و نمره آزمون مرکز ≥۵۰٪',
      },
      stats: {
        studentCount,
        classCount,
        recordingCount,
        passRate,
      },
      trends: {
        studentCount: computeKpiTrend(studentsLast30, studentsPrev30),
        classCount: computeKpiTrend(classesLast30, classesPrev30),
        recordingCount: computeKpiTrend(recordingsLast30, recordingsPrev30),
        passRate:
          passLast != null && passPrev != null
            ? computeRateTrend(passLast, passPrev)
            : { percent: null, trendAvailable: false, periodLabel: 'نسبت به ۳۰ روز قبل' },
      },
      chartData,
      liveExams,
      liveClasses,
      activeExams: liveExams,
      today: {
        classes: todayClasses,
        exams: todayExams,
      },
      attention,
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json(
      { success: false, error: 'خطا در دریافت آمار' },
      { status: 500 },
    );
  }
}