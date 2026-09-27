import { dayKey } from './calendar';

/** Botswana public holidays 2026 as [monthIndex, day, name]. */
export const HOLIDAYS: [number, number, string][] = [
  [0, 1, "New Year's Day"],
  [0, 2, 'New Year Holiday'],
  [3, 3, 'Good Friday'],
  [3, 4, 'Holy Saturday'],
  [3, 6, 'Easter Monday'],
  [4, 1, 'Labour Day'],
  [4, 14, 'Ascension Day'],
  [6, 1, 'Sir Seretse Khama Day'],
  [6, 20, "President's Day"],
  [6, 21, "President's Day Holiday"],
  [8, 30, 'Botswana Day'],
  [9, 1, 'Botswana Day Holiday'],
  [11, 25, 'Christmas Day'],
  [11, 26, 'Family Day'],
];

const BY_KEY: Record<string, string> = Object.fromEntries(HOLIDAYS.map(([m, d, n]) => [dayKey(m, d), n]));

export const holidayName = (m: number, d: number): string | null => BY_KEY[dayKey(m, d)] ?? null;
