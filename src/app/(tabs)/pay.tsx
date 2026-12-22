import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ScreenScroll } from '@/components/screen-scroll';
import { Bar } from '@/components/ui/bar';
import { CircleButton } from '@/components/ui/buttons';
import { Grid } from '@/components/ui/grid';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { useCountUp } from '@/hooks/use-count-up';
import { useNow } from '@/hooks/use-now';
import { useRotaNav } from '@/hooks/use-rota-nav';
import { MONTH_NAMES, MONTH_SHORT, YEAR, fmtShort, monthWeeks, todayRef } from '@/lib/calendar';
import { MONTHS, currentRotaMonth } from '@/lib/demo-data';
import { holidayLabel } from '@/lib/holiday-label';
import { HOLIDAYS, holidayName } from '@/lib/holidays';
import { enterUp } from '@/lib/motion';
import { contractHours, monthPay, pula } from '@/lib/money';
import { backToBackNights, holidayStatus, isPast, monthStats, shiftAt, shiftEnd } from '@/lib/rota';
import { SHIFT } from '@/lib/shifts';
import { useLeaveSummary, usePayRates, useRota } from '@/store/shift-store';

/** "+P1,005" — whole-pula amounts lose their ".00". */
const plus = (n: number) => `+${pula(n).replace('.00', '')}`;

export default function PayTab() {
  const [view, setView] = useState(0);
  const [m, setM] = useState(() => currentRotaMonth(Date.now()));
  const now = useNow(60_000);
  return (
    <ScreenScroll>
      <Animated.View entering={enterUp(500)} className="mb-0 flex-row items-end justify-between px-1 pt-1">
        <Text className="font-display text-[44px] leading-[48px] tracking-[-2.4px] text-ink">Pay</Text>
        <Segmented options={['Earnings', 'Hours']} index={view} onChange={setView} height={36} pad={3} ms={450} bounce={1.5} className="mb-1 w-[170px]" textClassName="text-[13px]" />
      </Animated.View>
      <MonthSwitch m={m} setM={setM} />
      {view === 0 ? <Earnings m={m} setM={setM} now={now} /> : <Hours m={m} now={now} />}
    </ScreenScroll>
  );
}

function MonthSwitch({ m, setM }: { m: number; setM: (m: number) => void }) {
  const i = MONTHS.indexOf(m);
  return (
    <Animated.View entering={enterUp(500, 30)} className="flex-row items-center justify-between rounded-full bg-white p-1">
      <CircleButton icon="chevL" label="Previous month" size={38} className="bg-paper" disabled={i === 0} onPress={() => setM(MONTHS[i - 1])} />
      <Text className="font-sans-bold text-[14.5px] text-ink">
        {MONTH_NAMES[m]} {YEAR}
      </Text>
      <CircleButton icon="chevR" label="Next month" size={38} className="bg-paper" disabled={i === MONTHS.length - 1} onPress={() => setM(MONTHS[i + 1])} />
    </Animated.View>
  );
}

