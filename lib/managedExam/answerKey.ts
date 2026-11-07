import { scoreFromAnswerKey } from '@/lib/managedExam/status';

export type AnswerKeyJson = Record<string, number>;

type PackKeySource = {
  answerKeyJson: unknown;
  questionCount: number;
};

export function parseAnswerKeyJson(raw: unknown): AnswerKeyJson | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: AnswerKeyJson = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Number(v);
    if (Number.isFinite(n) && n >= 1 && n <= 4) out[k] = n;
  }
  return Object.keys(out).length ? out : null;
}

/** ادغام کلید بسته‌ها با شماره‌گذاری سراسری ۱..N (ترتیب sortOrder بسته در آزمون). */
export function mergePackAnswerKeys(packs: PackKeySource[]): AnswerKeyJson {
  const merged: AnswerKeyJson = {};
  let globalQ = 1;
  for (const pack of packs) {
    const local = parseAnswerKeyJson(pack.answerKeyJson);
    const count = Math.max(pack.questionCount || 0, local ? Object.keys(local).length : 0);
    for (let localQ = 1; localQ <= count; localQ++) {
      const opt = local?.[String(localQ)] ?? local?.[localQ];
      if (opt) merged[String(globalQ)] = opt;
      globalQ += 1;
    }
  }
  return merged;
}

export function answerKeyJsonToLegacyString(json: AnswerKeyJson): string {
  const indices = Object.keys(json)
    .map((k) => Number(k))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  return indices
    .map((i) => {
      const opt = json[String(i)] ?? json[i];
      return 'ABCD'[(opt || 1) - 1] ?? 'A';
    })
    .join('');
}

export function questionCountFromKey(json: AnswerKeyJson | null, legacyKey: string | null | undefined): number {
  if (json && Object.keys(json).length > 0) {
    const nums = Object.keys(json).map(Number).filter((n) => Number.isFinite(n));
    return nums.length ? Math.max(...nums) : 0;
  }
  return legacyKey?.trim().length ?? 0;
}

/** ورودی PATCH/submit: آرایه گزینه‌ها یا آبجکت `{ "1": 2, ... }` → فرمت ذخیره در DB. */
export function studentAnswersInputToJson(raw: unknown): AnswerKeyJson {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return parseAnswerKeyJson(raw) ?? {};
  }
  if (Array.isArray(raw)) {
    return answersArrayToJson(raw.map((a) => String(a)));
  }
  return {};
}

export function answersArrayToJson(answers: string[]): AnswerKeyJson {
  const json: AnswerKeyJson = {};
  answers.forEach((a, i) => {
    const n = Number(String(a).trim());
    if (n >= 1 && n <= 4) json[String(i + 1)] = n;
  });
  return json;
}

export function jsonToAnswersArray(json: AnswerKeyJson, count: number): string[] {
  return Array.from({ length: count }, (_, i) => {
    const v = json[String(i + 1)];
    return v != null ? String(v) : '';
  });
}

export function scoreStudentAnswers(
  mergedJson: AnswerKeyJson | null,
  legacyKey: string | null | undefined,
  answers: string[],
): number | null {
  const json = mergedJson && Object.keys(mergedJson).length > 0 ? mergedJson : null;
  if (json) {
    const indices = Object.keys(json)
      .map(Number)
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);
    if (!indices.length) return null;
    let correct = 0;
    indices.forEach((q, arrIdx) => {
      const expected = json[String(q)];
      const given = Number(String(answers[arrIdx] ?? '').trim());
      if (expected && given === expected) correct += 1;
    });
    return Math.round((correct / indices.length) * 100);
  }
  if (legacyKey?.trim()) {
    return scoreFromAnswerKey(legacyKey, answers);
  }
  return null;
}
