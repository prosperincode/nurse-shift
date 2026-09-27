import { Text, TextInput, View } from 'react-native';

import { WARDS } from '@/lib/demo-data';
import { pula } from '@/lib/money';
import { useNurseName, usePayRates, useShiftActions, useWard } from '@/store/shift-store';

import { SheetTextInput } from './sheet';
import { CircleButton } from './ui/buttons';
import { PressableScale } from './ui/pressable-scale';

/** `inSheet` when rendered inside a `Sheet`, so the sheet can lift the field above the keyboard. */
export function NameField({ size = 30, inSheet = false }: { size?: number; inSheet?: boolean }) {
  const name = useNurseName();
  const { rename } = useShiftActions();
  const Input = inSheet ? SheetTextInput : TextInput;
  return (
    <View className="gap-0.5 rounded-[28px] bg-white px-[18px] py-3.5">
      <Text className="font-sans-bold text-xs text-muted">First name</Text>
      <Input
        value={name}
        onChangeText={rename}
        autoCapitalize="words"
        autoComplete="given-name"
        returnKeyType="done"
        accessibilityLabel="First name"
        cursorColorClassName="accent-ink"
        selectionColorClassName="accent-lilac"
        className="p-0 font-display text-ink"
        style={{ fontSize: size, letterSpacing: -size * 0.04 }}
      />
    </View>
  );
}

export function WardPicker() {
  const ward = useWard();
  const { chooseWard } = useShiftActions();
  return (
    <View className="gap-3 rounded-[28px] bg-butter px-[18px] py-4">
      <Text className="font-sans-bold text-[13px] text-ink">Your ward</Text>
      <View className="flex-row flex-wrap gap-1.5">
        {WARDS.map((w) => {
          const on = w === ward;
          return (
            <PressableScale
              key={w}
              onPress={() => chooseWard(w)}
              raise={{ scale: on ? 1.05 : 1, bounce: 1.5 }}
              accessibilityState={{ selected: on }}
              className={on ? 'h-[42px] justify-center rounded-full bg-ink px-4' : 'h-[42px] justify-center rounded-full bg-white px-4'}
            >
              <Text className={on ? 'font-sans-bold text-sm text-white' : 'font-sans-bold text-sm text-ink'}>{w}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

export function SalaryCard({ note = true }: { note?: boolean }) {
  const { salary, daily, extra, multiplier } = usePayRates();
  const { raiseSalary, lowerSalary } = useShiftActions();
  return (
    <View className="gap-2.5 rounded-[28px] bg-lavender px-[18px] py-4">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="font-sans-bold text-[13px] text-ink">Monthly salary</Text>
          <Text className="font-display text-[34px] leading-[38px] tracking-[-1.7px] text-ink tabular-nums">{pula(salary)}</Text>
        </View>
        <View className="flex-row gap-1.5">
          <CircleButton icon="minus" label="Lower salary" dark size={46} onPress={lowerSalary} />
          <CircleButton icon="plus" label="Raise salary" dark size={46} onPress={raiseSalary} />
        </View>
      </View>
      {note && (
        <Text className="font-sans-medium text-[12.5px] leading-[18px] text-ink">
          Same pay for day and night. Working a public holiday adds {pula(extra)} — that’s{' '}
          {multiplier === 2 ? 'double' : `${multiplier}×`} your daily rate of {pula(daily)}.
        </Text>
      )}
    </View>
  );
}
