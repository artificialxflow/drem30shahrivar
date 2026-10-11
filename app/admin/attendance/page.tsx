'use client';

import { Card, Badge, Button, Input } from '@/components/UIComponents';
import { CheckCircle2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

type AttRow = {
  studentId: string;
  name: string;
  status: 'recorded' | 'pending';
};

export default function AttendancePage() {
  const [rows, setRows] = useState<AttRow[]>([]);
  const [filter, setFilter] = useState('');

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/attendance').then((r) => r.json()).catch(() => ({ rows: [] }));
    setRows(d.rows || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markPresent = async (studentId: string) => {
    await fetch('/api/admin/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId }),
    });
    await load();
  };

  const visible = rows.filter((r) => !filter || r.name.includes(filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">مدیریت حضور و غیاب</h1>
          <p className="text-slate-500 text-sm mt-1">ثبت حضور روزانه (امروز)</p>
        </div>
        <Input placeholder="جستجوی دانش‌آموز..." className="max-w-xs" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((row) => (
            <div key={row.studentId} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between bg-slate-50">
              <div>
                <p className="font-bold text-slate-800 text-sm">{row.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<CheckCircle2 size={14} />}
                  disabled={row.status === 'recorded'}
                  onClick={() => markPresent(row.studentId)}
                >
                  ورود
                </Button>
                <Badge variant={row.status === 'recorded' ? 'success' : 'neutral'}>
                  {row.status === 'recorded' ? 'ثبت شده' : 'ثبت نشده'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
        {visible.length === 0 && <p className="text-sm text-slate-500 text-center py-6">دانش‌آموزی نیست.</p>}
      </Card>
    </div>
  );
}
