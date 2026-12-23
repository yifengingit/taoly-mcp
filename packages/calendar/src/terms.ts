import { Solar, type JieQi } from 'lunar-typescript';
import { componentsAt, utcMs } from './instant';
import type { TermTime } from './types';

/**
 * How far, in seconds, the solar-term table may be from the true instant. Measured against JPL Horizons (apparent
 * geocentric ecliptic longitude of the Sun) on all 24 terms of every fifth year from 1900 to 2100: at most 6.5 s
 * through 2050. After that the two extrapolate the Earth's rotation differently and drift apart, to 119 s in 2100.
 */
const tableErrorSeconds = (year: number) => (year <= 2050 ? 10 : 120);

export interface NearTerm {
  /** The 节 that starts a month, e.g. 惊蛰. */
  name: string;
  /** Its instant on the Beijing standard-time clock. */
  at: TermTime;
  /** Which side of the term the birth is read on. */
  born: 'before' | 'after';
  /** An instant on the other side: the term itself, or the second before it. */
  otherSide: TermTime;
}

function instantOf(term: JieQi): TermTime {
  const s = term.getSolar();
  return { year: s.getYear(), month: s.getMonth(), day: s.getDay(), hour: s.getHour(), minute: s.getMinute(), second: s.getSecond() };
}

/**
 * The 节 a birth is too close to for its side to be known, if any. `termTime` is the start of the birth minute on
 * the Beijing clock: a birth is known to the minute, so any second of that minute counts, plus the table's own error.
 */
export function nearTerm(termTime: TermTime): NearTerm | undefined {
  const born = utcMs(termTime);
  const lunar = Solar.fromYmdHms(termTime.year, termTime.month, termTime.day, termTime.hour, termTime.minute, termTime.second).getLunar();
  const error = tableErrorSeconds(termTime.year) * 1000;
  for (const term of [lunar.getPrevJie(), lunar.getNextJie()]) {
    const at = instantOf(term);
    const ms = utcMs(at);
    if (ms < born - error || ms >= born + 60_000 + error) continue;
    const before = born < ms;
    return { name: term.getName(), at, born: before ? 'before' : 'after', otherSide: before ? at : componentsAt(ms - 1000) };
  }
  return undefined;
}
