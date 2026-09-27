import { useEffect, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

/** Gentle idle bob used on the welcome cards and decorative orbs. */
export function Float({ children, period = 6000, offset = 0, distance = 10, style }: { children: ReactNode; period?: number; offset?: number; distance?: number; style?: ViewStyle }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.set(
      withDelay(
        offset,
        withRepeat(withTiming(-distance, { duration: period / 2, easing: Easing.inOut(Easing.sin) }), -1, true),
      ),
    );
  }, [y, period, offset, distance]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
