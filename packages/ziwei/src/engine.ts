import { astro } from 'iztro';
import { Lunar } from 'lunar-typescript';
import type { ZiweiMoment } from './moment';
import {
  ADJECTIVE_STARS, BOSHI12, BRANCHES, BRIGHTNESSES, CHANGSHENG12, FIVE_ELEMENTS_CLASSES, JIANGQIAN12,
  MAJOR_STARS, MINOR_STARS, MUTAGENS, PALACE_NAMES, SIXTY_JIAZI, STEMS, SUIQIAN12,
  type Branch, type MutagenStar, type MutagenStars, type Stem, type ZiweiChart, type ZiweiDecadal, type ZiweiHoroscope,
  type ZiweiPalace, type ZiweiStar, type ZiweiYear,
} from './types';

/**
 * 全书卷二「安禄权科忌四星变化诀」，十干逐句抄，顺序禄、权、科、忌：「甲廉破武阳为伴，乙机梁紫月交侵，丙同机昌廉贞位，
 * 丁月同机巨门寻，戊贪月弼机为主，己武贪梁曲最平，庚日武阴同为首，辛巨阳曲昌至临，壬梁紫府武宿是，癸破巨阴贪狼停。」
 * 生年四化交给 iztro 用这张表排；大限、流年、流月四化也只查这张表。iztro 原表只有壬干不同（化科写左辅）。
 */
const QUANSHU_MUTAGENS: Record<Stem, readonly [MutagenStar, MutagenStar, MutagenStar, MutagenStar]> = {
  甲: ['廉贞', '破军', '武曲', '太阳'], 乙: ['天机', '天梁', '紫微', '太阴'], 丙: ['天同', '天机', '文昌', '廉贞'],
  丁: ['太阴', '天同', '天机', '巨门'], 戊: ['贪狼', '太阴', '右弼', '天机'], 己: ['武曲', '贪狼', '天梁', '文曲'],
  庚: ['太阳', '武曲', '太阴', '天同'], 辛: ['巨门', '太阳', '文曲', '文昌'], 壬: ['天梁', '紫微', '天府', '武曲'],
  癸: ['破军', '巨门', '太阴', '贪狼'],
};

/** 派别和它的四化表绑在一行里，类型上拼不出表里没有的组合。 */
const SCHOOLS = {
  quanshu: { algorithm: 'default', mutagens: QUANSHU_MUTAGENS },
} as const satisfies Record<string, { algorithm: 'default'; mutagens: Record<Stem, readonly MutagenStar[]> }>;
export type School = keyof typeof SCHOOLS;

export type Placement = Omit<ZiweiChart, 'basis' | 'notices' | 'horoscopeYears'>;

function member<T extends string>(values: readonly T[], value: unknown, what: string): T {
  if (!values.includes(value as T)) throw new Error(`iztro returned an unknown ${what}: ${String(value)}`);
  return value as T;
}

type IztroStar = { name: string; brightness?: string; mutagen?: string };
const marks = ({ brightness, mutagen }: IztroStar) => ({
  ...(brightness ? { brightness: member(BRIGHTNESSES, brightness, 'brightness') } : {}),
  ...(mutagen ? { mutagen: member(MUTAGENS, mutagen, 'mutagen') } : {}),
});

/**
 * 全书卷二「安旬中空亡诀」：「甲子旬中空戌亥……」，一旬空两个宫。iztro 只安和年支阴阳相同的那一个，
 * 所以外壳不用 iztro 的旬空，照原文两个宫都安。
 */
function xunkong(stem: Stem, branch: Branch): readonly Branch[] {
  const jia = (BRANCHES.indexOf(branch) - STEMS.indexOf(stem) + 12) % 12;
  return [BRANCHES[(jia + 10) % 12], BRANCHES[(jia + 11) % 12]];
}

