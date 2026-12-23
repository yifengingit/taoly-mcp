import { nearTerm, readClock, type Alternative, type ClockBirth, type ClockFailure, type ClockReading, type NearTerm, type Rule, type TimedBirth, type TimeRule } from '@taoly/calendar';

export type BaziRule = 'year-by-lichun' | 'month-by-term' | 'day-from-midnight' | 'da-yun-start' | 'shensha-tables' | 'hour-unknown';

export const BAZI_RULES: Readonly<Record<BaziRule, Rule<BaziRule>>> = {
  'year-by-lichun': {
    rule: 'year-by-lichun',
    says: '年柱按立春换，不按正月初一。',
    source: '《命理探原》〈论时刻及夜子时与子时正不同〉的例子：同一天，立春前作癸丑年，立春后作甲寅年。',
  },
  'month-by-term': {
    rule: 'month-by-term',
    says: '月柱按十二个节换（立春、惊蛰、清明……），不按农历初一。节气时刻和出生时刻都用北京时间比。',
    source: '《命理探原》〈推月法〉：「以节令为纲」。节气时刻由 lunar-typescript 推算。',
  },
  'day-from-midnight': {
    rule: 'day-from-midnight',
    says: '日柱从零点换。23 点以后出生（晚子时），日柱算当天，时干按第二天的日干起。',
    source: '《命理探原》〈论时刻及夜子时与子时正不同〉：辛酉日夜子时生，「辛酉日，庚子时推」。',
  },
  'da-yun-start': {
    rule: 'da-yun-start',
    says: '大运阳男阴女顺排，数到下一个节；阴男阳女逆排，数到上一个节。三天折一岁，一个时辰折十天。',
    source: '《渊海子平》〈论起大运法〉：「阳男阴女顺行，数至未来节。阳女阴男逆行，数已过去节，但折除三日为一岁。」',
  },
  'shensha-tables': {
    rule: 'shensha-tables',
    says: '18 个神煞：天乙、文昌、太极、禄神、羊刃按日干查，天德、月德按月支查，桃花、驿马、华盖、将星、劫煞、灾煞、亡神按年支和日支查，孤辰、寡宿、红鸾、天喜按年支查。',
    source: '通行查表。不同古籍的查法不一样，这里只用一套，表在 shensha-data 里。',
  },
  'hour-unknown': {
    rule: 'hour-unknown',
    says: '没给时辰，只排年、月、日三柱，也不换算真太阳时和夏令时。出生那一天里有交节的，两种年柱、月柱都列出来；给了出生地，就按那里的标准时间算一天的起止，没给按北京时间。',
    source: '本库的默认做法。',
  },
};

/** 排一张八字要的出生时间；dayStartsAt 写明日柱从 23 点换，不写就从零点换。 */
export interface BaziCase { birth: TimedBirth; dayStartsAt?: 'zi-hour' }
export interface BaziCases extends BaziCase {
  status: 'ok';
  time: ClockReading['time'];
  rules: Rule<TimeRule | BaziRule>[];
  alternatives: (Alternative & BaziCase)[];
}

const two = (n: number) => String(n).padStart(2, '0');
function otherSideSays({ name, at, born }: NearTerm): string {
  const time = `${at.year}-${two(at.month)}-${two(at.day)} ${two(at.hour)}:${two(at.minute)}:${two(at.second)}`;
  return `出生那一分钟紧挨着${name}（北京时间 ${time}），太近，分不清在交节前还是后。节气表算在交节${born === 'before' ? '前' : '后'}，这一份按交节${born === 'before' ? '后' : '前'}排，${name === '立春' ? '年柱和月柱' : '月柱'}不同，大运也跟着变。`;
}
const ZI_HOUR_SAYS = '出生在 23 点以后，这一份的日柱从 23 点换，算第二天。时柱不变，十神、空亡、神煞跟着日柱变。';

type Variant = Alternative & BaziCase;
/** 这种排法，加上换到节气另一边的那种（离节气太近时），再各加上 23 点换日的那种（23 点以后出生时）。 */
function variantsOf(base: Variant): Variant[] {
  const near = nearTerm(base.birth.termTime);
  const sides: Variant[] = near
    ? [base, { ...base, why: [...base.why, 'other-side-of-term'], says: base.says + otherSideSays(near), birth: { ...base.birth, termTime: near.otherSide } }]
    : [base];
  if (base.birth.time.hour !== 23) return sides;
  return [...sides, ...sides.map(side => ({ ...side, why: [...side.why, 'day-from-zi-hour' as const], says: side.says + ZI_HOUR_SAYS, dayStartsAt: 'zi-hour' as const }))];
}

/** 一个钟表时间的主盘和其他排法：不扣夏令时、换到节气另一边、23 点换日，以及它们的每一种组合。 */
export function baziCases(clock: ClockBirth): ClockFailure | BaziCases {
  const reading = readClock(clock);
  if (reading.status !== 'ok') return reading;
  const [main, ...others] = variantsOf({ why: [], says: '', birth: reading.birth });
  const { 'hour-unknown': _, ...timed } = BAZI_RULES;
  return {
    status: 'ok', time: reading.time, birth: main.birth,
    rules: [...reading.rules, ...Object.values(timed)],
    alternatives: [...others, ...reading.alternatives.flatMap(variantsOf)],
  };
}
