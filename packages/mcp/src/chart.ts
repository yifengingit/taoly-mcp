import { readBazi, type BaziInput, type BaziReading } from '@taoly/bazi';
import type { ClockBirth, ClockFailure } from '@taoly/calendar';
import { readHehun, type HehunSide } from '@taoly/hehun';
import { readZiwei } from '@taoly/ziwei';

export type { HehunSide };
/** `referenceYear` is the year 流年 is read for. Defaults to the current year. */
export type BaziChartInput = BaziInput & { referenceYear?: number };
/** `luckYear` shows the 流年, 小限 and 流月 of that year. */
export type ZiweiChartInput = ClockBirth & { gender: 'Male' | 'Female'; luckYear?: number };
export type BaziChartOutput = ClockFailure | BaziReading;

const thisYear = () => new Date().getFullYear();

/** A chart from the clock time on the birth certificate, or from the date alone when the hour is unknown. */
export const baziChart = ({ referenceYear = thisYear(), ...input }: BaziChartInput): BaziChartOutput => readBazi(input, { referenceYear });

/** A 紫微斗数 chart from the clock time, the same time handling as baziChart. */
export const ziweiChartOf = ({ luckYear, ...birth }: ZiweiChartInput) => readZiwei(birth, luckYear === undefined ? {} : { year: luckYear });

/** 合婚 from two clock times. If either time needs an answer first, says whose. */
export const hehunOf = ({ referenceYear = thisYear(), ...pair }: { man: HehunSide; woman: HehunSide; referenceYear?: number }) =>
  readHehun({ ...pair, referenceYear });
