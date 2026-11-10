/** متن خطای فارسی از بدنه JSON یا متن خام API */
export function parseApiErrorMessage(body: string, status?: number): string {
  const trimmed = body.trim();
  if (!trimmed) {
    return status ? `خطا (${status})` : 'خطای ناشناخته';
  }
  if (trimmed.startsWith('{')) {
    try {
      const j = JSON.parse(trimmed) as { error?: string; message?: string };
      if (j.error) return j.error;
      if (j.message) return j.message;
    } catch {
      /* fall through */
    }
  }
  return trimmed;
}
