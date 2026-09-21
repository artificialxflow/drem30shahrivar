import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ childId: string }> }
) {
  try {
    const user = await getUserFromJWT(request);
    if (!user || (user.role !== 'parent' && user.role !== 'admin')) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const { childId } = await params;

    const relation = await prisma.parentChild.findUnique({
      where: {
        parentId_childId: { parentId: user.id, childId },
      },
    });

    if (!relation && user.role !== 'admin') {
      return NextResponse.json({ error: 'دسترسی به این فرزند مجاز نیست' }, { status: 403 });
    }

    const enrollments = await prisma.classEnrollment.findMany({
      where: { studentId: childId },
      include: {
        class: {
          include: {
            recordings: { where: { status: 'completed' } },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    });

    const subjectMap = new Map<string, number>();
    let totalCompleted = 0;
    for (const e of enrollments) {
      const subject = e.class.subject;
      const hasRecordings = e.class.recordings.length > 0;
      if (hasRecordings) totalCompleted++;
      const prev = subjectMap.get(subject) || 0;
      subjectMap.set(subject, prev + (hasRecordings ? 1 : 0));
    }

    let chartData = Array.from(subjectMap.entries())
      .slice(0, 6)
      .map(([name, score]) => ({ name, score: Math.min(20, score * 2) }));

    if (chartData.length === 0) {
      chartData = [{ name: 'بدون داده', score: 0 }];
    }

    const examResults = await prisma.examResult.findMany({
      where: { studentId: childId },
      include: { exam: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const exams = examResults.map((result, index) => ({
      id: index + 1,
      title: result.exam.title,
      date: result.exam.examDate.toISOString(),
      score: result.score,
      status: result.status,
    }));
    const attendance = [
      { label: 'کلاس‌های ثبت‌نام شده', value: String(enrollments.length), status: 'info' as const },
      { label: 'کلاس‌های با رکورد', value: `${totalCompleted}/${enrollments.length || 1}`, status: 'success' as const },
      { label: 'یادآوری والدین', value: '۰ مورد فعال', status: 'warning' as const },
    ];
    const upcomingExams = await prisma.exam.findMany({
      where: {
        class: {
          enrollments: { some: { studentId: childId } },
        },
        examDate: { gte: new Date() },
      },
      orderBy: { examDate: 'asc' },
      take: 5,
    });
    const upcoming = upcomingExams.map((exam) => ({
      title: exam.title,
      date: exam.examDate.toISOString(),
      status: 'upcoming',
    }));

    const avgScore = exams.length > 0
      ? Number((exams.reduce((sum, item) => sum + item.score, 0) / exams.length).toFixed(2))
      : 0;
    const statsOverview = {
      averageScore: avgScore,
      rank: '-',
      examsCount: exams.length,
    };

    return NextResponse.json({
      success: true,
      chartData,
      exams,
      attendance,
      upcoming,
      stats: statsOverview,
    });
  } catch (error) {
    console.error('Error fetching child stats:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت آمار فرزند' },
      { status: 500 }
    );
  }
}
