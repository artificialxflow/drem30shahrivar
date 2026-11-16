'use client';

import React from 'react';
import Link from 'next/link';
import PersianDate from 'persian-date';
import { Card, Badge, Button, Input, Modal } from '@/components/UIComponents';
import { CalendarRange, Clock4, Edit3, Trash2, Plus, Check, X } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';
import { IranDateTimeField } from '@/components/forms/IranDateTimeField';
import { defaultIsoTehranNow, defaultIsoTehranPlusHours } from '@/lib/datetime/iran';
import { formatDateTimeFa } from '@/lib/datetime/formatFa';
import { ScheduleEventCalendar, toJalaliYmd } from '@/components/admin/ScheduleEventCalendar';

type ScheduleEvent = {
  id: string;
  title: string;
  classGroup: string | null;
  startAt: string;
  endAt: string;
};

export default function SchedulePage() {
  const [events, setEvents] = React.useState<ScheduleEvent[]>([]);
  const [view, setView] = React.useState<'list' | 'month'>('month');
  const nowJ = React.useMemo(() => new PersianDate(), []);
  const [calYear, setCalYear] = React.useState(nowJ.year());
  const [calMonth, setCalMonth] = React.useState(nowJ.month());
  const [dayFilter, setDayFilter] = React.useState<string | null>(null);
  const [showAdd, setShowAdd] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState('');
  const [newGroup, setNewGroup] = React.useState('عمومی');
  const [newStartAt, setNewStartAt] = React.useState(() => defaultIsoTehranNow());
  const [newEndAt, setNewEndAt] = React.useState(() => defaultIsoTehranPlusHours(1));
  const [gradeOptions, setGradeOptions] = React.useState<string[]>([]);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState('');
  const [deleteTarget, setDeleteTarget] = React.useState<ScheduleEvent | null>(null);
  const [saving, setSaving] = React.useState(false);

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

  const loadEvents = React.useCallback(async () => {
    const data = await fetch('/api/admin/schedule/events').then((r) => r.json()).catch(() => ({ events: [] }));
    setEvents(data.events || []);
  }, []);

  React.useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const visibleEvents = React.useMemo(() => {
    if (!dayFilter) return events;
    return events.filter((e) => toJalaliYmd(e.startAt) === dayFilter);
  }, [events, dayFilter]);

  const addEvent = async () => {
    const title = newTitle.trim();
    if (!title || saving) return;
    if (new Date(newStartAt).getTime() >= new Date(newEndAt).getTime()) {
      window.alert('پایان باید بعد از شروع باشد');
      return;
    }
    setSaving(true);
    try {
      await fetch('/api/admin/schedule/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          startAt: newStartAt,
          endAt: newEndAt,
          classGroup: newGroup.trim() || 'عمومی',
        }),
      });
      await trackAction('schedule.add_event', 'success', 'admin/schedule');
      setNewTitle('');
      setShowAdd(false);
      await loadEvents();
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async (id: string) => {
    const title = editTitle.trim();
    if (!title || saving) return;
    setSaving(true);
    try {
      await fetch(`/api/admin/schedule/events/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      setEditingId(null);
      await loadEvents();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || saving) return;
    setSaving(true);
    try {
      await fetch(`/api/admin/schedule/events/${deleteTarget.id}`, { method: 'DELETE' });
      await trackAction('schedule.delete_event', 'success', 'admin/schedule', { eventId: deleteTarget.id });
      setDeleteTarget(null);
      await loadEvents();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-slate-900">رویدادهای مدرسه</h1>
        <p className="text-slate-500 text-sm">
          تقویم شمسی و فهرست رویدادهای عمومی و گروه‌های تحصیلی · پیش‌فرض مدت رویداد جدید: ۱ ساعت
        </p>
        <Link href="/admin/schedules" className="text-sm text-primary font-medium">
          برنامه مطالعهٔ فردی هر دانش‌آموز
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={view === 'month' ? 'primary' : 'outline'}
          onClick={() => setView('month')}
        >
          نمای ماه (شمسی)
        </Button>
        <Button size="sm" variant={view === 'list' ? 'primary' : 'outline'} onClick={() => setView('list')}>
          نمای فهرست
        </Button>
      </div>

      {view === 'month' ? (
        <ScheduleEventCalendar
          events={events}
          year={calYear}
          month={calMonth}
          onMonthChange={(y, m) => {
            setCalYear(y);
            setCalMonth(m);
          }}
          selectedYmd={dayFilter}
          onSelectDay={setDayFilter}
        />
      ) : null}

      <Card>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <CalendarRange className="text-primary" size={20} />
            <p className="font-bold text-slate-900">رویدادها</p>
            {dayFilter ? <Badge variant="info">فیلتر روز فعال</Badge> : null}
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
          <div className="mb-4 p-3 border border-slate-200 rounded-lg bg-slate-50 space-y-3">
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
            <div className="grid md:grid-cols-2 gap-3">
              <IranDateTimeField label="شروع" value={newStartAt} onChange={setNewStartAt} />
              <IranDateTimeField label="پایان" value={newEndAt} onChange={setNewEndAt} />
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={addEvent} disabled={saving}>
                {saving ? 'در حال ذخیره…' : 'ذخیره'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)}>
                انصراف
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {visibleEvents.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">رویدادی برای این بازه ثبت نشده است.</p>
          ) : (
            visibleEvents.map((event) => (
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
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-1 flex-wrap">
                        <Clock4 size={12} />
                        <span suppressHydrationWarning>{formatDateTimeFa(event.startAt)}</span>
                        <span>—</span>
                        <span suppressHydrationWarning>{formatDateTimeFa(event.endAt)}</span>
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
                      onClick={() => {
                        setEditingId(event.id);
                        setEditTitle(event.title);
                      }}
                    >
                      ویرایش
                    </Button>
                    <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => setDeleteTarget(event)}>
                      حذف
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !saving && setDeleteTarget(null)}
        title="حذف رویداد"
      >
        <p className="text-sm text-slate-600 mb-4">
          رویداد «{deleteTarget?.title}»
          {deleteTarget ? ` — ${formatDateTimeFa(deleteTarget.startAt)}` : ''} حذف شود؟
        </p>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={saving}>
            انصراف
          </Button>
          <Button variant="danger" onClick={confirmDelete} disabled={saving}>
            {saving ? 'در حال حذف…' : 'حذف'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}