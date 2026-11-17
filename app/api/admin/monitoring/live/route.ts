import { NextRequest, NextResponse } from 'next/server';
import { getUserFromJWT } from '@/lib/auth';
import { buildLiveMonitorPayload } from '@/lib/managedExam/buildLiveMonitorPayload';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const examId = request.nextUrl.searchParams.get('examId')?.trim() || null;
  const payload = await buildLiveMonitorPayload(examId);
  return NextResponse.json(payload);
}