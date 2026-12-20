import type { BirthFailure } from '@taoly/calendar';
import type { School } from './engine';

export type { School };

export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
export type Branch = typeof BRANCHES[number];
export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export type Stem = typeof STEMS[number];
/** 六十甲子：阳干只配阳支、阴干只配阴支，「甲丑」这种组合写不出来。 */
export type StemBranch =
  | `${'甲' | '丙' | '戊' | '庚' | '壬'}${'子' | '寅' | '辰' | '午' | '申' | '戌'}`
  | `${'乙' | '丁' | '己' | '辛' | '癸'}${'丑' | '卯' | '巳' | '未' | '酉' | '亥'}`;
export const SIXTY_JIAZI = Array.from({ length: 60 }, (_, i) => `${STEMS[i % 10]}${BRANCHES[i % 12]}` as StemBranch);

export const PALACE_NAMES = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '仆役', '官禄', '田宅', '福德', '父母'] as const;
export type PalaceName = typeof PALACE_NAMES[number];
export const MAJOR_STARS = [
  '紫微', '天机', '太阳', '武曲', '天同', '廉贞',
  '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军',
] as const;
export type MajorStar = typeof MAJOR_STARS[number];
export const FIVE_ELEMENTS_CLASSES = ['水二局', '木三局', '金四局', '土五局', '火六局'] as const;
export type FiveElementsClass = typeof FIVE_ELEMENTS_CLASSES[number];

/** 14 颗辅星（六吉、六煞、禄存、天马），按 iztro 的顺序。 */
export const MINOR_STARS = [
  '左辅', '右弼', '文昌', '文曲', '天魁', '天钺', '禄存', '天马', '擎羊', '陀罗', '火星', '铃星', '地空', '地劫',
] as const;
export type MinorStar = typeof MINOR_STARS[number];
/** 全书通行排法的 38 颗杂曜（iztro 默认派别的那一套，不含中州派加的劫煞、大耗、龙德）。 */
export const ADJECTIVE_STARS = [
  '红鸾', '天喜', '天姚', '咸池', '解神', '三台', '八座', '恩光', '天贵', '龙池', '凤阁', '天才', '天寿',
  '台辅', '封诰', '天巫', '华盖', '天官', '天福', '天厨', '天月', '天德', '月德', '天空', '旬空', '截路',
  '空亡', '孤辰', '寡宿', '蜚廉', '破碎', '天刑', '阴煞', '天哭', '天虚', '天使', '天伤', '年解',
] as const;
export type AdjectiveStar = typeof ADJECTIVE_STARS[number];
export const MUTAGENS = ['禄', '权', '科', '忌'] as const;
export type Mutagen = typeof MUTAGENS[number];
/** 四化只落在主星和左辅、右弼、文昌、文曲上。 */
export type MutagenStar = MajorStar | '左辅' | '右弼' | '文昌' | '文曲';
/** 一个天干的四化：禄、权、科、忌各化哪颗星。 */
export type MutagenStars = Readonly<Record<Mutagen, MutagenStar>>;
/** 全书卷二庙旺表的七等：庙、旺、得地、利益、平和、不得地、落陷。 */
export const BRIGHTNESSES = ['庙', '旺', '得', '利', '平', '不', '陷'] as const;
export type Brightness = typeof BRIGHTNESSES[number];

/** 星是对象。没有庙旺、没有生年四化的星不带这两个字段（不写 undefined，盘要能 JSON 来回不变形）。 */
export type ZiweiStar =
  | { kind: 'major'; name: MajorStar; brightness: Brightness; mutagen?: Mutagen }
  | { kind: 'minor'; name: MinorStar; brightness?: Brightness; mutagen?: Mutagen }
  | { kind: 'adjective'; name: AdjectiveStar };

export const CHANGSHENG12 = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'] as const;
export type Changsheng = typeof CHANGSHENG12[number];
export const BOSHI12 = ['博士', '力士', '青龙', '小耗', '将军', '奏书', '飞廉', '喜神', '病符', '大耗', '伏兵', '官府'] as const;
export type Boshi = typeof BOSHI12[number];
export const JIANGQIAN12 = ['将星', '攀鞍', '岁驿', '息神', '华盖', '劫煞', '灾煞', '天煞', '指背', '咸池', '月煞', '亡神'] as const;
export type Jiangqian = typeof JIANGQIAN12[number];
export const SUIQIAN12 = ['岁建', '晦气', '丧门', '贯索', '官符', '小耗', '大耗', '龙德', '白虎', '天德', '吊客', '病符'] as const;
export type Suiqian = typeof SUIQIAN12[number];

export interface ZiweiPalace {
  branch: Branch;
  stem: Stem;
  name: PalaceName;
  /** 主星、辅星、杂曜，按这个顺序。 */
  stars: readonly ZiweiStar[];
  /** 长生十二神、博士十二神、将前十二神、岁前十二神。 */
  changsheng12: Changsheng;
  boshi12: Boshi;
  jiangqian12: Jiangqian;
  suiqian12: Suiqian;
}

