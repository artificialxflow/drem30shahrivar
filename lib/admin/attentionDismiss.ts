const STORAGE_KEY = 'admin_attention_dismissed_v1';

export function readDismissedAttentionIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.map(String));
  } catch {
    return new Set();
  }
}

export function dismissAttentionId(id: string): Set<string> {
  const next = readDismissedAttentionIds();
  next.add(id);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
  return next;
}

export function clearDismissedAttention(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

export function filterUndismissed<T extends { id: string }>(items: T[], dismissed: Set<string>): T[] {
  return items.filter((i) => !dismissed.has(i.id));
}