'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, Button, Input } from '@/components/UIComponents';

type StudentRow = { id: string; name: string | null; phone: string; gradeKey?: string | null };

export default function SchedulingPage() {
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [filter, setFilter] = useState('');

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/schedules?view=students').then((r) => r.json()).catch(() => ({ students: [] }));
    setRows(d.students || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = rows.filter((r) => {
    const q = filter.trim();
    if (!q) return true;
    return `${r.name || ''} ${r.phone}`.includes(q);
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">زمان‌بندی دانش‌آموزان</h1>
      <Card>
        <Input placeholder="جستجو..." value={filter} onChange={(e) => setFilter(e.target.value)} className="mb-4 max-w-sm" />
        <div className="divide-y divide-slate-100">
          {visible.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-3 gap-3">
              <span className="font-medium text-slate-800">
                {s.gradeKey ? `${s.gradeKey} — ` : ''}{s.name || s.phone}
              </span>
              <Link href={`/admin/schedules/planning?studentId=${s.id}`}>
                <Button size="sm">+ برنامه</Button>
              </Link>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
