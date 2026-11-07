import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { canManageAttendance } from '@/lib/auth/staffRoles';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const fromParam = request.nextUrl.searchParams.get('from');
  const toParam = request.nextUrl.searchParams.get('to');
  const format = request.nextUrl.searchParams.get('format') || 'json';

  const from = fromParam ? new Date(fromParam) : new Date();
  from.setHours(0, 0, 0, 0);
  const to = toParam ? new Date(toParam) : new Date(from);
  if (!toParam) to.setHours(23, 59, 59, 999);
  else to.setHours(23, 59, 59, 999);

  const records = await prisma.attendanceRecord.findMany({
    where: { sessionDate: { gte: from, lte: to } },
    include: {
      student: { select: { id: true, name: true, phone: true, userKind: true } },
    },
    orderBy: { checkInAt: 'asc' },
  });

  const rows = records.map((r) => ({
    studentId: r.studentId,
    name: r.student.name || r.student.phone,
    userKind: r.student.userKind,
    recordType: r.recordType,
    checkInAt: r.checkInAt?.toISOString() ?? '',
    checkOutAt: r.checkOutAt?.toISOString() ?? '',
    sessionDate: r.sessionDate.toISOString(),
  }));

  if (format === 'csv') {
    const header = 'studentId,name,userKind,recordType,checkInAt,checkOutAt,sessionDate';
    const lines = rows.map((r) =>
      [r.studentId, r.name, r.userKind ?? '', r.recordType, r.checkInAt, r.checkOutAt, r.sessionDate]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(','),
    );
    const csv = [header, ...lines].join('\n');
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="attendance-${from.toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({ success: true, from: from.toISOString(), to: to.toISOString(), rows });
}
