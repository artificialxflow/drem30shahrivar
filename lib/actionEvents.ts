export async function trackAction(action: string, status: 'success' | 'failed' | 'info', page: string, meta?: Record<string, unknown>) {
  try {
    await fetch('/api/admin/action-events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, status, page, meta }),
    });
  } catch {
    // non-blocking telemetry
  }
}
