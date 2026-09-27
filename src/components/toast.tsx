import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { css } from '@/lib/motion';
import { useToast } from '@/store/ui-store';

import { Icon } from './ui/icon';
import { PressableScale } from './ui/pressable-scale';

const VISIBLE_MS = 2600;
/** Long enough to reach for the action button. */
const ACTION_VISIBLE_MS = 5000;

/** Top-of-screen confirmation pill. Driven by `showToast` in the UI store. */
export function Toast() {
  const toast = useToast();
  const [expiredId, setExpiredId] = useState(0);
  const on = !!toast && toast.id !== expiredId;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setExpiredId(toast.id), toast.action ? ACTION_VISIBLE_MS : VISIBLE_MS);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <Animated.View
      pointerEvents={on && toast.action ? 'box-none' : 'none'}
      className="absolute inset-x-4 top-safe-offset-2 z-50 items-center"
      style={{
        opacity: on ? 1 : 0,
        transform: [{ translateY: on ? 0 : -120 }, { scale: on ? 1 : 0.9 }],
        // Reference: `transform .5s cubic-bezier(.3,1.5,.5,1), opacity .3s`.
        transitionProperty: ['transform', 'opacity'],
        transitionDuration: [500, 300],
        transitionTimingFunction: [css.back(1.5), css.ease],
      }}
    >
      <View
        accessibilityLiveRegion="polite"
        className={toast?.action ? 'flex-row items-center gap-2.5 rounded-full bg-ink py-1.5 pl-2.5 pr-1.5' : 'flex-row items-center gap-2.5 rounded-full bg-ink py-2.5 pl-2.5 pr-[18px]'}
        style={{ boxShadow: '0 16px 30px -12px rgba(20,20,20,0.5)' }}
      >
        <View className="h-7 w-7 items-center justify-center rounded-full bg-lime">
          <Icon name="check" size={15} strokeWidth={3.2} />
        </View>
        <Text className="shrink font-sans-bold text-sm text-white">{toast?.msg}</Text>
        {toast?.action && (
          <PressableScale
            onPress={() => {
              toast.action?.run();
              setExpiredId(toast.id);
            }}
            className="h-9 justify-center rounded-full bg-lime px-3.5"
          >
            <Text className="font-sans-bold text-[13px] text-ink">{toast.action.label}</Text>
          </PressableScale>
        )}
      </View>
    </Animated.View>
  );
}
