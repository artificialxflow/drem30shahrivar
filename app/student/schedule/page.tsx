'use client';

import { Card, Badge } from '@/components/UIComponents';
import { Calendar, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

type Event = { id: string; title: string; classGroup: string | null; startAt: string; endAt: string };

export default function StudentSchedulePage() {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    fetch('/api/student/schedule/events')
      .then((r) => r.json())
      .then((d) => setEvents(d.events || []))
      .catch(() => setEvents([]));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">برنامه مطالعاتی</h1>
        <p className="text-slate-500 mt-1">رویدادهای آینده از برنامه مدرسه</p>
      </div>

      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="text-primary" size={20} />
          <h2 className="text-lg font-bold text-slate-900">رویدادهای پیش‌رو</h2>
        </div>
        {events.length === 0 ? (
          <p className="text-slate-500 text-sm py-6 text-center">رویدادی ثبت نشده است.</p>
        ) : (
          <div className="space-y-3">
            {events.map((ev) => (
              <div key={ev.id} className="p-3 border border-slate-100 rounded-lg flex flex-col sm:flex-row sm:justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-800">{ev.title}</p>
                  {ev.classGroup && <Badge variant="neutral" className="mt-1">{ev.classGroup}</Badge>}
                </div>
                <div className="text-sm text-slate-600 flex items-center gap-1">
                  <Clock size={14} />
                  {new Date(ev.startAt).toLocaleString('fa-IR')}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="bg-slate-50 border-dashed">
        <p className="text-sm text-slate-600">
          نقشه مطالعه شخصی و خودارزیابی در <strong>فاز بعد</strong> به پیشرفت درسی (topic_progress) متصل می‌شود.
        </p>
      </Card>
    </div>
  );
}
