import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { readFile } from 'fs/promises';
import { getUserFromJWT } from '@/lib/auth';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const fileName = request.nextUrl.searchParams.get('fileName')?.trim();
  const kind = request.nextUrl.searchParams.get('kind') === 'answer' ? 'answer' : 'question';
  if (!fileName || fileName.includes('..') || fileName.includes('/')) {
    return NextResponse.json({ error: 'نام فایل نامعتبر' }, { status: 400 });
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
