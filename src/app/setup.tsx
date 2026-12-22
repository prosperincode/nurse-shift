import { router } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { LeaveRules } from '@/components/leave-rules';
import { NumberField } from '@/components/number-field';
import { PaintDay } from '@/components/paint-day';
import { HolidayPayCard, NameField, PayCard, WardPicker } from '@/components/profile-fields';
import { StepDots } from '@/components/step-dots';
import { OutlineButton, PrimaryButton, CircleButton } from '@/components/ui/buttons';
import { Grid } from '@/components/ui/grid';
import { Icon } from '@/components/ui/icon';
import { Pop } from '@/components/ui/pop';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useCountUp } from '@/hooks/use-count-up';
import { DOW_LETTER, MONTH_NAMES, MONTH_SHORT, fmtShort, monthWeeks, todayRef } from '@/lib/calendar';
import { currentRotaMonth } from '@/lib/demo-data';
import { HOLIDAYS, holidayName } from '@/lib/holidays';
import { ANNUAL_ACCRUAL } from '@/lib/leave';
import { enterPop, enterRise, enterSlideR, enterUp } from '@/lib/motion';
import { monthPay, pula } from '@/lib/money';
import { monthStats } from '@/lib/rota';
import { ALL_CODES, SHIFT, type ShiftCode } from '@/lib/shifts';
import { repeatPainted } from '@/lib/pattern';
import { useNurseName, usePayRates, useShiftActions } from '@/store/shift-store';
import { useSetupDraft, useSetupFillId, useSetupPattern, useUiActions } from '@/store/ui-store';

const STEPS = 4;

export default function Setup() {
  const [step, setStep] = useState(1);
  // The month painted here: this one, or the nearest the app tracks.
  const [m] = useState(() => currentRotaMonth(Date.now()));
  const [annual, setAnnual] = useState(0);
  const [owed, setOwed] = useState(0);
  const name = useNurseName();
  const draft = useSetupDraft();
  const setupPattern = useSetupPattern();
  const { finishOnboarding, exploreDemo } = useShiftActions();
  const { showToast, celebrate } = useUiActions();
  const { extra } = usePayRates();

  const shifts = Object.values(draft).filter((k) => SHIFT[k].work).length;
  const holWorked = Object.keys(draft).filter((d) => SHIFT[draft[+d]].work && holidayName(m, +d)).length;

  const finish = () => {
    // The balances were read today, so leave and credits from tomorrow on adjust them.
    finishOnboarding({ m, month: draft, pattern: setupPattern, balances: { annual, owed, asOf: todayRef(Date.now()) } });
    router.replace('/home');
    celebrate();
    showToast(`Rota saved · welcome, ${name || 'there'}`, 500);
  };

  const next = () => (step === STEPS ? finish() : setStep(step + 1));
  const back = () => (step > 1 ? setStep(step - 1) : router.back());

  return (
    <View className="flex-1 bg-paper">
      <View className="flex-row items-center justify-between px-[18px] pt-safe-offset-2">
        <CircleButton icon="chevL" label="Back" onPress={back} />
        <StepDots step={step} total={STEPS} />
        <PressableScale
          onPress={() => {
            exploreDemo();
            router.replace('/home');
          }}
          className="h-11 justify-center rounded-full bg-white px-4"
        >
          <Text className="font-sans-bold text-sm text-ink">Skip</Text>
        </PressableScale>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-[18px] pb-6 pt-[22px]" keyboardShouldPersistTaps="handled">
        {step === 1 && <StepProfile />}
        {step === 2 && <StepPaint m={m} />}
        {step === 3 && <StepLeave annual={annual} owed={owed} setAnnual={setAnnual} setOwed={setOwed} />}
        {step === 4 && <StepDone m={m} />}
      </ScrollView>

      <View className="gap-2.5 px-[18px] pb-safe-offset-2 pt-2.5">
        {step === 2 && (
          <Text className="text-center font-sans-bold text-[13.5px] text-ink">
            {shifts ? `${shifts} shifts · ${shifts * 12}h${holWorked ? ` · ${holWorked} holiday +${pula(holWorked * extra)}` : ''}` : 'Tap days to add shifts'}
          </Text>
        )}
        <PrimaryButton label={step === 2 ? 'Save rota' : step === STEPS ? 'Open my dashboard' : 'Continue'} onPress={next} />
      </View>
    </View>
  );
}

function StepProfile() {
  return (
    <Animated.View entering={enterSlideR()} className="gap-3">
      <Text className="mb-1.5 font-display text-[40px] leading-[40px] tracking-[-2px] text-ink">
        Dumela.{'\n'}Who’s working?
      </Text>
      <NameField />
      <WardPicker />
      <PayCard />
      <HolidayPayCard />
    </Animated.View>
  );
}

