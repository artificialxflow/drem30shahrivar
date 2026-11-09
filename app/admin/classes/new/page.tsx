'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { CurriculumTreeNode } from '@/lib/curriculum/buildTree';
import { useRouter } from 'next/navigation';
import { Card, Button, Input } from '@/components/UIComponents';
import { ArrowRight, Save, X } from 'lucide-react';
import PersianDate from 'persian-date';

// Helper function to get current Persian date
function getCurrentPersianDate(): string {
  const now = new PersianDate();
  const year = now.year();
  const month = String(now.month()).padStart(2, '0');
  const day = String(now.date()).padStart(2, '0');
  return `${year}/${month}/${day}`;
}

// Helper function to get current time + 1 hour
function getCurrentTimePlusOneHour(): string {
  const now = new Date();
  now.setHours(now.getHours() + 1);
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

// Helper function to generate unique room name
function generateRoomName(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `room-${timestamp}-${random}`;
}

export default function NewClassPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [curriculumTree, setCurriculumTree] = useState<CurriculumTreeNode[]>([]);

  useEffect(() => {
    fetch('/api/admin/curriculum')
      .then((r) => r.json())
      .then((d) => setCurriculumTree(d.tree || []))
      .catch(() => setCurriculumTree([]));
  }, []);

  const subjectOptions = useMemo(() => {
    const titles = new Set<string>();
    for (const grade of curriculumTree.filter((n) => n.type === 'grade')) {
      for (const sub of grade.children.filter((c) => c.type === 'subject')) {
        titles.add(sub.title);
      }
    }
    return Array.from(titles).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [curriculumTree]);
  
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    date: getCurrentPersianDate(),
    time: getCurrentTimePlusOneHour(),
    roomName: '',
    maxParticipants: 30,
    enableRecording: true,
    duration: 90,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Validation
      if (!formData.name.trim()) {
        setError('نام کلاس الزامی است');
        setIsLoading(false);
        return;
      }
      if (!formData.subject.trim()) {
        setError('درس الزامی است');
        setIsLoading(false);
        return;
      }
      if (!formData.date.trim()) {
        setError('تاریخ الزامی است');
        setIsLoading(false);
        return;
      }
      if (!formData.time.trim()) {
        setError('زمان الزامی است');
        setIsLoading(false);
        return;
      }

      // تولید roomName خودکار اگر خالی باشد
      const finalRoomName = formData.roomName.trim() || generateRoomName();
      
      const response = await fetch('/api/admin/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          subject: formData.subject.trim(),
          date: formData.date.trim(),
          time: formData.time.trim(),
          roomName: finalRoomName,
          maxParticipants: formData.maxParticipants,
          enableRecording: formData.enableRecording,
          duration: formData.duration,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'خطا در ایجاد کلاس');
      }

      // Redirect به صفحه کلاس
      router.push(`/admin/classes/${data.class.id}`);
    } catch (err: any) {
      console.error('Error creating class:', err);
      setError(err.message || 'خطا در ایجاد کلاس');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : 
              type === 'number' ? parseInt(value) || 0 : value
    }));
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <button 
          onClick={() => router.push('/admin/classes')} 
          className="hover:text-slate-900 transition-colors"
        >
          کلاس‌های آنلاین
        </button>
        <ArrowRight size={16} />
        <span className="text-slate-900 font-medium">ایجاد کلاس جدید</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ایجاد کلاس جدید</h1>
        <p className="text-slate-500 text-sm mt-1">اطلاعات کلاس را وارد کنید</p>
      </div>

      {/* Form */}
      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-red-500 hover:text-red-700"
              >
                <X size={18} />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                نام کلاس <span className="text-red-500">*</span>
              </label>
              <Input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="مثلاً: ریاضی دهم - جلسه اول"
                required
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                درس <span className="text-red-500">*</span>
              </label>
              {subjectOptions.length > 0 ? (
                <select
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">انتخاب درس</option>
                  {subjectOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="مثلاً: ریاضی"
                  required
                  disabled={isLoading}
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                تاریخ <span className="text-red-500">*</span>
              </label>
              <Input
                name="date"
                type="text"
                value={formData.date}
                onChange={handleChange}
                placeholder="1403/10/15"
                required
                disabled={isLoading}
              />
              <p className="text-xs text-slate-500 mt-1">
                فرمت: سال/ماه/روز (مثلاً: 1403/10/15)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                زمان <span className="text-red-500">*</span>
              </label>
              <Input
                name="time"
                type="time"
                value={formData.time}
                onChange={handleChange}
                required
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                نام اتاق (اختیاری)
              </label>
              <Input
                name="roomName"
                value={formData.roomName}
                onChange={handleChange}
                placeholder="خودکار تولید می‌شود"
                disabled={isLoading}
              />
              <p className="text-xs text-slate-500 mt-1">
                اگر خالی بگذارید، به صورت خودکار تولید می‌شود
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                حداکثر شرکت‌کنندگان
              </label>
              <Input
                name="maxParticipants"
                type="number"
                value={formData.maxParticipants}
                onChange={handleChange}
                min="1"
                max="100"
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                مدت زمان کلاس (دقیقه)
              </label>
              <Input
                name="duration"
                type="number"
                value={formData.duration}
                onChange={handleChange}
                min="1"
                placeholder="90"
                disabled={isLoading}
              />
            </div>

            <div className="flex items-center pt-6">
              <input
                type="checkbox"
                name="enableRecording"
                id="enableRecording"
                checked={formData.enableRecording}
                onChange={handleChange}
                className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary focus:ring-2"
                disabled={isLoading}
              />
              <label htmlFor="enableRecording" className="mr-2 text-sm text-slate-700 cursor-pointer">
                فعال‌سازی ضبط خودکار
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center gap-4 pt-4 border-t border-slate-200">
            <Button
              type="submit"
              disabled={isLoading}
              icon={<Save size={18} />}
            >
              {isLoading ? 'در حال ایجاد...' : 'ایجاد کلاس'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/admin/classes')}
              disabled={isLoading}
            >
              انصراف
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
