import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const { userId } = await params;
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, phone: true },
  });
  if (!target) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 });

  const agg = await prisma.personLedgerEntry.aggregate({
    where: { userId },
    _sum: { amount: true },
  });

  return NextResponse.json({
    success: true,
    user: target,
    balance: agg._sum.amount ?? 0,
  });
}
