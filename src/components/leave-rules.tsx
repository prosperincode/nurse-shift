import { Text, View } from 'react-native';

import { cn } from '@/lib/cn';
import { ANNUAL_ACCRUAL } from '@/lib/leave';
import { pula } from '@/lib/money';
import { SHIFT, type ShiftCode } from '@/lib/shifts';
import { usePayRates } from '@/store/shift-store';

/** The three rules that move a nurse's balances, spelled out. */
export function LeaveRules({ className }: { className?: string }) {
  const { extra, multiplier } = usePayRates();
  const rules: { k: ShiftCode; title: string; sub: string }[] = [
    { k: 'AL', title: `+${ANNUAL_ACCRUAL} annual leave days`, sub: 'Added on the 1st of every month' },
    { k: 'OD', title: 'Off duty on a public holiday', sub: 'You earn a day back — an owed day' },
    { k: 'D', title: 'On duty on a public holiday', sub: `Those 12 hours pay ${multiplier}× — +${pula(extra)}` },
  ];
  return (
    <View className={cn('gap-3 rounded-[28px] bg-butter px-[18px] py-4', className)}>
      <Text className="font-sans-bold text-xs tracking-[1px] text-ink">HOW WE COUNT</Text>
      {rules.map((r) => (
        <View key={r.title} className="flex-row items-center gap-3">
          <View className="h-[30px] w-[30px] rounded-[10px]" style={{ backgroundColor: SHIFT[r.k].fill }} />
          <View className="min-w-0 flex-1">
            <Text className="font-sans-bold text-[14px] text-ink">{r.title}</Text>
            <Text className="font-sans text-xs text-sub">{r.sub}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
