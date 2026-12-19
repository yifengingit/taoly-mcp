import type { ClassicalRelation, Gan, Slot, WuXing } from './relations-types';

/**
 * 经典干支关系规则表。每条规则说明读哪一层字（干 / 支 / 整柱）、几柱参与、哪些字组成立；
 * relations.ts 的通用匹配器对所有柱组合逐条套用，不按关系种类分支。
 *
 * 查法出处：
 * - 天干五合与化神：《三命通会》论十干合、论十干化气
 * - 天干相冲：取甲庚、乙辛、丙壬、丁癸四对是通行子平说法；《五行大义》卷二第十三「论冲破」另列戊壬、甲戌、乙己亦冲破
 * - 六合：《三命通会》论支元六合；化神从通行说法，午未合化火、化土两说并存
 * - 三合、半合：《三命通会》论支元三合（生、旺、库）；半合取生旺、旺库两式，是通行说法
 * - 三会：通行说法（寅卯辰、巳午未、申酉戌、亥子丑）；只输出三字全见
 * - 刑：《三命通会》论三刑（寅巳申、丑戌未、子卯、辰午酉亥自刑）；只见两字（如寅巳）也输出，成不成刑留给调用方判断
 * - 六冲：《三命通会》论冲击；六害：《三命通会》论六害
 * - 六破：《三命通会》只取卯午、丑辰、子酉、未戌四对（「寅申巳亥虽破却逢三合，故不取」），
 *   这里按通行六对输出，寅亥、巳申同时是六合，带 alsoLiuHe 标出，取不取留给调用方
 * - 伏吟、岁运并临、天克地冲：通行子平说法（伏吟 = 干支完全相同，反吟 = 天克地冲）；
 *   原局层内两柱相同，本库叫「原局伏吟」，和运岁伏吟分开
 */

export const GAN = '甲乙丙丁戊己庚辛壬癸';
export const ZHI = '子丑寅卯辰巳午未申酉戌亥';

export type Read = 'gan' | 'zhi' | 'ganZhi';
type Payload<R, K> = Omit<Extract<R, { kind: K }>, 'id' | 'kind' | 'slots' | 'reach' | 'gans' | 'zhis' | 'ganZhis'>;

interface Rule<R, K> {
  kind: K;
  read: Read;
  arity: 2 | 3;
  /** chars 是按 read 读出的字，与 slots 一一对应。 */
  match: (chars: readonly string[], slots: readonly Slot[]) => Payload<R, K> | undefined;
}
/** 产出 R 这组关系的任一条规则。 */
export type RuleFor<R extends { kind: string }> = { [K in R['kind']]: Rule<R, K> }[R['kind']];

/** 不论先后的字组表：键里的字按干支序排好，查表时同样排序。 */
export function unordered<V>(order: string, entries: Record<string, V>): (chars: readonly string[]) => V | undefined {
  const canon = (chars: readonly string[]) => [...chars].sort((a, b) => order.indexOf(a) - order.indexOf(b)).join('');
  const table = new Map(Object.entries(entries).map(([key, value]) => [canon([...key]), value]));
  return chars => table.get(canon(chars));
}
/** 只问有没有、不带别的字段的字组。 */
function set(order: string, keys: string[]): (chars: readonly string[]) => object | undefined {
  const has = unordered(order, Object.fromEntries(keys.map(key => [key, true])));
  return chars => (has(chars) ? {} : undefined);
}
const ganSet = (keys: string[]) => set(GAN, keys);
export const zhiSet = (keys: string[]) => set(ZHI, keys);

const WU_HE = unordered<WuXing>(GAN, { 甲己: '土', 乙庚: '金', 丙辛: '水', 丁壬: '木', 戊癸: '火' });
const GAN_CHONG = ganSet(['甲庚', '乙辛', '丙壬', '丁癸']);
const LIU_HE = unordered<readonly [WuXing, ...WuXing[]]>(ZHI, {
  子丑: ['土'], 寅亥: ['木'], 卯戌: ['火'], 辰酉: ['金'], 巳申: ['水'], 午未: ['火', '土'],
});
const LIU_CHONG = zhiSet(['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥']);

