'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, Button, Input, Table, Modal } from '@/components/UIComponents';
import { useSubmitLock } from '@/lib/hooks/useSubmitLock';

type Service = { id: string; code: string; title: string; defaultPrice: number; unit: string };
type InstallmentPlan = {
  id: string;
  totalAmount: number;
  user: { name: string | null; phone: string };
  payments: { id: string; dueAt: string; amount: number; status: string; paidAt: string | null }[];
};

type Charge = {
  id: string;
  userId: string;
  userName: string;
  serviceTitle: string | null;
  amount: number;
  note: string | null;
  occurredAt: string;
};

export default function AccountingPage() {
  const [tab, setTab] = useState<'services' | 'charges' | 'installments'>('services');
  const [services, setServices] = useState<Service[]>([]);
  const [charges, setCharges] = useState<Charge[]>([]);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState(0);
  const [chargePhone, setChargePhone] = useState('');
  const [chargeAmount, setChargeAmount] = useState(0);
  const [chargeServiceId, setChargeServiceId] = useState('');
  const [chargeNote, setChargeNote] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupBalance, setLookupBalance] = useState<number | null>(null);
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [instPhone, setInstPhone] = useState('');
  const [instTotal, setInstTotal] = useState(0);
  const [instDue, setInstDue] = useState('');
  const [chargeConfirmOpen, setChargeConfirmOpen] = useState(false);
  const { submitting: chargeSubmitting, run: runChargeSubmit } = useSubmitLock();
  const { submitting: paymentSubmitting, run: runPaymentSubmit } = useSubmitLock();
  const [paymentConfirm, setPaymentConfirm] = useState<{
    paymentId: string;
    amount: number;
    dueAt: string;
    userName: string;
  } | null>(null);
  const loadServices = useCallback(async () => {
    const d = await fetch('/api/admin/accounting/services').then((r) => r.json()).catch(() => ({ services: [] }));
    setServices(d.services || []);
  }, []);

  const loadCharges = useCallback(async () => {
    const d = await fetch('/api/admin/accounting/charges').then((r) => r.json()).catch(() => ({ charges: [] }));
    setCharges(d.charges || []);
  }, []);

  const loadPlans = useCallback(async () => {
    const d = await fetch('/api/admin/accounting/installments').then((r) => r.json()).catch(() => ({ plans: [] }));
    setPlans(d.plans || []);
  }, []);

  useEffect(() => {
    loadServices();
    loadCharges();
    loadPlans();
  }, [loadServices, loadCharges, loadPlans]);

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

  const lookupBalanceByPhone = async () => {
    const phone = lookupPhone.trim();
    if (phone.length !== 11) return;
    const u = await fetch(`/api/admin/users?search=${encodeURIComponent(phone)}&limit=1`)
      .then((r) => r.json())
      .catch(() => ({ users: [] }));
    const user = u.users?.[0];
    if (!user?.id) {
      setLookupBalance(null);
      window.alert('کاربر یافت نشد');
      return;
    }
    const b = await fetch(`/api/admin/accounting/users/${user.id}/balance`).then((r) => r.json());
    setLookupBalance(b.balance ?? 0);
  };

  const submitPayment = () => {
    if (!paymentConfirm) return;
    void runPaymentSubmit(async () => {
      const res = await fetch('/api/admin/accounting/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: paymentConfirm.paymentId }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        window.alert(e.error || 'خطا در ثبت پرداخت');
        return;
      }
      setPaymentConfirm(null);
      await loadPlans();
    });
  };

  const submitCharge = () => {
    void runChargeSubmit(async () => {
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
      setChargeConfirmOpen(false);
      setChargePhone('');
      setChargeAmount(0);
      setChargeNote('');
      await loadCharges();
    });
  };

  const addCharge = () => {
    if (chargePhone.trim().length !== 11 || !Number.isFinite(chargeAmount) || chargeAmount === 0) {
      window.alert('شماره ۱۱ رقمی و مبلغ معتبر وارد کنید');
      return;
    }
    setChargeConfirmOpen(true);
  };

  const serviceColumns = [
    { header: 'کد', accessor: (r: Service) => r.code },
    { header: 'خدمت', accessor: (r: Service) => r.title },
    { header: 'قیمت', accessor: (r: Service) => `${r.defaultPrice.toLocaleString('fa-IR')} ${r.unit}` },
  ];

  const chargeColumns = [
    {
      header: 'کاربر',
      accessor: (r: Charge) =>
        r.userId ? (
          <Link href={`/admin/accounting/${r.userId}`} className="text-primary hover:underline">
            {r.userName}
          </Link>
        ) : (
          r.userName
        ),
    },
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
        <button
          type="button"
          className={`px-4 py-2 text-sm rounded-lg ${tab === 'installments' ? 'bg-primary/10 text-primary font-medium' : 'text-slate-600'}`}
          onClick={() => setTab('installments')}
        >
          اقساط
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
          <p className="text-xs text-slate-500">
            ابطال بدهی از API با سند معکوس انجام می‌شود؛ حذف فیزیکی رکورد ثبت‌شده نداریم.
          </p>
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
            <Button onClick={addCharge} disabled={chargeSubmitting}>
              ثبت
            </Button>
          </Card>
          <Card className="grid md:grid-cols-3 gap-3 items-end mb-4">
            <Input placeholder="موبایل برای مانده" value={lookupPhone} onChange={(e) => setLookupPhone(e.target.value)} />
            <Button variant="outline" onClick={lookupBalanceByPhone}>مانده بدهکار</Button>
            {lookupBalance != null && (
              <p className="text-sm font-bold text-slate-800">{lookupBalance.toLocaleString('fa-IR')} ریال</p>
            )}
          </Card>
          <Card>
            <Table columns={chargeColumns} data={charges} />
          </Card>
        </>
      )}

      {tab === 'installments' && (
        <>
          <Card className="grid md:grid-cols-4 gap-3 items-end">
            <Input placeholder="موبایل" value={instPhone} onChange={(e) => setInstPhone(e.target.value)} />
            <Input type="number" placeholder="مبلغ کل" value={instTotal} onChange={(e) => setInstTotal(Number(e.target.value))} />
            <Input type="date" value={instDue} onChange={(e) => setInstDue(e.target.value)} />
            <Button
              onClick={async () => {
                await fetch('/api/admin/accounting/installments', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    phone: instPhone,
                    totalAmount: instTotal,
                    payments: instDue ? [{ dueAt: instDue, amount: instTotal }] : [],
                  }),
                });
                setInstPhone('');
                setInstTotal(0);
                setInstDue('');
                await loadPlans();
              }}
            >
              ایجاد طرح
            </Button>
          </Card>
          <Card className="space-y-3">
            {plans.map((p) => (
              <div key={p.id} className="border border-slate-100 rounded-lg p-3 text-sm">
                <p className="font-bold">{p.user.name || p.user.phone}</p>
                <p className="text-slate-500">کل: {p.totalAmount.toLocaleString('fa-IR')}</p>
                {p.payments.map((pay) => (
                  <div key={pay.id} className="flex justify-between items-center mt-2">
                    <span>
                      {new Date(pay.dueAt).toLocaleDateString('fa-IR')} — {pay.amount.toLocaleString('fa-IR')}
                    </span>
                    {pay.status === 'paid' ? (
                      <span className="text-emerald-600 text-xs">پرداخت‌شده</span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={paymentSubmitting}
                        onClick={() =>
                          setPaymentConfirm({
                            paymentId: pay.id,
                            amount: pay.amount,
                            dueAt: pay.dueAt,
                            userName: p.user.name || p.user.phone,
                          })
                        }
                      >
                        ثبت پرداخت
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ))}
            {plans.length === 0 && <p className="text-slate-500 text-center py-4">طرح اقساطی نیست.</p>}
          </Card>
        </>
      )}

      <Modal
        isOpen={Boolean(paymentConfirm)}
        onClose={() => !paymentSubmitting && setPaymentConfirm(null)}
        title="تأیید ثبت پرداخت قسط"
      >
        {paymentConfirm ? (
          <>
            <ul className="text-sm text-slate-700 space-y-2 mb-4">
              <li>کاربر: {paymentConfirm.userName}</li>
              <li>مبلغ: {paymentConfirm.amount.toLocaleString('fa-IR')} ریال</li>
              <li>سررسید: {new Date(paymentConfirm.dueAt).toLocaleDateString('fa-IR')}</li>
            </ul>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPaymentConfirm(null)} disabled={paymentSubmitting}>
                انصراف
              </Button>
              <Button onClick={submitPayment} disabled={paymentSubmitting}>
                {paymentSubmitting ? 'در حال ثبت…' : 'تأیید و ثبت'}
              </Button>
            </div>
          </>
        ) : null}
      </Modal>

      <Modal
        isOpen={chargeConfirmOpen}
        onClose={() => !chargeSubmitting && setChargeConfirmOpen(false)}
        title="تأیید ثبت بدهکار"
      >
        <ul className="text-sm text-slate-700 space-y-2 mb-4">
          <li>کاربر (موبایل): {chargePhone}</li>
          <li>مبلغ: {chargeAmount.toLocaleString('fa-IR')} ریال</li>
          <li>خدمت: {services.find((s) => s.id === chargeServiceId)?.title ?? '—'}</li>
          {chargeNote ? <li>توضیح: {chargeNote}</li> : null}
        </ul>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setChargeConfirmOpen(false)} disabled={chargeSubmitting}>
            انصراف
          </Button>
          <Button onClick={submitCharge} disabled={chargeSubmitting}>
            {chargeSubmitting ? 'در حال ثبت…' : 'تأیید و ثبت'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
