export function igJobStorageKey(classId: string, recordingId: string) {
  return `drem-ig-job:${classId}:${recordingId}`;
}

export type IgJobPollResult =
  | { kind: 'ok'; job: Record<string, unknown> }
  | { kind: 'gone' }
  | { kind: 'down' }
  | { kind: 'skip' };

export async function pollInstagramJob(jobId: string): Promise<IgJobPollResult> {
  try {
    const res = await fetch(`/api/admin/instagram-jobs/${jobId}`);
    if (res.status === 404) return { kind: 'gone' };
    if (!res.ok) return { kind: 'down' };
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return { kind: 'down' };
    const data = await res.json();
    if (!data?.success || !data.job) return { kind: 'gone' };
    return { kind: 'ok', job: data.job };
  } catch {
    return { kind: 'down' };
  }
}
