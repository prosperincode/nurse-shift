import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Float } from '@/components/ui/float';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useNow } from '@/hooks/use-now';
import { dayKey, fmtShort, HOUR, offsetDay, pad, todayRef } from '@/lib/calendar';
import { nextShift, type NextShift } from '@/lib/rota';
import { chipOn } from '@/lib/shifts';
import { useRota, useWard } from '@/store/shift-store';

export function heroLabel(ns: NextShift, now: number) {
  const today = todayRef(now);
  const tomorrow = offsetDay(today, 1);
  if (ns.live) return 'ON SHIFT';
  if (ns.m === today.m && ns.d === today.d) return ns.code === 'N' ? 'TONIGHT' : 'TODAY';
  if (ns.m === tomorrow.m && ns.d === tomorrow.d) return 'TOMORROW';
  return fmtShort(ns.m, ns.d).toUpperCase();
}

export function countdown(ns: NextShift, now: number) {
  const ms = ns.live ? ns.end - now : ns.start - now;
  const h = Math.floor(ms / HOUR);
  const m = Math.floor((ms % HOUR) / 6e4);
  const s = Math.floor((ms % 6e4) / 1000);
  return { main: `${h}:${pad(m)}`, sub: ns.live ? 'left on shift' : `${pad(s)}s · till ${pad(ns.type.start ?? 0)}:00`, seconds: s };
}

/** Next-shift card with a live countdown. Owns its 1s clock so the rest of Home doesn't re-render. */
export function HeroCard() {
  const now = useNow(1000);
  const rota = useRota();
  const ward = useWard();
  const ns = nextShift(rota, now);

  if (!ns) {
    return (
      <View className="h-[238px] justify-center rounded-[34px] bg-stone px-[22px]">
        <Text className="font-sans-bold text-xs tracking-[1px] text-ink">NO SHIFTS</Text>
        <Text className="font-display text-[64px] tracking-[-4px] text-ink">Clear</Text>
      </View>
    );
  }

  const t = ns.type;
  const chip = chipOn(t);
  const cd = countdown(ns, now);
  const key = dayKey(ns.m, ns.d);

  return (
    <View className="relative h-[238px] overflow-hidden rounded-[34px] px-[22px] py-5" style={{ backgroundColor: t.fill }}>
      <Float style={{ position: 'absolute', right: -24, top: -24 }}>
        <View className="h-[150px] w-[150px] rounded-full" style={{ backgroundColor: t.orb }} />
      </Float>
      {ns.code === 'N' && (
        <Float style={{ position: 'absolute', right: -62, top: -46 }}>
          <View className="h-[150px] w-[150px] rounded-full" style={{ backgroundColor: t.fill }} />
        </Float>
      )}

      <View className="flex-row gap-1.5">
        <View className="rounded-full px-3 py-1.5" style={{ backgroundColor: chip }}>
          <Text className="font-sans-bold text-xs tracking-[1px]" style={{ color: t.ink }}>
            {heroLabel(ns, now)}
          </Text>
        </View>
        <View className="rounded-full px-3 py-1.5" style={{ backgroundColor: chip }}>
          <Text className="font-sans-bold text-xs" style={{ color: t.ink }}>
            {ward}
          </Text>
        </View>
      </View>
      <Text className="absolute left-[22px] top-[66px] font-sans-bold text-sm opacity-90" style={{ color: t.ink }}>
        {fmtShort(ns.m, ns.d)} · {t.time}
      </Text>

      <Text className="absolute bottom-[62px] left-[18px] font-display text-[84px] leading-[84px] tracking-[-5.5px]" style={{ color: t.ink }}>
        {t.name}
      </Text>
      <View className="absolute bottom-[74px] right-[22px] items-end" accessibilityLabel={`Starts in ${cd.main}`}>
        <Text className="font-display text-[34px] leading-[36px] tracking-[-1.4px] tabular-nums" style={{ color: t.ink }}>
          {cd.main}
        </Text>
        <Text className="font-sans-bold text-xs opacity-90 tabular-nums" style={{ color: t.ink }}>
          {cd.sub}
        </Text>
      </View>

      <View className="absolute inset-x-3.5 bottom-3.5 flex-row gap-1.5">
        <PressableScale
          onPress={() => router.push({ pathname: '/shift/[day]', params: { day: key } })}
          className="h-[46px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-ink"
        >
          <Text className="font-sans-bold text-[14.5px] text-white">View shift</Text>
          <Icon name="arrowR" size={16} strokeWidth={2.6} color="#FFFFFF" />
        </PressableScale>
        <PressableScale
          onPress={() => router.push({ pathname: '/swap', params: { day: key } })}
          className="h-[46px] flex-row items-center gap-1.5 rounded-full px-[18px]"
          style={{ backgroundColor: chip }}
        >
          <Icon name="swap" size={16} color={t.ink} />
          <Text className="font-sans-bold text-[14.5px]" style={{ color: t.ink }}>
            Swap
          </Text>
        </PressableScale>
      </View>
    </View>
  );
}
