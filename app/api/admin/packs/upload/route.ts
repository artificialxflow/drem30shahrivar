import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { writeFile, mkdir } from 'fs/promises';
import { getUserFromJWT } from '@/lib/auth';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const baseDir = getUploadBaseDir();
  if (!baseDir) {
    return NextResponse.json({ error: 'UPLOAD_BASE_DIR تنظیم نشده است' }, { status: 500 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'فایل ارسال نشده است' }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return NextResponse.json({ error: 'فقط PDF مجاز است' }, { status: 400 });
  }

  const originalFileName = file.name.normalize('NFC');
  const safeName = `${Date.now()}-${originalFileName.replace(/[^a-zA-Z0-9._\u0600-\u06FF-]/g, '_')}`;
  const dir = join(baseDir, 'packs');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, safeName), Buffer.from(await file.arrayBuffer()));

  return NextResponse.json({ success: true, fileName: safeName, originalFileName });
}
