import { NextRequest, NextResponse } from 'next/server';
import { getUserFromJWT } from '@/lib/auth';
import { buildLiveMonitorPayload } from '@/lib/managedExam/buildLiveMonitorPayload';
import prisma from '@/lib/prisma';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const { id } = await params;
  const exam = await prisma.managedExam.findUnique({ where: { id } });
  if (!exam) {
    return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });
  }

  const now = new Date();
  const resolved = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt, now);
  if (resolved !== 'ongoing') {
    return NextResponse.json({
      error: 'این آزمون در حال برگزاری نیست',
      status: resolved,
    }, { status: 400 });
  }

  const payload = await buildLiveMonitorPayload(id, now);
  return NextResponse.json(payload);
}