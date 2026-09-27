import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { SheetHeader } from '@/components/sheet-header';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { fmtShort, parseDayKey } from '@/lib/calendar';
import { PEOPLE } from '@/lib/demo-data';
import { shiftAt } from '@/lib/rota';
import { SHIFT } from '@/lib/shifts';
import { useRota } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

type SendState = 'idle' | 'loading' | 'done';

export default function SwapSheet() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const { m, d } = parseDayKey(day);
  const rota = useRota();
  const { showToast } = useUiActions();
  const [to, setTo] = useState(0);
  const [state, setState] = useState<SendState>('idle');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const t = SHIFT[shiftAt(rota, m, d)];
  const first = PEOPLE[to].n.split(' ')[0];

  const send = () => {
    if (state !== 'idle') return;
    setState('loading');
    timers.current.push(
      setTimeout(() => setState('done'), 1100),
      setTimeout(() => {
        router.back();
        showToast(`Swap request sent to ${first}`);
      }, 1900),
    );
  };

  return (
    <View className="gap-3 px-[18px] pb-safe-offset-4 pt-6">
      <SheetHeader title="Request a swap" sub={`${t.name} · ${fmtShort(m, d)}${t.work ? ` · ${t.time}` : ''}`} />
      {PEOPLE.map((p, i) => {
        const on = i === to;
        return (
          <PressableScale
            key={p.n}
            onPress={() => setTo(i)}
            accessibilityState={{ selected: on }}
            className="flex-row items-center gap-3 rounded-3xl py-2.5 pl-2.5 pr-3.5"
            raise={{ scale: on ? 1.02 : 1, bounce: 1.5 }}
            style={{ backgroundColor: on ? '#141414' : '#FFFFFF' }}
          >
            <View className="h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: p.c }}>
              <Text className="font-display text-[15px]" style={{ color: p.ci }}>
                {p.i}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="font-sans-bold text-[15px]" style={{ color: on ? '#FFFFFF' : '#141414' }}>
                {p.n}
              </Text>
              <Text className="font-sans text-xs opacity-70" style={{ color: on ? '#FFFFFF' : '#141414' }}>
                {p.r}
              </Text>
            </View>
            <View className="h-[26px] w-[26px] items-center justify-center rounded-full" style={{ backgroundColor: on ? '#D4F27A' : '#EAE5DC' }}>
              {on && <Icon name="check" size={14} strokeWidth={3.2} />}
            </View>
          </PressableScale>
        );
      })}
      <PressableScale
        onPress={send}
        pressScale={0.96}
        accessibilityState={{ busy: state === 'loading' }}
        className="h-[60px] flex-row items-center justify-center gap-2.5 rounded-full"
        style={{ backgroundColor: state === 'done' ? '#D4F27A' : '#141414' }}
      >
        {state === 'loading' && <ActivityIndicator colorClassName="accent-white" />}
        {state === 'done' && <Icon name="check" size={22} strokeWidth={3} />}
        <Text className="font-sans-bold text-[16.5px]" style={{ color: state === 'done' ? '#141414' : '#FFFFFF' }}>
          {state === 'loading' ? 'Sending…' : state === 'done' ? 'Request sent' : `Ask ${first}`}
        </Text>
      </PressableScale>
    </View>
  );
}
