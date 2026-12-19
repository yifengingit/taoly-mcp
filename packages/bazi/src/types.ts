import type { BirthFailure } from '@taoly/calendar';
// Professional chart calculation types
export interface ProfessionalPillarData {
  label: string;          // "年柱" | "月柱" | "日柱" | "时柱" | "胎元" | "命宫"
  ganZhi: string;         // e.g. "庚午"
  shiShenGan: string;     // e.g. "比肩" | "元男" | "元女" (day pillar maps "日主" to gender label)
  hideGan: Array<{ gan: string; shiShen: string }>;
  naYin: string;          // e.g. "路旁土"
  diShi: string;          // e.g. "沐浴" (十二长生)
  kongWang: string;       // e.g. "申酉" (ec.getDayXunKong() -- one value shared by all pillars)
}

export interface ProfessionalDaYunData {
  ganZhi: string;
  startAge: number;
  startYear: number;
  endYear: number;
  shiShenGan: string;     // 天干十神 (relative to day master)
  shiShenZhi: string;     // 地支主气十神 (first hideGan's 十神)
  hideGan: Array<{ gan: string; shiShen: string }>;
  naYin: string;
  diShi: string;
  kongWang: string;
}

export interface ProfessionalData {
  pillars: ProfessionalPillarData[];  // exactly 6: 年柱/月柱/日柱/时柱/胎元/命宫
  daYuns: ProfessionalDaYunData[];
}

export interface XiaoYunRow { year: number; age: number; ganZhi: string; xunKong: string }
export interface Qiyun {
  /** Elapsed years until fortune starts; professional startAge is nominal age. */
  startAge: number;
  startYear: number;
  daYunList: Array<{ ganZhi: string; startAge: number; startYear: number; endYear: number }>;
}
export interface CompleteChart {
  professional: ProfessionalData;
  qiyun: Qiyun;
  xiaoYun: XiaoYunRow[];
  shensha: import('./shensha-types').ShenShaList;
  shenshaPerColumn: string[][];
  shenshaPerDaYun: string[][];
  liuNians: import('./shensha-types').LiuNianRow[];
  liuYues: import('./shensha-types').LiuYueRow[];
}
export type ThreePillars = [ProfessionalPillarData, ProfessionalPillarData, ProfessionalPillarData];
export interface UnknownTimeChart {
  natal:
    | { status: 'determinate'; pillars: ThreePillars }
    | { status: 'ambiguous'; reason: 'solar-term-time-unknown'; alternatives: [ThreePillars, ThreePillars, ...ThreePillars[]] };
  unavailable: readonly ['hour', 'qiyun', 'daYun', 'xiaoYun', 'mingGong'];
}
export type ChartResult =
  | BirthFailure
  | { status: 'unknown-time'; missing: ['hour']; chart: UnknownTimeChart }
  | { status: 'complete'; chart: CompleteChart };
