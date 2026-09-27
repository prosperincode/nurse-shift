import { ActivityIndicator, Text, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';

type BaseProps = { label: string; onPress?: () => void; className?: string };

/** Black pill with the yellow arrow bubble — the primary call to action. */
export function PrimaryButton({ label, onPress, className, arrow = true, loading = false }: BaseProps & { arrow?: boolean; loading?: boolean }) {
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.96}
      className={cn('h-[60px] flex-row items-center justify-center gap-2.5 rounded-full bg-ink', className)}
    >
      {loading && <ActivityIndicator colorClassName="accent-white" />}
      <Text className="font-sans-bold text-[17px] text-white">{label}</Text>
      {arrow && !loading && (
        <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-lemon">
          <Icon name="arrowR" size={16} strokeWidth={2.6} />
        </View>
      )}
    </PressableScale>
  );
}

export function OutlineButton({ label, onPress, className }: BaseProps) {
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.96}
      className={cn('h-14 items-center justify-center rounded-full border-2 border-ink', className)}
    >
      <Text className="font-sans-bold text-base text-ink">{label}</Text>
    </PressableScale>
  );
}

type CircleProps = {
  icon: IconName;
  onPress?: () => void;
  label: string;
  dark?: boolean;
  size?: number;
  iconColor?: string;
  className?: string;
  disabled?: boolean;
};

/** Round icon button (back, close, month arrows). */
export function CircleButton({ icon, onPress, label, dark, size = 44, iconColor, className, disabled }: CircleProps) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      pressScale={0.86}
      accessibilityLabel={label}
      className={cn('items-center justify-center rounded-full', dark ? 'bg-ink' : 'bg-white', disabled && 'opacity-35', className)}
      style={{ width: size, height: size }}
    >
      <Icon name={icon} size={Math.round(size * 0.42)} strokeWidth={2.6} color={iconColor ?? (dark ? '#FFFFFF' : '#141414')} />
    </PressableScale>
  );
}

/** Small pill label, e.g. "Book", "See rota". */
export function Tag({ label, className, textClassName, style }: { label: string; className?: string; textClassName?: string; style?: object }) {
  return (
    <View className={cn('self-start rounded-full bg-ink px-3 py-1.5', className)} style={style}>
      <Text className={cn('font-sans-bold text-xs text-white', textClassName)}>{label}</Text>
    </View>
  );
}

/** Dark square action tile with a coloured icon (Scan / Book leave / Swap). */
export function ActionTile({ label, icon, color, onPress }: { label: string; icon: IconName; color: string; onPress?: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.92}
      className="h-[88px] flex-1 items-center justify-center gap-2 rounded-[26px] bg-ink"
    >
      <Icon name={icon} size={22} strokeWidth={2.2} color={color} />
      <Text className="font-sans-bold text-[12.5px] text-white">{label}</Text>
    </PressableScale>
  );
}
