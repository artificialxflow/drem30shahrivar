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

  const load = useCallback(async () => {
    setLoading(true);
    const d = await fetch('/api/admin/leaderboard').then((r) => r.json()).catch(() => ({ rows: [] }));
    const raw = (d.rows || []) as LeaderboardApiRow[];
    setRows(
      raw.map((r) => ({
        ...r,
        id: r.id ?? r.studentId ?? `rank-${r.rank}`,
      })),
    );
    setLoading(false);
  }, []);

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
        <div className="grid md:grid-cols-3 gap-3 text-xs text-slate-600 mb-4">
          <Input
            placeholder="فیلتر نام (محلی)"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
          />
          <Badge variant="info">بازه: همه زمان‌ها</Badge>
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
