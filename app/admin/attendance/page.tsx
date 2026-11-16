'use client';

import { Card, Badge, Button, Input, Modal } from '@/components/UIComponents';
import { CheckCircle2, LogOut } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useSubmitLock } from '@/lib/hooks/useSubmitLock';

type AttRow = {
  studentId: string;
  name: string;
  status: 'recorded' | 'pending' | 'in' | 'out';
  checkInAt?: string | null;
  checkOutAt?: string | null;
};

type PendingAction =
  | { kind: 'check-in'; studentId: string; name: string }
  | { kind: 'check-out'; studentId: string; name: string }
  | { kind: 'visitor'; phone: string; name: string }
  | null;

export default function AttendancePage() {
  const [rows, setRows] = useState<AttRow[]>([]);
  const [filter, setFilter] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorName, setVisitorName] = useState('');
  const [pending, setPending] = useState<PendingAction>(null);
  const { submitting, run } = useSubmitLock();

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/attendance').then((r) => r.json()).catch(() => ({ rows: [] }));
    setRows(d.rows || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const performPending = async () => {
    if (!pending) return;
    await run(async () => {
      if (pending.kind === 'check-in') {
        await fetch('/api/admin/attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentId: pending.studentId,
            action: 'check-in',
            recordType: 'library_visit',
          }),
        });
      } else if (pending.kind === 'check-out') {
        await fetch('/api/admin/attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId: pending.studentId, action: 'check-out' }),
        });
      } else if (pending.kind === 'visitor') {
        await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: pending.phone,
            name: pending.name.trim() || 'مراجع',
            role: 'student',
            userKind: 'visitor',
          }),
        });
        setVisitorPhone('');
        setVisitorName('');
      }
      setPending(null);
      await load();
    });
  };

  const visible = rows.filter((r) => !filter || r.name.includes(filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">مدیریت حضور و غیاب</h1>
          <p className="text-slate-500 text-sm mt-1">ورود و خروج (مراقب / مدیر)</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Input placeholder="جستجوی نام..." className="max-w-xs" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const today = new Date().toISOString().slice(0, 10);
              window.open(`/api/admin/attendance/report?from=${today}&format=csv`, '_blank');
            }}
          >
            خروجی CSV امروز
          </Button>
        </div>
      </div>

      <Card className="grid md:grid-cols-3 gap-3">
        <Input placeholder="نام مراجع" value={visitorName} onChange={(e) => setVisitorName(e.target.value)} />
        <Input placeholder="موبایل ۱۱ رقمی" value={visitorPhone} onChange={(e) => setVisitorPhone(e.target.value)} />
        <Button
          disabled={submitting}
          onClick={() => {
            const phone = visitorPhone.trim();
            if (phone.length !== 11) {
              window.alert('شماره ۱۱ رقمی');
              return;
            }
            setPending({ kind: 'visitor', phone, name: visitorName });
          }}
        >
          ثبت مراجع
        </Button>
      </Card>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((row) => (
            <div key={row.studentId} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between bg-slate-50">
              <div>
                <p className="font-bold text-slate-800 text-sm">{row.name}</p>
                {row.checkInAt && (
                  <p className="text-xs text-slate-500">ورود: {new Date(row.checkInAt).toLocaleTimeString('fa-IR')}</p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<CheckCircle2 size={14} />}
                  disabled={row.status === 'in' || row.status === 'out' || submitting}
                  onClick={() => setPending({ kind: 'check-in', studentId: row.studentId, name: row.name })}
                >
                  ورود
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<LogOut size={14} />}
                  disabled={row.status !== 'in' || submitting}
                  onClick={() => setPending({ kind: 'check-out', studentId: row.studentId, name: row.name })}
                >
                  خروج
                </Button>
                <Badge variant={row.status === 'in' ? 'success' : row.status === 'out' ? 'info' : 'neutral'}>
                  {row.status === 'in' ? 'داخل' : row.status === 'out' ? 'خارج' : 'ثبت نشده'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
        {visible.length === 0 && <p className="text-sm text-slate-500 text-center py-6">فردی نیست.</p>}
      </Card>

      <Modal
        isOpen={Boolean(pending)}
        onClose={() => !submitting && setPending(null)}
        title="تأیید عملیات حضور"
      >
        {pending?.kind === 'check-in' ? (
          <p className="text-sm text-slate-700 mb-4">ثبت ورود برای «{pending.name}»؟</p>
        ) : null}
        {pending?.kind === 'check-out' ? (
          <p className="text-sm text-slate-700 mb-4">ثبت خروج برای «{pending.name}»؟</p>
        ) : null}
        {pending?.kind === 'visitor' ? (
          <ul className="text-sm text-slate-700 space-y-1 mb-4">
            <li>مراجع جدید: {pending.name || 'مراجع'}</li>
            <li>موبایل: {pending.phone}</li>
          </ul>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPending(null)} disabled={submitting}>
            انصراف
          </Button>
          <Button onClick={performPending} disabled={submitting}>
            {submitting ? 'در حال ثبت…' : 'تأیید و ثبت'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}