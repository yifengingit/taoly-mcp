import { Solar } from 'lunar-typescript';
import { nearTerm } from '@taoly/calendar';
import type { PersonYear, SolarDate, ZeriDay, ZeriIssue, ZeriPerson, ZeriQuery, ZeriResult, ZeriRule } from './types';
export type * from './types';

const FIRST_YEAR = 1900;
const LAST_YEAR = 2100;
/** 一次最多查一年。 */
export const MAX_DAYS = 366;

const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
const SHENG_XIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'] as const;
const HUANG_DAO = new Set(['青龙', '明堂', '金匮', '天德', '玉堂', '司命']);
/**
 * 能拿来挑日子的事项：1900–2100 年每天的宜忌里真出现过的词，按宜忌表词汇的顺序。
 * 词汇表里另有 28 个词（订婚、求财、买车等）这些年里一天都没出现，拿来查只会一无所获，所以不收；
 * 「馀事勿取」「无」「诸事不宜」不是事项，也不收。
 */
export const EVENTS: readonly string[] = [
  '祭祀', '祈福', '求嗣', '开光', '塑绘', '斋醮', '沐浴', '酬神', '造庙', '谢土', '出火', '雕刻', '嫁娶', '纳采', '问名', '纳婿', '归宁', '安床',
  '合帐', '冠笄', '订盟', '进人口', '裁衣', '修坟', '启钻', '破土', '安葬', '立碑', '成服', '除服', '开生坟', '合寿木', '入殓', '移柩', '普渡',
  '入宅', '安香', '安门', '修造', '起基', '动土', '上梁', '竖柱', '拆卸', '破屋', '坏垣', '补垣', '作灶', '解除', '开柱眼', '开厕', '造仓',
  '塞穴', '平治道涂', '造桥', '筑堤', '开池', '伐木', '开渠', '掘井', '扫舍', '放水', '合脊', '造畜稠', '修门', '定磉', '作梁', '修饰垣墙', '架马',
  '开市', '挂匾', '纳财', '开仓', '置产', '雇佣', '出货财', '安机械', '造车器', '经络', '造船', '割蜜', '栽种', '取渔', '结网', '牧养', '安碓磑',
  '习艺', '入学', '理发', '探病', '乘船', '针灸', '出行', '移徙', '分居', '整手足甲', '纳畜', '捕捉', '畋猎', '教牛马', '会亲友', '赴任', '求医',
  '治病', '词讼', '盖屋', '交易', '立券', '行丧', '断蚁', '归岫',
];

export const RULES: Readonly<Record<ZeriRule['rule'], ZeriRule>> = {
  'yiji-table': {
    rule: 'yiji-table',
    says: '某天宜不宜这件事，按 lunar-typescript 的宜忌表（月支 × 日干支）。',
    source: '6tail lunar 宜忌表。作者说明数据整理自 2345 万年历网页，体系未明；不是按《协纪辨方书》推算的。',
  },
  'no-clash-with-birth-year': {
    rule: 'no-clash-with-birth-year',
    says: '日支冲当事人生年地支的日子不用。只看生年，不看生日和八字用神。',
    source: '《协纪辨方书》卷三十三「论相主」：「從來皆論生年不論生日」；《玉匣记》通行本「嫁娶不将图」：「須要不與男女命刑沖克害」；《阳宅十书》「论宅选择」：「切忌宅主本命對沖」。',
  },
  'birth-year-by-lichun': {
    rule: 'birth-year-by-lichun',
    says: '生年按立春换年，用传入的钟表时间判断在立春前还是后。分不清前后（立春当天没给时辰、立春那个钟点没给分钟，或者正好生在立春那一分钟），前后两个地支都避开。',
    source: '干支纪年以立春为岁首。',
  },
  'day-starts-at-midnight': {
    rule: 'day-starts-at-midnight',
    says: '按公历日期挑日子，零点换日。',
    source: '择日按日辰，不涉及出生时辰的子时口径。',
  },
};

const isInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

/** 公历日期合法（含闰年二月）且在 1900–2100 年内，返回 Solar；否则 null。 */
function solarOf(date: SolarDate | undefined): Solar | null {
  if (!date || !isInt(date.year, FIRST_YEAR, LAST_YEAR) || !isInt(date.month, 1, 12)) return null;
  const daysInMonth = new Date(Date.UTC(date.year, date.month, 0)).getUTCDate();
  return isInt(date.day, 1, daysInMonth) ? Solar.fromYmd(date.year, date.month, date.day) : null;
}

