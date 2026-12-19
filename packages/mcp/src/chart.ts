import { calculateChart, type ChartResult } from '@taoly/bazi';
import { chartTimeOf, type ChartTimeResult, type ClockBirth } from '@taoly/calendar';

export interface BaziChartInput extends ClockBirth {
  gender: 'Male' | 'Female';
  /** The year 流年 is read for. Defaults to the current year. */
  referenceYear?: number;
}
export interface DateOnlyInput {
  gender: 'Male' | 'Female';
  year: number; month: number; day: number;
  referenceYear?: number;
}

export type BaziChartOutput =
  | { time: Extract<ChartTimeResult, { status: 'ok' }>; chart: ChartResult }
  | Exclude<ChartTimeResult, { status: 'ok' }>
  | { time: null; chart: ChartResult };

/**
 * A chart from the clock time on the birth certificate. With a place, the day and hour follow true solar time
 * and summer time is checked; the answer may be a question (`needs-answer`) to put to the user first.
 * Without an hour, only the year, month and day pillars are cast.
 */
export function baziChart(input: BaziChartInput | DateOnlyInput): BaziChartOutput {
  const referenceYear = input.referenceYear ?? new Date().getFullYear();
  if (!('hour' in input)) {
    const { gender, year, month, day } = input;
    return { time: null, chart: calculateChart({ gender, year, month, day }, { referenceYear }) };
  }
  const { gender, referenceYear: _, ...clock } = input;
  const time = chartTimeOf(clock);
  if (time.status !== 'ok') return time;
  const t = time.chartTime;
  const chart = calculateChart({
    gender, year: t.year, month: t.month, day: t.day,
    time: { hour: t.hour, minute: t.minute, second: t.second }, termTime: time.termTime,
  }, { referenceYear });
  return { time, chart };
}
