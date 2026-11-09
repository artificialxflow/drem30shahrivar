'use client';

import { Card, Table, Badge, Button, Input } from '@/components/UIComponents';
import React, { useCallback, useEffect, useState } from 'react';

type LeaderRow = {
  id: string;
  rank: number;
  name: string;
  grade: string;
  major: string;
  avg: number;
  absence: number;
};

type LeaderboardApiRow = Omit<LeaderRow, 'id'> & { id?: string; studentId?: string };

export default function LeaderboardPage() {
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [nameFilter, setNameFilter] = useState('');
  const [major, setMajor] = useState('');
  const [gradeKey, setGradeKey] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [gradeOptions, setGradeOptions] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/admin/curriculum')
      .then((r) => r.json())
      .then((d) => {
        const grades = (d.tree || [])
          .filter((n: { type: string }) => n.type === 'grade')
          .map((n: { title: string }) => n.title);
        setGradeOptions(grades);
      })
      .catch(() => setGradeOptions([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (major) qs.set('major', major);
    if (gradeKey) qs.set('gradeKey', gradeKey);
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const d = await fetch(`/api/admin/leaderboard?${qs}`).then((r) => r.json()).catch(() => ({ rows: [] }));
    const raw = (d.rows || []) as LeaderboardApiRow[];
    setRows(
      raw.map((r) => ({
        ...r,
        id: r.id ?? r.studentId ?? `rank-${r.rank}`,
      })),
    );
    setLoading(false);
  }, [major, gradeKey, from, to]);

  const setMonthRange = (monthsAgo: number) => {
    const end = new Date();
    const start = new Date();
    start.setMonth(start.getMonth() - monthsAgo);
    setFrom(start.toISOString().slice(0, 10));
    setTo(end.toISOString().slice(0, 10));
  };

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    { header: 'رتبه', accessor: (r: LeaderRow) => r.rank },
    { header: 'نام دانش‌آموز', accessor: (r: LeaderRow) => r.name },
    { header: 'پایه', accessor: (r: LeaderRow) => r.grade },
    { header: 'امتیاز میانگین', accessor: (r: LeaderRow) => r.avg.toFixed(2) },
    { header: 'رکورد حضور', accessor: (r: LeaderRow) => r.absence },
  ];

  const filteredRows = nameFilter.trim()
    ? rows.filter((r) => r.name.includes(nameFilter.trim()))
    : rows;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">لیدربورد / جدول امتیازات</h1>
          <p className="text-slate-500 text-sm mt-1">بر اساس میانگین نمرات آزمون (کلاس + مرکز آزمون)</p>
        </div>
        <Button size="sm" variant="outline" onClick={load}>به‌روزرسانی</Button>
      </div>

      <Card>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-slate-600 mb-3">
          <Input
            placeholder="فیلتر نام (محلی)"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
          />
          <select className="h-10 border rounded-lg px-2 text-sm" value={major} onChange={(e) => setMajor(e.target.value)}>
            <option value="">همه رشته‌ها</option>
            <option value="تجربی">تجربی</option>
            <option value="ریاضی">ریاضی</option>
            <option value="انسانی">انسانی</option>
          </select>
          <select
            className="h-10 border rounded-lg px-2 text-sm w-full"
            value={gradeKey}
            onChange={(e) => setGradeKey(e.target.value)}
          >
            <option value="">همه پایه‌ها</option>
            {gradeOptions.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <Badge variant="info">
            {from && to ? `از ${from} تا ${to}` : 'بازه: همه زمان‌ها'}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2 items-end mb-4">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="max-w-[160px]" />
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="max-w-[160px]" />
          <Button size="sm" variant="ghost" onClick={() => setMonthRange(0)}>این ماه</Button>
          <Button size="sm" variant="ghost" onClick={() => setMonthRange(1)}>ماه قبل</Button>
          <Button size="sm" variant="ghost" onClick={() => setMonthRange(3)}>۳ ماه</Button>
          <Button size="sm" variant="outline" onClick={() => { setFrom(''); setTo(''); }}>پاک کردن بازه</Button>
        </div>
        {loading ? (
          <p className="text-center text-slate-500 py-8">در حال بارگذاری...</p>
        ) : (
          <Table columns={columns} data={filteredRows} />
        )}
      </Card>
    </div>
  );
}
