import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });

  const major = request.nextUrl.searchParams.get('major');
  const gradeKey = request.nextUrl.searchParams.get('gradeKey');
  const students = await prisma.user.findMany({
    where: {
      role: 'student',
      ...(major ? { major } : {}),
      ...(gradeKey ? { gradeKey } : {}),
    },
    select: { id: true, name: true, phone: true, gradeKey: true, major: true },
  });

  const [examResults, managedResults, absences] = await Promise.all([
    prisma.examResult.groupBy({
      by: ['studentId'],
      _avg: { score: true },
      _count: { _all: true },
    }),
    prisma.managedExamResult.groupBy({
      by: ['studentId'],
      _avg: { score: true },
      _count: { _all: true },
    }),
    prisma.attendanceRecord.groupBy({
      by: ['studentId'],
      _count: { _all: true },
    }),
  ]);

  const examMap = new Map(examResults.map((e) => [e.studentId, e._avg.score ?? 0]));
  const managedMap = new Map(managedResults.map((e) => [e.studentId, e._avg.score ?? 0]));
  const absenceMap = new Map(absences.map((a) => [a.studentId, a._count._all]));

  const rows = students.map((s) => {
    const e1 = examMap.get(s.id);
    const e2 = managedMap.get(s.id);
    const scores = [e1, e2].filter((x) => x != null && x > 0) as number[];
    const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    return {
      id: s.id,
      studentId: s.id,
      name: s.name || s.phone,
      grade: s.gradeKey || '-',
      major: s.major || '-',
      avg: Number(avg.toFixed(2)),
      absence: absenceMap.get(s.id) ?? 0,
    };
  });

  rows.sort((a, b) => b.avg - a.avg);
  const ranked = rows.map((r, i) => ({ ...r, rank: i + 1 }));

  return NextResponse.json({ success: true, rows: ranked });
}
