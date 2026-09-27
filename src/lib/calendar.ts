/** ShiftMate tracks the 2026 Botswana rota year. */
export const YEAR = 2026;

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DOW_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DOW_LETTER = DOW.map((d) => d[0]);

export const HOUR = 3600e3;
export const DAY_MS = 864e5;

export type DayRef = { m: number; d: number };

/** Monday-first weekday index. */
export const dow = (m: number, d: number) => (new Date(YEAR, m, d).getDay() + 6) % 7;
export const daysIn = (m: number) => new Date(YEAR, m + 1, 0).getDate();
export const pad = (n: number) => String(n).padStart(2, '0');

/** "Mon 28 Sep" */
export const fmtShort = (m: number, d: number) => `${DOW[dow(m, d)]} ${d} ${MONTH_SHORT[m]}`;
/** "Monday 28 September" */
export const fmtLong = (m: number, d: number) => `${DOW_LONG[dow(m, d)]} ${d} ${MONTH_NAMES[m]}`;

export const dayKey = (m: number, d: number) => `${m}-${d}`;
export const parseDayKey = (key: string): DayRef => {
  const [m, d] = key.split('-').map(Number);
  return { m, d };
};

/** Resolve a date offset from `base` into a month/day pair (rolls over month ends). */
export const offsetDay = (base: DayRef, offset: number): DayRef & { inYear: boolean } => {
  const dt = new Date(YEAR, base.m, base.d + offset);
  return { m: dt.getMonth(), d: dt.getDate(), inYear: dt.getFullYear() === YEAR };
};

export const todayRef = (now: number): DayRef => {
  const t = new Date(now);
  return { m: t.getMonth(), d: t.getDate() };
};

export const hm = (ms: number) => {
  const t = new Date(ms);
  return `${pad(t.getHours())}:${pad(t.getMinutes())}`;
};

export const duration = (ms: number) => {
  const v = Math.max(0, ms);
  const h = Math.floor(v / HOUR);
  const m = Math.floor((v % HOUR) / 6e4);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${pad(m)}m`;
};

/** Leading blanks + days of a month, padded to whole weeks. */
export function monthWeeks(m: number): (number | null)[][] {
  const cells: (number | null)[] = Array.from({ length: dow(m, 1) }, () => null);
  for (let d = 1; d <= daysIn(m); d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
