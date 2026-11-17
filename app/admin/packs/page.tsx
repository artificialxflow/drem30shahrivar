'use client';

import { Card, Table, Badge, Button, Column, Input } from '@/components/UIComponents';
import type { CurriculumTreeNode } from '@/lib/curriculum/buildTree';
import { Download, FileSpreadsheet, Plus, Search, Upload } from 'lucide-react';
import Link from 'next/link';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MajorTabs, type MajorTab } from '@/components/admin/MajorTabs';
import { ExpandableLessonRow } from '@/components/admin/ExpandableLessonRow';
import type { PackGroupRow } from '@/lib/packs/groupPacks';
import { AnswerKeyGrid } from '@/components/admin/AnswerKeyGrid';
import { inferPackMajorFromLabels } from '@/lib/packs/major';
import { questionCountFromAnswerKeyJson } from '@/lib/packs/questionCountFromKey';

type PackRow = {
  id: string;
  grade: string;
  lesson: string;
  title: string;
  major?: string | null;
  packages: number;
  booklets: number;
  coefficient: number;
  missingCount: number;
  fileName?: string | null;
  originalFileName?: string | null;
  answerPdfName?: string | null;
  answerOriginalFileName?: string | null;
  questionCount?: number;
  answerKeyJson?: Record<string, number> | null;
  archived?: boolean;
};

const selectClass =
  'w-full h-10 rounded-lg border border-slate-300 px-3 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30';

const emptyForm = {
  title: '',
  grade: '',
  lesson: '',
  packages: 1,
  booklets: 1,
  coefficient: 1,
  major: 'تجربی' as MajorTab,
  questionCount: 1,
  durationMinutes: 15,
  answerKey: {} as Record<string, number>,
  fileName: null as string | null,
  originalFileName: null as string | null,
  answerPdfName: null as string | null,
  answerOriginalFileName: null as string | null,
};

function pdfDisplayName(row: PackRow): string {
  return row.originalFileName || row.fileName || '';
}

