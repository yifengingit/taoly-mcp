import { Solar } from 'lunar-typescript';
import { castOf, professionalOf, threePillarsOf, xiaoYunOf } from './calculation';
import { calculateShenSha, assignShenshaToColumns, assignShenshaToGanZhi, getYearGanZhi, getMonthGanZhi } from './shensha';
import { parseBirth } from '@taoly/calendar';
import { componentsAt, utcMs } from '@taoly/calendar';
import type { BirthGender, BirthInput } from '@taoly/calendar';
import type { Alternative, ClockBirth, ClockPlace, ClockFailure, ClockReading, Rule, TimeRule } from '@taoly/calendar';
import { BAZI_RULES, baziCases, type BaziCase, type BaziRule } from './readings';
import { RULES } from './relations-data';
import { matchRelations, type Member } from './relations';
import type { ClassicalRelation } from './relations-types';
import type { ChartResult, ThreePillars } from './types';

/**
 * 八字的公开入口：排盘、经典干支关系和它们用到的类型。只含有古籍或通行说法出处的规则。
 */
export type * from './types';
export type * from './shensha-types';
export type { ShenshaKind } from './shensha-data';
export type { ClassicalRelation, Gan, GanZhi, Reach, Slot, WuXing, Zhi } from './relations-types';
export { GAN, GAN_WUXING, ZHI } from './relations-data';
export { twelveStageOf } from './calculation';
export { asGanZhi, type Member } from './relations';
export { BAZI_RULES, baziCases, type BaziCase, type BaziCases, type BaziRule } from './readings';
export { pickColumnShensha, type ColumnShensha } from './shensha';

/** 所给干支之间的全部经典干支关系。 */
export const relationsOf = (members: readonly Member[]): ClassicalRelation[] => matchRelations(RULES, members);

/**
 * Civil calendar components, after any caller-owned timezone/longitude correction.
 * The day pillar turns at midnight unless `dayStartsAt` says 'zi-hour' (23:00). Without an hour, `utcOffset` (hours,
 * default Beijing's 8) says which 24 hours the birth date covers when it is checked for solar terms.
 */
