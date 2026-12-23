import { Solar } from 'lunar-typescript';
import { parseBirth, readClock, type Alternative, type BirthGender, type BirthInput, type ClockBirth, type ClockFailure, type ClockReading, type Rule, type TimedBirth, type TimeRule } from '@taoly/calendar';
import { place } from './engine';
import { toMoment } from './moment';
import { ZIWEI_RULES, type ZiweiRule } from './rules';
import type { SolarDay, ZiweiBasis, ZiweiNotice, ZiweiOptions, ZiweiResult } from './types';
export type * from './types';
export { BRANCHES, MAJOR_STARS, PALACE_NAMES } from './types';
export { ZIWEI_RULES, type ZiweiRule } from './rules';

/** 农历换算只在这个范围里和香港天文台逐日核对过。 */
const FIRST_YEAR = 1900;
const LAST_YEAR = 2100;
/** iztro 的小限只排到虚岁 120（每宫 10 轮）。 */
const LAST_AGE = 120;

/**
 * 这一天在运限里是哪一年、哪个流月。年份按正月初一换年，和盘上的年份同一条规矩；
 * 闰月十五（含）以前算本月、十六以后算下个月，和出生闰月同一条规矩。1900–2100 年没有闰腊月，月份不会超过 12。
 */
export function lunarYearMonthOf({ year, month, day }: SolarDay): { year: number; month: number } {
  const lunar = Solar.fromYmd(year, month, day).getLunar();
  const leap = lunar.getMonth() < 0;
  return { year: lunar.getYear(), month: Math.abs(lunar.getMonth()) + (leap && lunar.getDay() > 15 ? 1 : 0) };
}

/**
 * 紫微斗数排盘：命宫、身宫、五行局、十二宫宫名和干支，主星、辅星、杂曜（带庙旺和生年四化），四套十二神，12 个大限。
 * 带 options.year 或 options.today 时另附那一年所在的一段运限（每年的流年、小限）和那一年的十二个流月。
 * 输入是排盘用的时间：要按真太阳时排，就先换算好再传进来（和 calculateChart 一样），校验走同一个 parseBirth。
 */
export function ziweiChart(birth: BirthInput, options: ZiweiOptions = {}): ZiweiResult {
  const parsed = parseBirth(birth);
  if (parsed.status !== 'ok') return parsed;
  const { year, month, day, clock } = parsed.birth;
  if (year < FIRST_YEAR || year > LAST_YEAR) {
    return { status: 'invalid', errors: [{ field: 'year', reason: `Ziwei charts are supported from ${FIRST_YEAR} to ${LAST_YEAR}` }] };
  }
  if (clock === undefined) return { status: 'unknown-time', missing: ['hour'] };
  const school = options.school ?? 'quanshu';
  const { placement, lunarYear, horoscope } = place(toMoment({ ...parsed.birth, clock }), school);
  const horoscopeYears = [Math.max(FIRST_YEAR, lunarYear), Math.min(LAST_YEAR, lunarYear + LAST_AGE - 1)] as const;
  const asked = options.today
    ? Math.min(Math.max(lunarYearMonthOf(options.today).year, horoscopeYears[0]), horoscopeYears[1])
    : options.year;
  if (asked !== undefined && !(Number.isInteger(asked) && asked >= horoscopeYears[0] && asked <= horoscopeYears[1])) {
    return { status: 'year-out-of-range', years: horoscopeYears };
  }
  const basis: ZiweiBasis = {
    school, yearStarts: 'lunar-new-year', lateZi: 'next-day', leapMonth: 'split-after-15th', mutagens: 'quanshu-original',
    age: 'nominal', decadalFrom: 'soul',
  };
  // The 八字 year pillar is read at termTime when there is one, as calculateChart reads it.
  const t = parsed.birth.termTime ?? { year, month, day, ...clock };
  const baziYear = Solar.fromYmdHms(t.year, t.month, t.day, t.hour, t.minute ?? 0, t.second ?? 0).getLunar().getEightChar().getYear();
  const notices: ZiweiNotice[] = [];
  if (clock.hour === 23) notices.push('late-zi-next-day');
  if (placement.lunar.year !== baziYear) notices.push('year-differs-from-bazi');
  if (placement.lunar.isLeapMonth) notices.push(placement.lunar.day <= 15 ? 'leap-month-as-this-month' : 'leap-month-as-next-month');
  const chart = { basis, ...placement, horoscopeYears, notices };
  return asked === undefined
    ? { status: 'complete', chart }
    : { status: 'complete', chart, horoscope: horoscope(asked, horoscopeYears) };
}

export interface ZiweiReading {
  time: ClockReading['time'];
  chart: ZiweiResult;
  rules: Rule<TimeRule | ZiweiRule>[];
  /** 不扣夏令时的那张盘；没有别的排法时是空的。 */
  alternatives: (Alternative & { chart: ZiweiResult })[];
}

/** 从出生证上的钟表时间直接排紫微：结果写明用了哪些规则和出处，分不清用没用夏令时的两张盘都给。 */
export function readZiwei({ gender, ...clock }: ClockBirth & { gender: BirthGender }, options: ZiweiOptions = {}): ClockFailure | ZiweiReading {
  const reading = readClock(clock);
  if (reading.status !== 'ok') return reading;
  const chartOf = (birth: TimedBirth) => ziweiChart({ gender, ...birth }, options);
  return {
    time: reading.time,
    chart: chartOf(reading.birth),
    rules: [...reading.rules, ...Object.values(ZIWEI_RULES)],
    alternatives: reading.alternatives.map(({ birth, ...why }) => ({ ...why, chart: chartOf(birth) })),
  };
}
