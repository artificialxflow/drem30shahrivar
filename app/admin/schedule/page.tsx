'use client';

import React from 'react';
import Link from 'next/link';
import { Card, Badge, Button, Input } from '@/components/UIComponents';
import { CalendarRange, Clock4, Edit3, Trash2, Plus, Check, X } from 'lucide-react';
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
  const [showAdd, setShowAdd] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState('');
  const [newGroup, setNewGroup] = React.useState('عمومی');
  const [gradeOptions, setGradeOptions] = React.useState<string[]>([]);

  React.useEffect(() => {
    fetch('/api/admin/curriculum')
      .then((r) => r.json())
      .then((d) => {
        const grades = (d.tree || [])
          .filter((n: { type: string }) => n.type === 'grade')
          .map((n: { title: string }) => n.title);
        setGradeOptions(grades);
      })
      .catch(() => setGradeOptions([]));
  }, []);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState('');

  const loadEvents = React.useCallback(async () => {
    const data = await fetch('/api/admin/schedule/events').then((r) => r.json()).catch(() => ({ events: [] }));
    setEvents(data.events || []);
  }, []);

  React.useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const addEvent = async () => {
    const title = newTitle.trim();
    if (!title) return;
    const startAt = new Date();
    const endAt = new Date(Date.now() + 60 * 60 * 1000);
    await fetch('/api/admin/schedule/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        classGroup: newGroup.trim() || 'عمومی',
      }),
    });
    await trackAction('schedule.add_event', 'success', 'admin/schedule');
    setNewTitle('');
    setShowAdd(false);
    await loadEvents();
  };

  const saveEdit = async (id: string) => {
    const title = editTitle.trim();
    if (!title) return;
    await fetch(`/api/admin/schedule/events/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    setEditingId(null);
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
        <h1 className="text-2xl font-bold text-slate-900">رویداد عمومی</h1>
        <p className="text-slate-500 text-sm">رویدادهای ذخیره‌شده در پایگاه داده</p>
        <Link href="/admin/schedules" className="text-sm text-primary font-medium">
          برنامه فردی هر دانش‌آموز → /admin/schedules
        </Link>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarRange className="text-primary" size={20} />
            <p className="font-bold text-slate-900">رویدادها</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => setShowAdd((v) => !v)}
          >
            افزودن رویداد
          </Button>
        </div>

        {showAdd && (
          <div className="mb-4 p-3 border border-slate-200 rounded-lg bg-slate-50 space-y-2">
            <Input placeholder="عنوان رویداد" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            <select
              className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm"
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value)}
            >
              <option value="عمومی">عمومی</option>
              {gradeOptions.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button size="sm" onClick={addEvent}>ذخیره</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)}>انصراف</Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {events.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">رویدادی ثبت نشده است.</p>
          ) : (
            events.map((event) => (
              <div key={event.id} className="flex flex-wrap items-center justify-between gap-2 p-3 border border-slate-100 rounded-lg bg-white">
                <div className="flex-1 min-w-[200px]">
                  {editingId === event.id ? (
                    <div className="flex gap-2 items-center">
                      <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="flex-1" />
                      <button type="button" className="text-emerald-600" onClick={() => saveEdit(event.id)}><Check size={18} /></button>
                      <button type="button" onClick={() => setEditingId(null)}><X size={18} /></button>
                    </div>
                  ) : (
                    <>
                      <div className="text-sm font-medium text-slate-800">{event.title}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                        <Clock4 size={12} />
                        {new Date(event.startAt).toLocaleString('fa-IR')} — {new Date(event.endAt).toLocaleString('fa-IR')}
                        {event.classGroup && <Badge variant="neutral">{event.classGroup}</Badge>}
                      </div>
                    </>
                  )}
                </div>
                {editingId !== event.id && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Edit3 size={14} />}
                      onClick={() => { setEditingId(event.id); setEditTitle(event.title); }}
                    >
                      ویرایش
                    </Button>
                    <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => deleteEvent(event.id)}>
                      حذف
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="bg-slate-50 border-dashed">
        <p className="text-sm text-slate-600">
          <strong>فاز بعد:</strong> تقویم شمسی، Drag & Drop، نقشه راه OVUI و برنامه per دانش‌آموز.
        </p>
      </Card>
    </div>
  );
}
