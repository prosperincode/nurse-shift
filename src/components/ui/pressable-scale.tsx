import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { back, PRESS } from '@/lib/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Resting transform for a selected state, eased in with the design's overshoot. */
type Raise = { scale?: number; y?: number; ms?: number; bounce?: number };

type Props = PressableProps & {
  className?: string;
  /** Scale while pressed. */
  pressScale?: number;
  /** Selected-state transform. Use this instead of `style.transform`, which the press animation would override. */
  raise?: Raise;
  haptic?: boolean;
};

/** Pressable with the design's quick "squish" on press (`transition: transform .15s`). */
export function PressableScale({ pressScale = 0.95, raise, haptic = true, onPressIn, onPressOut, onPress, style, ...rest }: Props) {
  const press = useSharedValue(1);
  const lift = useSharedValue(raise?.scale ?? 1);
  const y = useSharedValue(raise?.y ?? 0);

  const { scale: rs = 1, y: ry = 0, ms = 300, bounce = 1.6 } = raise ?? {};
  useEffect(() => {
    const cfg = { duration: ms, easing: back(bounce) };
    lift.set(withTiming(rs, cfg));
    y.set(withTiming(ry, cfg));
  }, [rs, ry, ms, bounce, lift, y]);

  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }, { scale: press.get() * lift.get() }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        press.set(withTiming(pressScale, PRESS));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        press.set(withTiming(1, PRESS));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic && process.env.EXPO_OS !== 'web') Haptics.selectionAsync();
        onPress?.(e);
      }}
      style={[style as object, animated]}
    />
  );
}
