import { NextRequest } from 'next/server';
import { getUserFromJWT } from '@/lib/auth';
import { fail, ok } from '@/lib/api/response';
import { listInstagramExports } from '@/lib/video/instagramStore';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return fail('دسترسی غیرمجاز', 403);
  }
  const { id } = await params;
  const recordingId = request.nextUrl.searchParams.get('recordingId') || undefined;
  const exportsList = await listInstagramExports(id, recordingId);
  return ok({
    exports: exportsList.map((item) => ({
      id: item.id,
      classId: item.classId,
      recordingId: item.recordingId,
      downloadName: item.downloadName,
      format: item.format,
      framing: item.framing,
      quality: item.quality,
      createdAt: item.createdAt,
    })),
  });
}
