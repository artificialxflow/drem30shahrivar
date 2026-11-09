import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { broadcastExamSessionEvent, isExamViolationKind } from '@/lib/managedExam/sessionEvents';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'student') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const { id: examId } = await params;
  let body: { kind?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'بدنه نامعتبر' }, { status: 400 });
  }

  const kind = body.kind?.trim();
  if (!kind || !isExamViolationKind(kind)) {
    return NextResponse.json({ error: 'نوع رویداد نامعتبر' }, { status: 400 });
  }

  const exam = await prisma.managedExam.findUnique({ where: { id: examId } });
  if (!exam) return NextResponse.json({ error: 'آزمون یافت نشد' }, { status: 404 });

  const row = await prisma.managedExamSessionEvent.create({
    data: {
      managedExamId: examId,
      studentId: user.id,
      kind,
    },
    include: {
      student: { select: { name: true, phone: true } },
    },
  });

  broadcastExamSessionEvent(examId, {
    id: row.id,
    kind: row.kind,
    studentId: user.id,
    studentName: row.student.name || row.student.phone,
    at: row.createdAt.toISOString(),
  });

  return NextResponse.json({ success: true, id: row.id });
}
