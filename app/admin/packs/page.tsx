'use client';

import { Card, Tabs, Table, Badge, Button, Column } from '@/components/UIComponents';
import { Search, Plus } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

type PackRow = {
  id: string;
  grade: string;
  lesson: string;
  title: string;
  packages: number;
  booklets: number;
  coefficient: number;
  missingCount: number;
};

export default function QuestionPacksPage() {
  const [packs, setPacks] = useState<PackRow[]>([]);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/packs').then((r) => r.json()).catch(() => ({ packs: [] }));
    setPacks(d.packs || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addPack = async () => {
    const title = window.prompt('عنوان بسته');
    const grade = window.prompt('پایه');
    const lesson = window.prompt('درس');
    if (!title || !grade || !lesson) return;
    await fetch('/api/admin/packs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, grade, lesson, packages: 1, booklets: 1, coefficient: 1 }),
    });
    await load();
  };

  const filtered = packs.filter(
    (p) =>
      !search ||
      p.title.includes(search) ||
      p.lesson.includes(search) ||
      p.grade.includes(search),
  );

  const columns: Column<PackRow>[] = [
    { header: 'پایه', accessor: (row) => row.grade },
    { header: 'درس', accessor: (row) => row.lesson },
    { header: 'عنوان', accessor: (row) => row.title },
    { header: 'تعداد بسته', accessor: (row) => row.packages },
    { header: 'دفترچه', accessor: (row) => `#${row.booklets}` },
    { header: 'ضریب', accessor: (row) => row.coefficient },
    {
      header: 'وضعیت',
      accessor: (row) =>
        row.missingCount > 0 ? (
          <Badge variant="warning">ناقص {row.missingCount}</Badge>
        ) : (
          <Badge variant="success">کامل</Badge>
        ),
    },
    {
      header: 'حذف',
      accessor: (row) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={async () => {
            if (!window.confirm('حذف شود؟')) return;
            await fetch(`/api/admin/packs/${row.id}`, { method: 'DELETE' });
            await load();
          }}
        >
          حذف
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">بسته‌های سوال</h1>
          <p className="text-slate-500 text-sm mt-1">مدیریت بسته‌ها در پایگاه داده</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={addPack}>بسته جدید</Button>
      </div>

      <Card>
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              className="w-full h-10 rounded-lg border border-slate-300 pr-10 px-3 text-sm"
              placeholder="جستجو..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <Tabs tabs={[{ id: 'all', label: 'همه' }]} />
        <Table columns={columns} data={filtered} />
      </Card>
    </div>
  );
}
