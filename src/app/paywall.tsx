import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Confetti } from '@/components/confetti';
import { CircleButton } from '@/components/ui/buttons';
import { Grid } from '@/components/ui/grid';
import { Icon, type IconName } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { enterPop, enterRise, enterUp } from '@/lib/motion';
import { useNurseName, useShiftActions } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

const PLANS = [
  { id: 'monthly', name: 'Monthly', sub: 'Cancel anytime', price: 'P59.99', per: 'per month', badge: '' },
  { id: 'annual', name: 'Annual', sub: 'Just P41.67 a month', price: 'P499.99', per: 'per year', badge: 'Save 30%' },
  { id: 'team', name: 'Ward team', sub: 'Up to 10 nurses', price: 'P999.99', per: 'per year', badge: '' },
];

const FEATURES: { t: string; icon: IconName; bg: string; fg: string }[] = [
  { t: 'Unlimited rota scans', icon: 'camera', bg: '#141414', fg: '#FFFFFF' },
  { t: 'Leave & owed-day planner', icon: 'plane', bg: '#FFFFFF', fg: '#141414' },
  { t: 'Holiday pay history', icon: 'chart', bg: '#FFFFFF', fg: '#141414' },
  { t: 'Calendar sync', icon: 'cal', bg: '#75AADB', fg: '#141414' },
];

type Phase = 'idle' | 'loading' | 'done';

export default function Paywall() {
  const name = useNurseName();
  const { startPlusTrial } = useShiftActions();
  const { celebrate, showToast } = useUiActions();
  const [plan, setPlan] = useState('annual');
  const [phase, setPhase] = useState<Phase>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const selected = PLANS.find((p) => p.id === plan)!;

  const buy = () => {
    if (phase !== 'idle') return;
    setPhase('loading');
    timer.current = setTimeout(() => {
      startPlusTrial();
      setPhase('done');
      celebrate();
    }, 1300);
  };

  const close = () => {
    router.back();
    if (phase === 'done') showToast('Plus unlocked', 400);
  };

  return (
    <View className="flex-1 bg-lemon">
    <ScrollView className="flex-1 bg-lemon" contentContainerClassName="grow gap-2.5 px-4 pb-safe-offset-6 pt-safe-offset-2">
      <View className="flex-row items-center justify-between px-1">
        <Text className="font-display text-[22px] tracking-[-0.9px] text-ink">ShiftMate Plus</Text>
        <CircleButton icon="x" label="Close" dark onPress={close} />
      </View>

      {phase !== 'done' ? (
        <View className="gap-2.5">
          <View className="relative h-[190px] overflow-hidden rounded-[32px] bg-coral px-5 py-[18px]">
            <View className="absolute -bottom-[60px] -right-[30px] h-[220px] w-[220px] rounded-full bg-coral-soft" />
            <Animated.View entering={enterRise(800, 100, 1.3)} className="absolute -right-1.5 bottom-0">
              <Image source={require('@/assets/images/art/nurse-b.png')} accessibilityLabel="Nurse illustration" className="h-[198px] w-[170px]" resizeMode="contain" />
            </Animated.View>
            <Text className="max-w-[190px] font-display text-[40px] leading-[38px] tracking-[-2.2px] text-white">Take control of every shift.</Text>
          </View>

          <Grid
            items={FEATURES}
            cols={2}
            gap={8}
            render={(f, i) => (
              <Animated.View entering={enterUp(500, 150 + i * 60)} className="h-[88px] justify-between rounded-3xl p-3.5" style={{ backgroundColor: f.bg }}>
                <Icon name={f.icon} size={20} strokeWidth={2.2} color={f.fg} />
                <Text className="font-sans-bold text-[13.5px] leading-4" style={{ color: f.fg }}>
                  {f.t}
                </Text>
              </Animated.View>
            )}
          />

          <View className="gap-1.5">
            {PLANS.map((p) => {
              const on = p.id === plan;
              const fg = on ? '#FFFFFF' : '#141414';
              return (
                <PressableScale
                  key={p.id}
                  onPress={() => setPlan(p.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  className="flex-row items-center gap-3 rounded-[26px] px-[18px] py-[15px]"
                  raise={{ scale: on ? 1.02 : 1, ms: 350, bounce: 1.4 }}
                  style={{ backgroundColor: on ? '#141414' : 'rgba(255,255,255,0.7)' }}
                >
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-2">
                      <Text className="font-sans-bold text-base" style={{ color: fg }}>
                        {p.name}
                      </Text>
                      {!!p.badge && (
                        <View className="rounded-full bg-lime px-2 py-[3px]">
                          <Text className="font-sans-bold text-[10.5px] text-ink">{p.badge}</Text>
                        </View>
                      )}
                    </View>
                    <Text className="font-sans text-[12.5px] opacity-75" style={{ color: fg }}>
                      {p.sub}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="font-display text-[21px] tracking-[-0.6px]" style={{ color: fg }}>
                      {p.price}
                    </Text>
                    <Text className="font-sans text-[11.5px] opacity-75" style={{ color: fg }}>
                      {p.per}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>

          <PressableScale onPress={buy} pressScale={0.96} accessibilityState={{ busy: phase === 'loading' }} className="h-[62px] flex-row items-center justify-center gap-2.5 rounded-full bg-ink">
            {phase === 'loading' && <ActivityIndicator colorClassName="accent-white" />}
            <Text className="font-sans-bold text-[17px] text-white">{phase === 'loading' ? 'Starting trial…' : 'Start 7-day free trial'}</Text>
          </PressableScale>
          <Text className="px-2.5 text-center font-sans text-xs leading-[17px] text-[#4A4225]">
            Then {selected.price} {selected.per}, auto-renews unless cancelled.
          </Text>
        </View>
      ) : (
        <View className="flex-1 justify-end gap-3 pb-2.5">
          <Animated.View entering={enterPop(700, 1.5)} className="ml-1 h-[110px] w-[110px] items-center justify-center rounded-full bg-ink">
            <Icon name="check" size={54} strokeWidth={3} color="#FFE27A" />
          </Animated.View>
          <Animated.Text entering={enterUp(500, 200)} className="mx-1 mt-2.5 font-display text-[52px] leading-[50px] tracking-[-2.8px] text-ink">
            You’re on Plus, {name || 'there'}.
          </Animated.Text>
          <Animated.Text entering={enterUp(500, 300)} className="mx-1 mb-2.5 font-sans text-[15.5px] leading-[22px] text-ink">
            Your 7-day trial has started. Every tool is unlocked.
          </Animated.Text>
          <PressableScale onPress={close} pressScale={0.96} className="h-[62px] items-center justify-center rounded-full bg-ink">
            <Text className="font-sans-bold text-[17px] text-white">Let’s go</Text>
          </PressableScale>
        </View>
      )}
    </ScrollView>
      {/* Native modals sit above the root overlay, so celebrate in here too. */}
      <Confetti />
    </View>
  );
}
