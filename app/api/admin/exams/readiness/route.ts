import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const [studentCount, packCount] = await Promise.all([
    prisma.user.count({ where: { role: 'student' } }),
    prisma.questionPack.count(),
  ]);

  return NextResponse.json({
    success: true,
    studentCount,
    packCount,
    studentsWithRoleOk: studentCount > 0,
    readyToCreate: studentCount > 0 && packCount > 0,
  });
}