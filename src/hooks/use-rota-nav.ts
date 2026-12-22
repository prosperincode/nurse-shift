import { router } from 'expo-router';

import { todayRef } from '@/lib/calendar';
import { currentRotaMonth, MONTHS } from '@/lib/demo-data';
import type { ShiftCode } from '@/lib/shifts';
import { useRota } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

/** Cross-screen jumps into the Rota tab in a particular mode. */
export function useRotaNav() {
  const rota = useRota();
  const { startBookingLeave, showRotaMonth } = useUiActions();

  const showDay = (m: number, d: number) => {
    const idx = MONTHS.indexOf(m);
    if (idx < 0) return;
    showRotaMonth(idx, { m, d });
    router.navigate('/rota');
  };

  /** Opens the current month in leave mode, ready to tap days. */
  const book = (type: ShiftCode) => {
    startBookingLeave(type);
    const now = Date.now();
    const m = currentRotaMonth(now);
    showDay(m, todayRef(now).m === m ? todayRef(now).d : 1);
  };

  return {
    bookLeave: () => book('AL'),
    bookSick: () => book('SL'),
    bookOwed: () => book('OD'),
    showDay,
    /** Scan `m`'s paper rota — or, once that's in, the month after. */
    scan: (m = currentRotaMonth(Date.now())) =>
      router.push({ pathname: '/scan', params: { month: String(rota[m] && m < MONTHS[MONTHS.length - 1] ? m + 1 : m) } }),
  };
}
