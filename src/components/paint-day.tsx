import { Text } from 'react-native';

import { SHIFT, type ShiftCode } from '@/lib/shifts';

import { HolidayTag } from './holiday-tag';
import { PressableScale } from './ui/pressable-scale';

const RING = '0 0 0 2.5px #F5F2EC, 0 0 0 5px #141414';

type Props = {
  d: number;
  /** Nothing yet → a dashed, empty cell; rest days are labelled "Off" so they read as filled. */
  code?: ShiftCode | null;
  holiday?: boolean;
  selected?: boolean;
  label: string;
  onPress: () => void;
};

/** A day in a month being filled in (setup painting, pattern preview). */
export function PaintDay({ d, code, holiday, selected, label, onPress }: Props) {
  const t = code ? SHIFT[code] : null;
  const ink = t?.ink ?? '#8A857C';
  return (
    <PressableScale
      onPress={onPress}
      pressScale={0.88}
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      className="flex-1 items-center justify-center rounded-[14px]"
      style={{
        backgroundColor: t?.fill ?? '#FFFFFF',
        borderWidth: t ? 0 : 1.5,
        borderStyle: 'dashed',
        borderColor: '#D2CCC0',
        boxShadow: selected ? RING : undefined,
      }}
    >
      <Text className="font-display text-base leading-[18px]" style={{ color: ink }}>
        {d}
      </Text>
      <Text className="font-sans-bold text-[8.5px]" style={{ color: ink }}>
        {t ? t.short : ''}
      </Text>
      {holiday && <HolidayTag />}
    </PressableScale>
  );
}
