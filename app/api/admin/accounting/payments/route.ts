import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const body = await request.json();
  const paymentId = String(body.paymentId || '').trim();
  if (!paymentId) {
    return NextResponse.json({ error: 'paymentId الزامی است' }, { status: 400 });
  }

  const paidAt = body.paidAt ? new Date(body.paidAt) : new Date();
  const payment = await prisma.installmentPayment.update({
    where: { id: paymentId },
    data: { paidAt, status: 'paid' },
  });

  return NextResponse.json({ success: true, payment });
}
