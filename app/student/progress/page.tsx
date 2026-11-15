'use client';

import React, { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card, Badge, Button } from '@/components/UIComponents';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { TrendingUp, BookOpen, Target, Award, Calendar, ClipboardList } from 'lucide-react';
import type { StudentProgress, ProgressStats } from '@/types';

const ProgressDonutChart = dynamic(() => import('@/components/charts/ProgressDonutChart').then(mod => ({ default: mod.ProgressDonutChart })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>,
});

const SubjectRadarChart = dynamic(() => import('@/components/charts/SubjectRadarChart').then(mod => ({ default: mod.SubjectRadarChart })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>,
});

const LearningRoadmap = dynamic(() => import('@/components/charts/LearningRoadmap').then(mod => ({ default: mod.LearningRoadmap })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>,
});

function ProgressTabEmpty({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-12 px-4 text-center space-y-3 border border-dashed border-slate-200 rounded-xl bg-slate-50/80">
      <p className="font-medium text-slate-800">{title}</p>
      <p className="text-sm text-slate-600 max-w-lg mx-auto">{description}</p>
      {actionLabel && onAction ? (
        <Button variant="outline" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export default function StudentProgressPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [stats, setStats] = useState<ProgressStats | null>(null);
  const [radarData, setRadarData] = useState<{ subject: string; student: number; average: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'subjects' | 'roadmap'>('overview');
  const [timeRange, setTimeRange] = useState<'month' | 'quarter' | 'year'>('quarter');
  const [managedExamsRecent, setManagedExamsRecent] = useState<
    { title: string; score: number | null; submittedAt: string | null }[]
  >([]);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    const fetchProgress = async () => {
      try {
        const res = await fetch('/api/student/progress', { credentials: 'include' });
        const data = await res.json();
        if (res.ok && data.success) {
          setProgress(data.progress);
          setStats(data.stats);
          setRadarData(data.radarData || []);
          setManagedExamsRecent(data.managedExamsRecent || []);
        }
      } catch (err) {
        console.error('Error fetching progress:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProgress();
  }, [user?.id]);

  const allTopics = useMemo(() => {
    if (!progress) return [];
    const topics: any[] = [];
    progress.subjects?.forEach((subject) => {
      topics.push(...(subject.topics || []));
    });
    return topics;
  }, [progress]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" dir="rtl">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!progress) {
    return (
      <div className="flex items-center justify-center h-64" dir="rtl">
        <p className="text-slate-500">داده‌ای یافت نشد</p>
      </div>
    );
  }

  const hasEnrollments = (progress.subjects?.length ?? 0) > 0;
  const hasTopicRoadmap = allTopics.length > 0;

  const tabs = [
    { id: 'overview', label: 'نمودار کلی', icon: <TrendingUp size={18} /> },
    { id: 'subjects', label: 'تحلیل دروس', icon: <BookOpen size={18} /> },
    { id: 'roadmap', label: 'نقشه راه', icon: <Target size={18} /> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">نقشه پیشرفت درسی</h1>
        <p className="text-slate-500 text-sm mt-1">مشاهده پیشرفت و عملکرد در دروس مختلف</p>
      </div>

      {/* کارت‌های خلاصه */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-emerald-100 p-3 rounded-lg">
              <Target className="text-emerald-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">پیشرفت کلی ({progress.primaryMetric === 'exam' ? 'آزمون' : 'کلاس'})</p>
              <p className="text-2xl font-bold text-slate-900">{progress.overallProgress}%</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-sky-100 p-3 rounded-lg">
              <BookOpen className="text-sky-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">پیشرفت کلاس</p>
              <p className="text-2xl font-bold text-slate-900">{progress.classProgressPercent ?? 0}%</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-violet-100 p-3 rounded-lg">
              <ClipboardList className="text-violet-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">پیشرفت آزمون</p>
              <p className="text-2xl font-bold text-slate-900">{progress.examProgressPercent ?? 0}%</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-3 rounded-lg">
              <Award className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">مباحث تکمیل شده</p>
              <p className="text-2xl font-bold text-slate-900">{stats?.completed ?? 0}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-amber-100 p-3 rounded-lg">
              <BookOpen className="text-amber-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">در حال انجام</p>
              <p className="text-2xl font-bold text-slate-900">{stats?.inProgress ?? 0}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 p-3 rounded-lg">
              <TrendingUp className="text-indigo-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">میانگین نمره</p>
              <p className="text-2xl font-bold text-slate-900">{progress.averageScore.toFixed(1)}</p>
            </div>
          </div>
        </Card>
      </div>

      {managedExamsRecent.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-slate-900 mb-4">آخرین آزمون‌های مرکز آزمون</h2>
          <ul className="space-y-2">
            {managedExamsRecent.map((exam, idx) => (
              <li
                key={`${exam.title}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm border-b border-slate-100 py-2 last:border-0"
              >
                <span className="font-medium text-slate-800">{exam.title}</span>
                <span className="text-emerald-700 font-bold">
                  {exam.score != null ? `${exam.score.toFixed(1)}%` : '—'}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Tabs */}
      <Card noPadding>
        <div className="border-b border-slate-200">
          <div className="flex gap-2 p-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'overview' | 'subjects' | 'roadmap')}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors
                  ${activeTab === tab.id
                    ? 'bg-primary text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                  }
                `}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'overview' && stats && (
            <div className="space-y-6">
              {!hasEnrollments ? (
                <ProgressTabEmpty
                  title="هنوز پیشرفت درسی ثبت نشده"
                  description="پس از ثبت‌نام در کلاس‌های مدرسه، نمودار کلی و آمار تکمیل مباحث اینجا نمایش داده می‌شود."
                  actionLabel="بازگشت به داشبورد"
                  onAction={() => router.push('/student/dashboard')}
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <h3 className="text-lg font-bold text-slate-900 mb-4">پیشرفت کلی</h3>
                    <ProgressDonutChart stats={stats} size="md" />
                  </Card>
                  <Card>
                    <h3 className="text-lg font-bold text-slate-900 mb-4">آمار تفصیلی</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg">
                        <span className="text-sm text-slate-700">تکمیل شده</span>
                        <span className="font-bold text-emerald-700">{stats.completed}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                        <span className="text-sm text-slate-700">در حال انجام</span>
                        <span className="font-bold text-blue-700">{stats.inProgress}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm text-slate-700">در صف</span>
                        <span className="font-bold text-slate-700">{stats.pending}</span>
                      </div>
                      {stats.needsPractice > 0 && (
                        <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                          <span className="text-sm text-slate-700">نیاز به تمرین</span>
                          <span className="font-bold text-amber-700">{stats.needsPractice}</span>
                        </div>
                      )}
                    </div>
                  </Card>
                </div>
              )}
            </div>
          )}

          {activeTab === 'subjects' && (
            <div className="space-y-6">
              {!hasEnrollments ? (
                <ProgressTabEmpty
                  title="تحلیل دروس در دسترس نیست"
                  description="برای نمودار رادار و کارت هر درس، ابتدا باید در کلاس‌های مدرسه ثبت‌نام کنید."
                  actionLabel="مشاهده آزمون‌ها"
                  onAction={() => router.push('/student/exams')}
                />
              ) : (
                <>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900">تحلیل عملکرد در دروس</h3>
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value as 'month' | 'quarter' | 'year')}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="month">ماهانه</option>
                  <option value="quarter">فصلی</option>
                  <option value="year">سالانه</option>
                </select>
              </div>
              {radarData.length > 0 && (
                <Card>
                  <SubjectRadarChart data={radarData} size="md" />
                </Card>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {progress.subjects?.map((subject) => (
                  <Card key={subject.subject}>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-slate-900">{subject.subject}</h4>
                      <Badge variant="info">{subject.overallProgress}%</Badge>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-600">میانگین نمره:</span>
                        <span className="font-medium">{subject.averageScore.toFixed(1)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">مباحث تکمیل شده:</span>
                        <span className="font-medium">
                          {subject.completedTopics}/{subject.totalTopics}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full bg-blue-500 transition-all"
                          style={{ width: `${subject.overallProgress}%` }}
                        />
                      </div>
                    </div>
                  </Card>
                )) ?? null}
              </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'roadmap' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900">نقشه راه یادگیری</h3>
                {hasTopicRoadmap ? (
                  <Badge variant="info">
                    {allTopics.length} مبحث
                  </Badge>
                ) : null}
              </div>
              {hasTopicRoadmap ? (
                <LearningRoadmap topics={allTopics} showFilters={true} />
              ) : (
                <ProgressTabEmpty
                  title="نقشه راه خالی است"
                  description="مباحث یادگیری پس از اتصال به topic_progress و ثبت‌نام در کلاس‌ها اینجا ظاهر می‌شوند. تا آن زمان از برنامه مطالعاتی و آزمون‌ها استفاده کنید."
                  actionLabel="برنامه مطالعاتی"
                  onAction={() => router.push('/student/schedule')}
                />
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
