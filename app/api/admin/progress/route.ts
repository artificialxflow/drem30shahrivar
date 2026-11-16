import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const search = request.nextUrl.searchParams.get('q')?.trim().toLowerCase();
  const gradeKey = request.nextUrl.searchParams.get('gradeKey')?.trim();
  const major = request.nextUrl.searchParams.get('major')?.trim();
  const minProgress = request.nextUrl.searchParams.get('minProgress');
  const sort = request.nextUrl.searchParams.get('sort') || 'name';

  const studentWhere: { role: string; gradeKey?: string; major?: string } = { role: 'student' };
  if (gradeKey) studentWhere.gradeKey = gradeKey;
  if (major) studentWhere.major = major;

  const students = await prisma.user.findMany({
    where: studentWhere,
    select: { id: true, name: true, phone: true, gradeKey: true, major: true },
    orderBy: { createdAt: 'desc' },
  });

  const summaries = await Promise.all(
    students.map(async (student) => {
      const [enrollmentCount, completedRecordings, examResults, topicDone] = await Promise.all([
        prisma.classEnrollment.count({ where: { studentId: student.id } }),
        prisma.classEnrollment.findMany({
          where: { studentId: student.id },
          include: { class: { include: { recordings: { where: { status: 'completed' } } } } },
        }),
        prisma.examResult.findMany({ where: { studentId: student.id } }),
        prisma.topicProgress.count({ where: { studentId: student.id, status: 'done' } }),
      ]);

      let withRecording = 0;
      for (const e of completedRecordings) {
        if (e.class.recordings.length > 0) withRecording += 1;
      }
      const overallProgress = enrollmentCount > 0 ? Math.round((withRecording / enrollmentCount) * 100) : 0;
      const scores = examResults.map((r) => r.score);
      const averageScore =
        scores.length > 0 ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : 0;

      return {
        id: student.id,
        studentId: student.id,
        studentName: student.name || student.phone,
        grade: student.gradeKey || '-',
        major: student.major || '-',
        overallProgress,
        averageScore,
        completedTopics: topicDone,
        totalTopics: enrollmentCount,
        inProgressTopics: Math.max(0, enrollmentCount - withRecording),
      };
    }),
  );

  let filtered = summaries;
  if (search) {
    filtered = filtered.filter(
      (s) =>
        s.studentName.toLowerCase().includes(search) || s.studentId.toLowerCase().includes(search),
    );
  }
  if (minProgress != null && minProgress !== '') {
    const min = Number(minProgress);
    if (Number.isFinite(min)) filtered = filtered.filter((s) => s.overallProgress >= min);
  }

  filtered.sort((a, b) => {
    if (sort === 'progress') return b.overallProgress - a.overallProgress;
    if (sort === 'score') return b.averageScore - a.averageScore;
    return a.studentName.localeCompare(b.studentName, 'fa');
  });

  return NextResponse.json({ success: true, students: filtered });
}