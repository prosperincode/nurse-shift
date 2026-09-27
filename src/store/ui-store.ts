import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import type { DayRef } from '@/lib/calendar';
import type { MonthRota } from '@/lib/demo-data';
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
  /** Whose rota the Rota tab shows: a tracked crew's id, or null for the nurse's own. */
  rotaLens: string | null;
  /** While viewing a crew, fade the days that don't line up with the nurse's. */
  compare: boolean;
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
    viewRotaOf: (crewId: string | null) => void;
    toggleCompare: () => void;
    paintSetupDay: (d: number, brush: ShiftCode) => void;
    fillSetupDraft: (map: MonthRota, pattern?: RotaPattern | null) => void;
    clearSetupDraft: () => void;
  };
};

let toastSeq = 0;

const useUiStore = create<UiState>()(
  immer((set) => ({
    toast: null,
    confettiId: 0,
    rotaMonthIdx: 2,
    rotaSel: { m: 8, d: 27 },
    rotaSelTick: 0,
    leaveMode: false,
    leaveType: 'AL',
    rotaLens: null,
    compare: false,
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
          s.rotaLens = null;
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
      viewRotaOf: (crewId) =>
        set((s) => {
          s.rotaLens = crewId;
          if (crewId) s.leaveMode = false;
          s.rotaSelTick++;
        }),
      toggleCompare: () =>
        set((s) => {
          s.compare = !s.compare;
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
export const useRotaLens = () => useUiStore((s) => s.rotaLens);
export const useCompare = () => useUiStore((s) => s.compare);
export const useSetupDraft = () => useUiStore((s) => s.setupDraft);
export const useSetupFillId = () => useUiStore((s) => s.setupFillId);
export const useSetupPattern = () => useUiStore((s) => s.setupPattern);
export const useUiActions = () => useUiStore((s) => s.actions);
