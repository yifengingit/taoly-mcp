import type { Rule } from '@taoly/calendar';

export type ZiweiRule = 'year-by-lunar-new-year' | 'day-from-zi-hour' | 'leap-month-split' | 'mutagens-quanshu' | 'nominal-age' | 'decadal-from-soul';

/** 和 ZiweiBasis 逐项对应的白话说明和出处。 */
export const ZIWEI_RULES: Readonly<Record<ZiweiRule, Rule<ZiweiRule>>> = {
  'year-by-lunar-new-year': { rule: 'year-by-lunar-new-year', says: '生年和流年按正月初一换，不按立春，所以可能和八字的年柱不同。', source: '紫微斗数用农历年月日起盘，通行做法。' },
  'day-from-zi-hour': { rule: 'day-from-zi-hour', says: '23 点以后出生，按第二天排。八字算当天，两边不同。', source: '通行做法。' },
  'leap-month-split': { rule: 'leap-month-split', says: '闰月十五（含）以前按本月排，十六以后按下个月排。', source: '通行做法。' },
  'mutagens-quanshu': { rule: 'mutagens-quanshu', says: '四化按原文的十干口诀查，壬干化科是天府；有的软件用左辅。', source: '《紫微斗数全书》卷二〈安禄权科忌四星变化诀〉：「壬梁紫府武宿是」。' },
  'nominal-age': { rule: 'nominal-age', says: '岁数是虚岁：出生那个农历年 1 岁，每过一个正月初一加 1 岁。', source: '通行做法。' },
  'decadal-from-soul': { rule: 'decadal-from-soul', says: '第一个大限从命宫起。', source: '通行做法。《紫微斗数全书》〈安大限诀〉的字面是从命宫的前一宫或后一宫起。' },
};
