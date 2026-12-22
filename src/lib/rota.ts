import { YEAR, HOUR, daysIn, offsetDay, todayRef, type DayRef } from './calendar';
import type { Rota } from './demo-data';
import { holidayName } from './holidays';
import { ALL_CODES, LEAVE_CODES, SHIFT, type ShiftCode, type ShiftType } from './shifts';

/** Shift on a day; 'X' when that month's rota hasn't been added. */
export const shiftAt = (rota: Rota, m: number, d: number): ShiftCode => {
  const mp = rota[m];
  if (!mp) return 'X';
  return mp[d] ?? 'O';
};

export type HolidayStatus = 'worked' | 'owed' | 'leave' | 'unknown';

export const holidayStatus = (rota: Rota, m: number, d: number): HolidayStatus => {
  const k = shiftAt(rota, m, d);
  if (k === 'X') return 'unknown';
  if (SHIFT[k].work) return 'worked';
  if (k === 'O') return 'owed';
  return 'leave';
};

/** When a working shift on this day finishes (nights end the next morning). */
export const shiftEnd = (m: number, d: number, t: ShiftType) => new Date(YEAR, m, d, t.start ?? 0).getTime() + (t.hrs ?? 0) * HOUR;

export type MonthStats = {
  count: Record<ShiftCode, number>;
  hrs: number;
  night: number;
  shifts: number;
  holidaysWorked: number[];
  /** Hours on public holidays — these earn the holiday premium. */
  holidayHrs: number;
  leave: number;
  /** The same, counting only shifts that have finished by `now`. */
  hrsDone: number;
  shiftsDone: number;
  holidayHrsDone: number;
};

export function monthStats(rota: Rota, m: number, now = Date.now()): MonthStats {
  const mp = rota[m] ?? {};
  const count = Object.fromEntries([...ALL_CODES, 'X'].map((k) => [k, 0])) as Record<ShiftCode, number>;
  let hrs = 0, night = 0, shifts = 0, holidayHrs = 0, hrsDone = 0, shiftsDone = 0, holidayHrsDone = 0;
  const holidaysWorked: number[] = [];
  for (let d = 1; d <= daysIn(m); d++) {
    const k = mp[d] ?? 'O';
    count[k]++;
    const t = SHIFT[k];
    if (!t.work) continue;
    const h = t.hrs ?? 0;
    const done = shiftEnd(m, d, t) <= now;
    const hol = !!holidayName(m, d);
    shifts++;
    hrs += h;
    if (k === 'N') night += h;
    if (hol) {
      holidaysWorked.push(d);
      holidayHrs += h;
    }
    if (done) {
      shiftsDone++;
      hrsDone += h;
      if (hol) holidayHrsDone += h;
    }
  }
  const leave = LEAVE_CODES.reduce((a, k) => a + count[k], 0);
  return { count, hrs, night, shifts, holidaysWorked, holidayHrs, leave, hrsDone, shiftsDone, holidayHrsDone };
}

export type NextShift = DayRef & { code: ShiftCode; type: ShiftType; start: number; end: number; live: boolean };

/** The shift in progress, or the next one to start. */
export function nextShift(rota: Rota, now: number): NextShift | null {
  const today = todayRef(now);
  for (let o = -1; o < 60; o++) {
    const day = offsetDay(today, o);
    if (!day.inYear) continue;
    const code = shiftAt(rota, day.m, day.d);
    const type = SHIFT[code];
    if (!type.work) continue;
    const start = new Date(YEAR, day.m, day.d, type.start).getTime();
    const end = shiftEnd(day.m, day.d, type);
    if (end > now) return { m: day.m, d: day.d, code, type, start, end, live: start <= now };
  }
  return null;
}

/** First pair of back-to-back nights in the next three weeks. */
export function backToBackNights(rota: Rota, now: number): DayRef | null {
  const today = todayRef(now);
  for (let o = 0; o < 21; o++) {
    const a = offsetDay(today, o);
    const b = offsetDay(today, o + 1);
    if (shiftAt(rota, a.m, a.d) === 'N' && shiftAt(rota, b.m, b.d) === 'N') return a;
  }
  return null;
}

export const isPast = (m: number, d: number, now: number) => new Date(YEAR, m, d, 23).getTime() < now;
