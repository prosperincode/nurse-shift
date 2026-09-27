import { router } from 'expo-router';
import { Image, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CrewAvatar } from '@/components/crew-avatar';
import { HolidayTag } from '@/components/holiday-tag';
import { ScreenScroll } from '@/components/screen-scroll';
import { CircleButton } from '@/components/ui/buttons';
import { Grid } from '@/components/ui/grid';
import { Icon } from '@/components/ui/icon';
import { Pop } from '@/components/ui/pop';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Toggle } from '@/components/ui/toggle';
import { WhoIsOnLine } from '@/components/who-is-on';
import { useClearPattern } from '@/hooks/use-clear-pattern';
import { useNow } from '@/hooks/use-now';
import { DOW_LETTER, MONTH_NAMES, dayKey, daysIn, fmtLong, monthWeeks, todayRef } from '@/lib/calendar';
import { crewRota, overlapAt, type Crew } from '@/lib/crew';
import { MONTHS, type Rota } from '@/lib/demo-data';
import { css, enterPop, enterRise, enterUp } from '@/lib/motion';
import { holidayName } from '@/lib/holidays';
import { pula } from '@/lib/money';
import { patternLabel } from '@/lib/pattern';
import { annualLeaveLeft, monthStats, owedDays, shiftAt } from '@/lib/rota';
import { ANNUAL_LEAVE_DAYS, LEAVE_CODES, SHIFT, type ShiftCode } from '@/lib/shifts';
import { useCrew, useCrews, usePattern, usePayRates, useRota, useShiftActions, useWard } from '@/store/shift-store';
import { useCompare, useLeaveMode, useLeaveType, useRotaLens, useRotaMonthIdx, useRotaSel, useRotaSelTick, useUiActions } from '@/store/ui-store';

export default function RotaTab() {
  const mine = useRota();
  const crew = useCrew(useRotaLens());
  const idx = useRotaMonthIdx();
  const leaveMode = useLeaveMode();
  const { showRotaMonth, toggleLeaveMode } = useUiActions();

  const rota = crew ? crewRota(crew) : mine;
  const m = MONTHS[idx];
  const map = rota[m];
  const st = monthStats(rota, m);
  const setMonth = (i: number) => {
    if (i < 0 || i >= MONTHS.length) return;
    showRotaMonth(i, { m: MONTHS[i], d: MONTHS[i] === 8 ? 27 : 1 });
  };
  const scan = () => router.push({ pathname: '/scan', params: { month: String(map ? 9 : m) } });

  return (
    <ScreenScroll>
      <Animated.View entering={enterUp(500)} className="flex-row items-end justify-between px-1 pt-1">
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-[13px] text-muted" numberOfLines={1}>
            {crew ? `${crew.name}’s rota` : map ? `${st.shifts} shifts · ${st.hrs}h${st.holidaysWorked.length ? ` · ${st.holidaysWorked.length} holiday worked` : ''}` : '2026'}
          </Text>
          <Text className="font-display text-[40px] leading-[44px] tracking-[-2.2px] text-ink" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {MONTH_NAMES[m]}
          </Text>
        </View>
        <View className="flex-row gap-1.5 pb-1">
          {!crew && <CircleButton icon="camera" label="Scan a paper rota" dark size={42} iconColor="#D4F27A" onPress={scan} />}
          <CircleButton icon="chevL" label="Previous month" size={42} disabled={idx === 0} onPress={() => setMonth(idx - 1)} />
          <CircleButton icon="chevR" label="Next month" size={42} disabled={idx === MONTHS.length - 1} onPress={() => setMonth(idx + 1)} />
        </View>
      </Animated.View>

      <LensStrip current={crew} />

      {crew ? (
        !map ? (
          <CrewEmptyMonth crew={crew} m={m} />
        ) : (
          <View className="gap-3">
            <CrewBar crew={crew} m={m} />
            <MonthGrid m={m} rota={rota} crew={crew} />
            <Legend rota={rota} m={m} />
            <SelectedDay crew={crew} />
          </View>
        )
      ) : !map ? (
        <EmptyMonth m={m} onScan={scan} />
      ) : (
        <View className="gap-3">
          <PressableScale
            onPress={toggleLeaveMode}
            pressScale={0.96}
            className="h-[46px] items-center justify-center rounded-full border-2 border-dashed border-ink"
            style={{ backgroundColor: leaveMode ? '#141414' : '#FFFFFF' }}
          >
            <Text className="font-sans-bold text-sm" style={{ color: leaveMode ? '#FFFFFF' : '#141414' }}>
              {leaveMode ? 'Done booking leave' : '+ Book leave or owed day'}
            </Text>
          </PressableScale>
          {leaveMode && <LeavePanel />}
          <PatternBar m={m} />
          <MonthGrid m={m} rota={rota} />
          <Legend rota={rota} m={m} />
          <SelectedDay />
        </View>
      )}
    </ScreenScroll>
  );
}

