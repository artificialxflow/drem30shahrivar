'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Button, Input, Table } from '@/components/UIComponents';

type Service = { id: string; code: string; title: string; defaultPrice: number; unit: string };

export default function AccountingPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState(0);

  const load = useCallback(async () => {
    const d = await fetch('/api/admin/accounting/services').then((r) => r.json()).catch(() => ({ services: [] }));
    setServices(d.services || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addService = async () => {
    await fetch('/api/admin/accounting/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, title, defaultPrice: price }),
    });
    setCode('');
    setTitle('');
    setPrice(0);
    await load();
  };

  const columns = [
    { header: 'کد', accessor: (r: Service) => r.code },
    { header: 'خدمت', accessor: (r: Service) => r.title },
    { header: 'قیمت', accessor: (r: Service) => `${r.defaultPrice.toLocaleString('fa-IR')} ${r.unit}` },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">حسابداری (MVP)</h1>
      <Card className="grid md:grid-cols-4 gap-3 items-end">
        <Input placeholder="کد" value={code} onChange={(e) => setCode(e.target.value)} />
        <Input placeholder="عنوان خدمت" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input type="number" placeholder="قیمت" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        <Button onClick={addService}>افزودن خدمت</Button>
      </Card>
      <Card>
        <Table columns={columns} data={services} />
        <p className="text-xs text-slate-500 mt-4">ثبت مصرف، قسط و مانده — فاز بعدی v6-3g.</p>
      </Card>
    </div>
  );
}
