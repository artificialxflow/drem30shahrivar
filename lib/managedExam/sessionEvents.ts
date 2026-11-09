import { getSocketIoServer } from '@/lib/webrtc/server-state';

export const EXAM_VIOLATION_KINDS = ['tab_hidden', 'window_blur', 'visibility_visible'] as const;
export type ExamViolationKind = (typeof EXAM_VIOLATION_KINDS)[number];

export function isExamViolationKind(kind: string): kind is ExamViolationKind {
  return (EXAM_VIOLATION_KINDS as readonly string[]).includes(kind);
}

export function broadcastExamSessionEvent(
  examId: string,
  payload: { id: string; kind: string; studentId: string; studentName: string; at: string },
) {
  const io = getSocketIoServer();
  if (!io) return;
  io.to(`exam-monitor:${examId}`).emit('exam-session-event', payload);
}
