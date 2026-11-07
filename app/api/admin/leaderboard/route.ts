import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

function parseRange(request: NextRequest) {
  const fromParam = request.nextUrl.searchParams.get('from');
  const toParam = request.nextUrl.searchParams.get('to');
  if (!fromParam && !toParam) return null;
  const from = fromParam ? new Date(fromParam) : new Date(0);
  const to = toParam ? new Date(toParam) : new Date();
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null;
  return { from, to };
}

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });

  const major = request.nextUrl.searchParams.get('major');
  const gradeKey = request.nextUrl.searchParams.get('gradeKey');
  const range = parseRange(request);

  const students = await prisma.user.findMany({
    where: {
      role: 'student',
      ...(major ? { major } : {}),
      ...(gradeKey ? { gradeKey } : {}),
    },
    select: { id: true, name: true, phone: true, gradeKey: true, major: true },
  });

  const examWhere = range
    ? { createdAt: { gte: range.from, lte: range.to } }
    : undefined;

  const managedWhere = {
    score: { not: null },
    submittedAt: range
      ? { gte: range.from, lte: range.to, not: null }
      : { not: null },
    managedExam: { includeInAverage: true },
  };

  const [examResults, managedResults, absences] = await Promise.all([
    prisma.examResult.findMany({
      where: examWhere,
      select: { studentId: true, score: true },
    }),
    prisma.managedExamResult.findMany({
      where: managedWhere,
      select: { studentId: true, score: true },
    }),
    prisma.attendanceRecord.groupBy({
      by: ['studentId'],
      _count: { _all: true },
      ...(range
        ? { where: { sessionDate: { gte: range.from, lte: range.to } } }
        : {}),
    }),
  ]);

  const avgByStudent = new Map<string, number[]>();
  for (const r of examResults) {
    if (!avgByStudent.has(r.studentId)) avgByStudent.set(r.studentId, []);
    avgByStudent.get(r.studentId)!.push(r.score);
  }
  for (const r of managedResults) {
    if (r.score == null) continue;
    if (!avgByStudent.has(r.studentId)) avgByStudent.set(r.studentId, []);
    avgByStudent.get(r.studentId)!.push(r.score);
  }

  const absenceMap = new Map(absences.map((a) => [a.studentId, a._count._all]));

  const absenceExamWhere = {
    countAbsence: true,
    ...(range ? { endAt: { gte: range.from, lte: range.to } } : {}),
  };
  const absenceExams = await prisma.managedExam.findMany({
    where: absenceExamWhere,
    select: { id: true },
  });
  const absenceExamIds = absenceExams.map((e) => e.id);
  const examAbsenceMap = new Map<string, number>();
  if (absenceExamIds.length > 0) {
    const [enrolls, submits] = await Promise.all([
      prisma.managedExamEnrollment.findMany({
        where: { managedExamId: { in: absenceExamIds } },
        select: { studentId: true, managedExamId: true },
      }),
      prisma.managedExamResult.findMany({
        where: { managedExamId: { in: absenceExamIds }, submittedAt: { not: null } },
        select: { studentId: true, managedExamId: true },
      }),
    ]);
    const submitted = new Set(submits.map((s) => `${s.studentId}:${s.managedExamId}`));
    for (const en of enrolls) {
      if (submitted.has(`${en.studentId}:${en.managedExamId}`)) continue;
      examAbsenceMap.set(en.studentId, (examAbsenceMap.get(en.studentId) ?? 0) + 1);
    }
  }

  const rows = students.map((s) => {
    const scores = avgByStudent.get(s.id) ?? [];
    const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    return {
      id: s.id,
      studentId: s.id,
      name: s.name || s.phone,
      grade: s.gradeKey || '-',
      major: s.major || '-',
      avg: Number(avg.toFixed(2)),
      absence: (absenceMap.get(s.id) ?? 0) + (examAbsenceMap.get(s.id) ?? 0),
    };
  });

  rows.sort((a, b) => b.avg - a.avg);
  const ranked = rows.map((r, i) => ({ ...r, rank: i + 1 }));

  return NextResponse.json({ success: true, rows: ranked, range: range ?? undefined });
}
