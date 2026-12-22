import { router } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BrandMark } from '@/components/brand-mark';
import { OutlineButton, PrimaryButton } from '@/components/ui/buttons';
import { Float } from '@/components/ui/float';
import { back, enterUp } from '@/lib/motion';
import { fmtDays } from '@/lib/leave';
import { useLeaveSummary, useShiftActions } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

// Reference welcome choreography: copy on `ease`, the art and floating cards on the snappy overshoot.

export default function Welcome() {
  const { exploreDemo } = useShiftActions();
  const { clearSetupDraft } = useUiActions();
  const [now] = useState(() => Date.now());
  const lv = useLeaveSummary(now);

  return (
    <ScrollView className="flex-1 bg-paper" contentContainerClassName="grow px-[22px] pt-safe-offset-4 pb-safe-offset-4">
      <Animated.View entering={enterUp(600)}>
        <BrandMark />
      </Animated.View>

      <Animated.Text entering={enterUp(700, 80)} className="mt-[22px] font-display text-[56px] leading-[54px] tracking-[-3px] text-ink">
        Every shift,{'\n'}sorted.
      </Animated.Text>
      <Animated.Text entering={enterUp(700, 160)} className="mt-3 font-sans text-[15.5px] leading-[22px] text-sub">
        Your rota, leave and public-holiday pay in one bright little app — built by nurses, for nurses.
      </Animated.Text>

      <View className="relative mt-3.5 h-[330px]">
        <Animated.View entering={enterUp(800, 200, back(1.3))} className="absolute inset-x-0 bottom-0 h-[270px] overflow-hidden rounded-[36px] bg-lime">
          <View className="absolute -bottom-10 left-1/2 -ml-[120px] h-60 w-60 rounded-full bg-lime-deep" />
          <Image
            source={require('@/assets/images/art/nurse-a.png')}
            accessibilityLabel="Nurse illustration"
            className="absolute bottom-0 left-1/2 -ml-32 h-[258px] w-[270px]"
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.View entering={enterUp(800, 350, back(1.4))} className="absolute -left-1 top-5">
          <Float period={6000}>
            <View style={{ transform: [{ rotate: '-8deg' }] }}>
              <View className="h-[100px] w-[130px] justify-between rounded-[26px] bg-coral px-3.5 py-3" style={{ boxShadow: '0 18px 30px -16px rgba(255,107,74,0.8)' }}>
                <Text className="font-sans-bold text-[11px] text-white">Mon 28 Sep</Text>
                <Text className="font-display text-[34px] leading-[34px] tracking-[-1.7px] text-white">Night</Text>
              </View>
            </View>
          </Float>
        </Animated.View>

        <Animated.View entering={enterUp(800, 450, back(1.4))} className="absolute -right-1.5 top-0">
          <Float period={7000} offset={900}>
            <View style={{ transform: [{ rotate: '7deg' }] }}>
              <View className="h-24 w-[146px] justify-between overflow-hidden rounded-[26px] bg-sky px-3.5 py-3">
                {/* Botswana flag stripe */}
                <View className="absolute -inset-x-2.5 top-10 h-4 border-y-4 border-white bg-ink opacity-90" />
                <Text className="font-sans-bold text-[11px] text-ink">Botswana Day</Text>
                <Text className="self-start bg-sky pr-1 font-display text-2xl leading-6 tracking-[-1px] text-ink">+P660</Text>
              </View>
            </View>
          </Float>
        </Animated.View>

        <Animated.View entering={enterUp(800, 550, back(1.4))} className="absolute right-2.5 top-[210px]">
          <Float period={5500} offset={400}>
            <View style={{ transform: [{ rotate: '-5deg' }] }}>
              <View className="h-12 flex-row items-center gap-2 rounded-full bg-white pl-1.5 pr-4" style={{ boxShadow: '0 12px 24px -14px rgba(20,20,20,0.5)' }}>
                <View className="h-9 w-9 items-center justify-center rounded-full bg-lilac">
                  <Text className="font-display text-base text-white">{fmtDays(lv.annual.now)}</Text>
                </View>
                <Text className="font-sans-bold text-[12.5px] text-ink">leave days left</Text>
              </View>
            </View>
          </Float>
        </Animated.View>
      </View>

      <Animated.View entering={enterUp(700, 600)} className="mt-auto gap-2 pt-3.5">
        <PrimaryButton
          label="Set up my rota"
          onPress={() => {
            clearSetupDraft();
            router.push('/setup');
          }}
        />
        <OutlineButton
          label="Explore the demo"
          onPress={() => {
            exploreDemo();
            router.replace('/home');
          }}
        />
      </Animated.View>
    </ScrollView>
  );
}
