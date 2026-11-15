'use client';

import React, { useEffect, useState } from 'react';
import { Card, Button } from '@/components/UIComponents';
import { Sparkles, Trash2 } from 'lucide-react';

type PublicSettings = {
  defaultProvider: string;
  aiEnabled: boolean;
  ragEnabled: boolean;
  gapgptBaseUrl?: string;
  gapgptChatModel?: string;
  gapgptEmbeddingModel?: string;
  googleChatModel?: string;
  hasGapGptKey: boolean;
  hasGoogleKey: boolean;
  gapGptKeyMask: string | null;
  googleKeyMask: string | null;
  activeProvider: string;
  configSource: string;
};

export default function AdminAiSettingsPage() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gapKey, setGapKey] = useState('');
  const [googleKey, setGoogleKey] = useState('');
  const [form, setForm] = useState({
    defaultProvider: 'gapgpt',
    aiEnabled: true,
    ragEnabled: false,
    gapgptBaseUrl: 'https://api.gapgpt.app/v1',
    gapgptChatModel: 'gpt-4o',
    gapgptEmbeddingModel: 'text-embedding-3-small',
    googleChatModel: 'gemini-2.0-flash',
  });

  const load = async () => {
    setLoading(true);
    const res = await fetch('/api/admin/settings/ai');
    const data = await res.json();
    if (data.settings) {
      setSettings(data.settings);
      setForm({
        defaultProvider: data.settings.defaultProvider || 'gapgpt',
        aiEnabled: data.settings.aiEnabled !== false,
        ragEnabled: Boolean(data.settings.ragEnabled),
        gapgptBaseUrl: data.settings.gapgptBaseUrl || 'https://api.gapgpt.app/v1',
        gapgptChatModel: data.settings.gapgptChatModel || 'gpt-4o',
        gapgptEmbeddingModel: data.settings.gapgptEmbeddingModel || 'text-embedding-3-small',
        googleChatModel: data.settings.googleChatModel || 'gemini-2.0-flash',
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (extra: Record<string, unknown> = {}) => {
    setSaving(true);
    const body: Record<string, unknown> = {
      ...form,
      ...extra,
    };
    if (gapKey.trim()) body.gapgptApiKey = gapKey.trim();
    if (googleKey.trim()) body.googleApiKey = googleKey.trim();
    const res = await fetch('/api/admin/settings/ai', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (res.ok) {
      setGapKey('');
      setGoogleKey('');
      await load();
    } else {
      const err = await res.json().catch(() => ({}));
      window.alert(err.error || 'خطا در ذخیره');
    }
  };

  const testConnection = async () => {
    const res = await fetch('/api/admin/settings/ai/test', { method: 'POST' });
    const data = await res.json();
    if (res.ok) window.alert(`اتصال OK — ${data.provider}\n${data.sample}`);
    else window.alert(data.error || 'خطا');
  };

  const providerChoiceLocked = settings?.configSource === 'env';

  return (
    <div className="max-w-3xl space-y-6">
        <div className="flex items-center gap-2">
          <Sparkles className="text-primary" />
          <h1 className="text-2xl font-bold text-slate-900">تنظیمات هوش مصنوعی</h1>
        </div>
        {loading ? (
          <p className="text-slate-500">در حال بارگذاری…</p>
        ) : (
          <>
            {settings && (
              <div className="space-y-2">
                <p className="text-sm text-slate-600">
                  Provider فعال: <strong>{settings.activeProvider}</strong> — منبع:{' '}
                  {settings.configSource} — GapGPT:{' '}
                  {settings.hasGapGptKey ? 'کلید تنظیم‌شده' : 'تنظیم نشده'} — Google:{' '}
                  {settings.hasGoogleKey ? 'کلید تنظیم‌شده' : 'تنظیم نشده'}
                </p>
                {settings.activeProvider !== settings.defaultProvider ? (
                  <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Provider فعال (<strong>{settings.activeProvider}</strong>) با پیش‌فرض ذخیره‌شده (
                    <strong>{settings.defaultProvider}</strong>) فرق دارد — معمولاً به‌خاطر نبود کلید یا
                    اولویت env است.
                  </p>
                ) : null}
                {form.defaultProvider === 'google' && !settings.hasGoogleKey ? (
                  <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    پیش‌فرض Google است اما کلید Google تنظیم نشده؛ در عمل از GapGPT یا «بدون AI» استفاده می‌شود.
                  </p>
                ) : null}
              </div>
            )}
            <Card>
              <div className="space-y-4">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.aiEnabled}
                    onChange={(e) => setForm({ ...form, aiEnabled: e.target.checked })}
                  />
                  فعال‌سازی AI
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.ragEnabled}
                    onChange={(e) => setForm({ ...form, ragEnabled: e.target.checked })}
                  />
                  RAG (نیاز به GapGPT + pgvector)
                </label>
                <div>
                  <p className="text-sm font-medium mb-2">Provider پیش‌فرض</p>
                  {providerChoiceLocked ? (
                    <p className="text-xs text-slate-600 mb-2">
                      منبع پیکربندی فقط <strong>env</strong> است؛ تغییر Provider از UI ذخیره نمی‌شود مگر تنظیمات DB
                      فعال باشد.
                    </p>
                  ) : null}
                  <label className={`ml-4 text-sm ${providerChoiceLocked ? 'opacity-50' : ''}`}>
                    <input
                      type="radio"
                      name="provider"
                      disabled={providerChoiceLocked}
                      checked={form.defaultProvider === 'gapgpt'}
                      onChange={() => setForm({ ...form, defaultProvider: 'gapgpt' })}
                    />{' '}
                    GapGPT
                  </label>
                  <label className={`ml-4 text-sm ${providerChoiceLocked ? 'opacity-50' : ''}`}>
                    <input
                      type="radio"
                      name="provider"
                      disabled={providerChoiceLocked}
                      checked={form.defaultProvider === 'google'}
                      onChange={() => setForm({ ...form, defaultProvider: 'google' })}
                    />{' '}
                    Google GenAI
                  </label>
                </div>
              </div>
            </Card>
            <Card>
              <h2 className="font-bold mb-3">GapGPT</h2>
              <div className="grid gap-3">
                <input
                  type="password"
                  autoComplete="off"
                  className="border rounded-lg px-3 py-2 text-sm w-full"
                  placeholder="کلید جدید (خالی = بدون تغییر)"
                  value={gapKey}
                  onChange={(e) => setGapKey(e.target.value)}
                />
                {settings?.gapGptKeyMask ? (
                  <p className="text-xs text-slate-500">کلید فعلی: {settings.gapGptKeyMask} (فقط نمایش پوشانده)</p>
                ) : null}
                <input
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={form.gapgptBaseUrl}
                  onChange={(e) => setForm({ ...form, gapgptBaseUrl: e.target.value })}
                  placeholder="Base URL"
                />
                <input
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={form.gapgptChatModel}
                  onChange={(e) => setForm({ ...form, gapgptChatModel: e.target.value })}
                  placeholder="Chat model"
                />
                <input
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={form.gapgptEmbeddingModel}
                  onChange={(e) => setForm({ ...form, gapgptEmbeddingModel: e.target.value })}
                  placeholder="Embedding model"
                />
                <Button
                  variant="outline"
                  icon={<Trash2 size={16} />}
                  onClick={() => save({ clearGapGptKey: true })}
                >
                  حذف کلید GapGPT
                </Button>
              </div>
            </Card>
            <Card>
              <h2 className="font-bold mb-3">Google GenAI</h2>
              <input
                type="password"
                autoComplete="off"
                className="border rounded-lg px-3 py-2 text-sm w-full mb-3"
                placeholder="کلید Google (خالی = بدون تغییر)"
                value={googleKey}
                onChange={(e) => setGoogleKey(e.target.value)}
              />
              {settings?.googleKeyMask ? (
                <p className="text-xs text-slate-500 mb-3">کلید فعلی: {settings.googleKeyMask}</p>
              ) : null}
              <input
                className="border rounded-lg px-3 py-2 text-sm w-full mb-3"
                value={form.googleChatModel}
                onChange={(e) => setForm({ ...form, googleChatModel: e.target.value })}
              />
              <Button variant="outline" icon={<Trash2 size={16} />} onClick={() => save({ clearGoogleKey: true })}>
                حذف کلید Google
              </Button>
            </Card>
            <div className="flex gap-3">
              <Button onClick={() => save()} disabled={saving}>
                ذخیره تنظیمات
              </Button>
              <Button variant="outline" onClick={testConnection}>
                تست اتصال
              </Button>
            </div>
          </>
        )}
    </div>
  );
}
