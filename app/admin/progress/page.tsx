'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Card, Badge, Input, Table, Column, Button, Modal } from '@/components/UIComponents';
import { Search, Eye, Filter, Sparkles } from 'lucide-react';
import type { StudentProgress, ProgressStats } from '@/types';
import { RagCitationList, type RagCitationItem } from '@/components/ai/AiAnalysisExtras';

const ProgressDonutChart = dynamic(() => import('@/components/charts/ProgressDonutChart').then(mod => ({ default: mod.ProgressDonutChart })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>,
});

const SubjectRadarChart = dynamic(() => import('@/components/charts/SubjectRadarChart').then(mod => ({ default: mod.SubjectRadarChart })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>,
});

type SummaryRow = {
  id: string;
  studentId: string;
  studentName: string;
  grade: string;
  overallProgress: number;
  averageScore: number;
  completedTopics: number;
  totalTopics: number;
  inProgressTopics: number;
};

export default function AdminProgressPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [majorFilter, setMajorFilter] = useState('');
  const [minProgress, setMinProgress] = useState('');
  const [sort, setSort] = useState<'name' | 'progress' | 'score'>('name');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [summaries, setSummaries] = useState<SummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<{
    progress: StudentProgress;
    stats: ProgressStats;
    radarData: { subject: string; student: number; average: number }[];
  } | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysisResult, setAnalysisResult] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiHealth, setAiHealth] = useState<{ activeProvider?: string } | null>(null);
  const [analysisCitations, setAnalysisCitations] = useState<RagCitationItem[]>([]);

  useEffect(() => {
    const q = searchParams.get('q');
    const gradeKey = searchParams.get('gradeKey');
    const major = searchParams.get('major');
    const min = searchParams.get('minProgress');
    const sortParam = searchParams.get('sort');
    if (q != null) setSearchQuery(q);
    if (gradeKey != null) setGradeFilter(gradeKey);
    if (major != null) setMajorFilter(major);
    if (min != null) setMinProgress(min);
    if (sortParam === 'name' || sortParam === 'progress' || sortParam === 'score') setSort(sortParam);
  }, [searchParams]);

  const loadSummaries = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (gradeFilter) params.set('gradeKey', gradeFilter);
    if (majorFilter) params.set('major', majorFilter);
    if (minProgress) params.set('minProgress', minProgress);
    if (sort) params.set('sort', sort);
    const qs = params.toString();
    router.replace(qs ? `/admin/progress?${qs}` : '/admin/progress', { scroll: false });
    const d = await fetch(`/api/admin/progress${qs ? `?${qs}` : ''}`).then((r) => r.json()).catch(() => ({ students: [] }));
    const raw = (d.students || []) as Omit<SummaryRow, 'id'>[];
    setSummaries(
      raw.map((s) => ({
        ...s,
        id: (s as SummaryRow).id ?? s.studentId,
        studentId: s.studentId,
      })),
    );
    setLoading(false);
  }, [searchQuery, gradeFilter, majorFilter, minProgress, sort, router]);

  useEffect(() => {
    loadSummaries();
  }, [loadSummaries]);

  useEffect(() => {
    fetch('/api/ai/health')
      .then((r) => r.json())
      .then((d) => setAiHealth({ activeProvider: d.activeProvider }))
      .catch(() => setAiHealth(null));
  }, []);

  useEffect(() => {
    if (!selectedStudentId) {
      setDetail(null);
      return;
    }
    fetch(`/api/student/progress?studentId=${selectedStudentId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.progress) setDetail({ progress: d.progress, stats: d.stats, radarData: d.radarData || [] });
      })
      .catch(() => setDetail(null));
  }, [selectedStudentId]);

  const filteredProgress = summaries;

  const columns: Column<SummaryRow>[] = [
    {
      header: 'نام دانش‌آموز',
      accessor: (item: SummaryRow) => (
        <div>
          <div className="font-medium text-slate-900">{item.studentName}</div>
          <div className="text-xs text-slate-500">{item.grade}</div>
        </div>
      ),
    },
    {
      header: 'پیشرفت کلی',
      accessor: (item: SummaryRow) => (
        <span className="font-bold text-slate-900">{item.overallProgress}%</span>
      ),
    },
    {
      header: 'میانگین نمره',
      accessor: (item: SummaryRow) => (
        <span className="font-medium text-slate-900">{item.averageScore.toFixed(1)}</span>
      ),
    },
    {
      header: 'کلاس‌ها',
      accessor: (item: SummaryRow) => (
        <div className="flex items-center gap-2 text-sm">
          <Badge variant="success">{item.completedTopics}</Badge>
          <span className="text-slate-500">/</span>
          <Badge variant="neutral">{item.totalTopics}</Badge>
        </div>
      ),
    },
    {
      header: 'عملیات',
      accessor: (item: SummaryRow) => (
        <button
          type="button"
          onClick={() => setSelectedStudentId(item.studentId)}
          className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1"
        >
          <Eye size={16} />
          مشاهده جزئیات
        </button>
      ),
    },
  ];

  const selectedStudent = detail?.progress;

  const handleAnalyze = async () => {
    if (!detail) return;
    setIsAnalyzing(true);
    setShowAnalysis(true);
    setAnalysisResult('');
    setAnalysisCitations([]);
    const chartData = detail.radarData.map((r) => ({ name: r.subject, score: r.student }));
    const exams = [
      { title: 'میانگین کلاس‌ها', score: detail.progress.averageScore },
    ];
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ chartData, exams }),
      });
      const data = await response.json();
      setAnalysisCitations(data.ragCitations || []);
      const prefix =
        data.mock || data.provider === 'none'
          ? '⚠️ حالت نمایشی (کلید AI فعال نیست)\n\n'
          : '';
      setAnalysisResult(
        response.ok && data.result
          ? prefix + data.result
          : 'خطا در تحلیل هوشمند. کلید GAPGPT را در env یا تنظیمات AI بررسی کنید.',
      );
    } catch {
      setAnalysisResult('خطا در ارتباط با سرور تحلیل هوشمند.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">پیشرفت دانش‌آموزان</h1>
        <p className="text-slate-500 text-sm mt-1">
          «پیشرفت» درصد تکمیل موضوعات curriculum است؛ «میانگین نمره» از نتایج آزمون و کلاس — دادهٔ محاسباتی و غیرقابل ویرایش مستقیم.
          داده از پایگاه داده (ثبت‌نام، آزمون، topic_progress)
          {aiHealth?.activeProvider ? (
            <span className="mr-2 text-slate-400">
              · AI: <span className="font-medium text-slate-600">{aiHealth.activeProvider}</span>
            </span>
          ) : null}
        </p>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <Input
              placeholder="جستجو در دانش‌آموزان..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10"
            />
          </div>
          <Input placeholder="پایه (gradeKey)" value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} />
          <Input placeholder="رشته (major)" value={majorFilter} onChange={(e) => setMajorFilter(e.target.value)} />
          <select
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'name' | 'progress' | 'score')}
          >
            <option value="name">مرتب‌سازی: نام</option>
            <option value="progress">بیشترین پیشرفت</option>
            <option value="score">بیشترین نمره</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-3 items-center">
          <Input
            type="number"
            placeholder="حداقل پیشرفت ٪"
            value={minProgress}
            onChange={(e) => setMinProgress(e.target.value)}
            className="max-w-[160px]"
          />
          <Button variant="outline" size="sm" icon={<Filter size={14} />} onClick={() => loadSummaries()}>
            اعمال فیلتر
          </Button>
          {(searchQuery || gradeFilter || majorFilter || minProgress) ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setGradeFilter('');
                setMajorFilter('');
                setMinProgress('');
                router.replace('/admin/progress');
              }}
            >
              پاک کردن فیلترها
            </Button>
          ) : null}
          {!loading ? (
            <span className="text-xs text-slate-500">{summaries.length} نتیجه</span>
          ) : null}
        </div>
      </Card>

      {selectedStudent && detail ? (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => {
              setSelectedStudentId(null);
              const qs = searchParams.toString();
              router.replace(qs ? `/admin/progress?${qs}` : '/admin/progress', { scroll: false });
            }}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm"
          >
            <Filter size={16} />
            بازگشت به لیست
          </button>
          <Card>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">{selectedStudent.studentName}</h2>
              <Button
                variant="magic"
                size="sm"
                icon={<Sparkles size={16} />}
                disabled={isAnalyzing}
                onClick={handleAnalyze}
              >
                {isAnalyzing ? 'در حال تحلیل...' : 'تحلیل هوشمند'}
              </Button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <Card>
                <h3 className="text-lg font-bold text-slate-900 mb-4">پیشرفت کلی</h3>
                <ProgressDonutChart stats={detail.stats} size="md" />
              </Card>
              <Card>
                <h3 className="text-lg font-bold text-slate-900 mb-4">تحلیل دروس</h3>
                <SubjectRadarChart data={detail.radarData} size="md" />
              </Card>
            </div>
          </Card>
        </div>
      ) : (
        <Card noPadding>
          {loading ? (
            <div className="p-8 text-center text-slate-500">در حال بارگذاری...</div>
          ) : filteredProgress.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <p>دانش‌آموزی یافت نشد</p>
            </div>
          ) : (
            <>
              <div className="md:hidden divide-y divide-slate-100">
                {filteredProgress.map((item) => (
                  <button
                    key={item.studentId}
                    type="button"
                    onClick={() => setSelectedStudentId(item.studentId)}
                    className="w-full text-right p-4 hover:bg-slate-50 space-y-2"
                  >
                    <div className="flex justify-between gap-2 items-start">
                      <div>
                        <p className="font-medium text-slate-900">{item.studentName}</p>
                        <p className="text-xs text-slate-500">{item.grade}</p>
                      </div>
                      <span className="text-lg font-bold text-slate-900">{item.overallProgress}٪</span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                      <span>میانگین {item.averageScore.toFixed(1)}</span>
                      <span>
                        موضوعات {item.completedTopics}/{item.totalTopics}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
              <div className="hidden md:block">
                <Table columns={columns} data={filteredProgress} />
              </div>
            </>
          )}
        </Card>
      )}

      <Modal isOpen={showAnalysis} onClose={() => setShowAnalysis(false)} title="تحلیل هوشمند (مدیر)">
        <div className="space-y-3 text-sm text-slate-700 max-h-[60vh] overflow-y-auto">
          <div className="whitespace-pre-wrap">
            {isAnalyzing ? (
              <p className="text-slate-500">در حال تحلیل با GapGPT / fallback...</p>
            ) : (
              analysisResult || '—'
            )}
          </div>
          {!isAnalyzing && <RagCitationList citations={analysisCitations} />}
        </div>
      </Modal>
    </div>
  );
}
