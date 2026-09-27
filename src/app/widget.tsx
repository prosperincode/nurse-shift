import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { countdown, heroLabel } from '@/components/home/hero-card';
import { Sheet } from '@/components/sheet';
import { SheetHeader } from '@/components/sheet-header';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useNow } from '@/hooks/use-now';
import { fmtLong, pad, todayRef } from '@/lib/calendar';
import { nextShift } from '@/lib/rota';
import { useRota } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

export default function WidgetSheet() {
  const now = useNow(1000);
  const rota = useRota();
  const { showToast } = useUiActions();
  const ns = nextShift(rota, now);
  const today = todayRef(now);
  const clock = new Date(now);

  return (
    <Sheet className="gap-3 px-[18px] pb-safe-offset-4 pt-2">
      <SheetHeader title="Lock-screen widget" sub="Your next shift without unlocking." />
      <View className="relative items-center gap-3.5 overflow-hidden rounded-[32px] bg-ink px-[18px] pb-[18px] pt-[26px]">
        <View className="absolute -left-10 -top-[50px] h-40 w-40 rounded-full bg-sky" />
        <View className="absolute -right-[50px] top-10 h-[140px] w-[140px] rounded-full bg-coral" />
        <Text className="font-sans-bold text-[13px] text-white">{fmtLong(today.m, today.d)}</Text>
        <Text className="font-display-bold text-[76px] leading-[76px] tracking-[-3.8px] text-white tabular-nums">
          {clock.getHours()}:{pad(clock.getMinutes())}
        </Text>
        <View className="mt-1.5 w-full flex-row gap-2">
          <View className="h-[74px] flex-1 justify-between rounded-[22px] px-3.5 py-3" style={{ backgroundColor: ns?.type.fill ?? '#EAE5DC' }}>
            <Text className="font-sans-bold text-[11px]" style={{ color: ns?.type.ink ?? '#141414' }}>
              {ns ? heroLabel(ns, now) : 'NO SHIFTS'}
            </Text>
            <Text className="font-display text-2xl leading-6 tracking-[-1px]" style={{ color: ns?.type.ink ?? '#141414' }}>
              {ns?.type.name ?? 'Clear'}
            </Text>
          </View>
          <View className="h-[74px] w-[100px] justify-between rounded-[22px] bg-lime px-3.5 py-3">
            <Text className="font-sans-bold text-[11px] text-ink">Starts in</Text>
            <Text className="font-display text-xl leading-5 text-ink tabular-nums">{ns ? countdown(ns, now).main : '—'}</Text>
          </View>
        </View>
      </View>
      <PressableScale
        pressScale={0.96}
        onPress={() => {
          router.back();
          showToast('Widget added to lock screen', 250);
        }}
        className="h-[58px] items-center justify-center rounded-full bg-ink"
      >
        <Text className="font-sans-bold text-[16.5px] text-white">Add to lock screen</Text>
      </PressableScale>
    </Sheet>
  );
}
