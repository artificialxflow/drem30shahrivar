'use client';

import { Card, Table, Badge, Button, Input } from '@/components/UIComponents';

type LeaderRow = {
  id: number;
  rank: number;
  name: string;
  grade: string;
  major: string;
  avg: number;
  absence: number;
};

const rows: LeaderRow[] = [
  { id: 1, rank: 1, name: 'امیر مهدی لاله آبادی', grade: 'دوازدهم', major: 'تجربی', avg: 77.87, absence: 0 },
  { id: 2, rank: 2, name: 'لیا طاهری', grade: 'دوازدهم', major: 'تجربی', avg: 77.43, absence: 1 },
  { id: 3, rank: 3, name: 'مهیار رضایی', grade: 'یازدهم', major: 'تجربی', avg: 64.33, absence: 23 },
  { id: 4, rank: 4, name: 'مبین صالحی', grade: 'دوازدهم', major: 'تجربی', avg: 62.75, absence: 8 },
];

export default function LeaderboardPage() {
  const columns = [
    { header: 'رتبه', accessor: (r: LeaderRow) => r.rank },
    { header: 'نام دانش‌آموز', accessor: (r: LeaderRow) => r.name },
    { header: 'پایه', accessor: (r: LeaderRow) => r.grade },
    { header: 'رشته', accessor: (r: LeaderRow) => r.major },
    { header: 'امتیاز میانگین', accessor: (r: LeaderRow) => r.avg.toFixed(2) },
    { header: 'تعداد غیبت', accessor: (r: LeaderRow) => r.absence },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">لیدربورد / جدول امتیازات</h1>
          <p className="text-slate-500 text-sm mt-1">فیلتر بازه زمانی، رشته و پایه</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled title="خروجی‌گیری در فاز بعدی پیاده‌سازی می‌شود">خروجی</Button>
          <Button size="sm" disabled title="به‌روزرسانی زنده در فاز بعدی پیاده‌سازی می‌شود">به‌روزرسانی</Button>
        </div>
      </div>

      <Card>
        <div className="grid md:grid-cols-3 gap-3 text-xs text-slate-600">
          <Input placeholder="از تاریخ" />
          <Input placeholder="تا تاریخ" />
          <div className="flex items-center gap-2">
            <Badge variant="info">بازه سریع: همه زمان‌ها</Badge>
            <Badge variant="neutral">ماه جاری</Badge>
          </div>
          <Input placeholder="رشته تحصیلی" />
          <Input placeholder="پایه تحصیلی" />
          <Input placeholder="جستجو نام دانش‌آموز" />
        </div>
        <div className="mt-4">
          <Table data={rows} columns={columns} />
        </div>
        <div className="flex justify-between items-center text-xs text-slate-500 mt-3">
          <span>پیجینیشن نمونه</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled title="پیجینیشن هنوز به API متصل نیست">قبلی</Button>
            <Button size="sm" variant="outline" disabled title="پیجینیشن هنوز به API متصل نیست">بعدی</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