/** 这张盘按什么规矩排。每个字段只有一个值：它记的是事实，不是开关。 */
export interface ZiweiBasis {
  school: School;
  yearStarts: 'lunar-new-year';
  lateZi: 'next-day';
  leapMonth: 'split-after-15th';
  /** 生年四化和大限、流年、流月四化都照全书卷二「四星变化诀」原文（壬干化科是天府，iztro 原表是左辅）。 */
  mutagens: 'quanshu-original';
  /** 运限的年龄是虚岁：出生那个农历年 1 岁，每过一个正月初一加 1 岁；流年也按正月初一换年。 */
  age: 'nominal';
  /** 第一个大限在命宫（通行）。全书「安大限诀」字面是从命前一宫（阳男阴女）或命后一宫（阴男阳女）起。 */
  decadalFrom: 'soul';
}

/** 一个大限：在哪一宫、宫干、虚岁起止、对应的年份（每年从正月初一算），大限四化按宫干查。 */
export interface ZiweiDecadal {
  branch: Branch;
  stem: Stem;
  ages: readonly [number, number];
  years: readonly [number, number];
  mutagens: MutagenStars;
}

/** 一个流年。年份数字指那年正月初一到除夕的农历年。 */
export interface ZiweiYear {
  year: number;
  stemBranch: StemBranch;
  /** 虚岁。 */
  age: number;
  /** 流年命宫，就是太岁所在的宫，和流年地支相同。 */
  soul: Branch;
  /** 小限宫。 */
  minor: Branch;
  /** 起运之前的童限宫（全书「安童限诀」）；起运以后不带这个字段。 */
  childhood?: Branch;
  mutagens: MutagenStars;
}

/** 一个流月（第 1 到 12 个农历月）。流月命宫照全书「安斗君诀」：斗君是正月，之后每月一宫。 */
export interface ZiweiMonth {
  month: number;
  stemBranch: StemBranch;
  soul: Branch;
  mutagens: MutagenStars;
}

/** 选中的那一年所在的一段运限，和那一年的十二个流月。 */
export interface ZiweiHoroscope {
  /** 这一年在第几个大限（chart.decadals 的下标）；起运之前是童限。 */
  period: { kind: 'decadal'; index: number } | { kind: 'childhood' };
  /** 这一段里的每一年，只列 chart.horoscopeYears 以内的。 */
  years: readonly ZiweiYear[];
  year: number;
  months: readonly ZiweiMonth[];
  /** 这一年有闰月时是第几月。闰月十五（含）以前按本月、十六以后按下个月，和出生闰月同一条规矩。 */
  leapMonth?: number;
}

export type ZiweiNotice =
  /** 23 点后出生：紫微按第二天排，八字按当天。 */
  | 'late-zi-next-day'
  /** 紫微的年干支（按正月初一换年）和八字年柱（按立春换年）不同。常见于立春和初一之间出生，或除夕晚子时算到了初一。 */
  | 'year-differs-from-bazi'
  /** 闰月十五（含）以前出生，按本月排。 */
  | 'leap-month-as-this-month'
  /** 闰月十六以后出生，按下个月排。 */
  | 'leap-month-as-next-month';

export interface ZiweiChart {
  basis: ZiweiBasis;
  /** 真实的农历日期（闰月照实写 isLeapMonth），晚子时已经算到第二天。 */
  lunar: { year: StemBranch; month: number; day: number; isLeapMonth: boolean; hour: Branch };
  soul: Branch;
  body: Branch;
  fiveElementsClass: FiveElementsClass;
  /** 恒为 12 个，palaces[i].branch === BRANCHES[i]。 */
  palaces: readonly ZiweiPalace[];
  /** 12 个大限，按岁数排。 */
  decadals: readonly ZiweiDecadal[];
  /** 能看运限的年份：出生那年（虚岁 1）到虚岁 120，只在 1900–2100 年以内。 */
  horoscopeYears: readonly [number, number];
  notices: readonly ZiweiNotice[];
}

/** 公历的一天。 */
export interface SolarDay { year: number; month: number; day: number }

/**
 * 看哪一年的运限，带上就在结果里附 horoscope：
 * year 是指定的年份，不在 horoscopeYears 里就返回 year-out-of-range；
 * today 是「今天」，看今天所在的农历年，不在 horoscopeYears 里就看最近的一头。
 */
export type ZiweiOptions = { school?: School } & ({ year?: number; today?: never } | { today: SolarDay; year?: never });

export type ZiweiResult =
  | BirthFailure
  | { status: 'unknown-time'; missing: ['hour'] }
  | { status: 'year-out-of-range'; years: readonly [number, number] }
  | { status: 'complete'; chart: ZiweiChart; horoscope?: ZiweiHoroscope };
