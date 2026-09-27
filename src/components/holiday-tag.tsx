import { Text, View } from 'react-native';

/** "PH" tab sitting on a calendar cell's top edge, clear of the date. `ring` should match the surface behind the grid. */
export function HolidayTag({ ring = '#FFFFFF' }: { ring?: string }) {
  return (
    <View pointerEvents="none" className="absolute -top-[7px] rounded-full border-[1.5px] bg-sky px-1" style={{ borderColor: ring }}>
      <Text className="font-display text-[7px] leading-[9px] text-ink">PH</Text>
    </View>
  );
}
