import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { ingestFaqEntry } from '@/lib/ai/rag/ingest';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const rows = await prisma.faqEntry.findMany({ orderBy: { updatedAt: 'desc' } });
  return NextResponse.json({ success: true, items: rows });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const body = await request.json();
  const question = String(body.question || '').trim();
  const answer = String(body.answer || '').trim();
  if (!question || !answer) {
    return NextResponse.json({ error: 'سؤال و پاسخ الزامی است' }, { status: 400 });
  }
  const item = await prisma.faqEntry.create({
    data: {
      question,
      answer,
      scope: String(body.scope || 'public').trim() || 'public',
      published: body.published !== false,
    },
  });
  if (item.published) await ingestFaqEntry(item.id);
  return NextResponse.json({ success: true, item }, { status: 201 });
}
