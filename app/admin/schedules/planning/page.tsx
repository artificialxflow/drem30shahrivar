'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card, Button, Input } from '@/components/UIComponents';
import { IranDateTimeField } from '@/components/forms/IranDateTimeField';
import { defaultIsoTehranNow, defaultIsoTehranPlusHours } from '@/lib/datetime/iran';
import type { CurriculumTreeNode } from '@/lib/curriculum/buildTree';
import { MajorAudienceSelect } from '@/components/admin/MajorAudienceSelect';

type AdminOption = { id: string; name: string | null; phone: string };
type ExamOption = { id: string; title: string };
type StudentRow = { id: string; name: string | null; phone: string; gradeKey?: string | null; major?: string | null };

const selectClass =
  'w-full h-10 rounded-lg border border-slate-300 px-3 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30';

function chaptersForGrade(tree: CurriculumTreeNode[], gradeTitle: string) {
  const gradeNode = tree.find((n) => n.type === 'grade' && n.title === gradeTitle);
  if (!gradeNode) return [];
  const rows: { id: string; title: string }[] = [];
  for (const sub of gradeNode.children.filter((c) => c.type === 'subject')) {
    for (const ch of sub.children.filter((c) => c.type === 'chapter')) {
      rows.push({ id: ch.id, title: `${sub.title} — ${ch.title}` });
    }
  }
  return rows;
}

function PlanningForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const studentId = sp.get('studentId') || '';
  const [major, setMajor] = useState('تجربی');
  const [gradeKey, setGradeKey] = useState('');
  const [startAt, setStartAt] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [examIds, setExamIds] = useState<Set<string>>(new Set());
  const [examExtraNote, setExamExtraNote] = useState('');
  const [advisorUserId, setAdvisorUserId] = useState('');
  const [teacherNotes, setTeacherNotes] = useState('');
  const [selectedTopicIds, setSelectedTopicIds] = useState<Set<string>>(new Set());
  const [customTopicsText, setCustomTopicsText] = useState('');

  const [grades, setGrades] = useState<CurriculumTreeNode[]>([]);
  const [tree, setTree] = useState<CurriculumTreeNode[]>([]);
  const [admins, setAdmins] = useState<AdminOption[]>([]);
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [student, setStudent] = useState<StudentRow | null>(null);

  useEffect(() => {
    setStartAt(defaultIsoTehranNow());
    setDueAt(defaultIsoTehranPlusHours(24 * 14));
  }, []);

  const loadMeta = useCallback(async () => {
    const [curRes, adminRes, examRes, stuRes] = await Promise.all([
      fetch('/api/admin/curriculum').then((r) => r.json()).catch(() => ({ tree: [] })),
      fetch('/api/admin/users?role=admin&limit=200').then((r) => r.json()).catch(() => ({ users: [] })),
      fetch('/api/admin/exams').then((r) => r.json()).catch(() => ({ exams: [] })),
      fetch('/api/admin/schedules?view=students').then((r) => r.json()).catch(() => ({ students: [] })),
    ]);
    const t: CurriculumTreeNode[] = curRes.tree || [];
    setTree(t);
    setGrades(t.filter((n) => n.type === 'grade'));
    setAdmins(adminRes.users || []);
    setExams((examRes.exams || []).map((e: { id: string; title: string }) => ({ id: e.id, title: e.title })));
    const students: StudentRow[] = stuRes.students || [];
  const row = students.find((s) => s.id === studentId) ?? null;
    setStudent(row);
    if (row?.major) setMajor(row.major);
    if (row?.gradeKey) setGradeKey(row.gradeKey);
  }, [studentId]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const chapterOptions = useMemo(
    () => (gradeKey ? chaptersForGrade(tree, gradeKey) : []),
    [tree, gradeKey],
  );

  const toggleTopic = (id: string) => {
    setSelectedTopicIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleExam = (id: string) => {
    setExamIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const save = async () => {
    if (!studentId) {
      window.alert('studentId در URL نیست');
      return;
    }
    if (!gradeKey) {
      window.alert('پایه را از لیست انتخاب کنید');
      return;
    }
    const selectedTopics = chapterOptions
      .filter((c) => selectedTopicIds.has(c.id))
      .map((c) => ({ title: c.title, curriculumItemId: c.id }));
    const customLines = customTopicsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((title) => ({ title, curriculumItemId: null as string | null }));
    const topics = [...selectedTopics, ...customLines];
    const examTitles = exams.filter((e) => examIds.has(e.id)).map((e) => e.title);
    const examNotesParts = [
      examTitles.length ? `آزمون‌ها: ${examTitles.join('؛ ')}` : '',
      examExtraNote.trim(),
    ].filter(Boolean);

    const res = await fetch('/api/admin/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId,
        major,
        gradeKey,
        startAt,
        dueAt,
        topics,
        examNotes: examNotesParts.join('\n') || undefined,
        advisorUserId: advisorUserId || undefined,
        teacherNotes: teacherNotes.trim() || undefined,
      }),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      window.alert(e.error || 'خطا');
      return;
    }
    router.push('/admin/schedules');
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto px-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">برنامه‌ریزی دانش‌آموز</h1>
        {student ? (
          <p className="text-sm text-slate-500 mt-1">
            {student.name || student.phone}
            {student.gradeKey ? ` · پایه ${student.gradeKey}` : ''}
          </p>
        ) : null}
      </div>
      <Card className="space-y-4">
        <MajorAudienceSelect label="رشته" value={major} onChange={setMajor} allowCustom={false} />
        <div>
          <label className="text-xs text-slate-500 mb-1 block">پایه</label>
          <select
            className={selectClass}
            value={gradeKey}
            onChange={(e) => {
              setGradeKey(e.target.value);
              setSelectedTopicIds(new Set());
            }}
          >
            <option value="">انتخاب پایه</option>
            {grades.map((g) => (
              <option key={g.id} value={g.title}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
        <IranDateTimeField
          label="تاریخ شروع"
          value={startAt}
          onChange={setStartAt}
          placeholder="مثلاً اول هفته مطالعه"
        />
        <IranDateTimeField
          label="موعد تحویل"
          value={dueAt}
          onChange={setDueAt}
          placeholder="مثلاً پایان هفته یا قبل از آزمون"
        />
        <div className="flex gap-2 flex-wrap">
          <Button type="button" size="sm" variant="outline" onClick={() => setStartAt(defaultIsoTehranPlusHours(-24 * 7))}>
            هفته قبل
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setStartAt(defaultIsoTehranPlusHours(24 * 7))}>
            هفته بعد
          </Button>
        </div>

        <div>
          <label className="text-xs text-slate-500 mb-1 block">معلم / مشاور مسئول</label>
          <select
            className={selectClass}
            value={advisorUserId}
            onChange={(e) => setAdvisorUserId(e.target.value)}
          >
            <option value="">انتخاب از کاربران مدیر</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name || a.phone}
              </option>
            ))}
          </select>
        </div>
        <Input
          label="یادداشت تکمیلی معلم"
          value={teacherNotes}
          onChange={(e) => setTeacherNotes(e.target.value)}
          placeholder="مثلاً: تمرکز روی فصل ۳ شیمی"
        />

        <div>
          <label className="text-xs text-slate-500 mb-2 block">آزمون‌های مرتبط</label>
          <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
            {exams.length === 0 ? (
              <p className="text-sm text-slate-500 p-3 text-center">آزمونی در مرکز آزمون ثبت نشده</p>
            ) : (
              exams.map((ex) => (
                <label key={ex.id} className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={examIds.has(ex.id)}
                    onChange={() => toggleExam(ex.id)}
                    className="rounded border-slate-300"
                  />
                  <span>{ex.title}</span>
                </label>
              ))
            )}
          </div>
          <Input
            className="mt-2"
            label="یادداشت آزمون (اختیاری)"
            value={examExtraNote}
            onChange={(e) => setExamExtraNote(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs text-slate-500 mb-2 block">مباحث از دروس</label>
          {gradeKey && chapterOptions.length === 0 ? (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              برای این پایه فصل در مدیریت دروس تعریف نشده — خطوط دستی پایین را پر کنید.
            </p>
          ) : null}
          <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 mb-2">
            {chapterOptions.map((c) => (
              <label key={c.id} className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={selectedTopicIds.has(c.id)}
                  onChange={() => toggleTopic(c.id)}
                  className="rounded border-slate-300"
                />
                <span>{c.title}</span>
              </label>
            ))}
          </div>
          <textarea
            className="w-full border rounded-lg p-3 text-sm min-h-[80px]"
            placeholder="تکالیف دستی — هر خط یک مورد"
            value={customTopicsText}
            onChange={(e) => setCustomTopicsText(e.target.value)}
          />
        </div>

        <Button className="w-full min-h-11" onClick={save}>
          ذخیره برنامه
        </Button>
      </Card>
    </div>
  );
}

export default function PlanningPage() {
  return (
    <Suspense fallback={<p className="text-slate-500 p-8">در حال بارگذاری...</p>}>
      <PlanningForm />
    </Suspense>
  );
}
