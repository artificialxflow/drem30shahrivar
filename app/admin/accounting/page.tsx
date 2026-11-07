'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Button, Input, Table } from '@/components/UIComponents';

type Service = { id: string; code: string; title: string; defaultPrice: number; unit: string };
type Charge = {
  id: string;
  userName: string;
  serviceTitle: string | null;
  amount: number;
  note: string | null;
  occurredAt: string;
};

export default function AccountingPage() {
  const [tab, setTab] = useState<'services' | 'charges'>('services');
  const [services, setServices] = useState<Service[]>([]);
  const [charges, setCharges] = useState<Charge[]>([]);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState(0);
  const [chargePhone, setChargePhone] = useState('');
  const [chargeAmount, setChargeAmount] = useState(0);
  const [chargeServiceId, setChargeServiceId] = useState('');
  const [chargeNote, setChargeNote] = useState('');

  const loadServices = useCallback(async () => {
    const d = await fetch('/api/admin/accounting/services').then((r) => r.json()).catch(() => ({ services: [] }));
    setServices(d.services || []);
  }, []);

  const loadCharges = useCallback(async () => {
    const d = await fetch('/api/admin/accounting/charges').then((r) => r.json()).catch(() => ({ charges: [] }));
    setCharges(d.charges || []);
  }, []);

  useEffect(() => {
    loadServices();
    loadCharges();
  }, [loadServices, loadCharges]);

  const addService = async () => {
    await fetch('/api/admin/accounting/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, title, defaultPrice: price }),
    });
    setCode('');
    setTitle('');
    setPrice(0);
    await loadServices();
  };

  const addCharge = async () => {
    const res = await fetch('/api/admin/accounting/charges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: chargePhone,
        serviceId: chargeServiceId || null,
        amount: chargeAmount,
        note: chargeNote || null,
      }),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      window.alert(e.error || 'خطا');
      return;
    }
    setChargePhone('');
    setChargeAmount(0);
    setChargeNote('');
    await loadCharges();
  };

  const serviceColumns = [
    { header: 'کد', accessor: (r: Service) => r.code },
    { header: 'خدمت', accessor: (r: Service) => r.title },
    { header: 'قیمت', accessor: (r: Service) => `${r.defaultPrice.toLocaleString('fa-IR')} ${r.unit}` },
  ];

  const chargeColumns = [
    { header: 'کاربر', accessor: (r: Charge) => r.userName },
    { header: 'خدمت', accessor: (r: Charge) => r.serviceTitle || '—' },
    { header: 'مبلغ', accessor: (r: Charge) => r.amount.toLocaleString('fa-IR') },
    { header: 'تاریخ', accessor: (r: Charge) => new Date(r.occurredAt).toLocaleDateString('fa-IR') },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">حسابداری</h1>
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          className={`px-4 py-2 text-sm rounded-lg ${tab === 'services' ? 'bg-primary/10 text-primary font-medium' : 'text-slate-600'}`}
          onClick={() => setTab('services')}
        >
          کاتالوگ خدمات
        </button>
        <button
          type="button"
          className={`px-4 py-2 text-sm rounded-lg ${tab === 'charges' ? 'bg-primary/10 text-primary font-medium' : 'text-slate-600'}`}
          onClick={() => setTab('charges')}
        >
          ثبت مصرف / بدهکار
        </button>
      </div>

      {tab === 'services' && (
        <>
          <Card className="grid md:grid-cols-4 gap-3 items-end">
            <Input placeholder="کد" value={code} onChange={(e) => setCode(e.target.value)} />
            <Input placeholder="عنوان خدمت" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Input type="number" placeholder="قیمت" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            <Button onClick={addService}>افزودن خدمت</Button>
          </Card>
          <Card>
            <Table columns={serviceColumns} data={services} />
          </Card>
        </>
      )}

      {tab === 'charges' && (
        <>
          <Card className="grid md:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <Input placeholder="موبایل کاربر" value={chargePhone} onChange={(e) => setChargePhone(e.target.value)} />
            <select
              className="h-10 border rounded-lg px-3 text-sm"
              value={chargeServiceId}
              onChange={(e) => setChargeServiceId(e.target.value)}
            >
              <option value="">— خدمت —</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
            <Input type="number" placeholder="مبلغ (ریال)" value={chargeAmount} onChange={(e) => setChargeAmount(Number(e.target.value))} />
            <Input placeholder="توضیح" value={chargeNote} onChange={(e) => setChargeNote(e.target.value)} />
            <Button onClick={addCharge}>ثبت</Button>
          </Card>
          <Card>
            <Table columns={chargeColumns} data={charges} />
            <p className="text-xs text-slate-500 mt-4">اقساط و مانده per-user — فاز بعدی.</p>
          </Card>
        </>
      )}
    </div>
  );
}
