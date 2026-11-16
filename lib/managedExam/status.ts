export function resolveManagedExamStatus(
  stored: string,
  startAt: Date,
  endAt: Date,
  now = new Date(),
): 'draft' | 'scheduled' | 'ongoing' | 'finished' {
  if (stored === 'draft') return 'draft';
  if (stored === 'cancelled') return 'finished';
  if (now < startAt) return 'scheduled';
  if (now > endAt) return 'finished';
  return 'ongoing';
}

export function scoreFromAnswerKey(answerKey: string, answers: string[]): number {
  const key = answerKey.trim().toUpperCase().replace(/\s/g, '');
  if (!key.length) return 0;
  let correct = 0;
  const normalizeChoice = (raw: string): string => {
    const t = raw.trim().toUpperCase();
    if (/^[1-4]$/.test(t)) return 'ABCD'[Number(t) - 1] ?? '';
    return t[0] || '';
  };
  for (let i = 0; i < key.length; i++) {
    const ans = normalizeChoice(answers[i] || '');
    if (ans && ans === key[i]) correct += 1;
  }
  return Math.round((correct / key.length) * 100);
}
