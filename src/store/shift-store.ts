import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { useShallow } from 'zustand/react/shallow';

import { daysIn } from '@/lib/calendar';
import { demoRota, type MonthRota, type Rota } from '@/lib/demo-data';
import { leaveSummary, YEAR_START, type Balances } from '@/lib/leave';
import { payRates, type PayBasis, type PaySettings } from '@/lib/money';
import { ownedMonths, patternAt, resolveRota, type RotaPattern } from '@/lib/pattern';
import { SHIFT, type ShiftCode } from '@/lib/shifts';

export type Prefs = { cal: boolean; notif: boolean; remind: boolean };
export type HolidayMultiplier = 1.5 | 2 | 2.5;

type Data = {
  onboarded: boolean;
  name: string;
  ward: string;
  payBasis: PayBasis;
  salary: number;
  hourlyRate: number;
  weeklyHours: number;
  holidayMultiplier: HolidayMultiplier;
  balances: Balances;
  /** The nurse's own entries. With a pattern, these are overrides on top of it. */
  rota: Rota;
  pattern: RotaPattern | null;
  prefs: Prefs;
};

type ShiftState = Data & {
  actions: {
    finishOnboarding: (o: { m: number; month: MonthRota; pattern: RotaPattern | null; balances: Balances }) => void;
    exploreDemo: () => void;
    restartOnboarding: () => void;
    setDay: (m: number, d: number, code: ShiftCode) => void;
    /** Drop the nurse's entry for a day, so the pattern (or a rest day) shows through. */
    resetDay: (m: number, d: number) => void;
    /** `keepMine` leaves months the nurse already filled in untouched; otherwise only their leave survives. */
    applyPattern: (pattern: RotaPattern, keepMine: boolean) => void;
    setPattern: (pattern: RotaPattern | null) => void;
    addScannedMonth: (m: number, map: MonthRota) => void;
    startBlankMonth: (m: number) => void;
    rename: (name: string) => void;
    chooseWard: (ward: string) => void;
    choosePayBasis: (basis: PayBasis) => void;
    setSalary: (v: number) => void;
    setHourlyRate: (v: number) => void;
    setWeeklyHours: (v: number) => void;
    setBalances: (b: Balances) => void;
    chooseHolidayMultiplier: (v: HolidayMultiplier) => void;
    togglePref: (k: keyof Prefs) => void;
  };
};

const CURRENT_VERSION = 5;

/** A scanned or painted month is complete, so its rest days are written out to hold back a pattern. */
const wholeMonth = (m: number, map: MonthRota): MonthRota => {
  const mp: MonthRota = { ...map };
  for (let d = 1; d <= daysIn(m); d++) mp[d] ??= 'O';
  return mp;
};

const initialData = (): Data => ({
  onboarded: false,
  name: 'Maya',
  ward: 'Medical',
  payBasis: 'monthly',
  salary: 14520,
  hourlyRate: 85,
  weeklyHours: 40,
  holidayMultiplier: 2,
  balances: { annual: 0, owed: 0, asOf: YEAR_START },
  rota: demoRota(),
  pattern: null,
  prefs: { cal: true, notif: true, remind: true },
});

