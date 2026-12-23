import { baziCases, calculateChart, GAN, GAN_WUXING, type Gan, type ProfessionalPillarData, type WuXing } from '@taoly/bazi';
import type { ClockFailure } from '@taoly/calendar';
import type { GuaNumber, HehunInput, HehunPerson, HehunReading, HehunResult, HehunRule, HehunSide, MingGua, TenGods, TenGodSpot, WuXingCount } from './types';
export type * from './types';

/**
 * 合婚只收古籍里有出处的两派三法：命卦（宅元）、张神峰的夫子星、袁树珊的五行互补。
 * 本库只列事实和出处，不打分，也不下「合 / 不合」的结论：「重」没有数量标准，喜用要另外判断。
 * 不收：吕才合婚（婚元起宫法有，配宫表古籍里没有）、生年月婚姻凶煞（神峰、约言、探原都斥为谬说）、
 * 生肖配对、日柱天合地合、纳音配婚、打分（都没查到古籍出处）。
 */
export const RULES: Readonly<Record<HehunRule['rule'], HehunRule>> = {
  'ming-gua': {
    rule: 'ming-gua',
    says: '按三元九宫起命卦（宅元）：男逆女顺，中五男寄坤、女寄艮；坎震巽离为东四命，乾坤艮兑为西四命。书里讲的是夫妻同住怎么安排，没说东西不同组的人不能成婚。',
    source: '《阳宅十书》〈论福元〉：「上元甲子一宫连，中元起巽下兑间。上五中二下八女，男逆女顺起根源。」又：「大抵夫妇福德不同，则当以夫为主耳。」',
  },
  'fu-zi-xing': {
    rule: 'fu-zi-xing',
    says: '男方择女看女命的夫星、子星（神峰口径：夫星官杀、子星食伤；《命理探原》另说夫星不可泥正官）；女方择男看男命是否中和；男命比劫重的配女命食伤重的。「重」没有数量标准，中和要另外判断，本库只列个数和位置。',
    source: '《神峰通考》卷一〈五星谬说类〉：「男之择女也，八字贵看夫子二星，女之择男也，八字贵得中和之道。」同卷〈男女合婚说〉：「但当看男命，带比肩劫财重者，必择妇命带伤官食神重者配之。」',
  },
  'wu-xing-hu-bu': {
    rule: 'wu-xing-hu-bu',
    says: '按两人喜用的五行互补：一方喜某五行，另一方八字里这个五行多为最好，生它的五行多也好。喜用由调用方给出，本库不判断。',
    source: '《命理探原》〈论男女合婚〉：「如男命木盛喜金者，得女命之刚金补之，则为尽美。得土生金者亦佳。得火者，较次。得水木者，则无取矣。」',
  },
  'year-by-lichun': {
    rule: 'year-by-lichun',
    says: '命卦用的出生年份按立春换年，和八字年柱一致。',
    source: '干支纪年以立春为岁首。',
  },
};

const GUA_NAMES = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兑', 8: '艮', 9: '离' } as const;
const EAST = new Set<GuaNumber>([1, 3, 4, 9]);
const YUAN = ['上元', '中元', '下元'] as const;
/** 《阳宅十书》：宅元男命上元起一、中元起四、下元起七，逆数；女命上元起五、中元起二、下元起八，顺数。 */
const START = { man: [1, 4, 7], woman: [5, 2, 8] } as const;
/** 同治三年（1864）甲子是上元第一年；弘治十七年（1504）甲子起上元，相隔两个一百八十年。 */
const SHANG_YUAN_JIAZI = 1864;

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** 按立春换年后的出生年份和它的命卦。 */
export function mingGuaOf(year: number, who: 'man' | 'woman'): MingGua {
  const index = mod(year - SHANG_YUAN_JIAZI, 180);
  const yuan = Math.floor(index / 60);
  const step = index % 60;
  const start = START[who][yuan];
  const raw = mod((who === 'man' ? start - 1 - step : start - 1 + step), 9) + 1;
  const number = (raw === 5 ? (who === 'man' ? 2 : 8) : raw) as GuaNumber;
  return { number, name: GUA_NAMES[number], group: EAST.has(number) ? '东四命' : '西四命', yuan: YUAN[yuan], year };
}

const JIAZI_YEAR_ZERO = 4;
/** 年柱干支对应的公历年份：出生年或前一年（立春前出生）。 */
function yearOfPillar(civilYear: number, yearGanZhi: string): number {
  const gan = GAN.indexOf(yearGanZhi[0]);
  const fits = (y: number) => mod(y - JIAZI_YEAR_ZERO, 10) === gan;
  return fits(civilYear) ? civilYear : civilYear - 1;
}

const GROUPS = {
  biJie: ['比肩', '劫财'], shiShang: ['食神', '伤官'], cai: ['正财', '偏财'], guanSha: ['正官', '七杀'],
} as const;

function tenGodsOf(pillars: ProfessionalPillarData[]): TenGods {
  const spots: TenGodSpot[] = pillars.flatMap((p, i) => {
    const pillar = (['年柱', '月柱', '日柱', '时柱'] as const)[i];
    const stem: TenGodSpot[] = i === 2 ? [] : [{ pillar, at: '天干', gan: p.ganZhi[0], shiShen: p.shiShenGan }];
    return [...stem, ...p.hideGan.map(h => ({ pillar, at: '藏干' as const, gan: h.gan, shiShen: h.shiShen }))];
  });
  const pick = (names: readonly string[]) => spots.filter(s => names.includes(s.shiShen));
  return { biJie: pick(GROUPS.biJie), shiShang: pick(GROUPS.shiShang), cai: pick(GROUPS.cai), guanSha: pick(GROUPS.guanSha) };
}

