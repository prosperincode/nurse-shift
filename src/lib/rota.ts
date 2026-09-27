import { YEAR, HOUR, daysIn, offsetDay, todayRef, type DayRef } from './calendar';
import { MONTHS, PAST_HOLIDAY_SHIFTS, PAST_OWED_TAKEN, type Rota } from './demo-data';
import { HOLIDAYS, holidayName } from './holidays';
import { ALL_CODES, LEAVE_CODES, SHIFT, ANNUAL_LEAVE_DAYS, type ShiftCode, type ShiftType } from './shifts';

/** Shift on a day; 'X' when that month's rota hasn't been added. */
export const shiftAt = (rota: Rota, m: number, d: number): ShiftCode => {
  const mp = rota[m];
  if (!mp) return 'X';
  return mp[d] ?? 'O';
};

export type HolidayStatus = 'worked' | 'owed' | 'leave' | 'unknown';

export const holidayStatus = (rota: Rota, m: number, d: number): HolidayStatus => {
  const k = MONTHS.includes(m) ? shiftAt(rota, m, d) : (PAST_HOLIDAY_SHIFTS[`${m}-${d}`] ?? 'X');
  if (k === 'X') return 'unknown';
  if (SHIFT[k].work) return 'worked';
  if (k === 'O') return 'owed';
  return 'leave';
};

/** Days off owed back for holidays that fell on a rest day. */
export const owedDays = (rota: Rota) => {
  let earned = 3;
  let taken = PAST_OWED_TAKEN - 1;
  for (const [m, d] of HOLIDAYS) if (MONTHS.includes(m) && holidayStatus(rota, m, d) === 'owed') earned++;
  for (const m of MONTHS) for (const v of Object.values(rota[m] ?? {})) if (v === 'OD') taken++;
  return { earned, taken, left: earned - taken };
};

export const annualLeaveLeft = (rota: Rota) =>
  ANNUAL_LEAVE_DAYS - MONTHS.reduce((a, m) => a + Object.values(rota[m] ?? {}).filter((v) => v === 'AL').length, 0);

export type MonthStats = {
  count: Record<ShiftCode, number>;
  hrs: number;
  night: number;
  shifts: number;
  holidaysWorked: number[];
  leave: number;
};

export function monthStats(rota: Rota, m: number): MonthStats {
  const mp = rota[m] ?? {};
  const count = Object.fromEntries([...ALL_CODES, 'X'].map((k) => [k, 0])) as Record<ShiftCode, number>;
  let hrs = 0, night = 0, shifts = 0;
  const holidaysWorked: number[] = [];
  for (let d = 1; d <= daysIn(m); d++) {
    const k = mp[d] ?? 'O';
    count[k]++;
    const t = SHIFT[k];
    if (t.work) {
      shifts++;
      hrs += t.hrs ?? 0;
      if (k === 'N') night += 12;
      if (holidayName(m, d)) holidaysWorked.push(d);
    }
  }
  const leave = LEAVE_CODES.reduce((a, k) => a + count[k], 0);
  return { count, hrs, night, shifts, holidaysWorked, leave };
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
    const end = start + (type.hrs ?? 0) * HOUR;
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
