import { EightChar, LunarUtil, Solar } from 'lunar-typescript';
import type { BirthGender } from '@taoly/calendar';
import type { ProfessionalData, ProfessionalPillarData, ProfessionalDaYunData, ThreePillars, XiaoYunRow } from './types';

// 60-pair NaYin lookup table for DaYun (DaYun has no getNaYin() method)
// Source: traditional Chinese metaphysics, stable 2500-year fixed data
const NAYIN_TABLE: Record<string, string> = {
  "甲子": "海中金", "乙丑": "海中金",
  "丙寅": "炉中火", "丁卯": "炉中火",
  "戊辰": "大林木", "己巳": "大林木",
  "庚午": "路旁土", "辛未": "路旁土",
  "壬申": "剑锋金", "癸酉": "剑锋金",
  "甲戌": "山头火", "乙亥": "山头火",
  "丙子": "涧下水", "丁丑": "涧下水",
  "戊寅": "城头土", "己卯": "城头土",
  "庚辰": "白蜡金", "辛巳": "白蜡金",
  "壬午": "杨柳木", "癸未": "杨柳木",
  "甲申": "泉中水", "乙酉": "泉中水",
  "丙戌": "屋上土", "丁亥": "屋上土",
  "戊子": "霹雳火", "己丑": "霹雳火",
  "庚寅": "松柏木", "辛卯": "松柏木",
  "壬辰": "长流水", "癸巳": "长流水",
  "甲午": "沙中金", "乙未": "沙中金",
  "丙申": "山下火", "丁酉": "山下火",
  "戊戌": "平地木", "己亥": "平地木",
  "庚子": "壁上土", "辛丑": "壁上土",
  "壬寅": "金箔金", "癸卯": "金箔金",
  "甲辰": "覆灯火", "乙巳": "覆灯火",
  "丙午": "天河水", "丁未": "天河水",
  "戊申": "大驿土", "己酉": "大驿土",
  "庚戌": "钗钏金", "辛亥": "钗钏金",
  "壬子": "桑柘木", "癸丑": "桑柘木",
  "甲寅": "大溪水", "乙卯": "大溪水",
  "丙辰": "沙中土", "丁巳": "沙中土",
  "戊午": "天上火", "己未": "天上火",
  "庚申": "石榴木", "辛酉": "石榴木",
  "壬戌": "大海水", "癸亥": "大海水",
};

function getShiShen(dayGan: string, targetGan: string): string {
  return LunarUtil.SHI_SHEN[dayGan + targetGan] || "—";
}

function getHideGanWithShiShen(dayGan: string, zhi: string): Array<{ gan: string; shiShen: string }> {
  const hideGans: string[] = LunarUtil.ZHI_HIDE_GAN[zhi] || [];
  return hideGans.map(hg => ({ gan: hg, shiShen: getShiShen(dayGan, hg) }));
}

const STEMS = LunarUtil.GAN.slice(1);
const BRANCHES = LunarUtil.ZHI.slice(1);

/**
 * 十二长生 of `zhi` for day stem `dayGan`, the same table lunar's own getYearDiShi() etc. read: yang stems
 * run forward, yin stems backward. Branches count from 子 = 0 here; LunarUtil.ZHI starts with an empty
 * slot, and passing its index to EightChar.getDiShi would put every 胎元, 命宫 and 大运 one stage off.
 */
export function twelveStageOf(dayGan: string, zhi: string): string {
  const ganIndex = STEMS.indexOf(dayGan);
  const zhiIndex = BRANCHES.indexOf(zhi);
  if (ganIndex < 0 || zhiIndex < 0) return "—";
  return LunarUtil.CHANG_SHENG[(LunarUtil.CHANG_SHENG_OFFSET[dayGan] + (ganIndex % 2 === 0 ? zhiIndex : -zhiIndex) + 12) % 12];
}

/**
 * The two EightChars a chart is read from. Year, month, 胎元 and 大运 turn at solar terms and come from
 * `term`, cast at BirthInput.termTime; the day, the hour and every 十神, 长生 and 空亡 counted from the day stem
 * come from `sun`. The same object when one time casts both.
 *
 * `yearOffset` goes onto every calendar year `term`'s 大运 and 小运 report. lunar-typescript counts them from the
 * year of the termTime date, but a birth's years (虚岁) count from its own date,
 * BirthInput.year: a New York birth on 12-31 is already 01-01 on the Beijing clock.
 */
export interface Cast { term: EightChar; sun: EightChar; yearOffset: number }

type Moment = { year: number; month: number; day: number; hour: number; minute?: number; second?: number };
const eightCharAt = (t: Moment) => Solar.fromYmdHms(t.year, t.month, t.day, t.hour, t.minute ?? 0, t.second ?? 0).getLunar().getEightChar();
/** `dayStartsAt: 'zi-hour'` turns the day pillar at 23:00; the hour pillar already reads the next day's stem then. */
export function castOf(time: Moment, termTime: Moment | undefined, dayStartsAt: 'midnight' | 'zi-hour' = 'midnight'): Cast {
  const sun = eightCharAt(time);
  if (dayStartsAt === 'zi-hour') sun.setSect(1);
  return termTime ? { sun, term: eightCharAt(termTime), yearOffset: time.year - termTime.year } : { sun, term: sun, yearOffset: 0 };
}

