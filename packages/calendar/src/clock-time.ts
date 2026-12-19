/**
 * Clock time to chart time: from the time the clock showed at birth to the time the chart is cast for.
 * Every caller converts through here, so two of them never cast one birth differently.
 *
 * True solar time = UTC + 4 min per degree of longitude + equation of time, the same sum the NOAA
 * Solar Calculator makes (gml.noaa.gov/grad/solcalc, main.js calcAzEl: localtime + eqTime +
 * 4*longitude - 60*zone).
 *
 * Mainland summer time 1986-1991 comes from the system time zone data (Intl, Asia/Shanghai), not a
 * copied table. The IANA tz `asia` file (Rule PRC) cites the State Council notices: 国务院公报 1987
 * 第3号 p.114 and 第21号 p.709, 1992 第5号 p.152 (suspended from 1992), and 浙江政府公报 1986 第8号
 * p.21-22 for 1986. Clocks went from 2:00 to 3:00 on the first day and from 2:00 back to 1:00 on the
 * last. tz also has Shanghai summer time in 1919 and the 1940s; only
 * 1986-1991 is checked here, so earlier years count as standard time.
 *
 * Japan summer time 1948-1951 comes from the same data (Asia/Tokyo). IANA tz `asia`, Rule
 * Japan, after the 1948 and 1950 summer time laws (shugiin.go.jp houritsu 00219480428029 and
 * 00719500331039): from 24:00 on the first Saturday in May (1949: in April) to 25:00 on the
 * Saturday on or after 8 September, so Sunday 0:00-0:59 is skipped on the first day and shown twice
 * on the last. Japan and Korea share UTC+9 and overlapping longitudes, so a place counts as Japan
 * only by its `region` marker.
 *
 * Taiwan, Hong Kong and Macau summer time comes from the same data (Asia/Taipei, Asia/Hong_Kong,
 * Asia/Macau): all three last kept it in 1979 and are on UTC+8 standard time from 1946. They share UTC+8
 * with the mainland, so only the `region` marker tells them apart. Before 1946 their clocks were not always
 * on UTC+8 (Tokyo time in Taiwan 1937-1945 and in Hong Kong and Macau 1941-1945, Hong Kong local mean time
 * until 1904). chartTimeOf reads every marked birth as UTC+8; check keepsStandardOffset first.
 */

/** The standard UTC offset, in hours, each marked region's places must carry. */
export const REGION_UTC_OFFSET = { JP: 9, TW: 8, HK: 8, MO: 8 } as const;
export type PlaceRegion = keyof typeof REGION_UTC_OFFSET;
export const isPlaceRegion = (value: unknown): value is PlaceRegion =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(REGION_UTC_OFFSET, value);
export interface ClockPlace { name: string; longitude: number; utcOffset: number; region?: PlaceRegion }
export type SummerTimeAnswer = 'yes' | 'no' | 'unsure';
/** On the last day of summer time one hour happened twice (mainland 1:00-1:59, Japan 0:00-0:59): first on summer time, then on standard time. */
export type RepeatedHour = 'first' | 'second';
export interface ClockBirth {
  year: number; month: number; day: number; hour: number; minute: number;
  /** Absent when the user did not ask for the birthplace correction. */
  place?: ClockPlace;
  dst?: SummerTimeAnswer;
  fold?: RepeatedHour;
}
/**
 * Check for a clock time read back from untrusted storage: true only for a well-formed ClockBirth,
 * without pulling in a schema library.
 */
export function isClockBirth(value: unknown): value is ClockBirth {
  const record = (x: unknown, keys: readonly string[]): x is Record<string, unknown> =>
    !!x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).every(key => keys.includes(key));
  if (!record(value, ['year', 'month', 'day', 'hour', 'minute', 'place', 'dst', 'fold'])) return false;
  const v = value;
  const int = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
  const within = (x: unknown, min: number, max: number) => typeof x === 'number' && x >= min && x <= max;
  const place = v.place;
  const realDate = () => {
    const date = new Date(Date.UTC(v.year as number, (v.month as number) - 1, v.day as number));
    return date.getUTCMonth() === (v.month as number) - 1 && date.getUTCDate() === v.day;
  };
  return int(v.year, 1900, 2100) && int(v.month, 1, 12) && int(v.day, 1, 31) && int(v.hour, 0, 23) && int(v.minute, 0, 59)
    && realDate()
    && (v.dst === undefined || ['yes', 'no', 'unsure'].includes(v.dst as string))
    && (v.fold === undefined || ['first', 'second'].includes(v.fold as string))
    && (place === undefined || (record(place, ['name', 'longitude', 'utcOffset', 'region'])
      && typeof place.name === 'string' && place.name.trim().length > 0
      && within(place.longitude, -180, 180) && within(place.utcOffset, -12, 14)
      && (place.region === undefined || (isPlaceRegion(place.region) && place.utcOffset === REGION_UTC_OFFSET[place.region]))));
}

