import type { BirthFailure, BirthField, BirthGender, BirthInput, InputIssue, TermTime } from './types';

/** Validated civil birth components. `clock` is absent when the hour is unknown, and `termTime` with it. */
export interface ParsedBirth {
  year: number;
  month: number;
  day: number;
  gender: BirthGender;
  clock?: { hour: number; minute?: number; second?: number };
  termTime?: TermTime;
}

const TERM_TIME_RANGES = [['year', 1, 9998], ['month', 1, 12], ['day', 1, 31], ['hour', 0, 23], ['minute', 0, 59], ['second', 0, 59]] as const;
/** A ParsedBirth.termTime: in range, a real date, and not in the 1582 reform gap the calendar library cannot take. */
function isTermTime(value: unknown): value is TermTime {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const t = value as Record<string, number>;
  if (!TERM_TIME_RANGES.every(([key, min, max]) => Number.isInteger(t[key]) && t[key] >= min && t[key] <= max)) return false;
  const date = new Date(0);
  date.setUTCFullYear(t.year, t.month - 1, t.day);
  return date.getUTCMonth() === t.month - 1 && date.getUTCDate() === t.day && !(t.year === 1582 && t.month === 10 && t.day >= 5 && t.day <= 14);
}

/**
 * termTime minus the chart time, when both read one instant: termTime is UTC + 8 h, the chart time UTC + 4 min per
 * degree of longitude (−12 h..+12 h) + the equation of time (−14.3..+16.5 min), so −4 h 17 min..+20 h 15 min. The
 * clock's UTC offset and summer time cancel out. A whole hour of margin each side.
 */
const TERM_TIME_LEAD_HOURS = [-5, 21] as const;
const msOf = (t: { year: number; month: number; day: number; hour: number; minute?: number; second?: number }) =>
  Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute ?? 0, t.second ?? 0);

/**
 * The single validation path for birth input: every chart calculation starts here, so no two of
 * them can disagree about what is missing
 * or invalid. `context` only matters to callers that compute 流年; without it
 * nothing about the reference year is checked.
 */
export function parseBirth(birth: BirthInput, context?: { referenceYear: number; liuNian?: readonly number[] }): BirthFailure | { status: 'ok'; birth: ParsedBirth } {
  const errors: InputIssue[] = [];
  const missing: BirthField[] = [];
  const integer = (field: InputIssue['field'], value: unknown, min: number, max: number) => {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
      errors.push({ field, reason: `Expected an integer from ${min} to ${max}` });
      return false;
    }
    return true;
  };
  const { year, month, day, gender, time, termTime } = birth;
  if (gender === undefined) missing.push('gender');
  else if (gender !== 'Male' && gender !== 'Female') errors.push({ field: 'gender', reason: 'Expected Male or Female' });
  for (const [field, value, min, max] of [
    ['year', year, 1, 9998], ['month', month, 1, 12], ['day', day, 1, 31],
  ] as const) {
    if (value === undefined) missing.push(field);
    else integer(field, value, min, max);
  }
  if (time !== undefined && (time === null || typeof time !== 'object' || Array.isArray(time))) {
    errors.push({ field: 'time', reason: 'Expected civil time components' });
  }
  for (const [field, max] of [['hour', 23], ['minute', 59], ['second', 59]] as const) {
    const value = time?.[field];
    if (value !== undefined) integer(field, value, 0, max);
  }
  if (context) integer('referenceYear', context.referenceYear, 6, 9998);
  const liuNian = context?.liuNian ?? [];
  for (const year of liuNian) integer('liuNian', year, 1, 9998);
  // 关系 id 以年份区分流年，同一年给两次会让一张盘里出现重复 id。
  if (new Set(liuNian).size !== liuNian.length) errors.push({ field: 'liuNian', reason: 'Expected distinct years' });
  if (Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day) && month! >= 1 && month! <= 12) {
    const leap = year! % 4 === 0 && (year! % 100 !== 0 || year! % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (day! > days[month! - 1]) errors.push({ field: 'day', reason: 'Invalid Gregorian calendar date' });
  }
  if (year === 1582 && month === 10 && day !== undefined && day >= 5 && day <= 14) {
    errors.push({ field: 'day', reason: 'The calendar library does not support the Gregorian reform gap (1582-10-05 through 1582-10-14)' });
  }
  if (termTime !== undefined && !isTermTime(termTime)) errors.push({ field: 'termTime', reason: 'Expected a real Beijing clock reading' });
  else if (termTime !== undefined && !errors.length && time?.hour !== undefined) {
    const lead = (msOf(termTime) - msOf({ year: year!, month: month!, day: day!, ...time, hour: time.hour })) / 3_600_000;
    if (lead < TERM_TIME_LEAD_HOURS[0] || lead > TERM_TIME_LEAD_HOURS[1]) errors.push({ field: 'termTime', reason: 'Not the birth instant on the Beijing clock' });
  }
  if (errors.length) return { status: 'invalid', errors };
  if (missing.length) return { status: 'missing', missing };
  const clock = time?.hour === undefined ? undefined : { hour: time.hour, minute: time.minute, second: time.second };
  return { status: 'ok', birth: {
    year: year!, month: month!, day: day!, gender: gender!, clock,
    ...(clock && termTime && {
      termTime: { year: termTime.year, month: termTime.month, day: termTime.day, hour: termTime.hour, minute: termTime.minute, second: termTime.second },
    }),
  } };
}
