'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Button, Input } from '@/components/UIComponents';
import { Plus, Trash2 } from 'lucide-react';

type BookItem = {
  id: string;
  name: string;
  durationHours: number;
  isSeparator: boolean;
};

type BookRow = {
  id: string;
  title: string;
  defaultDurationHours: number;
  items: BookItem[];
};

export default function BooksPage() {
  const [books, setBooks] = useState<BookRow[]>([]);
  const [title, setTitle] = useState('');
  const [bulk, setBulk] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/books').then((r) => r.json()).catch(() => ({ books: [] }));
    setBooks(d.books || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addBook = async () => {
    const t = title.trim();
    if (!t) return;
    const bulkLines = bulk.split('\n');
    await fetch('/api/admin/books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: t, bulkLines }),
    });
    setTitle('');
    setBulk('');
    await load();
  };

  const removeBook = async (id: string) => {
    if (!window.confirm('حذف کتاب؟')) return;
    await fetch(`/api/admin/books/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">مدیریت کتاب‌ها</h1>
          <p className="text-slate-500 text-sm mt-1">کتاب و برنامه مطالعه (emami parity)</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={addBook}>کتاب جدید</Button>
      </div>

      <Card className="space-y-3">
        <Input placeholder="نام کتاب" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea
          className="w-full border rounded-lg p-3 text-sm min-h-[80px]"
          placeholder="ورود گروهی — هر خط یک مورد. خط با _ جداکننده"
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
        />
      </Card>

      <div className="space-y-3">
        {books.map((b) => (
          <Card key={b.id} className="overflow-hidden">
            <div className="flex items-center gap-3 flex-wrap">
              <button type="button" onClick={() => setOpenId(openId === b.id ? null : b.id)} className="font-bold text-slate-800 flex-1 text-right">
                {b.title}
              </button>
              <span className="text-xs text-slate-500">زمان پیش‌فرض: {b.defaultDurationHours}</span>
              <Button size="sm" variant="outline" icon={<Trash2 size={14} />} onClick={() => removeBook(b.id)} />
            </div>
            {openId === b.id && (
              <table className="w-full text-sm mt-4 border-t pt-3">
                <thead>
                  <tr className="text-slate-500 text-xs">
                    <th className="text-right py-1">نام</th>
                    <th>زمان (ساعت)</th>
                  </tr>
                </thead>
                <tbody>
                  {b.items.map((it) => (
                    <tr key={it.id} className="border-t border-slate-50">
                      <td className="py-2">{it.isSeparator ? '— جداکننده —' : it.name}</td>
                      <td className="py-2 text-center">{it.durationHours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        ))}
        {books.length === 0 && <p className="text-center text-slate-500 py-8">کتابی ثبت نشده.</p>}
      </div>
    </div>
  );
}
