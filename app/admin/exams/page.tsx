'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Card, Button, Tabs, Badge, Input, Table, Column } from '@/components/UIComponents';
import { Plus, FileText, Activity, PieChart, Upload } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';
import { JalaliDateTimeInput } from '@/components/forms/JalaliDateTimeInput';
import { defaultDatetimeLocalNow, defaultDatetimeLocalPlusHours } from '@/lib/datetime/jalali';
import { answerKeyJsonToLegacyString, mergePackAnswerKeys } from '@/lib/managedExam/answerKey';

const ExamPdfViewer = dynamic(() => import('@/components/pdf/ExamPdfViewer'), {
  ssr: false,
  loading: () => <div className="text-xs text-slate-500 p-4">در حال بارگذاری PDF...</div>,
});

type ExamStatus = 'scheduled' | 'ongoing' | 'finished';

interface ExamItem {
  id: string;
  title: string;
  audience: string;
  startAt: string;
  endAt: string;
  status: ExamStatus;
  showAnswerAfterEnd: boolean;
  questionPdfName?: string | null;
}

type StudentRow = { id: string; name: string | null; phone: string };
type PackRow = {
  id: string;
  title: string;
  lesson: string;
  grade: string;
  missingCount: number;
  questionCount?: number;
  durationMinutes?: number;
  answerKeyJson?: Record<string, number> | null;
};

type ExamStats = {
  examCount: number;
  submissionCount: number;
  estimatedQuestions: number;
  studentCount: number;
  absentTrackingEnabled: boolean;
};

type ResultRow = {
  id: string;
  examTitle: string;
  studentName: string;
  score: number | null;
  questionCount: number;
};