export default function QuestionPacksPage() {
  const [majorTab, setMajorTab] = useState<MajorTab>('تجربی');
  const [groups, setGroups] = useState<PackGroupRow[]>([]);
  const [packs, setPacks] = useState<PackRow[]>([]);
  const [tree, setTree] = useState<CurriculumTreeNode[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [uploadingAnswer, setUploadingAnswer] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [packsLoading, setPacksLoading] = useState(true);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const excelInputRef = useRef<HTMLInputElement>(null);

  const onMajorTabChange = (tab: MajorTab) => {
    setMajorTab(tab);
    setPacks([]);
    setGroups([]);
  };

  const load = useCallback(async () => {
    setPacksLoading(true);
    const majorQ = encodeURIComponent(majorTab);
    const archQ = showArchived ? '&includeArchived=1' : '';
    try {
      const [packRes, curRes] = await Promise.all([
        fetch(`/api/admin/packs?major=${majorQ}${archQ}`)
          .then((r) => r.json())
          .catch(() => ({ packs: [] })),
        fetch('/api/admin/curriculum').then((r) => r.json()).catch(() => ({ tree: [] })),
      ]);
      setPacks(packRes.packs || []);
      setTree(curRes.tree || []);
    } finally {
      setPacksLoading(false);
    }
  }, [majorTab, showArchived]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setGroups([]);
    setGroupsLoading(true);
    let cancelled = false;
    fetch(`/api/admin/packs?grouped=1&major=${encodeURIComponent(majorTab)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setGroups(d.groups || []);
      })
      .catch(() => {
        if (!cancelled) setGroups([]);
      })
      .finally(() => {
        if (!cancelled) setGroupsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [majorTab]);

  const grades = useMemo(
    () => tree.filter((n) => n.type === 'grade'),
    [tree],
  );

  const inferredMajor = useMemo(
    () => (form.title || form.lesson ? inferPackMajorFromLabels(form.grade, form.lesson, form.title) : null),
    [form.grade, form.lesson, form.title],
  );
  const majorFieldMismatch = Boolean(inferredMajor && inferredMajor !== form.major);

  const showDuplicateReport = async () => {
    const res = await fetch('/api/admin/packs/duplicates');
    const data = await res.json();
    const lines = (data.groups || []).map(
      (g: { count: number; key: string }) => `${g.count}× — ${g.key}`,
    );
    window.alert(lines.length ? lines.join('\n') : 'تکرار یکسان یافت نشد.');
  };

  const subjectsForGrade = useMemo(() => {
    const gradeNode = grades.find((g) => g.title === form.grade);
    if (!gradeNode) return [];
    return gradeNode.children.filter((c) => c.type === 'subject');
  }, [grades, form.grade]);

  const onGradeChange = (gradeTitle: string) => {
    setForm((f) => ({
      ...f,
      grade: gradeTitle,
      lesson: '',
      title: f.title,
    }));
  };

  const onLessonChange = (lessonTitle: string) => {
    setForm((f) => {
      const next = { ...f, lesson: lessonTitle };
      if (!f.title.trim() && lessonTitle && f.grade) {
        next.title = `${lessonTitle} ${f.grade}`;
      }
      return next;
    });
  };

  const uploadPdf = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/packs/upload', { method: 'POST', body: fd });
    const data = await res.json();
    setUploading(false);
    if (res.ok && data.fileName) {
      setForm((f) => ({
        ...f,
        fileName: data.fileName,
        originalFileName: data.originalFileName || file.name,
      }));
    }
  };

  const uploadAnswerPdf = async (file: File) => {
    setUploadingAnswer(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/packs/upload', { method: 'POST', body: fd });
    const data = await res.json();
    setUploadingAnswer(false);
    if (res.ok && data.fileName) {
      setForm((f) => ({
        ...f,
        answerPdfName: data.fileName,
        answerOriginalFileName: data.originalFileName || file.name,
      }));
    }
  };

  const addPack = async () => {
    const { title, grade, lesson } = form;
    if (!title.trim() || !grade.trim() || !lesson.trim()) return;
    const res = await fetch('/api/admin/packs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title.trim(),
        grade: grade.trim(),
        lesson: lesson.trim(),
        packages: form.packages,
        booklets: form.booklets,
        coefficient: form.coefficient,
        major: form.major,
        questionCount: form.questionCount,
        durationMinutes: form.durationMinutes,
        answerKeyJson: form.answerKey,
        fileName: form.fileName || null,
        originalFileName: form.originalFileName || null,
        answerPdfName: form.answerPdfName || null,
        answerOriginalFileName: form.answerOriginalFileName || null,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      window.alert(err.error || 'خطا در ذخیره');
      return;
    }
    setForm(emptyForm);
    setShowForm(false);
    await load();
  };

  const attachPdfToRow = async (packId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/packs/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok || !data.fileName) return;
    await fetch(`/api/admin/packs/${packId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: data.fileName,
        originalFileName: data.originalFileName || file.name,
      }),
    });
    await load();
  };

  const importExcel = async (file: File) => {
    setImporting(true);
    setImportMessage(null);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/packs/import', { method: 'POST', body: fd });
    const data = await res.json();
    setImporting(false);
    if (!res.ok) {
      setImportMessage(data.error || 'خطا در import');
      return;
    }
    const errLines = (data.errors || [])
      .map((e: { row: number; message: string }) => `سطر ${e.row}: ${e.message}`)
      .join('\n');
    const warnLines = (data.warnings || [])
      .map((e: { row: number; message: string }) => `هشدار سطر ${e.row}: ${e.message}`)
      .join('\n');
    const parts = [data.message, errLines, warnLines].filter(Boolean);
    setImportMessage(parts.join('\n') || 'انجام شد');
    await load();
  };

  const packMajor = (p: PackRow) => (p.major || '').trim() || 'تجربی';

  const filtered = packs.filter((p) => {
    if (packMajor(p) !== majorTab) return false;
  if (!showArchived && p.archived) return false;
    return (
      !search ||
      p.title.includes(search) ||
      p.lesson.includes(search) ||
      p.grade.includes(search)
    );
  });

  const archivePack = async (row: PackRow, unarchive = false) => {
    const msg = unarchive
      ? `«${row.title}» از بایگانی خارج شود؟`
      : `بایگانی «${row.title}»؟\nاز لیست عادی مخفی می‌شود. اگر به آزمون وصل است، حذف فیزیکی همچنان ممنوع است.`;
    if (!window.confirm(msg)) return;
    const res = await fetch(`/api/admin/packs/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ archived: !unarchive }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      window.alert((data.error as string) || 'بایگانی ناموفق بود');
      return;
    }
    await load();
  };

  const deletePack = async (row: PackRow) => {
    if (!window.confirm('حذف شود؟ اگر بسته به آزمون وصل باشد حذف رد می‌شود — در آن صورت بایگانی کنید.')) return;
    const res = await fetch(`/api/admin/packs/${row.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (data.code === 'PACK_HAS_EXAM_LINKS') {
        const goArchive = window.confirm(
          `${data.error as string}\n\nبایگانی این بسته انجام شود؟`,
        );
        if (goArchive) await archivePack(row);
        return;
      }
      window.alert((data.error as string) || 'حذف ممکن نیست');
      return;
    }
    await load();
  };

  const stickyOps =
    'sticky right-0 z-10 bg-white shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.15)] min-w-[5.5rem]';

  const columns: Column<PackRow>[] = [
    {
      header: 'عملیات',
      className: stickyOps,
      cellClassName: stickyOps,
      accessor: (row) => (
        <div className="flex flex-col gap-1 w-full">
          {row.archived ? (
            <Button type="button" size="sm" variant="outline" onClick={() => archivePack(row, true)}>
              بازگردانی
            </Button>
          ) : (
            <Button type="button" size="sm" variant="outline" onClick={() => archivePack(row)}>
              بایگانی
            </Button>
          )}
          <Button type="button" size="sm" variant="ghost" onClick={() => deletePack(row)}>
            حذف
          </Button>
        </div>
      ),
    },
    { header: 'رشته', accessor: (row) => <Badge variant="neutral">{packMajor(row)}</Badge> },
    { header: 'پایه', accessor: (row) => row.grade },
    { header: 'درس', accessor: (row) => row.lesson },
    {
      header: 'عنوان',
      cellClassName: 'whitespace-normal max-w-[140px]',
      accessor: (row) => (
        <span className={row.archived ? 'text-slate-400 line-through' : ''}>{row.title}</span>
      ),
    },
    { header: 'تعداد بسته', accessor: (row) => row.packages },
    { header: 'دفترچه', accessor: (row) => `#${row.booklets}` },
    { header: 'ضریب', accessor: (row) => row.coefficient },
    {
      header: 'وضعیت',
      accessor: (row) => {
        const keyLen = row.answerKeyJson ? Object.keys(row.answerKeyJson).length : 0;
        const q = row.questionCount ?? 0;
        const countMismatch = keyLen > 0 && q > 0 && keyLen !== q;
        return (
          <div className="flex flex-col gap-1 items-start">
            {row.missingCount > 0 ? (
              <Badge variant="warning">ناقص {row.missingCount}</Badge>
            ) : (
              <Badge variant="success">کامل</Badge>
            )}
            {countMismatch ? (
              <Badge variant="warning">پاسخنامه {keyLen} ≠ {q} سؤال</Badge>
            ) : null}
          </div>
        );
      },
    },
    {
      header: 'PDF',
      cellClassName: 'whitespace-normal max-w-[140px]',
      accessor: (row) => {
        const label = pdfDisplayName(row);
        return (
          <div className="flex flex-col gap-1 items-start max-w-[160px]">
            {label ? (
              <span className="text-[10px] text-slate-600 break-words text-right w-full" dir="rtl">
                {label}
              </span>
            ) : (
              <span className="text-xs text-slate-400">—</span>
            )}
            <label className="text-xs text-primary cursor-pointer flex items-center gap-1">
              <Upload size={12} />
              {label ? 'تعویض' : 'آپلود'}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) attachPdfToRow(row.id, f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">بانک سؤال و بسته‌ها</h1>
          <p className="text-slate-500 text-sm mt-1">
            پایه و درس فقط از{' '}
            <Link href="/admin/curriculum" className="text-primary hover:underline">
              مدیریت دروس
            </Link>
            ؛ ورود دسته‌ای با اکسل
          </p>
          <div className="mt-3">
            <MajorTabs value={majorTab} onChange={onMajorTabChange} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={showDuplicateReport}>
            بسته‌های تکراری
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<Download size={16} />}
            onClick={() => {
              window.location.href = '/api/admin/packs/import-template';
            }}
          >
            دانلود قالب اکسل
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<FileSpreadsheet size={16} />}
            disabled={importing}
            onClick={() => excelInputRef.current?.click()}
          >
            {importing ? 'در حال import...' : 'آپلود اکسل'}
          </Button>
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importExcel(f);
              e.target.value = '';
            }}
          />
          <Button
            icon={<Plus size={16} />}
            onClick={() => {
              setForm({ ...emptyForm, major: majorTab });
              setShowForm((v) => !v);
            }}
          >
            بسته جدید
          </Button>
        </div>
      </div>

      {importMessage && (
        <Card className="text-sm text-slate-700 whitespace-pre-wrap">{importMessage}</Card>
      )}

      <div className="space-y-3">
        {groups.map((g) => (
          <ExpandableLessonRow key={g.key} group={g} />
        ))}
        {(packsLoading || groupsLoading) && (
          <p className="text-sm text-slate-500 text-center py-4">در حال بارگذاری بسته‌ها…</p>
        )}
        {!packsLoading && !groupsLoading && groups.length === 0 && filtered.length === 0 && (
          <p className="text-sm text-slate-500 text-center py-4">برای رشته «{majorTab}» بسته‌ای نیست.</p>
        )}
      </div>

      {showForm && (
        <Card className="space-y-3 max-w-lg mx-auto w-full">
          {grades.length === 0 && (
            <p className="text-amber-700 text-sm bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              ابتدا در{' '}
              <Link href="/admin/curriculum" className="font-medium underline">
                مدیریت دروس
              </Link>{' '}
              پایه و درس تعریف کنید.
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">پایه</label>
              <select
                className={selectClass}
                value={form.grade}
                onChange={(e) => onGradeChange(e.target.value)}
              >
                <option value="">انتخاب پایه</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.title}>{g.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">درس</label>
              <select
                className={selectClass}
                value={form.lesson}
                disabled={!form.grade}
                onChange={(e) => onLessonChange(e.target.value)}
              >
                <option value="">انتخاب درس</option>
                {subjectsForGrade.map((s) => (
                  <option key={s.id} value={s.title}>{s.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">عنوان بسته</label>
              <Input
                placeholder="مثلاً: زیست دهم — فصل ۴"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              type="number"
              min={0}
              label="تعداد بسته"
              placeholder="معمولاً ۱"
              hint="تعداد بسته در همین درس"
              value={form.packages}
              onChange={(e) => setForm((f) => ({ ...f, packages: Number(e.target.value) || 0 }))}
            />
            <Input
              type="number"
              min={1}
              label="شماره دفترچه"
              placeholder="۱"
              hint="برای آزمون چند دفترچه‌ای"
              value={form.booklets}
              onChange={(e) => setForm((f) => ({ ...f, booklets: Number(e.target.value) || 1 }))}
            />
            <Input
              type="number"
              min={1}
              label="ضریب"
              placeholder="۱"
              hint="ضریب این بسته در کارنامه"
              value={form.coefficient}
              onChange={(e) => setForm((f) => ({ ...f, coefficient: Number(e.target.value) || 1 }))}
            />
          </div>
          <Input
            type="number"
            min={1}
            label="زمان پیش‌فرض (دقیقه)"
            placeholder="۱۵"
            value={form.durationMinutes}
            onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) || 15 }))}
          />
          <Input
            type="number"
            min={1}
            label="تعداد سوالات"
            placeholder="۱۰"
            value={form.questionCount}
            onChange={(e) => setForm((f) => ({ ...f, questionCount: Number(e.target.value) || 1 }))}
          />
          <select
            className={selectClass}
            value={form.major}
            onChange={(e) => setForm((f) => ({ ...f, major: e.target.value as MajorTab }))}
          >
            <option value="تجربی">تجربی</option>
            <option value="ریاضی">ریاضی</option>
            <option value="انسانی">انسانی</option>
          </select>
          {majorFieldMismatch ? (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              بر اساس عنوان/درس، رشتهٔ پیشنهادی «{inferredMajor}» است؛ شما «{form.major}» انتخاب کرده‌اید.
            </p>
          ) : null}
          <AnswerKeyGrid
            questionCount={form.questionCount}
            value={form.answerKey}
            onChange={(answerKey) => {
              const fromKey = questionCountFromAnswerKeyJson(answerKey);
              setForm((f) => ({
                ...f,
                answerKey,
                questionCount: Math.max(f.questionCount, fromKey) || f.questionCount,
              }));
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-slate-700 flex items-center gap-2 cursor-pointer border border-dashed border-slate-300 rounded-lg px-3 py-2 max-w-full">
              <Upload size={16} />
              <span className="truncate max-w-[240px]" dir="rtl">
                {uploading
                  ? 'در حال آپلود...'
                  : form.originalFileName || form.fileName || 'مثلاً: زیست-فصل۴-سؤالات.pdf'}
              </span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadPdf(f);
                }}
              />
            </label>
            <label className="text-sm text-slate-700 flex items-center gap-2 cursor-pointer border border-dashed border-slate-300 rounded-lg px-3 py-2 max-w-full">
              <Upload size={16} />
              <span className="truncate max-w-[240px]" dir="rtl">
                {uploadingAnswer
                  ? 'در حال آپلود...'
                  : form.answerOriginalFileName || form.answerPdfName || 'مثلاً: زیست-فصل۴-پاسخ.pdf (اختیاری)'}
              </span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadAnswerPdf(f);
                }}
              />
            </label>
            <Button size="sm" onClick={addPack} disabled={!form.grade || !form.lesson}>
              ذخیره بسته
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setShowForm(false);
                setForm(emptyForm);
              }}
            >
              انصراف
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <div className="flex flex-col sm:flex-row gap-2 mb-4 sm:items-center">
          <label className="flex items-center gap-2 text-xs text-slate-600 shrink-0 order-2 sm:order-1">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-slate-300"
            />
            نمایش بایگانی‌شده‌ها
          </label>
          <div className="relative flex-1 order-1 sm:order-2">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              className="w-full h-10 rounded-lg border border-slate-300 pr-10 px-3 text-sm"
              placeholder="جستجو..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        {filtered.length > 0 ? (
          <div className="max-w-full overflow-x-auto overscroll-x-contain">
            <Table columns={columns} data={filtered} />
          </div>
        ) : null}
      </Card>
    </div>
  );
}
