import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { cn } from '@/lib/cn';
import { css } from '@/lib/motion';

type Props = {
  options: string[];
  index: number;
  onChange: (i: number) => void;
  height?: number;
  pad?: number;
  /** Pill slide, per the reference: `transform .5s cubic-bezier(.3,1.35,.5,1)`. */
  ms?: number;
  bounce?: number;
  className?: string;
  textClassName?: string;
};

/** White track with a sliding black pill. */
export function Segmented({ options, index, onChange, height = 44, pad = 4, ms = 500, bounce = 1.35, className, textClassName }: Props) {
  const [w, setW] = useState(0);
  const itemW = w ? (w - pad * 2) / options.length : 0;

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      className={cn('flex-row rounded-full bg-white', className)}
      style={{ padding: pad }}
    >
      {itemW > 0 && (
        <Animated.View
          className="absolute rounded-full bg-ink"
          style={{
            left: pad,
            top: pad,
            width: itemW,
            height,
            transform: [{ translateX: index * itemW }],
            transitionProperty: 'transform',
            transitionDuration: ms,
            transitionTimingFunction: css.back(bounce),
          }}
        />
      )}
      {options.map((label, i) => (
        <Pressable
          key={label}
          accessibilityRole="tab"
          accessibilityState={{ selected: i === index }}
          onPress={() => onChange(i)}
          className="flex-1 items-center justify-center"
          style={{ height }}
        >
          <Animated.Text
            className={cn('font-sans-bold text-sm', textClassName)}
            style={{ color: i === index ? '#FFFFFF' : '#141414', transitionProperty: 'color', transitionDuration: 300, transitionTimingFunction: css.ease }}
          >
            {label}
          </Animated.Text>
        </Pressable>
      ))}
    </View>
  );
}
