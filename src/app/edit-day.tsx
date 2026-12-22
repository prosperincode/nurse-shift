import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Sheet } from '@/components/sheet';
import { SheetHeader } from '@/components/sheet-header';
import { Grid } from '@/components/ui/grid';
import { PressableScale } from '@/components/ui/pressable-scale';
import { fmtShort, parseDayKey } from '@/lib/calendar';
import { holidayName } from '@/lib/holidays';
import { pula } from '@/lib/money';
import { shiftAt } from '@/lib/rota';
import { ALL_CODES, SHIFT } from '@/lib/shifts';
import { useLeaveSummary, usePayRates, useRota, useShiftActions } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

export default function EditDaySheet() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const { m, d } = parseDayKey(day);
  const rota = useRota();
  const { extra } = usePayRates();
  const [now] = useState(() => Date.now());
  const lv = useLeaveSummary(now);
  const { setDay } = useShiftActions();
  const { showToast, selectRotaDay } = useUiActions();

  const current = shiftAt(rota, m, d);
  const hol = holidayName(m, d);

  return (
    <Sheet className="gap-3 px-[18px] pb-safe-offset-4 pt-2">
      <SheetHeader title={fmtShort(m, d)} sub={hol ? `${hol} — working adds ${pula(extra)}, off earns a day back.` : 'Pick what this day is.'} />
      <Grid
        items={ALL_CODES}
        cols={3}
        gap={8}
        render={(k) => {
          const t = SHIFT[k];
          const on = k === current;
          return (
            <PressableScale
              pressScale={0.9}
              accessibilityState={{ selected: on }}
              onPress={() => {
                if (k === 'OD' && current !== 'OD' && lv.owed.bookable <= 0) return showToast('No owed days left to book');
                setDay(m, d, k);
                selectRotaDay({ m, d });
                router.back();
                showToast(`${t.name} saved${hol ? (t.work ? ` · +${pula(extra)}` : k === 'O' ? ' · 1 day owed' : '') : ''}`, 250);
              }}
              className="h-[92px] justify-between rounded-3xl px-[13px] py-3"
              style={{ backgroundColor: t.fill, boxShadow: on ? '0 0 0 2.5px #F5F2EC, 0 0 0 5px #141414' : undefined }}
            >
              <Text className="font-sans-bold text-[10.5px] opacity-85" style={{ color: t.ink }}>
                {t.work ? t.time : k === 'O' ? 'Rest' : 'Leave'}
              </Text>
              <Text className="font-display text-lg leading-[19px] tracking-[-0.5px]" style={{ color: t.ink }}>
                {t.name}
              </Text>
            </PressableScale>
          );
        }}
      />
    </Sheet>
  );
}
