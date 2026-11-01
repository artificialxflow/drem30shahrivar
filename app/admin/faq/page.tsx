'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button } from '@/components/UIComponents';
import { HelpCircle } from 'lucide-react';

type FaqItem = {
  id: string;
  question: string;
  answer: string;
  scope: string;
  published: boolean;
};

export default function AdminFaqPage() {
  const [items, setItems] = useState<FaqItem[]>([]);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  const load = async () => {
    const d = await fetch('/api/admin/faq').then((r) => r.json());
    setItems(d.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    const res = await fetch('/api/admin/faq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, answer, published: true }),
    });
    if (res.ok) {
      setQuestion('');
      setAnswer('');
      load();
    }
  };

  const remove = async (id: string) => {
    await fetch(`/api/admin/faq/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="max-w-3xl space-y-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="text-primary" />
          <h1 className="text-2xl font-bold">FAQ (RAG)</h1>
        </div>
        <Card>
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm mb-2"
            placeholder="سؤال"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <textarea
            className="w-full border rounded-lg px-3 py-2 text-sm mb-3 min-h-[80px]"
            placeholder="پاسخ"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <Button onClick={add} disabled={!question.trim() || !answer.trim()}>
            افزودن و embed
          </Button>
        </Card>
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <p className="font-medium text-slate-900">{item.question}</p>
              <p className="text-sm text-slate-600 mt-1">{item.answer}</p>
              <Button variant="outline" className="mt-2" onClick={() => remove(item.id)}>
                حذف
              </Button>
            </Card>
          ))}
        </div>
    </div>
  );
}
