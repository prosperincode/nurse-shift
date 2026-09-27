import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import { demoRota, SEPTEMBER_DEMO, type MonthRota, type Rota } from '@/lib/demo-data';
import { payRates } from '@/lib/money';
import type { ShiftCode } from '@/lib/shifts';

export type Prefs = { cal: boolean; notif: boolean; remind: boolean };
export type HolidayMultiplier = 1.5 | 2 | 2.5;

type Data = {
  onboarded: boolean;
  name: string;
  ward: string;
  salary: number;
  holidayMultiplier: HolidayMultiplier;
  rota: Rota;
  notes: Record<string, string>;
  plus: boolean;
  prefs: Prefs;
};

type ShiftState = Data & {
  actions: {
    finishOnboarding: (september: MonthRota | null) => void;
    exploreDemo: () => void;
    restartOnboarding: () => void;
    setDay: (m: number, d: number, code: ShiftCode) => void;
    addScannedMonth: (m: number, map: MonthRota) => void;
    startBlankMonth: (m: number) => void;
    rename: (name: string) => void;
    chooseWard: (ward: string) => void;
    raiseSalary: () => void;
    lowerSalary: () => void;
    chooseHolidayMultiplier: (v: HolidayMultiplier) => void;
    saveNote: (key: string, text: string) => void;
    togglePref: (k: keyof Prefs) => void;
    startPlusTrial: () => void;
  };
};

const CURRENT_VERSION = 1;
const SALARY_STEP = 250;

const initialData = (): Data => ({
  onboarded: false,
  name: 'Maya',
  ward: 'Medical',
  salary: 14520,
  holidayMultiplier: 2,
  rota: demoRota(),
  notes: {},
  plus: false,
  prefs: { cal: true, notif: true, remind: true },
});

const useShiftStore = create<ShiftState>()(
  persist(
    immer((set) => ({
      ...initialData(),
      actions: {
        finishOnboarding: (september) =>
          set((s) => {
            s.rota[8] = september && Object.keys(september).length ? { ...september } : { ...SEPTEMBER_DEMO };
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
            if (code === 'O') delete mp[d];
            else mp[d] = code;
          }),
        addScannedMonth: (m, map) =>
          set((s) => {
            s.rota[m] = { ...map };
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
        saveNote: (key, text) =>
          set((s) => {
            if (text.trim()) s.notes[key] = text;
            else delete s.notes[key];
          }),
        togglePref: (k) =>
          set((s) => {
            s.prefs[k] = !s.prefs[k];
          }),
        startPlusTrial: () =>
          set((s) => {
            s.plus = true;
          }),
      },
    })),
    {
      name: 'shiftmate-store',
      version: CURRENT_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ actions: _actions, ...data }) => data,
      migrate: (persisted) => ({ ...initialData(), ...(persisted as Partial<Data>) }),
    },
  ),
);

// ---- Public API ----

export const useOnboarded = () => useShiftStore((s) => s.onboarded);
export const useNurseName = () => useShiftStore((s) => s.name);
export const useWard = () => useShiftStore((s) => s.ward);
export const useSalary = () => useShiftStore((s) => s.salary);
export const useHolidayMultiplier = () => useShiftStore((s) => s.holidayMultiplier);
export const useRota = () => useShiftStore((s) => s.rota);
export const useNote = (key: string) => useShiftStore((s) => s.notes[key]);
export const usePlus = () => useShiftStore((s) => s.plus);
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
