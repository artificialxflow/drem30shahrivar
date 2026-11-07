'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card, Button, Input } from '@/components/UIComponents';
import { JalaliDateTimeInput } from '@/components/forms/JalaliDateTimeInput';
import { defaultDatetimeLocalNow, defaultDatetimeLocalPlusHours } from '@/lib/datetime/jalali';

function PlanningForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const studentId = sp.get('studentId') || '';
  const [major, setMajor] = useState('تجربی');
  const [gradeKey, setGradeKey] = useState('دهم');
  const [startAt, setStartAt] = useState(defaultDatetimeLocalNow());
  const [dueAt, setDueAt] = useState(defaultDatetimeLocalPlusHours(24 * 14));
  const [topicsText, setTopicsText] = useState('');
  const [examNotes, setExamNotes] = useState('');
  const [teacherNotes, setTeacherNotes] = useState('');

  const save = async () => {
    if (!studentId) {
      window.alert('studentId در URL نیست');
      return;
    }
    const res = await fetch('/api/admin/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId,
        major,
        gradeKey,
        startAt,
        dueAt,
        topicsText,
        examNotes: examNotes.trim() || undefined,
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
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900">برنامه‌ریزی دانش‌آموز</h1>
      <Card className="space-y-4">
        <div>
          <label className="text-xs text-slate-500">رشته</label>
          <select className="w-full border rounded-lg h-10 px-3" value={major} onChange={(e) => setMajor(e.target.value)}>
            <option>تجربی</option>
            <option>ریاضی</option>
            <option>انسانی</option>
          </select>
        </div>
        <Input label="پایه" value={gradeKey} onChange={(e) => setGradeKey(e.target.value)} />
        <JalaliDateTimeInput label="تاریخ شروع" value={startAt} onChange={setStartAt} />
        <JalaliDateTimeInput label="موعد تحویل" value={dueAt} onChange={setDueAt} />
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setStartAt(defaultDatetimeLocalPlusHours(-24 * 7))}>
            هفته قبل
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setStartAt(defaultDatetimeLocalPlusHours(24 * 7))}>
            هفته بعد
          </Button>
        </div>
        <Input label="آزمون‌ها / یادداشت" value={examNotes} onChange={(e) => setExamNotes(e.target.value)} />
        <Input label="معلم / مشاور" value={teacherNotes} onChange={(e) => setTeacherNotes(e.target.value)} />
        <textarea
          className="w-full border rounded-lg p-3 text-sm min-h-[100px]"
          placeholder="مباحث انتخاب‌شده — هر خط یک تکلیف"
          value={topicsText}
          onChange={(e) => setTopicsText(e.target.value)}
        />
        <Button className="w-full" onClick={save}>ذخیره برنامه</Button>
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
