import { Text, TextInput, View } from 'react-native';

import { WARDS } from '@/lib/demo-data';
import { contractHours, pula, type PayBasis } from '@/lib/money';
import { SHIFT_HOURS } from '@/lib/shifts';
import { useNurseName, usePayRates, useShiftActions, useWard, type HolidayMultiplier } from '@/store/shift-store';

import { NumberField } from './number-field';
import { SheetTextInput } from './sheet';
import { Grid } from './ui/grid';
import { PressableScale } from './ui/pressable-scale';
import { Segmented } from './ui/segmented';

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

const BASES: PayBasis[] = ['monthly', 'hourly'];

/** How the nurse is paid: a monthly salary, or by the hour. */
export function PayCard({ inSheet = false }: { inSheet?: boolean }) {
  const pay = usePayRates();
  const { choosePayBasis, setSalary, setHourlyRate, setWeeklyHours } = useShiftActions();
  const monthly = pay.basis === 'monthly';
  return (
    <View className="gap-2.5 rounded-[28px] bg-lavender px-[18px] py-4">
      <Text className="font-sans-bold text-[13px] text-ink">How you’re paid</Text>
      <Segmented options={['Monthly salary', 'By the hour']} index={monthly ? 0 : 1} onChange={(i) => choosePayBasis(BASES[i])} textClassName="text-[13px]" />
      {/* Keyed so each field starts from its own value when the basis flips. */}
      {monthly ? (
        <>
          <NumberField key="salary" label="Basic salary a month" prefix="P" value={pay.salary} step={250} max={500000} onChange={setSalary} inSheet={inSheet} />
          <NumberField key="hours" label="Contract hours a week" value={pay.weeklyHours} step={1} min={1} max={84} decimals={1} onChange={setWeeklyHours} inSheet={inSheet} />
        </>
      ) : (
        <NumberField key="rate" label="Pay per hour" prefix="P" value={pay.hourlyRate} step={1} max={10000} onChange={setHourlyRate} inSheet={inSheet} />
      )}
      <Text className="font-sans-medium text-[12.5px] leading-[18px] text-ink">
        {monthly
          ? `Works out to ${pula(pay.hourly)} an hour over ${Math.round(contractHours(pay.weeklyHours))} contract hours a month.`
          : `Your monthly pay follows the hours on your rota — each 12-hour shift is ${pula(pay.hourly * SHIFT_HOURS)}.`}
      </Text>
    </View>
  );
}

const MULTIPLIERS: HolidayMultiplier[] = [1.5, 2, 2.5];

/** What a public holiday is worth, on duty or off. */
export function HolidayPayCard() {
  const { extra, multiplier } = usePayRates();
  const { chooseHolidayMultiplier } = useShiftActions();
  return (
    <View className="gap-2.5 rounded-[28px] bg-sky px-[18px] py-4">
      <Text className="font-sans-bold text-[13px] text-ink">On duty on a public holiday, hours pay</Text>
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
              accessibilityLabel={`${v} times`}
              className={on ? 'h-11 items-center justify-center rounded-[14px] bg-ink' : 'h-11 items-center justify-center rounded-[14px] bg-white'}
            >
              <Text className={on ? 'font-sans-bold text-sm text-white' : 'font-sans-bold text-sm text-ink'}>{v}×</Text>
            </PressableScale>
          );
        }}
      />
      <Text className="font-sans-medium text-[12.5px] leading-[18px] text-ink">
        A 12-hour holiday shift adds {pula(extra)} on top. Off duty on a holiday? You get a day back instead.
      </Text>
    </View>
  );
}
