import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import { todayRef, type DayRef } from '@/lib/calendar';
import { currentRotaMonth, MONTHS, type MonthRota } from '@/lib/demo-data';
import type { RotaPattern } from '@/lib/pattern';
import type { ShiftCode } from '@/lib/shifts';

/** Transient, cross-screen UI state. Not persisted. */
export type ToastAction = { label: string; run: () => void };

type UiState = {
  toast: { id: number; msg: string; action?: ToastAction } | null;
  confettiId: number;
  rotaMonthIdx: number;
  rotaSel: DayRef;
  rotaSelTick: number;
  leaveMode: boolean;
  leaveType: ShiftCode;
  setupDraft: MonthRota;
  setupFillId: number;
  /** Repeating pattern chosen during setup; saved with the rota on finish. */
  setupPattern: RotaPattern | null;
  actions: {
    showToast: (msg: string, delayMs?: number, action?: ToastAction) => void;
    celebrate: () => void;
    showRotaMonth: (idx: number, sel: DayRef) => void;
    selectRotaDay: (sel: DayRef) => void;
    startBookingLeave: (type: ShiftCode) => void;
    chooseLeaveType: (type: ShiftCode) => void;
    toggleLeaveMode: () => void;
    stopBookingLeave: () => void;
    paintSetupDay: (d: number, brush: ShiftCode) => void;
    fillSetupDraft: (map: MonthRota, pattern?: RotaPattern | null) => void;
    clearSetupDraft: () => void;
  };
};

let toastSeq = 0;

// The Rota tab opens on today, or the first day of the nearest tracked month.
const openM = currentRotaMonth(Date.now());
const openD = todayRef(Date.now()).m === openM ? todayRef(Date.now()).d : 1;

const useUiStore = create<UiState>()(
  immer((set) => ({
    toast: null,
    confettiId: 0,
    rotaMonthIdx: MONTHS.indexOf(openM),
    rotaSel: { m: openM, d: openD },
    rotaSelTick: 0,
    leaveMode: false,
    leaveType: 'AL',
    setupDraft: {},
    setupFillId: 0,
    setupPattern: null,
    actions: {
      showToast: (msg, delayMs = 0, action) => {
        const fire = () =>
          set((s) => {
            s.toast = { id: ++toastSeq, msg, action };
          });
        if (delayMs) setTimeout(fire, delayMs);
        else fire();
      },
      celebrate: () =>
        set((s) => {
          s.confettiId++;
        }),
      showRotaMonth: (idx, sel) =>
        set((s) => {
          s.rotaMonthIdx = idx;
          s.rotaSel = sel;
          s.rotaSelTick++;
        }),
      selectRotaDay: (sel) =>
        set((s) => {
          s.rotaSel = sel;
          s.rotaSelTick++;
        }),
      startBookingLeave: (type) =>
        set((s) => {
          s.leaveMode = true;
          s.leaveType = type;
        }),
      chooseLeaveType: (type) =>
        set((s) => {
          s.leaveType = type;
        }),
      toggleLeaveMode: () =>
        set((s) => {
          s.leaveMode = !s.leaveMode;
        }),
      stopBookingLeave: () =>
        set((s) => {
          s.leaveMode = false;
        }),
      paintSetupDay: (d, brush) =>
        set((s) => {
          if (s.setupDraft[d] === brush) delete s.setupDraft[d];
          else s.setupDraft[d] = brush;
        }),
      fillSetupDraft: (map, pattern = null) =>
        set((s) => {
          s.setupDraft = { ...map };
          s.setupPattern = pattern;
          s.setupFillId++;
        }),
      clearSetupDraft: () =>
        set((s) => {
          s.setupDraft = {};
          s.setupPattern = null;
        }),
    },
  })),
);

export const useToast = () => useUiStore((s) => s.toast);
export const useConfettiId = () => useUiStore((s) => s.confettiId);
export const useRotaMonthIdx = () => useUiStore((s) => s.rotaMonthIdx);
export const useRotaSel = () => useUiStore((s) => s.rotaSel);
export const useRotaSelTick = () => useUiStore((s) => s.rotaSelTick);
export const useLeaveMode = () => useUiStore((s) => s.leaveMode);
export const useLeaveType = () => useUiStore((s) => s.leaveType);
export const useSetupDraft = () => useUiStore((s) => s.setupDraft);
export const useSetupFillId = () => useUiStore((s) => s.setupFillId);
export const useSetupPattern = () => useUiStore((s) => s.setupPattern);
export const useUiActions = () => useUiStore((s) => s.actions);
