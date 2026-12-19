export type BirthGender = 'Male' | 'Female';
export interface BirthInput {
  gender?: BirthGender;
  year?: number;
  month?: number;
  day?: number;
  time?: { hour?: number; minute?: number; second?: number };
  /**
   * When year, month, 胎元 and 大运 are read: the birth instant on the Beijing standard-time clock, the
   * clock the solar-term table is kept on (ChartMoment.termTime). Absent: the date and `time` above.
   */
  termTime?: TermTime;
}
export interface TermTime { year: number; month: number; day: number; hour: number; minute: number; second: number }
export type BirthField = 'gender' | 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second';
export interface InputIssue { field: BirthField | 'time' | 'termTime' | 'referenceYear' | 'liuNian'; reason: string }
export type BirthFailure =
  | { status: 'missing'; missing: BirthField[] }
  | { status: 'invalid'; errors: InputIssue[] };
