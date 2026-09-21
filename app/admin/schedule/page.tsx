/* eslint-disable react/no-array-index-key */
'use client';

import React from 'react';
import { Card, Badge, Button } from '@/components/UIComponents';
import { CalendarRange, Map, Clock4, CheckCircle2, AlertTriangle, Grip, Copy, Trash2, Edit3, Plus } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';

const roadmap = [
  { id: 1, title: 'فصل ۳ ریاضی (دنباله‌ها)', status: 'done', start: '۱۴۰۳/۰۹/۰۵', end: '۱۴۰۳/۰۹/۱۰', group: '۱۰ تجربی الف' },
  { id: 2, title: 'فیزیک فصل ۲ (الکتریسیته)', status: 'in-progress', start: '۱۴۰۳/۰۹/۰۸', end: '۱۴۰۳/۰۹/۱۵', group: '۱۰ تجربی الف' },
  { id: 3, title: 'شیمی آلی جلسه ۱', status: 'pending', start: '۱۴۰۳/۰۹/۱۲', end: '۱۴۰۳/۰۹/۱۸', group: '۱۱ تجربی' },
  { id: 4, title: 'ادبیات (آرایه‌ها)', status: 'in-progress', start: '۱۴۰۳/۰۹/۰۷', end: '۱۴۰۳/۰۹/۱۳', group: '۱۲ انسانی' },
];

const planningRows = [
  { id: 1, name: 'آرمان ایازیان', grade: '۱۰', status: 'برنامه', chat: true },
  { id: 2, name: 'آمیتیس عبادی', grade: '۱۰', status: 'برنامه', chat: false },
  { id: 3, name: 'امیر حسین عباس پور', grade: '۱۰', status: 'برنامه', chat: true },
];

const tasks = [
  { id: 1, student: 'بیوژاسیف دهم', start: '۱۴۰۳/۰۷/۰۸', deadline: '۱۴۰۳/۰۷/۱۵', status: { red: 31, purple: 3, khaki: 0, teal: 1 } },
  { id: 2, student: 'پگتا درزی نژاد', start: '۱۴۰۳/۰۷/۲۵', deadline: '۱۴۰۳/۰۷/۲۹', status: { red: 83, purple: 81, khaki: 0, teal: 0 } },
];

