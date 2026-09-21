'use client';

import React from 'react';
import { Modal, Button, Badge } from '@/components/UIComponents';
import { OnlineClass } from '@/lib/store/classes';
import { classStore } from '@/lib/store/classes';
import { ProgressDonutChart } from '@/components/charts/ProgressDonutChart';
import { ProgressStats } from '@/types';
import { Video, Eye, Clock, Users, Calendar, BookOpen, X } from 'lucide-react';
import Link from 'next/link';

interface ClassDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  classItem: OnlineClass | null;
  onDelete?: (id: string) => void;
}

export const ClassDetailModal: React.FC<ClassDetailModalProps> = ({
  isOpen,
  onClose,
  classItem,
  onDelete,
}) => {
  if (!classItem) return null;

  const progress = classStore.getProgress(classItem);
  const timeInfo = classStore.getTimeInfo(classItem);

  // Convert progress to ProgressStats for the donut chart
  const progressStats: ProgressStats = {
    completed: progress.overallProgress,
    inProgress: 100 - progress.overallProgress,
    pending: 0,
    needsPractice: 0,
    total: 100,
  };

  const getStatusBadge = (status: OnlineClass['status']) => {
    const variants = {
      scheduled: { variant: 'info' as const, label: 'برنامه‌ریزی شده' },
      ongoing: { variant: 'success' as const, label: 'در حال برگزاری' },
      finished: { variant: 'neutral' as const, label: 'پایان یافته' },
    };
    const config = variants[status];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="جزئیات کلاس">
      <div className="space-y-6" dir="rtl">
        {/* Header Info */}
        <div className="bg-slate-50 rounded-lg p-4 space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-xl font-bold text-slate-900 mb-1">{classItem.name}</h3>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <BookOpen size={16} />
                <span>{classItem.subject}</span>
              </div>
            </div>
            {getStatusBadge(classItem.status)}
          </div>
        </div>

        {/* Progress Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-100">
            <h4 className="text-sm font-medium text-slate-700 mb-3">پیشرفت کلی</h4>
            <div className="flex items-center justify-center">
              <div className="w-32 h-32">
                <ProgressDonutChart
                  stats={progressStats}
                  size="md"
                  showLegend={false}
                  showCenterText={true}
                />
              </div>
            </div>
            <div className="mt-3 text-center">
              <p className="text-2xl font-bold text-emerald-700">{progress.overallProgress}%</p>
              <p className="text-xs text-slate-600">پیشرفت کلاس</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <h4 className="text-sm font-medium text-slate-700 mb-2">اطلاعات زمان</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 flex items-center gap-1">
                    <Clock size={14} />
                    کل زمان
                  </span>
                  <span className="font-bold text-slate-900">{timeInfo.total}</span>
                </div>
                {timeInfo.elapsed && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">زمان گذشته</span>
                    <span className="font-bold text-slate-900">{timeInfo.elapsed}</span>
                  </div>
                )}
                {timeInfo.remaining && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">زمان باقی‌مانده</span>
                    <span className="font-bold text-emerald-600">{timeInfo.remaining}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <h4 className="text-sm font-medium text-slate-700 mb-2">شرکت‌کنندگان</h4>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 flex items-center gap-1">
                  <Users size={14} />
                  حضور
                </span>
                <span className="font-bold text-slate-900">
                  {classItem.currentParticipants}/{classItem.maxParticipants}
                </span>
              </div>
              <div className="mt-2">
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all"
                    style={{ width: `${progress.attendanceProgress}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">{progress.attendanceProgress}% ظرفیت</p>
              </div>
            </div>
          </div>
        </div>

        {/* Time Progress Bar */}
        <div className="bg-white rounded-lg p-4 border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-slate-700">پیشرفت زمانی</h4>
            <span className="text-sm font-bold text-slate-900">{progress.timeProgress}%</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-3">
            <div
              className="bg-blue-500 h-3 rounded-full transition-all"
              style={{ width: `${progress.timeProgress}%` }}
            />
          </div>
        </div>

        {/* Class Details */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-lg p-4 border border-slate-200">
            <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
              <Calendar size={16} />
              <span>تاریخ</span>
            </div>
            <p className="font-bold text-slate-900">{classItem.date}</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-slate-200">
            <div className="flex items-center gap-2 text-sm text-slate-600 mb-1">
              <Clock size={16} />
              <span>ساعت شروع</span>
            </div>
            <p className="font-bold text-slate-900">{classItem.time}</p>
          </div>
        </div>

        {/* Recording Status */}
        {classItem.enableRecording && (
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900">رکورد فعال است</p>
                <p className="text-xs text-blue-700 mt-1">این کلاس به صورت خودکار ضبط می‌شود</p>
              </div>
              <Link href={`/admin/classes/${classItem.id}/recordings`}>
                <Button variant="outline" size="sm" icon={<Eye size={14} />}>
                  مشاهده رکوردها
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
          <Link href={`/admin/classes/${classItem.id}`} className="flex-1">
            <Button variant="primary" className="w-full" icon={<Video size={18} />}>
              ورود به کلاس
            </Button>
          </Link>
          {onDelete && (
            <Button
              variant="outline"
              onClick={() => {
                if (confirm('آیا مطمئن هستید که می‌خواهید این کلاس را حذف کنید؟')) {
                  onDelete(classItem.id);
                  onClose();
                }
              }}
              className="text-red-600 hover:text-red-700 border-red-200"
              icon={<X size={18} />}
            >
              حذف
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};

