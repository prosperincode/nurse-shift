import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ActionTile, CircleButton } from '@/components/ui/buttons';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useNow } from '@/hooks/use-now';
import { useRotaNav } from '@/hooks/use-rota-nav';
import { HOUR, MONTH_NAMES, YEAR, duration, fmtLong, hm, parseDayKey } from '@/lib/calendar';
import { holidayName } from '@/lib/holidays';
import { pula } from '@/lib/money';
import { enterSlideR } from '@/lib/motion';
import { annualLeaveLeft, owedDays, shiftAt } from '@/lib/rota';
import { ANNUAL_LEAVE_DAYS, SHIFT, chipOn } from '@/lib/shifts';
import { useNote, usePayRates, useRota, useWard } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

const PLAN: [number, string, string][] = [
  [0, 'Start shift', ''],
  [4, 'Break · 30 min', 'Protected — step away'],
  [8, 'Break · 30 min', 'Second break'],
  [11.5, 'Handover', 'SBAR to incoming team'],
  [12, 'Finish', '12h total'],
];

export default function ShiftDetail() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const { m, d } = parseDayKey(day);
  const rota = useRota();
  const ward = useWard();
  const note = useNote(day);
  const now = useNow(30_000);
  const { salary, daily, extra, multiplier } = usePayRates();
  const { showToast } = useUiActions();
  const nav = useRotaNav();

  const k = shiftAt(rota, m, d);
  const t = SHIFT[k];
  const hol = holidayName(m, d);
  const start = new Date(YEAR, m, d, t.start ?? 0).getTime();
  const end = start + (t.hrs ?? 0) * HOUR;
  const ow = owedDays(rota);

  const chip = t.work ? (now < start ? `Starts in ${duration(start - now)}` : now < end ? 'On shift now' : 'Completed') : k === 'O' ? 'Rest day' : k === 'X' ? 'No rota' : 'Leave';

  let money = { title: 'Pay', big: 'Included', sub: `Part of your ${pula(salary)} monthly salary · daily rate ${pula(daily)}`, bg: '#FFFFFF', book: false };
  if (t.work && hol) money = { title: 'Holiday pay', big: `+${pula(extra)}`, sub: `${multiplier}× daily rate for working ${hol}. Added to your ${MONTH_NAMES[m]} pay.`, bg: '#FFC53D', book: false };
  else if (k === 'O' && hol) money = { title: 'Owed day off', big: '+1 day', sub: `You're off on ${hol}, so you're owed a day back. Book it anytime.`, bg: '#D4F27A', book: true };
  else if (k === 'OD') money = { title: 'Owed day off', big: 'Day in lieu', sub: `Taken from your owed days · ${ow.left} left`, bg: '#D4F27A', book: false };
  else if (t.leave) money = { title: t.name, big: 'Paid leave', sub: k === 'AL' ? `${annualLeaveLeft(rota)} of ${ANNUAL_LEAVE_DAYS} annual days left` : 'Recorded on your rota', bg: t.orb, book: false };
  else if (k === 'O') money = { title: 'Rest day', big: 'Nothing on', sub: 'Rest is part of the job.', bg: '#FFFFFF', book: false };
  else if (k === 'X') money = { title: 'No rota', big: 'Not in yet', sub: `Scan ${MONTH_NAMES[m]}'s rota to fill this in.`, bg: '#FFFFFF', book: false };

  const timeline = t.work
    ? PLAN.map(([h, title, sub], i) => {
        const at = start + h * HOUR;
        return { time: hm(at), title, sub: i === 0 ? (k === 'N' ? 'Handover from day team' : 'Handover from night team') : sub, done: now >= at };
      })
    : [];
  const doneN = timeline.filter((x) => x.done).length;
  const progress = timeline.length ? Math.max(0, (doneN - 1) / (timeline.length - 1)) : 0;

  return (
    <ScrollView className="flex-1 bg-paper" contentContainerClassName="pb-safe-offset-10" showsVerticalScrollIndicator={false}>
      <StatusBar style={t.ink === '#FFFFFF' ? 'light' : 'dark'} />
      <View className="relative overflow-hidden rounded-b-[38px] px-5 pb-[22px] pt-safe-offset-2" style={{ backgroundColor: t.fill }}>
        <View className="absolute -right-10 top-10 h-[180px] w-[180px] rounded-full" style={{ backgroundColor: t.orb }} />
        {k === 'N' && <View className="absolute -right-[86px] top-3.5 h-[180px] w-[180px] rounded-full" style={{ backgroundColor: t.fill }} />}
        <View className="flex-row items-center justify-between">
          <CircleButton icon="chevL" label="Back" dark onPress={() => router.back()} />
          <PressableScale onPress={() => router.push({ pathname: '/edit-day', params: { day } })} className="h-11 justify-center rounded-full bg-ink px-[18px]">
            <Text className="font-sans-bold text-sm text-white">Change</Text>
          </PressableScale>
        </View>
        <View className="mt-[30px] gap-1.5">
          <View className="flex-row flex-wrap gap-1.5">
            <View className="rounded-full px-3 py-1.5" style={{ backgroundColor: chipOn(t) }}>
              <Text className="font-sans-bold text-[12.5px] tabular-nums" style={{ color: t.ink }}>
                {chip}
              </Text>
            </View>
            {hol && (
              <View className="rounded-full bg-sky px-3 py-1.5">
                <Text className="font-sans-bold text-[12.5px] text-ink">{hol}</Text>
              </View>
            )}
          </View>
          <Text
            className="mt-1.5 font-display"
            style={{ color: t.ink, fontSize: t.name.length > 9 ? 50 : 72, lineHeight: t.name.length > 9 ? 50 : 70, letterSpacing: t.name.length > 9 ? -3 : -4.3 }}
          >
            {t.name}
          </Text>
          <Text className="mt-1.5 font-sans-bold text-[15px]" style={{ color: t.ink }}>
            {fmtLong(m, d)}
          </Text>
          <Text className="font-sans-medium text-sm opacity-90" style={{ color: t.ink }}>
            {t.work ? `${t.time} · 12 hours · ${ward} ward` : t.time}
          </Text>
        </View>
      </View>

      <View className="gap-2.5 px-4 pt-3">
        <View className="gap-1 rounded-[30px] p-[18px]" style={{ backgroundColor: money.bg }}>
          <Text className="font-sans-bold text-[13px] text-ink">{money.title}</Text>
          <Text className="font-display text-[34px] leading-[36px] tracking-[-1.4px] text-ink">{money.big}</Text>
          <Text className="font-sans text-[13px] leading-[18px] text-ink">{money.sub}</Text>
          {money.book && (
            <PressableScale onPress={nav.bookOwed} className="mt-2 h-11 justify-center self-start rounded-full bg-ink px-[18px]">
              <Text className="font-sans-bold text-sm text-white">Book my owed day</Text>
            </PressableScale>
          )}
        </View>

        {t.work && (
          <>
            <View className="rounded-[30px] bg-white px-[18px] pb-1.5 pt-[18px]">
              <Text className="font-sans-bold text-[13px] text-ink">Shift plan</Text>
              <View className="relative mt-3.5">
                <View className="absolute bottom-[30px] left-2.5 top-3 w-[3px] overflow-hidden rounded-[3px] bg-stone">
                  <View className="w-full rounded-[3px] bg-ink" style={{ height: `${progress * 100}%` }} />
                </View>
                {timeline.map((x, i) => (
                  <Animated.View key={i} entering={enterSlideR(500, 150 + i * 70)} className="flex-row gap-3.5 pb-4">
                    <View className="h-[23px] w-[23px] rounded-full border-[3px]" style={{ backgroundColor: x.done ? '#141414' : '#FFFFFF', borderColor: x.done ? '#141414' : t.fill }} />
                    <Text className="w-[52px] font-display text-[17px] text-ink tabular-nums">{x.time}</Text>
                    <View className="flex-1 gap-px">
                      <Text className="font-sans-bold text-[14.5px] text-ink">{x.title}</Text>
                      <Text className="font-sans text-[12.5px] text-sub">{x.sub}</Text>
                    </View>
                  </Animated.View>
                ))}
              </View>
            </View>
            <View className="flex-row gap-2.5">
              <View className="flex-1 gap-1.5 rounded-[26px] bg-ice p-4">
                <Text className="font-sans-bold text-xs text-ink">Where</Text>
                <Text className="font-display text-[21px] leading-[22px] tracking-[-0.6px] text-ink">{ward} ward</Text>
                <Text className="font-sans text-xs text-[#2D4254]">Princess Marina Hospital</Text>
              </View>
              <View className="flex-1 gap-1.5 rounded-[26px] bg-mint-soft p-4">
                <Text className="font-sans-bold text-xs text-ink">Team</Text>
                <Text className="font-display text-[21px] leading-[22px] tracking-[-0.6px] text-ink">5 RNs · 1 HCA</Text>
                <Text className="font-sans text-xs text-[#244A3A]">Charge: Sister Kgosi</Text>
              </View>
            </View>
          </>
        )}

        <View className="gap-1 rounded-[26px] bg-white px-[18px] py-4">
          <Text className="font-sans-bold text-xs text-muted">Note</Text>
          <Text className="font-sans text-[14.5px] leading-5 text-ink">{note || (t.work ? 'Arrive 10 minutes early and check assignments.' : 'No notes yet.')}</Text>
        </View>

        <View className="flex-row gap-2">
          {t.work ? (
            <ActionTile label="Swap" icon="swap" color="#FF6B4A" onPress={() => router.push({ pathname: '/swap', params: { day } })} />
          ) : (
            <ActionTile
              label="Book leave"
              icon="plane"
              color="#D9D0FF"
              onPress={() => {
                router.back();
                nav.bookLeave();
              }}
            />
          )}
          <ActionTile label="Note" icon="note" color="#D4F27A" onPress={() => router.push({ pathname: '/note', params: { day } })} />
          <ActionTile label="Calendar" icon="cal" color="#75AADB" onPress={() => showToast('Added to your calendar')} />
        </View>
      </View>
    </ScrollView>
  );
}
