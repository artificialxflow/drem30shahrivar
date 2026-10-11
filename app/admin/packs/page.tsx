'use client';

import { Card, Tabs, Table, Badge, Button, Column, Input } from '@/components/UIComponents';
import { Search, Plus, Upload } from 'lucide-react';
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
  fileName?: string | null;
};

const emptyForm = { title: '', grade: '', lesson: '', packages: 1, booklets: 1, coefficient: 1, fileName: '' as string | null };

export default function QuestionPacksPage() {
  const [packs, setPacks] = useState<PackRow[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/packs').then((r) => r.json()).catch(() => ({ packs: [] }));
    setPacks(d.packs || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const uploadPdf = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/packs/upload', { method: 'POST', body: fd });
    const data = await res.json();
    setUploading(false);
    if (res.ok && data.fileName) {
      setForm((f) => ({ ...f, fileName: data.fileName }));
    }
  };

  const addPack = async () => {
    const { title, grade, lesson } = form;
    if (!title.trim() || !grade.trim() || !lesson.trim()) return;
    await fetch('/api/admin/packs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title.trim(),
        grade: grade.trim(),
        lesson: lesson.trim(),
        packages: form.packages,
        booklets: form.booklets,
        coefficient: form.coefficient,
        fileName: form.fileName || null,
      }),
    });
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
      body: JSON.stringify({ fileName: data.fileName }),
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
      header: 'PDF',
      accessor: (row) => (
        <div className="flex flex-col gap-1 items-start">
          {row.fileName ? <span className="text-[10px] text-slate-500 max-w-[120px] truncate">{row.fileName}</span> : <span className="text-xs text-slate-400">—</span>}
          <label className="text-xs text-primary cursor-pointer flex items-center gap-1">
            <Upload size={12} />
            {row.fileName ? 'تعویض' : 'آپلود'}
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
          <p className="text-slate-500 text-sm mt-1">مدیریت بسته‌ها و فایل PDF</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={() => setShowForm((v) => !v)}>بسته جدید</Button>
      </div>

      {showForm && (
        <Card className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input placeholder="عنوان بسته" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            <Input placeholder="پایه" value={form.grade} onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))} />
            <Input placeholder="درس" value={form.lesson} onChange={(e) => setForm((f) => ({ ...f, lesson: e.target.value }))} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-slate-700 flex items-center gap-2 cursor-pointer border border-dashed border-slate-300 rounded-lg px-3 py-2">
              <Upload size={16} />
              {uploading ? 'در حال آپلود...' : form.fileName ? form.fileName : 'انتخاب PDF بسته'}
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
            <Button size="sm" onClick={addPack}>ذخیره بسته</Button>
            <Button size="sm" variant="ghost" onClick={() => { setShowForm(false); setForm(emptyForm); }}>انصراف</Button>
          </div>
        </Card>
      )}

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
