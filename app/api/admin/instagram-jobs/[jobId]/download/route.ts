import { NextRequest, NextResponse } from 'next/server';
import { createReadStream, existsSync } from 'fs';
import { Readable } from 'stream';
import { getUserFromJWT } from '@/lib/auth';
import { fail } from '@/lib/api/response';
import { getInstagramJob } from '@/lib/video/instagramJobs';
import { getSavedInstagramExport } from '@/lib/video/instagramStore';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return fail('دسترسی غیرمجاز', 403);
  }
  const { jobId } = await params;
  const job = getInstagramJob(jobId);
  const classId = request.nextUrl.searchParams.get('classId');
  const fromDisk = !job && classId ? await getSavedInstagramExport(classId, jobId) : null;
  const filePath = job?.status === 'done' ? job.outputPath : fromDisk?.filePath;
  const downloadName = job?.downloadName || fromDisk?.downloadName || 'instagram.mp4';
  if (!filePath || !existsSync(filePath)) {
    return fail(job && job.status !== 'done' ? 'فایل هنوز آماده نیست' : 'فایل اینستاگرام یافت نشد', job && job.status !== 'done' ? 409 : 404);
  }

  const asciiFallbackName = downloadName
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '') || 'instagram.mp4';
  const utf8FileName = encodeURIComponent(downloadName);

  const nodeStream = createReadStream(filePath);
  return new NextResponse(Readable.toWeb(nodeStream) as ReadableStream, {
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Disposition': `attachment; filename="${asciiFallbackName}"; filename*=UTF-8''${utf8FileName}`,
    },
  });
}
