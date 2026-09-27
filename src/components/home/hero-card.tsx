import { Text, View } from 'react-native';

import { Float } from '@/components/ui/float';
import { useNow } from '@/hooks/use-now';
import { fmtShort, HOUR, offsetDay, pad, todayRef } from '@/lib/calendar';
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
      <View className="h-[200px] justify-center rounded-[34px] bg-stone px-[22px]">
        <Text className="font-sans-bold text-xs tracking-[1px] text-ink">NO SHIFTS</Text>
        <Text className="font-display text-[64px] tracking-[-4px] text-ink">Clear</Text>
      </View>
    );
  }

  const t = ns.type;
  const chip = chipOn(t);
  const cd = countdown(ns, now);

  return (
    <View className="relative h-[200px] overflow-hidden rounded-[34px] px-[22px] py-5" style={{ backgroundColor: t.fill }}>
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

      <Text className="absolute bottom-3 left-[18px] font-display text-[84px] leading-[84px] tracking-[-5.5px]" style={{ color: t.ink }}>
        {t.name}
      </Text>
      <View className="absolute bottom-6 right-[22px] items-end" accessibilityLabel={`Starts in ${cd.main}`}>
        <Text className="font-display text-[34px] leading-[36px] tracking-[-1.4px] tabular-nums" style={{ color: t.ink }}>
          {cd.main}
        </Text>
        <Text className="font-sans-bold text-xs opacity-90 tabular-nums" style={{ color: t.ink }}>
          {cd.sub}
        </Text>
      </View>
    </View>
  );
}