function mutagensOf(stem: Stem, school: School): MutagenStars {
  const [禄, 权, 科, 忌] = SCHOOLS[school].mutagens[stem];
  return { 禄, 权, 科, 忌 };
}

/** 农历 year 年 month 月初一的公历日期，交给 iztro 的运限查询。 */
const lunarFirst = (year: number, month: number) => Lunar.fromYmd(year, month, 1).getSolar().toYmd();

/**
 * 全仓库唯一调用 iztro 的地方。必须走 withOptions：bySolar 不收 config，传了会被悄悄忽略。
 * 配置写死：正月初一换年（出生年和运限都是）、虚岁按正月初一加一岁、晚子时算第二天、闰月以十五为界（fixLeap）。
 * withOptions 同步换上配置、算完换回；这里没有 await，并发请求不会串配置。
 * iztro 2.6.2 起盘会记住生成时的配置，之后的 horoscope / monthlyList 仍按这套配置算。
 */
export function place(moment: ZiweiMoment, school: School): {
  placement: Placement;
  /** 出生那个农历年的年份数字（正月初一换年）。 */
  lunarYear: number;
  /** 某一年所在的那段运限，只列 shown 以内的年份；年份由调用方先检查在 shown 以内。 */
  horoscope: (year: number, shown: readonly [number, number]) => ZiweiHoroscope;
} {
  const a = astro.withOptions({
    type: 'solar', dateStr: moment.solarDate, timeIndex: moment.timeIndex, gender: moment.gender,
    fixLeap: true, language: 'zh-CN',
    config: {
      yearDivide: 'normal', horoscopeDivide: 'normal', ageDivide: 'normal', dayDivide: 'forward',
      algorithm: SCHOOLS[school].algorithm,
      mutagens: Object.fromEntries(Object.entries(SCHOOLS[school].mutagens).map(([stem, stars]) => [stem, [...stars]])),
    },
  });
  const { lunarDate } = a.rawDates;
  const yearStem = member(STEMS, a.rawDates.chineseDate.yearly[0], 'stem');
  const yearBranch = member(BRANCHES, a.rawDates.chineseDate.yearly[1], 'branch');
  const voidBranches = xunkong(yearStem, yearBranch);
  const byBranch = new Map<Branch, ZiweiPalace>();
  for (const p of a.palaces) {
    const branch = member(BRANCHES, p.earthlyBranch, 'branch');
    const stars: ZiweiStar[] = [
      ...p.majorStars.filter(s => s.type === 'major').map(s => {
        const { brightness, ...rest } = marks(s);
        if (!brightness) throw new Error(`iztro returned no brightness for ${s.name}`);
        return { kind: 'major' as const, name: member(MAJOR_STARS, s.name, 'major star'), brightness, ...rest };
      }),
      ...p.minorStars.map(s => ({ kind: 'minor' as const, name: member(MINOR_STARS, s.name, 'minor star'), ...marks(s) })),
      ...p.adjectiveStars.filter(s => s.name !== '旬空')
        .map(s => ({ kind: 'adjective' as const, name: member(ADJECTIVE_STARS, s.name, 'adjective star') })),
      ...(voidBranches.includes(branch) ? [{ kind: 'adjective' as const, name: '旬空' as const }] : []),
    ];
    byBranch.set(branch, {
      branch,
      stem: member(STEMS, p.heavenlyStem, 'stem'),
      name: member(PALACE_NAMES, p.name, 'palace name'),
      stars,
      changsheng12: member(CHANGSHENG12, p.changsheng12, 'changsheng12'),
      boshi12: member(BOSHI12, p.boshi12, 'boshi12'),
      jiangqian12: member(JIANGQIAN12, p.jiangqian12, 'jiangqian12'),
      suiqian12: member(SUIQIAN12, p.suiqian12, 'suiqian12'),
    });
  }
  const palaces = BRANCHES.map(branch => {
    const palace = byBranch.get(branch);
    if (!palace) throw new Error(`iztro returned no palace at ${branch}`);
    return palace;
  });
  const lunarYear = lunarDate.lunarYear;
  /** iztro 的宫位序号从寅起。 */
  const branchAt = (index: number) => member(BRANCHES, a.palaces[index]?.earthlyBranch, 'branch');
  const decadals: ZiweiDecadal[] = a.palaces
    .map(p => {
      const stem = member(STEMS, p.decadal.heavenlyStem, 'stem');
      const [from, to] = p.decadal.range;
      return {
        branch: member(BRANCHES, p.earthlyBranch, 'branch'), stem, ages: [from, to] as const,
        years: [lunarYear + from - 1, lunarYear + to - 1] as const, mutagens: mutagensOf(stem, school),
      };
    })
    .sort((x, y) => x.ages[0] - y.ages[0]);

  const yearRow = (year: number): ZiweiYear => {
    // 时辰只影响流时，这里用不到；早子不会把日子挪到第二天。
    const h = a.horoscope(lunarFirst(year, 1), 0);
    const stem = member(STEMS, h.yearly.heavenlyStem, 'stem');
    const stemBranch = member(SIXTY_JIAZI, `${stem}${h.yearly.earthlyBranch}`, 'year stem-branch');
    const age = h.age.nominalAge;
    if (age !== year - lunarYear + 1) throw new Error(`iztro returned age ${age} for ${year}`);
    return {
      year, stemBranch, age, soul: branchAt(h.yearly.index), minor: branchAt(h.age.index),
      ...(age < decadals[0].ages[0] ? { childhood: branchAt(h.decadal.index) } : {}),
      mutagens: mutagensOf(stem, school),
    };
  };
  const horoscope = (year: number, [firstYear, lastYear]: readonly [number, number]): ZiweiHoroscope => {
    const age = year - lunarYear + 1;
    const index = decadals.findIndex(d => d.ages[0] <= age && age <= d.ages[1]);
    const [fromAge, toAge] = index < 0 ? [1, decadals[0].ages[0] - 1] : decadals[index].ages;
    const years = Array.from({ length: toAge - fromAge + 1 }, (_, i) => lunarYear + fromAge - 1 + i)
      .filter(y => firstYear <= y && y <= lastYear).map(yearRow);
    const listed = a.monthlyList(year, true);
    const months = listed.filter(m => m.part === 'normal').map(m => {
      const stem = member(STEMS, m.heavenlyStem, 'stem');
      return {
        month: m.month, stemBranch: member(SIXTY_JIAZI, `${stem}${m.earthlyBranch}`, 'month stem-branch'),
        soul: branchAt(m.index), mutagens: mutagensOf(stem, school),
      };
    });
    if (months.map(m => m.month).join() !== '1,2,3,4,5,6,7,8,9,10,11,12') throw new Error(`iztro listed months ${months.map(m => m.month)}`);
    const leapMonth = listed.find(m => m.isLeapMonth)?.month;
    return {
      period: index < 0 ? { kind: 'childhood' } : { kind: 'decadal', index },
      years, year, months, ...(leapMonth === undefined ? {} : { leapMonth }),
    };
  };

  const placement: Placement = {
    lunar: {
      year: member(SIXTY_JIAZI, `${yearStem}${yearBranch}`, 'year stem-branch'),
      month: lunarDate.lunarMonth,
      day: lunarDate.lunarDay,
      isLeapMonth: lunarDate.isLeap,
      hour: member(BRANCHES, a.rawDates.chineseDate.hourly[1], 'branch'),
    },
    soul: member(BRANCHES, a.earthlyBranchOfSoulPalace, 'branch'),
    body: member(BRANCHES, a.earthlyBranchOfBodyPalace, 'branch'),
    fiveElementsClass: member(FIVE_ELEMENTS_CLASSES, a.fiveElementsClass, 'five elements class'),
    palaces,
    decadals,
  };
  return { placement, lunarYear, horoscope };
}