function StepPaint({ m }: { m: number }) {
  const [brush, setBrush] = useState<ShiftCode>('D');
  const draft = useSetupDraft();
  const fillId = useSetupFillId();
  const { paintSetupDay, clearSetupDraft, fillSetupDraft, showToast } = useUiActions();
  // Reference: a scan fill ripples in (.45s, 22ms/day); a single tap pops just that day (.4s).
  const [tap, setTap] = useState<{ d: number; n: number; fillId: number } | null>(null);
  const tapActive = tap?.fillId === fillId;
  const paint = (d: number) => {
    paintSetupDay(d, brush);
    setTap((p) => ({ d, n: (p?.n ?? 0) + 1, fillId }));
  };
  const autofill = () => {
    const r = repeatPainted(draft, m);
    if (!r) return showToast('Paint one full cycle first, off days included');
    fillSetupDraft(r.map, r.pattern);
    showToast(`Repeated your ${r.cycle.length}-day cycle`);
  };

  return (
    <Animated.View entering={enterSlideR()} className="gap-3">
      <View>
        <Text className="font-display text-[38px] leading-[40px] tracking-[-1.9px] text-ink">Add {MONTH_NAMES[m]}.</Text>
        <Text className="mt-2 font-sans text-sm text-sub">Scan your paper rota, or pick a colour and tap days. Paint one cycle, then Autofill repeats it.</Text>
      </View>

      <PressableScale
        onPress={() => router.push({ pathname: '/scan', params: { month: String(m), target: 'setup' } })}
        pressScale={0.97}
        className="h-16 flex-row items-center gap-3 rounded-3xl bg-ink pl-5 pr-2.5"
      >
        <View className="flex-1">
          <Text className="font-sans-bold text-[15.5px] text-white">Scan paper rota</Text>
          <Text className="font-sans text-xs text-smoke">Takes about 5 seconds</Text>
        </View>
        <View className="h-11 w-11 items-center justify-center rounded-full bg-lime">
          <Icon name="camera" size={20} strokeWidth={2.2} />
        </View>
      </PressableScale>

      <Grid
        items={ALL_CODES}
        cols={5}
        gap={6}
        render={(k) => {
          const t = SHIFT[k];
          const on = k === brush;
          return (
            <PressableScale
              onPress={() => setBrush(k)}
              accessibilityLabel={`Brush ${t.name}`}
              accessibilityState={{ selected: on }}
              className="h-11 items-center justify-center rounded-[14px]"
              raise={{ y: on ? -3 : 0 }}
              style={{ backgroundColor: t.fill, boxShadow: on ? '0 0 0 2.5px #F5F2EC, 0 0 0 5px #141414' : undefined }}
            >
              <Text className="font-sans-bold text-[11px]" style={{ color: t.ink }}>
                {t.short}
              </Text>
            </PressableScale>
          );
        }}
      />

      <View className="rounded-[28px] bg-white px-2.5 py-3">
        <View className="mb-1.5 flex-row gap-1">
          {DOW_LETTER.map((d, i) => (
            <Text key={i} className="flex-1 text-center font-sans-bold text-[11px] text-muted">
              {d}
            </Text>
          ))}
        </View>
        <View className="gap-1">
          {monthWeeks(m).map((week, w) => (
            <View key={w} className="flex-row gap-1">
              {week.map((d, i) => {
                if (!d) return <View key={i} className="aspect-square flex-1" />;
                const k = draft[d];
                const tapped = tapActive && tap.d === d;
                const pop = tapped ? `t${tap.n}` : !tapActive && fillId && k ? `f${fillId}` : null;
                return (
                  <Pop key={i} trigger={pop} ms={tapped ? 400 : 450} delay={tapped ? 0 : d * 22} className="aspect-square flex-1">
                    <PaintDay
                      d={d}
                      code={k}
                      holiday={!!holidayName(m, d)}
                      label={`${MONTH_NAMES[m]} ${d}${k ? `, ${SHIFT[k].name}` : ''}`}
                      onPress={() => paint(d)}
                    />
                  </Pop>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <View className="flex-row gap-2">
        <PressableScale
          onPress={autofill}
          pressScale={0.96}
          accessibilityLabel={`Autofill the rest of ${MONTH_NAMES[m]} from the days you've painted`}
          className="h-[46px] flex-1 flex-row items-center justify-center gap-2 rounded-full bg-ink"
        >
          <Icon name="repeat" size={16} strokeWidth={2.4} color="#D4F27A" />
          <Text className="font-sans-bold text-base text-white">Autofill</Text>
        </PressableScale>
        <OutlineButton label="Clear month" onPress={clearSetupDraft} className="h-[46px] flex-1" />
      </View>
    </Animated.View>
  );
}

type LeaveProps = { annual: number; owed: number; setAnnual: (v: number) => void; setOwed: (v: number) => void };

function StepLeave({ annual, owed, setAnnual, setOwed }: LeaveProps) {
  return (
    <Animated.View entering={enterSlideR()} className="gap-3">
      <View>
        <Text className="font-display text-[38px] leading-[40px] tracking-[-1.9px] text-ink">Your leave{'\n'}so far.</Text>
        <Text className="mt-2 font-sans text-sm text-sub">
          Copy these off your latest payslip. From then on we add {ANNUAL_ACCRUAL} days every month and count the leave on your rota.
        </Text>
      </View>
      <NumberField label="Annual leave days left" value={annual} step={1} min={-60} max={365} decimals={1} onChange={setAnnual} />
      <NumberField label="Owed days (holidays you were off)" value={owed} step={1} min={-30} max={60} decimals={0} onChange={setOwed} />
      <LeaveRules />
    </Animated.View>
  );
}

function StepDone({ m }: { m: number }) {
  const name = useNurseName();
  const draft = useSetupDraft();
  const pay = usePayRates();
  const p = useCountUp('done');

  const hasDraft = Object.keys(draft).length > 0;
  const stats = monthStats({ [m]: draft }, m);
  const total = monthPay(stats, pay).total;
  const holiday = HOLIDAYS.find(([hm]) => hm === m);
  const holidayCode = holiday ? draft[holiday[1]] : undefined;

  const summary = [
    { v: String(Math.round(stats.shifts * p)), l: 'Shifts', bg: 'bg-butter' },
    { v: `${Math.round(stats.hrs * p)}h`, l: 'Hours', bg: 'bg-lime' },
    { v: `P${((total * p) / 1000).toFixed(1)}k`, l: `${MONTH_SHORT[m]} pay`, bg: 'bg-lavender' },
  ];

  return (
    <View className="gap-2.5">
      <Animated.View entering={enterPop(700, 1.5)} className="relative h-[250px] overflow-hidden rounded-[32px] bg-mint px-[22px] py-5">
        <Animated.View entering={enterRise(800, 300, 1.3)} className="absolute -right-[18px] bottom-0">
          <Image source={require('@/assets/images/art/nurse-b.png')} accessibilityLabel="Nurse illustration" className="h-[222px] w-[190px]" resizeMode="contain" />
        </Animated.View>
        <View className="self-start rounded-full bg-ink px-3 py-1.5">
          <Text className="font-sans-bold text-[13px] text-lime">{hasDraft ? 'Rota saved' : 'Profile saved'}</Text>
        </View>
        <Text className="absolute bottom-5 left-[22px] font-display text-[44px] leading-[42px] tracking-[-2.4px] text-ink">
          You’re{'\n'}all set,{'\n'}
          {name || 'there'}.
        </Text>
      </Animated.View>

      {hasDraft ? (
        <View className="flex-row gap-2">
          {summary.map((x, i) => (
            <Animated.View key={x.l} entering={enterUp(600, 200 + i * 80)} className={`h-[104px] flex-1 justify-between rounded-[26px] p-3.5 ${x.bg}`}>
              <Text className="font-sans-bold text-xs text-ink">{x.l}</Text>
              <Text className="font-display text-[24px] tracking-[-1.3px] text-ink tabular-nums" adjustsFontSizeToFit numberOfLines={1}>
                {x.v}
              </Text>
            </Animated.View>
          ))}
        </View>
      ) : (
        <Animated.View entering={enterUp(600, 200)} className="rounded-[26px] bg-white px-[18px] py-3.5">
          <Text className="font-sans text-[13px] text-ink">No shifts yet — add {MONTH_NAMES[m]} any time from the Rota tab, by scan, by tapping days, or with a repeating pattern.</Text>
        </Animated.View>
      )}

      {holiday && hasDraft && (
        <Animated.View entering={enterUp(600, 400)} className="gap-0.5 rounded-[26px] bg-sky px-[18px] py-3.5">
          <Text className="font-sans-bold text-[15px] text-ink">
            {holiday[2]} · {fmtShort(m, holiday[1])}
          </Text>
          <Text className="font-sans text-[12.5px] text-ink">
            {holidayCode && SHIFT[holidayCode].work
              ? `You're on duty — those 12 hours add ${pula(pay.extra)}.`
              : holidayCode && SHIFT[holidayCode].leave
                ? "You're on leave — it isn't taken from your balance."
                : "You're off — once it's passed, you get a day back."}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}
