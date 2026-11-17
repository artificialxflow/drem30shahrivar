import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { packPdfPath } from '@/lib/managedExam/examPdfOnDisk';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const packId = request.nextUrl.searchParams.get('packId')?.trim();
  const kind = request.nextUrl.searchParams.get('kind') === 'answer' ? 'answer' : 'question';
  const download = request.nextUrl.searchParams.get('download') === '1';

  if (!packId) {
    return NextResponse.json({ error: 'packId الزامی است' }, { status: 400 });
  }

  const pack = await prisma.questionPack.findUnique({
    where: { id: packId },
    select: { fileName: true, answerPdfName: true, title: true },
  });
  if (!pack) {
    return NextResponse.json({ error: 'بسته یافت نشد' }, { status: 404 });
  }

  const fileName = kind === 'answer' ? pack.answerPdfName : pack.fileName;
  if (!fileName) {
    return NextResponse.json({ error: 'PDF برای این بسته ثبت نشده' }, { status: 404 });
  }

  const path = packPdfPath(fileName);
  if (!path) {
    return NextResponse.json({ error: 'مسیر فایل نامعتبر است' }, { status: 400 });
  }

  try {
    const buf = await readFile(path);
    const disposition = download ? 'attachment' : 'inline';
    return new NextResponse(buf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="${fileName}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'فایل پیدا نشد' }, { status: 404 });
  }
}