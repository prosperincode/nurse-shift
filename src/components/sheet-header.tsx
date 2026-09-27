import { Text, View } from 'react-native';

export function SheetHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <View>
      <Text className="font-display text-3xl tracking-[-1.35px] text-ink">{title}</Text>
      {!!sub && <Text className="font-sans text-[13.5px] text-sub">{sub}</Text>}
    </View>
  );
}
