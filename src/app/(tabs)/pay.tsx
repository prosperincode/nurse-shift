import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ScreenScroll } from '@/components/screen-scroll';
import { Bar } from '@/components/ui/bar';
import { Grid } from '@/components/ui/grid';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { enterUp } from '@/lib/motion';
import { useCountUp } from '@/hooks/use-count-up';
import { useNow } from '@/hooks/use-now';
import { useRotaNav } from '@/hooks/use-rota-nav';
import { MONTH_SHORT, YEAR, fmtShort } from '@/lib/calendar';
import { MONTHS, PAST_HOLIDAY_SHIFTS } from '@/lib/demo-data';
import { holidayLabel } from '@/lib/holiday-label';
import { HOLIDAYS, holidayName } from '@/lib/holidays';
import { pula } from '@/lib/money';
import { backToBackNights, holidayStatus, isPast, monthStats, owedDays } from '@/lib/rota';
import { SHIFT } from '@/lib/shifts';
import { usePayRates, useRota } from '@/store/shift-store';

export default function PayTab() {
  const [view, setView] = useState(0);
  return (
    <ScreenScroll>
      <Animated.View entering={enterUp(500)} className="mb-0 flex-row items-end justify-between px-1 pt-1">
        <Text className="font-display text-[44px] leading-[48px] tracking-[-2.4px] text-ink">Pay</Text>
        <Segmented options={['Earnings', 'Hours']} index={view} onChange={setView} height={36} pad={3} ms={450} bounce={1.5} className="mb-1 w-[170px]" textClassName="text-[13px]" />
      </Animated.View>
      {view === 0 ? <Earnings /> : <Hours />}
    </ScreenScroll>
  );
}

