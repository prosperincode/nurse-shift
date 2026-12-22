import { MONTH_SHORT, daysIn, fmtShort, offsetDay, todayRef, type DayRef } from './calendar';
import type { Rota } from './demo-data';
import { HOLIDAYS } from './holidays';
import { holidayStatus } from './rota';
import { LEAVE_CODES, SHIFT, type ShiftCode } from './shifts';

/** Annual leave days credited on the 1st of every month. */
export const ANNUAL_ACCRUAL = 1.8;

/**
 * The balances the nurse gave us (usually off a payslip), as they stood at the end of `asOf`.
 * Everything after that day is worked out from the rota.
 */
export type Balances = { annual: number; owed: number; asOf: DayRef };

/** 31 December of the year before: nothing carried over, January's credit still to come. */
export const YEAR_START: DayRef = { m: -1, d: 31 };

/** Orders days within the year. */
const ord = (r: DayRef) => r.m * 32 + r.d;

/** Leave days to a tenth: "15.4", "18". */
export const fmtDays = (n: number) => String(Math.round(n * 10) / 10);

/** Consecutive days of the same leave. */
export type LeaveRun = { code: ShiftCode; from: DayRef; to: DayRef; days: number; booked: boolean };

export type LeaveSummary = {
  annual: { now: number; accrued: number; taken: number; booked: number; afterBooked: number; yearEnd: number };
  owed: {
    now: number;
    /** Holidays spent off duty since the balance was given. */
    earned: number;
    taken: number;
    booked: number;
    /** Holidays still to come that the rota has as rest days. */
    upcoming: number;
    /** Owed days that can still be booked, counting the upcoming ones. */
    bookable: number;
  };
  /** Every leave day on the rota this year, by type: up to today, and after. */
  days: Record<ShiftCode, { taken: number; booked: number }>;
  /** Oldest first. */
  runs: LeaveRun[];
};

export function leaveSummary(rota: Rota, b: Balances, now: number): LeaveSummary {
  const today = todayRef(now);
  const since = ord(b.asOf);
  const days = Object.fromEntries(LEAVE_CODES.map((k) => [k, { taken: 0, booked: 0 }])) as LeaveSummary['days'];
  // Leave after the balance date moves the balances; what came before is already in the numbers the nurse gave.
  const counted = { AL: { taken: 0, booked: 0 }, OD: { taken: 0, booked: 0 } };
  const runs: LeaveRun[] = [];

  for (const m of Object.keys(rota).map(Number).sort((a, z) => a - z)) {
    for (let d = 1; d <= daysIn(m); d++) {
      const k = rota[m][d];
      if (!k || !SHIFT[k].leave) continue;
      const booked = ord({ m, d }) > ord(today);
      days[k][booked ? 'booked' : 'taken']++;
      if ((k === 'AL' || k === 'OD') && ord({ m, d }) > since) counted[k][booked ? 'booked' : 'taken']++;

      const last = runs.at(-1);
      const prev = offsetDay({ m, d }, -1);
      if (last?.code === k && last.to.m === prev.m && last.to.d === prev.d) {
        last.to = { m, d };
        last.days++;
      } else runs.push({ code: k, from: { m, d }, to: { m, d }, days: 1, booked });
    }
  }

  let earned = 0;
  let upcoming = 0;
  for (const [m, d] of HOLIDAYS) {
    if (ord({ m, d }) <= since || holidayStatus(rota, m, d) !== 'owed') continue;
    if (ord({ m, d }) <= ord(today)) earned++;
    else upcoming++;
  }

  const accrued = ANNUAL_ACCRUAL * Math.max(0, today.m - b.asOf.m);
  const annualNow = b.annual + accrued - counted.AL.taken;
  const afterBooked = annualNow - counted.AL.booked;
  const owedNow = b.owed + earned - counted.OD.taken;

  return {
    annual: {
      now: annualNow,
      accrued,
      taken: counted.AL.taken,
      booked: counted.AL.booked,
      afterBooked,
      yearEnd: afterBooked + ANNUAL_ACCRUAL * (11 - today.m),
    },
    owed: {
      now: owedNow,
      earned,
      taken: counted.OD.taken,
      booked: counted.OD.booked,
      upcoming,
      bookable: owedNow + upcoming - counted.OD.booked,
    },
    days,
    runs,
  };
}

/** "Tue 5 Aug", "15–17 Sep", "30 Sep – 2 Oct" */
export const fmtRun = (r: LeaveRun) => {
  if (r.days === 1) return fmtShort(r.from.m, r.from.d);
  if (r.from.m === r.to.m) return `${r.from.d}–${r.to.d} ${MONTH_SHORT[r.to.m]}`;
  return `${r.from.d} ${MONTH_SHORT[r.from.m]} – ${r.to.d} ${MONTH_SHORT[r.to.m]}`;
};
