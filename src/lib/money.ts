import type { MonthStats } from './rota';
import { SHIFT_HOURS } from './shifts';

/** Botswana Pula, e.g. P14,520.00 */
export const pula = (n: number) =>
  'P' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export type PayBasis = 'monthly' | 'hourly';

export type PaySettings = {
  basis: PayBasis;
  /** Basic salary a month — the pay when `basis` is monthly. */
  salary: number;
  /** The pay for every rota hour when `basis` is hourly. */
  hourlyRate: number;
  /** Contracted hours a week; turns a monthly salary into an hourly rate. */
  weeklyHours: number;
  /** Hours worked on a public holiday pay this many times the hourly rate. */
  multiplier: number;
};

/** Contracted hours in an average month (52 weeks over 12 months). */
export const contractHours = (weeklyHours: number) => (weeklyHours * 52) / 12;

export function payRates(p: PaySettings) {
  const hourly = p.basis === 'hourly' ? p.hourlyRate : p.salary / contractHours(p.weeklyHours);
  const extraPerHour = hourly * (p.multiplier - 1);
  /** `extra` is what one 12-hour shift on a public holiday adds. */
  return { hourly, extraPerHour, extra: extraPerHour * SHIFT_HOURS };
}

export type MonthPay = {
  /** The salary, or rota hours × the hourly rate. */
  base: number;
  /** The holiday premium on top. */
  holiday: number;
  total: number;
  /** What's been earned by shifts already finished. A salary counts in full. */
  earned: number;
};

export function monthPay(st: MonthStats, p: PaySettings): MonthPay {
  const { hourly, extraPerHour } = payRates(p);
  const monthly = p.basis === 'monthly';
  const base = monthly ? p.salary : st.hrs * hourly;
  const holiday = st.holidayHrs * extraPerHour;
  const earned = (monthly ? p.salary : st.hrsDone * hourly) + st.holidayHrsDone * extraPerHour;
  return { base, holiday, total: base + holiday, earned };
}
