'use client';

import React from 'react';
import { Card, Button, Badge, Input } from '@/components/UIComponents';

/** `[dev]` مرجع بصری ادمین v6 — کارت سفید روی پس‌زمینه slate-50 */
export default function AdminStyleGuidePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">راهنمای بصری ادمین (v6)</h1>
      <p className="text-sm text-slate-500">فونت: Vazirmatn · جهت: RTL · پس‌زمینه صفحه: slate-50</p>
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <h2 className="font-bold mb-3">کارت استاندارد</h2>
          <p className="text-sm text-slate-600">border-slate-200 · rounded-xl · shadow-sm · p-6</p>
        </Card>
        <Card className="bg-slate-50 border-dashed">
          <h2 className="font-bold mb-3">دکمه‌ها</h2>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm">اصلی</Button>
            <Button size="sm" variant="outline">outline</Button>
          </div>
        </Card>
      </div>
      <Card>
        <h2 className="font-bold mb-3">Badge و Input</h2>
        <div className="flex gap-2 flex-wrap mb-4">
          <Badge variant="success">موفق</Badge>
          <Badge variant="warning">هشدار</Badge>
          <Badge variant="info">اطلاع</Badge>
        </div>
        <Input label="نمونه" placeholder="متن RTL" />
      </Card>
    </div>
  );
}
