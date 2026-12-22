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
import { DAY_MS, DOW, MONTH_NAMES, MONTH_SHORT, YEAR, dayKey, dow, fmtLong, fmtShort, offsetDay, todayRef } from '@/lib/calendar';
import { holidayLabel } from '@/lib/holiday-label';
import { HOLIDAYS, holidayName } from '@/lib/holidays';
import { fmtDays } from '@/lib/leave';
import { monthPay, pula } from '@/lib/money';
import { enterGrowY, enterUp } from '@/lib/motion';
import { monthStats, shiftAt } from '@/lib/rota';
import { SHIFT } from '@/lib/shifts';
import { useLeaveSummary, useNurseName, usePayRates, useRota } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

export default function Home() {
  const now = useNow(60_000);
  const name = useNurseName();
  const rota = useRota();
  const { showToast } = useUiActions();
  const nav = useRotaNav();
  const p = useCountUp('home');

  const today = todayRef(now);
  const month = monthStats(rota, today.m, now);
  const lv = useLeaveSummary(now);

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
            accessibilityLabel={`${month.hrsDone} hours worked in ${MONTH_NAMES[today.m]}, of ${month.hrs} on the rota`}
            className="h-[134px] justify-between rounded-[30px] bg-lavender px-[18px] py-4"
          >
            <View className="flex-row items-center justify-between">
              <Text className="font-sans-bold text-[13px] text-ink">Worked in {MONTH_SHORT[today.m]}</Text>
              <View className="rounded-full bg-ink px-[7px] py-0.5">
                <Text className="font-sans-bold text-[11px] text-lavender">of {month.hrs}h</Text>
              </View>
            </View>
            <Text className="font-display text-[54px] leading-[50px] tracking-[-3px] text-ink tabular-nums" adjustsFontSizeToFit numberOfLines={1}>
              {Math.round(month.hrsDone * p)}h
            </Text>
          </PressableScale>
        </Animated.View>
        <Animated.View entering={enterUp(600, 200)} className="flex-1">
          <PressableScale onPress={() => router.navigate('/leave')} accessibilityLabel={`${fmtDays(lv.annual.now)} annual leave days, ${lv.owed.now} owed days`} className="h-[134px] justify-between rounded-[30px] bg-lime px-[18px] py-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-sans-bold text-[13px] text-ink">Leave</Text>
              {lv.owed.now > 0 && (
                <View className="rounded-full bg-ink px-[7px] py-0.5">
                  <Text className="font-sans-bold text-[11px] text-lime">+{lv.owed.now} owed</Text>
                </View>
              )}
            </View>
            <Text className="font-display text-[54px] leading-[50px] tracking-[-3px] text-ink tabular-nums" adjustsFontSizeToFit numberOfLines={1}>
              {fmtDays(lv.annual.now * p)}
            </Text>
          </PressableScale>
        </Animated.View>
      </View>

      <PayCard now={now} />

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
                  onPress={() => nav.showDay(day.m, day.d)}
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
        <ActionTile label="Scan rota" icon="camera" color="#D4F27A" onPress={() => nav.scan()} />
        <ActionTile label="Record leave" icon="plane" color="#D9D0FF" onPress={nav.bookLeave} />
      </Animated.View>
    </ScreenScroll>
  );
}

/** This month's pay so far, worked out from the rota. */
function PayCard({ now }: { now: number }) {
  const rota = useRota();
  const pay = usePayRates();
  const { m } = todayRef(now);
  const st = monthStats(rota, m, now);
  const mp = monthPay(st, pay);
  const hourly = pay.basis === 'hourly';
  if (hourly && !rota[m]) return null;

  return (
    <Animated.View entering={enterUp(600, 225)}>
      <PressableScale pressScale={0.97} onPress={() => router.navigate('/pay')} className="gap-2 rounded-[30px] bg-white px-[18px] py-4">
        <View className="flex-row items-center justify-between">
          <Text className="font-sans-bold text-[13px] text-ink">{MONTH_NAMES[m]} pay</Text>
          <Text className="font-sans-bold text-xs text-muted">{hourly ? `${pula(pay.hourly)}/h` : 'Monthly salary'}</Text>
        </View>
        <Text className="font-display text-[34px] leading-[38px] tracking-[-1.6px] text-ink tabular-nums" adjustsFontSizeToFit numberOfLines={1}>
          {pula(mp.total)}
        </Text>
        {hourly ? (
          <>
            <View className="h-2 flex-row overflow-hidden rounded-full bg-stone">
              <View className="rounded-full bg-sun" style={{ flex: mp.earned }} />
              <View style={{ flex: Math.max(0, mp.total - mp.earned) }} />
            </View>
            <Text className="font-sans text-[12.5px] text-sub">
              {pula(mp.earned)} earned so far from {st.hrsDone}h · the rest is on your rota
            </Text>
          </>
        ) : (
          <Text className="font-sans text-[12.5px] text-sub">
            {mp.holiday ? `Basic ${pula(pay.salary)} + ${pula(mp.holiday)} holiday pay` : `Basic ${pula(pay.salary)} · no holiday shifts this month`}
          </Text>
        )}
      </PressableScale>
    </Animated.View>
  );
}

function HolidayCard({ now }: { now: number }) {
  const rota = useRota();
  const { extra } = usePayRates();
  const nav = useRotaNav();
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
        onPress={() => nav.showDay(m, d)}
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
