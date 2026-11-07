import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const books = await prisma.studyBook.findMany({
    include: { items: { orderBy: { sortOrder: 'asc' } } },
    orderBy: { sortOrder: 'asc' },
  });
  return NextResponse.json({ success: true, books });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const body = await request.json();
  const title = String(body.title || '').trim();
  if (!title) return NextResponse.json({ error: 'عنوان الزامی است' }, { status: 400 });

  const book = await prisma.studyBook.create({
    data: {
      title,
      defaultDurationHours: Number(body.defaultDurationHours) || 1,
      sortOrder: Number(body.sortOrder) || 0,
    },
  });

  const bulkLines = Array.isArray(body.bulkLines) ? body.bulkLines : [];
  if (bulkLines.length > 0) {
    const items: { bookId: string; name: string; sortOrder: number; isSeparator: boolean; durationHours: number }[] = [];
    let order = 0;
    for (const line of bulkLines) {
      const raw = String(line).trim();
      if (!raw) continue;
      if (raw === '_') {
        items.push({ bookId: book.id, name: '—', sortOrder: order++, isSeparator: true, durationHours: book.defaultDurationHours });
      } else {
        items.push({ bookId: book.id, name: raw, sortOrder: order++, isSeparator: false, durationHours: book.defaultDurationHours });
      }
    }
    if (items.length > 0) {
      await prisma.studyBookItem.createMany({ data: items });
    }
  }

  const withItems = await prisma.studyBook.findUnique({
    where: { id: book.id },
    include: { items: { orderBy: { sortOrder: 'asc' } } },
  });
  return NextResponse.json({ success: true, book: withItems }, { status: 201 });
}
