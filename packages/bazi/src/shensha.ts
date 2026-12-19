import { Solar } from 'lunar-typescript';
import {
  TIAN_YI_TABLE,
  WENCHANG_TABLE,
  TAIJI_TABLE,
  LUSHEN_TABLE,
  YANG_REN_TABLE,
  TIANDE_TABLE,
  YUEDE_TABLE,
  TAOHUA_TABLE,
  YIMA_TABLE,
  HUAGAI_TABLE,
  JIANGXING_TABLE,
  JIESHA_TABLE,
  ZAISHA_TABLE,
  WANGSHEN_TABLE,
  GUCHEN_TABLE,
  GUASU_TABLE,
  HONGLUAN_TABLE,
  TIANXI_TABLE,
  SHENSHA_SHORT_NAMES,
  SHENSHA_PRIORITY,
  TIANGAN_SET,
  type ShenshaKind,
} from './shensha-data';
import { ShenShaItem, ShenShaList, ShenshaPerColumn } from './shensha-types';
import { ProfessionalPillarData } from './types';

// ── Private helpers ─────────────────────────────────────────

function makeItem(
  name: string,
  targetType: 'gan' | 'zhi',
  targets: string[]
): ShenShaItem {
  return {
    name,
    shortName: SHENSHA_SHORT_NAMES[name] ?? name,
    targetType,
    targets,
  };
}

function dedup(arr: string[]): string[] {
  return [...new Set(arr)];
}

// ── calculateShenSha ────────────────────────────────────────

/**
 * 查表计算命盘神煞列表（18 个神煞）
 * @param dayGan  日干  e.g. '甲'
 * @param monthZhi 月支 e.g. '午'
 * @param yearZhi  年支 e.g. '子'
 * @param dayZhi   日支 e.g. '子'
 * @returns ShenShaList — exactly 18 ShenShaItem objects
 */
