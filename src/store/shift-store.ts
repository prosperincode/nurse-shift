import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { useShallow } from 'zustand/react/shallow';

import { daysIn } from '@/lib/calendar';
import { crewRota, type Crew } from '@/lib/crew';
import { demoRota, SEPTEMBER_DEMO, type MonthRota, type Rota } from '@/lib/demo-data';
import { payRates } from '@/lib/money';
import { ownedMonths, patternAt, resolveRota, type RotaPattern } from '@/lib/pattern';
import { SHIFT, type ShiftCode } from '@/lib/shifts';

export type Prefs = { cal: boolean; notif: boolean; remind: boolean };
export type HolidayMultiplier = 1.5 | 2 | 2.5;

type Data = {
  onboarded: boolean;
  name: string;
  ward: string;
  salary: number;
  holidayMultiplier: HolidayMultiplier;
  /** The nurse's own entries. With a pattern, these are overrides on top of it. */
  rota: Rota;
  pattern: RotaPattern | null;
  /** Teams and colleagues whose rotas the nurse follows. */
  crews: Crew[];
  prefs: Prefs;
};

type ShiftState = Data & {
  actions: {
    finishOnboarding: (september: MonthRota | null, pattern: RotaPattern | null) => void;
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
    raiseSalary: () => void;
    lowerSalary: () => void;
    chooseHolidayMultiplier: (v: HolidayMultiplier) => void;
    togglePref: (k: keyof Prefs) => void;
    /** Adds, or restores at `index` (for Undo). */
    addCrews: (crews: Crew[], index?: number) => void;
    updateCrew: (id: string, patch: Partial<Omit<Crew, 'id'>>) => void;
    removeCrew: (id: string) => void;
    setCrewDay: (id: string, m: number, d: number, code: ShiftCode) => void;
    startCrewMonth: (id: string, m: number) => void;
  };
};

const CURRENT_VERSION = 3;
const SALARY_STEP = 250;
const SEPT = 8;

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
  salary: 14520,
  holidayMultiplier: 2,
  rota: demoRota(),
  pattern: null,
  crews: [],
  prefs: { cal: true, notif: true, remind: true },
});

const useShiftStore = create<ShiftState>()(
  persist(
    immer((set) => ({
      ...initialData(),
      actions: {
        finishOnboarding: (september, pattern) =>
          set((s) => {
            if (pattern) {
              // The pattern covers every month; only September's hand edits are kept on top.
              const edits: MonthRota = {};
              for (let d = 1; d <= daysIn(SEPT); d++) {
                const k = september?.[d] ?? 'O';
                if (k !== patternAt(pattern, SEPT, d)) edits[d] = k;
              }
              s.rota = Object.keys(edits).length ? { [SEPT]: edits } : {};
              s.pattern = pattern;
            } else {
              s.rota[SEPT] = september && Object.keys(september).length ? { ...september } : { ...SEPTEMBER_DEMO };
            }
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
        raiseSalary: () =>
          set((s) => {
            s.salary = Math.min(60000, s.salary + SALARY_STEP);
          }),
        lowerSalary: () =>
          set((s) => {
            s.salary = Math.max(3000, s.salary - SALARY_STEP);
          }),
        chooseHolidayMultiplier: (v) =>
          set((s) => {
            s.holidayMultiplier = v;
          }),
        togglePref: (k) =>
          set((s) => {
            s.prefs[k] = !s.prefs[k];
          }),
        addCrews: (crews, index) =>
          set((s) => {
            s.crews.splice(index ?? s.crews.length, 0, ...crews);
          }),
        updateCrew: (id, patch) =>
          set((s) => {
            const c = s.crews.find((x) => x.id === id);
            if (c) Object.assign(c, patch);
          }),
        removeCrew: (id) =>
          set((s) => {
            s.crews = s.crews.filter((x) => x.id !== id);
          }),
        setCrewDay: (id, m, d, code) =>
          set((s) => {
            const c = s.crews.find((x) => x.id === id);
            if (!c) return;
            const mp = c.rota[m] ?? (c.rota[m] = {});
            // Without a pattern, a blank is already a rest day; with one, Off has to be written to hold it back.
            if (code === 'O' && !c.pattern) delete mp[d];
            else mp[d] = code;
          }),
        startCrewMonth: (id, m) =>
          set((s) => {
            const c = s.crews.find((x) => x.id === id);
            if (c) c.rota[m] ??= {};
          }),
      },
    })),
    {
      name: 'shiftmate-store',
      version: CURRENT_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ actions: _actions, ...data }) => data,
      migrate: (persisted) => {
        // v3 dropped shift notes and the Plus subscription.
        const { notes: _notes, plus: _plus, ...data } = persisted as Partial<Data> & { notes?: unknown; plus?: unknown };
        return { ...initialData(), ...data };
      },
    },
  ),
);

// ---- Public API ----

export const useOnboarded = () => useShiftStore((s) => s.onboarded);
export const useNurseName = () => useShiftStore((s) => s.name);
export const useWard = () => useShiftStore((s) => s.ward);
export const useSalary = () => useShiftStore((s) => s.salary);
export const useHolidayMultiplier = () => useShiftStore((s) => s.holidayMultiplier);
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
export const useCrews = () => useShiftStore((s) => s.crews);
export const useCrew = (id: string | null | undefined) => useShiftStore((s) => (id ? s.crews.find((c) => c.id === id) : undefined));
/** A crew's rota as it shows — their entries over their pattern. */
export const useCrewRota = (id: string | null | undefined) => {
  const crew = useCrew(id);
  return crew ? crewRota(crew) : null;
};
export const usePrefs = () => useShiftStore((s) => s.prefs);
export const useShiftActions = () => useShiftStore((s) => s.actions);

export const usePayRates = () => {
  const salary = useSalary();
  const multiplier = useHolidayMultiplier();
  return useMemo(() => ({ salary, multiplier, ...payRates(salary, multiplier) }), [salary, multiplier]);
};

/** True once the persisted snapshot has been read from disk. */
export const useHasHydrated = () =>
  useSyncExternalStore(
    (cb) => useShiftStore.persist.onFinishHydration(cb),
    () => useShiftStore.persist.hasHydrated(),
    () => false,
  );
