export function resolveManagedExamStatus(
  stored: string,
  startAt: Date,
  endAt: Date,
  now = new Date(),
): 'scheduled' | 'ongoing' | 'finished' {
  if (stored === 'cancelled') return 'finished';
  if (now < startAt) return 'scheduled';
  if (now > endAt) return 'finished';
  return 'ongoing';
}

export function scoreFromAnswerKey(answerKey: string, answers: string[]): number {
  const key = answerKey.trim().toUpperCase().replace(/\s/g, '');
  if (!key.length) return 0;
  let correct = 0;
  for (let i = 0; i < key.length; i++) {
    const ans = (answers[i] || '').trim().toUpperCase();
    if (ans && ans[0] === key[i]) correct += 1;
  }
  return Math.round((correct / key.length) * 100);
}
