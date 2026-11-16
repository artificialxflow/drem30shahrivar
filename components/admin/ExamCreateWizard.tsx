'use client';

import React from 'react';
import { Button } from '@/components/UIComponents';

export const EXAM_WIZARD_STEPS = [
  { id: 0, title: 'محتوا و عنوان' },
  { id: 1, title: 'مخاطب و بسته‌ها' },
  { id: 2, title: 'زمان و تنظیمات' },
  { id: 3, title: 'بازبینی' },
] as const;

type Props = {
  step: number;
  onStepChange: (step: number) => void;
  children: React.ReactNode;
  onSaveDraft?: () => void;
  onPublish?: () => void;
  saving?: boolean;
  canPublish?: boolean;
};

export function ExamCreateWizard({
  step,
  onStepChange,
  children,
  onSaveDraft,
  onPublish,
  saving,
  canPublish,
}: Props) {
  return (
    <div className="space-y-4">
      <ol className="flex flex-wrap gap-2">
        {EXAM_WIZARD_STEPS.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onStepChange(s.id)}
              className={`text-xs px-3 py-2 rounded-lg border transition-colors min-h-11 ${
                step === s.id
                  ? 'bg-primary/10 border-primary/30 text-primary font-medium'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {s.id + 1}. {s.title}
            </button>
          </li>
        ))}
      </ol>
      <div>{children}</div>
      <div className="sticky bottom-0 z-10 flex flex-col sm:flex-row gap-2 bg-white/95 backdrop-blur border-t border-slate-200 pt-3 pb-1 -mx-2 px-2">
        {step > 0 ? (
          <Button type="button" variant="outline" onClick={() => onStepChange(step - 1)} disabled={saving}>
            مرحله قبل
          </Button>
        ) : null}
        {step < EXAM_WIZARD_STEPS.length - 1 ? (
          <Button type="button" onClick={() => onStepChange(step + 1)} disabled={saving}>
            مرحله بعد
          </Button>
        ) : null}
        {onSaveDraft ? (
          <Button type="button" variant="ghost" onClick={onSaveDraft} disabled={saving}>
            {saving ? 'در حال ذخیره…' : 'ذخیره پیش‌نویس'}
          </Button>
        ) : null}
        {onPublish && step === EXAM_WIZARD_STEPS.length - 1 ? (
          <Button type="button" onClick={onPublish} disabled={saving || !canPublish} className="sm:mr-auto">
            {saving ? 'در حال ارسال…' : 'زمان‌بندی و انتشار'}
          </Button>
        ) : null}
      </div>
    </div>
  );
}