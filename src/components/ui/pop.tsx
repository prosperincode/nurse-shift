import { useEffect, useRef, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay } from 'react-native-reanimated';

import { popTo } from '@/lib/motion';

type Props = {
  trigger: unknown;
  /** Total length of the pop, per the reference (`cbPop .45s`). */
  ms?: number;
  /** y1 of the `cubic-bezier(.3, y, .5, 1)` overshoot. */
  bounce?: number;
  delay?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  className?: string;
};

/**
 * Replays the design's `cbPop` (.55 → 1.14 → 1) whenever `trigger` changes to a new non-null value —
 * not on mount, not when it goes back to null, and not when only the timing props change.
 */
export function Pop({ trigger, ms = 450, bounce = 1.6, delay = 0, children, style, className }: Props) {
  const scale = useSharedValue(1);
  const last = useRef(trigger);
  useEffect(() => {
    if (Object.is(last.current, trigger)) return;
    last.current = trigger;
    if (trigger == null) return;
    scale.set(withDelay(delay, popTo(ms, bounce)));
  }, [trigger, ms, bounce, delay, scale]);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Animated.View className={className} style={[style, animated]}>
      {children}
    </Animated.View>
  );
}
