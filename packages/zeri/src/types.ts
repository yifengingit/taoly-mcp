/** 公历的一天。 */
export interface SolarDate { year: number; month: number; day: number }

/** 一天的黄历。宜忌、建除、值神、冲煞都是 lunar-typescript 给的，本库不改。 */
export interface ZeriDay {
  date: SolarDate;
  /** 农历日期。label 形如「闰六月初一」「冬月十二」「腊月三十」。 */
  lunar: { year: number; month: number; day: number; leap: boolean; label: string };
  /** 日干支。 */
  ganZhi: string;
  yi: string[];
  ji: string[];
  /** 建除十二神：建、除、满、平、定、执、破、危、成、收、开、闭。 */
  duty: string;
  /** 值神（十二神之一）。 */
  tianShen: string;
  /** 值神是青龙、明堂、金匮、天德、玉堂、司命之一。 */
  huangDao: boolean;
  /** 这一天冲哪个地支、哪个属相，以及被冲的那个干支。 */
  chong: { zhi: string; shengXiao: string; ganZhi: string };
  /** 煞方。 */
  sha: string;
}

/**
 * 一位当事人的出生时间，只用来定生年地支。生年按立春换年：
 * 出生在立春那天又不给时辰，正好是立春那个钟点又不给分钟，或者正好生在立春那一分钟，就分不清立春前后，两个地支都算上。
 */
export interface ZeriPerson { year: number; month: number; day: number; hour?: number; minute?: number }

export interface PersonYear {
  /** 生年地支。分不清在立春前还是后时有两个，先前后后。 */
  zhi: string[];
  shengXiao: string[];
  /** 分不清在立春前还是后。 */
  aroundLiChun: boolean;
}

export interface ZeriQuery {
  from: SolarDate;
  to: SolarDate;
  /** 要办的事，用宜忌表里的词，比如「嫁娶」「移徙」「开市」「入宅」。 */
  event: string;
  /** 当事人，可以没有。有就去掉日支冲任何一位生年的日子。 */
  people?: ZeriPerson[];
}

/** 结果里每一条用到的规则和它的出处。 */
export interface ZeriRule { rule: 'yiji-table' | 'no-clash-with-birth-year' | 'birth-year-by-lichun' | 'day-starts-at-midnight'; says: string; source: string }

export interface ZeriIssue { field: string; reason: string }

export type ZeriResult =
  | { status: 'invalid'; errors: ZeriIssue[] }
  | {
    status: 'ok';
    event: string;
    people: PersonYear[];
    /** 宜这件事、忌里没有它、也不冲任何一位当事人的日子。 */
    picks: ZeriDay[];
    /** 宜这件事、但冲了某位当事人生年的日子；people 是被冲的人在 query.people 里的下标。 */
    clashes: { day: ZeriDay; people: number[] }[];
    /** 查了多少天，其中多少天宜这件事。 */
    counts: { days: number; yi: number };
    rules: ZeriRule[];
  };
