'use client';

import { Card, Button, Input } from '@/components/UIComponents';
import { Trash2, Edit3, Plus } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

type Message = { id: string; text: string };

export default function QuickMessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/messages').then((r) => r.json()).catch(() => ({ messages: [] }));
    setMessages(d.messages || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addMessage = async () => {
    if (!draft.trim()) return;
    await fetch('/api/admin/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: draft }),
    });
    setDraft('');
    await load();
  };

  const removeMessage = async (id: string) => {
    await fetch(`/api/admin/messages/${id}`, { method: 'DELETE' });
    await load();
  };

  const editMessage = async (id: string, current: string) => {
    const next = window.prompt('ویرایش پیام', current);
    if (!next || next === current) return;
    await fetch(`/api/admin/messages/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: next }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">پیام‌های سریع</h1>
          <p className="text-slate-500 text-sm mt-1">ذخیره در پایگاه داده</p>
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
                  <button type="button" aria-label="ویرایش" onClick={() => editMessage(msg.id, msg.text)}><Edit3 size={16} /></button>
                  <button type="button" aria-label="حذف" onClick={() => removeMessage(msg.id)}><Trash2 size={16} /></button>
                </div>
              </div>
              <p className="text-sm text-slate-800 leading-7">{msg.text}</p>
            </div>
          ))}
          {messages.length === 0 && <p className="text-sm text-slate-500 text-center py-4">پیامی ثبت نشده است.</p>}
        </div>
      </Card>
    </div>
  );
}