export interface ChartTime { year: number; month: number; day: number; hour: number; minute: number; second: number }

/** How the local clock behaved at this wall time. */
export type SummerClock = 'standard' | 'summer' | 'skipped' | 'repeated';

/**
 * A chart is cast at two readings of one instant. The day and the hour follow the sun at the birthplace
 * (`chartTime`). Year, month and 大运 turn at solar terms, which lunar-typescript tabulates on the Beijing
 * standard-time clock, so they are read at the birth instant on that clock (`termTime`). Without a place
 * both are that clock reading.
 */
export interface ChartMoment { chartTime: ChartTime; termTime: ChartTime }

export type ChartTimeResult =
  | ChartMoment & {
    status: 'ok';
    /** true-solar: longitude and equation of time applied; clock: standard time as the clock showed it. */
    basis: 'true-solar' | 'clock';
    /** not-checked: born outside the mainland, Japan, Taiwan, Hong Kong and Macau; local summer time was not looked up. */
    summerTime: 'not-in-effect' | 'not-checked' | SummerTimeAnswer;
    /** With an `unsure` answer: the chart if the clock had been on standard time. */
    alternative?: ChartMoment;
  }
  | { status: 'needs-answer'; question: 'dst' | 'fold'; clock: SummerClock }
  | { status: 'invalid'; reason: 'skipped-hour' };

const MINUTE = 60_000;
const deg = Math.PI / 180;

/** Minutes the apparent sun runs ahead of the mean sun at this instant (Meeus, Astronomical Algorithms ch. 28, eq. 28.3). */
export function equationOfTime(utcMs: number): number {
  const t = (utcMs / 86_400_000 + 2440587.5 - 2451545) / 36525;
  const l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const omega = 125.04 - 1934.136 * t;
  const epsilon = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(omega * deg);
  const y = Math.tan(epsilon * deg / 2) ** 2;
  const L = l0 * deg, M = m * deg;
  const radians = y * Math.sin(2 * L) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * L)
    - 0.5 * y * y * Math.sin(4 * L) - 1.25 * e * e * Math.sin(2 * M);
  return radians / deg * 4;
}

