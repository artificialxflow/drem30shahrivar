import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const services = await prisma.serviceCatalogItem.findMany({ orderBy: { title: 'asc' } });
  return NextResponse.json({ success: true, services });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const body = await request.json();
  const code = String(body.code || '').trim();
  const title = String(body.title || '').trim();
  if (!code || !title) {
    return NextResponse.json({ error: 'code و title الزامی است' }, { status: 400 });
  }
  const service = await prisma.serviceCatalogItem.create({
    data: {
      code,
      title,
      defaultPrice: Number(body.defaultPrice) || 0,
      unit: body.unit ? String(body.unit) : 'ریال',
    },
  });
  return NextResponse.json({ success: true, service }, { status: 201 });
}
