'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { Card, Badge, Table, Button, Modal, Column, Input } from '@/components/UIComponents';
import { RoleAccessNotice } from '@/components/auth/RoleAccessNotice';
import { fetchJson } from '@/lib/client/fetchJson';
import { TrendingUp, Award, Calendar, Sparkles, BrainCircuit, Filter, UserPlus } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { AiStatusHint, RagCitationList, type RagCitationItem } from '@/components/ai/AiAnalysisExtras';

interface Child {
  id: string;
  phone: string;
  name: string | null;
  role: string;
  linkedAt: string;
}

interface ChildStats {
  chartData: { name: string; score: number }[];
  exams: { id: number; title: string; date: string; score: number; status: string }[];
  attendance: { label: string; value: string; status: string }[];
  upcoming: { title: string; date: string; status: string }[];
  stats: { averageScore: number; rank: string; examsCount: number };
}

export default function ParentDashboardPage() {
  const [children, setChildren] = useState<Child[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [childStats, setChildStats] = useState<ChildStats | null>(null);
  const [loadingChildren, setLoadingChildren] = useState(true);
  const [loadingStats, setLoadingStats] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysisResult, setAnalysisResult] = useState('');
  const [analysisMeta, setAnalysisMeta] = useState<{
    provider?: string;
    mock?: boolean;
    ragCitations?: RagCitationItem[];
  }>({});
  const [aiHealth, setAiHealth] = useState<string | null>(null);
  const [range, setRange] = useState<'month' | 'quarter' | 'year'>('month');
  const [showAddChild, setShowAddChild] = useState(false);
  const [addChildPhone, setAddChildPhone] = useState('');
  const [addChildError, setAddChildError] = useState('');
  const [addingChild, setAddingChild] = useState(false);

  useEffect(() => {
    const fetchChildren = async () => {
      try {
        const res = await fetch('/api/parent/children', { credentials: 'include' });
        const data = await res.json();
        if (res.ok && data.success) {
          setChildren(data.children || []);
          if (data.children?.length > 0 && !selectedChildId) {
            setSelectedChildId(data.children[0].id);
          }
        }
      } catch (err) {
        console.error('Error fetching children:', err);
      } finally {
        setLoadingChildren(false);
      }
    };
    fetchChildren();
  }, []);

  useEffect(() => {
    fetch('/api/ai/health')
      .then((r) => r.json())
      .then((d) => setAiHealth(d.activeProvider ?? null))
      .catch(() => setAiHealth(null));
  }, []);

  useEffect(() => {
    if (!selectedChildId) {
      setChildStats(null);
      return;
    }
    const fetchStats = async () => {
      setLoadingStats(true);
      try {
        const res = await fetch(`/api/parent/child/${selectedChildId}/stats`, { credentials: 'include' });
        const data = await res.json();
        if (res.ok && data.success) {
          setChildStats({
            chartData: data.chartData || [],
            exams: data.exams || [],
            attendance: data.attendance || [],
            upcoming: data.upcoming || [],
            stats: data.stats || { averageScore: 0, rank: '-', examsCount: 0 },
          });
        }
      } catch (err) {
        console.error('Error fetching child stats:', err);
      } finally {
        setLoadingStats(false);
      }
    };
    fetchStats();
  }, [selectedChildId]);

  useEffect(() => {
    if (!selectedChildId) return;
    sessionStorage.setItem('parentSelectedChildId', selectedChildId);
    window.dispatchEvent(new Event('parent-selected-child'));
  }, [selectedChildId]);

  const chartData = range === 'month'
    ? (childStats?.chartData || [])
    : range === 'quarter'
      ? (childStats?.chartData?.length
          ? [{ name: 'فصل ۱', score: childStats.chartData.reduce((a, b) => a + b.score, 0) / (childStats.chartData.length || 1) }]
          : [])
      : (childStats?.chartData?.length
          ? [{ name: 'سال', score: childStats.chartData.reduce((a, b) => a + b.score, 0) / (childStats.chartData.length || 1) }]
          : []);

  const exams = childStats?.exams || [];
  const attendance = childStats?.attendance || [];
  const upcoming = childStats?.upcoming || [];

  const examColumns: Column<{ id: number; title: string; date: string; score: number; status: string }>[] = [
    { header: 'نام آزمون', accessor: 'title' },
    { header: 'تاریخ', accessor: 'date' },
    {
      header: 'نمره',
      accessor: (item) => (
        <span className={`font-bold ${item.score < 12 ? 'text-red-600' : 'text-green-600'}`}>{item.score}</span>
      ),
    },
    {
      header: 'وضعیت',
      accessor: (item) => (
        <Badge variant={item.score < 12 ? 'warning' : 'success'}>
          {item.score < 12 ? 'نیازمند تلاش' : 'خیلی خوب'}
        </Badge>
      ),
    },
  ];

  const handleAddChild = async () => {
    setAddChildError('');
    if (!addChildPhone.trim()) {
      setAddChildError('شماره موبایل الزامی است');
      return;
    }
    setAddingChild(true);
    try {
      const res = await fetch('/api/parent/children', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ childPhone: addChildPhone.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setChildren((prev) => [...prev, { id: data.child.id, phone: data.child.phone, name: data.child.name, role: 'student', linkedAt: new Date().toISOString() }]);
        setSelectedChildId(data.child.id);
        setShowAddChild(false);
        setAddChildPhone('');
      } else {
        setAddChildError(data.error || 'خطا در افزودن فرزند');
      }
    } catch (err) {
      setAddChildError('خطا در ارتباط با سرور');
    } finally {
      setAddingChild(false);
    }
  };

  const handleAnalyze = async () => {
    if (children.length === 0) {
      setShowAddChild(true);
      return;
    }
    if (!selectedChildId) {
      return;
    }
    setIsAnalyzing(true);
    setShowAnalysis(true);
    setAnalysisResult('');
    setAnalysisMeta({});
    const { ok, data } = await fetchJson<{
      result?: string;
      provider?: string;
      mock?: boolean;
      ragCitations?: RagCitationItem[];
      error?: string;
    }>('/api/ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        studentId: selectedChildId,
        chartData: childStats?.chartData || [],
        exams: childStats?.exams || [],
      }),
    });
    if (data) {
      setAnalysisMeta({
        provider: data.provider,
        mock: data.mock,
        ragCitations: data.ragCitations,
      });
    }
    if (ok && data?.result) {
      setAnalysisResult(data.result);
    } else {
      setAnalysisResult(data?.error || 'متاسفانه در برقراری ارتباط با سیستم هوشمند خطایی رخ داد. لطفاً مجدداً تلاش کنید.');
    }
    setIsAnalyzing(false);
  };

  const selectedChild = children.find((c) => c.id === selectedChildId);

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 w-full">
      <Suspense fallback={null}>
        <RoleAccessNotice />
      </Suspense>
      <div className="flex flex-col sm:flex-row justify-between items-end sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">داشبورد والدین</h1>
          <p className="text-slate-500 mt-1">
            نمای کلی وضعیت تحصیلی فرزند شما
            {aiHealth ? (
              <span className="mr-2 text-slate-400">
                · AI: <span className="font-medium text-slate-600">{aiHealth}</span>
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex gap-2">
          {children.length > 0 && (
            <select
              value={selectedChildId || ''}
              onChange={(e) => setSelectedChildId(e.target.value || null)}
              className="h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name || c.phone}
                </option>
              ))}
            </select>
          )}
          <Button variant="outline" size="sm" icon={<UserPlus size={18} />} onClick={() => setShowAddChild(true)}>
            افزودن فرزند
          </Button>
          <Button
            variant="magic"
            onClick={handleAnalyze}
            icon={<Sparkles size={18} />}
            disabled={isAnalyzing || children.length === 0 || !selectedChildId}
            title={children.length === 0 ? 'ابتدا فرزند را با شماره موبایل اضافه کنید' : undefined}
          >
            {isAnalyzing ? 'در حال تحلیل...' : 'تحلیل هوشمند وضعیت'}
          </Button>
        </div>
      </div>

      {children.length === 0 && !loadingChildren && (
        <>
          <Card className="border-amber-200 bg-amber-50/80">
            <p className="text-sm text-amber-900">
              برای «تحلیل هوشمند» ابتدا فرزند را با شمارهٔ موبایل دانش‌آموز اضافه کنید.
            </p>
          </Card>
          <Card className="opacity-80">
            <h2 className="text-sm font-bold text-slate-700 mb-3">پیش‌نمایش: روند پیشرفت (پس از افزودن فرزند)</h2>
            <div className="flex gap-2 flex-wrap pointer-events-none">
              <Button size="sm" variant="outline" disabled>ماهانه</Button>
              <Button size="sm" variant="outline" disabled>فصلی</Button>
              <Button size="sm" variant="outline" disabled>سالانه</Button>
            </div>
            <p className="text-xs text-slate-500 mt-3">فیلتر بازه پس از اتصال فرزند و بارگذاری آمار فعال می‌شود.</p>
          </Card>
        </>
      )}

      {children.length > 0 && selectedChild && (
        <Card className="border-slate-200 bg-slate-50/80">
          <div className="flex items-start gap-2">
            <BrainCircuit className="text-indigo-600 shrink-0 mt-0.5" size={18} />
            <div className="text-sm text-slate-700 space-y-1 flex-1">
              <p>
                <strong>تحلیل هوشمند</strong> برای فرزند انتخاب‌شده (
                {selectedChild.name || selectedChild.phone}) اجرا می‌شود.
              </p>
              <p className="text-slate-600">
                به سرویس AI ارسال می‌شود: خلاصهٔ نمودار پیشرفت و فهرست آزمون‌های اخیر همین فرزند (همان داده‌هایی که در همین صفحه می‌بینید).
                ارسال نمی‌شود: متن خام شمارهٔ دیگران، پاسخ‌های آزمون در حال برگزاری، یا محتوای خارج از آمار این داشبورد.
              </p>
              <p className="text-xs text-slate-500">
                با زدن «تحلیل هوشمند وضعیت» موافقت خود را با ارسال همین داده‌ها برای تولید متن مشاوره‌ای اعلام می‌کنید.
              </p>
            </div>
          </div>
        </Card>
      )}

      {loadingChildren ? (
        <Card><div className="py-12 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div></div></Card>
      ) : children.length === 0 ? (
        <Card>
          <div className="text-center py-12">
            <p className="text-slate-600 mb-4">هنوز فرزندی اضافه نکرده‌اید.</p>
            <Button icon={<UserPlus size={18} />} onClick={() => setShowAddChild(true)}>افزودن فرزند با شماره موبایل</Button>
          </div>
        </Card>
      ) : loadingStats ? (
        <Card><div className="py-12 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div></div></Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <div className="flex items-center gap-4">
                <div className="bg-emerald-100 p-3 rounded-lg">
                  <TrendingUp className="text-emerald-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">میانگین نمرات</p>
                  <p className="text-2xl font-bold text-slate-900">{childStats?.stats?.averageScore ?? '-'}</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-4">
                <div className="bg-blue-100 p-3 rounded-lg">
                  <Award className="text-blue-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">تراز فعلی</p>
                  <p className="text-2xl font-bold text-slate-900">—</p>
                  <p className="text-xs text-slate-500">رتبه: {childStats?.stats?.rank ?? '-'}</p>
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-4">
                <div className="bg-amber-100 p-3 rounded-lg">
                  <Calendar className="text-amber-600" size={24} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">آزمون‌های شرکت کرده</p>
                  <p className="text-2xl font-bold text-slate-900">{childStats?.stats?.examsCount ?? 0}</p>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h2 className="text-lg font-bold text-slate-900 mb-4">حضور و زمان مطالعه</h2>
              <div className="space-y-3">
                {attendance.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-lg border border-slate-100">
                    <div className="text-sm text-slate-700">{item.label}</div>
                    <Badge variant={item.status === 'warning' ? 'warning' : item.status === 'info' ? 'info' : 'success'}>
                      {item.value}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="text-lg font-bold text-slate-900 mb-4">آزمون‌های پیش‌رو</h2>
              <div className="space-y-3">
                {upcoming.length > 0 ? (
                  upcoming.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-lg border border-slate-100">
                      <div>
                        <p className="font-bold text-slate-800">{item.title}</p>
                        <p className="text-xs text-slate-500 mt-1">{item.date}</p>
                      </div>
                      <Badge variant="neutral">{item.status}</Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 text-sm">آزمون پیش‌رویی ثبت نشده است</p>
                )}
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="text-lg font-bold text-slate-900 mb-6">روند پیشرفت ماهانه</h2>
            <div className="flex gap-2 mb-4">
              <Button size="sm" variant={range === 'month' ? 'primary' : 'outline'} onClick={() => setRange('month')} icon={<Filter size={14} />}>ماهانه</Button>
              <Button size="sm" variant={range === 'quarter' ? 'primary' : 'outline'} onClick={() => setRange('quarter')} icon={<Filter size={14} />}>فصلی</Button>
              <Button size="sm" variant={range === 'year' ? 'primary' : 'outline'} onClick={() => setRange('year')} icon={<Filter size={14} />}>سالانه</Button>
            </div>
            <div className="w-full min-h-[220px] sm:min-h-[300px]">
              {chartData.length > 0 ? (
                <div className="h-[220px] sm:h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[220px] sm:h-[300px] text-slate-500 text-sm px-2 text-center">
                  داده‌ای برای نمایش وجود ندارد
                </div>
              )}
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-slate-900 mb-6">آخرین آزمون‌ها</h2>
            {exams.length > 0 ? (
              <Table data={exams} columns={examColumns} />
            ) : (
              <p className="text-slate-500 py-4">آزمونی ثبت نشده است</p>
            )}
          </Card>
        </>
      )}

      <Modal isOpen={showAddChild} onClose={() => { setShowAddChild(false); setAddChildError(''); setAddChildPhone(''); }} title="افزودن فرزند">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">شماره موبایل دانش‌آموز (فرزند شما) را وارد کنید. او باید قبلاً با همین شماره در اپ ثبت‌نام کرده باشد.</p>
          <Input
            placeholder="۰۹۱۲۳۴۵۶۷۸۹"
            value={addChildPhone}
            onChange={(e) => setAddChildPhone(e.target.value)}
            dir="ltr"
          />
          {addChildError && <p className="text-sm text-red-600">{addChildError}</p>}
          <Button onClick={handleAddChild} disabled={addingChild} className="w-full">
            {addingChild ? 'در حال افزودن...' : 'افزودن'}
          </Button>
        </div>
      </Modal>

      <Modal isOpen={showAnalysis} onClose={() => setShowAnalysis(false)} title="تحلیل هوشمند وضعیت تحصیلی">
        <div className="space-y-4">
          <AiStatusHint provider={analysisMeta.provider} mock={analysisMeta.mock} />
          <div className="flex items-center gap-3 bg-indigo-50 p-4 rounded-xl text-indigo-700">
            <BrainCircuit size={32} className="shrink-0 animate-pulse" />
            <p className="text-sm font-medium">این تحلیل توسط هوش مصنوعی بر اساس داده‌های اخیر فرزند شما تولید شده است.</p>
          </div>
          <div className="min-h-[200px] text-slate-700 leading-relaxed whitespace-pre-line">
            {analysisResult ? (
              analysisResult
            ) : (
              <div className="flex flex-col items-center justify-center h-48 space-y-4">
                <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-slate-500 text-sm">در حال بررسی داده‌ها و تولید گزارش...</p>
              </div>
            )}
          </div>
          <RagCitationList citations={analysisMeta.ragCitations} />
        </div>
      </Modal>
    </div>
  );
}
