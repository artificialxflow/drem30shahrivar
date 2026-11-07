import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { writeAdminAuditLog } from '@/lib/admin/writeAuditLog';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const plans = await prisma.installmentPlan.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, phone: true } },
      payments: { orderBy: { dueAt: 'asc' } },
    },
  });
  return NextResponse.json({ success: true, plans });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const body = await request.json();
  const phone = String(body.phone || '').trim();
  let userId = String(body.userId || '').trim();
  if (!userId && phone) {
    const u = await prisma.user.findUnique({ where: { phone } });
    if (!u) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 });
    userId = u.id;
  }
  const totalAmount = Number(body.totalAmount);
  if (!userId || !Number.isFinite(totalAmount) || totalAmount <= 0) {
    return NextResponse.json({ error: 'userId/phone و totalAmount الزامی است' }, { status: 400 });
  }

  const paymentsRaw = Array.isArray(body.payments) ? body.payments : [];
  const payments =
    paymentsRaw.length > 0
      ? paymentsRaw.map((p: { dueAt?: string; amount?: number }) => ({
          dueAt: p.dueAt ? new Date(p.dueAt) : new Date(),
          amount: Math.round(Number(p.amount) || 0),
          status: 'pending',
        }))
      : [{ dueAt: new Date(), amount: totalAmount, status: 'pending' }];

  const plan = await prisma.installmentPlan.create({
    data: {
      userId,
      totalAmount: Math.round(totalAmount),
      payments: { create: payments },
    },
    include: { payments: true },
  });

  await writeAdminAuditLog({
    actorId: user.id,
    action: 'accounting.installment_plan.create',
    entityType: 'installment_plan',
    entityId: plan.id,
    payload: { userId, totalAmount: plan.totalAmount },
  });

  return NextResponse.json({ success: true, plan }, { status: 201 });
}
