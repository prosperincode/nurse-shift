import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { NameField, SalaryCard, WardPicker } from '@/components/profile-fields';
import { SheetHeader } from '@/components/sheet-header';
import { Grid } from '@/components/ui/grid';
import { PressableScale } from '@/components/ui/pressable-scale';
import { pula } from '@/lib/money';
import { usePayRates, useShiftActions, type HolidayMultiplier } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

const MULTIPLIERS: HolidayMultiplier[] = [1.5, 2, 2.5];

export default function ProfileSheet() {
  const { daily, extra, multiplier } = usePayRates();
  const { chooseHolidayMultiplier } = useShiftActions();
  const { showToast } = useUiActions();

  return (
    <ScrollView contentContainerClassName="gap-2.5 px-[18px] pb-safe-offset-6 pt-6" keyboardShouldPersistTaps="handled" nestedScrollEnabled>
      <SheetHeader title="Pay & profile" />
      <NameField size={26} />
      <SalaryCard note={false} />
      <View className="gap-2.5 rounded-[26px] bg-sky px-4 py-3.5">
        <Text className="font-sans-bold text-[13px] text-ink">Working a public holiday pays</Text>
        <Grid
          items={MULTIPLIERS}
          cols={3}
          gap={6}
          render={(v) => {
            const on = v === multiplier;
            return (
              <PressableScale
                onPress={() => chooseHolidayMultiplier(v)}
                accessibilityState={{ selected: on }}
                className={on ? 'h-11 items-center justify-center rounded-[14px] bg-ink' : 'h-11 items-center justify-center rounded-[14px] bg-white'}
              >
                <Text className={on ? 'font-sans-bold text-sm text-white' : 'font-sans-bold text-sm text-ink'}>{v}×</Text>
              </PressableScale>
            );
          }}
        />
        <Text className="font-sans text-[12.5px] text-ink">
          Daily rate {pula(daily)} · extra per holiday worked {pula(extra)}
        </Text>
      </View>
      <WardPicker />
      <PressableScale
        pressScale={0.96}
        onPress={() => {
          router.back();
          showToast('Saved', 250);
        }}
        className="h-[58px] items-center justify-center rounded-full bg-ink"
      >
        <Text className="font-sans-bold text-[16.5px] text-white">Save</Text>
      </PressableScale>
    </ScrollView>
  );
}
