import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { css } from '@/lib/motion';

// Reference: `transition: all .5s cubic-bezier(.3,1.4,.5,1)` on width + colour.
function Dot({ active, done }: { active: boolean; done: boolean }) {
  return (
    <Animated.View
      className="h-2.5 rounded-full"
      style={{
        width: active ? 34 : 10,
        backgroundColor: done ? '#141414' : '#D2CCC0',
        transitionProperty: ['width', 'backgroundColor'],
        transitionDuration: 500,
        transitionTimingFunction: css.back(1.4),
      }}
    />
  );
}

export function StepDots({ step, total }: { step: number; total: number }) {
  return (
    <View className="flex-row gap-1.5" accessibilityLabel={`Step ${step} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <Dot key={i} active={i + 1 === step} done={i + 1 <= step} />
      ))}
    </View>
  );
}
