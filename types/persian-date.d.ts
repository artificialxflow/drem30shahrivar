declare module 'persian-date' {
  class PersianDate {
    constructor(date?: Date | string | number | PersianDate);
    format(format?: string): string;
    toDate(): Date;
    valueOf(): number;
    toString(): string;
    year(): number;
    month(): number;
    date(): number;
    day(): number;
    hour(): number;
    minute(): number;
    second(): number;
    add(amount: number, unit: 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'): PersianDate;
    subtract(amount: number, unit: 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'): PersianDate;
    isBefore(date: PersianDate | Date): boolean;
    isAfter(date: PersianDate | Date): boolean;
    isSame(date: PersianDate | Date): boolean;
  }
  export = PersianDate;
}

