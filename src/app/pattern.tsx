import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CycleEditor, StartPicker } from '@/components/pattern-editor';
import { Sheet } from '@/components/sheet';
import { SheetHeader } from '@/components/sheet-header';
import { OutlineButton, PrimaryButton } from '@/components/ui/buttons';
import { useClearPattern } from '@/hooks/use-clear-pattern';
import { MONTH_NAMES, MONTH_SHORT, todayRef, type DayRef } from '@/lib/calendar';
import { MONTHS, currentRotaMonth } from '@/lib/demo-data';
import { DISMISS_MS, enterPop } from '@/lib/motion';
import { PRESETS, patternLabel, patternMonth, type PatternCode, type RotaPattern } from '@/lib/pattern';
import { useOwnedMonths, usePattern, useShiftActions } from '@/store/shift-store';
import { useSetupPattern, useUiActions } from '@/store/ui-store';

/** "Jul, Aug and Sep" */
const listMonths = (ms: number[]) => {
  const names = ms.map((m) => MONTH_SHORT[m]);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
};

export default function PatternSheet() {
  const params = useLocalSearchParams<{ month?: string; target?: string }>();
  const forSetup = params.target === 'setup';
  const saved = usePattern();
  const setupPattern = useSetupPattern();
  const owned = useOwnedMonths();
  const { applyPattern } = useShiftActions();
  const { fillSetupDraft, showToast } = useUiActions();
  const clearPattern = useClearPattern();

  const initial = forSetup ? setupPattern : saved;
  const [cycle, setCycle] = useState<PatternCode[]>(initial?.cycle ?? PRESETS[0].cycle);
  const [start, setStart] = useState<DayRef | null>(initial?.start ?? null);
  const [m, setM] = useState(() => {
    const want = params.month ? Number(params.month) : (initial?.start.m ?? todayRef(Date.now()).m);
    return MONTHS.includes(want) ? want : currentRotaMonth(Date.now());
  });
  const [nudge, setNudge] = useState(0);
  const [confirming, setConfirming] = useState(false);

  const label = patternLabel(cycle);

  const editCycle = (next: PatternCode[]) => {
    setCycle(next);
    setConfirming(false);
  };

  const save = (keepMine: boolean) => {
    if (!start) return;
    const p: RotaPattern = { cycle, start };
    // Fill once the sheet is out of the way, so the calendar's cascade is actually seen.
    router.back();
    setTimeout(() => {
      if (forSetup) fillSetupDraft(patternMonth(p, m, true), p);
      else applyPattern(p, keepMine);
      showToast(forSetup ? `${MONTH_NAMES[m]} filled · ${label}` : `${label} · fills every month`);
    }, DISMISS_MS);
  };

  const apply = () => {
    if (!start) return setNudge((n) => n + 1);
    if (!forSetup && owned.length) return setConfirming(true);
    save(true);
  };

  return (
    <Sheet height="92%" className="gap-3 px-[18px] pb-safe-offset-6 pt-2">
      <SheetHeader title="Repeating pattern" sub="Set it once and it fills every month, before and after." />

      <CycleEditor cycle={cycle} onChange={editCycle} />

      <StartPicker m={m} setM={forSetup ? undefined : setM} cycle={cycle} start={start} nudge={nudge} onPick={(d) => {
          setStart(d);
          setConfirming(false);
        }} />

      {confirming ? (
        <Animated.View entering={enterPop(450, 1.4)} className="gap-3 rounded-[28px] bg-peach p-[18px]">
          <View className="gap-1">
            <Text className="font-display text-[22px] leading-[25px] tracking-[-0.8px] text-ink">
              {listMonths(owned)} already {owned.length > 1 ? 'have' : 'has'} your shifts.
            </Text>
            <Text className="font-sans text-[13px] leading-[18px] text-ink">Keep them as they are, or let the pattern replace them? Booked leave stays either way.</Text>
          </View>
          <View className="flex-row gap-2">
            <OutlineButton label="Keep mine" onPress={() => save(true)} className="h-[52px] flex-1" />
            <PrimaryButton label="Use pattern" arrow={false} onPress={() => save(false)} className="h-[52px] flex-1" />
          </View>
        </Animated.View>
      ) : (
        <PrimaryButton label={forSetup ? `Fill ${MONTH_NAMES[m]}` : saved ? 'Update pattern' : 'Apply pattern'} onPress={apply} />
      )}
      {!forSetup && saved && (
        <OutlineButton
          label="Clear pattern"
          onPress={() => {
            router.back();
            clearPattern(DISMISS_MS);
          }}
          className="h-[50px]"
        />
      )}
    </Sheet>
  );
}