function EmptyMonth({ m, onScan }: { m: number; onScan: () => void }) {
  const { startBlankMonth } = useShiftActions();
  const { showToast } = useUiActions();
  return (
    <Animated.View entering={enterUp(500, 50)} className="relative min-h-[440px] gap-2.5 overflow-hidden rounded-[34px] bg-peach p-[22px]">
      <View className="absolute -bottom-[60px] -right-[60px] h-[280px] w-[280px] rounded-full bg-peach-deep" />
      <Animated.View entering={enterRise(800, 150, 1.3)} className="absolute -right-2.5 bottom-0">
        <Image source={require('@/assets/images/art/nurse-b.png')} accessibilityLabel="Nurse illustration" className="h-[268px] w-[230px]" resizeMode="contain" />
      </Animated.View>
      <View className="self-start rounded-full bg-ink px-3 py-1.5">
        <Text className="font-sans-bold text-xs text-white">NOT IN YET</Text>
      </View>
      <Text className="font-display text-[38px] leading-[38px] tracking-[-1.9px] text-ink">
        {MONTH_NAMES[m]}’s rota{'\n'}isn’t here yet.
      </Text>
      <Text className="max-w-[220px] font-sans text-sm leading-5 text-ink">
        Got the paper copy from your ward? Snap it and we’ll fill the whole month in.
      </Text>
      <View className="mt-auto max-w-[190px] gap-2">
        <PressableScale onPress={onScan} className="h-[54px] flex-row items-center justify-center gap-2 rounded-full bg-ink" style={{ boxShadow: '0 0 0 6px rgba(212,242,122,0.45)' }}>
          <Icon name="camera" size={18} strokeWidth={2.2} color="#D4F27A" />
          <Text className="font-sans-bold text-[14.5px] text-white">Scan rota</Text>
        </PressableScale>
        <PressableScale
          onPress={() => {
            startBlankMonth(m);
            showToast(`Blank ${MONTH_NAMES[m]} ready — tap a day`);
          }}
          className="h-[50px] items-center justify-center rounded-full bg-white"
        >
          <Text className="font-sans-bold text-sm text-ink">Paint it myself</Text>
        </PressableScale>
        <PressableScale
          onPress={() => router.push({ pathname: '/pattern', params: { month: String(m) } })}
          className="h-[50px] flex-row items-center justify-center gap-2 rounded-full bg-white"
        >
          <Icon name="repeat" size={16} strokeWidth={2.4} />
          <Text className="font-sans-bold text-sm text-ink">Repeating pattern</Text>
        </PressableScale>
      </View>
    </Animated.View>
  );
}

