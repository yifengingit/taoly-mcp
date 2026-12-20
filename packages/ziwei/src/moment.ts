import type { ParsedBirth } from '@taoly/calendar';

declare const brand: unique symbol;

/** iztro 的时辰序号：0 早子、1 丑 … 11 亥、12 晚子。 */
export type TimeIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** 交给排盘引擎的出生时刻。只能由 toMoment 造出来，规矩只在这里套一次。 */
export type ZiweiMoment = {
  readonly solarDate: string;
  readonly timeIndex: TimeIndex;
  readonly gender: '男' | '女';
} & { readonly [brand]: 'ZiweiMoment' };

export type TimedBirth = ParsedBirth & { clock: NonNullable<ParsedBirth['clock']> };

/**
 * 23 点 → 12（晚子，引擎按 dayDivide: 'forward' 算到第二天），0 点 → 0（早子），
 * 其余每两小时一个时辰：1–2 点丑 … 21–22 点亥。
 */
export function toMoment(birth: TimedBirth): ZiweiMoment {
  const { year, month, day, gender, clock } = birth;
  return {
    solarDate: `${year}-${month}-${day}`,
    timeIndex: Math.floor((clock.hour + 1) / 2) as TimeIndex,
    gender: gender === 'Male' ? '男' : '女',
  } as ZiweiMoment;
}
