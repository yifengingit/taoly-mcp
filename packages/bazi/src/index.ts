import { Solar } from 'lunar-typescript';
import { castOf, professionalOf, threePillarsFromEightChar, xiaoYunOf } from './calculation';
import { calculateShenSha, assignShenshaToColumns, assignShenshaToGanZhi, getYearGanZhi, getMonthGanZhi } from './shensha';
import { parseBirth } from '@taoly/calendar';
import type { BirthInput } from '@taoly/calendar';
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
export { pickColumnShensha, type ColumnShensha } from './shensha';

/** 所给干支之间的全部经典干支关系。 */
export const relationsOf = (members: readonly Member[]): ClassicalRelation[] => matchRelations(RULES, members);

/** Civil calendar components, after any caller-owned timezone/longitude correction. */
export function calculateChart(birth: BirthInput, context: { referenceYear: number }): ChartResult {
  const parsed = parseBirth(birth, context);
  if (parsed.status !== 'ok') return parsed;
  const { year: y, month: m, day: d, gender: g, clock: time } = parsed.birth;
  if (time === undefined) {
    const start = Solar.fromYmdHms(y, m, d, 0, 0, 0);
    // Sect 2 keeps the day pillar fixed through 23:59. Only solar terms can
    // change the date-only year/month facts. Include every term on this civil day.
    const boundaries = [start, ...Object.values(start.getLunar().getJieQiTable())
      .filter(term => term.getYear() === y && term.getMonth() === m && term.getDay() === d)]
      .sort((a, b) => a.toYmdHms().localeCompare(b.toYmdHms()));
    const alternatives: ThreePillars[] = [];
    const seen = new Set<string>();
    for (const boundary of boundaries) {
      const ec = boundary.getLunar().getEightChar();
      ec.setSect(2);
      const pillars = threePillarsFromEightChar(ec, g);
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
  const cast = castOf({ year: y, month: m, day: d, ...time }, parsed.birth.termTime);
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
