import { router } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PaintDay } from '@/components/paint-day';
import { NameField, SalaryCard, WardPicker } from '@/components/profile-fields';
import { StepDots } from '@/components/step-dots';
import { OutlineButton, PrimaryButton, CircleButton } from '@/components/ui/buttons';
import { Grid } from '@/components/ui/grid';
import { Icon } from '@/components/ui/icon';
import { Pop } from '@/components/ui/pop';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useCountUp } from '@/hooks/use-count-up';
import { DOW_LETTER, monthWeeks } from '@/lib/calendar';
import { SEPTEMBER_DEMO } from '@/lib/demo-data';
import { holidayName } from '@/lib/holidays';
import { enterPop, enterRise, enterSlideR, enterUp } from '@/lib/motion';
import { pula } from '@/lib/money';
import { monthStats } from '@/lib/rota';
import { ALL_CODES, SHIFT, type ShiftCode } from '@/lib/shifts';
import { repeatPainted } from '@/lib/pattern';
import { useNurseName, usePayRates, useShiftActions } from '@/store/shift-store';
import { useSetupDraft, useSetupFillId, useSetupPattern, useUiActions } from '@/store/ui-store';

const SEPT = 8;

export default function Setup() {
  const [step, setStep] = useState(1);
  const name = useNurseName();
  const draft = useSetupDraft();
  const setupPattern = useSetupPattern();
  const { finishOnboarding, exploreDemo } = useShiftActions();
  const { showToast, celebrate } = useUiActions();
  const { extra } = usePayRates();

  const shifts = Object.values(draft).filter((k) => SHIFT[k].work).length;
  const holWorked = Object.keys(draft).filter((d) => SHIFT[draft[+d]].work && holidayName(SEPT, +d)).length;

  const finish = () => {
    finishOnboarding(draft, setupPattern);
    router.replace('/home');
    celebrate();
    showToast(`Rota saved · welcome, ${name || 'there'}`, 500);
  };

  const next = () => (step === 3 ? finish() : setStep(step + 1));
  const back = () => (step > 1 ? setStep(step - 1) : router.back());

  return (
    <View className="flex-1 bg-paper">
      <View className="flex-row items-center justify-between px-[18px] pt-safe-offset-2">
        <CircleButton icon="chevL" label="Back" onPress={back} />
        <StepDots step={step} total={3} />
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
        {step === 2 && <StepPaint />}
        {step === 3 && <StepDone />}
      </ScrollView>

      <View className="gap-2.5 px-[18px] pb-safe-offset-2 pt-2.5">
        {step === 2 && (
          <Text className="text-center font-sans-bold text-[13.5px] text-ink">
            {shifts ? `${shifts} shifts · ${shifts * 12}h${holWorked ? ` · Botswana Day worked +${pula(extra)}` : ''}` : 'Tap days to add shifts'}
          </Text>
        )}
        <PrimaryButton label={step === 1 ? 'Continue' : step === 2 ? 'Save rota' : 'Open my dashboard'} onPress={next} />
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
      <SalaryCard />
    </Animated.View>
  );
}

function StepPaint() {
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
    const r = repeatPainted(draft, SEPT);
    if (!r) return showToast('Paint one full cycle first, off days included');
    fillSetupDraft(r.map, r.pattern);
    showToast(`Repeated your ${r.cycle.length}-day cycle`);
  };

  return (
    <Animated.View entering={enterSlideR()} className="gap-3">
      <View>
        <Text className="font-display text-[38px] leading-[40px] tracking-[-1.9px] text-ink">Add September.</Text>
        <Text className="mt-2 font-sans text-sm text-sub">Scan your paper rota, or pick a colour and tap days. Paint one cycle, then Autofill repeats it.</Text>
      </View>

      <PressableScale
        onPress={() => router.push({ pathname: '/scan', params: { month: String(SEPT), target: 'setup' } })}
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
          {monthWeeks(SEPT).map((week, w) => (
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
                      holiday={!!holidayName(SEPT, d)}
                      label={`September ${d}${k ? `, ${SHIFT[k].name}` : ''}`}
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
          accessibilityLabel="Autofill the rest of September from the days you've painted"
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

function StepDone() {
  const name = useNurseName();
  const draft = useSetupDraft();
  const { salary, extra } = usePayRates();
  const p = useCountUp('done');

  const hasDraft = Object.keys(draft).length > 0;
  const month = hasDraft ? draft : SEPTEMBER_DEMO;
  const stats = monthStats({ [SEPT]: month }, SEPT);
  const pay = salary + stats.holidaysWorked.length * extra;
  const bdCode = month[30];
  const workingBotswanaDay = !!bdCode && SHIFT[bdCode].work;

  const summary = [
    { v: String(Math.round(stats.shifts * p)), l: 'Shifts', bg: 'bg-butter' },
    { v: `${Math.round(stats.hrs * p)}h`, l: 'Hours', bg: 'bg-lime' },
    { v: `P${((pay * p) / 1000).toFixed(1)}k`, l: 'Sept pay', bg: 'bg-lavender' },
  ];

  return (
    <View className="gap-2.5">
      <Animated.View entering={enterPop(700, 1.5)} className="relative h-[250px] overflow-hidden rounded-[32px] bg-mint px-[22px] py-5">
        <Animated.View entering={enterRise(800, 300, 1.3)} className="absolute -right-[18px] bottom-0">
          <Image source={require('@/assets/images/art/nurse-b.png')} accessibilityLabel="Nurse illustration" className="h-[222px] w-[190px]" resizeMode="contain" />
        </Animated.View>
        <View className="self-start rounded-full bg-ink px-3 py-1.5">
          <Text className="font-sans-bold text-[13px] text-lime">Rota saved</Text>
        </View>
        <Text className="absolute bottom-5 left-[22px] font-display text-[44px] leading-[42px] tracking-[-2.4px] text-ink">
          You’re{'\n'}all set,{'\n'}
          {name || 'there'}.
        </Text>
      </Animated.View>

      <View className="flex-row gap-2">
        {summary.map((x, i) => (
          <Animated.View key={x.l} entering={enterUp(600, 200 + i * 80)} className={`h-[104px] flex-1 justify-between rounded-[26px] p-3.5 ${x.bg}`}>
            <Text className="font-sans-bold text-xs text-ink">{x.l}</Text>
            <Text className="font-display text-[26px] tracking-[-1.3px] text-ink tabular-nums">{x.v}</Text>
          </Animated.View>
        ))}
      </View>

      <Animated.View entering={enterUp(600, 400)} className="gap-0.5 rounded-[26px] bg-sky px-[18px] py-3.5">
        <Text className="font-sans-bold text-[15px] text-ink">Botswana Day · Wed 30 Sep</Text>
        <Text className="font-sans text-[12.5px] text-ink">
          {workingBotswanaDay ? `You're working — ${pula(extra)} holiday pay added.` : "You're off — we'll note a day owed."}
        </Text>
      </Animated.View>
    </View>
  );
}
