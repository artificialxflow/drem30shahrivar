'use client';

import { Card, Button, Input } from '@/components/UIComponents';
import { Trash2, Edit3, Plus } from 'lucide-react';
import React, { useState } from 'react';

type Message = { id: number; text: string };

const seedMessages: Message[] = [
  { id: 1, text: 'چرا این قدر عقیقی؟ بخونی یا نخونی پر رکوردی؟' },
  { id: 2, text: 'پیام نمونه دوم برای اطلاع‌رسانی سریع به دانش‌آموزان.' },
];

export default function QuickMessagesPage() {
  const [messages, setMessages] = useState<Message[]>(seedMessages);
  const [draft, setDraft] = useState('');

  const addMessage = () => {
    if (!draft.trim()) return;
    setMessages((prev) => [...prev, { id: Date.now(), text: draft }]);
    setDraft('');
  };

  const removeMessage = (id: number) => setMessages((prev) => prev.filter((m) => m.id !== id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">پیام‌های سریع</h1>
          <p className="text-slate-500 text-sm mt-1">افزودن، ویرایش و حذف پیام‌های آماده</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={addMessage}>افزودن پیام جدید</Button>
      </div>

      <Card>
        <div className="flex gap-2 mb-4">
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="متن پیام را بنویسید..." />
        </div>
        <div className="space-y-4">
          {messages.map((msg, idx) => (
            <div key={msg.id} className="border border-slate-100 rounded-xl p-4 bg-slate-50">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-slate-500">پیام {idx + 1}</div>
                <div className="flex gap-2 text-slate-400">
                  <button aria-label="ویرایش"><Edit3 size={16} /></button>
                  <button aria-label="حذف" onClick={() => removeMessage(msg.id)}><Trash2 size={16} /></button>
                </div>
              </div>
              <p className="text-sm text-slate-800 leading-7">{msg.text}</p>
            </div>
          ))}
        </div>
        <div className="flex justify-between items-center text-xs text-slate-500 mt-3">
          <span>پیجینیشن نمونه</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">قبلی</Button>
            <Button size="sm" variant="outline">بعدی</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

