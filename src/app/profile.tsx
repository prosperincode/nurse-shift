import { router } from 'expo-router';
import { Text } from 'react-native';

import { HolidayPayCard, NameField, PayCard, WardPicker } from '@/components/profile-fields';
import { Sheet } from '@/components/sheet';
import { SheetHeader } from '@/components/sheet-header';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useUiActions } from '@/store/ui-store';

export default function ProfileSheet() {
  const { showToast } = useUiActions();

  return (
    <Sheet height="90%" className="gap-2.5 px-[18px] pb-safe-offset-6 pt-2">
      <SheetHeader title="Pay & profile" />
      <NameField size={26} inSheet />
      <PayCard inSheet />
      <HolidayPayCard />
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
    </Sheet>
  );
}