export const calculateShenSha = (
  dayGan: string,
  monthZhi: string,
  yearZhi: string,
  dayZhi: string,
): ShenShaList => {
  // 天乙贵人 (日干 → 2个地支)
  const tianYiTargets = TIAN_YI_TABLE[dayGan] ?? [];
  const ss01 = makeItem('天乙贵人', 'zhi', tianYiTargets);

  // 文昌贵人 (日干 → 地支)
  const wenchang = WENCHANG_TABLE[dayGan];
  const ss02 = makeItem('文昌贵人', 'zhi', wenchang ? [wenchang] : []);

  // 太极贵人 (日干 → 多个地支)
  const taijiTargets = TAIJI_TABLE[dayGan] ?? [];
  const ss03 = makeItem('太极贵人', 'zhi', taijiTargets);

  // 禄神 (日干 → 地支)
  const lushen = LUSHEN_TABLE[dayGan];
  const ss04 = makeItem('禄神', 'zhi', lushen ? [lushen] : []);

  // 羊刃 (日干 → 地支)
  const yangRen = YANG_REN_TABLE[dayGan];
  const ss05 = makeItem('羊刃', 'zhi', yangRen ? [yangRen] : []);

  // 天德贵人 (月支 → 天干或地支)
  const tiande = TIANDE_TABLE[monthZhi];
  const tiandeType: 'gan' | 'zhi' = tiande
    ? (TIANGAN_SET.has(tiande) ? 'gan' : 'zhi')
    : 'zhi';
  const ss06 = makeItem('天德贵人', tiandeType, tiande ? [tiande] : []);

  // 月德贵人 (月支 → 天干, always gan)
  const yuede = YUEDE_TABLE[monthZhi];
  const ss07 = makeItem('月德贵人', 'gan', yuede ? [yuede] : []);

  // 三合局查法 — dual lookup (yearZhi + dayZhi), dedup targets
  const taohuaYr = TAOHUA_TABLE[yearZhi];
  const taohuaDy = TAOHUA_TABLE[dayZhi];
  const ss08 = makeItem('桃花', 'zhi', dedup([...(taohuaYr ? [taohuaYr] : []), ...(taohuaDy ? [taohuaDy] : [])]));

  const yimaYr = YIMA_TABLE[yearZhi];
  const yimaDy = YIMA_TABLE[dayZhi];
  const ss09 = makeItem('驿马', 'zhi', dedup([...(yimaYr ? [yimaYr] : []), ...(yimaDy ? [yimaDy] : [])]));

  const huagaiYr = HUAGAI_TABLE[yearZhi];
  const huagaiDy = HUAGAI_TABLE[dayZhi];
  const ss10 = makeItem('华盖', 'zhi', dedup([...(huagaiYr ? [huagaiYr] : []), ...(huagaiDy ? [huagaiDy] : [])]));

  const jiangxingYr = JIANGXING_TABLE[yearZhi];
  const jiangxingDy = JIANGXING_TABLE[dayZhi];
  const ss11 = makeItem('将星', 'zhi', dedup([...(jiangxingYr ? [jiangxingYr] : []), ...(jiangxingDy ? [jiangxingDy] : [])]));

  const jieshaYr = JIESHA_TABLE[yearZhi];
  const jieshaDy = JIESHA_TABLE[dayZhi];
  const ss12 = makeItem('劫煞', 'zhi', dedup([...(jieshaYr ? [jieshaYr] : []), ...(jieshaDy ? [jieshaDy] : [])]));

  const zaishaYr = ZAISHA_TABLE[yearZhi];
  const zaishaDy = ZAISHA_TABLE[dayZhi];
  const ss13 = makeItem('灾煞', 'zhi', dedup([...(zaishaYr ? [zaishaYr] : []), ...(zaishaDy ? [zaishaDy] : [])]));

  const wangshenYr = WANGSHEN_TABLE[yearZhi];
  const wangshenDy = WANGSHEN_TABLE[dayZhi];
  const ss14 = makeItem('亡神', 'zhi', dedup([...(wangshenYr ? [wangshenYr] : []), ...(wangshenDy ? [wangshenDy] : [])]));

  // 孤辰 (年支 → 地支)
  const guchen = GUCHEN_TABLE[yearZhi];
  const ss15 = makeItem('孤辰', 'zhi', guchen ? [guchen] : []);

  // 寡宿 (年支 → 地支)
  const guasu = GUASU_TABLE[yearZhi];
  const ss16 = makeItem('寡宿', 'zhi', guasu ? [guasu] : []);

  // 红鸾 (年支 → 地支)
  const hongluan = HONGLUAN_TABLE[yearZhi];
  const ss17 = makeItem('红鸾', 'zhi', hongluan ? [hongluan] : []);

  // 天喜 (年支 → 地支)
  const tianxi = TIANXI_TABLE[yearZhi];
  const ss18 = makeItem('天喜', 'zhi', tianxi ? [tianxi] : []);

  return [ss01, ss02, ss03, ss04, ss05, ss06, ss07, ss08, ss09, ss10, ss11, ss12, ss13, ss14, ss15, ss16, ss17, ss18];
};

// ── assignShenshaToColumns ──────────────────────────────────

/**
 * 将神煞列表分配到 6 个柱（年/月/日/时/胎元/命宫）
 * @param shenshaList  calculateShenSha 返回值
 * @param pillars      ProfessionalPillarData[]（长度 6）
 * @returns string[][] — 每柱匹配到的神煞 shortName 数组
 */
export const assignShenshaToColumns = (
  shenshaList: ShenShaList,
  pillars: ProfessionalPillarData[],
): ShenshaPerColumn => {
  return pillars.map(pillar => {
    if (pillar.ganZhi.length < 2) return [];
    const tiangan = pillar.ganZhi.charAt(0);
    const dizhi = pillar.ganZhi.charAt(1);
    const matched: string[] = [];
    for (const item of shenshaList) {
      if (item.targetType === 'zhi') {
        if (item.targets.includes(dizhi)) {
          matched.push(item.shortName);
        }
      } else {
        // 'gan'
        if (item.targets.includes(tiangan)) {
          matched.push(item.shortName);
        }
      }
    }
    return matched;
  });
};

// ── assignShenshaToGanZhi ───────────────────────────────────

/**
 * 将神煞列表匹配单个 ganZhi 字符串（2 字符：天干+地支）
 * 用于大运/流年/流月的神煞查询
 * @param shenshaList  calculateShenSha 返回值
 * @param ganZhi       2-char string, e.g. "甲子" — charAt(0)=天干, charAt(1)=地支
 * @returns string[] — 匹配到的神煞 shortName 数组
 */
