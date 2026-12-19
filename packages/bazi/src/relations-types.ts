export type Gan = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸';
export type Zhi = '子' | '丑' | '寅' | '卯' | '辰' | '巳' | '午' | '未' | '申' | '酉' | '戌' | '亥';
export type GanZhi = `${Gan}${Zhi}`;
export type WuXing = '木' | '火' | '土' | '金' | '水';

/** 一个干支所在的位置。大运按排出顺序编号（0 起），流年按公历年。 */
export type Slot =
  | { at: 'natal'; pos: 'year' | 'month' | 'day' | 'hour' }
  | { at: 'taiYuan' }
  | { at: 'mingGong' }
  | { at: 'daYun'; index: number }
  | { at: 'liuNian'; year: number };

/**
 * 参与的几柱在原局里隔多远。紧贴 = 相邻两柱，三柱时为连着的三柱。
 * 只有原局四柱之间论远近；胎元、命宫、运岁参与的一律「不论远近」。
 */
export type Reach = '紧贴' | '隔一柱' | '隔两柱' | '不论远近';

type Pair = readonly [Slot, Slot];
type Triple = readonly [Slot, Slot, Slot];

/** id 由 kind + slots 推导，同一张盘里唯一，例如「六冲:month+daYun3」。 */
interface Base<K extends string, S> { id: string; kind: K; slots: S; reach: Reach }
type GanPair<K extends string, P = unknown> = Base<K, Pair> & { gans: readonly [Gan, Gan] } & P;
export type ZhiPair<K extends string, P = unknown> = Base<K, Pair> & { zhis: readonly [Zhi, Zhi] } & P;
type ZhiTriple<K extends string, P = unknown> = Base<K, Triple> & { zhis: readonly [Zhi, Zhi, Zhi] } & P;
type GanZhiPair<K extends string, P = unknown> = Base<K, Pair> & { ganZhis: readonly [GanZhi, GanZhi] } & P;

/**
 * 经典的干支关系：只说有这组字、在哪几柱、是否紧贴、化神或局是什么五行，
 * 不说成不成立、化不化，这些判断留给调用方。gans / zhis / ganZhis 与 slots 一一对应。
 */
export type ClassicalRelation =
  | GanPair<'天干五合', { hua: WuXing }>
  | GanPair<'天干相冲'>
  /** 午未合化火、化土两说并存，所以 hua 是一个或两个五行。 */
  | ZhiPair<'六合', { hua: readonly [WuXing, ...WuXing[]] }>
  | ZhiPair<'六冲'>
  | ZhiTriple<'三合', { ju: WuXing }>
  /** 生旺 = 长生 + 帝旺（申子），旺库 = 帝旺 + 墓库（子辰）；生库两字（申辰）是拱，不在此列。 */
  | ZhiPair<'半合', { ju: WuXing; half: '生旺' | '旺库' }>
  | ZhiTriple<'三会', { fang: WuXing }>
  /** 寅巳申、丑未戌三字全见。 */
  | ZhiTriple<'三刑'>
  /** 子卯，以及寅巳申、丑未戌中任意两字。 */
  | ZhiPair<'相刑'>
  /** 辰辰、午午、酉酉、亥亥。 */
  | ZhiPair<'自刑'>
  | ZhiPair<'六害'>
  /** 《三命通会》只取四对，通行说法六对；寅亥、巳申同时是六合，alsoLiuHe 标出。 */
  | ZhiPair<'六破', { alsoLiuHe: boolean }>
  /**
   * 以下三种都是两柱天干地支完全相同（只认干支全同，不论「地支伏吟」），按参与的是哪一层区分。
   * 原局层 = 原局四柱、胎元、命宫；运岁 = 大运、流年。
   */
  /** 运岁与原局层某柱相同。动态，有应期。 */
  | GanZhiPair<'伏吟'>
  /** 大运与流年相同。动态，有应期。 */
  | GanZhiPair<'岁运并临'>
  /** 原局层内两柱相同，如月日同为癸酉。静态结构，讲性格 / 格局倾向，不作应期推断。 */
  | GanZhiPair<'原局伏吟'>
  /** 反吟：一柱天干克另一柱天干，地支六冲。keBy 是天干施克的那一柱；ganChong 表示两干同时是天干相冲。 */
  | GanZhiPair<'天克地冲', { keBy: Slot; ganChong: boolean }>;
