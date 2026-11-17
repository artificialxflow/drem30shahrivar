import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { canManageAttendance } from '@/lib/auth/staffRoles';
import { writeAdminAuditLog } from '@/lib/admin/writeAuditLog';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const dateParam = request.nextUrl.searchParams.get('date');
  const dayStart = dateParam ? new Date(dateParam) : new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const students = await prisma.user.findMany({
    where: { OR: [{ role: 'student' }, { userKind: 'visitor' }] },
    select: { id: true, name: true, phone: true, userKind: true },
    orderBy: { name: 'asc' },
  });

  const records = await prisma.attendanceRecord.findMany({
    where: { sessionDate: { gte: dayStart, lt: dayEnd } },
  });
  const byStudent = new Map(records.map((r) => [r.studentId, r]));

  const rows = students.map((s) => {
    const rec = byStudent.get(s.id);
    return {
      studentId: s.id,
      name: s.name || s.phone,
      userKind: s.userKind,
      status: rec?.checkOutAt ? 'out' : rec ? 'in' : 'pending',
      attendanceId: rec?.id ?? null,
      sessionStatus: rec?.status ?? null,
      checkInAt: rec?.checkInAt?.toISOString() ?? null,
      checkOutAt: rec?.checkOutAt?.toISOString() ?? null,
    };
  });

  return NextResponse.json({ success: true, date: dayStart.toISOString(), rows });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const body = await request.json();
  const studentId = String(body.studentId || '').trim();
  const action = String(body.action || 'check-in').trim();
  if (!studentId) return NextResponse.json({ error: 'studentId الزامی است' }, { status: 400 });

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const existing = await prisma.attendanceRecord.findFirst({
    where: { studentId, sessionDate: { gte: dayStart, lt: dayEnd }, checkOutAt: null },
    orderBy: { checkInAt: 'desc' },
  });

  if (action === 'check-out') {
    if (!existing) {
      return NextResponse.json({ error: 'ورود باز یافت نشد' }, { status: 400 });
    }
    const record = await prisma.attendanceRecord.update({
      where: { id: existing.id },
      data: { checkOutAt: new Date(), status: 'checked_out' },
    });
    await writeAdminAuditLog({
      actorId: user.id,
      action: 'attendance.check_out',
      entityType: 'attendance_record',
      entityId: record.id,
      payload: { studentId },
    });
    return NextResponse.json({ success: true, record });
  }

  if (existing) {
    return NextResponse.json({ success: true, record: existing, duplicate: true });
  }

  const record = await prisma.attendanceRecord.create({
    data: {
      studentId,
      status: 'present',
      recordedById: user.id,
      sessionTitle: body.sessionTitle ? String(body.sessionTitle) : 'حضور روزانه',
      classId: body.classId ? String(body.classId) : null,
      recordType: body.recordType ? String(body.recordType) : 'library_visit',
      checkInAt: new Date(),
    },
  });

  await writeAdminAuditLog({
    actorId: user.id,
    action: 'attendance.check_in',
    entityType: 'attendance_record',
    entityId: record.id,
    payload: { studentId, recordType: record.recordType },
  });

  return NextResponse.json({ success: true, record }, { status: 201 });
}