/**
 * 命宫 or 身宫: lunar-typescript's getMingGong / getShenGong arithmetic, with the month branch and the year stem
 * taken from `term` and the hour branch from `sun`. MONTH_ZHI starts 寅 = 1; 身宫 counts the hour in ZHI, 子 = 1.
 */
function palaceOf(kind: 'ming' | 'shen', { term, sun }: Cast): string {
  const month = LunarUtil.MONTH_ZHI.indexOf(term.getMonthZhi());
  const offset = kind === 'ming'
    ? (month + LunarUtil.MONTH_ZHI.indexOf(sun.getTimeZhi()) >= 14 ? 26 : 14) - (month + LunarUtil.MONTH_ZHI.indexOf(sun.getTimeZhi()))
    : (month + LunarUtil.ZHI.indexOf(sun.getTimeZhi()) - 1) % 12 + 1;
  const gan = ((LunarUtil.GAN.indexOf(term.getYearGan()) * 2 + offset) - 1) % 10 + 1;
  return LunarUtil.GAN[gan] + LunarUtil.MONTH_ZHI[offset];
}
export const mingGongOf = (cast: Cast) => palaceOf('ming', cast);
export const shenGongOf = (cast: Cast) => palaceOf('shen', cast);

/** Ten God, hidden stems, 纳音, 十二长生 and 空亡 of a pillar, all relative to the day stem. */
function pillarOf(label: string, ganZhi: string, dayGan: string, kongWang: string, shiShenGan = getShiShen(dayGan, ganZhi[0])): ProfessionalPillarData {
  return {
    label, ganZhi, shiShenGan,
    hideGan: getHideGanWithShiShen(dayGan, ganZhi[1]),
    naYin: LunarUtil.NAYIN[ganZhi] ?? '',
    diShi: twelveStageOf(dayGan, ganZhi[1]),
    kongWang,
  };
}

function natalPillarsOf({ term, sun }: Cast, gender: BirthGender): [...ThreePillars, ProfessionalPillarData] {
  const dayGan = sun.getDayGan();
  const kongWang = sun.getDayXunKong(); // one shared value for all pillars
  return [
    pillarOf("年柱", term.getYear(), dayGan, kongWang),
    pillarOf("月柱", term.getMonth(), dayGan, kongWang),
    pillarOf("日柱", sun.getDay(), dayGan, kongWang, gender === 'Male' ? "元男" : "元女"),
    pillarOf("时柱", sun.getTime(), dayGan, kongWang),
  ];
}

export function threePillarsOf(cast: Cast, gender: BirthGender): ThreePillars {
  const [year, month, day] = natalPillarsOf(cast, gender);
  return [year, month, day];
}

export function professionalOf(cast: Cast, gender: BirthGender): ProfessionalData {
  const { term, sun } = cast;
  const dayGan = sun.getDayGan();
  const kongWang = sun.getDayXunKong();
  const pillars = [
    ...natalPillarsOf(cast, gender),
    pillarOf("胎元", term.getTaiYuan(), dayGan, kongWang),
    pillarOf("命宫", mingGongOf(cast), dayGan, kongWang),
  ];

  // DaYun professional data
  const dayunRaw = term.getYun(gender === 'Male' ? 1 : 0).getDaYun();

  const daYuns: ProfessionalDaYunData[] = [];
  for (let i = 1; i < dayunRaw.length; i++) {
    const dy = dayunRaw[i];
    if (!dy || !dy.getGanZhi()) continue;

    const gz = dy.getGanZhi();
    const dyGan = gz.charAt(0); // DaYun has no getGan() -- decompose string
    const dyZhi = gz.charAt(1); // DaYun has no getZhi() -- decompose string

    const hideGans: string[] = LunarUtil.ZHI_HIDE_GAN[dyZhi] || [];
    const shiShenZhi = hideGans.length > 0 ? (getShiShen(dayGan, hideGans[0]) || "—") : "—";

    daYuns.push({
      ganZhi: gz,
      startAge: dy.getStartAge(),
      startYear: dy.getStartYear() + cast.yearOffset,
      endYear: dy.getEndYear() + cast.yearOffset,
      shiShenGan: getShiShen(dayGan, dyGan),
      shiShenZhi,
      hideGan: getHideGanWithShiShen(dayGan, dyZhi),
      naYin: NAYIN_TABLE[gz] || "—", // table: DaYun has no getNaYin()
      diShi: twelveStageOf(dayGan, dyZhi),
      kongWang: dy.getXunKong(),
    });
  }

  return { pillars, daYuns };
}

/**
 * 小运 before the first 大运: lunar-typescript's XiaoYun, one per year from birth until 大运 starts, stepping from
 * the hour pillar at true solar time in the direction 大运 runs.
 */
export function xiaoYunOf({ term, sun, yearOffset }: Cast, gender: BirthGender): XiaoYunRow[] {
  const yun = term.getYun(gender === 'Male' ? 1 : 0);
  const before = yun.getDaYun()[0];
  const hour = LunarUtil.getJiaZiIndex(sun.getTime());
  return Array.from({ length: Math.max(0, before.getEndYear() - before.getStartYear() + 1) }, (_, i) => {
    const ganZhi = LunarUtil.JIA_ZI[((hour + (yun.isForward() ? i + 1 : -(i + 1))) % 60 + 60) % 60];
    return { year: before.getStartYear() + yearOffset + i, age: before.getStartAge() + i, ganZhi, xunKong: LunarUtil.getXunKong(ganZhi) };
  });
}
