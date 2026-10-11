import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const search = request.nextUrl.searchParams.get('q')?.trim().toLowerCase();

  const students = await prisma.user.findMany({
    where: { role: 'student' },
    select: { id: true, name: true, phone: true },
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
      const totalTopics = enrollmentCount || 1;
      const overallProgress = enrollmentCount > 0 ? Math.round((withRecording / enrollmentCount) * 100) : 0;
      const scores = examResults.map((r) => r.score);
      const averageScore =
        scores.length > 0 ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : 0;

      return {
        id: student.id,
        studentId: student.id,
        studentName: student.name || student.phone,
        grade: '-',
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
    filtered = summaries.filter(
      (s) =>
        s.studentName.toLowerCase().includes(search) || s.studentId.toLowerCase().includes(search),
    );
  }

  return NextResponse.json({ success: true, students: filtered });
}
