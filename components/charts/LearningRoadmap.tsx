'use client';

import React, { useState, useMemo } from 'react';
import { TopicProgress, ProgressStatus } from '@/types';
import { Badge, Card } from '@/components/UIComponents';
import { CheckCircle2, Clock, AlertTriangle, BookOpen, Filter } from 'lucide-react';

interface LearningRoadmapProps {
  topics: TopicProgress[];
  onTopicClick?: (topic: TopicProgress) => void;
  showFilters?: boolean;
}

const statusConfig: Record<ProgressStatus, { label: string; variant: 'success' | 'info' | 'neutral' | 'warning'; icon: React.ReactNode }> = {
  done: {
    label: 'تکمیل شده',
    variant: 'success',
    icon: <CheckCircle2 size={16} />,
  },
  'in-progress': {
    label: 'در حال انجام',
    variant: 'info',
    icon: <Clock size={16} />,
  },
  pending: {
    label: 'در صف',
    variant: 'neutral',
    icon: <Clock size={16} />,
  },
  'needs-practice': {
    label: 'نیاز به تمرین',
    variant: 'warning',
    icon: <AlertTriangle size={16} />,
  },
};

export const LearningRoadmap: React.FC<LearningRoadmapProps> = ({
  topics,
  onTopicClick,
  showFilters = true,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<ProgressStatus | 'all'>('all');

  const subjects = useMemo(() => {
    const unique = new Set(topics.map((t) => t.subject));
    return Array.from(unique);
  }, [topics]);

  const filteredTopics = useMemo(() => {
    return topics.filter((topic) => {
      if (selectedSubject !== 'all' && topic.subject !== selectedSubject) return false;
      if (selectedStatus !== 'all' && topic.status !== selectedStatus) return false;
      return true;
    });
  }, [topics, selectedSubject, selectedStatus]);

  const groupedBySubject = useMemo(() => {
    const grouped: Record<string, TopicProgress[]> = {};
    filteredTopics.forEach((topic) => {
      if (!grouped[topic.subject]) {
        grouped[topic.subject] = [];
      }
      grouped[topic.subject].push(topic);
    });
    return grouped;
  }, [filteredTopics]);

  return (
    <div className="space-y-6" dir="rtl">
      {showFilters && (
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                فیلتر بر اساس درس
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">همه دروس</option>
                {subjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                فیلتر بر اساس وضعیت
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as ProgressStatus | 'all')}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">همه وضعیت‌ها</option>
                <option value="done">تکمیل شده</option>
                <option value="in-progress">در حال انجام</option>
                <option value="pending">در صف</option>
                <option value="needs-practice">نیاز به تمرین</option>
              </select>
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-6">
        {Object.keys(groupedBySubject).length === 0 ? (
          <Card>
            <div className="text-center py-8 text-slate-500">
              <BookOpen className="mx-auto mb-4 text-slate-400" size={48} />
              <p>مبحثی یافت نشد</p>
            </div>
          </Card>
        ) : (
          Object.entries(groupedBySubject).map(([subject, subjectTopics]) => (
            <Card key={subject}>
              <div className="mb-4">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen size={20} className="text-primary" />
                  {subject}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {subjectTopics.length} مبحث
                </p>
              </div>

              <div className="space-y-3">
                {subjectTopics.map((topic) => {
                  const config = statusConfig[topic.status];
                  return (
                    <div
                      key={topic.id}
                      className={`
                        p-4 rounded-lg border-2 transition-all cursor-pointer
                        ${topic.status === 'done' ? 'border-emerald-200 bg-emerald-50' : ''}
                        ${topic.status === 'in-progress' ? 'border-blue-200 bg-blue-50' : ''}
                        ${topic.status === 'pending' ? 'border-slate-200 bg-slate-50' : ''}
                        ${topic.status === 'needs-practice' ? 'border-amber-200 bg-amber-50' : ''}
                        ${onTopicClick ? 'hover:shadow-md' : ''}
                      `}
                      onClick={() => onTopicClick?.(topic)}
                    >
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="flex-1">
                          <h4 className="font-bold text-slate-900 mb-1">{topic.title}</h4>
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <span>{topic.grade}</span>
                            {topic.score && (
                              <>
                                <span>•</span>
                                <span>نمره: {topic.score}</span>
                              </>
                            )}
                            {topic.completedDate && (
                              <>
                                <span>•</span>
                                <span>تکمیل: {topic.completedDate}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <Badge variant={config.variant} className="flex items-center gap-1">
                          {config.icon}
                          {config.label}
                        </Badge>
                      </div>

                      {/* Progress Bar */}
                      <div className="mb-2">
                        <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                          <span>پیشرفت</span>
                          <span className="font-medium">{topic.progress}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              topic.status === 'done'
                                ? 'bg-emerald-500'
                                : topic.status === 'in-progress'
                                ? 'bg-blue-500'
                                : topic.status === 'needs-practice'
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                            }`}
                            style={{ width: `${topic.progress}%` }}
                          />
                        </div>
                      </div>

                      {/* Timeline */}
                      <div className="flex items-center gap-4 text-xs text-slate-500 mt-3">
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          <span>شروع: {topic.startDate}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          <span>پایان: {topic.endDate}</span>
                        </div>
                        {topic.testsCount > 0 && (
                          <div className="flex items-center gap-1">
                            <span>
                              تست: {topic.completedTests}/{topic.testsCount}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

