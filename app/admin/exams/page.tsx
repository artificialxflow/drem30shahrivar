'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Card, Button, Tabs, Badge, Input, Table, Column, Modal } from '@/components/UIComponents';
import { Plus, FileText, PieChart, Upload, Trash2 } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';
import { ExamScheduleBlock } from '@/components/forms/ExamScheduleBlock';
import { MajorAudienceSelect } from '@/components/admin/MajorAudienceSelect';
import { defaultDatetimeLocalNow, defaultDatetimeLocalPlusHours } from '@/lib/datetime/jalali';
import { answerKeyJsonToLegacyString, mergePackAnswerKeys } from '@/lib/managedExam/answerKey';
import { StudentMultiSelect } from '@/components/admin/StudentMultiSelect';
import { PackPickerTable } from '@/components/admin/PackPickerTable';
import { formatDateTimeFa } from '@/lib/datetime/formatFa';
import {
  datetimeLocalRangeTehranLabel,
  isDatetimeLocalEndInPast,
} from '@/lib/datetime/tehran';
import { parseStoredDatetime } from '@/lib/datetime/iran';
import { LiveExamMonitor } from '@/components/admin/LiveExamMonitor';
import { ExamReadinessBanner } from '@/components/admin/ExamReadinessBanner';
import { ExamCreateWizard } from '@/components/admin/ExamCreateWizard';

const ExamPdfViewer = dynamic(() => import('@/components/pdf/ExamPdfViewer'), {
  ssr: false,
  loading: () => <div className="text-xs text-slate-500 p-4">در حال بارگذاری PDF...</div>,
});

type ExamStatus = 'draft' | 'scheduled' | 'ongoing' | 'finished';

interface ExamItem {
  id: string;
  title: string;
  audience: string;
  startAt: string;
  endAt: string;
  status: ExamStatus;
  showAnswerAfterEnd: boolean;
  questionPdfName?: string | null;
  incomplete?: boolean;
  isTest?: boolean;
}

