'use client';

import { Card, Tabs, Table, Badge, Button, Column } from '@/components/UIComponents';
import { Search } from 'lucide-react';

type PackRow = {
  id: number;
  grade: string;
  lesson: string;
  packages: number;
  booklets: number;
  coefficient: number;
  missing?: number;
};

const packs: PackRow[] = [
  { id: 1, grade: 'دوازدهم', lesson: 'زیست ۳ شناسی', packages: 75, booklets: 3, coefficient: 12, missing: 3 },
  { id: 2, grade: 'یازدهم', lesson: 'زیست ۲ شناسی', packages: 43, booklets: 2, coefficient: 12 },
  { id: 3, grade: 'دهم', lesson: 'زیست ۱ شناسی', packages: 43, booklets: 1, coefficient: 12 },
  { id: 4, grade: 'دوازدهم', lesson: 'شیمی ۳', packages: 65, booklets: 2, coefficient: 9, missing: 1 },
  { id: 5, grade: 'یازدهم', lesson: 'شیمی ۲', packages: 42, booklets: 2, coefficient: 9 },
  { id: 6, grade: 'دهم', lesson: 'شیمی ۱', packages: 39, booklets: 2, coefficient: 9, missing: 1 },
  { id: 7, grade: 'دوازدهم', lesson: 'ریاضی ۳', packages: 74, booklets: 3, coefficient: 7, missing: 1 },
];

export default function QuestionPacksPage() {
  const columns: Column<PackRow>[] = [
    { header: 'پایه', accessor: (row: PackRow) => row.grade },
    { header: 'درس', accessor: (row: PackRow) => row.lesson },
    { header: 'تعداد بسته', accessor: (row: PackRow) => row.packages },
    { header: 'شماره دفترچه', accessor: (row: PackRow) => `#${row.booklets}` },
    { header: 'ضریب', accessor: (row: PackRow) => row.coefficient },
    { 
      header: 'وضعیت', 
      accessor: (row: PackRow) => row.missing ? (
        <Badge variant="warning">ناقص {row.missing}</Badge>
      ) : (
        <Badge variant="success">کامل</Badge>
      ) 
    },
    {
      header: 'فایل/بسته',
      accessor: () => <Badge variant="info">📄</Badge>
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">بسته‌های سوال</h1>
          <p className="text-slate-500 text-sm mt-1">فیلتر رشته/پایه و نمایش وضعیت ناقص بسته‌ها</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={<Search size={16} />}>جستجو بسته</Button>
          <Button>بسته جدید</Button>
        </div>
      </div>

      <Tabs
        tabs={[
          { id: 'tajrobi', label: 'تجربی', content: <PackTable data={packs} columns={columns} /> },
          { id: 'riazi', label: 'ریاضی', content: <PackTable data={packs} columns={columns} /> },
          { id: 'ensani', label: 'انسانی', content: <PackTable data={packs} columns={columns} /> },
        ]}
      />

      <Card>
        <h3 className="font-bold text-slate-800 mb-3">فرم بسته سوال</h3>
        <div className="grid md:grid-cols-3 gap-3 text-sm text-slate-700">
          <span>درس (انتخاب)</span>
          <span>نام بسته</span>
          <span>زمان پیش‌فرض (دقیقه)</span>
          <span>تعداد سوالات</span>
          <span>پاسخ‌های صحیح (گزینه‌ای ۱-۴)</span>
          <span>وضعیت ناقص/کامل</span>
        </div>
        <p className="text-xs text-slate-500 mt-3">* ورودی‌های فرم در این نسخه نمایشی هستند؛ اتصال به بک‌اند در فاز بعد.</p>
      </Card>
    </div>
  );
}

function PackTable({ data, columns }: { data: PackRow[]; columns: any[] }) {
  return (
    <Card>
      <div className="mb-3 flex flex-wrap gap-2 text-xs">
        <Badge variant="info">فیلتر پایه</Badge>
        <Badge variant="neutral">فیلتر درس</Badge>
        <Badge variant="warning">نمایش ناقص</Badge>
      </div>
      <Table data={data} columns={columns} />
      <div className="flex justify-between items-center text-xs text-slate-500 mt-3">
        <span>پیجینیشن نمونه</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline">قبلی</Button>
          <Button size="sm" variant="outline">بعدی</Button>
        </div>
      </div>
    </Card>
  );
}

