import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { readFile } from 'fs/promises';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { getUploadBaseDir } from '@/lib/upload/baseDir';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'student') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const examId = request.nextUrl.searchParams.get('examId')?.trim();
  const kind = request.nextUrl.searchParams.get('kind') === 'answer' ? 'answer' : 'question';
  if (!examId) {
    return NextResponse.json({ error: 'شناسه آزمون نامعتبر' }, { status: 400 });
  }

  const exam = await prisma.managedExam.findUnique({ where: { id: examId } });
  if (!exam) {
    return NextResponse.json({ error: 'آزمون یافت نشد' }, { status: 404 });
  }

  const status = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt);
  const fileName =
    kind === 'answer' ? exam.answerPdfName : exam.questionPdfName;

  if (!fileName || fileName.includes('..') || fileName.includes('/')) {
    return NextResponse.json({ error: 'فایل برای این آزمون موجود نیست' }, { status: 404 });
  }

  if (kind === 'question') {
    if (status !== 'ongoing') {
      return NextResponse.json({ error: 'دسترسی به سوالات در این بازه مجاز نیست' }, { status: 403 });
    }
  } else {
    if (!exam.showAnswerAfterEnd) {
      return NextResponse.json({ error: 'پاسخ‌نامه برای این آزمون منتشر نمی‌شود' }, { status: 403 });
    }
    if (status !== 'finished') {
      return NextResponse.json({ error: 'پاسخ‌نامه پس از پایان آزمون در دسترس است' }, { status: 403 });
    }
  }

  const baseDir = getUploadBaseDir();
  if (!baseDir) {
    return NextResponse.json({ error: 'UPLOAD_BASE_DIR تنظیم نشده' }, { status: 500 });
  }

  const download = request.nextUrl.searchParams.get('download') === '1';
  const sub = kind === 'answer' ? 'answers' : 'questions';
  const path = join(baseDir, 'exams', sub, fileName);

  try {
    const buf = await readFile(path);
    return new NextResponse(buf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${fileName}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'فایل پیدا نشد' }, { status: 404 });
  }
}
