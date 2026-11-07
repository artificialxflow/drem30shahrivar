'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Button, Input } from '@/components/UIComponents';
import { Plus, Trash2, Save } from 'lucide-react';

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
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDuration, setDraftDuration] = useState(1);
  const [newItemName, setNewItemName] = useState('');
  const [bulkItems, setBulkItems] = useState('');

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/books').then((r) => r.json()).catch(() => ({ books: [] }));
    setBooks(d.books || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!openId) return;
    const b = books.find((x) => x.id === openId);
    if (b) {
      setDraftTitle(b.title);
      setDraftDuration(b.defaultDurationHours);
    }
  }, [openId, books]);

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
    if (openId === id) setOpenId(null);
    await load();
  };

  const saveBookMeta = async (id: string) => {
    await fetch(`/api/admin/books/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: draftTitle, defaultDurationHours: draftDuration }),
    });
    await load();
  };

  const addBulkItems = async (bookId: string) => {
    const lines = bulkItems.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    await fetch(`/api/admin/books/${bookId}/items/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines }),
    });
    setBulkItems('');
    await load();
  };

  const removeItem = async (bookId: string, itemId: string) => {
    await fetch(`/api/admin/books/${bookId}/items/${itemId}`, { method: 'DELETE' });
    await load();
  };

  const addItem = async (bookId: string, isSeparator: boolean) => {
    const name = newItemName.trim();
    if (!isSeparator && !name) return;
    await fetch(`/api/admin/books/${bookId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, isSeparator, durationHours: draftDuration }),
    });
    setNewItemName('');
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
              <button
                type="button"
                onClick={() => setOpenId(openId === b.id ? null : b.id)}
                className="font-bold text-slate-800 flex-1 text-right"
              >
                {b.title}
              </button>
              <span className="text-xs text-slate-500">زمان پیش‌فرض: {b.defaultDurationHours}h</span>
              <Button size="sm" variant="outline" icon={<Trash2 size={14} />} onClick={() => removeBook(b.id)} />
            </div>
            {openId === b.id && (
              <div className="border-t border-slate-100 mt-4 pt-4 space-y-4">
                <div className="grid sm:grid-cols-3 gap-3 items-end">
                  <Input label="عنوان کتاب" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} />
                  <Input
                    type="number"
                    label="زمان پیش‌فرض (ساعت)"
                    value={draftDuration}
                    onChange={(e) => setDraftDuration(Number(e.target.value) || 1)}
                  />
                  <Button icon={<Save size={16} />} onClick={() => saveBookMeta(b.id)}>ذخیره تغییرات</Button>
                </div>
                <div className="flex flex-wrap gap-2 items-end">
                  <Input
                    className="flex-1 min-w-[160px]"
                    placeholder="نام مورد جدید"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                  />
                  <Button size="sm" variant="outline" onClick={() => addItem(b.id, false)} icon={<Plus size={14} />}>
                    مورد جدید +
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => addItem(b.id, true)}>
                    جداکننده +
                  </Button>
                </div>
                <textarea
                  className="w-full border rounded-lg p-2 text-sm min-h-[60px]"
                  placeholder="افزودن گروهی به این کتاب (هر خط یک مورد، _ جداکننده)"
                  value={bulkItems}
                  onChange={(e) => setBulkItems(e.target.value)}
                />
                <Button size="sm" variant="outline" onClick={() => addBulkItems(b.id)}>افزودن گروهی</Button>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-slate-500 text-xs">
                      <th className="text-right py-1">نام</th>
                      <th>زمان (ساعت)</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {b.items.map((it) => (
                      <tr key={it.id} className="border-t border-slate-50">
                        <td className="py-2">{it.isSeparator ? '— جداکننده —' : it.name}</td>
                        <td className="py-2 text-center">{it.durationHours}</td>
                        <td className="py-2 text-left">
                          <button type="button" className="text-error text-xs" onClick={() => removeItem(b.id, it.id)}>
                            حذف
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        ))}
        {books.length === 0 && <p className="text-center text-slate-500 py-8">کتابی ثبت نشده.</p>}
      </div>
    </div>
  );
}
