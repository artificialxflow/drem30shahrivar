import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { join, resolve } from 'path';
import { existsSync } from 'fs';

/** Sanitize filename: only allow alphanumeric, dot, dash, underscore (no path traversal) */
function isSafeFilename(name: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(name) && !name.includes('..');
}

const EXT_TO_TYPE: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
};

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ classId: string; filename: string }> }
) {
  try {
    const { classId, filename } = await params;
    if (!classId || !filename || !isSafeFilename(filename)) {
      return NextResponse.json({ error: 'نام فایل نامعتبر است' }, { status: 400 });
    }

    const UPLOAD_BASE_DIR = process.env.UPLOAD_BASE_DIR;
    if (!UPLOAD_BASE_DIR) {
      return NextResponse.json(
        { error: 'مسیر ذخیره‌سازی تنظیم نشده است' },
        { status: 500 }
      );
    }

    const baseDir = resolve(UPLOAD_BASE_DIR, 'session-photos');
    const filePath = resolve(baseDir, classId, filename);
    if (!filePath.startsWith(baseDir)) {
      return NextResponse.json({ error: 'مسیر نامعتبر' }, { status: 400 });
    }

    if (!existsSync(filePath)) {
      return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 404 });
    }

    const ext = filename.includes('.') ? filename.slice(filename.lastIndexOf('.')) : '';
    const contentType = EXT_TO_TYPE[ext.toLowerCase()] || 'application/octet-stream';
    const isImage = IMAGE_TYPES.includes(contentType);

    const buffer = await readFile(filePath);
    const headers: Record<string, string> = {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400',
    };
    if (!isImage) {
      const safeName = filename.includes('-') ? filename.slice(filename.indexOf('-') + 1) : filename;
      headers['Content-Disposition'] = `attachment; filename="${safeName.replace(/"/g, '\\"')}"`;
    }

    return new NextResponse(buffer, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error('Error serving session photo:', error);
    return NextResponse.json(
      { error: 'خطا در خواندن فایل' },
      { status: 500 }
    );
  }
}
