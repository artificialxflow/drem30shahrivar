import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const [studentCount, classCount, recordingCount, userCount, examResults] = await Promise.all([
      prisma.user.count({ where: { role: 'student' } }),
      prisma.class.count(),
      prisma.classRecording.count({ where: { status: 'completed' } }),
      prisma.user.count(),
      prisma.examResult.findMany({ select: { score: true } }),
    ]);

    const recentClasses = await prisma.class.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, subject: true, date: true, status: true, createdAt: true },
    });

    const chartData = recentClasses.length > 0
      ? recentClasses.slice().reverse().map((c, i) => ({
          name: c.subject || `کلاس ${i + 1}`,
          score: c.status === 'finished' ? 18 : c.status === 'ongoing' ? 15 : 12,
          avg: examResults.length > 0
            ? Number((examResults.reduce((sum, item) => sum + item.score, 0) / examResults.length).toFixed(2))
            : 15.5,
        }))
      : [
          { name: 'مهر', score: 14, avg: 15 },
          { name: 'آبان', score: 15, avg: 15.5 },
          { name: 'آذر', score: 17, avg: 16 },
        ];

    const activeExams = recentClasses
      .filter((c) => c.status === 'ongoing' || c.status === 'scheduled')
      .slice(0, 3)
      .map((c, i) => ({
        id: i + 1,
        title: c.name,
        class: c.subject,
        participants: '-',
        progress: c.status === 'ongoing' ? 50 : 0,
      }));

    return NextResponse.json({
      success: true,
      stats: {
        studentCount,
        classCount,
        recordingCount,
        userCount,
        passRate: examResults.length > 0
          ? Math.round((examResults.filter((item) => item.score >= 10).length / examResults.length) * 100)
          : 0,
      },
      chartData,
      activeExams,
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت آمار' },
      { status: 500 }
    );
  }
}
