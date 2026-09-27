import { daysIn } from './calendar';
import type { ShiftCode } from './shifts';

export type MonthRota = Record<number, ShiftCode>;
export type Rota = Record<number, MonthRota>;

/** Months the app manages rotas for (Jul–Dec 2026). */
export const MONTHS = [6, 7, 8, 9, 10, 11];

/** What the nurse did on holidays before the tracked window. */
export const PAST_HOLIDAY_SHIFTS: Record<string, ShiftCode> = { '0-1': 'O', '0-2': 'D', '3-3': 'N', '3-4': 'O', '3-6': 'O', '4-1': 'D', '4-14': 'O' };
export const PAST_OWED_TAKEN = 4;

const SEP: MonthRota = { 1: 'D', 2: 'D', 4: 'N', 5: 'N', 8: 'D', 9: 'D', 11: 'N', 12: 'N', 15: 'AL', 16: 'AL', 17: 'AL', 19: 'D', 20: 'D', 22: 'N', 23: 'N', 26: 'D', 28: 'N', 30: 'D' };
const OCT: MonthRota = { 2: 'N', 3: 'N', 6: 'D', 7: 'D', 9: 'N', 10: 'N', 13: 'OD', 14: 'D', 15: 'D', 17: 'N', 18: 'N', 21: 'D', 22: 'D', 25: 'N', 26: 'N', 29: 'D', 30: 'D' };
const CYCLE: ShiftCode[] = ['D', 'D', 'O', 'N', 'N', 'O', 'O', 'O'];
const OVERRIDES: Record<number, MonthRota> = { 6: { 1: 'D', 20: 'O', 21: 'O' }, 7: { 5: 'SL', 14: 'OD', 24: 'CL', 25: 'CL' } };

export function generateMonth(m: number): MonthRota {
  if (m === 8) return { ...SEP };
  const r: MonthRota = {};
  for (let d = 1; d <= daysIn(m); d++) {
    const k = CYCLE[(d + m * 3) % CYCLE.length];
    if (k !== 'O') r[d] = k;
  }
  Object.assign(r, OVERRIDES[m] ?? {});
  for (const d of Object.keys(r)) if (r[+d] === 'O') delete r[+d];
  return r;
}

/** Simulated OCR result for a scanned paper rota. */
export const scannedMonth = (m: number): MonthRota => (m === 9 ? { ...OCT } : generateMonth(m));

export const demoRota = (): Rota => ({ 6: generateMonth(6), 7: generateMonth(7), 8: generateMonth(8) });
export const SEPTEMBER_DEMO = SEP;

export const WARDS = ['Medical', 'Surgical', 'Maternity', 'Paediatrics', 'A&E', 'ICU'];

export const PEOPLE = [
  { n: 'Kagiso Moyo', r: 'Medical · free that night', i: 'KM', c: '#FF6B4A', ci: '#FFFFFF' },
  { n: 'Neo Tau', r: 'Medical · wants nights', i: 'NT', c: '#9B87F5', ci: '#FFFFFF' },
  { n: 'Boitumelo Seretse', r: 'Senior RN · Medical', i: 'BS', c: '#3CCB8A', ci: '#141414' },
  { n: 'Onalenna Dube', r: 'Surgical · cross-trained', i: 'OD', c: '#FFC53D', ci: '#141414' },
];

/** Colleague rows printed on the paper rota the scanner "reads". */
export const ROTA_SHEET_NAMES = ['T. Kgosi (S/N)', 'K. Moyo', 'M. RAPULA', 'N. Tau', 'B. Seretse', 'O. Dube', 'G. Molefe'];
export const ROTA_SHEET_CYCLE = CYCLE;
