import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { SheetHeader } from '@/components/sheet-header';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useNow } from '@/hooks/use-now';
import { useRotaNav } from '@/hooks/use-rota-nav';
import { DOW_LONG, MONTH_SHORT, dow } from '@/lib/calendar';
import { MONTHS } from '@/lib/demo-data';
import { holidayLabel } from '@/lib/holiday-label';
import { HOLIDAYS } from '@/lib/holidays';
import { isPast } from '@/lib/rota';
import { usePayRates, useRota } from '@/store/shift-store';

export default function HolidaysSheet() {
  const rota = useRota();
  const now = useNow(60_000);
  const { extra, multiplier } = usePayRates();
  const nav = useRotaNav();

  return (
    <Sheet height="90%" className="gap-2 px-[18px] pb-safe-offset-6 pt-2">
      <View className="mb-1">
        <SheetHeader title="Botswana holidays 2026" sub={`On duty = 12 hours at ${multiplier}×. Off duty = a day owed back.`} />
      </View>
      {HOLIDAYS.map(([m, d, name]) => {
        const past = isPast(m, d, now);
        const l = holidayLabel(rota, m, d, extra, now);
        const tracked = MONTHS.includes(m);
        return (
          <PressableScale
            key={`${m}-${d}`}
            pressScale={0.97}
            disabled={!tracked}
            onPress={() => {
              router.back();
              nav.showDay(m, d);
            }}
            className="flex-row items-center gap-3 rounded-[20px] bg-white py-2 pl-2 pr-3"
            style={{ opacity: past && !tracked ? 0.6 : 1 }}
          >
            <View className="h-11 w-11 items-center justify-center rounded-[14px] bg-sky">
              <Text className="font-display text-[17px] leading-[18px] text-ink">{d}</Text>
              <Text className="font-sans-bold text-[9px] text-ink">{MONTH_SHORT[m].toUpperCase()}</Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text className="font-sans-bold text-sm text-ink">{name}</Text>
              <Text className="font-sans text-[11.5px] text-muted">
                {DOW_LONG[dow(m, d)]}
                {past ? ' · past' : ''}
              </Text>
            </View>
            <View className="rounded-full px-[9px] py-[5px]" style={{ backgroundColor: l.bg }}>
              <Text className="font-sans-bold text-[11px]" style={{ color: l.fg }}>
                {l.t}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </Sheet>
  );
}
