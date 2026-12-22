import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { cn } from '@/lib/cn';

import { SheetTextInput } from './sheet';
import { CircleButton } from './ui/buttons';

type Props = {
  label: string;
  value: number;
  onChange: (v: number) => void;
  /** What − and + move the value by. */
  step: number;
  min?: number;
  max?: number;
  /** Decimal places kept when the value is shown. */
  decimals?: number;
  /** Shown before the number, e.g. "P". */
  prefix?: string;
  /** `inSheet` when rendered inside a `Sheet`, so the sheet can lift the field above the keyboard. */
  inSheet?: boolean;
  className?: string;
};

/** A number you can type, or nudge with − and +. */
export function NumberField({ label, value, onChange, step, min = 0, max = Infinity, decimals = 2, prefix, inSheet = false, className }: Props) {
  const show = (v: number) => String(Math.round(v * 10 ** decimals) / 10 ** decimals);
  // The typed text is kept as typed ("85." mid-edit); the value only takes it once it parses.
  const [text, setText] = useState(() => show(value));
  const Input = inSheet ? SheetTextInput : TextInput;
  const clamp = (v: number) => Math.min(max, Math.max(min, v));

  const nudge = (dir: 1 | -1) => {
    const v = clamp(Math.round((value + dir * step) * 10 ** decimals) / 10 ** decimals);
    onChange(v);
    setText(show(v));
  };

  return (
    <View className={cn('flex-row items-center gap-1.5 rounded-[22px] bg-white py-2.5 pl-4 pr-2.5', className)}>
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-xs text-muted" numberOfLines={1}>
          {label}
        </Text>
        <View className="flex-row items-center">
          {!!prefix && <Text className="font-display text-[26px] tracking-[-1px] text-ink">{prefix}</Text>}
          <Input
            value={text}
            onChangeText={(t) => {
              setText(t);
              const v = Number(t.replace(/[,\s]/g, ''));
              if (t.trim() && Number.isFinite(v)) onChange(clamp(v));
            }}
            onBlur={() => setText(show(value))}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectTextOnFocus
            accessibilityLabel={label}
            cursorColorClassName="accent-ink"
            selectionColorClassName="accent-lilac"
            className="min-w-0 flex-1 p-0 font-display text-[26px] tracking-[-1px] text-ink tabular-nums"
          />
        </View>
      </View>
      <CircleButton icon="minus" label={`Decrease ${label}`} dark size={40} disabled={value <= min} onPress={() => nudge(-1)} />
      <CircleButton icon="plus" label={`Increase ${label}`} dark size={40} disabled={value >= max} onPress={() => nudge(1)} />
    </View>
  );
}