export function calculateChart(birth: BirthInput, context: { referenceYear: number; dayStartsAt?: 'midnight' | 'zi-hour'; utcOffset?: number }): ChartResult {
  const parsed = parseBirth(birth, context);
  if (parsed.status !== 'ok') return parsed;
  const { year: y, month: m, day: d, gender: g, clock: time } = parsed.birth;
  if (time === undefined) {
    // Sect 2 keeps the day pillar fixed through 23:59. Only solar terms can
    // change the date-only year/month facts. Include every term on this civil day, read on the Beijing clock.
    const startMs = utcMs({ year: y, month: m, day: d, hour: 0 }) + (8 - (context.utcOffset ?? 8)) * 3_600_000;
    const s = componentsAt(startMs);
    const start = Solar.fromYmdHms(s.year, s.month, s.day, s.hour, s.minute, s.second);
    const msOf = (term: Solar) => utcMs({ year: term.getYear(), month: term.getMonth(), day: term.getDay(), hour: term.getHour(), minute: term.getMinute(), second: term.getSecond() });
    const boundaries = [start, ...Object.values(start.getLunar().getJieQiTable())
      .filter(term => msOf(term) >= startMs && msOf(term) < startMs + 86_400_000)]
      .sort((a, b) => msOf(a) - msOf(b));
    const sun = Solar.fromYmdHms(y, m, d, 0, 0, 0).getLunar().getEightChar();
    const alternatives: ThreePillars[] = [];
    const seen = new Set<string>();
    for (const boundary of boundaries) {
      const ec = boundary.getLunar().getEightChar();
      ec.setSect(2);
      const pillars = threePillarsOf({ term: ec, sun, yearOffset: 0 }, g);
      const key = JSON.stringify(pillars);
      if (!seen.has(key)) { seen.add(key); alternatives.push(pillars); }
    }
    const natal = alternatives.length === 1
      ? { status: 'determinate' as const, pillars: alternatives[0] }
      : { status: 'ambiguous' as const, reason: 'solar-term-time-unknown' as const,
        alternatives: alternatives as [ThreePillars, ThreePillars, ...ThreePillars[]] };
    return { status: 'unknown-time', missing: ['hour'], chart: {
      natal, unavailable: ['hour', 'qiyun', 'daYun', 'xiaoYun', 'mingGong'],
    } };
  }
  const cast = castOf({ year: y, month: m, day: d, ...time }, parsed.birth.termTime, context.dayStartsAt);
  const professional = professionalOf(cast, g);
  const yun = cast.term.getYun(g === 'Male' ? 1 : 0);
  const qiyun = {
    startAge: yun.getStartYear(), startYear: yun.getStartSolar().getYear() + cast.yearOffset,
    daYunList: yun.getDaYun().slice(1, 12).filter(dy => dy.getGanZhi()).map(dy => ({
      ganZhi: dy.getGanZhi(), startAge: dy.getStartAge(),
      startYear: dy.getStartYear() + cast.yearOffset, endYear: dy.getEndYear() + cast.yearOffset,
    })),
  };
  const xiaoYun = y < 1900 || y > 2100 ? [] : xiaoYunOf(cast, g);
  const [yearP, monthP, dayP] = professional.pillars;
  const shensha = calculateShenSha(dayP.ganZhi[0], monthP.ganZhi[1], yearP.ganZhi[1], dayP.ganZhi[1]);
  const referenceYear = context.referenceYear;
  const liuNians = Array.from({ length: 10 }, (_, i) => {
    const year = referenceYear - 5 + i;
    const ganZhi = getYearGanZhi(year);
    return { year, ganZhi, shensha: assignShenshaToGanZhi(shensha, ganZhi) };
  });
  const labels = ['寅月','卯月','辰月','巳月','午月','未月','申月','酉月','戌月','亥月','子月','丑月'];
  const liuYues = labels.map((label, i) => {
    const ganZhi = getMonthGanZhi(referenceYear, i + 1);
    return { month: i + 1, label, ganZhi, shensha: assignShenshaToGanZhi(shensha, ganZhi) };
  });
  return { status: 'complete', chart: {
    professional, qiyun, xiaoYun, shensha,
    shenshaPerColumn: assignShenshaToColumns(shensha, professional.pillars),
    shenshaPerDaYun: professional.daYuns.map(dy => assignShenshaToGanZhi(shensha, dy.ganZhi)),
    liuNians, liuYues,
  } };
}

/** 钟表时间，或者不知道时辰时只有日期（可以带出生地）。 */
export type BaziInput = { gender: BirthGender } & (ClockBirth | { year: number; month: number; day: number; hour?: undefined; place?: ClockPlace });
export interface BaziReading {
  /** 换算出的排盘时间；没给时辰就是 null。 */
  time: ClockReading['time'] | null;
  chart: ChartResult;
  rules: Rule<TimeRule | BaziRule>[];
  /** 同一个出生时间的其他排法，各附整张盘。 */
  alternatives: (Alternative & { chart: ChartResult })[];
}

/** 从出生证上的钟表时间直接排八字：结果写明用了哪些规则和出处，一个时间有两种排法时两张盘都给。 */
export function readBazi(input: BaziInput, { referenceYear }: { referenceYear: number }): ClockFailure | BaziReading {
  if (input.hour === undefined) {
    const { gender, year, month, day, place } = input;
    const { 'hour-unknown': unknown, 'year-by-lichun': yearRule, 'month-by-term': monthRule } = BAZI_RULES;
    return { time: null, chart: calculateChart({ gender, year, month, day }, { referenceYear, utcOffset: place?.utcOffset }), rules: [unknown, yearRule, monthRule], alternatives: [] };
  }
  const { gender, ...clock } = input;
  const cases = baziCases(clock);
  if (cases.status !== 'ok') return cases;
  const chartOf = ({ birth, dayStartsAt }: BaziCase) => calculateChart({ gender, ...birth }, { referenceYear, dayStartsAt });
  return {
    time: cases.time,
    chart: chartOf(cases),
    rules: cases.rules,
    alternatives: cases.alternatives.map(({ birth, dayStartsAt, ...why }) => ({ ...why, chart: chartOf({ birth, dayStartsAt }) })),
  };
}
