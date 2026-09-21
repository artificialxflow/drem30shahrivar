import { NextRequest, NextResponse } from 'next/server';
import { createReadStream, existsSync } from 'fs';
import { Readable } from 'stream';
import { getUserFromJWT } from '@/lib/auth';
import { fail } from '@/lib/api/response';
import { getInstagramJob } from '@/lib/video/instagramJobs';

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
  if (!job) return fail('جاب یافت نشد', 404);
  if (job.status !== 'done' || !job.outputPath || !existsSync(job.outputPath)) {
    return fail('فایل هنوز آماده نیست', 409);
  }

  const asciiFallbackName = job.downloadName
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '') || 'instagram.mp4';
  const utf8FileName = encodeURIComponent(job.downloadName);

  const nodeStream = createReadStream(job.outputPath);
  return new NextResponse(Readable.toWeb(nodeStream) as ReadableStream, {
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Disposition': `attachment; filename="${asciiFallbackName}"; filename*=UTF-8''${utf8FileName}`,
    },
  });
}