/** Regions whose summer time is looked up; standard offsets in minutes, summer time is one hour ahead. */
export type SummerRegion = 'CN' | PlaceRegion;
const SUMMER_RULES: Record<SummerRegion, { zone: string; standard: number; from: number; to: number }> = {
  CN: { zone: 'Asia/Shanghai', standard: 8 * 60, from: 1986, to: 1991 },
  JP: { zone: 'Asia/Tokyo', standard: 9 * 60, from: 1948, to: 1951 },
  TW: { zone: 'Asia/Taipei', standard: 8 * 60, from: 1946, to: 1979 },
  HK: { zone: 'Asia/Hong_Kong', standard: 8 * 60, from: 1946, to: 1979 },
  MO: { zone: 'Asia/Macau', standard: 8 * 60, from: 1946, to: 1979 },
};
const zoneClocks = Object.fromEntries(Object.entries(SUMMER_RULES).map(([region, { zone }]) => [region, new Intl.DateTimeFormat('en-US', {
  timeZone: zone, hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
})])) as Record<SummerRegion, Intl.DateTimeFormat>;
const wallMs = (c: Pick<ClockBirth, 'year' | 'month' | 'day' | 'hour' | 'minute'>) => Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute);
function shows(region: SummerRegion, utcMs: number, wall: number): boolean {
  const parts = Object.fromEntries(zoneClocks[region].formatToParts(new Date(utcMs)).map(p => [p.type, Number(p.value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) === wall;
}

/** Whether this wall time was standard time, summer time, skipped or shown twice on the region's clock. */
export function summerClock(clock: Pick<ClockBirth, 'year' | 'month' | 'day' | 'hour' | 'minute'>, region: SummerRegion): SummerClock {
  const { standard: offset, from, to } = SUMMER_RULES[region];
  if (clock.year < from || clock.year > to) return 'standard';
  const wall = wallMs(clock);
  const standard = shows(region, wall - offset * MINUTE, wall);
  const summer = shows(region, wall - (offset + 60) * MINUTE, wall);
  return standard && summer ? 'repeated' : summer ? 'summer' : standard ? 'standard' : 'skipped';
}

/**
 * False when a Taiwan, Hong Kong or Macau clock reading falls before 1946 at a time that region's clock was not on
 * UTC+8, which chartTimeOf cannot convert. True for every other reading.
 */
export function keepsStandardOffset(clock: ClockBirth): boolean {
  const region = clock.place?.region;
  if (region === undefined || region === 'JP') return true;
  const { standard, from } = SUMMER_RULES[region];
  if (clock.year >= from) return true;
  const wall = wallMs(clock);
  return shows(region, wall - standard * MINUTE, wall);
}

/** Not knowing the country, unmarked UTC+8 stands for the mainland. */
const summerRegionOf = (place: ClockPlace | undefined): SummerRegion | undefined =>
  place?.region ?? (place === undefined || place.utcOffset === 8 ? 'CN' : undefined);

function utcOffsetOf(clock: ClockBirth): Exclude<ChartTimeResult, { status: 'ok' }> | {
  minutes: number; summerTime: Extract<ChartTimeResult, { status: 'ok' }>['summerTime']; alternative?: number;
} {
  const region = summerRegionOf(clock.place);
  if (!region) return { minutes: clock.place!.utcOffset * 60, summerTime: 'not-checked' };
  const { standard } = SUMMER_RULES[region];
  const summer = standard + 60;
  const state = summerClock(clock, region);
  if (state === 'standard') return { minutes: standard, summerTime: 'not-in-effect' };
  if (clock.dst === undefined) return { status: 'needs-answer', question: 'dst', clock: state };
  if (clock.dst === 'no') return { minutes: standard, summerTime: 'no' };
  if (state === 'skipped') return { status: 'invalid', reason: 'skipped-hour' };
  if (clock.dst === 'unsure') return { minutes: summer, summerTime: 'unsure', alternative: standard };
  if (state === 'repeated' && clock.fold === undefined) return { status: 'needs-answer', question: 'fold', clock: state };
  return { minutes: state === 'repeated' && clock.fold === 'second' ? standard : summer, summerTime: 'yes' };
}

function chartTimeAt(ms: number): ChartTime {
  const d = new Date(Math.floor(ms / 1000) * 1000);
  return {
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
    hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds(),
  };
}

function momentAt(clock: ClockBirth, offsetMinutes: number): ChartMoment {
  const utc = wallMs(clock) - offsetMinutes * MINUTE;
  const termTime = chartTimeAt(utc + SUMMER_RULES.CN.standard * MINUTE);
  const chartTime = clock.place ? chartTimeAt(utc + (4 * clock.place.longitude + equationOfTime(utc)) * MINUTE) : { ...termTime };
  return { chartTime, termTime };
}

/** The times the chart is cast for. Without a place both are mainland standard time as the clock showed it. */
export function chartTimeOf(clock: ClockBirth): ChartTimeResult {
  const offset = utcOffsetOf(clock);
  if ('status' in offset) return offset;
  return {
    status: 'ok', ...momentAt(clock, offset.minutes),
    basis: clock.place ? 'true-solar' : 'clock', summerTime: offset.summerTime,
    ...(offset.alternative === undefined ? {} : { alternative: momentAt(clock, offset.alternative) }),
  };
}

const sameTime = (a: ChartTime, b: ChartTime) =>
  a.year === b.year && a.month === b.month && a.day === b.day && a.hour === b.hour && a.minute === b.minute && a.second === b.second;

/**
 * The solar-term time to cast a stored chart time with: from the clock reading stored beside it, when that reading
 * still converts to exactly this chart time. Undefined when it is the chart time itself (no birthplace) or there is
 * no such reading, so those charts are cast as they always were. A change to the solar-time arithmetic would send every
 * stored chart down that path, so a test pins one stored reading to make that fail loudly instead.
 */
export function storedTermTime(clock: unknown, chartTime: ChartTime): ChartTime | undefined {
  if (!isClockBirth(clock)) return undefined;
  const time = chartTimeOf(clock);
  if (time.status !== 'ok' || !sameTime(time.chartTime, chartTime) || sameTime(time.termTime, chartTime)) return undefined;
  return time.termTime;
}