const ELEMENTS: readonly WuXing[] = ['木', '火', '土', '金', '水'];
const PRODUCER: Record<WuXing, WuXing> = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };

function wuXingOf(pillars: ProfessionalPillarData[]): WuXingCount {
  const count: WuXingCount = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const p of pillars) {
    count[GAN_WUXING[p.ganZhi[0] as Gan]]++;
    count[GAN_WUXING[p.hideGan[0].gan as Gan]]++;
  }
  return count;
}

const supportIn = (xiYong: WuXing[], other: WuXingCount) =>
  xiYong.map(element => ({ element, count: other[element], producer: PRODUCER[element], producerCount: other[PRODUCER[element]] }));

/**
 * 合婚：两人各排一张八字，列出命卦、神峰法要看的十神、五行个数和（给了喜用时的）互补情况，每条带出处。
 * 输入的出生时间和 calculateChart 一样，是排盘用的时间。两人都要有时辰，四柱派要看时柱。
 */
export function hehun(input: HehunInput): HehunResult {
  const sides = (['man', 'woman'] as const).map(who => {
    const { birth, dayStartsAt, xiYong } = input[who];
    return { who, xiYong, chart: calculateChart({ ...birth, gender: who === 'man' ? 'Male' : 'Female' }, { referenceYear: input.referenceYear, dayStartsAt }) };
  });
  for (const { who, chart } of sides) {
    if (chart.status === 'missing') return { status: 'missing', who, missing: chart.missing };
    if (chart.status === 'invalid') return { status: 'invalid', who, errors: chart.errors };
  }
  for (const { who, xiYong } of sides) {
    if (xiYong === undefined) continue;
    if (!Array.isArray(xiYong) || xiYong.length === 0 || !xiYong.every(e => ELEMENTS.includes(e)) || new Set(xiYong).size !== xiYong.length) {
      return { status: 'invalid', who, errors: [{ field: 'xiYong', reason: 'Expected one or more of 木、火、土、金、水, each once' }] };
    }
  }
  const untimed = sides.filter(s => s.chart.status === 'unknown-time').map(s => s.who);
  if (untimed.length > 0) return { status: 'unknown-time', who: untimed };

  const [man, woman] = sides.map(({ chart }) => {
    if (chart.status !== 'complete') throw new Error('unreachable');
    const pillars = chart.chart.professional.pillars.slice(0, 4);
    return { pillars };
  });
  const yearOf = (side: number) => {
    const birth = input[side === 0 ? 'man' : 'woman'].birth;
    const civil = birth.termTime?.year ?? birth.year!;
    return yearOfPillar(civil, [man, woman][side].pillars[0].ganZhi);
  };
  const manGua = mingGuaOf(yearOf(0), 'man');
  const womanGua = mingGuaOf(yearOf(1), 'woman');
  const manWuXing = wuXingOf(man.pillars);
  const womanWuXing = wuXingOf(woman.pillars);
  const [manXi, womanXi] = sides.map(s => s.xiYong);
  return {
    status: 'ok',
    mingGua: { man: manGua, woman: womanGua, sameGroup: manGua.group === womanGua.group },
    tenGods: { man: tenGodsOf(man.pillars), woman: tenGodsOf(woman.pillars) },
    wuXing: {
      man: manWuXing,
      woman: womanWuXing,
      ...(manXi && { forMan: { xiYong: manXi, inWoman: supportIn(manXi, womanWuXing) } }),
      ...(womanXi && { forWoman: { xiYong: womanXi, inMan: supportIn(womanXi, manWuXing) } }),
    },
    rules: [RULES['ming-gua'], RULES['year-by-lichun'], RULES['fu-zi-xing'], RULES['wu-xing-hu-bu']],
  };
}

/** 从两人出生证上的钟表时间直接合婚：写明排盘规则，任何一方有两种排法时，另附换掉那一方之后的结果。 */
export function readHehun(input: { man: HehunSide; woman: HehunSide; referenceYear: number }): (ClockFailure & { who: 'man' | 'woman' }) | HehunReading {
  const { xiYong: manXi, ...manClock } = input.man;
  const { xiYong: womanXi, ...womanClock } = input.woman;
  const man = baziCases(manClock);
  if (man.status !== 'ok') return { ...man, who: 'man' };
  const woman = baziCases(womanClock);
  if (woman.status !== 'ok') return { ...woman, who: 'woman' };
  const people: { man: HehunPerson; woman: HehunPerson } = { man: { birth: man.birth, xiYong: manXi }, woman: { birth: woman.birth, xiYong: womanXi } };
  const match = (changed: Partial<typeof people> = {}) => hehun({ ...people, ...changed, referenceYear: input.referenceYear });
  return {
    time: { man: man.time, woman: woman.time },
    match: match(),
    rules: { man: man.rules, woman: woman.rules },
    alternatives: (['man', 'woman'] as const).flatMap(who => ({ man, woman })[who].alternatives.map(({ birth, dayStartsAt, ...why }) =>
      ({ ...why, who, match: match({ [who]: { ...people[who], birth, dayStartsAt } }) }))),
  };
}
