import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { css } from '@/lib/motion';

// Reference: track `background .3s`; knob `transform .4s cubic-bezier(.3,1.6,.5,1), background .3s`.
export function Toggle({ value, onChange, label }: { value: boolean; onChange: () => void; label: string }) {
  return (
    <Pressable onPress={onChange} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} hitSlop={8}>
      <Animated.View
        className="h-8 w-[54px] rounded-full p-[3px]"
        style={{ backgroundColor: value ? '#141414' : '#D2CCC0', transitionProperty: 'backgroundColor', transitionDuration: 300, transitionTimingFunction: css.ease }}
      >
        <Animated.View
          className="h-[26px] w-[26px] rounded-full"
          style={{
            backgroundColor: value ? '#D4F27A' : '#FFFFFF',
            transform: [{ translateX: value ? 22 : 0 }],
            transitionProperty: ['transform', 'backgroundColor'],
            transitionDuration: [400, 300],
            transitionTimingFunction: [css.back(1.6), css.ease],
          }}
        />
      </Animated.View>
    </Pressable>
  );
}
