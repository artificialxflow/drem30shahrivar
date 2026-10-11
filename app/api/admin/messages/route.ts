import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const messages = await prisma.quickMessage.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
  return NextResponse.json({ success: true, messages });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const body = await request.json();
  const text = String(body.text || '').trim();
  if (!text) return NextResponse.json({ error: 'متن پیام الزامی است' }, { status: 400 });
  const message = await prisma.quickMessage.create({
    data: { text, sortOrder: Number(body.sortOrder) || 0 },
  });
  return NextResponse.json({ success: true, message }, { status: 201 });
}
