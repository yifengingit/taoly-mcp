import { calculateChart, type ChartResult, type WuXing } from '@taoly/bazi';
import { chartTimeOf, type ChartTimeResult, type ClockBirth } from '@taoly/calendar';
import { hehun, type HehunResult } from '@taoly/hehun';
import { ziweiChart, type ZiweiResult } from '@taoly/ziwei';

type Gender = 'Male' | 'Female';
type TimeOk = Extract<ChartTimeResult, { status: 'ok' }>;
type TimeNotOk = Exclude<ChartTimeResult, { status: 'ok' }>;

export interface BaziChartInput extends ClockBirth {
  gender: Gender;
  /** The year 流年 is read for. Defaults to the current year. */
  referenceYear?: number;
}
export interface DateOnlyInput {
  gender: Gender;
  year: number; month: number; day: number;
  referenceYear?: number;
}

export type BaziChartOutput =
  | { time: TimeOk; chart: ChartResult }
  | TimeNotOk
  | { time: null; chart: ChartResult };

/** The clock time turned into the birth the engines take: true solar time for the day and hour, termTime for solar terms. */
function timed(clock: ClockBirth): TimeNotOk | { time: TimeOk; birth: { year: number; month: number; day: number; time: { hour: number; minute: number; second: number }; termTime: TimeOk['termTime'] } } {
  const time = chartTimeOf(clock);
  if (time.status !== 'ok') return time;
  const t = time.chartTime;
  return { time, birth: { year: t.year, month: t.month, day: t.day, time: { hour: t.hour, minute: t.minute, second: t.second }, termTime: time.termTime } };
}

const thisYear = () => new Date().getFullYear();

/**
 * A chart from the clock time on the birth certificate. With a place, the day and hour follow true solar time
 * and summer time is checked; the answer may be a question (`needs-answer`) to put to the user first.
 * Without an hour, only the year, month and day pillars are cast.
 */
export function baziChart(input: BaziChartInput | DateOnlyInput): BaziChartOutput {
  const referenceYear = input.referenceYear ?? thisYear();
  if (!('hour' in input)) {
    const { gender, year, month, day } = input;
    return { time: null, chart: calculateChart({ gender, year, month, day }, { referenceYear }) };
  }
  const { gender, referenceYear: _, ...clock } = input;
  const t = timed(clock);
  if (!('birth' in t)) return t;
  return { time: t.time, chart: calculateChart({ gender, ...t.birth }, { referenceYear }) };
}

export interface ZiweiChartInput extends ClockBirth {
  gender: Gender;
  /** Show the 流年, 小限 and 流月 of this year. */
  luckYear?: number;
}

/** A 紫微斗数 chart from the clock time, the same time handling as baziChart. */
export function ziweiChartOf(input: ZiweiChartInput): { time: TimeOk; chart: ZiweiResult } | TimeNotOk {
  const { gender, luckYear, ...clock } = input;
  const t = timed(clock);
  if (!('birth' in t)) return t;
  return { time: t.time, chart: ziweiChart({ gender, ...t.birth }, luckYear === undefined ? {} : { year: luckYear }) };
}

export interface HehunSide extends ClockBirth { xiYong?: WuXing[] }

/** 合婚 from two clock times. If either time needs an answer first, says whose. */
export function hehunOf(input: { man: HehunSide; woman: HehunSide; referenceYear?: number }):
  | { time: { man: TimeOk; woman: TimeOk }; match: HehunResult }
  | (TimeNotOk & { who: 'man' | 'woman' }) {
  const sides = (['man', 'woman'] as const).map(who => {
    const { xiYong, ...clock } = input[who];
    return { who, xiYong, t: timed(clock) };
  });
  for (const { who, t } of sides) if (!('birth' in t)) return { ...t, who };
  const [man, woman] = sides.map(({ xiYong, t }) => {
    if (!('birth' in t)) throw new Error('unreachable');
    return { time: t.time, person: { birth: t.birth, ...(xiYong && { xiYong }) } };
  });
  return {
    time: { man: man.time, woman: woman.time },
    match: hehun({ man: man.person, woman: woman.person, referenceYear: input.referenceYear ?? thisYear() }),
  };
}