function Earnings() {
  const rota = useRota();
  const now = useNow(60_000);
  const { salary, daily, extra, multiplier } = usePayRates();
  const nav = useRotaNav();
  const [trendSel, setTrendSel] = useState(5);
  const p = useCountUp('earnings');

  const sep = monthStats(rota, 8);
  const sepPay = salary + sep.holidaysWorked.length * extra;
  const ow = owedDays(rota);

  const trendMonths = [3, 4, 5, 6, 7, 8];
  const trend = trendMonths.map((m) => {
    const n = MONTHS.includes(m)
      ? monthStats(rota, m).holidaysWorked.length
      : HOLIDAYS.filter(([hm, hd]) => hm === m && PAST_HOLIDAY_SHIFTS[`${hm}-${hd}`] && SHIFT[PAST_HOLIDAY_SHIFTS[`${hm}-${hd}`]].work).length;
    return { base: salary, hol: n * extra };
  });
  const tmax = Math.max(...trend.map((v) => v.base + v.hol));

  let workedThisYear = 0;
  for (const [m, d] of HOLIDAYS) if (isPast(m, d, now) && holidayStatus(rota, m, d) === 'worked') workedThisYear++;
  const upcoming = HOLIDAYS.filter(([m, d]) => !isPast(m, d, now)).slice(0, 3);

  return (
    <View className="gap-2.5">
      <Animated.View entering={enterUp(600, 50)} className="relative overflow-hidden rounded-[34px] bg-lavender px-[22px] py-5">
        <View className="absolute -bottom-[50px] -right-10 h-[170px] w-[170px] rounded-full bg-lavender-deep" />
        <Text className="font-sans-bold text-[13px] text-ink">September pay</Text>
        <Text className="mt-3 font-display text-[50px] leading-[54px] tracking-[-2.8px] text-ink tabular-nums" adjustsFontSizeToFit numberOfLines={1}>
          {pula(sepPay * p)}
        </Text>
        <View className="mt-3 flex-row items-center justify-between gap-2">
          <Text className="shrink font-sans-medium text-[13px] text-ink">
            Basic {pula(salary)}
            {sep.holidaysWorked.length ? ` + ${sep.holidaysWorked.length} holiday` : ''}
          </Text>
          <View className="rounded-full bg-ink px-[11px] py-1.5">
            <Text className="font-sans-bold text-xs text-white">Daily {pula(daily)}</Text>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={enterUp(600, 100)} className="gap-3 rounded-[30px] bg-white p-[18px]">
        <Text className="font-sans-bold text-[13px] text-ink">Breakdown</Text>
        <View className="h-[22px] flex-row gap-[3px] overflow-hidden rounded-full">
          <View className="rounded-md bg-lavender-deep" style={{ flex: salary }} />
          {sepPay > salary && <View className="rounded-md bg-sun" style={{ flex: sepPay - salary }} />}
        </View>
        {[
          { label: 'Basic salary', meta: 'Same for day and night shifts', amt: pula(salary), fill: 'bg-lavender-deep' },
          ...sep.holidaysWorked.map((d) => ({
            label: holidayName(8, d) ?? '',
            meta: `Worked ${fmtShort(8, d)} · ${multiplier}× daily rate`,
            amt: `+${pula(extra)}`,
            fill: 'bg-sun',
          })),
        ].map((r) => (
          <View key={r.label} className="flex-row items-center gap-2.5">
            <View className={`h-[30px] w-[30px] rounded-[10px] ${r.fill}`} />
            <View className="flex-1">
              <Text className="font-sans-bold text-[14.5px] text-ink">{r.label}</Text>
              <Text className="font-sans text-xs text-muted">{r.meta}</Text>
            </View>
            <Text className="font-display text-[17px] text-ink tabular-nums">{r.amt}</Text>
          </View>
        ))}
        <View className="flex-row items-baseline justify-between border-t-2 border-ink pt-2.5">
          <Text className="font-sans-bold text-[15px] text-ink">Total</Text>
          <Text className="font-display text-2xl tracking-[-0.7px] text-ink">{pula(sepPay)}</Text>
        </View>
      </Animated.View>

      <Animated.View entering={enterUp(600, 150)} className="rounded-[30px] bg-white p-[18px]">
        <View className="mb-2 flex-row justify-between">
          <Text className="font-sans-bold text-[13px] text-ink">Pay by month</Text>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-[3px] bg-sun" />
            <Text className="font-sans-bold text-[11.5px] text-ink">Holiday pay</Text>
          </View>
        </View>
        <View className="h-[180px] flex-row items-end gap-2">
          {trend.map((v, i) => {
            const on = i === trendSel;
            return (
              <PressableScale
                key={i}
                haptic={false}
                onPress={() => setTrendSel(i)}
                accessibilityLabel={`${MONTH_SHORT[trendMonths[i]]}: ${pula(v.base + v.hol)}`}
                className="h-full flex-1 items-center justify-end gap-1"
              >
                <Text className="font-sans-bold text-[10px]" style={{ color: on ? '#141414' : '#A39E94' }} numberOfLines={1}>
                  P{((v.base + v.hol) / 1000).toFixed(1)}k
                </Text>
                <View className="w-full">
                  {v.hol > 0 && <Bar height={(v.hol / tmax) * 110} style={{ backgroundColor: '#FFC53D', borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, marginBottom: 4 }} />}
                  <Bar
                    height={(v.base / tmax) * 110 + 4}
                    style={{ backgroundColor: on ? '#141414' : '#EAE5DC', borderRadius: 10, borderTopLeftRadius: v.hol ? 3 : 10, borderTopRightRadius: v.hol ? 3 : 10 }}
                  />
                </View>
                <Text className="font-sans-bold text-xs" style={{ color: on ? '#141414' : '#A39E94' }}>
                  {MONTH_SHORT[trendMonths[i]]}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </Animated.View>

      <Animated.View entering={enterUp(600, 200)} className="gap-2.5 rounded-[30px] bg-sky p-[18px]">
        <View className="flex-row items-center justify-between">
          <Text className="font-sans-bold text-[13px] text-ink">Public holidays · {YEAR}</Text>
          <PressableScale onPress={() => router.push('/holidays')} className="rounded-full bg-ink px-3 py-1.5">
            <Text className="font-sans-bold text-xs text-white">All {HOLIDAYS.length}</Text>
          </PressableScale>
        </View>
        <View className="flex-row gap-2">
          <View className="flex-1 gap-0.5 rounded-[22px] bg-white px-3.5 py-3">
            <Text className="font-sans-bold text-[11.5px] text-sub">Holiday pay earned</Text>
            <Text className="font-display text-[22px] tracking-[-0.6px] text-ink" adjustsFontSizeToFit numberOfLines={1}>
              {pula(workedThisYear * extra)}
            </Text>
            <Text className="font-sans text-[11.5px] text-ink">{workedThisYear} worked</Text>
          </View>
          <View className="flex-1 gap-0.5 rounded-[22px] bg-lime px-3.5 py-3">
            <Text className="font-sans-bold text-[11.5px] text-[#3F4A1C]">Days off owed</Text>
            <Text className="font-display text-[22px] tracking-[-0.6px] text-ink">{ow.left} left</Text>
            <Text className="font-sans text-[11.5px] text-ink">
              {ow.earned} earned · {ow.taken} taken
            </Text>
          </View>
        </View>
        {upcoming.map(([m, d, name]) => {
          const l = holidayLabel(rota, m, d, extra, now);
          return (
            <PressableScale key={`${m}-${d}`} pressScale={0.97} onPress={() => nav.showDay(m, d)} className="flex-row items-center gap-3 rounded-[20px] bg-white/55 py-2 pl-2 pr-3">
              <View className="h-11 w-11 items-center justify-center rounded-[14px] bg-ink">
                <Text className="font-display text-[17px] leading-[18px] text-white">{d}</Text>
                <Text className="font-sans-bold text-[9px] text-white">{MONTH_SHORT[m].toUpperCase()}</Text>
              </View>
              <Text className="flex-1 font-sans-bold text-sm text-ink">{name}</Text>
              <View className="rounded-full px-2.5 py-[5px]" style={{ backgroundColor: l.bg }}>
                <Text className="font-sans-bold text-[11.5px]" style={{ color: l.fg }}>
                  {l.t}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </Animated.View>
    </View>
  );
}

const STAT_BG = ['bg-lime', 'bg-peach', 'bg-sky', 'bg-lavender'];

function Hours() {
  const rota = useRota();
  const now = useNow(60_000);
  const { extra } = usePayRates();
  const [range, setRange] = useState(0);
  const [barSel, setBarSel] = useState<number | null>(null);
  const p = useCountUp(range);

  const sep = monthStats(rota, 8);
  const aug = monthStats(rota, 7);
  const jul = monthStats(rota, 6);
  const ow = owedDays(rota);
  const monthHrs = (m: number) => (MONTHS.includes(m) && rota[m] ? monthStats(rota, m).hrs : ({ 3: 168, 4: 180, 5: 168 } as Record<number, number>)[m] ?? 0);

  const sepMap = rota[8] ?? {};
  const weeks = [[1, 6], [7, 13], [14, 20], [21, 27], [28, 30]].map(([a, b]) => {
    let h = 0;
    for (let d = a; d <= b; d++) h += SHIFT[sepMap[d] ?? 'O'].hrs ?? 0;
    return { l: `${a}–${b}`, v: h };
  });
  const yearVals = [156, 168, 180, 168, 180, 168, 168, 180, 168, monthHrs(6), monthHrs(7), sep.hrs];
  const yearLabels = ['O', 'N', 'D', 'J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S'];
  const series =
    range === 0 ? weeks : range === 1 ? [{ l: 'Jul', v: monthHrs(6) }, { l: 'Aug', v: monthHrs(7) }, { l: 'Sep', v: sep.hrs }] : yearVals.map((v, i) => ({ l: yearLabels[i], v }));
  const smax = Math.max(...series.map((x) => x.v)) * 1.05 || 1;
  const bs = barSel == null ? series.length - 1 : Math.min(barSel, series.length - 1);

  const hrs3 = monthHrs(6) + monthHrs(7) + sep.hrs;
  const hrsY = yearVals.reduce((a, b) => a + b, 0);
  let workedThisYear = 0;
  for (const [m, d] of HOLIDAYS) if (isPast(m, d, now) && holidayStatus(rota, m, d) === 'worked') workedThisYear++;
  const sg = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v);
  const cnt = (n: number) => Math.round(n * p);

  const stats: [number, string, string][] =
    range === 0
      ? [
          [sep.hrs, 'Hours', `${sg(sep.hrs - aug.hrs)}h`],
          [sep.night, 'Night hrs', sg(sep.night - aug.night)],
          [sep.holidaysWorked.length, 'Holidays worked', `+${pula(sep.holidaysWorked.length * extra).replace('.00', '')}`],
          [ow.left, 'Days owed', `${ow.earned} earned`],
        ]
      : range === 1
        ? [
            [hrs3, 'Hours', `avg ${Math.round(hrs3 / 3)}`],
            [jul.night + aug.night + sep.night, 'Night hrs', '3 months'],
            [jul.holidaysWorked.length + sep.holidaysWorked.length, 'Holidays worked', 'Jul–Sep'],
            [jul.leave + aug.leave + sep.leave, 'Leave days', 'all types'],
          ]
        : [
            [hrsY, 'Hours', `avg ${Math.round(hrsY / 12)}`],
            [Math.round(hrsY * 0.45), 'Night hrs', '~45%'],
            [workedThisYear, 'Holidays worked', `+${pula(workedThisYear * extra).replace('.00', '')}`],
            [ow.earned, 'Days earned', `${ow.taken} taken`],
          ];

  const mixTotal = sep.count.D + sep.count.N + sep.leave || 1;
  const mix = (
    [
      ['Day', sep.count.D, '#FFC53D', '#141414'],
      ['Night', sep.count.N, '#FF6B4A', '#FFFFFF'],
      ['Leave', sep.leave, '#9B87F5', '#FFFFFF'],
    ] as const
  ).filter((x) => x[1]);

  const b2b = backToBackNights(rota, now);
  const after = b2b ? new Date(YEAR, b2b.m, b2b.d + 2) : null;

  return (
    <View className="gap-2.5">
      <Segmented options={['Month', '3 months', 'Year']} index={range} onChange={(i) => { setRange(i); setBarSel(null); }} />

      <Grid
        items={stats}
        cols={2}
        gap={10}
        render={([v, l, delta], i) => (
          <Animated.View entering={enterUp(500, 50 + i * 50)} className={`h-[124px] justify-between rounded-[28px] px-4 py-[15px] ${STAT_BG[i]}`}>
            <View className="flex-row items-center justify-between gap-1.5">
              <Text className="shrink font-sans-bold text-[12.5px] text-ink" numberOfLines={1}>
                {l}
              </Text>
              <View className="rounded-full bg-ink px-2 py-[3px]">
                <Text className="font-sans-bold text-[11px] text-white" numberOfLines={1}>
                  {delta}
                </Text>
              </View>
            </View>
            <Text className="font-display text-[40px] leading-[40px] tracking-[-2.2px] text-ink tabular-nums" adjustsFontSizeToFit numberOfLines={1}>
              {cnt(v).toLocaleString('en-US')}
            </Text>
          </Animated.View>
        )}
      />

      <View className="rounded-[30px] bg-white p-[18px]">
        <View className="mb-2.5 flex-row justify-between">
          <Text className="font-sans-bold text-[13px] text-ink">{range === 0 ? 'Hours by week · Sep' : range === 1 ? 'Hours by month' : 'Last 12 months'}</Text>
          <View className="rounded-full bg-lemon px-[9px] py-[3px]">
            <Text className="font-sans-bold text-xs text-ink">
              {series[bs].l} · {series[bs].v}h
            </Text>
          </View>
        </View>
        <View className="h-[150px] flex-row items-end" style={{ gap: range === 2 ? 5 : 10 }}>
          {series.map((x, i) => (
            <PressableScale key={`${range}-${i}`} haptic={false} onPress={() => setBarSel(i)} accessibilityLabel={`${x.l}: ${x.v} hours`} className="h-full flex-1 items-center justify-end gap-1.5">
              <Bar height={(x.v / smax) * 124 + 4} replayKey={range} style={{ backgroundColor: i === bs ? '#141414' : '#EAE5DC', borderRadius: range === 2 ? 8 : 16 }} />
              <Text className="font-sans-bold text-[10.5px]" style={{ color: i === bs ? '#141414' : '#A39E94' }} numberOfLines={1}>
                {x.l}
              </Text>
            </PressableScale>
          ))}
        </View>
      </View>

      <View className="gap-1.5 rounded-[30px] bg-butter px-5 py-[18px]">
        <Text className="font-sans-bold text-xs tracking-[1px] text-ink">KEY INSIGHT</Text>
        <Text className="font-display text-2xl leading-[26px] tracking-[-0.8px] text-ink">
          {range === 0
            ? sep.holidaysWorked.length
              ? `You worked Botswana Day — ${pula(extra)} extra this month.`
              : 'A standard month — no holidays worked.'
            : range === 1
              ? `Averaging ${Math.round(hrs3 / 3)} hours a month.`
              : `${hrsY.toLocaleString('en-US')} hours of care this year.`}
        </Text>
        <Text className="font-sans text-[13px] text-[#5E5237]">
          {range === 0
            ? `${sep.hrs} hours across ${sep.shifts} shifts, plus ${sep.count.AL} days of annual leave.`
            : range === 1
              ? 'Steady, and within your contracted range.'
              : 'Every one of them counted. Be proud of that.'}
        </Text>
      </View>

      <View className="gap-3 rounded-[30px] bg-white p-[18px]">
        <Text className="font-sans-bold text-[13px] text-ink">September mix</Text>
        <View className="h-10 flex-row gap-1">
          {mix.map(([name, n, fill, ink]) => (
            <View key={name} className="items-center justify-center overflow-hidden rounded-xl" style={{ flex: n, backgroundColor: fill }}>
              <Text className="font-sans-bold text-xs" style={{ color: ink }}>
                {Math.round((n / mixTotal) * 100)}%
              </Text>
            </View>
          ))}
        </View>
        <View className="flex-row flex-wrap gap-3">
          {mix.map(([name, n, fill]) => (
            <View key={name} className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: fill }} />
              <Text className="font-sans-bold text-[12.5px] text-ink">
                {name} · {n}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="gap-1.5 rounded-[30px] bg-coral px-5 py-[18px]">
        <Text className="font-sans-bold text-xs tracking-[1px] text-white">REST RADAR</Text>
        <Text className="font-display text-2xl leading-[26px] tracking-[-0.8px] text-white">
          {b2b ? `Two nights in a row, ${fmtShort(b2b.m, b2b.d)}.` : 'No back-to-back nights ahead.'}
        </Text>
        <Text className="font-sans text-[13px] text-white">
          {after ? `Protect your sleep on ${fmtShort(after.getMonth(), after.getDate())}.` : 'Your next three weeks look balanced.'}
        </Text>
      </View>
    </View>
  );
}