export default function ExamsPage() {
  const [questionLocalBlob, setQuestionLocalBlob] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    audience: '',
    startAt: defaultDatetimeLocalNow(),
    endAt: defaultDatetimeLocalPlusHours(2),
    answerKey: '',
    questionPdfName: '',
    answerPdfName: '',
    questionOriginalName: '',
    answerOriginalName: '',
    showAnswerAfterEnd: true,
    preventRetake: false,
    includeInAverage: true,
    countAbsence: false,
    multiBooklet: false,
    entranceDeadlineMinutes: 15,
    extraTimeSeconds: 0,
  });
  const [packDurationOverrides, setPackDurationOverrides] = useState<Record<string, number>>({});
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [stats, setStats] = useState<ExamStats | null>(null);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [packs, setPacks] = useState<PackRow[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [selectedPackIds, setSelectedPackIds] = useState<Set<string>>(new Set());
  const [studentSearch, setStudentSearch] = useState('');
  const [packSearch, setPackSearch] = useState('');
  const [resultRows, setResultRows] = useState<ResultRow[]>([]);

  const mapExamRow = (e: {
    id: string;
    title: string;
    audience: string;
    startAt: string;
    endAt: string;
    status: string;
    answerPdfName?: string | null;
    questionPdfName?: string | null;
    showAnswerAfterEnd?: boolean;
  }): ExamItem => ({
    id: e.id,
    title: e.title,
    audience: e.audience,
    startAt: new Date(e.startAt).toLocaleString('fa-IR'),
    endAt: new Date(e.endAt).toLocaleString('fa-IR'),
    status: (e.status === 'finished' ? 'finished' : e.status === 'ongoing' ? 'ongoing' : 'scheduled') as ExamStatus,
    showAnswerAfterEnd: e.showAnswerAfterEnd ?? Boolean(e.answerPdfName),
    questionPdfName: e.questionPdfName,
  });

  const loadAll = useCallback(async () => {
    const [examRes, summaryRes, usersRes, packsRes, resultsRes] = await Promise.all([
      fetch('/api/admin/exams').then((r) => r.json()).catch(() => ({ exams: [] })),
      fetch('/api/admin/exams/summary').then((r) => r.json()).catch(() => ({})),
      fetch('/api/admin/users?role=student&limit=200').then((r) => r.json()).catch(() => ({ users: [] })),
      fetch('/api/admin/packs').then((r) => r.json()).catch(() => ({ packs: [] })),
      fetch('/api/admin/exams/results').then((r) => r.json()).catch(() => ({ rows: [] })),
    ]);
    if (Array.isArray(examRes.exams)) setExams(examRes.exams.map(mapExamRow));
    if (summaryRes.stats) setStats(summaryRes.stats);
    setStudents(usersRes.users || []);
    setPacks(packsRes.packs || []);
    setResultRows(resultsRes.rows || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    return () => {
      if (questionLocalBlob) URL.revokeObjectURL(questionLocalBlob);
    };
  }, [questionLocalBlob]);

  const questionPreviewUrl = form.questionPdfName
    ? `/api/admin/exams/file?kind=question&fileName=${encodeURIComponent(form.questionPdfName)}`
    : null;

  const uploadPdf = async (file: File, kind: 'question' | 'answer') => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('kind', kind);
    const res = await fetch('/api/admin/exams/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) return null;
    return data as { fileName: string; originalFileName?: string };
  };

  const saveExam = async () => {
    if (!form.title.trim() || !form.audience.trim() || !form.startAt || !form.endAt) {
      window.alert('عنوان، گروه هدف و بازه زمانی الزامی است');
      return;
    }
    const res = await fetch('/api/admin/exams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title.trim(),
        audience: form.audience.trim(),
        startAt: form.startAt,
        endAt: form.endAt,
        answerKey: selectedPackIds.size > 0 ? undefined : form.answerKey || undefined,
        questionPdfName: form.questionPdfName || null,
        answerPdfName: form.answerPdfName || null,
        showAnswerAfterEnd: form.showAnswerAfterEnd,
        preventRetake: form.preventRetake,
        includeInAverage: form.includeInAverage,
        countAbsence: form.countAbsence,
        multiBooklet: form.multiBooklet || selectedPackIds.size > 1,
        entranceDeadlineMinutes: form.entranceDeadlineMinutes,
        extraTimeSeconds: form.extraTimeSeconds,
        studentIds: Array.from(selectedStudentIds),
        packs: Array.from(selectedPackIds).map((packId, idx) => ({
          packId,
          bookletIndex: idx + 1,
          durationOverrideMinutes: packDurationOverrides[packId],
        })),
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      window.alert(err.error || 'خطا در ذخیره');
      return;
    }
    await trackAction('exams.create', 'success', 'admin/exams', { title: form.title });
    if (questionLocalBlob) URL.revokeObjectURL(questionLocalBlob);
    setQuestionLocalBlob(null);
    setForm({
      title: '',
      audience: '',
      startAt: defaultDatetimeLocalNow(),
      endAt: defaultDatetimeLocalPlusHours(2),
      answerKey: '',
      questionPdfName: '',
      answerPdfName: '',
      questionOriginalName: '',
      answerOriginalName: '',
      showAnswerAfterEnd: true,
      preventRetake: false,
      includeInAverage: true,
      countAbsence: false,
      multiBooklet: false,
      entranceDeadlineMinutes: 15,
      extraTimeSeconds: 0,
    });
    setSelectedPackIds(new Set());
    setSelectedStudentIds(new Set());
    await loadAll();
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim();
    if (!q) return students;
    return students.filter(
      (s) => (s.name || '').includes(q) || s.phone.includes(q),
    );
  }, [students, studentSearch]);

  const filteredPacks = useMemo(() => {
    const q = packSearch.trim();
    if (!q) return packs;
    return packs.filter(
      (p) => p.title.includes(q) || p.lesson.includes(q) || p.grade.includes(q),
    );
  }, [packs, packSearch]);

  const derivedAnswerKeyHint = useMemo(() => {
    if (selectedPackIds.size === 0) return '';
    const selected = packs.filter((p) => selectedPackIds.has(p.id));
    const merged = mergePackAnswerKeys(
      selected.map((p) => ({
        answerKeyJson: p.answerKeyJson,
        questionCount: p.questionCount || 0,
      })),
    );
    return Object.keys(merged).length ? answerKeyJsonToLegacyString(merged) : '';
  }, [selectedPackIds, packs]);

  const examTotals = useMemo(() => {
    let minutes = 0;
    let questions = 0;
    selectedPackIds.forEach((id) => {
      const p = packs.find((x) => x.id === id);
      if (!p) return;
      minutes += packDurationOverrides[id] ?? p.durationMinutes ?? 0;
      questions += p.questionCount ?? 0;
    });
    const booklets = form.multiBooklet || selectedPackIds.size > 1 ? Math.max(1, selectedPackIds.size) : 1;
    return { minutes, questions, booklets };
  }, [selectedPackIds, packs, packDurationOverrides, form.multiBooklet]);

  const ongoingExam = exams.find((e) => e.status === 'ongoing');
  const finishedExams = exams.filter((e) => e.status === 'finished');

  const resultColumns: Column<ResultRow>[] = [
    { header: 'آزمون', accessor: (r) => r.examTitle },
    { header: 'دانش‌آموز', accessor: (r) => r.studentName },
    { header: 'نمره', accessor: (r) => (r.score != null ? r.score.toFixed(1) : '—') },
    { header: 'تعداد سوال (کلید)', accessor: (r) => r.questionCount },
  ];

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePack = (id: string) => {
    setSelectedPackIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">مرکز آزمون</h1>
        <p className="text-slate-500 text-sm mt-1">داده از پایگاه داده — مانیتور زنده تخلفات در فاز بعد</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="تعداد سوال (جمع کلیدها)" value={stats ? String(stats.estimatedQuestions) : '—'} />
        <StatCard label="شرکت در آزمون‌های مرکز" value={stats ? String(stats.submissionCount) : '—'} />
        <StatCard
          label="محاسبه غیبت"
          value={stats?.absentTrackingEnabled ? 'فعال' : 'غیرفعال — فاز بعد'}
          warning={!stats?.absentTrackingEnabled}
        />
      </div>

      <Card>
        <div className="flex items-start justify-between gap-4 flex-col lg:flex-row">
          <div className="flex-1 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">عنوان آزمون</label>
                <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-slate-500">گروه/کلاس هدف</label>
                <Input value={form.audience} onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))} />
              </div>
              <JalaliDateTimeInput
                label="زمان شروع (شمسی)"
                value={form.startAt}
                onChange={(startAt) => setForm((p) => ({ ...p, startAt }))}
              />
              <JalaliDateTimeInput
                label="زمان پایان (شمسی)"
                value={form.endAt}
                onChange={(endAt) => setForm((p) => ({ ...p, endAt }))}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                type="number"
                placeholder="مهلت ورود (دقیقه)"
                value={form.entranceDeadlineMinutes}
                onChange={(e) => setForm((p) => ({ ...p, entranceDeadlineMinutes: Number(e.target.value) || 0 }))}
              />
              <Input
                type="number"
                placeholder="وقت اضافه (ثانیه)"
                value={form.extraTimeSeconds}
                onChange={(e) => setForm((p) => ({ ...p, extraTimeSeconds: Number(e.target.value) || 0 }))}
              />
              <Input value={form.audience} onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))} placeholder="رشته / مخاطب" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border border-dashed border-slate-300 rounded-lg p-3">
                <p className="text-sm font-medium text-slate-800 flex items-center gap-2">
                  <Upload size={16} /> PDF سوالات
                </p>
                {form.questionOriginalName && (
                  <p className="text-xs text-slate-600 mt-1 truncate" dir="rtl">{form.questionOriginalName}</p>
                )}
                <input
                  type="file"
                  accept="application/pdf"
                  className="mt-2 text-xs w-full"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setQuestionLocalBlob((prev) => {
                      if (prev) URL.revokeObjectURL(prev);
                      return URL.createObjectURL(file);
                    });
                    const data = await uploadPdf(file, 'question');
                    if (data) {
                      setForm((p) => ({
                        ...p,
                        questionPdfName: data.fileName,
                        questionOriginalName: data.originalFileName || file.name,
                      }));
                    }
                  }}
                />
              </div>
              <div className="border border-dashed border-slate-300 rounded-lg p-3">
                <p className="text-sm font-medium text-slate-800 flex items-center gap-2">
                  <Upload size={16} /> PDF پاسخ‌نامه
                </p>
                {form.answerOriginalName && (
                  <p className="text-xs text-slate-600 mt-1 truncate" dir="rtl">{form.answerOriginalName}</p>
                )}
                <input
                  type="file"
                  accept="application/pdf"
                  className="mt-2 text-xs w-full"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const data = await uploadPdf(file, 'answer');
                    if (data) {
                      setForm((p) => ({
                        ...p,
                        answerPdfName: data.fileName,
                        answerOriginalName: data.originalFileName || file.name,
                      }));
                    }
                  }}
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-500">کلید پاسخ</label>
              {selectedPackIds.size > 0 ? (
                <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3 text-sm text-slate-700">
                  از <strong>گرید ۱–۴</strong> در هر بسته سوال ساخته می‌شود (مثل emamiac).
                  {derivedAnswerKeyHint ? (
                    <p className="text-xs mt-2 font-mono" dir="ltr">derived: {derivedAnswerKeyHint}</p>
                  ) : (
                    <p className="text-xs mt-2 text-amber-700">بسته انتخاب‌شده هنوز پاسخ صحیح ندارد؛ در «بسته‌های سوال» گرید را پر کنید.</p>
                  )}
                </div>
              ) : (
                <>
                  <Input value={form.answerKey} onChange={(e) => setForm((p) => ({ ...p, answerKey: e.target.value }))} />
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    فقط وقتی بسته انتخاب نمی‌کنید: حروف A–D یا با انتخاب بسته، گرید ۱–۴ کافی است.
                  </p>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-slate-700">
              <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <input
                  type="checkbox"
                  checked={form.showAnswerAfterEnd}
                  onChange={(e) => setForm((p) => ({ ...p, showAnswerAfterEnd: e.target.checked }))}
                />
                نمایش پاسخ‌نامه پس از پایان
              </label>
              <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <input
                  type="checkbox"
                  checked={form.preventRetake}
                  onChange={(e) => setForm((p) => ({ ...p, preventRetake: e.target.checked }))}
                />
                جلوگیری از تکرار آزمون
              </label>
              <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <input
                  type="checkbox"
                  checked={form.includeInAverage}
                  onChange={(e) => setForm((p) => ({ ...p, includeInAverage: e.target.checked }))}
                />
                محاسبه در میانگین
              </label>
              <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <input
                  type="checkbox"
                  checked={form.countAbsence}
                  onChange={(e) => setForm((p) => ({ ...p, countAbsence: e.target.checked }))}
                />
                محاسبه غیبت
              </label>
              <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <input
                  type="checkbox"
                  checked={form.multiBooklet}
                  onChange={(e) => setForm((p) => ({ ...p, multiBooklet: e.target.checked }))}
                />
                چند دفترچه‌ای
              </label>
            </div>

            <div className="border border-dashed border-slate-200 rounded-lg p-3 min-h-[200px]">
              <p className="text-sm font-medium text-slate-800 mb-2">پیش‌نمایش PDF سوالات</p>
              {questionPreviewUrl || questionLocalBlob ? (
                <div className="h-64 border border-slate-100 rounded-lg overflow-hidden bg-slate-50">
                  <ExamPdfViewer fileUrl={questionPreviewUrl} localBlobUrl={questionLocalBlob} />
                </div>
              ) : (
                <p className="text-xs text-slate-500">پس از آپلود PDF سوالات، پیش‌نمایش اینجا نمایش داده می‌شود.</p>
              )}
            </div>
          </div>

          <div className="w-full lg:w-72 shrink-0 space-y-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <div className="flex justify-between"><span>کل زمان</span><strong>{examTotals.minutes} دقیقه</strong></div>
              <div className="flex justify-between"><span>کل سوالات</span><strong>{examTotals.questions}</strong></div>
              <div className="flex justify-between"><span>دفترچه‌ها</span><strong>{examTotals.booklets}</strong></div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>بسته انتخاب‌شده</span>
                <Badge variant="info">{selectedPackIds.size}</Badge>
              </div>
              <div className="flex justify-between">
                <span>دانش‌آموز انتخاب‌شده</span>
                <Badge variant="neutral">{selectedStudentIds.size}</Badge>
              </div>
              <div className="flex justify-between">
                <span>آزمون ثبت‌شده</span>
                <Badge variant="neutral">{stats?.examCount ?? 0}</Badge>
              </div>
            </div>
            <Button icon={<Plus size={18} />} className="w-full" onClick={saveExam}>ذخیره و زمان‌بندی</Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-3 gap-2">
            <h3 className="font-bold text-slate-800">انتخاب دانش‌آموزان</h3>
            <Input
              placeholder="جستجو..."
              className="max-w-[140px]"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
            />
          </div>
          <div className="space-y-2 text-sm max-h-64 overflow-y-auto">
            {filteredStudents.length === 0 ? (
              <p className="text-slate-500 text-center py-4">دانش‌آموزی در سیستم نیست</p>
            ) : (
              filteredStudents.map((st) => (
                <div key={st.id} className="flex items-center justify-between p-2 border border-slate-100 rounded-lg bg-slate-50">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.has(st.id)}
                      onChange={() => toggleStudent(st.id)}
                    />
                    <span className="font-medium text-slate-800">{st.name || st.phone}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-3 gap-2">
            <h3 className="font-bold text-slate-800">انتخاب بسته سوال</h3>
            <Input
              placeholder="جستجو..."
              className="max-w-[140px]"
              value={packSearch}
              onChange={(e) => setPackSearch(e.target.value)}
            />
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {filteredPacks.length === 0 ? (
              <p className="text-slate-500 text-center py-4">بسته‌ای ثبت نشده — از منوی بسته‌های سوال</p>
            ) : (
              filteredPacks.map((pack) => (
                <div key={pack.id} className="p-3 border border-slate-100 rounded-lg bg-slate-50 flex items-center justify-between gap-2">
                  <div className="flex flex-col gap-1 text-sm min-w-0">
                    <span className="font-bold text-slate-800 truncate">{pack.title}</span>
                    <span className="text-xs text-slate-500">{pack.lesson} • {pack.grade}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {selectedPackIds.has(pack.id) && (
                      <input
                        type="number"
                        className="w-14 border rounded px-1 text-xs"
                        title="زمان (دقیقه)"
                        value={packDurationOverrides[pack.id] ?? pack.durationMinutes ?? 15}
                        onChange={(e) =>
                          setPackDurationOverrides((prev) => ({
                            ...prev,
                            [pack.id]: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    )}
                    {pack.missingCount > 0 ? <Badge variant="warning">ناقص</Badge> : <Badge variant="success">کامل</Badge>}
                    <input type="checkbox" checked={selectedPackIds.has(pack.id)} onChange={() => togglePack(pack.id)} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="font-bold text-slate-800 mb-4">آزمون‌های زمان‌بندی شده</h3>
        {exams.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-6">هنوز آزمونی ثبت نشده</p>
        ) : (
          <div className="space-y-3">
            {exams.map((exam) => (
              <div key={exam.id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 border border-slate-100 rounded-lg">
                <div className="space-y-1">
                  <p className="font-bold text-slate-800">{exam.title}</p>
                  <p className="text-xs text-slate-500">گروه: {exam.audience}</p>
                  <p className="text-xs text-slate-500">شروع: {exam.startAt} • پایان: {exam.endAt}</p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <Badge variant={exam.status === 'ongoing' ? 'info' : exam.status === 'scheduled' ? 'neutral' : 'success'}>
                    {exam.status === 'ongoing' ? 'در حال برگزاری' : exam.status === 'scheduled' ? 'زمان‌بندی شده' : 'پایان یافته'}
                  </Badge>
                  <Badge variant={exam.showAnswerAfterEnd ? 'success' : 'warning'}>
                    {exam.showAnswerAfterEnd ? 'پاسخ‌نامه' : 'بدون پاسخ PDF'}
                  </Badge>
                  <Link href={`/admin/exams/${exam.id}`}>
                    <Button size="sm" variant="outline">جزئیات</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Tabs
        tabs={[
          {
            id: 'ongoing',
            label: 'در حال برگزاری',
            content: (
              <div className="space-y-4">
                {ongoingExam ? (
                  <Card>
                    <h3 className="font-bold text-slate-800">{ongoingExam.title}</h3>
                    <p className="text-sm text-slate-500 mt-1">گروه: {ongoingExam.audience}</p>
                    <p className="text-xs text-slate-500 mt-2">
                      ارسال‌های ثبت‌شده: {stats?.submissionCount ?? 0} (همه آزمون‌ها)
                    </p>
                  </Card>
                ) : (
                  <Card>
                    <p className="text-slate-600 text-sm">اکنون آزمون ongoing در سیستم نیست.</p>
                  </Card>
                )}
                <Card className="bg-slate-50 border-dashed">
                  <p className="text-sm text-slate-600 flex items-center gap-2">
                    <Activity size={18} className="text-rose-500" />
                    گزارش تخلفات و پیشرفت زنده — نیاز به رویداد سمت کلاینت (WebSocket) در فاز بعد
                  </p>
                </Card>
              </div>
            ),
          },
          {
            id: 'archive',
            label: 'آرشیو آزمون‌ها',
            content: (
              <div className="grid md:grid-cols-2 gap-4">
                {finishedExams.length === 0 ? (
                  <Card><p className="text-slate-500 text-sm">آزمون پایان‌یافته‌ای نیست</p></Card>
                ) : (
                  finishedExams.map((exam) => (
                    <Card key={exam.id} className="flex justify-between items-center gap-3">
                      <div className="flex gap-3 min-w-0">
                        <div className="bg-slate-100 p-3 rounded-xl text-slate-500 shrink-0">
                          <FileText size={24} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-800 truncate">{exam.title}</h4>
                          <p className="text-xs text-slate-500 mt-1">{exam.audience}</p>
                          <p className="text-xs text-slate-400">{exam.endAt}</p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" icon={<PieChart size={16} />}>کارنامه</Button>
                    </Card>
                  ))
                )}
              </div>
            ),
          },
          {
            id: 'analysis',
            label: 'تحلیل و کارنامه',
            content: (
              <Card>
                <h3 className="font-bold text-slate-800 mb-4">نتایج آزمون مرکز</h3>
                {resultRows.length === 0 ? (
                  <p className="text-slate-500 text-sm">هنوز نتیجه‌ای ثبت نشده</p>
                ) : (
                  <Table columns={resultColumns} data={resultRows} />
                )}
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}

const StatCard = ({ label, value, warning = false }: { label: string; value: string; warning?: boolean }) => (
  <Card>
    <div className="text-xs text-slate-500">{label}</div>
    <div className={`text-xl font-bold ${warning ? 'text-amber-600' : 'text-slate-900'}`}>{value}</div>
  </Card>
);
