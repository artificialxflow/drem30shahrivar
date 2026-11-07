'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button } from '@/components/UIComponents';
import { MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';

export default function AdminAiCopilotPage() {
  const [message, setMessage] = useState('');
  const [context, setContext] = useState('');
  const [showContext, setShowContext] = useState(false);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiHealth, setAiHealth] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/ai/health')
      .then((r) => r.json())
      .then((d) => setAiHealth(d.activeProvider ?? null))
      .catch(() => setAiHealth(null));
  }, []);

  const send = async () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    setLoading(true);
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: trimmed, context: showContext ? context : undefined }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) setResult(data.result);
    else setResult(data.error || 'خطا');
  };

  return (
    <div className="max-w-3xl space-y-6">
        <div className="flex items-center gap-2 flex-wrap">
          <MessageSquare className="text-primary" />
          <h1 className="text-2xl font-bold">مشاور هوشمند (ادمین)</h1>
          {aiHealth ? (
            <span className="text-sm text-slate-500">· AI: {aiHealth}</span>
          ) : null}
        </div>
        <Card>
          <button
            type="button"
            className="flex items-center gap-2 text-xs text-slate-500 mb-2"
            onClick={() => setShowContext(!showContext)}
          >
            {showContext ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            زمینه اختیاری
          </button>
          {showContext && (
            <textarea
              className="w-full border rounded-lg p-3 text-sm min-h-[60px] mb-3"
              placeholder="خلاصه آزمون، نمرات، …"
              value={context}
              onChange={(e) => setContext(e.target.value)}
            />
          )}
          <input
            className="w-full border rounded-lg px-3 py-3 text-sm mb-3"
            placeholder="سؤال خود را بنویسید و Enter بزنید"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <Button onClick={send} disabled={loading || !message.trim()}>
            {loading ? 'در حال پردازش…' : 'ارسال'}
          </Button>
        </Card>
        {result && (
          <Card>
            <pre className="whitespace-pre-wrap text-sm text-slate-800">{result}</pre>
          </Card>
        )}
    </div>
  );
}
