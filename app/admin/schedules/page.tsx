'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, Button, Table } from '@/components/UIComponents';
import { AssignmentStatusBadges, type AssignmentCounts } from '@/components/admin/AssignmentStatusBadges';
import { Copy, Edit3, Trash2 } from 'lucide-react';

type PlanRow = {
  id: string;
  studentId: string;
  studentName: string;
  gradeKey?: string;
  startAt: string;
  dueAt: string;
  assignmentCounts: AssignmentCounts;
};

export default function SchedulesPage() {
  const [plans, setPlans] = useState<PlanRow[]>([]);

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/schedules').then((r) => r.json()).catch(() => ({ plans: [] }));
    setPlans(d.plans || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: string) => {
    if (!window.confirm('حذف برنامه؟')) return;
    await fetch(`/api/admin/schedules/plans/${id}`, { method: 'DELETE' });
    await load();
  };

  const duplicate = async (id: string) => {
    await fetch(`/api/admin/schedules/plans/${id}?action=duplicate`, { method: 'POST' });
    await load();
  };

  const columns = [
    { header: 'دانش‌آموز', accessor: (r: PlanRow) => r.studentName },
    {
      header: 'وضعیت تکالیف',
      accessor: (r: PlanRow) => <AssignmentStatusBadges counts={r.assignmentCounts} />,
    },
    { header: 'شروع', accessor: (r: PlanRow) => new Date(r.startAt).toLocaleDateString('fa-IR') },
    { header: 'مهلت', accessor: (r: PlanRow) => new Date(r.dueAt).toLocaleDateString('fa-IR') },
    {
      header: 'عملیات',
      accessor: (r: PlanRow) => (
        <div className="flex gap-1">
          <Link href={`/admin/schedules/planning?studentId=${r.studentId}`}>
            <Button size="sm" variant="ghost" icon={<Edit3 size={14} />} />
          </Link>
          <Button size="sm" variant="ghost" icon={<Copy size={14} />} onClick={() => duplicate(r.id)} />
          <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => remove(r.id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">برنامه‌ریزی دانش‌آموزان</h1>
          <p className="text-slate-500 text-sm mt-1">لیست برنامه فردی و وضعیت تکالیف</p>
        </div>
        <Link href="/admin/schedules/scheduling">
          <Button>زمان‌بندی جدید</Button>
        </Link>
      </div>
      <Card>
        {plans.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">
            هنوز برنامه فردی ثبت نشده. از «زمان‌بندی جدید» شروع کنید.
          </p>
        ) : (
          <Table columns={columns} data={plans} />
        )}
      </Card>
    </div>
  );
}
