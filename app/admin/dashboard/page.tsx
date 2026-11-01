'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, Badge, Button } from '@/components/UIComponents';
import { Users, BookOpen, GraduationCap, TrendingUp, Eye } from 'lucide-react';
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

interface AdminStats {
  studentCount: number;
  classCount: number;
  recordingCount: number;
  userCount: number;
  passRate: number;
}

interface ChartPoint {
  name: string;
  score: number;
  avg: number;
}

interface ActiveExam {
  id: number;
  title: string;
  class: string;
  participants: string;
  progress: number;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [activeExams, setActiveExams] = useState<ActiveExam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/admin/stats', { credentials: 'include' });
        const data = await res.json();
        if (res.ok && data.success) {
          setStats(data.stats);
          setChartData(data.chartData || []);
          setActiveExams(data.activeExams || []);
        }
      } catch (err) {
        console.error('Error fetching admin stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const formatNumber = (n: number) => {
    if (n >= 1000) return n.toLocaleString('fa-IR');
    return String(n);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">داشبورد مدیریت</h1>
          <p className="text-slate-500 mt-1">خلاصه وضعیت آموزشی مدرسه در یک نگاه</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push('/admin/progress')}>
            دریافت گزارش
          </Button>
          <Button icon={<BookOpen size={18} />} onClick={() => router.push('/admin/exams')}>
            آزمون جدید
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="دانش‌آموزان فعال"
          value={loading ? '-' : formatNumber(stats?.studentCount ?? 0)}
          change="+۱۲٪"
          isPositive={true}
          icon={<Users className="text-blue-600" size={24} />}
          bg="bg-blue-50"
        />
        <StatCard
          title="کلاس‌ها"
          value={loading ? '-' : formatNumber(stats?.classCount ?? 0)}
          change="+۵.۲٪"
          isPositive={true}
          icon={<TrendingUp className="text-emerald-600" size={24} />}
          bg="bg-emerald-50"
        />
        <StatCard
          title="رکوردها"
          value={loading ? '-' : formatNumber(stats?.recordingCount ?? 0)}
          change="-۲٪"
          isPositive={false}
          icon={<BookOpen className="text-amber-600" size={24} />}
          bg="bg-amber-50"
        />
        <StatCard
          title="نرخ قبولی"
          value={loading ? '-' : `${stats?.passRate ?? 0}٪`}
          change="+۱٪"
          isPositive={true}
          icon={<GraduationCap className="text-purple-600" size={24} />}
          bg="bg-purple-50"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card className="h-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-lg text-slate-800">روند پیشرفت تحصیلی</h3>
              <select className="bg-slate-50 border border-slate-200 rounded-lg text-sm p-2 outline-none">
                <option>۶ ماه اخیر</option>
                <option>یک سال اخیر</option>
              </select>
            </div>
            <div className="h-[300px] w-full min-w-0" dir="ltr">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData.length > 0 ? chartData : [{ name: '-', score: 0, avg: 0 }]}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    labelStyle={{ color: '#64748b', marginBottom: '4px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#2563eb"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorScore)"
                    name="میانگین مدرسه"
                  />
                  <Line type="monotone" dataKey="avg" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" dot={false} name="میانگین استان" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div>
          <Card className="h-full">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </span>
                <h3 className="font-bold text-lg text-slate-800">کلاس‌های در حال اجرا</h3>
              </div>
            </div>
            <div className="space-y-4">
              {activeExams.length > 0 ? (
                activeExams.map((exam) => (
                  <div key={exam.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100 transition-colors hover:border-blue-200">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{exam.title}</h4>
                        <p className="text-xs text-slate-500 mt-1">{exam.class}</p>
                      </div>
                      <Badge variant="info">{exam.participants}</Badge>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>پیشرفت زمانی</span>
                        <span>{exam.progress}٪</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ${exam.progress === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`}
                          style={{ width: `${exam.progress}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-end">
                      <Link href="/admin/classes" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
                        مشاهده کلاس‌ها <Eye size={12} />
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-slate-500 text-sm py-4">کلاس فعالی وجود ندارد</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

const StatCard = ({ title, value, change, isPositive, icon, bg }: { title: string; value: string; change: string; isPositive: boolean; icon: React.ReactNode; bg: string }) => (
  <Card className="flex items-start justify-between p-6 hover:shadow-md transition-shadow">
    <div>
      <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
      <div className={`flex items-center mt-2 text-xs font-medium ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
        <span className="ms-1">{change}</span>
        <span className="mx-1 text-slate-400">نسبت به ماه قبل</span>
      </div>
    </div>
    <div className={`p-3 rounded-xl ${bg}`}>
      {icon}
    </div>
  </Card>
);
