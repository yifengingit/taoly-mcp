import type { Alternative, BirthField, BirthInput, ClockBirth, ClockReading, InputIssue, Rule, TimeRule } from '@taoly/calendar';
import type { BaziRule, WuXing } from '@taoly/bazi';

/** 一方的出生时间，和 calculateChart 收的一样（性别由男方、女方决定，不用传）；喜用五行可选，由调用方判断后给出。dayStartsAt 同 calculateChart。 */
export interface HehunPerson { birth: Omit<BirthInput, 'gender'>; dayStartsAt?: 'midnight' | 'zi-hour'; xiYong?: WuXing[] }

export interface HehunInput { man: HehunPerson; woman: HehunPerson; referenceYear: number }

/** 八卦宫：1 坎、2 坤、3 震、4 巽、6 乾、7 兑、8 艮、9 离。中五男寄坤、女寄艮，所以没有 5。 */
export type GuaNumber = 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;
export interface MingGua {
  number: GuaNumber;
  name: '坎' | '坤' | '震' | '巽' | '乾' | '兑' | '艮' | '离';
  group: '东四命' | '西四命';
  /** 三元：上元、中元、下元。 */
  yuan: '上元' | '中元' | '下元';
  /** 按立春换年后的出生年份。 */
  year: number;
}

/** 四柱里一个十神出现的位置：哪一柱、天干还是地支藏干、哪个干。 */
export interface TenGodSpot { pillar: '年柱' | '月柱' | '日柱' | '时柱'; at: '天干' | '藏干'; gan: string; shiShen: string }

/** 一方四柱里的比劫、食伤、财星、官杀。天干四个（日主除外三个）和地支藏干都算，分开列。 */
export interface TenGods {
  biJie: TenGodSpot[];
  shiShang: TenGodSpot[];
  cai: TenGodSpot[];
  guanSha: TenGodSpot[];
}

/** 一方八个字（四天干、四地支本气）的五行个数。 */
export type WuXingCount = Record<WuXing, number>;

export interface HehunRule {
  rule: 'ming-gua' | 'fu-zi-xing' | 'wu-xing-hu-bu' | 'year-by-lichun';
  says: string;
  source: string;
}

export type HehunResult =
  | { status: 'missing'; who: 'man' | 'woman'; missing: BirthField[] }
  | { status: 'invalid'; who: 'man' | 'woman'; errors: { field: InputIssue['field'] | 'xiYong'; reason: string }[] }
  /** 四柱派要时柱：没给出生时辰的一方列在 who 里。 */
  | { status: 'unknown-time'; who: ('man' | 'woman')[] }
  | {
    status: 'ok';
    /** 命卦（宅元）：两人各是哪一卦、东四命还是西四命，是不是同一组。 */
    mingGua: { man: MingGua; woman: MingGua; sameGroup: boolean };
    /** 神峰法要看的十神：男方、女方各自的比劫、食伤、财星、官杀。按神峰口径，女命夫星是官杀，子星是食伤。 */
    tenGods: { man: TenGods; woman: TenGods };
    /**
     * 五行互补：两人八个字的五行个数。调用方给了一方的喜用，就列出另一方八字里有几个这个五行、几个生它的五行。
     */
    wuXing: {
      man: WuXingCount;
      woman: WuXingCount;
      forMan?: { xiYong: WuXing[]; inWoman: { element: WuXing; count: number; producer: WuXing; producerCount: number }[] };
      forWoman?: { xiYong: WuXing[]; inMan: { element: WuXing; count: number; producer: WuXing; producerCount: number }[] };
    };
    rules: HehunRule[];
  };

/** 一方出生证上的钟表时间。 */
export interface HehunSide extends ClockBirth { xiYong?: WuXing[] }
export interface HehunReading {
  time: { man: ClockReading['time']; woman: ClockReading['time'] };
  match: HehunResult;
  /** 两人各自排盘用的规则；合婚自己的规则在 match.rules 里。 */
  rules: { man: Rule<TimeRule | BaziRule>[]; woman: Rule<TimeRule | BaziRule>[] };
  /** who 换一种排法、另一方不变时的结果。 */
  alternatives: (Alternative & { who: 'man' | 'woman'; match: HehunResult })[];
}
