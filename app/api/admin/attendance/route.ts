import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });

  const dateParam = request.nextUrl.searchParams.get('date');
  const dayStart = dateParam ? new Date(dateParam) : new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const students = await prisma.user.findMany({
    where: { role: 'student' },
    select: { id: true, name: true, phone: true },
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
      status: rec ? 'recorded' : 'pending',
      attendanceId: rec?.id ?? null,
      sessionStatus: rec?.status ?? null,
    };
  });

  return NextResponse.json({ success: true, date: dayStart.toISOString(), rows });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });

  const body = await request.json();
  const studentId = String(body.studentId || '').trim();
  if (!studentId) return NextResponse.json({ error: 'studentId الزامی است' }, { status: 400 });

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const existing = await prisma.attendanceRecord.findFirst({
    where: { studentId, sessionDate: { gte: dayStart, lt: dayEnd } },
  });
  if (existing) {
    return NextResponse.json({ success: true, record: existing });
  }

  const record = await prisma.attendanceRecord.create({
    data: {
      studentId,
      status: 'present',
      recordedById: user.id,
      sessionTitle: body.sessionTitle ? String(body.sessionTitle) : 'حضور روزانه',
      classId: body.classId ? String(body.classId) : null,
    },
  });

  return NextResponse.json({ success: true, record }, { status: 201 });
}
