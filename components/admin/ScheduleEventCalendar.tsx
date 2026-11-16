'use client';

import React, { useMemo } from 'react';
import PersianDate from 'persian-date';
import {
  jalaliAt,
  jalaliDaysInMonth,
  jalaliMonthTitle,
  shiftJalaliMonth,
} from '@/lib/datetime/jalali';

type CalEvent = { id: string; title: string; startAt: string; classGroup: string | null };

type Props = {
  events: CalEvent[];
  year: number;
  month: number;
  onMonthChange: (year: number, month: number) => void;
  selectedYmd: string | null;
  onSelectDay: (ymd: string | null) => void;
};

export function toJalaliYmd(iso: string): string {
  const p = new PersianDate(new Date(iso));
  return `${p.year()}-${p.month()}-${p.date()}`;
}

const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

export function ScheduleEventCalendar({
  events,
  year,
  month,
  onMonthChange,
  selectedYmd,
  onSelectDay,
}: Props) {
  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    events.forEach((e) => {
      const key = toJalaliYmd(e.startAt);
      const list = map.get(key) || [];
      list.push(e);
      map.set(key, list);
    });
    return map;
  }, [events]);

  const { title, cells } = useMemo(() => {
    const daysInMonth = jalaliDaysInMonth(year, month);
    const first = jalaliAt(year, month, 1);
    const startWeekday = first.day();
    const monthName = jalaliMonthTitle(year, month);
    const blanks = (startWeekday + 1) % 7;
    const grid: { day: number | null; ymd: string | null }[] = [];
    for (let i = 0; i < blanks; i++) grid.push({ day: null, ymd: null });
    for (let d = 1; d <= daysInMonth; d++) {
      grid.push({ day: d, ymd: `${year}-${month}-${d}` });
    }
    while (grid.length % 7 !== 0) grid.push({ day: null, ymd: null });
    return { title: monthName, cells: grid };
  }, [year, month]);

  const prevMonth = () => {
    const next = shiftJalaliMonth(year, month, -1);
    onMonthChange(next.year, next.month);
  };

  const nextMonth = () => {
    const next = shiftJalaliMonth(year, month, 1);
    onMonthChange(next.year, next.month);
  };

  return (
    <div className="border border-slate-200 rounded-xl p-3 bg-white">
      <div className="flex items-center justify-between mb-3">
        <button type="button" className="text-sm px-2 py-1 rounded hover:bg-slate-100" onClick={prevMonth}>
          ماه قبل
        </button>
        <p className="text-sm font-bold text-slate-800">{title}</p>
        <button type="button" className="text-sm px-2 py-1 rounded hover:bg-slate-100" onClick={nextMonth}>
          ماه بعد
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-500 mb-1">
        {WEEKDAYS.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (cell.day == null) return <div key={`e-${idx}`} className="min-h-10" />;
          const ymd = cell.ymd!;
          const count = eventsByDay.get(ymd)?.length ?? 0;
          const selected = selectedYmd === ymd;
          return (
            <button
              key={ymd}
              type="button"
              onClick={() => onSelectDay(selected ? null : ymd)}
              className={`min-h-10 rounded-lg text-xs flex flex-col items-center justify-center gap-0.5 border ${
                selected
                  ? 'border-primary bg-primary/10 text-primary font-bold'
                  : count
                    ? 'border-emerald-200 bg-emerald-50/80 text-slate-800'
                    : 'border-transparent hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span>{cell.day}</span>
              {count > 0 ? <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title={`${count} رویداد`} /> : null}
            </button>
          );
        })}
      </div>
      {selectedYmd ? (
        <p className="text-xs text-slate-600 mt-3">
          فیلتر روز: {selectedYmd.replace(/-/g, '/')} —{' '}
          <button type="button" className="text-primary" onClick={() => onSelectDay(null)}>
            نمایش همه
          </button>
        </p>
      ) : null}
    </div>
  );
}