function LeavePanel() {
  const rota = useRota();
  const leaveType = useLeaveType();
  const { chooseLeaveType } = useUiActions();
  return (
    <Animated.View entering={enterPop(450, 1.4)} className="gap-2.5 rounded-[26px] bg-white p-3.5">
      <View className="flex-row flex-wrap gap-1.5">
        {LEAVE_CODES.map((k) => {
          const t = SHIFT[k];
          const on = k === leaveType;
          return (
            <PressableScale
              key={k}
              onPress={() => chooseLeaveType(k)}
              accessibilityState={{ selected: on }}
              className="h-9 justify-center rounded-full px-3"
              raise={{ y: on ? -2 : 0 }}
              style={{ backgroundColor: t.fill, boxShadow: on ? '0 0 0 2px #FFFFFF, 0 0 0 4px #141414' : undefined }}
            >
              <Text className="font-sans-bold text-[12.5px]" style={{ color: t.ink }}>
                {t.name}
              </Text>
            </PressableScale>
          );
        })}
      </View>
      <Text className="font-sans text-[12.5px] text-sub">
        Annual {annualLeaveLeft(rota)} of {ANNUAL_LEAVE_DAYS} left · Owed days {owedDays(rota).left} · Tap days to add, tap again to clear
      </Text>
    </Animated.View>
  );
}

function PatternBar({ m }: { m: number }) {
  const pattern = usePattern();
  const clearPattern = useClearPattern();
  const edit = () => router.push({ pathname: '/pattern', params: { month: String(m) } });

  if (!pattern)
    return (
      <PressableScale onPress={edit} pressScale={0.97} className="h-11 flex-row items-center gap-2.5 self-start rounded-full bg-white pl-1.5 pr-4">
        <View className="h-8 w-8 items-center justify-center rounded-full bg-paper">
          <Icon name="repeat" size={15} strokeWidth={2.4} />
        </View>
        <Text className="font-sans-bold text-[13px] text-ink">Set a repeating pattern</Text>
      </PressableScale>
    );

  return (
    <Animated.View entering={enterPop(450, 1.4)} className="h-12 flex-row items-center gap-2.5 rounded-full bg-white px-1.5">
      <View className="h-9 w-9 items-center justify-center rounded-full bg-coral">
        <Icon name="repeat" size={16} strokeWidth={2.4} color="#FFFFFF" />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-[13.5px] text-ink" numberOfLines={1}>
          {patternLabel(pattern.cycle)}
        </Text>
        <Text className="font-sans text-[11px] text-muted" numberOfLines={1}>
          Repeats every month
        </Text>
      </View>
      <PressableScale onPress={() => clearPattern()} className="h-9 justify-center rounded-full px-3">
        <Text className="font-sans-bold text-[13px] text-sub">Clear</Text>
      </PressableScale>
      <PressableScale onPress={edit} className="h-9 justify-center rounded-full bg-ink px-3.5">
        <Text className="font-sans-bold text-[13px] text-white">Edit</Text>
      </PressableScale>
    </Animated.View>
  );
}