function dayOfSolar(solar: Solar): ZeriDay {
  const lunar = solar.getLunar();
  const tianShen = lunar.getDayTianShen();
  const month = lunar.getMonth();
  const zhi = lunar.getDayChong();
  return {
    date: { year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() },
    lunar: { year: lunar.getYear(), month: Math.abs(month), day: lunar.getDay(), leap: month < 0, label: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}` },
    ganZhi: lunar.getDayInGanZhi(),
    yi: lunar.getDayYi(),
    ji: lunar.getDayJi(),
    duty: lunar.getZhiXing(),
    tianShen,
    huangDao: HUANG_DAO.has(tianShen),
    chong: { zhi, shengXiao: lunar.getDayChongShengXiao(), ganZhi: `${lunar.getDayChongGan()}${zhi}` },
    sha: lunar.getDaySha(),
  };
}

/** 一天的黄历：宜忌、建除、值神、冲煞、农历。日期不合法或不在 1900–2100 年内返回 null。 */
export function zeriDay(date: SolarDate): ZeriDay | null {
  const solar = solarOf(date);
  return solar && dayOfSolar(solar);
}

const yearZhiAt = (p: ZeriPerson, hour: number, minute: number, second: number) =>
  Solar.fromYmdHms(p.year, p.month, p.day, hour, minute, second).getLunar().getYearZhiExact();

function personYear(person: ZeriPerson): PersonYear {
  const [from, to] = person.hour === undefined ? [[0, 0, 0], [23, 59, 59]]
    : person.minute === undefined ? [[person.hour, 0, 0], [person.hour, 59, 59]]
    : [[person.hour, person.minute, 0], [person.hour, person.minute, 0]];
  const zhi = [...new Set([yearZhiAt(person, from[0], from[1], from[2]), yearZhiAt(person, to[0], to[1], to[2])])];
  if (person.hour !== undefined && person.minute !== undefined) {
    const near = nearTerm({ year: person.year, month: person.month, day: person.day, hour: person.hour, minute: person.minute, second: 0 });
    if (near?.name === '立春') {
      const { otherSide: t } = near;
      const other = Solar.fromYmdHms(t.year, t.month, t.day, t.hour, t.minute, t.second).getLunar().getYearZhiExact();
      if (near.born === 'before') zhi.push(other); else zhi.unshift(other);
    }
  }
  return { zhi, shengXiao: zhi.map(z => SHENG_XIAO[ZHI.indexOf(z as typeof ZHI[number])]), aroundLiChun: zhi.length > 1 };
}

/**
 * 在一段日期里挑办某件事的日子：当天宜这件事、忌里没有它，并且日支不冲任何一位当事人的生年地支。
 * 宜这件事但冲了当事人的日子单独列在 clashes 里。结果带 rules：每条用到的规则和出处。
 */
export function pickDays(query: ZeriQuery): ZeriResult {
  const errors: ZeriIssue[] = [];
  const from = solarOf(query.from);
  const to = solarOf(query.to);
  if (!from) errors.push({ field: 'from', reason: `Expected a real date from ${FIRST_YEAR} to ${LAST_YEAR}` });
  if (!to) errors.push({ field: 'to', reason: `Expected a real date from ${FIRST_YEAR} to ${LAST_YEAR}` });
  const span = from && to ? to.subtract(from) + 1 : 0;
  if (from && to && span < 1) errors.push({ field: 'to', reason: 'Expected to be on or after from' });
  if (span > MAX_DAYS) errors.push({ field: 'to', reason: `Expected at most ${MAX_DAYS} days from from to to` });
  if (!EVENTS.includes(query.event)) errors.push({ field: 'event', reason: `Expected one of: ${EVENTS.join('、')}` });
  const people = query.people ?? [];
  people.forEach((p, i) => {
    const date = solarOf(p);
    if (!date) errors.push({ field: `people[${i}]`, reason: `Expected a real birth date from ${FIRST_YEAR} to ${LAST_YEAR}` });
    if (p.hour !== undefined && !isInt(p.hour, 0, 23)) errors.push({ field: `people[${i}].hour`, reason: 'Expected an integer from 0 to 23' });
    if (p.minute !== undefined && (p.hour === undefined || !isInt(p.minute, 0, 59))) {
      errors.push({ field: `people[${i}].minute`, reason: 'Expected an integer from 0 to 59, given with hour' });
    }
  });
  if (errors.length > 0 || !from) return { status: 'invalid', errors };

  const years = people.map(personYear);
  const picks: ZeriDay[] = [];
  const clashes: { day: ZeriDay; people: number[] }[] = [];
  let yi = 0;
  for (let i = 0; i < span; i++) {
    const day = dayOfSolar(from.next(i));
    if (!day.yi.includes(query.event) || day.ji.includes(query.event)) continue;
    yi++;
    const hit = years.flatMap((year, index) => (year.zhi.includes(day.chong.zhi) ? [index] : []));
    if (hit.length > 0) clashes.push({ day, people: hit });
    else picks.push(day);
  }
  const rules: ZeriRule[] = [RULES['yiji-table'], RULES['day-starts-at-midnight']];
  if (people.length > 0) rules.push(RULES['no-clash-with-birth-year'], RULES['birth-year-by-lichun']);
  return { status: 'ok', event: query.event, people: years, picks, clashes, counts: { days: span, yi }, rules };
}
