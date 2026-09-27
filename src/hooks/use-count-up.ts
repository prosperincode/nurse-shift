import { useEffect, useRef, useState } from 'react';

const ease = (p: number) => 1 - Math.pow(1 - p, 3);

/**
 * Eased 0→1 progress that replays whenever `replayKey` changes.
 * Used for count-up numbers; bars animate on the UI thread via Reanimated instead.
 */
export function useCountUp(replayKey: unknown, durationMs = 1100) {
  const [p, setP] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const t0 = Date.now();
    const tick = () => {
      const x = Math.min(1, (Date.now() - t0) / durationMs);
      setP(ease(x));
      if (x < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [replayKey, durationMs]);
  return p;
}
