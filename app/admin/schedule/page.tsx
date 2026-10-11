/* eslint-disable react/no-array-index-key */
'use client';

import React from 'react';
import { Card, Badge, Button } from '@/components/UIComponents';
import { CalendarRange, Clock4, Edit3, Trash2, Plus } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';

type ScheduleEvent = {
  id: string;
  title: string;
  classGroup: string | null;
  startAt: string;
  endAt: string;
};

export default function SchedulePage() {
  const [events, setEvents] = React.useState<ScheduleEvent[]>([]);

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

  const editEvent = async (event: ScheduleEvent) => {
    const title = window.prompt('عنوان', event.title);
    if (!title) return;
    await fetch(`/api/admin/schedule/events/${event.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    await loadEvents();
  };

  const deleteEvent = async (id: string) => {
    if (!window.confirm('حذف رویداد؟')) return;
    await fetch(`/api/admin/schedule/events/${id}`, { method: 'DELETE' });
    await trackAction('schedule.delete_event', 'success', 'admin/schedule', { eventId: id });
    await loadEvents();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-slate-900">برنامه‌ریزی</h1>
        <p className="text-slate-500 text-sm">رویدادهای ذخیره‌شده در پایگاه داده</p>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarRange className="text-primary" size={20} />
            <p className="font-bold text-slate-900">رویدادها</p>
          </div>
          <Button variant="outline" size="sm" icon={<Plus size={14} />} onClick={addEvent}>
            افزودن رویداد
          </Button>
        </div>

        <div className="space-y-2">
          {events.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">رویدادی ثبت نشده است.</p>
          ) : (
            events.map((event) => (
              <div key={event.id} className="flex flex-wrap items-center justify-between gap-2 p-3 border border-slate-100 rounded-lg bg-white">
                <div>
                  <div className="text-sm font-medium text-slate-800">{event.title}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                    <Clock4 size={12} />
                    {new Date(event.startAt).toLocaleString('fa-IR')} — {new Date(event.endAt).toLocaleString('fa-IR')}
                    {event.classGroup && <Badge variant="neutral">{event.classGroup}</Badge>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" icon={<Edit3 size={14} />} onClick={() => editEvent(event)}>
                    ویرایش
                  </Button>
                  <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => deleteEvent(event.id)}>
                    حذف
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="bg-slate-50 border-dashed">
        <p className="text-sm text-slate-600">
          <strong>فاز بعد:</strong> تقویم شمسی، Drag & Drop، نقشه راه OVUI و برنامه per دانش‌آموز — پس از تعریف schema مربوطه اضافه می‌شود.
        </p>
      </Card>
    </div>
  );
}
