'use client';

import { Card, Badge, Button, Input } from '@/components/UIComponents';
import { CheckCircle2, LogOut } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

type AttRow = {
  studentId: string;
  name: string;
  status: 'recorded' | 'pending' | 'in' | 'out';
  checkInAt?: string | null;
  checkOutAt?: string | null;
};

export default function AttendancePage() {
  const [rows, setRows] = useState<AttRow[]>([]);
  const [filter, setFilter] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorName, setVisitorName] = useState('');

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/attendance').then((r) => r.json()).catch(() => ({ rows: [] }));
    setRows(d.rows || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const checkIn = async (studentId: string) => {
    await fetch('/api/admin/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, action: 'check-in', recordType: 'library_visit' }),
    });
    await load();
  };

  const checkOut = async (studentId: string) => {
    await fetch('/api/admin/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, action: 'check-out' }),
    });
    await load();
  };

  const registerVisitor = async () => {
    const phone = visitorPhone.trim();
    if (phone.length !== 11) {
      window.alert('شماره ۱۱ رقمی');
      return;
    }
    await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone,
        name: visitorName.trim() || 'مراجع',
        role: 'student',
        userKind: 'visitor',
      }),
    }).catch(() => null);
    setVisitorPhone('');
    setVisitorName('');
    await load();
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
        <Button onClick={registerVisitor}>ثبت مراجع</Button>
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
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<CheckCircle2 size={14} />}
                  disabled={row.status === 'in' || row.status === 'out'}
                  onClick={() => checkIn(row.studentId)}
                >
                  ورود
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<LogOut size={14} />}
                  disabled={row.status !== 'in'}
                  onClick={() => checkOut(row.studentId)}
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
    </div>
  );
}
