import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { CircleButton } from '@/components/ui/buttons';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { DISMISS_MS, EASE_IN_OUT, enterPop, flashOut, enterRise } from '@/lib/motion';
import { MONTH_NAMES, daysIn, monthWeeks } from '@/lib/calendar';
import { MONTHS, ROTA_SHEET_CYCLE, ROTA_SHEET_NAMES, scannedMonth } from '@/lib/demo-data';
import { HOLIDAYS, holidayName } from '@/lib/holidays';
import { pula } from '@/lib/money';
import { SHIFT, type ShiftCode } from '@/lib/shifts';
import { usePayRates, useShiftActions } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

type Phase = 'aim' | 'read' | 'review';

const letter = (k: ShiftCode) => (k === 'D' ? 'D' : k === 'N' ? 'N' : k === 'AL' ? 'AL' : k === 'OD' ? 'L' : k === 'SL' ? 'S' : '—');
const ME_ROW = 2;
// System faces for the "paper" look — RN needs a concrete family name per platform.
const SERIF = { fontFamily: Platform.select({ android: 'serif', default: 'Georgia' }) };
const MONO = { fontFamily: Platform.select({ android: 'monospace', default: 'Courier New' }) };

export default function ScanScreen() {
  const params = useLocalSearchParams<{ month?: string; target?: string }>();
  const m = Number(params.month ?? 9);
  const forSetup = params.target === 'setup';
  const map = scannedMonth(m);
  const nDays = daysIn(m);

  const { extra } = usePayRates();
  const { addScannedMonth } = useShiftActions();
  const { fillSetupDraft, showRotaMonth, stopBookingLeave, celebrate, showToast } = useUiActions();

  const [phase, setPhase] = useState<Phase>('aim');
  const [step, setStep] = useState(0);
  const [flash, setFlash] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => timers.current.splice(0).forEach(clearTimeout);
  useEffect(() => clear, []);

  const shoot = () => {
    clear();
    setFlash(true);
    setPhase('read');
    setStep(0);
    timers.current.push(
      setTimeout(() => {
        setFlash(false);
        setStep(1);
      }, 700),
      setTimeout(() => setStep(2), 1400),
      setTimeout(() => setStep(3), 2100),
      setTimeout(() => setPhase('review'), 2600),
    );
  };

  const shifts = Object.values(map).filter((k) => SHIFT[k].work).length;

  const apply = () => {
    if (forSetup) {
      // Fill once the scanner is out of the way, so the calendar's cascade is seen.
      router.back();
      setTimeout(() => {
        fillSetupDraft(map);
        showToast(`${MONTH_NAMES[m]} filled from your photo`);
      }, DISMISS_MS);
      return;
    }
    addScannedMonth(m, map);
    showRotaMonth(MONTHS.indexOf(m), { m, d: 1 });
    stopBookingLeave();
    router.dismissTo('/rota');
    celebrate();
    showToast(`${MONTH_NAMES[m]} added · ${shifts} shifts`, 400);
  };

  const steps = ['Finding your name', `Reading ${nDays} days`, 'Checking Botswana holidays'];
  const chips = [
    { t: `${shifts} shifts · ${shifts * 12}h`, bg: '#FFE9A8' },
    ...HOLIDAYS.filter(([hm]) => hm === m).map(([, d, n]) => {
      const k = map[d] ?? 'O';
      return { t: `${n} · ${SHIFT[k].work ? `+${pula(extra)}` : k === 'O' ? '+1 day owed' : 'leave'}`, bg: '#75AADB' };
    }),
  ];

  return (
    <View className="flex-1 bg-night">
      <StatusBar style="light" />
      <View className="flex-row items-center justify-between px-[18px] pt-safe-offset-2">
        <CircleButton icon="x" label="Close scanner" onPress={() => router.back()} className="bg-white/12" iconColor="#FFFFFF" />
        <Text className="font-sans-bold text-sm text-white">{phase === 'review' ? 'Review' : 'Scan rota'}</Text>
        <View className="w-11" />
      </View>

      <View className="relative mx-[22px] mt-[22px] h-[420px] items-center justify-center overflow-hidden rounded-[30px] bg-[#2A2724]">
        <PaperRota m={m} map={map} highlight={phase === 'review' || (phase === 'read' && step >= 1)} />
        <Corners />
        {phase === 'read' && <ScanLine />}
        {flash && <Animated.View pointerEvents="none" className="absolute inset-0 bg-white" style={flashOut} />}
      </View>

      {phase === 'aim' && (
        <View className="flex-1 items-center justify-center gap-4 pb-safe-offset-6">
          <Text className="font-sans text-sm text-smoke">Fit the whole sheet inside the corners</Text>
          <PressableScale onPress={shoot} pressScale={0.88} accessibilityLabel="Take photo" className="h-[78px] w-[78px] rounded-full border-4 border-white p-[5px]">
            <View className="flex-1 rounded-full bg-white" />
          </PressableScale>
        </View>
      )}

      {phase === 'read' && (
        <View className="flex-1 gap-2.5 px-[30px] py-6">
          {steps.map((s, i) => {
            const done = step > i + 1 || (step === 3 && i === 2);
            const active = step === i + 1 && !done;
            return (
              <View key={s} className="flex-row items-center gap-3" style={{ opacity: step >= i + 1 ? 1 : 0.35 }}>
                <View className="h-[26px] w-[26px] items-center justify-center rounded-full" style={{ backgroundColor: done ? '#D4F27A' : 'rgba(255,255,255,0.12)' }}>
                  {done && <Icon name="check" size={14} strokeWidth={3.2} />}
                  {active && <ActivityIndicator size="small" colorClassName="accent-white" />}
                </View>
                <Text className="font-sans-bold text-[15px] text-white">{s}</Text>
              </View>
            );
          })}
        </View>
      )}

      {phase === 'review' && (
        <Animated.View entering={enterRise(550, 0, 1.2)} className="absolute inset-x-2 bottom-2 gap-3 rounded-[40px] bg-paper px-[18px] pb-safe-offset-4 pt-5">
          <View className="flex-row items-end justify-between">
            <Text className="font-display text-[32px] leading-[34px] tracking-[-1.6px] text-ink">{MONTH_NAMES[m]}, found.</Text>
            <View className="rounded-full bg-lime px-2.5 py-[5px]">
              <Text className="font-sans-bold text-xs text-ink">98% match</Text>
            </View>
          </View>
          <View className="gap-[3px]">
            {monthWeeks(m).map((week, w) => (
              <View key={w} className="flex-row gap-[3px]">
                {week.map((d, i) => {
                  if (!d) return <View key={i} className="h-[30px] flex-1" />;
                  const t = SHIFT[map[d] ?? 'O'];
                  return (
                    <Animated.View
                      key={i}
                      entering={enterPop(400, 1.6, 100 + d * 20)}
                      className="h-[30px] flex-1 items-center justify-center rounded-lg"
                      style={{ backgroundColor: t.fill }}
                    >
                      <Text className="font-display text-[11px]" style={{ color: t.ink }}>
                        {d}
                      </Text>
                      {holidayName(m, d) && <View className="absolute -right-[3px] -top-[3px] h-[9px] w-[9px] rounded-full border-[1.5px] border-ink bg-sky" />}
                    </Animated.View>
                  );
                })}
              </View>
            ))}
          </View>
          <View className="flex-row flex-wrap gap-1.5">
            {chips.map((c) => (
              <View key={c.t} className="rounded-full px-[11px] py-1.5" style={{ backgroundColor: c.bg }}>
                <Text className="font-sans-bold text-xs text-ink">{c.t}</Text>
              </View>
            ))}
          </View>
          <View className="flex-row gap-2">
            <Pressable onPress={() => setPhase('aim')} className="h-14 flex-1 items-center justify-center rounded-full border-2 border-ink active:opacity-70">
              <Text className="font-sans-bold text-[15px] text-ink">Retake</Text>
            </Pressable>
            <PressableScale onPress={apply} pressScale={0.96} className="h-14 flex-[1.6] items-center justify-center rounded-full bg-ink">
              <Text className="font-sans-bold text-[15px] text-white">Add to my rota</Text>
            </PressableScale>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

function PaperRota({ m, map, highlight }: { m: number; map: Record<number, ShiftCode>; highlight: boolean }) {
  const n = daysIn(m);
  return (
    <View className="w-[318px] rounded bg-[#FBF8F1] px-2.5 py-3" style={{ transform: [{ rotate: '-2.5deg' }], boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
      <View className="mb-1.5 flex-row justify-between">
        <Text className="text-[10px] font-bold text-[#222]" style={SERIF}>WARD 4 — DUTY ROTA</Text>
        <Text className="text-[10px] font-bold text-[#222]" style={SERIF}>{MONTH_NAMES[m].toUpperCase()} 2026</Text>
      </View>
      {ROTA_SHEET_NAMES.map((name, ri) => (
        <View key={name} className="relative flex-row items-center gap-1 border-b border-[#DDD6C8] py-0.5">
          <Text className="w-[58px] text-[8px] text-[#222]" style={{ ...SERIF, fontWeight: ri === ME_ROW ? '700' : '400' }} numberOfLines={1}>
            {name}
          </Text>
          <View className="flex-1 flex-row">
            {Array.from({ length: 31 }, (_, i) => {
              const d = i + 1;
              let k: ShiftCode | '' = '';
              if (d <= n) k = ri === ME_ROW ? (map[d] ?? 'O') : ROTA_SHEET_CYCLE[(d + ri * 2 + m) % 8];
              return (
                <Text key={i} className="flex-1 text-center text-[6.5px]" style={{ ...MONO, color: k === 'N' ? '#B8321A' : '#222' }}>
                  {k ? letter(k) : ''}
                </Text>
              );
            })}
          </View>
          {ri === ME_ROW && highlight && (
            <Animated.View entering={enterPop(400, 1.5)} className="absolute -inset-x-1 -inset-y-0.5 rounded border-2 border-sun bg-sun/20" />
          )}
        </View>
      ))}
      <Text className="mt-1.5 text-[7px] text-[#777]" style={SERIF}>D = 07:00–19:00 · N = 19:00–07:00 · AL = annual leave · — = off · Signed: Sister Kgosi</Text>
    </View>
  );
}

function Corners() {
  return (
    <>
      <View className="absolute left-[18px] top-[18px] h-[34px] w-[34px] rounded-tl-[10px] border-l-4 border-t-4 border-lime" />
      <View className="absolute right-[18px] top-[18px] h-[34px] w-[34px] rounded-tr-[10px] border-r-4 border-t-4 border-lime" />
      <View className="absolute bottom-[18px] left-[18px] h-[34px] w-[34px] rounded-bl-[10px] border-b-4 border-l-4 border-lime" />
      <View className="absolute bottom-[18px] right-[18px] h-[34px] w-[34px] rounded-br-[10px] border-b-4 border-r-4 border-lime" />
    </>
  );
}

function ScanLine() {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    // Reference `cbScan 2.2s ease-in-out infinite`: down and back up, 1.1s each way.
    y.set(withRepeat(withTiming(416, { duration: 1100, easing: EASE_IN_OUT }), -1, true));
  }, [y, reduced]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View
      className="absolute inset-x-3 top-0 h-1 rounded bg-lime"
      style={[{ boxShadow: '0 0 24px 6px rgba(212,242,122,0.6)' }, style]}
    />
  );
}
