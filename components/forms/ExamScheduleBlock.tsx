'use client';

import { Card } from '@/components/UIComponents';
import { IranDateTimeField } from '@/components/forms/IranDateTimeField';
import { JalaliQuickTimeChips } from '@/components/forms/JalaliQuickTimeChips';

type Props = {
  startAt: string;
  endAt: string;
  onStartChange: (v: string) => void;
  onEndChange: (v: string) => void;
};

export function ExamScheduleBlock({ startAt, endAt, onStartChange, onEndChange }: Props) {
  return (
    <Card className="!p-4 bg-gradient-to-br from-slate-50/80 to-white border-slate-200" noPadding>
      <div className="p-4 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800">زمان‌بندی آزمون</h3>
          <p className="text-xs text-slate-500 mt-0.5">همه زمان‌ها به وقت تهران ذخیره می‌شوند.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <IranDateTimeField
            label="زمان شروع"
            value={startAt}
            onChange={onStartChange}
            placeholder="مثلاً امروز ساعت ۰۹:۰۰"
          />
          <IranDateTimeField
            label="زمان پایان"
            value={endAt}
            onChange={onEndChange}
            placeholder="مثلاً دو ساعت بعد از شروع"
          />
        </div>
        <JalaliQuickTimeChips value={startAt} onChange={onStartChange} />
      </div>
    </Card>
  );
}
