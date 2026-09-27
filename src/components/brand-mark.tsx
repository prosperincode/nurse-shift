import { Text, View } from 'react-native';

/** Four-square ShiftMate logo + wordmark. */
export function BrandMark() {
  return (
    <View className="flex-row items-center gap-2.5">
      <View className="h-[30px] w-[30px] flex-row flex-wrap gap-[3px]">
        <View className="h-[13.5px] w-[13.5px] rounded-[5px] bg-coral" />
        <View className="h-[13.5px] w-[13.5px] rounded-[5px] bg-sun" />
        <View className="h-[13.5px] w-[13.5px] rounded-[5px] bg-lilac" />
        <View className="h-[13.5px] w-[13.5px] rounded-[5px] bg-sky" />
      </View>
      <Text className="font-display text-[22px] tracking-[-0.9px] text-ink">ShiftMate</Text>
    </View>
  );
}
