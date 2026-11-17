'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ExamProgressTickPayload } from '@/lib/managedExam/sessionEvents';

export type MonitorViolationEvent = {
  id: string;
  kind: string;
  studentName: string;
  at: string;
};

type Options = {
  examId: string | null;
  enabled?: boolean;
  onProgressTick?: (payload: ExamProgressTickPayload) => void;
  onViolation?: (payload: MonitorViolationEvent) => void;
};

function resolveSignalingUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SIGNALING_URL || '';
  if (typeof window === 'undefined') return configured || 'http://localhost:3000';
  let url = configured || window.location.origin;
  const isLocalhostConfig = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured);
  if (process.env.NODE_ENV === 'production' && isLocalhostConfig) {
    url = window.location.origin;
  }
  return url;
}

export function useExamMonitorSocket({
  examId,
  enabled = true,
  onProgressTick,
  onViolation,
}: Options) {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const onProgressRef = useRef(onProgressTick);
  const onViolationRef = useRef(onViolation);

  useEffect(() => {
    onProgressRef.current = onProgressTick;
  }, [onProgressTick]);

  useEffect(() => {
    onViolationRef.current = onViolation;
  }, [onViolation]);

  useEffect(() => {
    if (!enabled || !examId || typeof window === 'undefined') {
      setConnected(false);
      return;
    }

    const signalingUrl = resolveSignalingUrl();
    const isProductionBrowser = process.env.NODE_ENV === 'production';
    const socket = io(signalingUrl, {
      path: '/api/webrtc/socket',
      transports: isProductionBrowser ? ['polling'] : ['websocket', 'polling'],
      upgrade: !isProductionBrowser,
      reconnection: true,
      reconnectionAttempts: 5,
      withCredentials: true,
    });

    socketRef.current = socket;

    const onConnect = () => {
      setConnected(true);
      socket.emit('join-exam-monitor', { examId });
    };
    const onDisconnect = () => setConnected(false);

    const onTick = (payload: ExamProgressTickPayload) => {
      onProgressRef.current?.(payload);
    };

    const onViolationEvt = (payload: {
      id: string;
      kind: string;
      studentName: string;
      at: string;
    }) => {
      onViolationRef.current?.(payload);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('exam-progress-tick', onTick);
    socket.on('exam-session-event', onViolationEvt);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('exam-progress-tick', onTick);
      socket.off('exam-session-event', onViolationEvt);
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [examId, enabled]);

  return { connected };
}