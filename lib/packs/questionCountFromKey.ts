export function questionCountFromAnswerKeyJson(
  json: Record<string, unknown> | null | undefined,
): number {
  if (!json || typeof json !== 'object') return 0;
  return Object.keys(json).length;
}

export function mergedQuestionCount(declared: number, keyJson: Record<string, unknown> | null | undefined): number {
  return Math.max(declared || 0, questionCountFromAnswerKeyJson(keyJson));
}