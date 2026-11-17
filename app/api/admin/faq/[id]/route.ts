import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { ingestFaqEntry } from '@/lib/ai/rag/ingest';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const body = await request.json();
  const data: Record<string, unknown> = {};
  if (typeof body.question === 'string') data.question = body.question.trim();
  if (typeof body.answer === 'string') data.answer = body.answer.trim();
  if (typeof body.scope === 'string') data.scope = body.scope.trim();
  if (typeof body.published === 'boolean') data.published = body.published;

  const item = await prisma.faqEntry.update({ where: { id }, data });
  if (item.published) await ingestFaqEntry(item.id);
  else await prisma.ragChunk.deleteMany({ where: { faqEntryId: id } });
  return NextResponse.json({ success: true, item });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const existing = await prisma.faqEntry.findUnique({
    where: { id },
    select: { id: true, published: true, _count: { select: { ragChunks: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: 'سؤال یافت نشد' }, { status: 404 });
  }
  if (existing.published || existing._count.ragChunks > 0) {
    return NextResponse.json(
      {
        error: 'ابتدا انتشار را خاموش کنید (بایگانی). حذف فیزیکی برای FAQ منتشرشده مجاز نیست.',
        code: 'FAQ_PUBLISHED',
      },
      { status: 409 },
    );
  }
  await prisma.ragChunk.deleteMany({ where: { faqEntryId: id } });
  await prisma.faqEntry.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
