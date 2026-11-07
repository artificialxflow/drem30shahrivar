'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, Button, Table } from '@/components/UIComponents';

export default function AccountingUserPage() {
  const params = useParams();
  const userId = String(params.userId || '');
  const [data, setData] = useState<{
    user?: { name: string | null; phone: string };
    balance?: number;
  } | null>(null);
  const [charges, setCharges] = useState<
    { id: string; amount: number; occurredAt: string; note: string | null; serviceTitle: string | null }[]
  >([]);

  useEffect(() => {
    if (!userId) return;
    fetch(`/api/admin/accounting/users/${userId}/balance`)
      .then((r) => r.json())
      .then(setData);
    fetch('/api/admin/accounting/charges')
      .then((r) => r.json())
      .then((d) => {
        const rows = (d.charges || []).filter((c: { userId?: string }) => c.userId === userId);
        setCharges(rows);
      });
  }, [userId]);

  return (
    <div className="space-y-6">
      <Link href="/admin/accounting"><Button variant="outline" size="sm">بازگشت</Button></Link>
      <h1 className="text-2xl font-bold">حساب کاربر</h1>
      <Card>
        <p className="font-medium">{data?.user?.name || data?.user?.phone || '—'}</p>
        <p className="text-lg font-bold mt-2">مانده: {(data?.balance ?? 0).toLocaleString('fa-IR')} ریال</p>
      </Card>
      <Card>
        <Table
          columns={[
            { header: 'مبلغ', accessor: (r) => r.amount.toLocaleString('fa-IR') },
            { header: 'خدمت', accessor: (r) => r.serviceTitle || '—' },
            { header: 'تاریخ', accessor: (r) => new Date(r.occurredAt).toLocaleDateString('fa-IR') },
          ]}
          data={charges}
        />
      </Card>
    </div>
  );
}