function Earnings({ m, setM, now }: { m: number; setM: (m: number) => void; now: number }) {
  const rota = useRota();
  const pay = usePayRates();
  const lv = useLeaveSummary(now);
  const nav = useRotaNav();
  const p = useCountUp(`earnings-${m}`);

  const monthly = pay.basis === 'monthly';
  const known = !!rota[m];
  const st = monthStats(rota, m, now);
  const mp = monthPay(st, pay);
  const today = todayRef(now);
  const current = m === today.m;
  const future = m > today.m;
  // A salary is due whether or not the rota's in; hourly pay needs the hours.
  const shown = known || monthly;

  const trend = MONTHS.map((mm) => ({ m: mm, shown: !!rota[mm] || monthly, ...monthPay(monthStats(rota, mm, now), pay) }));
  const tmax = Math.max(1, ...trend.filter((t) => t.shown).map((t) => t.total));

  let workedThisYear = 0;
  for (const [hm, hd] of HOLIDAYS) if (isPast(hm, hd, now) && holidayStatus(rota, hm, hd) === 'worked') workedThisYear++;
  const upcoming = HOLIDAYS.filter(([hm, hd]) => !isPast(hm, hd, now)).slice(0, 3);

  const rows = [
    monthly
      ? { label: 'Basic salary', meta: `Fixed each month · ${pula(pay.hourly)}/h on ${pay.weeklyHours}h weeks`, amt: pula(pay.salary), fill: 'bg-lavender-deep' }
      : { label: 'Hours on your rota', meta: `${st.shifts} shifts · ${st.hrs}h × ${pula(pay.hourly)}`, amt: pula(mp.base), fill: 'bg-lavender-deep' },
    ...st.holidaysWorked.map((d) => ({
      label: holidayName(m, d) ?? '',
      meta: `On duty ${fmtShort(m, d)} · 12h at ${pay.multiplier}×`,
      amt: plus(pay.extra),
      fill: 'bg-sun',
    })),
  ];

  return (
    <View className="gap-2.5">
      <Animated.View entering={enterUp(600, 50)} className="relative gap-3 overflow-hidden rounded-[34px] bg-lavender px-[22px] py-5">
        <View className="absolute -bottom-[50px] -right-10 h-[170px] w-[170px] rounded-full bg-lavender-deep" />
        <Text className="font-sans-bold text-[13px] text-ink">
          {MONTH_NAMES[m]} pay{future && shown ? ' · projected' : ''}
        </Text>
        <Text className="font-display text-[50px] leading-[54px] tracking-[-2.8px] text-ink tabular-nums" adjustsFontSizeToFit numberOfLines={1}>
          {shown ? pula(mp.total * p) : '—'}
        </Text>
        {!monthly && current && known && (
          <View className="gap-1.5">
            <View className="h-2.5 flex-row overflow-hidden rounded-full bg-white/60">
              <View className="rounded-full bg-ink" style={{ flex: mp.earned }} />
              <View style={{ flex: Math.max(0, mp.total - mp.earned) }} />
            </View>
            <Text className="font-sans-bold text-[12.5px] text-ink">
              {pula(mp.earned)} earned so far · {st.hrsDone}h worked
            </Text>
          </View>
        )}
        <View className="flex-row items-center justify-between gap-2">
          <Text className="shrink font-sans-medium text-[13px] text-ink">
            {!known
              ? monthly
                ? 'Basic salary · holiday pay shows once the rota’s in'
                : 'Add this month’s rota to see your pay'
              : monthly
                ? `Basic ${pula(pay.salary)}${st.holidaysWorked.length ? ` + ${st.holidaysWorked.length} holiday` : ''}`
                : `${st.hrs}h${mp.holiday ? ' + holiday pay' : ''}`}
          </Text>
          <View className="rounded-full bg-ink px-[11px] py-1.5">
            <Text className="font-sans-bold text-xs text-white">{pula(pay.hourly)}/h</Text>
          </View>
        </View>
      </Animated.View>

      {!known && (
        <PressableScale onPress={() => nav.showDay(m, 1)} pressScale={0.97} className="h-[52px] items-center justify-center rounded-full border-2 border-dashed border-ink bg-white">
          <Text className="font-sans-bold text-sm text-ink">Add {MONTH_NAMES[m]}’s rota</Text>
        </PressableScale>
      )}

      {shown && (
        <Animated.View entering={enterUp(600, 100)} className="gap-3 rounded-[30px] bg-white p-[18px]">
          <Text className="font-sans-bold text-[13px] text-ink">Breakdown</Text>
          {mp.total > 0 && (
            <View className="h-[22px] flex-row gap-[3px] overflow-hidden rounded-full">
              <View className="rounded-md bg-lavender-deep" style={{ flex: mp.base }} />
              {mp.holiday > 0 && <View className="rounded-md bg-sun" style={{ flex: mp.holiday }} />}
            </View>
          )}
          {rows.map((r) => (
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
            <Text className="font-display text-2xl tracking-[-0.7px] text-ink">{pula(mp.total)}</Text>
          </View>
          <Text className="font-sans text-[11.5px] text-muted">Before tax and deductions.</Text>
        </Animated.View>
      )}

      <Animated.View entering={enterUp(600, 150)} className="rounded-[30px] bg-white p-[18px]">
        <View className="mb-2 flex-row justify-between">
          <Text className="font-sans-bold text-[13px] text-ink">Pay by month</Text>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-[3px] bg-sun" />
            <Text className="font-sans-bold text-[11.5px] text-ink">Holiday pay</Text>
          </View>
        </View>
        <View className="h-[180px] flex-row items-end gap-2">
          {trend.map((v) => {
            const on = v.m === m;
            const ink = on ? '#141414' : '#A39E94';
            return (
              <PressableScale
                key={v.m}
                haptic={false}
                onPress={() => setM(v.m)}
                accessibilityLabel={`${MONTH_NAMES[v.m]}: ${v.shown ? pula(v.total) : 'no rota yet'}`}
                accessibilityState={{ selected: on }}
                className="h-full flex-1 items-center justify-end gap-1"
              >
                <Text className="font-sans-bold text-[10px]" style={{ color: ink }} numberOfLines={1}>
                  {v.shown ? `P${(v.total / 1000).toFixed(1)}k` : '—'}
                </Text>
                {v.shown ? (
                  <View className="w-full">
                    {v.holiday > 0 && (
                      <Bar
                        height={(v.holiday / tmax) * 110}
                        style={{ backgroundColor: '#FFC53D', borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, marginBottom: 4 }}
                      />
                    )}
                    <Bar
                      height={(v.base / tmax) * 110 + 4}
                      style={{ backgroundColor: on ? '#141414' : '#EAE5DC', borderRadius: 10, borderTopLeftRadius: v.holiday ? 3 : 10, borderTopRightRadius: v.holiday ? 3 : 10 }}
                    />
                  </View>
                ) : (
                  <View className="h-6 w-full rounded-[10px] border-2 border-dashed border-line" />
                )}
                <Text className="font-sans-bold text-xs" style={{ color: ink }}>
                  {MONTH_SHORT[v.m]}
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
              {pula(workedThisYear * pay.extra)}
            </Text>
            <Text className="font-sans text-[11.5px] text-ink">{workedThisYear} worked</Text>
          </View>
          <PressableScale pressScale={0.97} onPress={() => router.navigate('/leave')} className="flex-1 gap-0.5 rounded-[22px] bg-lime px-3.5 py-3">
            <Text className="font-sans-bold text-[11.5px] text-[#3F4A1C]">Days off owed</Text>
            <Text className="font-display text-[22px] tracking-[-0.6px] text-ink">{lv.owed.now} left</Text>
            <Text className="font-sans text-[11.5px] text-ink">
              {lv.owed.earned} earned · {lv.owed.taken} used
            </Text>
          </PressableScale>
        </View>
        {upcoming.map(([hm, hd, name]) => {
          const l = holidayLabel(rota, hm, hd, pay.extra, now);
          return (
            <PressableScale key={`${hm}-${hd}`} pressScale={0.97} onPress={() => nav.showDay(hm, hd)} className="flex-row items-center gap-3 rounded-[20px] bg-white/55 py-2 pl-2 pr-3">
              <View className="h-11 w-11 items-center justify-center rounded-[14px] bg-ink">
                <Text className="font-display text-[17px] leading-[18px] text-white">{hd}</Text>
                <Text className="font-sans-bold text-[9px] text-white">{MONTH_SHORT[hm].toUpperCase()}</Text>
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

type Point = { l: string; v: number; done: number };

function Hours({ m, now }: { m: number; now: number }) {
  const rota = useRota();
  const pay = usePayRates();
  const [range, setRange] = useState(0);
  const [barSel, setBarSel] = useState<number | null>(null);
  const p = useCountUp(`${range}-${m}`);

  const known = !!rota[m];
  const st = monthStats(rota, m, now);
  const all = MONTHS.map((mm) => ({ m: mm, st: monthStats(rota, mm, now) }));
  const sum = (f: (x: (typeof all)[number]['st']) => number) => all.reduce((a, x) => a + f(x.st), 0);
  const filled = all.filter((x) => rota[x.m] && x.st.shifts).length || 1;

  const weeks: Point[] = monthWeeks(m).map((w) => {
    const days = w.filter((d): d is number => d !== null);
    let v = 0;
    let done = 0;
    for (const d of days) {
      const t = SHIFT[shiftAt(rota, m, d)];
      if (!t.work) continue;
      v += t.hrs ?? 0;
      if (shiftEnd(m, d, t) <= now) done += t.hrs ?? 0;
    }
    return { l: days.length > 1 ? `${days[0]}–${days.at(-1)}` : `${days[0]}`, v, done };
  });
  const months: Point[] = all.map((x) => ({ l: MONTH_SHORT[x.m], v: x.st.hrs, done: x.st.hrsDone }));
  const series = range === 0 ? weeks : months;
  const smax = Math.max(...series.map((x) => x.v)) * 1.05 || 1;
  const bs = barSel == null ? (range === 0 ? Math.max(0, weeks.findLastIndex((x) => x.done > 0)) : MONTHS.indexOf(m)) : Math.min(barSel, series.length - 1);
  const sel = series[bs];

  const cnt = (n: number) => Math.round(n * p);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '0%');

  const stats: [number, string, string][] =
    range === 0
      ? [
          [st.hrsDone, 'Worked', `of ${st.hrs}h`],
          [st.hrs - st.hrsDone, 'To work', `${st.shifts - st.shiftsDone} shifts`],
          [st.night, 'Night hrs', pct(st.night, st.hrs)],
          [st.holidayHrs, 'Holiday hrs', plus(st.holidayHrs * pay.extraPerHour)],
        ]
      : [
          [sum((s) => s.hrsDone), 'Worked', 'Jul–Dec'],
          [sum((s) => s.hrs - s.hrsDone), 'To work', `${sum((s) => s.shifts - s.shiftsDone)} shifts`],
          [sum((s) => s.night), 'Night hrs', pct(sum((s) => s.night), sum((s) => s.hrs))],
          [sum((s) => s.holidayHrs), 'Holiday hrs', plus(sum((s) => s.holidayHrs) * pay.extraPerHour)],
        ];

  const contract = contractHours(pay.weeklyHours);
  const over = Math.round(st.hrs - contract);
  const n = st.holidaysWorked.length;
  const insight =
    range === 1
      ? {
          title: `Averaging ${Math.round(sum((s) => s.hrs) / filled)} hours a month.`,
          sub: `${sum((s) => s.hrsDone)}h worked since July, ${sum((s) => s.holidaysWorked.length)} of them holiday shifts.`,
        }
      : !known
        ? { title: `No rota for ${MONTH_NAMES[m]} yet.`, sub: 'Scan or paint it on the Rota tab to see your hours.' }
        : {
            title: n
              ? `${n} holiday shift${n > 1 ? 's' : ''} — ${plus(n * pay.extra)} extra.`
              : pay.basis === 'monthly'
                ? over > 0
                  ? `${over}h over your contract this month.`
                  : over < 0
                    ? `${-over}h under your contract this month.`
                    : 'Right on your contract hours.'
                : `${pula(monthPay(st, pay).total)} for ${st.hrs} hours.`,
            sub: `${st.hrsDone}h worked so far of ${st.hrs}h on the rota${pay.basis === 'monthly' ? ` · ${Math.round(contract)}h contract` : ''}.`,
          };

  const mixTotal = st.count.D + st.count.N + st.leave || 1;
  const mix = (
    [
      ['Day', st.count.D, '#FFC53D', '#141414'],
      ['Night', st.count.N, '#FF6B4A', '#FFFFFF'],
      ['Leave', st.leave, '#9B87F5', '#FFFFFF'],
    ] as const
  ).filter((x) => x[1]);

  const b2b = backToBackNights(rota, now);
  const after = b2b ? new Date(YEAR, b2b.m, b2b.d + 2) : null;

  return (
    <View className="gap-2.5">
      <Segmented options={['Month', 'Jul – Dec']} index={range} onChange={(i) => { setRange(i); setBarSel(null); }} />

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
              {cnt(v).toLocaleString('en-US')}h
            </Text>
          </Animated.View>
        )}
      />

      <View className="rounded-[30px] bg-white p-[18px]">
        <View className="mb-2.5 flex-row items-center justify-between gap-2">
          <Text className="font-sans-bold text-[13px] text-ink">{range === 0 ? `By week · ${MONTH_SHORT[m]}` : 'By month'}</Text>
          <View className="shrink rounded-full bg-lemon px-[9px] py-[3px]">
            <Text className="font-sans-bold text-xs text-ink" numberOfLines={1}>
              {sel.l} · {sel.done}h worked{sel.v > sel.done ? ` of ${sel.v}h` : ''}
            </Text>
          </View>
        </View>
        <View className="h-[150px] flex-row items-end gap-2.5">
          {series.map((x, i) => {
            const on = i === bs;
            const todo = x.v - x.done;
            return (
              <PressableScale
                key={`${range}-${m}-${i}`}
                haptic={false}
                onPress={() => setBarSel(i)}
                accessibilityLabel={`${x.l}: ${x.done} of ${x.v} hours worked`}
                className="h-full flex-1 items-center justify-end gap-1.5"
              >
                <View className="w-full">
                  {todo > 0 && (
                    <Bar
                      height={(todo / smax) * 124}
                      replayKey={`${range}-${m}`}
                      style={{ backgroundColor: on ? '#C4B8FF' : '#EAE5DC', borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, marginBottom: 3 }}
                    />
                  )}
                  <Bar
                    height={(x.done / smax) * 124 + 4}
                    replayKey={`${range}-${m}`}
                    style={{ backgroundColor: on ? '#141414' : '#A39E94', borderRadius: 14, borderTopLeftRadius: todo > 0 ? 4 : 14, borderTopRightRadius: todo > 0 ? 4 : 14 }}
                  />
                </View>
                <Text className="font-sans-bold text-[10.5px]" style={{ color: on ? '#141414' : '#A39E94' }} numberOfLines={1}>
                  {x.l}
                </Text>
              </PressableScale>
            );
          })}
        </View>
        <View className="mt-2.5 flex-row gap-3">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-[3px] bg-ink" />
            <Text className="font-sans-bold text-[11.5px] text-ink">Worked</Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-[3px] bg-lavender-deep" />
            <Text className="font-sans-bold text-[11.5px] text-ink">Still on the rota</Text>
          </View>
        </View>
      </View>

      <View className="gap-1.5 rounded-[30px] bg-butter px-5 py-[18px]">
        <Text className="font-sans-bold text-xs tracking-[1px] text-ink">KEY INSIGHT</Text>
        <Text className="font-display text-2xl leading-[26px] tracking-[-0.8px] text-ink">{insight.title}</Text>
        <Text className="font-sans text-[13px] text-[#5E5237]">{insight.sub}</Text>
      </View>

      {range === 0 && mix.length > 0 && (
        <View className="gap-3 rounded-[30px] bg-white p-[18px]">
          <Text className="font-sans-bold text-[13px] text-ink">{MONTH_NAMES[m]} mix</Text>
          <View className="h-10 flex-row gap-1">
            {mix.map(([name, c, fill, ink]) => (
              <View key={name} className="items-center justify-center overflow-hidden rounded-xl" style={{ flex: c, backgroundColor: fill }}>
                <Text className="font-sans-bold text-xs" style={{ color: ink }}>
                  {Math.round((c / mixTotal) * 100)}%
                </Text>
              </View>
            ))}
          </View>
          <View className="flex-row flex-wrap gap-3">
            {mix.map(([name, c, fill]) => (
              <View key={name} className="flex-row items-center gap-1.5">
                <View className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: fill }} />
                <Text className="font-sans-bold text-[12.5px] text-ink">
                  {name} · {c}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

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
