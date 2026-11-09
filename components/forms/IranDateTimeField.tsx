'use client';

import React from 'react';
import 'react-multi-date-picker/styles/colors/teal.css';
import DatePicker, { type DateObject } from 'react-multi-date-picker';
import TimePicker from 'react-multi-date-picker/plugins/time_picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import {
  dateObjectToIsoTehran,
  formatIsoTehranLabel,
  isoTehranToDateObject,
} from '@/lib/datetime/iran';

type Props = {
  label: string;
  value: string;
  onChange: (isoTehran: string) => void;
  /** فقط تاریخ بدون ساعت */
  dateOnly?: boolean;
};

const selectClass =
  'w-full rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30';

export function IranDateTimeField({ label, value, onChange, dateOnly = false }: Props) {
  const pickerValue = isoTehranToDateObject(value);

  const handleChange = (v: DateObject | null) => {
    if (!v) return;
    onChange(dateObjectToIsoTehran(v));
  };

  return (
    <div className="space-y-1">
      <label className="text-xs text-slate-500 block">{label}</label>
      <p className="text-[10px] text-slate-400">به وقت تهران</p>
      <DatePicker
        value={pickerValue}
        onChange={handleChange}
        calendar={persian}
        locale={persian_fa}
        calendarPosition="bottom-right"
        format={dateOnly ? 'YYYY/MM/DD' : 'YYYY/MM/DD HH:mm'}
        plugins={dateOnly ? [] : [<TimePicker key="t" position="bottom" hideSeconds />]}
        containerClassName="w-full"
        inputClass={selectClass}
        className="rmdp-rtl"
        editable={false}
      />
      {value ? (
        <p className="text-[11px] text-slate-600" dir="rtl">
          {formatIsoTehranLabel(value)}
        </p>
      ) : null}
    </div>
  );
}
