import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  const enrollments = await prisma.classEnrollment.findMany({
    where: { classId: id },
    include: { student: { select: { id: true, name: true, phone: true } } },
    orderBy: { enrolledAt: 'desc' },
  });
  return NextResponse.json({ success: true, enrollments });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  const body = await request.json();
  const studentId = String(body.studentId || '');
  if (!studentId) return NextResponse.json({ error: 'شناسه دانش‌آموز الزامی است' }, { status: 400 });

  const enrollment = await prisma.classEnrollment.create({
    data: { classId: id, studentId },
    include: { student: { select: { id: true, name: true, phone: true } } },
  });

  await prisma.adminAuditLog.create({
    data: {
      actorId: user.id,
      action: 'enrollment.create',
      entityType: 'class_enrollment',
      entityId: enrollment.id,
      payload: { classId: id, studentId },
    },
  });

  return NextResponse.json({ success: true, enrollment }, { status: 201 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  const studentId = request.nextUrl.searchParams.get('studentId');
  if (!studentId) return NextResponse.json({ error: 'studentId الزامی است' }, { status: 400 });

  const deleted = await prisma.classEnrollment.delete({
    where: { classId_studentId: { classId: id, studentId } },
  });

  await prisma.adminAuditLog.create({
    data: {
      actorId: user.id,
      action: 'enrollment.delete',
      entityType: 'class_enrollment',
      entityId: deleted.id,
      payload: { classId: id, studentId },
    },
  });

  return NextResponse.json({ success: true });
}
