'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, Button, Tabs, Badge, Input, Table } from '@/components/UIComponents';
import { Plus, FileText, Activity, PieChart, Clock3, Upload, Users, Lock, Unlock, Filter, Search } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';

const PdfPlaceholder = dynamic(() => import('@/components/pdf/PdfPlaceholder'), {
  ssr: false,
  loading: () => <div className="text-xs text-slate-500">در حال بارگذاری پیش‌نمایش PDF...</div>,
});

type ExamStatus = 'scheduled' | 'ongoing' | 'finished';

interface ExamItem {
  id: number;
  title: string;
  audience: string;
  startAt: string;
  endAt: string;
  status: ExamStatus;
  showAnswerAfterEnd: boolean;
}

export default function ExamsPage() {
  const [form, setForm] = useState({
    title: '',
    audience: '',
    startAt: '',
    endAt: '',
    answerKey: '',
    questionPdfName: '',
    answerPdfName: '',
  });
  const [exams, setExams] = useState<ExamItem[]>([
    { id: 1, title: 'ریاضی جامع دهم', audience: '۱۰ تجربی الف', startAt: '۱۴۰۳/۰۹/۲۵ ۱۰:۰۰', endAt: '۱۴۰۳/۰۹/۲۵ ۱۲:۰۰', status: 'ongoing', showAnswerAfterEnd: true },
    { id: 2, title: 'فیزیک فصل ۲', audience: '۱۱ ریاضی ب', startAt: '۱۴۰۳/۰۹/۲۶ ۱۴:۰۰', endAt: '۱۴۰۳/۰۹/۲۶ ۱۵:۳۰', status: 'scheduled', showAnswerAfterEnd: false },
    { id: 3, title: 'زیست‌شناسی گیاهی', audience: '۱۲ تجربی', startAt: '۱۴۰۳/۰۹/۲۰ ۱۰:۰۰', endAt: '۱۴۰۳/۰۹/۲۰ ۱۲:۰۰', status: 'finished', showAnswerAfterEnd: true },
  ]);
  const students = useMemo(() => [
    { id: 1, name: 'آرمان ایازیان', grade: '۱۰', checked: false },
    { id: 2, name: 'آمیتیس عبادی', grade: '۱۰', checked: false },
    { id: 3, name: 'امیر حسین عباس پور', grade: '۱۰', checked: true },
  ], []);
  const packList = [
    { id: 1, title: 'فیزیک دوازدهم نوسان تا موج 1', lesson: 'فیزیک ۳', grade: 'دوازدهم', booklet: 3, coefficient: 12, missing: false },
    { id: 2, title: 'شیمی یازدهم 2گاز کنکور سراسری', lesson: 'شیمی 2', grade: 'یازدهم', booklet: 2, coefficient: 9, missing: true },
  ];

  React.useEffect(() => {
    fetch('/api/admin/exams')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.exams) && d.exams.length > 0) {
          setExams(
            d.exams.map((e: any, index: number) => ({
              id: index + 1,
              title: e.title,
              audience: e.audience,
              startAt: new Date(e.startAt).toLocaleString(),
              endAt: new Date(e.endAt).toLocaleString(),
              status: e.status === 'finished' ? 'finished' : e.status === 'ongoing' ? 'ongoing' : 'scheduled',
              showAnswerAfterEnd: Boolean(e.answerPdfName),
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const saveExam = async () => {
    const res = await fetch('/api/admin/exams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (!res.ok) return;
    await trackAction('exams.create', 'success', 'admin/exams', { title: form.title });
    const d = await fetch('/api/admin/exams').then((r) => r.json());
    setExams(
      (d.exams || []).map((e: any, index: number) => ({
        id: index + 1,
        title: e.title,
        audience: e.audience,
        startAt: new Date(e.startAt).toLocaleString(),
        endAt: new Date(e.endAt).toLocaleString(),
        status: e.status === 'finished' ? 'finished' : e.status === 'ongoing' ? 'ongoing' : 'scheduled',
        showAnswerAfterEnd: Boolean(e.answerPdfName),
      }))
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">مرکز آزمون</h1>
          <p className="text-slate-500 text-sm mt-1">آپلود PDF، زمان‌بندی، قفل پاسخ‌نامه و درصدگیری سریع</p>
        </div>
      </div>

      {/* کارت‌های آمار آزمون */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="تعداد سوال" value="20" />
        <StatCard label="تعداد شرکت‌کنندگان" value="55" />
        <StatCard label="محاسبه غیبت" value="غیر فعال" warning />
      </div>

      {/* فرم ساخت آزمون */}
      <Card>
        <div className="flex items-start justify-between gap-4 flex-col lg:flex-row">
          <div className="flex-1 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">عنوان آزمون</label>
                <Input placeholder="مثلاً ریاضی جامع دهم" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-slate-500">گروه/کلاس هدف</label>
                <Input placeholder="۱۰ تجربی الف" value={form.audience} onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-slate-500">زمان شروع</label>
                <Input type="datetime-local" value={form.startAt} onChange={(e) => setForm((p) => ({ ...p, startAt: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-slate-500">زمان پایان</label>
                <Input type="datetime-local" value={form.endAt} onChange={(e) => setForm((p) => ({ ...p, endAt: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-500">مهلت ورود به آزمون (دقیقه)</label>
                <Input placeholder="۱۵" />
              </div>
              <div>
                <label className="text-xs text-slate-500">وقت اضافه (ثانیه)</label>
                <Input placeholder="۱۲۰" />
              </div>
              <div>
                <label className="text-xs text-slate-500">رشته تحصیلی</label>
                <Input placeholder="تجربی / ریاضی / انسانی" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border border-dashed border-slate-300 rounded-lg p-3">
                <p className="text-sm font-medium text-slate-800 flex items-center gap-2">
                  <Upload size={16} /> PDF سوالات
                </p>
                <p className="text-xs text-slate-500 mt-1">Drag & Drop یا انتخاب فایل</p>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => {
                  const name = window.prompt('نام فایل سوال');
                  if (name) setForm((p) => ({ ...p, questionPdfName: name }));
                }}>انتخاب فایل</Button>
              </div>
              <div className="border border-dashed border-slate-300 rounded-lg p-3">
                <p className="text-sm font-medium text-slate-800 flex items-center gap-2">
                  <Upload size={16} /> PDF پاسخ‌نامه (اختیاری)
                </p>
                <p className="text-xs text-slate-500 mt-1">برای نمایش پس از اتمام زمان</p>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => {
                  const name = window.prompt('نام فایل پاسخ‌نامه');
                  if (name) setForm((p) => ({ ...p, answerPdfName: name }));
                }}>انتخاب فایل</Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">کلید پاسخ (مثال: ABCD...)</label>
                <Input placeholder="مثلاً: ABBCCDA..." value={form.answerKey} onChange={(e) => setForm((p) => ({ ...p, answerKey: e.target.value }))} />
              </div>
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <label className="text-sm text-slate-700 flex items-center gap-2">
                  <Lock size={16} /> قفل پاسخ‌نامه تا پایان زمان
                </label>
                <Input type="checkbox" className="h-5 w-5" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <label className="text-sm text-slate-700 flex items-center gap-2">
                  جلوگیری از تکرار آزمون
                </label>
                <Input type="checkbox" className="h-5 w-5" />
              </div>
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <label className="text-sm text-slate-700 flex items-center gap-2">
                  محاسبه در میانگین
                </label>
                <Input type="checkbox" className="h-5 w-5" defaultChecked />
              </div>
            </div>

            <div className="border border-dashed border-slate-200 rounded-lg p-3">
              <p className="text-sm font-medium text-slate-800 mb-2">پیش‌نمایش PDF (Lazy Load)</p>
              <p className="text-xs text-slate-500 mb-3">پیش‌نمایش پس از انتخاب فایل و به صورت lazy بارگذاری می‌شود تا سرعت حفظ شود.</p>
              <PdfPlaceholder />
            </div>
          </div>

          <div className="w-full lg:w-72 shrink-0 space-y-3">
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
              <p className="text-sm font-bold text-blue-700 flex items-center gap-2">
                <Clock3 size={16} /> انتشار زمان‌بندی‌شده
              </p>
              <p className="text-xs text-blue-600 mt-1">آزمون در زمان شروع فعال می‌شود و در پایان جمع‌آوری می‌گردد.</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
              <p className="text-sm font-bold text-emerald-700 flex items-center gap-2">
                <Users size={16} /> چند آزمون همزمان
              </p>
              <p className="text-xs text-emerald-600 mt-1">امکان برگزاری چند آزمون در یک زمان برای کلاس‌های مختلف.</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>تعداد بسته انتخاب‌شده</span>
                <Badge variant="info">0</Badge>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>دانش‌آموزان انتخاب شده</span>
                <Badge variant="neutral">{students.filter(s => s.checked).length}</Badge>
              </div>
            </div>
            <Button icon={<Plus size={18} />} className="w-full" onClick={saveExam}>ذخیره و زمان‌بندی</Button>
          </div>
        </div>
      </Card>

      {/* انتخاب دانش‌آموزان و بسته‌ها */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-800">انتخاب دانش‌آموزان</h3>
            <Input placeholder="جستجو دانش‌آموز..." className="max-w-xs" />
          </div>
          <div className="space-y-2 text-sm">
            {students.map((st) => (
              <div key={st.id} className="flex items-center justify-between p-2 border border-slate-100 rounded-lg bg-slate-50">
                <div className="flex items-center gap-2">
                  <input type="checkbox" defaultChecked={st.checked} />
                  <span className="font-medium text-slate-800">{st.name}</span>
                </div>
                <Badge variant="neutral">{st.grade}</Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-800">انتخاب بسته سوال</h3>
            <Button size="sm" variant="outline" icon={<Search size={14} />}>جستجو بسته</Button>
          </div>
          <div className="space-y-2">
            {packList.map((pack) => (
              <div key={pack.id} className="p-3 border border-slate-100 rounded-lg bg-slate-50 flex items-center justify-between">
                <div className="flex flex-col gap-1 text-sm">
                  <span className="font-bold text-slate-800">{pack.title}</span>
                  <span className="text-xs text-slate-500">{pack.lesson} • {pack.grade}</span>
                  <span className="text-xs text-slate-500">دفترچه: {pack.booklet} • ضریب: {pack.coefficient}</span>
                </div>
                <div className="flex items-center gap-2">
                  {pack.missing ? <Badge variant="warning">ناقص</Badge> : <Badge variant="success">کامل</Badge>}
                  <input type="checkbox" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* لیست آزمون‌ها */}
      <Card>
        <h3 className="font-bold text-slate-800 mb-4">آزمون‌های زمان‌بندی شده</h3>
        <div className="space-y-3">
          {exams.map((exam) => (
            <div key={exam.id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 border border-slate-100 rounded-lg">
              <div className="space-y-1">
                <p className="font-bold text-slate-800">{exam.title}</p>
                <p className="text-xs text-slate-500">گروه: {exam.audience}</p>
                <p className="text-xs text-slate-500">شروع: {exam.startAt} • پایان: {exam.endAt}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={exam.status === 'ongoing' ? 'info' : exam.status === 'scheduled' ? 'neutral' : 'success'}>
                  {exam.status === 'ongoing' ? 'در حال برگزاری' : exam.status === 'scheduled' ? 'زمان‌بندی شده' : 'پایان یافته'}
                </Badge>
                <Badge variant={exam.showAnswerAfterEnd ? 'success' : 'warning'}>
                  {exam.showAnswerAfterEnd ? 'پاسخ‌نامه بعد از پایان' : 'پاسخ‌نامه قفل است'}
                </Badge>
                <Button variant="outline" size="sm">مشاهده</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Tabs 
        tabs={[
          {
            id: 'ongoing',
            label: 'در حال برگزاری',
            content: <LiveMonitor />
          },
          {
            id: 'archive',
            label: 'آرشیو آزمون‌ها',
            content: <ExamArchive />
          },
          {
            id: 'analysis',
            label: 'تحلیل و کارنامه',
            content: <ParticipantsTable />
          }
        ]}
      />
    </div>
  );
}

const LiveMonitor = () => {
  const students = [
    { id: 1, name: 'علی محمدی', progress: 45, status: 'online' },
    { id: 2, name: 'رضا کریمی', progress: 10, status: 'online' },
    { id: 3, name: 'مریم حسینی', progress: 0, status: 'offline' },
    { id: 4, name: 'سارا امینی', progress: 100, status: 'finished' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
       <div className="lg:col-span-2 space-y-4">
          <Card className="bg-slate-900 text-white border-none">
             <div className="flex justify-between items-center mb-8">
               <div>
                  <h3 className="text-xl font-bold">ریاضی جامع دهم</h3>
                  <p className="text-slate-400 text-sm mt-1">کلاس ۱۰۱ و ۱۰۲ • زمان باقی‌مانده: ۴۵:۰۰</p>
               </div>
               <Badge variant="success">در حال اجرا</Badge>
             </div>
             <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-white/10 p-4 rounded-xl">
                   <div className="text-3xl font-bold">۲۸</div>
                   <div className="text-xs text-slate-400 mt-1">حاضرین</div>
                </div>
                <div className="bg-white/10 p-4 rounded-xl">
                   <div className="text-3xl font-bold">۲</div>
                   <div className="text-xs text-slate-400 mt-1">غایبین</div>
                </div>
                <div className="bg-white/10 p-4 rounded-xl">
                   <div className="text-3xl font-bold">۱۲٪</div>
                   <div className="text-xs text-slate-400 mt-1">میانگین پیشرفت</div>
                </div>
             </div>
          </Card>

          <Card>
             <h3 className="font-bold text-slate-800 mb-4">وضعیت زنده دانش‌آموزان</h3>
             <div className="space-y-3">
               {students.map(std => (
                 <div key={std.id} className="flex items-center gap-4 p-3 border border-slate-100 rounded-lg">
                    <div className={`w-2 h-2 rounded-full ${std.status === 'online' ? 'bg-green-500' : std.status === 'finished' ? 'bg-blue-500' : 'bg-red-500'}`} />
                    <span className="w-32 font-medium text-sm text-slate-700">{std.name}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                       <div 
                         className="h-full bg-indigo-500 transition-all duration-500" 
                         style={{ width: `${std.progress}%` }} 
                       />
                    </div>
                    <span className="text-xs text-slate-500 w-10 text-left">{std.progress}%</span>
                 </div>
               ))}
             </div>
          </Card>
       </div>

       <div className="space-y-4">
          <Card>
             <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
               <Activity className="text-rose-500" size={20}/>
               گزارش تخلفات
             </h3>
             <div className="space-y-2">
                <div className="text-sm p-3 bg-rose-50 text-rose-700 rounded-lg border border-rose-100">
                   ⚠️ <b>رضا کریمی</b>: خروج از صفحه آزمون (۱۰:۱۵)
                </div>
                <div className="text-sm p-3 bg-rose-50 text-rose-700 rounded-lg border border-rose-100">
                   ⚠️ <b>رضا کریمی</b>: باز کردن تب جدید (۱۰:۱۶)
                </div>
             </div>
          </Card>
       </div>
    </div>
  );
};

const ExamArchive = () => (
  <div className="grid md:grid-cols-2 gap-4">
    {[1, 2, 3, 4, 5, 6].map(i => (
      <Card key={i} className="flex justify-between items-center">
         <div className="flex gap-4">
            <div className="bg-slate-100 p-3 rounded-xl text-slate-500">
               <FileText size={24} />
            </div>
            <div>
               <h4 className="font-bold text-slate-800">کوییز فیزیک فصل {i}</h4>
               <p className="text-xs text-slate-500 mt-1">برگزار شده در ۱۴ آبان</p>
            </div>
         </div>
         <Button variant="outline" size="sm" icon={<PieChart size={16}/>}>کارنامه</Button>
      </Card>
    ))}
  </div>
);

const ParticipantsTable = () => {
  const participants = [
    { id: 1, lesson: 'فیزیک ۳', count: 20, time: 30 },
    { id: 2, lesson: 'شیمی ۲', count: 20, time: 30 },
  ];
  const columns = [
    { header: 'درس', accessor: (r: any) => r.lesson },
    { header: 'تعداد سوال', accessor: (r: any) => r.count },
    { header: 'زمان (دقیقه)', accessor: (r: any) => r.time },
    { header: 'عملیات', accessor: () => <Button size="sm" variant="outline">سوالات</Button> },
  ];
  return (
    <Card>
      <h3 className="font-bold text-slate-800 mb-4">جدول شرکت‌کنندگان / درس</h3>
      <Table data={participants} columns={columns} />
    </Card>
  );
};

const StatCard = ({ label, value, warning = false }: { label: string; value: string; warning?: boolean }) => (
  <Card>
    <div className="text-xs text-slate-500">{label}</div>
    <div className={`text-xl font-bold ${warning ? 'text-amber-600' : 'text-slate-900'}`}>{value}</div>
  </Card>
);

