import { router } from 'expo-router';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { LeaveRules } from '@/components/leave-rules';
import { ScreenScroll } from '@/components/screen-scroll';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useCountUp } from '@/hooks/use-count-up';
import { useNow } from '@/hooks/use-now';
import { useRotaNav } from '@/hooks/use-rota-nav';
import { MONTH_SHORT, todayRef } from '@/lib/calendar';
import { ANNUAL_ACCRUAL, fmtDays, fmtRun } from '@/lib/leave';
import { enterUp } from '@/lib/motion';
import { LEAVE_CODES, SHIFT } from '@/lib/shifts';
import { useBalances, useLeaveSummary } from '@/store/shift-store';

/** Leave types with no balance of their own — just counted. */
const OTHER = LEAVE_CODES.filter((k) => k !== 'AL' && k !== 'OD' && k !== 'SL');

export default function LeaveTab() {
  const now = useNow(60_000);
  const lv = useLeaveSummary(now);
  const balances = useBalances();
  const nav = useRotaNav();
  const p = useCountUp('leave');

  const cur = todayRef(now).m;
  const a = lv.annual;
  const ow = lv.owed;
  const others = OTHER.filter((k) => lv.days[k].taken + lv.days[k].booked);
  const runs = [...lv.runs].reverse();

  return (
    <ScreenScroll>
      <Animated.View entering={enterUp(500)} className="flex-row items-end justify-between px-1 pt-1">
        <Text className="font-display text-[44px] leading-[48px] tracking-[-2.4px] text-ink">Leave</Text>
        <PressableScale onPress={nav.bookLeave} className="mb-1 h-10 flex-row items-center gap-1.5 rounded-full bg-ink pl-3 pr-4">
          <Icon name="plus" size={15} strokeWidth={2.8} color="#D4F27A" />
          <Text className="font-sans-bold text-[13.5px] text-white">Record leave</Text>
        </PressableScale>
      </Animated.View>

      <Animated.View entering={enterUp(600, 50)} className="relative gap-3 overflow-hidden rounded-[34px] bg-lilac px-[22px] py-5">
        <View className="absolute -bottom-[50px] -right-10 h-[170px] w-[170px] rounded-full bg-white/15" />
        <View className="flex-row items-center justify-between">
          <Text className="font-sans-bold text-[13px] text-white">Annual leave</Text>
          <PressableScale onPress={() => router.push('/balances')} accessibilityLabel="Edit leave balances" className="rounded-full bg-white px-3 py-1.5">
            <Text className="font-sans-bold text-xs text-ink">Edit</Text>
          </PressableScale>
        </View>
        <View className="flex-row items-baseline gap-2">
          <Text className="font-display text-[64px] leading-[64px] tracking-[-3.5px] text-white tabular-nums">{fmtDays(a.now * p)}</Text>
          <Text className="font-display text-2xl tracking-[-0.8px] text-white">days</Text>
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          <View className="rounded-full bg-ink px-[11px] py-1.5">
            <Text className="font-sans-bold text-xs text-lavender">{cur < 11 ? `+${ANNUAL_ACCRUAL} on 1 ${MONTH_SHORT[cur + 1]}` : 'Last credit of the year is in'}</Text>
          </View>
          {a.booked > 0 && (
            <View className="rounded-full bg-white px-[11px] py-1.5">
              <Text className="font-sans-bold text-xs text-ink">{fmtDays(a.afterBooked)} after {a.booked} booked</Text>
            </View>
          )}
        </View>
        <Text className="font-sans-medium text-[12.5px] text-white">
          {fmtDays(balances.annual)} carried + {fmtDays(a.accrued)} earned − {a.taken} taken · about {fmtDays(a.yearEnd)} by 31 Dec
        </Text>
      </Animated.View>

      <View className="flex-row gap-2.5">
        <Animated.View entering={enterUp(600, 100)} className="flex-1">
          <PressableScale onPress={nav.bookOwed} className="h-[150px] justify-between rounded-[30px] bg-lime px-[18px] py-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-sans-bold text-[13px] text-ink">Owed days</Text>
              <View className="rounded-full bg-ink px-2.5 py-[5px]">
                <Text className="font-sans-bold text-[11.5px] text-lime">Book</Text>
              </View>
            </View>
            <Text className="font-display text-[54px] leading-[54px] tracking-[-3px] text-ink">{ow.now}</Text>
            <Text className="font-sans text-[12px] text-ink" numberOfLines={1}>
              {ow.upcoming ? `+${ow.upcoming} more to come` : `${ow.earned} earned · ${ow.taken} used`}
            </Text>
          </PressableScale>
        </Animated.View>
        <Animated.View entering={enterUp(600, 150)} className="flex-1">
          <PressableScale onPress={nav.bookSick} className="h-[150px] justify-between rounded-[30px] bg-ice px-[18px] py-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-sans-bold text-[13px] text-ink">Sick leave</Text>
              <View className="rounded-full bg-ink px-2.5 py-[5px]">
                <Text className="font-sans-bold text-[11.5px] text-ice">Record</Text>
              </View>
            </View>
            <Text className="font-display text-[54px] leading-[54px] tracking-[-3px] text-ink">{lv.days.SL.taken}</Text>
            <Text className="font-sans text-[12px] text-ink" numberOfLines={1}>
              {lv.days.SL.taken === 1 ? 'day' : 'days'} this year
            </Text>
          </PressableScale>
        </Animated.View>
      </View>

      <Animated.View entering={enterUp(600, 200)}>
        <LeaveRules />
      </Animated.View>

      <Animated.View entering={enterUp(600, 250)} className="gap-1 rounded-[30px] bg-white p-[18px]">
        <View className="mb-1.5 flex-row items-center justify-between">
          <Text className="font-sans-bold text-[13px] text-ink">Leave this year</Text>
          {others.length > 0 && (
            <View className="flex-row gap-1">
              {others.map((k) => (
                <View key={k} className="rounded-full px-2 py-[3px]" style={{ backgroundColor: SHIFT[k].fill }}>
                  <Text className="font-sans-bold text-[11px]" style={{ color: SHIFT[k].ink }}>
                    {SHIFT[k].short} {lv.days[k].taken + lv.days[k].booked}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
        {runs.length === 0 && <Text className="py-2 font-sans text-[13px] text-sub">Nothing recorded yet. Tap Record leave, then tap the days you were off.</Text>}
        {runs.map((r, i) => {
          const t = SHIFT[r.code];
          return (
            <PressableScale
              key={`${r.from.m}-${r.from.d}`}
              pressScale={0.97}
              onPress={() => nav.showDay(r.from.m, r.from.d)}
              className={i ? 'flex-row items-center gap-3 border-t-[1.5px] border-hair py-2.5' : 'flex-row items-center gap-3 py-2.5'}
            >
              <View className="h-10 w-10 items-center justify-center rounded-[13px]" style={{ backgroundColor: t.fill }}>
                <Text className="font-display text-[15px]" style={{ color: t.ink }}>
                  {r.days}
                </Text>
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-sans-bold text-[14.5px] text-ink">{t.name}</Text>
                <Text className="font-sans text-xs text-muted">
                  {fmtRun(r)} · {r.days} {r.days === 1 ? 'day' : 'days'}
                </Text>
              </View>
              {r.booked && (
                <View className="rounded-full bg-stone px-2.5 py-1">
                  <Text className="font-sans-bold text-[11px] text-sub">Booked</Text>
                </View>
              )}
            </PressableScale>
          );
        })}
      </Animated.View>
    </ScreenScroll>
  );
}
