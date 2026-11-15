import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import type { StudentProgress, SubjectProgress, ProgressStats } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromJWT(request);
    if (!user || (user.role !== 'student' && user.role !== 'admin')) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const searchParams = request.nextUrl.searchParams;
    const studentId = searchParams.get('studentId') || user.id;

    // Admin can request any student; student can only request self
    if (user.role === 'student' && studentId !== user.id) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const [enrollments, topicItems, examResults, managedResults] = await Promise.all([
      prisma.classEnrollment.findMany({
      where: { studentId },
      include: {
        class: {
          include: {
            recordings: { where: { status: 'completed' } },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
      }),
      prisma.topicProgress.findMany({
        where: { studentId },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.examResult.findMany({
        where: { studentId },
        include: { exam: true },
      }),
      prisma.managedExamResult.findMany({
        where: {
          studentId,
          submittedAt: { not: null },
          score: { not: null },
          managedExam: { includeInAverage: true },
        },
        include: {
          managedExam: { select: { title: true, audience: true } },
        },
        orderBy: { submittedAt: 'desc' },
      }),
    ]);

    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { name: true, phone: true },
    });

    // Group by subject
    const subjectMap = new Map<string, { classes: typeof enrollments; completed: number }>();
    for (const e of enrollments) {
      const subject = e.class.subject;
      const hasRecordings = e.class.recordings.length > 0;
      const existing = subjectMap.get(subject);
      if (existing) {
        existing.classes.push(e);
        if (hasRecordings) existing.completed++;
      } else {
        subjectMap.set(subject, {
          classes: [e],
          completed: hasRecordings ? 1 : 0,
        });
      }
    }

    let totalCompleted = 0;
    let totalInProgress = 0;
    const subjects: SubjectProgress[] = [];

    for (const [subjectName, data] of subjectMap) {
      const total = data.classes.length;
      const completed = data.completed;
      totalCompleted += completed;
      totalInProgress += Math.max(0, total - completed);
      const overallProgress = total > 0 ? Math.round((completed / total) * 100) : 0;

      const topics = topicItems
        .filter((item) => item.subject === subjectName)
        .map((item) => ({
          id: item.id,
          title: item.topicTitle,
          subject: item.subject,
          grade: '-',
          status: item.status as any,
          progress: item.progressPercent,
          startDate: item.createdAt.toISOString(),
          endDate: item.updatedAt.toISOString(),
          completedDate: item.status === 'done' ? item.updatedAt.toISOString() : undefined,
          score: item.score ?? undefined,
          testsCount: 1,
          completedTests: item.status === 'done' ? 1 : 0,
        }));
      const subjectExamScores = examResults
        .filter((r) => data.classes.some((cl) => cl.classId === r.exam.classId))
        .map((r) => r.score);
      const averageScore = subjectExamScores.length > 0
        ? Number((subjectExamScores.reduce((sum, item) => sum + item, 0) / subjectExamScores.length).toFixed(2))
        : 0;
      subjects.push({
        subject: subjectName,
        grade: data.classes[0]?.class?.date?.slice(0, 4) || '-',
        overallProgress,
        averageScore,
        topics,
        completedTopics: completed,
        totalTopics: total,
      });
    }

    const totalTopics = enrollments.length;
    const classProgressPercent = totalTopics > 0
      ? Math.round((totalCompleted / totalTopics) * 100)
      : 0;

    const managedForProgress = managedResults.filter((r) => r.score != null);
    const examProgressPercent =
      managedForProgress.length > 0
        ? Math.min(
            100,
            Math.round(
              managedForProgress.reduce((s, r) => s + (r.score ?? 0), 0) / managedForProgress.length,
            ),
          )
        : 0;

    const primaryMetric: 'class' | 'exam' = totalTopics > 0 ? 'class' : 'exam';
    const overallProgress = primaryMetric === 'class' ? classProgressPercent : examProgressPercent;

    const stats: ProgressStats = {
      completed: totalCompleted,
      inProgress: totalInProgress,
      pending: 0,
      needsPractice: 0,
      total: totalTopics || 1,
    };

    const legacyScores = examResults.map((item) => item.score);
    const managedScores = managedResults
      .map((r) => r.score)
      .filter((s): s is number => typeof s === 'number' && Number.isFinite(s));
    const allScores = [...legacyScores, ...managedScores];
    const progress: StudentProgress = {
      studentId,
      studentName: student?.name || student?.phone || 'دانش‌آموز',
      grade: '-',
      overallProgress,
      classProgressPercent,
      examProgressPercent,
      primaryMetric,
      averageScore: allScores.length > 0
        ? Number((allScores.reduce((sum, item) => sum + item, 0) / allScores.length).toFixed(2))
        : 0,
      subjects,
      completedTopics: totalCompleted,
      totalTopics,
      inProgressTopics: totalInProgress,
      pendingTopics: 0,
      needsPracticeTopics: 0,
    };

    const radarData = subjects.map((s) => ({
      subject: s.subject,
      student: s.averageScore,
      average: 15.5,
    }));

    const managedExamsRecent = managedResults.slice(0, 8).map((r) => ({
      examId: r.managedExamId,
      title: r.managedExam.title,
      audience: r.managedExam.audience,
      score: r.score,
      submittedAt: r.submittedAt?.toISOString() ?? null,
    }));

    return NextResponse.json({
      success: true,
      progress,
      stats,
      radarData,
      managedExamsCount: managedResults.length,
      managedExamsRecent,
    });
  } catch (error) {
    console.error('Error fetching student progress:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت پیشرفت' },
      { status: 500 }
    );
  }
}