type StudentRow = { id: string; name: string | null; phone: string; gradeKey?: string | null; major?: string | null };
type PackRow = {
  id: string;
  title: string;
  lesson: string;
  grade: string;
  missingCount: number;
  questionCount?: number;
  durationMinutes?: number;
  answerKeyJson?: Record<string, number> | null;
  fileName?: string | null;
  originalFileName?: string | null;
  answerPdfName?: string | null;
  answerOriginalFileName?: string | null;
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

const LIST_TAB_IDS = ['ongoing', 'drafts', 'archive', 'analysis'] as const;

export default function ExamsPage() {
  const searchParams = useSearchParams();
  const highlightFromUrl = searchParams.get('highlight') || '';
  const tabFromUrl = searchParams.get('tab') || '';
  const listTabInitial = LIST_TAB_IDS.includes(tabFromUrl as (typeof LIST_TAB_IDS)[number])
    ? tabFromUrl
    : 'ongoing';

  const [questionLocalBlob, setQuestionLocalBlob] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    audience: '',
    startAt: '',
    endAt: '',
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
  const [datesReady, setDatesReady] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveModalSummary, setSaveModalSummary] = useState('');
  const [saveModalPdfWarnings, setSaveModalPdfWarnings] = useState<string[]>([]);
  const [showManualPdfUpload, setShowManualPdfUpload] = useState(false);
  const [savePastEndAck, setSavePastEndAck] = useState(false);
  const [savingExam, setSavingExam] = useState(false);
  const [saveBanner, setSaveBanner] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [wizardStep, setWizardStep] = useState(0);
  const [readiness, setReadiness] = useState<{ studentCount: number; packCount: number; readyToCreate: boolean } | null>(null);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExamItem | null>(null);
  const [deletingExam, setDeletingExam] = useState(false);
  const examRowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setDatesReady(true);
    setForm((p) => ({
      ...p,
      startAt: p.startAt || defaultDatetimeLocalNow(),
      endAt: p.endAt || defaultDatetimeLocalPlusHours(2),
    }));
  }, []);

  const formatExamWhen = (iso: string) => (datesReady ? formatDateTimeFa(iso) : '…');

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
    startAt: e.startAt,
    endAt: e.endAt,
    status: (() => {
      const raw = (e as { storedStatus?: string }).storedStatus ?? e.status;
      if (raw === 'draft') return 'draft';
      if (e.status === 'finished') return 'finished';
      if (e.status === 'ongoing') return 'ongoing';
      return 'scheduled';
    })() as ExamStatus,
    showAnswerAfterEnd: e.showAnswerAfterEnd ?? Boolean(e.answerPdfName),
    questionPdfName: e.questionPdfName,
    incomplete: Boolean((e as { incomplete?: boolean }).incomplete),
    isTest: Boolean((e as { isTest?: boolean }).isTest),
  });

  const loadAll = useCallback(async () => {
    const [examRes, summaryRes, usersRes, packsRes, resultsRes] = await Promise.all([
      fetch('/api/admin/exams?hideTest=1&includeDraft=1').then((r) => r.json()).catch(() => ({ exams: [] })),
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
    if (!highlightFromUrl || exams.length === 0) return;
    const el = examRowRefs.current[highlightFromUrl];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightFromUrl, exams]);

  useEffect(() => {
    fetch('/api/admin/exams/readiness')
      .then((r) => r.json())
      .then((d) =>
        setReadiness({
          studentCount: d.studentCount ?? 0,
          packCount: d.packCount ?? 0,
          readyToCreate: Boolean(d.readyToCreate),
        }),
      )
      .catch(() => setReadiness(null));
  }, []);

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

  const buildSaveSummaryText = () => {
    const range =
      form.startAt && form.endAt ? datetimeLocalRangeTehranLabel(form.startAt, form.endAt) : '—';
    return [
      `عنوان: ${form.title.trim()}`,
      `مخاطب: ${form.audience.trim()}`,
      `بسته: ${selectedPackIds.size} · سوال: ${examTotals.questions} · زمان: ${examTotals.minutes} دقیقه`,
      `دانش‌آموز: ${selectedStudentIds.size}`,
      `بازه (تهران): ${range}`,
    ].join('\n');
  };

  const openSaveExamModal = () => {
    setSaveBanner(null);
    if (!form.title.trim() || !form.audience.trim() || !form.startAt || !form.endAt) {
      setSaveBanner({ kind: 'error', text: 'عنوان، گروه هدف و بازه زمانی الزامی است' });
      return;
    }
    if (selectedPackIds.size === 0) {
      setSaveBanner({ kind: 'error', text: 'حداقل یک بسته سؤال انتخاب کنید' });
      return;
    }
    if (examTotals.questions < 1 || examTotals.minutes < 1) {
      setSaveBanner({ kind: 'error', text: 'بسته انتخاب‌شده باید حداقل یک سؤال و زمان معتبر داشته باشد' });
      return;
    }
    if (parseStoredDatetime(form.startAt).getTime() >= parseStoredDatetime(form.endAt).getTime()) {
      setSaveBanner({ kind: 'error', text: 'زمان پایان باید بعد از شروع باشد' });
      return;
    }
    setSavePastEndAck(!isDatetimeLocalEndInPast(form.endAt));
    const pdfWarnings: string[] = [];
    if (selectedPackPdfSummary.missingQ.length > 0) {
      pdfWarnings.push(
        `${selectedPackPdfSummary.missingQ.length} بسته بدون PDF سوال — ادغام خودکار ممکن نیست.`,
      );
    }
    if (!form.questionPdfName && selectedPackPdfSummary.missingQ.length > 0) {
      pdfWarnings.push('بدون PDF بسته یا آپلود دستی، دانش‌آموز «فایل پیدا نشد» می‌بیند.');
    }
    setSaveModalPdfWarnings(pdfWarnings);
    setSaveModalSummary(buildSaveSummaryText());
    setSaveModalOpen(true);
  };

  const draftPayload = () => ({
    status: 'draft' as const,
    title: form.title.trim(),
    audience: form.audience.trim() || '—',
    startAt: form.startAt,
    endAt: form.endAt,
    studentIds: Array.from(selectedStudentIds),
    packs: Array.from(selectedPackIds).map((packId, idx) => ({
      packId,
      bookletIndex: idx + 1,
      durationOverrideMinutes: packDurationOverrides[packId],
    })),
  });

  const saveDraftExam = async () => {
    if (!form.title.trim()) {
      setSaveBanner({ kind: 'error', text: 'برای پیش‌نویس حداقل عنوان را وارد کنید' });
      return;
    }
    setSavingExam(true);
    try {
      const url = editingDraftId ? `/api/admin/exams/${editingDraftId}` : '/api/admin/exams';
      const method = editingDraftId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingDraftId ? { ...draftPayload(), status: 'draft' } : draftPayload()),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveBanner({ kind: 'error', text: data.error || 'خطا در پیش‌نویس' });
        return;
      }
      if (!editingDraftId && data.exam?.id) setEditingDraftId(String(data.exam.id));
      setSaveBanner({ kind: 'success', text: 'پیش‌نویس ذخیره شد' });
      await loadAll();
    } finally {
      setSavingExam(false);
    }
  };

  const loadDraftForEdit = async (examId: string) => {
    const res = await fetch(`/api/admin/exams/${examId}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.exam) {
      setSaveBanner({ kind: 'error', text: data.error || 'بارگذاری پیش‌نویس ناموفق بود' });
      return;
    }
    const ex = data.exam as {
      id: string;
      title: string;
      audience: string;
      startAt: string;
      endAt: string;
      showAnswerAfterEnd?: boolean;
      preventRetake?: boolean;
      includeInAverage?: boolean;
      countAbsence?: boolean;
      multiBooklet?: boolean;
      entranceDeadlineMinutes?: number;
      extraTimeSeconds?: number;
      questionPdfName?: string | null;
      answerPdfName?: string | null;
      enrollments?: { studentId: string }[];
      packs?: { packId: string; durationMinutes?: number; bookletIndex?: number }[];
    };
    const toLocalInput = (iso: string) => {
      try {
        const d = parseStoredDatetime(iso);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      } catch {
        return '';
      }
    };
    setEditingDraftId(ex.id);
    setForm((p) => ({
      ...p,
      title: ex.title,
      audience: ex.audience,
      startAt: toLocalInput(ex.startAt) || p.startAt || defaultDatetimeLocalNow(),
      endAt: toLocalInput(ex.endAt) || p.endAt || defaultDatetimeLocalPlusHours(2),
      showAnswerAfterEnd: ex.showAnswerAfterEnd ?? true,
      preventRetake: Boolean(ex.preventRetake),
      includeInAverage: ex.includeInAverage !== false,
      countAbsence: Boolean(ex.countAbsence),
      multiBooklet: Boolean(ex.multiBooklet),
      entranceDeadlineMinutes: ex.entranceDeadlineMinutes ?? 15,
      extraTimeSeconds: ex.extraTimeSeconds ?? 0,
      questionPdfName: ex.questionPdfName || '',
      answerPdfName: ex.answerPdfName || '',
    }));
    const studentIds = (ex.enrollments || []).map((e) => e.studentId);
    setSelectedStudentIds(new Set(studentIds));
    const packIds = (ex.packs || []).map((p) => p.packId);
    setSelectedPackIds(new Set(packIds));
    const overrides: Record<string, number> = {};
    (ex.packs || []).forEach((p) => {
      if (p.durationMinutes != null) overrides[p.packId] = p.durationMinutes;
    });
    setPackDurationOverrides(overrides);
    setWizardStep(1);
    setSaveBanner({ kind: 'success', text: 'پیش‌نویس برای ویرایش بارگذاری شد' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDeleteExam = async () => {
    if (!deleteTarget) return;
    setDeletingExam(true);
    try {
      const res = await fetch(`/api/admin/exams/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveBanner({ kind: 'error', text: data.error || 'حذف ناموفق بود' });
        return;
      }
      if (editingDraftId === deleteTarget.id) setEditingDraftId(null);
      setDeleteTarget(null);
      setSaveBanner({ kind: 'success', text: 'آزمون حذف شد' });
      await loadAll();
    } finally {
      setDeletingExam(false);
    }
  };

  const confirmSaveExam = async () => {
    if (isDatetimeLocalEndInPast(form.endAt) && !savePastEndAck) return;
    setSavingExam(true);
    setSaveBanner(null);
    const payload = {
        title: form.title.trim(),
        audience: form.audience.trim(),
        startAt: form.startAt,
        endAt: form.endAt,
        answerKey: selectedPackIds.size > 0 ? undefined : form.answerKey || undefined,
        questionPdfName: form.questionPdfName?.trim() ? form.questionPdfName.trim() : null,
        answerPdfName: form.answerPdfName?.trim() ? form.answerPdfName.trim() : null,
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
      };
    try {
      const url = editingDraftId ? `/api/admin/exams/${editingDraftId}` : '/api/admin/exams';
      const method = editingDraftId ? 'PATCH' : 'POST';
      const body = editingDraftId ? { ...payload, status: 'scheduled' } : payload;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const warn =
          Array.isArray(data.pdfBuildWarnings) && data.pdfBuildWarnings.length
            ? ` (${data.pdfBuildWarnings.join(' · ')})`
            : '';
        const msg = (data.error || 'خطا در ذخیره') + warn;
        setSaveBanner({ kind: 'error', text: msg });
        await trackAction('exams.create', 'failed', 'admin/exams', {
          title: form.title,
          status: res.status,
          error: msg,
        });
        return;
      }
      await trackAction('exams.create', 'success', 'admin/exams', { title: form.title });
      setSaveModalOpen(false);
      const warn =
        Array.isArray(data.pdfBuildWarnings) && data.pdfBuildWarnings.length
          ? ` هشدار PDF: ${data.pdfBuildWarnings.join(' · ')}`
          : '';
      setSaveBanner({
        kind: 'success',
        text: `آزمون «${form.title.trim()}» با موفقیت ثبت شد.${warn}`,
      });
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
      setEditingDraftId(null);
      await loadAll();
    } catch {
      setSaveBanner({ kind: 'error', text: 'خطا در اتصال به سرور' });
      await trackAction('exams.create', 'failed', 'admin/exams', { title: form.title, error: 'network' });
    } finally {
      setSavingExam(false);
    }
  };

  const packPickRows = useMemo(
    () =>
      packs.map((p) => ({
        id: p.id,
        title: p.title,
        lesson: p.lesson,
        grade: p.grade,
        questionCount: p.questionCount ?? 0,
        durationMinutes: p.durationMinutes ?? 15,
      })),
    [packs],
  );

  const examAudienceMajor = useMemo(() => {
    const a = form.audience.trim();
    return ['تجربی', 'ریاضی', 'انسانی'].includes(a) ? a : undefined;
  }, [form.audience]);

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

  const selectedPackPdfSummary = useMemo(() => {
    const selected = packs.filter((p) => selectedPackIds.has(p.id));
    const missingQ = selected.filter((p) => !p.fileName);
    const withAnswer = selected.filter((p) => p.answerPdfName);
    return {
      selected,
      missingQ,
      canMergeAnswer:
        selected.length > 0 && withAnswer.length === selected.length && selected.length === withAnswer.length,
      labels: selected.map(
        (p) => p.originalFileName || p.fileName || `«${p.title}» (بدون PDF)`,
      ),
    };
  }, [packs, selectedPackIds]);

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

  const packQuestionPreviewUrl = useMemo(() => {
    const first = packs.find((p) => selectedPackIds.has(p.id) && p.fileName);
    return first
      ? `/api/admin/packs/file?packId=${encodeURIComponent(first.id)}&kind=question`
      : null;
  }, [packs, selectedPackIds]);

  const effectiveQuestionPreviewUrl = questionPreviewUrl ?? packQuestionPreviewUrl;

  const allSelectedPacksHaveQuestionPdf =
    selectedPackIds.size > 0 && selectedPackPdfSummary.missingQ.length === 0;

  useEffect(() => {
    if (allSelectedPacksHaveQuestionPdf && !form.questionPdfName) {
      setShowManualPdfUpload(false);
    }
  }, [allSelectedPacksHaveQuestionPdf, form.questionPdfName]);

  const ongoingExam = exams.find((e) => e.status === 'ongoing');
  const finishedExams = exams.filter((e) => e.status === 'finished');
  const draftExams = exams.filter((e) => e.status === 'draft');
  const scheduledExams = exams.filter((e) => e.status === 'scheduled' || e.status === 'ongoing');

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

  const audiencePackPickers = (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <h3 className="font-bold text-slate-800 mb-3">انتخاب دانش‌آموزان</h3>
        <StudentMultiSelect
          students={students}
          majorFilter={examAudienceMajor}
          selected={selectedStudentIds}
          onToggle={toggleStudent}
          search={studentSearch}
          onSearchChange={setStudentSearch}
        />
      </Card>
      <Card>
        <h3 className="font-bold text-slate-800 mb-3">انتخاب بسته سوال</h3>
        {packs.length === 0 ? (
          <p className="text-slate-500 text-center py-4 text-sm">بسته‌ای ثبت نشده — از منوی بسته‌های سوال</p>
        ) : (
          <PackPickerTable
            packs={packPickRows}
            selectedIds={selectedPackIds}
            durationOverrides={packDurationOverrides}
            onToggle={togglePack}
            onDurationChange={(id, minutes) =>
              setPackDurationOverrides((prev) => ({ ...prev, [id]: minutes }))
            }
            search={packSearch}
            onSearchChange={setPackSearch}
          />
        )}
      </Card>
    </div>
  );

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">مرکز آزمون</h1>
        <p className="text-slate-500 text-sm mt-1">داده از پایگاه داده — مانیتور زنده در تب «در حال برگزاری»</p>
      </div>

      {saveBanner ? (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            saveBanner.kind === 'success'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-red-50 text-red-900 border border-red-200'
          }`}
        >
          {saveBanner.text}
        </div>
      ) : null}

      {readiness ? (
        <ExamReadinessBanner
          studentCount={readiness.studentCount}
          packCount={readiness.packCount}
          ready={readiness.readyToCreate}
        />
      ) : null}

      <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2 leading-relaxed">
        آزمون در پنل دانش‌آموز با وضعیت «زمان‌بندی شده» دیده می‌شود؛ دکمه «شروع» پس از رسیدن زمان شروع فعال می‌گردد. کلید پاسخ
        ۱–۴ را در <strong>بانک بسته‌ها</strong> پر کنید؛ ویزارد از همان بسته‌ها PDF و نمره می‌سازد (آپلود PDF در ویزارد اختیاری است).
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="تعداد سوال (جمع کلیدها)" value={stats ? String(stats.estimatedQuestions) : '—'} />
        <StatCard label="شرکت در آزمون‌های مرکز" value={stats ? String(stats.submissionCount) : '—'} />
        <StatCard
          label="محاسبه غیبت"
          value={
            stats?.absentTrackingEnabled
              ? 'فعال'
              : 'خاموش — با گزینه «محاسبه غیبت» در ویزارد فقط برای همان آزمون'
          }
          warning={!stats?.absentTrackingEnabled}
        />
      </div>

      <Card>
        <ExamCreateWizard
          step={wizardStep}
          onStepChange={setWizardStep}
          onSaveDraft={saveDraftExam}
          onPublish={openSaveExamModal}
          saving={savingExam}
          canPublish={selectedPackIds.size > 0 && form.title.trim().length > 0}
        >
        <div className="flex items-start justify-between gap-4 flex-col lg:flex-row">
          <div className="flex-1 space-y-3">
            {(wizardStep === 0 || wizardStep === 3) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                label="عنوان آزمون"
                placeholder="مثلاً: آزمون هفتگی زیست — تجربی"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              <MajorAudienceSelect
                value={form.audience}
                onChange={(audience) => setForm((p) => ({ ...p, audience }))}
              />
            </div>
            )}

            {(wizardStep === 2 || wizardStep === 3) && (
            <ExamScheduleBlock
              startAt={form.startAt}
              endAt={form.endAt}
              onStartChange={(startAt) => setForm((p) => ({ ...p, startAt }))}
              onEndChange={(endAt) => setForm((p) => ({ ...p, endAt }))}
            />
            )}

            {(wizardStep === 2 || wizardStep === 3) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                type="number"
                label="مهلت ورود (دقیقه)"
                placeholder="۱۵"
                hint="پس از شروع، تا چند دقیقه دانش‌آموز می‌تواند وارد شود"
                value={form.entranceDeadlineMinutes}
                onChange={(e) => setForm((p) => ({ ...p, entranceDeadlineMinutes: Number(e.target.value) || 0 }))}
              />
              <Input
                type="number"
                label="وقت اضافه (ثانیه)"
                placeholder="۰"
                hint="برای نیازهای خاص؛ پیش‌فرض صفر"
                value={form.extraTimeSeconds}
                onChange={(e) => setForm((p) => ({ ...p, extraTimeSeconds: Number(e.target.value) || 0 }))}
              />
            </div>
            )}

            {(wizardStep === 2 || wizardStep === 3) && selectedPackIds.size > 1 ? (
              <Card className="border-indigo-200 bg-indigo-50/40 p-4">
                <p className="text-sm font-bold text-indigo-900">چند درس — آزمون مرکب</p>
                <p className="text-xs text-indigo-800 mt-1">
                  {selectedPackIds.size} دفترچه · جمع {examTotals.questions} سؤال · {examTotals.minutes} دقیقه
                </p>
              </Card>
            ) : null}

            {(wizardStep === 2 || wizardStep === 3) && selectedPackIds.size > 0 ? (
              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 space-y-2">
                <p className="text-sm font-medium text-slate-800">PDF از بسته‌های انتخاب‌شده</p>
                <p className="text-xs text-slate-600 font-medium">
                  آپلود PDF دستی = جایگزین ادغام خودکار از بسته‌ها.
                </p>
                <p className="text-xs text-slate-600">
                  پس از ذخیره، سوالات چند بسته در یک PDF ادغام می‌شود. آپلود دستی زیر فقط در صورت نیاز جایگزین می‌شود.
                </p>
                <ul className="text-xs text-slate-700 list-disc list-inside space-y-0.5">
                  {selectedPackPdfSummary.labels.map((label) => (
                    <li key={label} className="truncate" dir="rtl">
                      {label}
                    </li>
                  ))}
                </ul>
                {selectedPackPdfSummary.missingQ.length > 0 ? (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5">
                    {selectedPackPdfSummary.missingQ.length} بسته بدون PDF سوال — در «بسته‌های سوال» آپلود کنید.
                  </p>
                ) : null}
                {selectedPackPdfSummary.canMergeAnswer ? (
                  <p className="text-xs text-emerald-700">همه بسته‌ها پاسخنامه PDF دارند — پس از ذخیره ادغام می‌شود.</p>
                ) : (
                  <p className="text-xs text-slate-500">
                    برای ادغام خودکار پاسخنامه، هر بسته باید PDF پاسخ داشته باشد یا پاسخ را دستی آپلود کنید.
                  </p>
                )}
              </div>
            ) : null}

            {(wizardStep === 2 || wizardStep === 3) && (
            <>
            {allSelectedPacksHaveQuestionPdf && !form.questionPdfName ? (
              <button
                type="button"
                className="text-xs text-primary underline"
                onClick={() => setShowManualPdfUpload((v) => !v)}
              >
                {showManualPdfUpload
                  ? 'بستن آپلود دستی PDF'
                  : 'آپلود دستی PDF (جایگزین ادغام) — کلیک برای نمایش'}
              </button>
            ) : null}
            {(!allSelectedPacksHaveQuestionPdf || showManualPdfUpload || form.questionPdfName) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border border-dashed border-slate-300 rounded-lg p-3">
                <p className="text-sm font-medium text-slate-800 flex items-center gap-2">
                  <Upload size={16} /> PDF سوالات (اختیاری — جایگزین ادغام)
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
                  <Upload size={16} /> PDF پاسخ‌نامه (اختیاری)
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
            )}

            <div>
              <label className="text-xs text-slate-500">کلید پاسخ</label>
              {selectedPackIds.size > 0 ? (
                <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3 text-sm text-slate-700">
                  از <strong>گرید ۱–۴</strong> در هر بسته سوال ساخته می‌شود (مثل emamiac).
                  {derivedAnswerKeyHint ? (
                    <p className="text-xs mt-2 font-mono" dir="ltr">کلید ادغام‌شده: {derivedAnswerKeyHint}</p>
                  ) : (
                    <p className="text-xs mt-2 text-amber-700">
                      بسته هنوز کلید ندارد — در{' '}
                      <a href="/admin/packs" className="text-primary underline font-medium">
                        بانک بسته‌ها
                      </a>{' '}
                      گرید ۱–۴ را پر کنید.
                    </p>
                  )}
                  <a href="/admin/packs" className="inline-block text-xs text-primary mt-2 hover:underline">
                    ویرایش کلید در بانک بسته‌ها →
                  </a>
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

            <div className="border border-dashed border-slate-200 rounded-lg p-3 min-h-[240px]">
              <p className="text-sm font-medium text-slate-800 mb-2">پیش‌نمایش PDF سوالات</p>
              {effectiveQuestionPreviewUrl || questionLocalBlob ? (
                <div className="h-72 border border-slate-100 rounded-lg overflow-hidden bg-slate-50">
                  <ExamPdfViewer
                    fileUrl={questionPreviewUrl ? questionPreviewUrl : packQuestionPreviewUrl}
                    localBlobUrl={questionLocalBlob}
                    className="min-h-72"
                  />
                </div>
              ) : selectedPackIds.size > 0 && !selectedPackPdfSummary.missingQ.length ? (
                <p className="text-xs text-slate-500">
                  پیش‌نمایش پس از ذخیره (ادغام خودکار) یا آپلود دستی PDF بالا.
                </p>
              ) : (
                <p className="text-xs text-slate-500">پس از آپلود PDF سوالات، پیش‌نمایش اینجا نمایش داده می‌شود.</p>
              )}
            </div>
            </>
            )}

            {wizardStep === 1 ? audiencePackPickers : null}
          </div>

          {(wizardStep === 0 || wizardStep === 1 || wizardStep === 2 || wizardStep === 3) && (
          <div className="w-full lg:w-72 shrink-0 space-y-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <p className="font-medium text-slate-800 mb-1">خلاصه قبل از ذخیره</p>
              <div className="flex justify-between gap-2"><span>مخاطب</span><strong className="text-left">{form.audience.trim() || '—'}</strong></div>
              <div className="flex justify-between"><span>کل زمان</span><strong>{examTotals.minutes} دقیقه</strong></div>
              <div className="flex justify-between"><span>کل سوالات</span><strong>{examTotals.questions}</strong></div>
              <div className="flex justify-between"><span>دفترچه‌ها</span><strong>{examTotals.booklets}</strong></div>
              {form.startAt && form.endAt ? (
                <p className="text-[11px] text-slate-600 pt-1 border-t border-slate-200 mt-1 leading-relaxed">
                  بازه (تهران): {datetimeLocalRangeTehranLabel(form.startAt, form.endAt)}
                </p>
              ) : null}
              {form.endAt && isDatetimeLocalEndInPast(form.endAt) ? (
                <p className="text-[11px] text-amber-700">هشدار: پایان در گذشته است</p>
              ) : null}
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
          </div>
          )}
        </div>
        </ExamCreateWizard>
      </Card>

      <Modal
        isOpen={saveModalOpen}
        onClose={() => !savingExam && setSaveModalOpen(false)}
        title="ثبت و زمان‌بندی آزمون"
      >
        <p className="text-sm text-slate-600 whitespace-pre-wrap mb-4">{saveModalSummary}</p>
        {saveModalPdfWarnings.length > 0 ? (
          <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 mb-4 space-y-1">
            {saveModalPdfWarnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </div>
        ) : null}
        {selectedStudentIds.size === 0 ? (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
            بدون انتخاب دانش‌آموز، آزمون برای <strong>همه</strong> دانش‌آموزان قابل مشاهده است.
          </p>
        ) : null}
        {form.endAt && isDatetimeLocalEndInPast(form.endAt) ? (
          <label className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
            <input
              type="checkbox"
              checked={savePastEndAck}
              onChange={(e) => setSavePastEndAck(e.target.checked)}
              className="mt-1 rounded border-amber-400"
            />
            <span>پایان آزمون در گذشته است؛ با آگاهی می‌خواهم ثبت کنم.</span>
          </label>
        ) : null}
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => setSaveModalOpen(false)} disabled={savingExam}>
            انصراف
          </Button>
          <Button
            onClick={confirmSaveExam}
            disabled={savingExam || (isDatetimeLocalEndInPast(form.endAt) && !savePastEndAck)}
          >
            {savingExam ? 'در حال ارسال…' : 'تأیید و ثبت'}
          </Button>
        </div>
      </Modal>

      {wizardStep === 3 ? audiencePackPickers : null}

      <Card>
        <h3 className="font-bold text-slate-800 mb-4">آزمون‌های زمان‌بندی شده</h3>
        {scheduledExams.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-6">هنوز آزمون زمان‌بندی‌شده‌ای نیست</p>
        ) : (
          <div className="space-y-3">
            {scheduledExams.map((exam) => (
              <div
                key={exam.id}
                ref={(el) => {
                  examRowRefs.current[exam.id] = el;
                }}
                className={`flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 border rounded-lg ${
                  highlightFromUrl === exam.id
                    ? 'border-amber-400 bg-amber-50/40 ring-2 ring-amber-200'
                    : 'border-slate-100'
                }`}
              >
                <div className="space-y-1">
                  <p className="font-bold text-slate-800">{exam.title}</p>
                  <p className="text-xs text-slate-500">گروه: {exam.audience}</p>
                  <p className="text-xs text-slate-500" suppressHydrationWarning>
                    شروع: {formatExamWhen(exam.startAt)} • پایان: {formatExamWhen(exam.endAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <Badge variant={exam.status === 'ongoing' ? 'info' : exam.status === 'scheduled' ? 'neutral' : exam.status === 'draft' ? 'warning' : 'success'}>
                    {exam.status === 'ongoing'
                      ? 'در حال برگزاری'
                      : exam.status === 'scheduled'
                        ? 'زمان‌بندی شده'
                        : exam.status === 'draft'
                          ? 'پیش‌نویس'
                          : 'پایان یافته'}
                  </Badge>
                  <Badge variant={exam.showAnswerAfterEnd ? 'success' : 'warning'}>
                    {exam.showAnswerAfterEnd ? 'پاسخ‌نامه' : 'بدون پاسخ PDF'}
                  </Badge>
                  {exam.incomplete ? <Badge variant="warning">ناقص</Badge> : null}
                  <Link href={`/admin/exams/${exam.id}`}>
                    <Button size="sm" variant="outline">جزئیات</Button>
                  </Link>
                  {exam.incomplete || exam.status === 'draft' ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={14} />}
                      onClick={() => setDeleteTarget(exam)}
                      aria-label={`حذف آزمون ${exam.title}`}
                    >
                      حذف
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deletingExam && setDeleteTarget(null)}
        title="حذف آزمون"
      >
        <p className="text-sm text-slate-600 mb-4">
          آیا از حذف «{deleteTarget?.title}» مطمئن هستید؟ این کار در گزارش ممیزی ثبت می‌شود.
        </p>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deletingExam}>
            انصراف
          </Button>
          <Button variant="danger" onClick={confirmDeleteExam} disabled={deletingExam}>
            {deletingExam ? 'در حال حذف…' : 'حذف'}
          </Button>
        </div>
      </Modal>

      <Tabs
        initialTabId={listTabInitial}
        tabs={[
          {
            id: 'ongoing',
            label: 'در حال برگزاری',
            content: (
              <div className="space-y-4">
                {ongoingExam ? (
                  <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-800">{ongoingExam.title}</h3>
                      <p className="text-sm text-slate-500 mt-1">گروه: {ongoingExam.audience}</p>
                      <p className="text-xs text-slate-500 mt-2">
                        ارسال‌های ثبت‌شده: {stats?.submissionCount ?? 0} (همه آزمون‌ها)
                      </p>
                    </div>
                    <Link href={`/admin/monitoring?examId=${encodeURIComponent(ongoingExam.id)}`}>
                      <Button size="sm" variant="outline">
                        مانیتور تمام‌صفحه
                      </Button>
                    </Link>
                  </Card>
                ) : (
                  <Card>
                    <p className="text-slate-600 text-sm">اکنون آزمون ongoing در سیستم نیست.</p>
                  </Card>
                )}
                <LiveExamMonitor
                  examId={ongoingExam?.id ?? null}
                  autoRefreshMs={8000}
                  compact
                  showViolations
                />
              </div>
            ),
          },
          {
            id: 'drafts',
            label: `پیش‌نویس‌ها (${draftExams.length})`,
            content: (
              <div className="space-y-3">
                {draftExams.length === 0 ? (
                  <Card>
                    <p className="text-slate-500 text-sm">پیش‌نویسی ثبت نشده — از ویزارد «ذخیره پیش‌نویس» استفاده کنید.</p>
                  </Card>
                ) : (
                  draftExams.map((exam) => (
                    <Card key={exam.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-800">{exam.title}</p>
                        <p className="text-xs text-slate-500">مخاطب: {exam.audience}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => loadDraftForEdit(exam.id)}>
                          ادامه ویرایش
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<Trash2 size={14} />}
                          onClick={() => setDeleteTarget(exam)}
                          aria-label={`حذف پیش‌نویس ${exam.title}`}
                        >
                          حذف
                        </Button>
                      </div>
                    </Card>
                  ))
                )}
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
                          <p className="text-xs text-slate-400" suppressHydrationWarning>
                            {formatExamWhen(exam.endAt)}
                          </p>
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
