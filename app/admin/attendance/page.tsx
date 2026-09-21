'use client';

import { Card, Badge, Button, Input } from '@/components/UIComponents';
import { CheckCircle2 } from 'lucide-react';

type AttRow = { id: number; name: string; grade: string; gender: 'male' | 'female'; status: 'recorded' | 'pending' };

const rows: AttRow[] = [
  { id: 1, name: 'آرمان ایازیان', grade: '۱۰', gender: 'male', status: 'pending' },
  { id: 2, name: 'امیر حسین عباس پور', grade: '۱۰', gender: 'male', status: 'pending' },
  { id: 3, name: 'امیرعلی کیانی', grade: '۱۰', gender: 'male', status: 'pending' },
  { id: 4, name: 'لیلیا غفاری', grade: '۱۰', gender: 'female', status: 'pending' },
];

export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">مدیریت حضور و غیاب</h1>
          <p className="text-slate-500 text-sm mt-1">ستون عملیات ورود و وضعیت آخرین ثبت</p>
        </div>
        <Input placeholder="جستجوی دانش‌آموز..." className="max-w-xs" />
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rows.map((row) => (
            <div key={row.id} className="p-4 border border-slate-100 rounded-xl flex items-center justify-between bg-slate-50">
              <div>
                <p className="font-bold text-slate-800 text-sm">{row.name}</p>
                <p className="text-xs text-slate-500">{row.grade} • {row.gender === 'male' ? 'پسر' : 'دختر'}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" icon={<CheckCircle2 size={14} />} disabled title="این بخش در فاز بعدی به API متصل می‌شود">ورود</Button>
                <Badge variant={row.status === 'recorded' ? 'success' : 'neutral'}>
                  {row.status === 'recorded' ? 'ثبت شده' : 'ثبت نشده'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between items-center text-xs text-slate-500 mt-3">
          <span>پیجینیشن نمونه</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled title="پیجینیشن هنوز به API متصل نیست">قبلی</Button>
            <Button size="sm" variant="outline" disabled title="پیجینیشن هنوز به API متصل نیست">بعدی</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

