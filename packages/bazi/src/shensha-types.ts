import type { Slot } from './relations-types';

/**
 * 单个神煞结果项
 */
export interface ShenShaItem {
  name: string;        // e.g. "天乙贵人"
  shortName: string;   // e.g. "天乙" (for badge display)
  targetType: 'gan' | 'zhi';  // what to match against pillar
  targets: string[];   // e.g. ['丑', '未']
}

/**
 * calculateShenSha 返回值
 */
export type ShenShaList = ShenShaItem[];

/**
 * assignShenshaToColumns 返回值: index 0-5 = [年柱, 月柱, 日柱, 时柱, 胎元, 命宫]
 * each inner string[] is the shortNames of matching 神煞 for that column
 */
export type ShenshaPerColumn = string[][];

/**
 * 单行流年数据
 * year: 公历年份
 * ganZhi: 年干支，2-char string from getYearGanZhi()
 * shensha: 该年命中的神煞 shortName 数组（来自 assignShenshaToGanZhi）
 */
export interface LiuNianRow {
  year: number;
  ganZhi: string;
  shensha: string[];
}

/**
 * 单行流月数据
 * month: 八字月序号 1–12 (1=寅月, 12=丑月)
 * label: 地支月名，e.g. "寅月"
 * ganZhi: 月干支，2-char string from getMonthGanZhi()
 * shensha: 该月命中的神煞 shortName 数组（来自 assignShenshaToGanZhi）
 */
export interface LiuYueRow {
  month: number;
  label: string;
  ganZhi: string;
  shensha: string[];
}

/**
 * 神煞口径。display-v1 是最早的一套查法（18 个神煞），保持不变（只有太极贵人按古籍改过）；
 * ziping-day 按日主查，gufa-year 按年柱查。
 */
export type ShenshaProfile = 'display-v1' | 'ziping-day' | 'gufa-year';
export type DeepShenshaProfile = Exclude<ShenshaProfile, 'display-v1'>;

export type ShenshaName =
  | '天乙贵人' | '文昌贵人' | '太极贵人' | '禄神' | '羊刃' | '天德贵人' | '月德贵人'
  | '桃花' | '驿马' | '华盖' | '将星' | '劫煞' | '灾煞' | '亡神' | '孤辰' | '寡宿' | '红鸾' | '天喜'
  | '金舆' | '学堂' | '流霞' | '血刃' | '魁罡' | '十恶大败' | '阴阳差错';

/** 拿哪个字去查表。年纳音指年柱纳音的五行。 */
export type ShenshaKey = '年干' | '日干' | '月支' | '年支' | '日支' | '年纳音';

/** 在哪些柱里找：全部 = 原局四柱、胎元、命宫，以及给定的大运、流年。 */
export type ShenshaWithin = '日柱' | '月日时三柱' | '全部';

/**
 * 一个神煞按一种查法的结果，连同查法依据。hits 为空就是「本命没有」，查法依据照样给出。
 * targets 里一个字的是天干或地支，两个字的是整柱；某柱的干、支或干支在 targets 里即为命中。
 */
export interface ShenshaFinding {
  /** 神煞名 + 查法，同一张盘里唯一，例如「天乙贵人:日干」「魁罡:日柱」。 */
  id: string;
  name: ShenshaName;
  /** 查法依据：用哪一柱的哪个字查的表。空数组表示不查表，直接看柱本身是不是 targets 之一。 */
  by: Array<{ key: ShenshaKey; char: string }>;
  targets: string[];
  within: ShenshaWithin;
  /** 查表用的那一柱，自己不计入命中（如年支查将星，年柱本身不算）。 */
  excludes?: Slot;
  hits: Slot[];
  /** hits 里整柱是「正」的那几柱，如古法学堂的正学堂（《渊海子平·论十干学堂》「金生人见巳，辛巳为正」）。 */
  zheng?: Slot[];
  /** 日干是阴干时的羊刃：子平只论阳干刃，阴干刃是通行补列。 */
  yinGan?: true;
}
