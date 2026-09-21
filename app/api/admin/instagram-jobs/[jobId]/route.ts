import { NextRequest } from 'next/server';
import { getUserFromJWT } from '@/lib/auth';
import { fail, ok } from '@/lib/api/response';
import { getInstagramJob, publicJob } from '@/lib/video/instagramJobs';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const user = await getUserFromJWT(_request);
  if (!user || user.role !== 'admin') {
    return fail('دسترسی غیرمجاز', 403);
  }
  const { jobId } = await params;
  const job = getInstagramJob(jobId);
  if (!job) return fail('جاب یافت نشد', 404);
  return ok({ job: publicJob(job) });
}
