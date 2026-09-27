import { useEffect, useRef } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

// Reference `runAnim`: 1100ms, ease-out cubic — same curve as the count-up numbers.
const GROW = { duration: 1100, easing: Easing.out(Easing.cubic) };

/** Chart bar that grows to `height` on the UI thread; regrows from zero when `replayKey` changes. */
export function Bar({ height, replayKey, style }: { height: number; replayKey?: unknown; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  const h = useSharedValue(0);
  const lastKey = useRef<unknown>(Symbol('initial'));

  useEffect(() => {
    if (reduced) {
      h.set(height);
      return;
    }
    if (lastKey.current !== replayKey) {
      lastKey.current = replayKey;
      h.set(0);
    }
    h.set(withTiming(height, GROW));
  }, [height, replayKey, h, reduced]);

  const animated = useAnimatedStyle(() => ({ height: h.get() }));
  return <Animated.View style={[{ width: '100%' }, style, animated]} />;
}
