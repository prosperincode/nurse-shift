import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useConfettiId } from '@/store/ui-store';

const COLORS = ['#FF6B4A', '#FFC53D', '#9B87F5', '#75AADB', '#D4F27A', '#141414', '#FFFFFF'];

const PIECES = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 97.3 + n * 13.1) * 10000;
    return x - Math.floor(x);
  };
  return {
    x: r(1),
    w: 6 + r(2) * 8,
    h: 8 + r(3) * 10,
    round: r(4) > 0.5,
    color: COLORS[i % COLORS.length],
    dur: 1600 + r(5) * 1200,
    delay: r(6) * 500,
  };
});

function Piece({ p, height, width }: { p: (typeof PIECES)[number]; height: number; width: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(p.delay, withTiming(1, { duration: p.dur, easing: Easing.bezier(0.3, 0.6, 0.6, 1) })));
  }, [t, p]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -60 + t.get() * (height + 80) }, { rotate: `${t.get() * 620}deg` }],
    opacity: 1 - t.get() * 0.1,
  }));
  return (
    <Animated.View
      style={[{ position: 'absolute', top: 0, left: p.x * width, width: p.w, height: p.h, borderRadius: p.round ? p.w : 3, backgroundColor: p.color }, style]}
    />
  );
}

/** One-shot celebratory burst, triggered by `celebrate()` in the UI store. */
export function Confetti() {
  const id = useConfettiId();
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [finishedId, setFinishedId] = useState(0);

  useEffect(() => {
    if (!id || reduced) return;
    const t = setTimeout(() => setFinishedId(id), 3200);
    return () => clearTimeout(t);
  }, [id, reduced]);

  if (!id || reduced || finishedId === id) return null;
  return (
    <View key={id} pointerEvents="none" className="absolute inset-0 z-40 overflow-hidden">
      {PIECES.map((p, i) => (
        <Piece key={i} p={p} width={width} height={height} />
      ))}
    </View>
  );
}
