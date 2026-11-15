import { ReactNode } from "react";

export type UserRole = 'admin' | 'student' | 'parent';

export interface NavItem {
  label: string;
  icon: ReactNode;
  path: string;
}

export interface StudentStats {
  id: number;
  name: string;
  grade: string;
  averageScore: number;
  status: 'active' | 'inactive';
}

export interface Exam {
  id: number;
  title: string;
  date: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  participants: number;
  duration?: number; // in minutes
}

export interface ChartData {
  name: string;
  score: number;
  avg: number;
}

// Progress Types
export type ProgressStatus = 'done' | 'in-progress' | 'pending' | 'needs-practice';

export interface TopicProgress {
  id: string;
  title: string;
  subject: string;
  grade: string;
  status: ProgressStatus;
  progress: number; // 0-100
  startDate: string;
  endDate: string;
  completedDate?: string;
  score?: number; // نمره در آزمون
  testsCount: number;
  completedTests: number;
}

export interface SubjectProgress {
  subject: string;
  grade: string;
  overallProgress: number; // 0-100
  averageScore: number;
  topics: TopicProgress[];
  completedTopics: number;
  totalTopics: number;
}

export type ProgressPrimaryMetric = 'class' | 'exam';

export interface StudentProgress {
  studentId: string;
  studentName: string;
  grade: string;
  overallProgress: number; // 0-100 — متریک اصلی بر اساس primaryMetric
  classProgressPercent?: number;
  examProgressPercent?: number;
  primaryMetric?: ProgressPrimaryMetric;
  averageScore: number;
  subjects: SubjectProgress[];
  completedTopics: number;
  totalTopics: number;
  inProgressTopics: number;
  pendingTopics: number;
  needsPracticeTopics: number;
}

export interface ProgressStats {
  completed: number;
  inProgress: number;
  pending: number;
  needsPractice: number;
  total: number;
}

