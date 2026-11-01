import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const rows = await prisma.managedExam.findMany({ orderBy: { createdAt: 'desc' } });
  const exams = rows.map((e) => ({
    ...e,
    status: resolveManagedExamStatus(e.status, e.startAt, e.endAt),
  }));
  return NextResponse.json({ success: true, exams });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const body = await request.json();
  const title = String(body.title || '').trim();
  const audience = String(body.audience || '').trim();
  const startAt = body.startAt ? new Date(body.startAt) : null;
  const endAt = body.endAt ? new Date(body.endAt) : null;
  if (!title || !audience || !startAt || !endAt || Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
    return NextResponse.json({ error: 'ورودی نامعتبر است' }, { status: 400 });
  }
  const exam = await prisma.managedExam.create({
    data: {
      title,
      audience,
      startAt,
      endAt,
      questionPdfName: body.questionPdfName ? String(body.questionPdfName) : null,
      answerPdfName: body.answerPdfName ? String(body.answerPdfName) : null,
      answerKey: body.answerKey ? String(body.answerKey) : null,
      showAnswerAfterEnd: body.showAnswerAfterEnd !== false,
      preventRetake: Boolean(body.preventRetake),
      includeInAverage: body.includeInAverage !== false,
      createdById: user.id,
    },
  });

  const studentIds: string[] = Array.isArray(body.studentIds)
    ? (body.studentIds as unknown[])
        .map((id) => String(id))
        .filter((id: string) => id.length > 0)
    : [];
  if (studentIds.length > 0) {
    await prisma.managedExamEnrollment.createMany({
      data: studentIds.map((studentId: string) => ({
        managedExamId: exam.id,
        studentId,
      })),
      skipDuplicates: true,
    });
  }

  return NextResponse.json({ success: true, exam }, { status: 201 });
}
