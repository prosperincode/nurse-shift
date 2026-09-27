import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import type { DayRef } from '@/lib/calendar';
import type { MonthRota } from '@/lib/demo-data';
import type { ShiftCode } from '@/lib/shifts';

/** Transient, cross-screen UI state. Not persisted. */
type UiState = {
  toast: { id: number; msg: string } | null;
  confettiId: number;
  rotaMonthIdx: number;
  rotaSel: DayRef;
  rotaSelTick: number;
  leaveMode: boolean;
  leaveType: ShiftCode;
  setupDraft: MonthRota;
  setupFillId: number;
  actions: {
    showToast: (msg: string, delayMs?: number) => void;
    celebrate: () => void;
    showRotaMonth: (idx: number, sel: DayRef) => void;
    selectRotaDay: (sel: DayRef) => void;
    startBookingLeave: (type: ShiftCode) => void;
    chooseLeaveType: (type: ShiftCode) => void;
    toggleLeaveMode: () => void;
    stopBookingLeave: () => void;
    paintSetupDay: (d: number, brush: ShiftCode) => void;
    fillSetupDraft: (map: MonthRota) => void;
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
    setupDraft: {},
    setupFillId: 0,
    actions: {
      showToast: (msg, delayMs = 0) => {
        const fire = () =>
          set((s) => {
            s.toast = { id: ++toastSeq, msg };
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
      fillSetupDraft: (map) =>
        set((s) => {
          s.setupDraft = { ...map };
          s.setupFillId++;
        }),
      clearSetupDraft: () =>
        set((s) => {
          s.setupDraft = {};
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
export const useUiActions = () => useUiStore((s) => s.actions);
