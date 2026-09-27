import { DAY_MS, YEAR, daysIn, type DayRef } from './calendar';
import { MONTHS, type MonthRota, type Rota } from './demo-data';
import { SHIFT, type ShiftCode } from './shifts';

export type PatternCode = 'D' | 'N' | 'O';

/** A repeating rota: `cycle[0]` falls on `start`, and the cycle repeats forever in both directions. */
export type RotaPattern = { cycle: PatternCode[]; start: DayRef };

export const PRESETS: { name: string; cycle: PatternCode[] }[] = [
  { name: '4 on · 4 off', cycle: ['D', 'D', 'N', 'N', 'O', 'O', 'O', 'O'] },
  { name: 'Days 4 · 4', cycle: ['D', 'D', 'D', 'D', 'O', 'O', 'O', 'O'] },
  { name: 'Nights 3 · 4', cycle: ['N', 'N', 'N', 'O', 'O', 'O', 'O'] },
  { name: 'Days 5 · 2', cycle: ['D', 'D', 'D', 'D', 'D', 'O', 'O'] },
];

export const MIN_CYCLE = 2;
export const MAX_CYCLE = 28;

const sameCycle = (a: PatternCode[], b: PatternCode[]) => a.length === b.length && a.every((k, i) => k === b[i]);

export const presetFor = (cycle: PatternCode[]) => PRESETS.find((p) => sameCycle(p.cycle, cycle));

/** "4 on · 4 off", or "Custom · 9-day cycle". */
export const patternLabel = (cycle: PatternCode[]) => presetFor(cycle)?.name ?? `Custom · ${cycle.length}-day cycle`;

const dayNumber = (m: number, d: number) => Math.round(Date.UTC(YEAR, m, d) / DAY_MS);

export function patternAt(p: RotaPattern, m: number, d: number): PatternCode {
  const n = p.cycle.length;
  const diff = dayNumber(m, d) - dayNumber(p.start.m, p.start.d);
  return p.cycle[((diff % n) + n) % n];
}

/** One month of a pattern. Off days are left out (the sparse rota shape) unless `withOff`. */
export function patternMonth(p: RotaPattern, m: number, withOff = false): MonthRota {
  const mp: MonthRota = {};
  for (let d = 1; d <= daysIn(m); d++) {
    const k = patternAt(p, m, d);
    if (withOff || k !== 'O') mp[d] = k;
  }
  return mp;
}

/**
 * Reads the days painted so far as one cycle — first painted day to last, unpainted gaps as Off — and
 * repeats it across the month in both directions. Null until at least MIN_CYCLE days are covered.
 * `pattern` is set only when the cycle is plain Day/Night/Off, so it can go on filling later months.
 */
export function repeatPainted(month: MonthRota, m: number): { map: MonthRota; cycle: ShiftCode[]; pattern: RotaPattern | null } | null {
  const days = Object.keys(month).map(Number);
  if (!days.length) return null;
  const first = Math.min(...days);
  const last = Math.max(...days);
  if (last - first + 1 < MIN_CYCLE) return null;
  const cycle: ShiftCode[] = [];
  for (let d = first; d <= last; d++) cycle.push(month[d] ?? 'O');
  const n = cycle.length;
  const map: MonthRota = {};
  for (let d = 1; d <= daysIn(m); d++) map[d] = cycle[(((d - first) % n) + n) % n];
  const plain = cycle.every((k): k is PatternCode => k === 'D' || k === 'N' || k === 'O');
  return { map, cycle, pattern: plain ? { cycle, start: { m, d: first } } : null };
}

/**
 * The rota every screen reads: the nurse's own entries layered over the pattern.
 * Without a pattern, a month exists only once it's been scanned or painted.
 */
export function resolveRota(own: Rota, pattern: RotaPattern | null): Rota {
  const out: Rota = {};
  const months = new Set([...MONTHS, ...Object.keys(own).map(Number)]);
  for (const m of months) {
    const mine = own[m];
    if (!mine && !pattern) continue;
    const mp: MonthRota = {};
    for (let d = 1; d <= daysIn(m); d++) {
      const k: ShiftCode = mine?.[d] ?? (pattern ? patternAt(pattern, m, d) : 'O');
      if (k !== 'O') mp[d] = k;
    }
    out[m] = mp;
  }
  return out;
}

/**
 * Months holding shifts the nurse set themselves that a new pattern would cover.
 * Booked leave never counts — it's kept whichever way they choose.
 */
export const ownedMonths = (own: Rota, pattern: RotaPattern | null) =>
  Object.entries(own)
    .filter(([, mp]) => Object.values(mp).some((k) => !pattern || !SHIFT[k].leave))
    .map(([m]) => Number(m))
    .sort((a, b) => a - b);