function MonthGrid({ m, rota, crew }: { m: number; rota: Rota; crew?: Crew }) {
  const mine = useRota();
  const compare = useCompare() && !!crew;
  const sel = useRotaSel();
  const leaveMode = useLeaveMode();
  const leaveType = useLeaveType();
  const now = useNow(60_000);
  const today = todayRef(now);
  const { setDay, resetDay } = useShiftActions();
  const { selectRotaDay, showToast } = useUiActions();
  // Re-keying the rows on a new pattern replays the month's cascade, so the refill is visible.
  const pattern = usePattern();
  const p = crew ? crew.pattern : pattern;
  const fill = `${crew?.id ?? 'me'}.${p ? `${p.start.m}.${p.start.d}.${p.cycle.join('')}` : ''}`;

  const tap = (d: number, k: ShiftCode) => {
    if (leaveMode && !crew) {
      const owed = owedDays(rota).left;
      if (k === leaveType) resetDay(m, d);
      else {
        if (leaveType === 'OD' && owed <= 0) return showToast('No owed days left to book');
        setDay(m, d, leaveType);
        if (leaveType === 'OD') showToast(`Owed day booked · ${owed - 1} left`);
      }
    }
    selectRotaDay({ m, d });
  };

  return (
    <View className="gap-[5px]">
      <View className="flex-row gap-[5px] px-0.5">
        {DOW_LETTER.map((d, i) => (
          <Text key={i} className="flex-1 text-center font-sans-bold text-[11px] text-muted">
            {d}
          </Text>
        ))}
      </View>
      {monthWeeks(m).map((week, w) => (
        <View key={`${m}-${w}-${fill}`} className="flex-row gap-[5px]">
          {week.map((d, i) => {
            if (!d) return <View key={i} className="aspect-square flex-1" />;
            const k = shiftAt(rota, m, d);
            const t = SHIFT[k];
            const selected = sel.m === m && sel.d === d;
            const isToday = today.m === m && today.d === d;
            const hol = !!holidayName(m, d);
            const apart = compare && overlapAt(mine, rota, m, d) === 'apart';
            return (
              <Animated.View key={i} entering={enterUp(400, d * 12)} className="aspect-square flex-1">
                {/* The entrance animates opacity too, so the compare fade lives on its own view. */}
                <Animated.View className="flex-1" style={{ opacity: apart ? 0.25 : 1, transitionProperty: 'opacity', transitionDuration: 300, transitionTimingFunction: css.ease }}>
                  <Pop trigger={k} className="flex-1">
                    <PressableScale
                      onPress={() => tap(d, k)}
                      pressScale={0.9}
                      raise={{ scale: selected ? 1.06 : 1 }}
                      accessibilityLabel={`${crew ? `${crew.name}, ` : ''}${fmtLong(m, d)}, ${t.name}${hol ? ', public holiday' : ''}${apart ? ', not with you' : ''}`}
                      accessibilityState={{ selected }}
                      className="flex-1 items-center justify-center rounded-[15px]"
                      style={{
                        backgroundColor: t.fill,
                        boxShadow: selected ? '0 0 0 2.5px #F5F2EC, 0 0 0 5px #141414' : undefined,
                        transitionProperty: 'backgroundColor',
                        transitionDuration: 300,
                        transitionTimingFunction: css.ease,
                      }}
                    >
                      <Text className="font-display text-[17px] leading-[19px]" style={{ color: t.ink }}>
                        {d}
                      </Text>
                      <Text className="mt-0.5 font-sans-bold text-[8px]" style={{ color: t.ink }} numberOfLines={1}>
                        {k === 'O' ? '' : t.short}
                      </Text>
                      {isToday && <View className="absolute right-[5px] top-[5px] h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.ink }} />}
                      {hol && <HolidayTag ring="#F5F2EC" />}
                    </PressableScale>
                  </Pop>
                </Animated.View>
              </Animated.View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function Legend({ rota, m }: { rota: Rota; m: number }) {
  const st = monthStats(rota, m);
  const codes = (['D', 'N', ...LEAVE_CODES] as ShiftCode[]).filter((k) => st.count[k]);
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {codes.map((k) => (
        <View key={k} className="rounded-full px-[11px] py-1.5" style={{ backgroundColor: SHIFT[k].fill }}>
          <Text className="font-sans-bold text-xs" style={{ color: SHIFT[k].ink }}>
            {SHIFT[k].short} ×{st.count[k]}
          </Text>
        </View>
      ))}
    </View>
  );
}

const QUICK: { k: ShiftCode | 'L'; label: string }[] = [
  { k: 'D', label: 'Day' },
  { k: 'N', label: 'Night' },
  { k: 'O', label: 'Off' },
  { k: 'L', label: 'Leave…' },
];

function SelectedDay({ crew }: { crew?: Crew }) {
  const mine = useRota();
  const rota = crew ? crewRota(crew) : mine;
  const sel = useRotaSel();
  const tick = useRotaSelTick();
  const ward = useWard();
  const { extra } = usePayRates();
  const { setDay, setCrewDay } = useShiftActions();
  const { selectRotaDay, showToast } = useUiActions();

  const k = shiftAt(rota, sel.m, sel.d);
  const t = SHIFT[k];
  const myK = shiftAt(mine, sel.m, sel.d);
  const hol = holidayName(sel.m, sel.d);
  const key = dayKey(sel.m, sel.d);
  const right = crew ? '' : t.work ? (hol ? `+${pula(extra)}` : '12h') : k === 'O' && hol ? '+1 owed' : '';
  const sub = crew
    ? `${crew.name} · you’re ${myK === 'X' ? 'not in yet' : SHIFT[myK].work ? `on ${SHIFT[myK].name.toLowerCase()}s` : SHIFT[myK].leave ? 'on leave' : 'off'}`
    : t.work
      ? `${t.name} · ${ward} · 12h`
      : k === 'O'
        ? hol
          ? 'Off on a holiday'
          : 'Rest day'
        : 'Leave';
  const quick = crew ? QUICK.filter((q) => q.k !== 'L') : QUICK;

  return (
    <Pop trigger={tick} ms={400} bounce={1.25}>
      <View className="gap-3.5 rounded-[30px] bg-ink p-[18px]">
        <Text className="font-sans-medium text-[13px] text-smoke">{fmtLong(sel.m, sel.d)}</Text>
        {hol && (
          <View className="self-start rounded-full bg-sky px-[11px] py-[5px]">
            <Text className="font-sans-bold text-xs text-ink">{hol} · public holiday</Text>
          </View>
        )}
        <View className="flex-row items-end justify-between gap-2.5">
          <View className="min-w-0 shrink">
            <Text className="font-display text-3xl leading-8 tracking-[-1.2px] text-white">{t.work ? t.time : t.name}</Text>
            <Text className="mt-[5px] font-sans text-[13px] text-smoke">{sub}</Text>
          </View>
          {!!right && <Text className="font-display text-[26px] tracking-[-0.8px] text-lime">{right}</Text>}
        </View>
        {!crew && <WhoIsOnLine m={sel.m} d={sel.d} mine={k} dark />}
        <Grid
          items={quick}
          cols={quick.length}
          gap={6}
          render={({ k: q, label }) => {
            const on = q === 'L' ? !!t.leave : q === k;
            const fill = q === 'L' ? '#9B87F5' : q === 'O' ? '#2A2A2A' : SHIFT[q].fill;
            const ink = q === 'L' ? '#FFFFFF' : q === 'O' ? '#BDBDBD' : SHIFT[q].ink;
            return (
              <PressableScale
                pressScale={0.88}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  if (q === 'L') return router.push({ pathname: '/edit-day', params: { day: key } });
                  if (q === k) return;
                  selectRotaDay(sel);
                  if (crew) {
                    setCrewDay(crew.id, sel.m, sel.d, q);
                    return showToast(`${crew.name} · ${SHIFT[q].name}`);
                  }
                  setDay(sel.m, sel.d, q);
                  showToast(`${SHIFT[q].name} saved${hol ? (SHIFT[q].work ? ` · +${pula(extra)} holiday pay` : ' · 1 day owed') : ''}`);
                }}
                className="h-11 items-center justify-center rounded-[14px]"
                style={{ backgroundColor: fill, boxShadow: on ? '0 0 0 2px #141414, 0 0 0 4px #FFFFFF' : undefined }}
              >
                <Text className="font-sans-bold text-[12.5px]" style={{ color: ink }}>
                  {label}
                </Text>
              </PressableScale>
            );
          }}
        />
      </View>
    </Pop>
  );
}

/** Whose rota the grid shows: the nurse's, or anyone they follow. */
function LensStrip({ current }: { current?: Crew }) {
  const crews = useCrews();
  const { viewRotaOf } = useUiActions();
  const chip = (on: boolean) => ({ backgroundColor: on ? '#141414' : '#FFFFFF' });

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 grow-0" contentContainerClassName="gap-1.5 px-4 py-1">
      <PressableScale onPress={() => viewRotaOf(null)} accessibilityState={{ selected: !current }} className="h-10 justify-center rounded-full px-4" style={chip(!current)}>
        <Text className="font-sans-bold text-[13px]" style={{ color: current ? '#141414' : '#FFFFFF' }}>
          Me
        </Text>
      </PressableScale>
      {crews.map((c) => {
        const on = c.id === current?.id;
        return (
          <PressableScale
            key={c.id}
            onPress={() => viewRotaOf(c.id)}
            accessibilityLabel={`${c.name}’s rota`}
            accessibilityState={{ selected: on }}
            className="h-10 flex-row items-center gap-2 rounded-full pl-1.5 pr-3.5"
            style={chip(on)}
          >
            <CrewAvatar crew={c} size={28} />
            <Text className="font-sans-bold text-[13px]" style={{ color: on ? '#FFFFFF' : '#141414' }} numberOfLines={1}>
              {c.name}
            </Text>
          </PressableScale>
        );
      })}
      <PressableScale
        onPress={() => router.push(crews.length ? '/crew' : '/crews')}
        accessibilityLabel="Follow a team or person"
        className="h-10 flex-row items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-line px-3.5"
      >
        <Icon name="plus" size={14} strokeWidth={2.8} />
        {!crews.length && <Text className="font-sans-bold text-[13px] text-ink">Follow a team</Text>}
      </PressableScale>
    </ScrollView>
  );
}

function CrewBar({ crew, m }: { crew: Crew; m: number }) {
  const mine = useRota();
  const compare = useCompare();
  const { toggleCompare } = useUiActions();
  const theirs = crewRota(crew);

  let together = 0;
  let bothOff = 0;
  for (let d = 1; d <= daysIn(m); d++) {
    const o = overlapAt(mine, theirs, m, d);
    if (o === 'together') together++;
    else if (o === 'both-off') bothOff++;
  }

  return (
    <Animated.View entering={enterPop(450, 1.4)} className="gap-2.5 rounded-[26px] bg-white p-2.5">
      <View className="flex-row items-center gap-2.5">
        <CrewAvatar crew={crew} size={40} />
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-[14px] text-ink" numberOfLines={1}>
            {crew.name}
          </Text>
          <Text className="font-sans text-[11.5px] text-muted" numberOfLines={1}>
            {crew.pattern ? patternLabel(crew.pattern.cycle) : 'Day by day · tap a day to set it'}
          </Text>
        </View>
        <PressableScale onPress={() => router.push({ pathname: '/crew', params: { id: crew.id } })} className="h-9 justify-center rounded-full bg-ink px-3.5">
          <Text className="font-sans-bold text-[13px] text-white">Edit</Text>
        </PressableScale>
      </View>
      <View className="flex-row items-center gap-3 rounded-[18px] bg-paper py-2 pl-3 pr-2">
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-[13px] text-ink">Compare with me</Text>
          <Text className="font-sans text-[11.5px] text-sub" numberOfLines={1}>
            {together} shifts together · {bothOff} days both off
          </Text>
        </View>
        <Toggle value={compare} onChange={toggleCompare} label="Compare with my rota" />
      </View>
    </Animated.View>
  );
}

function CrewEmptyMonth({ crew, m }: { crew: Crew; m: number }) {
  const { startCrewMonth } = useShiftActions();
  const { showToast } = useUiActions();
  return (
    <Animated.View entering={enterUp(500, 50)} className="gap-3 rounded-[34px] bg-white p-[22px]">
      <CrewAvatar crew={crew} size={52} />
      <Text className="font-display text-[30px] leading-[32px] tracking-[-1.4px] text-ink">
        No {MONTH_NAMES[m]} rota{'\n'}for {crew.name} yet.
      </Text>
      <Text className="font-sans text-sm leading-5 text-sub">Tap their shifts in day by day, or give them a repeating pattern that fills every month.</Text>
      <View className="flex-row gap-2">
        <PressableScale
          onPress={() => {
            startCrewMonth(crew.id, m);
            showToast(`Blank ${MONTH_NAMES[m]} ready — tap a day`);
          }}
          className="h-[50px] flex-1 items-center justify-center rounded-full bg-ink"
        >
          <Text className="font-sans-bold text-sm text-white">Tap days in</Text>
        </PressableScale>
        <PressableScale
          onPress={() => router.push({ pathname: '/crew', params: { id: crew.id } })}
          className="h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-paper"
        >
          <Icon name="repeat" size={16} strokeWidth={2.4} />
          <Text className="font-sans-bold text-sm text-ink">Pattern</Text>
        </PressableScale>
      </View>
    </Animated.View>
  );
}
