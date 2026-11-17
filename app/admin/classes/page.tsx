'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, Button, Badge, Input, Modal } from '@/components/UIComponents';
import { Plus, Search, Video, Trash2, Eye, MoreHorizontal, Pencil } from 'lucide-react';

type ClassStatus = 'scheduled' | 'ongoing' | 'finished' | 'cancelled';

interface ClassData {
  id: string;
  name: string;
  subject: string;
  date: string;
  time: string;
  maxParticipants: number;
  currentParticipants: number;
  status: ClassStatus;
  roomName: string;
  roomUrl?: string;
  enableRecording: boolean;
  duration?: number;
  startTime?: string;
  endTime?: string;
  teacherId: string;
  teacher?: {
    id: string;
    name: string | null;
    phone: string;
  };
  recordingsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export default function ClassesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ClassStatus | 'all'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today'>('all');
  const [menuTarget, setMenuTarget] = useState<ClassData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassData | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editTarget, setEditTarget] = useState<ClassData | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [teachers, setTeachers] = useState<{ id: string; name: string | null; phone: string }[]>([]);
  const [editForm, setEditForm] = useState({
    name: '',
    subject: '',
    date: '',
    time: '',
    roomName: '',
    maxParticipants: 30,
    enableRecording: true,
    duration: 90,
    teacherId: '',
    status: 'scheduled' as ClassStatus,
  });

  useEffect(() => {
    const status = searchParams.get('status');
    if (status === 'scheduled' || status === 'ongoing' || status === 'finished' || status === 'cancelled') {
      setStatusFilter(status);
    }
    const date = searchParams.get('date');
    if (date === 'today') setDateFilter('today');
  }, [searchParams]);

  useEffect(() => {
    loadClasses();
  }, [statusFilter, dateFilter]);

  const loadClasses = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }
      if (dateFilter === 'today') {
        params.append('date', 'today');
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }

      const response = await fetch(`/api/admin/classes?${params}`);
      const data = await response.json();
      if (response.ok && data.success) {
        setClasses(data.classes || []);
      }
    } catch (error) {
      console.error('Error loading classes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery !== '') {
        loadClasses();
      } else {
        loadClasses();
      }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const openClassEdit = async (classItem: ClassData) => {
    setMenuTarget(null);
    setEditTarget(classItem);
    setEditForm({
      name: classItem.name,
      subject: classItem.subject,
      date: classItem.date,
      time: classItem.time,
      roomName: classItem.roomName,
      maxParticipants: classItem.maxParticipants,
      enableRecording: classItem.enableRecording,
      duration: classItem.duration ?? 90,
      teacherId: classItem.teacherId,
      status: classItem.status,
    });
    try {
      const res = await fetch('/api/admin/users?role=admin&limit=100');
      const data = await res.json();
      if (res.ok && data.success) {
        setTeachers(data.users || []);
      }
    } catch {
      setTeachers([]);
    }
  };

  const saveClassEdit = async () => {
    if (!editTarget) return;
    setEditSaving(true);
    try {
      const response = await fetch(`/api/admin/classes/${editTarget.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setEditTarget(null);
        loadClasses();
      } else {
        window.alert(data.error || 'خطا در ذخیره کلاس');
      }
    } catch {
      window.alert('خطا در ذخیره کلاس');
    } finally {
      setEditSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/admin/classes/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setDeleteTarget(null);
        loadClasses();
      } else if (response.status === 409) {
        const cancel = window.confirm(
          (data.error as string) || 'حذف ممکن نیست. کلاس لغو شود؟',
        );
        if (cancel) {
          await fetch(`/api/admin/classes/${deleteTarget.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'cancelled' }),
          });
          setDeleteTarget(null);
          loadClasses();
        }
      } else {
        window.alert(data.error || 'خطا در حذف کلاس');
      }
    } catch (error) {
      console.error('Error deleting class:', error);
      window.alert('خطا در حذف کلاس');
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: ClassStatus) => {
    const variants = {
      scheduled: { variant: 'info' as const, label: 'برنامه‌ریزی شده' },
      ongoing: { variant: 'success' as const, label: 'در حال برگزاری' },
      finished: { variant: 'neutral' as const, label: 'پایان یافته' },
      cancelled: { variant: 'warning' as const, label: 'لغوشده' },
    };
    const config = variants[status] ?? { variant: 'neutral' as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getTimeInfo = (classItem: ClassData) => {
    const duration = classItem.duration || 90; // Default 90 minutes
    const hours = Math.floor(duration / 60);
    const mins = duration % 60;
    const total = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`;

    let remaining: string | undefined;
    let elapsed: string | undefined;

    if (classItem.status === 'ongoing' && classItem.startTime) {
      const start = new Date(classItem.startTime);
      const now = new Date();
      const elapsedMs = now.getTime() - start.getTime();
      const elapsedMinutes = Math.floor(elapsedMs / 60000);
      const remainingMinutes = Math.max(0, duration - elapsedMinutes);

      const remHours = Math.floor(remainingMinutes / 60);
      const remMins = remainingMinutes % 60;
      const remSecs = Math.floor((elapsedMs % 60000) / 1000);
      remaining = `${String(remHours).padStart(2, '0')}:${String(remMins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`;

      const elHours = Math.floor(elapsedMinutes / 60);
      const elMins = elapsedMinutes % 60;
      elapsed = `${String(elHours).padStart(2, '0')}:${String(elMins).padStart(2, '0')}:00`;
    } else if (classItem.status === 'finished') {
      elapsed = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`;
    }

    return { total, remaining, elapsed };
  };

  const filteredClasses = useMemo(() => {
    let result = classes;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.subject.toLowerCase().includes(query) ||
          c.roomName.toLowerCase().includes(query)
      );
    }

    if (subjectFilter !== 'all') {
      result = result.filter((c) => c.subject === subjectFilter);
    }

    return result;
  }, [classes, searchQuery, subjectFilter]);

  const subjects = useMemo(() => {
    const unique = new Set(classes.map((c) => c.subject));
    return Array.from(unique);
  }, [classes]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">کلاس‌های آنلاین</h1>
          <p className="text-slate-500 text-sm mt-1">مدیریت کلاس‌های ویدئویی آنلاین</p>
          {dateFilter === 'today' ? (
            <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2 mt-2">
              فیلتر فعال: فقط کلاس‌های امروز (تقویم شمسی)
            </p>
          ) : null}
        </div>
        <Button icon={<Plus size={18} />} onClick={() => router.push('/admin/classes/new')}>
          ایجاد کلاس جدید
        </Button>
      </div>

      {/* فیلترها و جستجو */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <Input
              placeholder="جستجو..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10"
            />
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ClassStatus | 'all')}
              className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="scheduled">برنامه‌ریزی شده</option>
              <option value="ongoing">در حال برگزاری</option>
              <option value="finished">پایان یافته (آرشیو)</option>
              <option value="cancelled">لغوشده</option>
            </select>
          </div>
          <div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">همه دروس</option>
              {subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* کارت‌های کلاس‌ها */}
      <Card>
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-slate-600">در حال بارگذاری...</p>
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <p>کلاسی یافت نشد</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredClasses.map((classItem) => {
              const timeInfo = getTimeInfo(classItem);

              // Card background based on status
              const cardBgClass =
                classItem.status === 'ongoing'
                  ? 'bg-emerald-50 border-emerald-100'
                  : classItem.status === 'scheduled'
                  ? 'bg-blue-50 border-blue-100'
                  : 'bg-slate-50 border-slate-100';

              return (
                <div
                  key={classItem.id}
                  className={`flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 rounded-xl border transition-all hover:shadow-md ${cardBgClass}`}
                >
                  {/* Left Section: Action Button and Class Info */}
                  <div className="flex items-center gap-3 flex-1">
                    <Button
                      size="sm"
                      variant={classItem.status === 'ongoing' ? 'primary' : classItem.status === 'finished' ? 'outline' : 'outline'}
                      icon={<Video size={14} />}
                      onClick={() => router.push(`/admin/classes/${classItem.id}`)}
                    >
                      {classItem.status === 'ongoing' ? 'ادامه' : classItem.status === 'finished' ? 'مشاهده' : 'شروع'}
                    </Button>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800 text-sm md:text-base truncate">{classItem.name}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {classItem.subject}
                        {classItem.teacher?.name ? ` · مدرس: ${classItem.teacher.name}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {classItem.date} — {classItem.time}
                        <span className="mx-1">·</span>
                        <span className="font-mono">{classItem.id.slice(-8)}</span>
                      </p>
                    </div>
                  </div>

                  {/* Right Section: Time Info, Status, and Actions */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <div className="bg-white/60 border border-white/70 rounded-lg px-3 py-2 shadow-sm">
                        <span className="text-slate-500">
                          {classItem.status === 'ongoing' ? 'سپری‌شده' : 'مدت برنامه'}
                        </span>{' '}
                        • <span className="font-bold">{classItem.status === 'ongoing' ? timeInfo.elapsed ?? timeInfo.total : timeInfo.total}</span>
                      </div>
                      {timeInfo.remaining && (
                        <div className="bg-white/60 border border-white/70 rounded-lg px-3 py-2 shadow-sm">
                          <span className="text-slate-500">باقی‌مانده</span> •{' '}
                          <span className="font-bold text-emerald-600">{timeInfo.remaining}</span>
                        </div>
                      )}
                    </div>
                    {getStatusBadge(classItem.status)}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Eye size={14} />}
                        onClick={() => router.push(`/admin/classes/${classItem.id}/recordings`)}
                      >
                        <span className="hidden md:inline">رکوردها</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<MoreHorizontal size={14} />}
                        onClick={() => setMenuTarget(classItem)}
                        aria-label={`گزینه‌های بیشتر برای کلاس ${classItem.name}`}
                        className="text-slate-500"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(menuTarget)}
        onClose={() => setMenuTarget(null)}
        title="اقدامات کلاس"
      >
        <p className="text-sm text-slate-600 mb-4">کلاس «{menuTarget?.name}»</p>
        <div className="flex flex-col gap-2">
          <Button
            variant="outline"
            icon={<Pencil size={16} />}
            onClick={() => menuTarget && openClassEdit(menuTarget)}
            aria-label={`ویرایش کلاس ${menuTarget?.name ?? ''}`}
          >
            ویرایش اطلاعات کلاس
          </Button>
          <Button
            variant="danger"
            icon={<Trash2 size={16} />}
            onClick={() => {
              if (menuTarget) {
                setDeleteTarget(menuTarget);
                setMenuTarget(null);
              }
            }}
            aria-label={`حذف کلاس ${menuTarget?.name ?? ''}`}
          >
            حذف یا لغو کلاس
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => !editSaving && setEditTarget(null)}
        title="ویرایش کلاس"
      >
        <div className="space-y-3 max-h-[70vh] overflow-y-auto">
          <Input
            label="نام کلاس"
            value={editForm.name}
            onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="درس"
            value={editForm.subject}
            onChange={(e) => setEditForm((p) => ({ ...p, subject: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="تاریخ (شمسی)"
              value={editForm.date}
              onChange={(e) => setEditForm((p) => ({ ...p, date: e.target.value }))}
            />
            <Input
              label="ساعت"
              value={editForm.time}
              onChange={(e) => setEditForm((p) => ({ ...p, time: e.target.value }))}
            />
          </div>
          <Input
            label="نام اتاق (WebRTC)"
            value={editForm.roomName}
            onChange={(e) => setEditForm((p) => ({ ...p, roomName: e.target.value }))}
            dir="ltr"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="ظرفیت"
              type="number"
              value={String(editForm.maxParticipants)}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, maxParticipants: parseInt(e.target.value, 10) || 0 }))
              }
            />
            <Input
              label="مدت (دقیقه)"
              type="number"
              value={String(editForm.duration)}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, duration: parseInt(e.target.value, 10) || 0 }))
              }
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">مدرس</label>
              <select
                value={editForm.teacherId}
                onChange={(e) => setEditForm((p) => ({ ...p, teacherId: e.target.value }))}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">—</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name || t.phone}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">وضعیت</label>
              <select
                value={editForm.status}
                onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value as ClassStatus }))}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="scheduled">برنامه‌ریزی شده</option>
                <option value="ongoing">در حال برگزاری</option>
                <option value="finished">پایان یافته</option>
                <option value="cancelled">لغوشده</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={editForm.enableRecording}
              onChange={(e) => setEditForm((p) => ({ ...p, enableRecording: e.target.checked }))}
            />
            ضبط کلاس فعال باشد
          </label>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setEditTarget(null)} disabled={editSaving}>
            انصراف
          </Button>
          <Button onClick={saveClassEdit} disabled={editSaving}>
            {editSaving ? 'در حال ذخیره…' : 'ذخیره'}
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="حذف کلاس"
      >
        <p className="text-sm text-slate-600 mb-4">
          کلاس «{deleteTarget?.name}» ({deleteTarget?.date} {deleteTarget?.time}) حذف شود؟ این عمل قابل بازگشت نیست.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
            انصراف
          </Button>
          <Button variant="danger" onClick={confirmDelete} disabled={deleting}>
            {deleting ? 'در حال حذف…' : 'تأیید حذف'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
