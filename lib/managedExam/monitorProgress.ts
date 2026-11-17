import { parseAnswerKeyJson } from '@/lib/managedExam/answerKey';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export type MonitorStudentStatus = 'running' | 'finished' | 'absent' | 'idle';

export type MonitorResultLike = {
  submittedAt: Date | null;
  startedAt: Date | null;
  score: number | null;
  currentQuestionIndex: number;
  currentBookletIndex: number;
  lastHeartbeatAt: Date | null;
  answersDraft: unknown;
  answers: unknown;
};

export type MonitorExamLike = {
  startAt: Date;
  endAt: Date;
  entranceDeadlineMinutes: number;
  audience: string;
  multiBooklet: boolean;
};

export function countAnsweredInDraft(
  answersDraft: unknown,
  answers: unknown,
  questionCount: number,
): number {
  const draft = parseAnswerKeyJson(answersDraft) ?? parseAnswerKeyJson(answers);
  if (!draft) return 0;
  const keys = Object.keys(draft)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n >= 1);
  if (keys.length === 0) return 0;
  let filled = 0;
  for (const k of keys) {
    const v = draft[String(k)];
    if (v != null && v >= 1 && v <= 4) filled += 1;
  }
  if (questionCount > 0) {
    return Math.min(filled, questionCount);
  }
  return filled;
}

export function computeMonitorProgressPercent(
  result: MonitorResultLike | null | undefined,
  questionCount: number,
): number {
  const q = Math.max(1, questionCount);
  if (!result) return 0;
  if (result.submittedAt) {
    if (result.score != null && Number.isFinite(result.score)) {
      return Math.min(100, Math.max(0, Math.round(result.score)));
    }
    return 100;
  }
  if (!result.startedAt) return 0;
  const answered = countAnsweredInDraft(result.answersDraft, result.answers, q);
  if (answered > 0) {
    return Math.min(100, Math.round((answered / q) * 100));
  }
  return Math.min(100, Math.round(((result.currentQuestionIndex || 0) / q) * 100));
}

export function resolveMonitorStatus(
  result: MonitorResultLike | null | undefined,
  exam: MonitorExamLike,
  now: Date,
): MonitorStudentStatus {
  if (result?.submittedAt) return 'finished';
  if (result?.startedAt) return 'running';
  const entranceMs = (exam.entranceDeadlineMinutes || 15) * 60 * 1000;
  const pastEntrance = now.getTime() > exam.startAt.getTime() + entranceMs;
  return pastEntrance ? 'absent' : 'idle';
}

export function formatMonitorTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

export function isHeartbeatStale(lastHeartbeatAt: Date | null | undefined, now: Date, sec = 45): boolean {
  if (!lastHeartbeatAt) return false;
  return now.getTime() - lastHeartbeatAt.getTime() > sec * 1000;
}