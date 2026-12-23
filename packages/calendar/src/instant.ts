/** Date.UTC without its shortcut for years 0-99, which it reads as 1900-1999. */
export function utcMs(t: { year: number; month: number; day: number; hour: number; minute?: number; second?: number }): number {
  const date = new Date(0);
  date.setUTCFullYear(t.year, t.month - 1, t.day);
  return date.setUTCHours(t.hour, t.minute ?? 0, t.second ?? 0);
}

/** The calendar and clock components of a UTC reading. */
export function componentsAt(ms: number) {
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
    hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds(),
  };
}
