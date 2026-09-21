import { Card, Badge, Button } from '@/components/UIComponents';
import { Calendar, BookOpen, CheckCircle2, Map, Filter } from 'lucide-react';

export default function StudentSchedulePage() {
  const roadmap = [
    { id: 1, title: 'فصل ۳ ریاضی (دنباله‌ها)', status: 'done', tests: 40, needClass: false },
    { id: 2, title: 'فیزیک فصل ۲ (الکتریسیته)', status: 'in-progress', tests: 25, needClass: true },
    { id: 3, title: 'شیمی آلی جلسه ۱', status: 'todo', tests: 0, needClass: false },
    { id: 4, title: 'ادبیات (آرایه‌ها)', status: 'in-progress', tests: 15, needClass: false },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">برنامه مطالعاتی</h1>
        <p className="text-slate-500 mt-1">برنامه هفتگی و ماهانه شما</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="text-primary" size={20} />
              <h2 className="text-lg font-bold text-slate-900">تقویم هفتگی</h2>
            </div>
            <div className="bg-slate-50 rounded-lg p-4 text-center">
              <p className="text-slate-500">تقویم شمسی در حال توسعه...</p>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Map className="text-primary" size={20} />
              <h2 className="text-lg font-bold text-slate-900">نقشه مطالعه (Roadmap)</h2>
            </div>
            <div className="flex items-center gap-3 mb-3">
              <Button variant="outline" size="sm" icon={<Filter size={14} />}>فیلتر وضعیت</Button>
              <Badge variant="success">تمام شده</Badge>
              <Badge variant="info">در حال مطالعه</Badge>
              <Badge variant="neutral">در صف</Badge>
              <Badge variant="warning">نیاز به کلاس</Badge>
            </div>
            <div className="space-y-3">
              {roadmap.map((item) => (
                <div key={item.id} className="p-3 border border-slate-100 rounded-lg flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-800">{item.title}</p>
                    <p className="text-xs text-slate-500">تعداد تست: {item.tests}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.status === 'done' && <Badge variant="success">انجام شد</Badge>}
                    {item.status === 'in-progress' && <Badge variant="info">در حال مطالعه</Badge>}
                    {item.status === 'todo' && <Badge variant="neutral">در صف</Badge>}
                    {item.needClass && <Badge variant="warning">نیاز به کلاس</Badge>}
                    <Button size="sm" variant="outline">ویرایش</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="text-primary" size={20} />
              <h2 className="text-lg font-bold text-slate-900">وضعیت هفتگی</h2>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg">
                <span className="text-sm font-medium text-emerald-900">درس‌های تمام شده</span>
                <span className="text-lg font-bold text-emerald-600">۱۲</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                <span className="text-sm font-medium text-amber-900">در حال مطالعه</span>
                <span className="text-lg font-bold text-amber-600">۵</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="text-sm font-medium text-slate-900">باقی‌مانده</span>
                <span className="text-lg font-bold text-slate-600">۸</span>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="text-emerald-600" size={20} />
              <h2 className="text-lg font-bold text-slate-900">خودارزیابی</h2>
            </div>
            <div className="space-y-2">
              <Button variant="outline" className="w-full">بلد نیستم 😕</Button>
              <Button variant="outline" className="w-full">نیاز به کلاس دارم 🙋‍♂️</Button>
              <Button variant="outline" className="w-full">مسلطم 😎</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

