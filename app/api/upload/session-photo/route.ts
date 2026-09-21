import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { getUserFromJWT } from '@/lib/auth';
import prisma from '@/lib/prisma';

/** Sanitize filename to prevent path traversal; allow only safe chars and one extension */
function sanitizeFilename(name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.\./g, '_').trim();
  return safe || 'image';
}

export async function POST(req: NextRequest) {
  const user = await getUserFromJWT(req);
  if (!user || (user.role !== 'admin' && user.role !== 'student')) {
    return NextResponse.json(
      { error: 'دسترسی غیرمجاز' },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const classId = formData.get('classId') as string;

    if (!file || !classId) {
      return NextResponse.json(
        { error: 'فایل و شناسه کلاس الزامی است' },
        { status: 400 }
      );
    }

    const classExists = await prisma.class.findUnique({
      where: { id: classId },
      select: { id: true, teacherId: true },
    });
    if (!classExists) {
      return NextResponse.json({ error: 'کلاس یافت نشد' }, { status: 404 });
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    const isAllowed = allowedTypes.some((t) => file.type.startsWith(t) || file.type === t);
    if (!isAllowed) {
      return NextResponse.json(
        { error: 'فقط تصاویر و فایل PDF مجاز هستند' },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'حجم فایل نباید بیشتر از 5MB باشد' },
        { status: 400 }
      );
    }

    const UPLOAD_BASE_DIR = process.env.UPLOAD_BASE_DIR;
    if (!UPLOAD_BASE_DIR) {
      return NextResponse.json(
        { error: 'مسیر ذخیره‌سازی تنظیم نشده است' },
        { status: 500 }
      );
    }

    const safeName = sanitizeFilename(file.name);
    const savedFilename = `${Date.now()}-${safeName}`;
    const dir = join(UPLOAD_BASE_DIR, 'session-photos', classId);
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true });
    }
    const filePath = join(dir, savedFilename);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    const pathname = `/api/upload/session-photo/${classId}/${savedFilename}`;
    const url = pathname;

    return NextResponse.json(
      { url, pathname, contentType: file.type },
      { status: 201 }
    );
  } catch (error: unknown) {
    const e = error as Error;
    console.error('Error uploading photo:', e);
    return NextResponse.json(
      { error: e?.message || 'خطا در آپلود عکس' },
      { status: 500 }
    );
  }
}
