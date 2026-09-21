'use client';

import React, { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card, Badge, Input, Table } from '@/components/UIComponents';
import { progressStore } from '@/lib/store/progress';
import { Search, TrendingUp, Eye, Filter } from 'lucide-react';

// Lazy loading برای کامپوننت‌های نمودار
const ProgressDonutChart = dynamic(() => import('@/components/charts/ProgressDonutChart').then(mod => ({ default: mod.ProgressDonutChart })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>,
});

const SubjectRadarChart = dynamic(() => import('@/components/charts/SubjectRadarChart').then(mod => ({ default: mod.SubjectRadarChart })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>,
});

export default function AdminProgressPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [gradeFilter, setGradeFilter] = useState<string>('all');

  const allProgress = progressStore.getAll();
  const grades = useMemo(() => {
    const unique = new Set(allProgress.map((p) => p.grade));
    return Array.from(unique);
  }, [allProgress]);

  const filteredProgress = useMemo(() => {
    let result = allProgress;

    if (searchQuery) {
      result = progressStore.search(searchQuery);
    }

    if (gradeFilter !== 'all') {
      result = progressStore.filterByGrade(gradeFilter);
    }

    return result;
  }, [allProgress, searchQuery, gradeFilter]);

  const selectedStudent = selectedStudentId
    ? progressStore.getByStudentId(selectedStudentId)
    : null;

  const selectedStats = selectedStudentId
    ? progressStore.getStats(selectedStudentId)
    : null;

  const selectedRadarData = selectedStudentId
    ? progressStore.getRadarData(selectedStudentId)
    : [];

  const columns = [
    {
      header: 'نام دانش‌آموز',
      accessor: (item: any) => (
        <div>
          <div className="font-medium text-slate-900">{item.studentName}</div>
          <div className="text-xs text-slate-500">{item.grade}</div>
        </div>
      ),
    },
    {
      header: 'پیشرفت کلی',
      accessor: (item: any) => (
        <div className="flex items-center gap-3">
          <div className="w-16 h-16">
            <ProgressDonutChart
              stats={progressStore.getStats(item.studentId)}
              size="sm"
              showLegend={false}
              showCenterText={true}
            />
          </div>
          <span className="font-bold text-slate-900">{item.overallProgress}%</span>
        </div>
      ),
    },
    {
      header: 'میانگین نمره',
      accessor: (item: any) => (
        <span className="font-medium text-slate-900">{item.averageScore.toFixed(1)}</span>
      ),
    },
    {
      header: 'مباحث',
      accessor: (item: any) => (
        <div className="flex items-center gap-2 text-sm">
          <Badge variant="success">{item.completedTopics}</Badge>
          <span className="text-slate-500">/</span>
          <Badge variant="neutral">{item.totalTopics}</Badge>
        </div>
      ),
    },
    {
      header: 'عملیات',
      accessor: (item: any) => (
        <button
          onClick={() => setSelectedStudentId(item.studentId)}
          className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1"
        >
          <Eye size={16} />
          مشاهده جزئیات
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">پیشرفت دانش‌آموزان</h1>
          <p className="text-slate-500 text-sm mt-1">مشاهده و تحلیل پیشرفت درسی دانش‌آموزان</p>
        </div>
      </div>

      {/* فیلترها */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <Input
              placeholder="جستجو در دانش‌آموزان..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10"
            />
          </div>
          <div>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">همه پایه‌ها</option>
              {grades.map((grade) => (
                <option key={grade} value={grade}>
                  پایه {grade}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {selectedStudent ? (
        <div className="space-y-6">
          {/* دکمه بازگشت */}
          <button
            onClick={() => setSelectedStudentId(null)}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm"
          >
            <Filter size={16} />
            بازگشت به لیست
          </button>

          {/* جزئیات دانش‌آموز */}
          <Card>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">{selectedStudent.studentName}</h2>
              <p className="text-sm text-slate-500">پایه {selectedStudent.grade}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <Card>
                <h3 className="text-lg font-bold text-slate-900 mb-4">پیشرفت کلی</h3>
                {selectedStats && <ProgressDonutChart stats={selectedStats} size="md" />}
              </Card>
              <Card>
                <h3 className="text-lg font-bold text-slate-900 mb-4">تحلیل دروس</h3>
                <SubjectRadarChart data={selectedRadarData} size="md" />
              </Card>
            </div>

            {/* آمار تفصیلی */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <div className="text-center">
                  <p className="text-sm text-slate-500 mb-1">پیشرفت کلی</p>
                  <p className="text-2xl font-bold text-slate-900">{selectedStudent.overallProgress}%</p>
                </div>
              </Card>
              <Card>
                <div className="text-center">
                  <p className="text-sm text-slate-500 mb-1">میانگین نمره</p>
                  <p className="text-2xl font-bold text-slate-900">{selectedStudent.averageScore.toFixed(1)}</p>
                </div>
              </Card>
              <Card>
                <div className="text-center">
                  <p className="text-sm text-slate-500 mb-1">مباحث تکمیل شده</p>
                  <p className="text-2xl font-bold text-emerald-600">{selectedStudent.completedTopics}</p>
                </div>
              </Card>
              <Card>
                <div className="text-center">
                  <p className="text-sm text-slate-500 mb-1">در حال انجام</p>
                  <p className="text-2xl font-bold text-blue-600">{selectedStudent.inProgressTopics}</p>
                </div>
              </Card>
            </div>
          </Card>
        </div>
      ) : (
        <Card noPadding>
          {filteredProgress.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <p>دانش‌آموزی یافت نشد</p>
            </div>
          ) : (
            <Table
              columns={columns}
              data={filteredProgress.map((p) => ({
                studentId: p.studentId,
                studentName: p.studentName,
                grade: p.grade,
                overallProgress: p.overallProgress,
                averageScore: p.averageScore,
                completedTopics: p.completedTopics,
                totalTopics: p.totalTopics,
              }))}
            />
          )}
        </Card>
      )}
    </div>
  );
}

