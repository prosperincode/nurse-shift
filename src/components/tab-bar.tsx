import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { css } from '@/lib/motion';

import { PressableScale } from './ui/pressable-scale';

const PAD = 6;

/** Floating black pill with a sliding lemon indicator. */
export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const [width, setWidth] = useState(0);
  const tabW = width ? (width - PAD * 2) / state.routes.length : 0;

  return (
    <View pointerEvents="box-none" className="absolute inset-x-6 bottom-safe-offset-2">
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        className="h-[62px] flex-row items-center rounded-full bg-ink px-1.5"
        style={{ boxShadow: '0 16px 30px -14px rgba(20,20,20,0.6)' }}
      >
        {tabW > 0 && (
          <Animated.View
            className="absolute left-1.5 top-1.5 h-[50px] rounded-full bg-lemon"
            style={{
              width: tabW,
              transform: [{ translateX: state.index * tabW }],
              // Reference: `transform .55s cubic-bezier(.3,1.35,.5,1)`.
              transitionProperty: 'transform',
              transitionDuration: 550,
              transitionTimingFunction: css.back(1.35),
            }}
          />
        )}
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const label = descriptors[route.key].options.title ?? route.name;
          return (
            <PressableScale
              key={route.key}
              pressScale={0.9}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              }}
              className="h-[50px] flex-1 items-center justify-center"
            >
              <Animated.Text
                className="font-sans-bold text-[13px]"
                style={{ color: focused ? '#141414' : '#8D8D8D', transitionProperty: 'color', transitionDuration: 350, transitionTimingFunction: css.ease }}
              >
                {label}
              </Animated.Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
