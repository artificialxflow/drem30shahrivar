import { NextRequest, NextResponse } from 'next/server';
import { createReadStream, existsSync } from 'fs';
import { Readable } from 'stream';
import { getUserFromJWT } from '@/lib/auth';
import { fail } from '@/lib/api/response';
import { getSavedInstagramExport } from '@/lib/video/instagramStore';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; exportId: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return fail('دسترسی غیرمجاز', 403);
  }
  const { id, exportId } = await params;
  const saved = await getSavedInstagramExport(id, exportId);
  if (!saved || !existsSync(saved.filePath)) {
    return fail('فایل اینستاگرام یافت نشد', 404);
  }

  const asciiFallbackName = saved.downloadName
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '') || 'instagram.mp4';
  const utf8FileName = encodeURIComponent(saved.downloadName);

  const nodeStream = createReadStream(saved.filePath);
  return new NextResponse(Readable.toWeb(nodeStream) as ReadableStream, {
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Disposition': `attachment; filename="${asciiFallbackName}"; filename*=UTF-8''${utf8FileName}`,
    },
  });
}
