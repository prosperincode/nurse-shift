import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { NumberField } from '@/components/number-field';
import { Sheet } from '@/components/sheet';
import { SheetHeader } from '@/components/sheet-header';
import { PrimaryButton } from '@/components/ui/buttons';
import { todayRef } from '@/lib/calendar';
import { ANNUAL_ACCRUAL } from '@/lib/leave';
import { useLeaveSummary, useShiftActions } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

export default function BalancesSheet() {
  const [now] = useState(() => Date.now());
  const lv = useLeaveSummary(now);
  const { setBalances } = useShiftActions();
  const { showToast } = useUiActions();
  const [annual, setAnnual] = useState(() => Math.round(lv.annual.now * 10) / 10);
  const [owed, setOwed] = useState(lv.owed.now);

  const save = () => {
    // Today becomes the new starting point: credits and leave after today keep adjusting it.
    setBalances({ annual, owed, asOf: todayRef(now) });
    router.back();
    showToast('Leave balances updated', 250);
  };

  return (
    <Sheet className="gap-2.5 px-[18px] pb-safe-offset-6 pt-2">
      <SheetHeader title="Leave balances" sub="Match them to your latest payslip. We take it from there." />
      <NumberField label="Annual leave days left" value={annual} step={1} min={-60} max={365} decimals={1} onChange={setAnnual} inSheet />
      <NumberField label="Owed days (holidays you were off)" value={owed} step={1} min={-30} max={60} decimals={0} onChange={setOwed} inSheet />
      <Text className="px-1 font-sans text-[12.5px] leading-[18px] text-sub">
        From today we add {ANNUAL_ACCRUAL} days on the 1st of each month, take off annual leave as you use it, and add a day for every public holiday you’re off.
      </Text>
      <PrimaryButton label="Save balances" arrow={false} onPress={save} />
    </Sheet>
  );
}