/** 三合局：长生、帝旺、墓库。半合由它推出，不另列。 */
export const SAN_HE_JU: ReadonlyArray<readonly [string, WuXing]> = [['申子辰', '水'], ['亥卯未', '木'], ['寅午戌', '火'], ['巳酉丑', '金']];
const SAN_HE = unordered<WuXing>(ZHI, Object.fromEntries(SAN_HE_JU));
const BAN_HE = unordered<{ ju: WuXing; half: '生旺' | '旺库' }>(ZHI, Object.fromEntries(SAN_HE_JU.flatMap(([[sheng, wang, ku], ju]) => [
  [sheng + wang, { ju, half: '生旺' }],
  [wang + ku, { ju, half: '旺库' }],
] as const)));
const SAN_HUI = unordered<WuXing>(ZHI, { 寅卯辰: '木', 巳午未: '火', 申酉戌: '金', 亥子丑: '水' });

const SAN_XING_GROUPS = ['寅巳申', '丑未戌'];
const SAN_XING = zhiSet(SAN_XING_GROUPS);
const XIANG_XING = zhiSet(['子卯', ...SAN_XING_GROUPS.flatMap(([a, b, c]) => [a + b, b + c, a + c])]);
const ZI_XING = zhiSet(['辰辰', '午午', '酉酉', '亥亥']);
const LIU_HAI = zhiSet(['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌']);
const LIU_PO = zhiSet(['子酉', '卯午', '丑辰', '未戌', '寅亥', '巳申']);

type SameGanZhiKind = '伏吟' | '岁运并临' | '原局伏吟';
/** 两柱干支全同时按层归类。匹配器每次至多放进一步大运、一个流年，所以两柱都是运岁就是大运对流年。 */
function sameGanZhiKind(slots: readonly Slot[]): SameGanZhiKind {
  const yunSui = slots.filter(slot => slot.at === 'daYun' || slot.at === 'liuNian').length;
  return yunSui === 0 ? '原局伏吟' : yunSui === 2 ? '岁运并临' : '伏吟';
}
const sameGanZhi = (kind: SameGanZhiKind) =>
  ([a, b]: readonly string[], slots: readonly Slot[]) => (a === b && sameGanZhiKind(slots) === kind ? {} : undefined);

export const GAN_WUXING: Record<Gan, WuXing> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const KE: Record<WuXing, WuXing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

export const RULES: readonly RuleFor<ClassicalRelation>[] = [
  { kind: '天干五合', read: 'gan', arity: 2, match: chars => { const hua = WU_HE(chars); return hua && { hua }; } },
  { kind: '天干相冲', read: 'gan', arity: 2, match: GAN_CHONG },
  { kind: '六合', read: 'zhi', arity: 2, match: chars => { const hua = LIU_HE(chars); return hua && { hua }; } },
  { kind: '六冲', read: 'zhi', arity: 2, match: LIU_CHONG },
  { kind: '三合', read: 'zhi', arity: 3, match: chars => { const ju = SAN_HE(chars); return ju && { ju }; } },
  { kind: '半合', read: 'zhi', arity: 2, match: BAN_HE },
  { kind: '三会', read: 'zhi', arity: 3, match: chars => { const fang = SAN_HUI(chars); return fang && { fang }; } },
  { kind: '三刑', read: 'zhi', arity: 3, match: SAN_XING },
  { kind: '相刑', read: 'zhi', arity: 2, match: XIANG_XING },
  { kind: '自刑', read: 'zhi', arity: 2, match: ZI_XING },
  { kind: '六害', read: 'zhi', arity: 2, match: LIU_HAI },
  { kind: '六破', read: 'zhi', arity: 2, match: chars => LIU_PO(chars) && { alsoLiuHe: LIU_HE(chars) !== undefined } },
  { kind: '伏吟', read: 'ganZhi', arity: 2, match: sameGanZhi('伏吟') },
  { kind: '岁运并临', read: 'ganZhi', arity: 2, match: sameGanZhi('岁运并临') },
  { kind: '原局伏吟', read: 'ganZhi', arity: 2, match: sameGanZhi('原局伏吟') },
  {
    kind: '天克地冲', read: 'ganZhi', arity: 2,
    match: ([a, b], [slotA, slotB]) => {
      if (!LIU_CHONG([a[1], b[1]])) return undefined;
      const [ganA, ganB] = [a[0] as Gan, b[0] as Gan];
      const keBy = KE[GAN_WUXING[ganA]] === GAN_WUXING[ganB] ? slotA : KE[GAN_WUXING[ganB]] === GAN_WUXING[ganA] ? slotB : undefined;
      return keBy && { keBy, ganChong: GAN_CHONG([ganA, ganB]) !== undefined };
    },
  },
];
