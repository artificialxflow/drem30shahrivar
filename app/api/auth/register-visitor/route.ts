import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

/** ثبت مراجع توسط ادمین (شماره + نام). */
export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const body = await request.json();
  const phone = String(body.phone || '').trim();
  const name = String(body.name || 'مراجع').trim();
  if (phone.length !== 11) {
    return NextResponse.json({ error: 'شماره موبایل نامعتبر' }, { status: 400 });
  }

  const created = await prisma.user.upsert({
    where: { phone },
    create: {
      phone,
      name,
      role: 'student',
      userKind: 'visitor',
      isVerified: true,
    },
    update: { name, userKind: 'visitor' },
  });

  return NextResponse.json({ success: true, user: { id: created.id, phone, name } });
}