const useShiftStore = create<ShiftState>()(
  persist(
    immer((set) => ({
      ...initialData(),
      actions: {
        finishOnboarding: ({ m, month, pattern, balances }) =>
          set((s) => {
            // The nurse's own rota replaces the demo one.
            if (pattern) {
              // The pattern covers every month; only this month's hand edits are kept on top.
              const edits: MonthRota = {};
              for (let d = 1; d <= daysIn(m); d++) {
                const k = month[d] ?? 'O';
                if (k !== patternAt(pattern, m, d)) edits[d] = k;
              }
              s.rota = Object.keys(edits).length ? { [m]: edits } : {};
            } else {
              s.rota = Object.keys(month).length ? { [m]: { ...month } } : {};
            }
            s.pattern = pattern;
            s.balances = balances;
            s.onboarded = true;
          }),
        exploreDemo: () =>
          set((s) => {
            s.onboarded = true;
          }),
        restartOnboarding: () => set(() => ({ ...initialData() })),
        setDay: (m, d, code) =>
          set((s) => {
            const mp = s.rota[m] ?? (s.rota[m] = {});
            if (code === 'O' && !s.pattern) delete mp[d];
            else mp[d] = code;
          }),
        resetDay: (m, d) =>
          set((s) => {
            const mp = s.rota[m];
            if (!mp) return;
            delete mp[d];
            if (s.pattern && !Object.keys(mp).length) delete s.rota[m];
          }),
        applyPattern: (pattern, keepMine) =>
          set((s) => {
            for (const [key, mp] of Object.entries(s.rota)) {
              const m = Number(key);
              if (keepMine) {
                // Before a pattern, a filled month's blanks mean rest days — write them out so they stay rest days.
                if (!s.pattern && Object.keys(mp).length) s.rota[m] = wholeMonth(m, mp);
              } else {
                for (const [d, k] of Object.entries(mp)) if (!SHIFT[k].leave) delete mp[Number(d)];
              }
              if (!Object.keys(s.rota[m]).length) delete s.rota[m];
            }
            s.pattern = pattern;
          }),
        setPattern: (pattern) =>
          set((s) => {
            s.pattern = pattern;
          }),
        addScannedMonth: (m, map) =>
          set((s) => {
            s.rota[m] = wholeMonth(m, map);
          }),
        startBlankMonth: (m) =>
          set((s) => {
            s.rota[m] = {};
          }),
        rename: (name) =>
          set((s) => {
            s.name = name;
          }),
        chooseWard: (ward) =>
          set((s) => {
            s.ward = ward;
          }),
        choosePayBasis: (basis) =>
          set((s) => {
            s.payBasis = basis;
          }),
        setSalary: (v) =>
          set((s) => {
            s.salary = v;
          }),
        setHourlyRate: (v) =>
          set((s) => {
            s.hourlyRate = v;
          }),
        setWeeklyHours: (v) =>
          set((s) => {
            s.weeklyHours = v;
          }),
        setBalances: (b) =>
          set((s) => {
            s.balances = b;
          }),
        chooseHolidayMultiplier: (v) =>
          set((s) => {
            s.holidayMultiplier = v;
          }),
        togglePref: (k) =>
          set((s) => {
            s.prefs[k] = !s.prefs[k];
          }),
      },
    })),
    {
      name: 'shiftmate-store',
      version: CURRENT_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ actions: _actions, ...data }) => data,
      migrate: (persisted) => {
        // v3 dropped shift notes and the Plus subscription; v4 dropped followed teams and people.
        // v5 added the pay basis and leave balances, which take their defaults.
        const { notes: _notes, plus: _plus, crews: _crews, ...data } = persisted as Partial<Data> & { notes?: unknown; plus?: unknown; crews?: unknown };
        return { ...initialData(), ...data };
      },
    },
  ),
);

// ---- Public API ----

export const useOnboarded = () => useShiftStore((s) => s.onboarded);
export const useNurseName = () => useShiftStore((s) => s.name);
export const useWard = () => useShiftStore((s) => s.ward);
let resolved: { own: Rota; pattern: RotaPattern | null; rota: Rota } | null = null;
const selectRota = (s: Data) => {
  if (resolved?.own !== s.rota || resolved.pattern !== s.pattern) resolved = { own: s.rota, pattern: s.pattern, rota: resolveRota(s.rota, s.pattern) };
  return resolved.rota;
};

/** The rota as the nurse sees it — their own entries over any repeating pattern. */
export const useRota = () => useShiftStore(selectRota);
export const usePattern = () => useShiftStore((s) => s.pattern);
/** Months a newly applied pattern would clash with. */
export const useOwnedMonths = () => useShiftStore(useShallow((s) => ownedMonths(s.rota, s.pattern)));
export const usePrefs = () => useShiftStore((s) => s.prefs);
export const useShiftActions = () => useShiftStore((s) => s.actions);

export const useBalances = () => useShiftStore((s) => s.balances);

const selectPay = (s: Data): PaySettings => ({
  basis: s.payBasis,
  salary: s.salary,
  hourlyRate: s.hourlyRate,
  weeklyHours: s.weeklyHours,
  multiplier: s.holidayMultiplier,
});

/** Pay settings plus the rates they work out to (see `payRates`). */
export const usePayRates = () => {
  const settings = useShiftStore(useShallow(selectPay));
  return useMemo(() => ({ ...settings, ...payRates(settings) }), [settings]);
};

/** Leave balances as of `now`. */
export const useLeaveSummary = (now: number) => {
  const rota = useRota();
  const balances = useBalances();
  return useMemo(() => leaveSummary(rota, balances, now), [rota, balances, now]);
};

/** True once the persisted snapshot has been read from disk. */
export const useHasHydrated = () =>
  useSyncExternalStore(
    (cb) => useShiftStore.persist.onFinishHydration(cb),
    () => useShiftStore.persist.hasHydrated(),
    () => false,
  );