export const assignShenshaToGanZhi = (
  shenshaList: ShenShaList,
  ganZhi: string,
): string[] => {
  if (ganZhi.length < 2) return [];
  const tiangan = ganZhi.charAt(0);
  const dizhi = ganZhi.charAt(1);
  const matched: string[] = [];
  for (const item of shenshaList) {
    if (item.targetType === 'zhi') {
      if (item.targets.includes(dizhi)) {
        matched.push(item.shortName);
      }
    } else {
      // 'gan'
      if (item.targets.includes(tiangan)) {
        matched.push(item.shortName);
      }
    }
  }
  return matched;
};

// ── getYearGanZhi ────────────────────────────────────────────

/**
 * 将公历年份转换为天干地支（60 甲子循环）
 * 锚点：1984 = 甲子（60 甲子第 1 位，index 0）
 * 纯数学实现，避免 lunar-typescript 农历年份与公历 1-2 月的边界问题
 * @param year  公历年份，e.g. 2026
 * @returns     2-char ganZhi string, e.g. "丙午"
 */
export const getYearGanZhi = (year: number): string => {
  const TIAN_GAN_LIST = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const DI_ZHI_LIST  = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const idx = ((year - 1984) % 60 + 60) % 60;
  return TIAN_GAN_LIST[idx % 10] + DI_ZHI_LIST[idx % 12];
};

// ── getMonthGanZhi ────────────────────────────────────────────

/**
 * 将八字月序号转换为月干支字符串（通过 lunar-typescript 节气边界）
 * 八字月序号 1=寅月, 2=卯月, ..., 12=丑月
 * 取每个八字月的代表性日期（15日）调用 getLunar().getMonthInGanZhi()
 * 节气边界由 lunar-typescript 内部处理，调用方无需关心
 * 不同于 getYearGanZhi（纯数学，避开立春 1-2 月歧义），月干支天然由节气定义，lunar-typescript 正确处理
 * @param baziYear  公历年份，e.g. 2026（寅月~亥月属于该年，子丑月跨入次年）
 * @param baziMonth 八字月序号 1–12 (1=寅月, 12=丑月)
 * @returns         2-char ganZhi string, e.g. "庚辰"
 */
const BAZI_MONTH_TO_CALENDAR: [number, number][] = [
  [0, 2],  // 1=寅月 → 当年2月
  [0, 3],  // 2=卯月 → 当年3月
  [0, 4],  // 3=辰月 → 当年4月
  [0, 5],  // 4=巳月 → 当年5月
  [0, 6],  // 5=午月 → 当年6月
  [0, 7],  // 6=未月 → 当年7月
  [0, 8],  // 7=申月 → 当年8月
  [0, 9],  // 8=酉月 → 当年9月
  [0, 10], // 9=戌月 → 当年10月
  [0, 11], // 10=亥月 → 当年11月
  [0, 12], // 11=子月 → 当年12月
  [1, 1],  // 12=丑月 → 次年1月
];

export const getMonthGanZhi = (baziYear: number, baziMonth: number): string => {
  const [yearOffset, calMonth] = BAZI_MONTH_TO_CALENDAR[baziMonth - 1];
  return Solar.fromYmd(baziYear + yearOffset, calMonth, 15)
    .getLunar()
    .getMonthInGanZhi();
};

// ── pickColumnShensha ───────────────────────────────────────

export interface ColumnShensha { name: string; kind: ShenshaKind }

const PRIORITY_RANK = new Map(SHENSHA_PRIORITY.map((entry, rank) => [entry.short, { ...entry, rank }]));

/**
 * 从一柱的神煞 shortName 里挑出最多 limit 个，按优先表排序。
 * 超出 limit 时先保证吉、凶各有一个（有凶煞的柱不会被洗成全吉），再按优先表补足。
 */
export const pickColumnShensha = (names: readonly string[], limit = 2): ColumnShensha[] => {
  const ranked = [...new Set(names)]
    .map(name => PRIORITY_RANK.get(name) ?? { short: name, kind: '中' as const, rank: SHENSHA_PRIORITY.length })
    .sort((a, b) => a.rank - b.rank);
  const picked = new Set<typeof ranked[number]>();
  if (ranked.length > limit) {
    for (const kind of ['吉', '凶'] as const) {
      const best = ranked.find(entry => entry.kind === kind);
      if (best && picked.size < limit) picked.add(best);
    }
  }
  for (const entry of ranked) if (picked.size < limit) picked.add(entry);
  return ranked.filter(entry => picked.has(entry)).map(({ short, kind }) => ({ name: short, kind }));
};
