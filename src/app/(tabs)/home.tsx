import { router } from 'expo-router';
import { Image, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { HeroCard } from '@/components/home/hero-card';
import { ScreenScroll } from '@/components/screen-scroll';
import { ActionTile, CircleButton } from '@/components/ui/buttons';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useCountUp } from '@/hooks/use-count-up';
import { useNow } from '@/hooks/use-now';
import { useRotaNav } from '@/hooks/use-rota-nav';
import { DAY_MS, DOW, YEAR, dayKey, dow, fmtLong, fmtShort, offsetDay, todayRef } from '@/lib/calendar';
import { holidayLabel } from '@/lib/holiday-label';
import { HOLIDAYS, holidayName } from '@/lib/holidays';
import { pula } from '@/lib/money';
import { enterGrowY, enterUp } from '@/lib/motion';
import { monthStats, nextShift, owedDays, shiftAt } from '@/lib/rota';
import { SHIFT } from '@/lib/shifts';
import { useNurseName, usePayRates, usePlus, useRota } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

export default function Home() {
  const now = useNow(60_000);
  const name = useNurseName();
  const plus = usePlus();
  const rota = useRota();
  const { salary, extra } = usePayRates();
  const { showToast } = useUiActions();
  const nav = useRotaNav();
  const p = useCountUp('home');

  const today = todayRef(now);
  const sep = monthStats(rota, 8);
  const sepPay = salary + sep.holidaysWorked.length * extra;
  const owed = owedDays(rota).left;
  const ns = nextShift(rota, now);

  return (
    <ScreenScroll>
      <Animated.View entering={enterUp(500)} className="flex-row items-center justify-between px-1 pb-0.5 pt-1">
        <View className="shrink">
          <Text className="font-sans-bold text-[13px] text-muted">{fmtLong(today.m, today.d)}</Text>
          <Text className="font-display text-4xl leading-10 tracking-[-1.8px] text-ink" numberOfLines={1}>
            Hi {name || 'there'}
          </Text>
        </View>
        <View className="flex-row gap-2">
          <View>
            <CircleButton icon="bell" label="Notifications" size={46} onPress={() => showToast("Botswana Day is Wednesday — you're on days")} />
            <View className="absolute right-[11px] top-2.5 h-[9px] w-[9px] rounded-full bg-coral" style={{ boxShadow: '0 0 0 2px #FFFFFF' }} pointerEvents="none" />
          </View>
          <PressableScale onPress={() => router.navigate('/you')} accessibilityLabel="Your profile" pressScale={0.88}>
            <Image source={require('@/assets/images/art/avatar.png')} className="h-[46px] w-[46px] rounded-full border-2 border-ink" />
            {plus && <View className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-paper bg-lemon" />}
          </PressableScale>
        </View>
      </Animated.View>

      <Animated.View entering={enterUp(600, 50)}>
        <HeroCard />
      </Animated.View>

      <HolidayCard now={now} />

      <View className="flex-row gap-2.5">
        <Animated.View entering={enterUp(600, 150)} className="flex-[1.25]">
          <PressableScale
            onPress={() => router.navigate('/pay')}
            className="h-[134px] justify-between rounded-[30px] bg-lavender px-[18px] py-4"
          >
            <View className="flex-row items-center justify-between">
              <Text className="font-sans-bold text-[13px] text-ink">Pay in Sept</Text>
              <View className="rounded-full bg-ink px-[7px] py-0.5">
                <Text className="font-sans-bold text-[11px] text-lavender">
                  {sep.holidaysWorked.length ? `+${sep.holidaysWorked.length} holiday` : 'standard'}
                </Text>
              </View>
            </View>
            <Text className="font-display text-[29px] leading-[30px] tracking-[-1.5px] text-ink tabular-nums" adjustsFontSizeToFit numberOfLines={1}>
              {pula(sepPay * p)}
            </Text>
          </PressableScale>
        </Animated.View>
        <Animated.View entering={enterUp(600, 200)} className="flex-1">
          <PressableScale onPress={nav.bookOwed} className="h-[134px] justify-between rounded-[30px] bg-lime px-[18px] py-4">
            <Text className="font-sans-bold text-[13px] text-ink">Days owed</Text>
            <View className="flex-row items-end justify-between">
              <Text className="font-display text-[54px] leading-[50px] tracking-[-3px] text-ink">{owed}</Text>
              <View className="rounded-full bg-ink px-2.5 py-[5px]">
                <Text className="font-sans-bold text-[11.5px] text-lime">Book</Text>
              </View>
            </View>
          </PressableScale>
        </Animated.View>
      </View>

      <Animated.View entering={enterUp(600, 250)} className="rounded-[30px] bg-butter p-4">
        <View className="mb-3 flex-row items-center justify-between px-1">
          <Text className="font-sans-bold text-[13px] text-ink">Your week</Text>
          <PressableScale onPress={() => router.navigate('/rota')} className="rounded-full bg-ink px-3 py-1.5">
            <Text className="font-sans-bold text-xs text-white">See rota</Text>
          </PressableScale>
        </View>
        <View className="flex-row gap-[5px]">
          {Array.from({ length: 7 }, (_, o) => {
            const day = offsetDay(today, o);
            const t = SHIFT[shiftAt(rota, day.m, day.d)];
            const hol = !!holidayName(day.m, day.d);
            return (
              <Animated.View key={o} entering={enterGrowY(600, 250 + o * 50, 1.4, 100)} className="flex-1">
                <PressableScale
                  pressScale={0.9}
                  onPress={() => router.push({ pathname: '/shift/[day]', params: { day: dayKey(day.m, day.d) } })}
                  accessibilityLabel={`${fmtShort(day.m, day.d)}, ${t.name}${hol ? ', public holiday' : ''}`}
                  className="h-[100px] items-center justify-between rounded-[18px] py-[9px]"
                  style={{
                    backgroundColor: t.fill,
                    borderWidth: t.dashed ? 2 : 0,
                    borderStyle: 'dashed',
                    borderColor: '#D2CCC0',
                    boxShadow: o === 0 ? '0 0 0 2.5px #141414' : undefined,
                  }}
                >
                  <Text className="font-sans-bold text-[11px]" style={{ color: t.ink }}>
                    {DOW[dow(day.m, day.d)].slice(0, 2)}
                  </Text>
                  <Text className="font-display text-[22px]" style={{ color: t.ink }}>
                    {day.d}
                  </Text>
                  <Text className="font-sans-bold text-[9.5px]" style={{ color: t.ink }} numberOfLines={1}>
                    {t.short}
                  </Text>
                </PressableScale>
                {hol && (
                  <View pointerEvents="none" className="absolute -top-1.5 self-center rounded-full border-[1.5px] border-ink bg-sky px-[5px]">
                    <Text className="font-display text-[8px] text-ink">PH</Text>
                  </View>
                )}
              </Animated.View>
            );
          })}
        </View>
      </Animated.View>

      <Animated.View entering={enterUp(600, 300)} className="flex-row gap-2">
        <ActionTile label="Scan rota" icon="camera" color="#D4F27A" onPress={() => router.push({ pathname: '/scan', params: { month: '9' } })} />
        <ActionTile label="Book leave" icon="plane" color="#D9D0FF" onPress={nav.bookLeave} />
        <ActionTile
          label="Swap"
          icon="swap"
          color="#FF6B4A"
          onPress={() => ns && router.push({ pathname: '/swap', params: { day: dayKey(ns.m, ns.d) } })}
        />
      </Animated.View>
    </ScreenScroll>
  );
}

function HolidayCard({ now }: { now: number }) {
  const rota = useRota();
  const { extra } = usePayRates();
  const today = todayRef(now);
  const upcoming = HOLIDAYS.find(([m, d]) => new Date(YEAR, m, d, 23).getTime() >= now);
  if (!upcoming) return null;

  const [m, d, name] = upcoming;
  const days = Math.round((new Date(YEAR, m, d).getTime() - new Date(YEAR, today.m, today.d).getTime()) / DAY_MS);
  const when = days === 0 ? 'TODAY' : days === 1 ? 'TOMORROW' : `IN ${days} DAYS`;
  const follow = offsetDay({ m, d }, 1);
  const days2 = [{ m, d }, ...(holidayName(follow.m, follow.d) ? [follow] : [])];

  return (
    <Animated.View entering={enterUp(600, 100)}>
      <PressableScale
        pressScale={0.97}
        onPress={() => router.push({ pathname: '/shift/[day]', params: { day: dayKey(m, d) } })}
        className="relative gap-2.5 overflow-hidden rounded-[32px] bg-sky px-5 py-[18px]"
      >
        {/* Botswana flag stripe */}
        <View className="absolute -bottom-2 -right-[30px] h-[22px] w-[170px] border-y-[5px] border-white bg-ink" style={{ transform: [{ rotate: '-18deg' }] }} />
        <View className="flex-row items-center justify-between">
          <View className="rounded-full bg-white px-[11px] py-[5px]">
            <Text className="font-sans-bold text-xs text-ink">PUBLIC HOLIDAY · {when}</Text>
          </View>
          <Text className="font-sans-bold text-xs text-ink">{fmtShort(m, d)}</Text>
        </View>
        <Text className="mt-[18px] font-display text-[40px] leading-[42px] tracking-[-2px] text-ink">{name}</Text>
        <View className="flex-row flex-wrap gap-1.5">
          {days2.map((x) => {
            const l = holidayLabel(rota, x.m, x.d, extra, now);
            return (
              <View key={dayKey(x.m, x.d)} className="rounded-full px-3 py-[7px]" style={{ backgroundColor: l.bg }}>
                <Text className="font-sans-bold text-[12.5px]" style={{ color: l.fg }}>
                  {fmtShort(x.m, x.d)} · {l.t}
                </Text>
              </View>
            );
          })}
        </View>
      </PressableScale>
    </Animated.View>
  );
}
