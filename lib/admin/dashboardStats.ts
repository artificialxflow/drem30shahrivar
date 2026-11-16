export type KpiTrend = {
  percent: number | null;
  trendAvailable: boolean;
  periodLabel: string;
  /** تعداد/مقدار دوره جاری (۳۰ روز اخیر) */
  currentPeriod?: number;
  /** تعداد/مقدار دوره قبلی */
  previousPeriod?: number;
  /** تغییر مطلق بین دو دوره */
  absoluteDelta?: number;
};

/** درصد تغییر نسبت به دوره قبلی؛ اگر قبلی صفر باشد و جاری مثبت، ۱۰۰٪ */
export function computeKpiTrend(currentPeriodCount: number, previousPeriodCount: number): KpiTrend {
  const periodLabel = 'نسبت به ۳۰ روز قبل';
  if (currentPeriodCount === 0 && previousPeriodCount === 0) {
    return { percent: null, trendAvailable: false, periodLabel };
  }
  const absoluteDelta = currentPeriodCount - previousPeriodCount;
  if (previousPeriodCount === 0) {
    return {
      percent: currentPeriodCount > 0 ? 100 : 0,
      trendAvailable: currentPeriodCount > 0,
      periodLabel,
      currentPeriod: currentPeriodCount,
      previousPeriod: previousPeriodCount,
      absoluteDelta,
    };
  }
  const percent = Math.round(((currentPeriodCount - previousPeriodCount) / previousPeriodCount) * 1000) / 10;
  return {
    percent,
    trendAvailable: true,
    periodLabel,
    currentPeriod: currentPeriodCount,
    previousPeriod: previousPeriodCount,
    absoluteDelta,
  };
}

export function computeRateTrend(currentRate: number, previousRate: number): KpiTrend {
  const periodLabel = 'نسبت به ۳۰ روز قبل';
  if (currentRate === 0 && previousRate === 0) {
    return { percent: null, trendAvailable: false, periodLabel };
  }
  const delta = Math.round((currentRate - previousRate) * 10) / 10;
  return {
    percent: delta,
    trendAvailable: true,
    periodLabel,
    currentPeriod: currentRate,
    previousPeriod: previousRate,
    absoluteDelta: delta,
  };
}

export type ChartPoint = { name: string; score: number; avg: number };

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const FA_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

export function bucketAverageScores(
  samples: { score: number; at: Date }[],
  rangeMonths: number,
  overallAvg: number,
): ChartPoint[] {
  const now = new Date();
  const buckets: Record<string, number[]> = {};
  for (let i = rangeMonths - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets[monthKey(d)] = [];
  }
  for (const s of samples) {
    const k = monthKey(s.at);
    if (buckets[k]) buckets[k].push(s.score);
  }
  return Object.keys(buckets).map((k) => {
    const [, m] = k.split('-').map(Number);
    const vals = buckets[k];
    const score =
      vals.length > 0 ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0;
    return {
      name: FA_MONTHS[(m || 1) - 1] ?? k,
      score,
      avg: overallAvg,
    };
  });
}

export function parseStatsRange(param: string | null): { key: '6m' | '1y'; months: number; label: string } {
  if (param === '1y') return { key: '1y', months: 12, label: 'یک سال اخیر' };
  return { key: '6m', months: 6, label: '۶ ماه اخیر' };
}