export default function SchedulePage() {
  const [events, setEvents] = React.useState<any[]>([]);

  const loadEvents = React.useCallback(async () => {
    const data = await fetch('/api/admin/schedule/events').then((r) => r.json()).catch(() => ({ events: [] }));
    setEvents(data.events || []);
  }, []);

  React.useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const addEvent = async () => {
    const title = window.prompt('عنوان رویداد');
    if (!title) return;
    const startAt = new Date();
    const endAt = new Date(Date.now() + 60 * 60 * 1000);
    await fetch('/api/admin/schedule/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, startAt: startAt.toISOString(), endAt: endAt.toISOString(), classGroup: 'عمومی' }),
    });
    await trackAction('schedule.add_event', 'success', 'admin/schedule');
    await loadEvents();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-slate-900">سیستم برنامه‌ریزی هوشمند</h1>
        <p className="text-slate-500 text-sm">تقویم شمسی، Drag & Drop و نقشه راه یادگیری</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* تقویم شمسی (Placeholder) */}
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarRange className="text-primary" size={20} />
              <div>
                <p className="font-bold text-slate-900">تقویم شمسی (نمونه UI)</p>
                <p className="text-xs text-slate-500">Drag & Drop رویدادها، فیلتر کلاس/گروه</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={addEvent}>افزودن رویداد</Button>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-slate-500 mb-2">
            {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map((d) => (
              <div key={d} className="py-2 bg-slate-50 rounded-lg border border-slate-100">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 21 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 bg-white border border-dashed border-slate-200 rounded-lg p-1 flex flex-col gap-1 text-[11px] text-slate-600"
              >
                <div className="flex items-center justify-between text-slate-400">
                  <span>{idx + 1}</span>
                  <Grip size={12} className="opacity-30" />
                </div>
                {idx === 4 && (
                  <div className="bg-blue-50 text-blue-700 rounded px-1 py-[2px] border border-blue-100">
                    فیزیک • گروه قوی
                  </div>
                )}
                {idx === 6 && (
                  <div className="bg-emerald-50 text-emerald-700 rounded px-1 py-[2px] border border-emerald-100">
                    تمرین ریاضی
                  </div>
                )}
                {idx === 10 && (
                  <div className="bg-amber-50 text-amber-700 rounded px-1 py-[2px] border border-amber-100">
                    آزمون هفتگی
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-3">* Drag & Drop و همگام‌سازی بک‌اند در فاز بعدی پیاده‌سازی می‌شود.</p>
        </Card>

        {/* نقشه راه (Roadmap) */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Map className="text-primary" size={20} />
            <div>
              <p className="font-bold text-slate-900">نقشه راه یادگیری (OVUI)</p>
              <p className="text-xs text-slate-500">وضعیت فصل‌ها و مباحث برای هر گروه</p>
            </div>
          </div>
          <div className="space-y-3">
            {roadmap.map((item) => (
              <div key={item.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-800">{item.title}</p>
                  <Badge variant={
                    item.status === 'done' ? 'success' : item.status === 'in-progress' ? 'info' : 'neutral'
                  }>
                    {item.status === 'done' ? 'تمام شده' : item.status === 'in-progress' ? 'در حال انجام' : 'در صف'}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Clock4 size={14} /> {item.start} تا {item.end}
                  <Badge variant="neutral">{item.group}</Badge>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <CheckCircle2 size={14} className="text-emerald-500" />
                  <span>وضعیت: {item.status === 'done' ? 'به پایان رسیده' : item.status === 'in-progress' ? 'جاری' : 'منتظر شروع'}</span>
                  {item.status === 'pending' && (
                    <span className="flex items-center gap-1 text-amber-600">
                      <AlertTriangle size={12} /> نیاز به زمان‌بندی دقیق
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* لیست برنامه‌ها */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-800">لیست دانش‌آموزان و برنامه</h3>
          <Button size="sm" variant="outline" icon={<Plus size={14} />} onClick={addEvent}>برنامه جدید</Button>
        </div>
        <div className="space-y-2">
          {events.map((event) => (
            <div key={event.id} className="flex items-center justify-between p-3 border border-slate-100 rounded-lg bg-white">
              <div className="text-sm text-slate-800">{event.title}</div>
              <div className="text-xs text-slate-500">{new Date(event.startAt).toLocaleString()}</div>
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  const delRes = await fetch(`/api/admin/schedule/events/${event.id}`, { method: 'DELETE' });
                  await trackAction('schedule.delete_event', 'success', 'admin/schedule', { eventId: event.id });
                  await loadEvents();
                }}
              >
                حذف
              </Button>
            </div>
          ))}
          {planningRows.map((row) => (
            <div key={row.id} className="flex items-center justify-between p-3 border border-slate-100 rounded-lg bg-slate-50">
              <div className="flex items-center gap-3">
                <Badge variant="info">{row.status}</Badge>
                <span className="font-medium text-sm text-slate-800">{row.name}</span>
                <span className="text-xs text-slate-500">{row.grade}</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Button size="sm" variant="outline">برنامه +</Button>
                <Button size="sm" variant="ghost">گفتگو</Button>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-3">جستجو و پیجینیشن در نسخه بعدی اتصال به API اضافه می‌شود.</p>
      </Card>

      {/* جدول تکالیف/برنامه */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-800">وضعیت تکالیف / برنامه</h3>
          <Button size="sm" variant="outline" icon={<Copy size={14} />}>کپی برنامه</Button>
        </div>
        <div className="space-y-3">
          {tasks.map((task) => (
            <div key={task.id} className="p-3 border border-slate-100 rounded-lg bg-white flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex items-center gap-3">
                <Button size="sm" variant="ghost" icon={<Copy size={14} />}>کپی</Button>
                <Button size="sm" variant="ghost" icon={<Edit3 size={14} />}>ویرایش</Button>
                <Button size="sm" variant="ghost" icon={<Trash2 size={14} />}>حذف</Button>
              </div>
              <div className="text-sm text-slate-700">{task.student}</div>
              <div className="text-xs text-slate-500">تاریخ شروع: {task.start} • مهلت: {task.deadline}</div>
              <div className="flex items-center gap-2">
                <Badge variant="error">{task.status.red}</Badge>
                <Badge variant="info">{task.status.purple}</Badge>
                <Badge variant="warning">{task.status.khaki}</Badge>
                <Badge variant="success">{task.status.teal}</Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

