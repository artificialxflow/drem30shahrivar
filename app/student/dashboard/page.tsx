'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { RoleAccessNotice } from '@/components/auth/RoleAccessNotice';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Card, Button } from '@/components/UIComponents';
import { useAuth } from '@/contexts/AuthContext';
import { BookOpen, ClipboardList, TrendingUp, Calendar, Target, ArrowLeft } from 'lucide-react';
import type { StudentProgress, ProgressStats } from '@/types';
import { AiStatusHint, RagCitationList, type RagCitationItem } from '@/components/ai/AiAnalysisExtras';
import { countStudentUpcomingExams } from '@/lib/student/examCounts';

const ProgressDonutChart = dynamic(() => import('@/components/charts/ProgressDonutChart').then(mod => ({ default: mod.ProgressDonutChart })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>,
});

export default function StudentDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [stats, setStats] = useState<ProgressStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [examsLoading, setExamsLoading] = useState(true);
  const [examsError, setExamsError] = useState(false);
  const [summary, setSummary] = useState<{ classesToday: number; examsUpcoming: number }>({ classesToday: 0, examsUpcoming: 0 });

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    const fetchProgress = async () => {
      setExamsLoading(true);
      setExamsError(false);
      try {
        const progressRes = await fetch('/api/student/progress', { credentials: 'include' });
        const data = await progressRes.json();
        if (progressRes.ok && data.success) {
          setProgress(data.progress);
          setStats(data.stats);
          setSummary((s) => ({
            ...s,
            classesToday: data.progress?.subjects?.length || 0,
          }));
        }
      } catch (err) {
        console.error('Error fetching progress:', err);
      } finally {
        setLoading(false);
      }
      try {
        const examsRes = await fetch('/api/student/exams', { credentials: 'include' });
        let examsUpcoming = 0;
        if (examsRes.ok) {
          const examsData = await examsRes.json();
          if (examsData.success && Array.isArray(examsData.exams)) {
            examsUpcoming = countStudentUpcomingExams(examsData.exams);
          }
        } else {
          setExamsError(true);
        }
        setSummary((s) => ({ ...s, examsUpcoming }));
      } catch (err) {
        console.error('Error fetching exams:', err);
        setExamsError(true);
      } finally {
        setExamsLoading(false);
      }
    };
    fetchProgress();
  }, [user?.id]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 w-full">
      <Suspense fallback={null}>
        <RoleAccessNotice />
      </Suspense>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">داشبورد شخصی</h1>
        <p className="text-slate-500 mt-1">برنامه مطالعاتی و آزمون‌های شما</p>
      </div>

      {/* برنامه امروز */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="text-primary" size={20} />
          <h2 className="text-lg font-bold text-slate-900">برنامه مطالعاتی امروز</h2>
        </div>
        <div className="space-y-3">
          {progress?.subjects && progress.subjects.length > 0 ? (
            progress.subjects.slice(0, 3).map((s) => (
              <div key={s.subject} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-slate-900">{s.subject}</p>
                  <p className="text-sm text-slate-500">پیشرفت: {s.overallProgress}٪</p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-slate-500 text-sm">هنوز کلاسی ثبت‌نام نشده است</p>
          )}
        </div>
      </Card>

      {/* کارت‌های خلاصه */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-3 rounded-lg">
              <BookOpen className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">درس‌های امروز</p>
              <p className="text-2xl font-bold text-slate-900">{loading ? '-' : summary.classesToday}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-emerald-100 p-3 rounded-lg">
              <ClipboardList className="text-emerald-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">آزمون‌های پیش‌رو</p>
              <p className="text-2xl font-bold text-slate-900">
                {examsLoading ? '—' : examsError ? '!' : summary.examsUpcoming}
              </p>
              {examsError ? <p className="text-[10px] text-amber-700 mt-1">بارگذاری آزمون ناموفق</p> : null}
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-amber-100 p-3 rounded-lg">
              <TrendingUp className="text-amber-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">تراز فعلی</p>
              <p className="text-2xl font-bold text-slate-900">{loading ? '-' : '-'}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 p-3 rounded-lg">
              <Calendar className="text-indigo-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">روزهای مطالعه</p>
              <p className="text-2xl font-bold text-slate-900">{loading ? '-' : (stats?.completed ?? 0)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* کارت پیشرفت کلی */}
      {loading ? (
        <Card>
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </Card>
      ) : progress && stats ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Target className="text-primary" size={20} />
                <h2 className="text-lg font-bold text-slate-900">پیشرفت کلی</h2>
              </div>
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowLeft size={14} />}
                onClick={() => router.push('/student/progress')}
              >
                مشاهده کامل
              </Button>
            </div>
            <ProgressDonutChart stats={stats} size="md" showLegend={true} />
            <div className="mt-4 pt-4 border-t border-slate-200 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">پیشرفت کلاس:</span>
                <span className="font-bold text-slate-900">
                  {progress.classProgressPercent ?? progress.overallProgress}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">پیشرفت آزمون:</span>
                <span className="font-bold text-slate-900">{progress.examProgressPercent ?? 0}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">میانگین نمره:</span>
                <span className="font-bold text-slate-900">{progress.averageScore.toFixed(1)}</span>
              </div>
              {(progress.classProgressPercent ?? 0) === 0 &&
              (progress.examProgressPercent ?? 0) > 0 &&
              (progress.subjects?.length ?? 0) === 0 ? (
                <p className="text-xs text-slate-500">پیشرفت کلی از آزمون‌های مرکز محاسبه می‌شود.</p>
              ) : null}
            </div>
          </Card>
          <Card>
            <h2 className="text-lg font-bold text-slate-900 mb-4">خلاصه پیشرفت در دروس</h2>
            <div className="space-y-3">
              {progress.subjects && progress.subjects.length > 0 ? (
                progress.subjects.slice(0, 4).map((subject) => (
                  <div key={subject.subject} className="p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-slate-900">{subject.subject}</span>
                      <span className="text-sm font-bold text-blue-600">{subject.overallProgress}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all"
                        style={{ width: `${subject.overallProgress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2 text-xs text-slate-600">
                      <span>میانگین: {subject.averageScore.toFixed(1)}</span>
                      <span>{subject.completedTopics}/{subject.totalTopics} مبحث</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-slate-500 text-sm">هنوز کلاسی ثبت‌نام نشده است</p>
              )}
            </div>
          </Card>
        </div>
      ) : (
        <Card>
          <p className="text-slate-500 text-center py-8">هنوز کلاسی ثبت‌نام نشده است. پس از ثبت‌نام در کلاس‌ها، پیشرفت شما اینجا نمایش داده می‌شود.</p>
        </Card>
      )}

      <StudentAiAdvise />
    </div>
  );
}

function StudentAiAdvise() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiHealth, setAiHealth] = useState<string | null>(null);
  const [citations, setCitations] = useState<RagCitationItem[]>([]);
  const [lastProvider, setLastProvider] = useState<string | undefined>();

  useEffect(() => {
    fetch('/api/ai/health')
      .then((r) => r.json())
      .then((d) => setAiHealth(d.activeProvider ?? null))
      .catch(() => setAiHealth(null));
  }, []);

  const ask = async () => {
    setLoading(true);
    setCitations([]);
    const res = await fetch('/api/ai/advise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setAnswer(data.result);
      setLastProvider(data.provider);
      setCitations(data.ragCitations || []);
    } else setAnswer(data.error || 'خطا');
  };

  return (
    <Card>
      <h2 className="text-lg font-bold text-slate-900 mb-2">مشاور هوشمند</h2>
      <p className="text-sm text-slate-500 mb-3">
        فقط «مشاور هوشمند» برای دانش‌آموز فعال است؛ تحلیل والد/ادمین از این نقش در دسترس نیست. بر اساس پیشرفت و آزمون‌های شما (بدون افشای آزمون جاری)
        {aiHealth ? (
          <span className="mr-1">
            · AI: <span className="font-medium text-slate-700">{aiHealth}</span>
          </span>
        ) : null}
      </p>
      <textarea
        className="w-full border border-slate-200 rounded-lg p-3 text-sm min-h-[72px] mb-3"
        placeholder="سؤال خود را بپرسید…"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
      />
      <Button onClick={ask} disabled={loading || !question.trim()}>
        {loading ? '…' : 'دریافت مشاوره'}
      </Button>
      {answer && (
        <>
          <AiStatusHint provider={lastProvider} />
          <pre className="mt-2 text-sm text-slate-800 whitespace-pre-wrap bg-slate-50 p-3 rounded-lg">{answer}</pre>
          <RagCitationList citations={citations} />
        </>
      )}
    </Card>
  );
}
