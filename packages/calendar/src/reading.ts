import { parseBirth } from './birth';
import { chartTimeOf, summerRegionOf, type ChartMoment, type ChartTimeResult, type ClockBirth, type SummerRegion } from './clock-time';
import type { BirthFailure, BirthInput } from './types';

/** 结果里用到的一条规则：名字、白话说明、出处。 */
export interface Rule<K extends string = string> { rule: K; says: string; source: string }

export type TimeRule =
  | 'true-solar-time' | 'clock-time'
  | 'summer-time-not-in-effect' | 'summer-time-not-checked' | 'summer-time-removed' | 'summer-time-declined' | 'summer-time-assumed';

type ChartTimeOk = Extract<ChartTimeResult, { status: 'ok' }>;
export type ClockFailure = Exclude<ChartTimeResult, { status: 'ok' }> | BirthFailure;

/** 排盘函数收的出生时间，性别除外。 */
export type TimedBirth = Required<Omit<BirthInput, 'gender'>>;

/**
 * 同一个出生时间的另一种排法。why 列出它和主盘不同的每一处：
 * no-summer-time 当时钟表没拨快；other-side-of-term 生在节气交接的另一边；day-from-zi-hour 日柱从 23 点换。
 * 几处同时拿不准时，每一种组合都有一份。
 */
export type AlternativeReason = 'no-summer-time' | 'day-from-zi-hour' | 'other-side-of-term';
export interface Alternative {
  why: AlternativeReason[];
  says: string;
  /** 调用方没说明当时用没用夏令时：请先问用户，再带着 dst 重新调用。 */
  askUser?: 'dst';
}

const SUMMER_SOURCE = 'IANA 时区数据库（依据国务院公报、日本法令和港澳台官方公布的起止日期）';
export const TIME_RULES: Readonly<Record<TimeRule, Rule<TimeRule>>> = {
  'true-solar-time': {
    rule: 'true-solar-time',
    says: '日和时按出生地的真太阳时排：每度经度 4 分钟，再加均时差。',
    source: '均时差公式：Meeus, Astronomical Algorithms 第 28 章；换算和 NOAA Solar Calculator 相同。',
  },
  'clock-time': {
    rule: 'clock-time',
    says: '没给出生地经度，按钟表时间排，未换算真太阳时。',
    source: '本库的默认做法。',
  },
  'summer-time-not-in-effect': { rule: 'summer-time-not-in-effect', says: '按出生地查，当时没有实行夏令时，不用扣。没给出生地，或者在东八区又没标地区的，查的是中国大陆。', source: SUMMER_SOURCE },
  'summer-time-not-checked': {
    rule: 'summer-time-not-checked',
    says: '这个出生地或年份的夏令时没有查，按标准时间读。本库只查日本、1950 年起的中国大陆、1946 年起的台湾、香港和澳门。',
    source: '本库的范围限制。',
  },
  'summer-time-removed': {
    rule: 'summer-time-removed',
    says: '调用方说明当时用夏令时，扣掉 1 小时。结束那天重复的一小时，第二次已经是标准时间，不扣。',
    source: SUMMER_SOURCE,
  },
  'summer-time-declined': { rule: 'summer-time-declined', says: '调用方说明出生时间没有用夏令时，不扣。', source: '调用方的回答。' },
  'summer-time-assumed': {
    rule: 'summer-time-assumed',
    says: '按出生地查，当时法定实行夏令时；不确定出生时间用没用它，先扣掉 1 小时，不扣的盘列在 alternatives 里。没给出生地，或者在东八区又没标地区的，查的是中国大陆；其实在别处的（比如新加坡），请用 dst: no 重新调用。',
    source: SUMMER_SOURCE,
  },
};
const SUMMER_RULE: Record<ChartTimeOk['summerTime'], TimeRule> = {
  'not-in-effect': 'summer-time-not-in-effect', 'not-checked': 'summer-time-not-checked',
  yes: 'summer-time-removed', no: 'summer-time-declined', unsure: 'summer-time-assumed',
};

/** 更早的年份里，这些地方的钟表常不在标准时间上，而 chartTimeOf 不查，所以不能说「没有夏令时」。 */
const SUMMER_CHECKED_FROM: Record<SummerRegion, number> = { CN: 1950, JP: 1900, TW: 1946, HK: 1946, MO: 1946 };

export interface ClockReading {
  status: 'ok';
  time: ChartTimeOk;
  birth: TimedBirth;
  rules: Rule<TimeRule>[];
  alternatives: (Alternative & { birth: TimedBirth })[];
}

const birthOf = ({ chartTime: t, termTime }: ChartMoment): TimedBirth =>
  ({ year: t.year, month: t.month, day: t.day, time: { hour: t.hour, minute: t.minute, second: t.second }, termTime });

/**
 * 把钟表时间读成排盘用的出生时间，并写明用了哪些规则。
 * 落在法定夏令时里又没说明的，先按法定扣 1 小时，不扣的那种放进 alternatives 并请调用方去问；
 * 只有夏令时开始那天被跳过的一小时，没有法定读法，仍然返回 needs-answer。
 */
export function readClock(clock: ClockBirth): ClockFailure | ClockReading {
  const { year, month, day, hour, minute } = clock;
  const parsed = parseBirth({ gender: 'Male', year, month, day, time: { hour, minute } });
  if (parsed.status !== 'ok') return parsed;
  let time = chartTimeOf(clock);
  const unanswered = time.status === 'needs-answer' && time.question === 'dst' && time.clock !== 'skipped';
  if (unanswered) time = chartTimeOf({ ...clock, dst: 'unsure' });
  if (time.status !== 'ok') return time;
  const region = summerRegionOf(clock.place);
  if (region && year < SUMMER_CHECKED_FROM[region]) time = { ...time, summerTime: 'not-checked' };
  return {
    status: 'ok',
    time,
    birth: birthOf(time),
    rules: [TIME_RULES[time.basis === 'true-solar' ? 'true-solar-time' : 'clock-time'], TIME_RULES[SUMMER_RULE[time.summerTime]]],
    alternatives: time.alternative ? [{
      why: ['no-summer-time'],
      says: '主盘按夏令时扣了 1 小时；这一份假设当时钟表没有拨快，不扣。',
      ...(unanswered && { askUser: 'dst' as const }),
      birth: birthOf(time.alternative),
    }] : [],
  };
}
