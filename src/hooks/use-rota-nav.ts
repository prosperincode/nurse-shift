import { router } from 'expo-router';

import { MONTHS } from '@/lib/demo-data';
import { useRota } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

/** Cross-screen jumps into the Rota tab in a particular mode. */
export function useRotaNav() {
  const rota = useRota();
  const { startBookingLeave, showRotaMonth } = useUiActions();

  return {
    bookLeave: () => {
      startBookingLeave('AL');
      router.navigate('/rota');
    },
    bookOwed: () => {
      startBookingLeave('OD');
      const idx = rota[9] ? 3 : 2;
      showRotaMonth(idx, { m: MONTHS[idx], d: 1 });
      router.navigate('/rota');
    },
    showDay: (m: number, d: number) => {
      const idx = MONTHS.indexOf(m);
      if (idx < 0) return;
      showRotaMonth(idx, { m, d });
      router.navigate('/rota');
    },
  };
}
