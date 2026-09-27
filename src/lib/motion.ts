import { cubicBezier, Easing, FadeInDown, FadeInRight, Keyframe, withSequence, withTiming, type CSSAnimationProperties, type EasingFunctionFactory } from 'react-native-reanimated';

/**
 * Motion tokens lifted 1:1 from the ShiftMate design reference.
 * The design never uses physics springs — every "bounce" is a short, fixed-length
 * back-out bezier, which is what makes it feel snappy rather than wobbly.
 */

/** CSS `ease` — the reference's default for entrances and colour changes. */
export const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
/** CSS `ease-in-out` — idle loops (scan line). */
export const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);
/** Fast-out settle used for slide-ins (`cubic-bezier(.2,.8,.2,1)`). */
export const EASE_SLIDE = Easing.bezier(0.2, 0.8, 0.2, 1);
/** The design's signature snappy overshoot: `cubic-bezier(.3, y, .5, 1)`. Higher y = more bounce. */
export const back = (y: number) => Easing.bezier(0.3, y, 0.5, 1);

/** Same curves for Reanimated CSS transitions (`transitionTimingFunction`). */
export const css = {
  ease: 'ease',
  back: (y: number) => cubicBezier(0.3, y, 0.5, 1),
} as const;

/** `cbUp` — fade + rise 20px. */
export const enterUp = (ms: number, delayMs = 0, easing: EasingFunctionFactory = EASE) =>
  FadeInDown.duration(ms).delay(delayMs).easing(easing).withInitialValues({ opacity: 0, transform: [{ translateY: 20 }] });

/** `cbSlideR` — fade + slide in 34px from the right. */
export const enterSlideR = (ms = 500, delayMs = 0) =>
  FadeInRight.duration(ms).delay(delayMs).easing(EASE_SLIDE).withInitialValues({ opacity: 0, transform: [{ translateX: 34 }] });

/** `cbRise` — fade + rise 40px from 96% scale. */
export const enterRise = (ms: number, delayMs: number, bounce: number) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ translateY: 40 }, { scale: 0.96 }] },
    100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: back(bounce) },
  })
    .duration(ms)
    .delay(delayMs);

// `cbPop` keyframes: .55 → 1.14 at 55% → 1, the easing applied to each segment (CSS semantics).
const POP_FROM = 0.55;
const POP_PEAK = 1.14;
const POP_SPLIT = 0.55;

/** `cbPopA` as a mount animation. */
export const enterPop = (ms: number, bounce: number, delayMs = 0) =>
  new Keyframe({
    0: { transform: [{ scale: POP_FROM }] },
    55: { transform: [{ scale: POP_PEAK }], easing: back(bounce) },
    100: { transform: [{ scale: 1 }], easing: back(bounce) },
  })
    .duration(ms)
    .delay(delayMs);

/**
 * `cbFlash` — camera flash that fades straight out (`.5s ease-out`).
 * A CSS animation rather than an `entering` one: it has to hold at 0 afterwards, and an opacity
 * style on the same view would fight a layout animation.
 */
export const flashOut = {
  animationName: { from: { opacity: 0.95 }, to: { opacity: 0 } },
  animationDuration: 500,
  animationTimingFunction: cubicBezier(0, 0, 0.58, 1),
  animationFillMode: 'forwards',
} satisfies CSSAnimationProperties;

/** `cbGrowY` — grows up from the bottom edge. Scale is paired with a translate so the origin stays at the bottom. */
export const enterGrowY = (ms: number, delayMs: number, bounce: number, height: number) =>
  new Keyframe({
    0: { transform: [{ translateY: height / 2 }, { scaleY: 0.001 }] },
    100: { transform: [{ translateY: 0 }, { scaleY: 1 }], easing: back(bounce) },
  })
    .duration(ms)
    .delay(delayMs);

/** `cbPop` replayed on an existing view. */
export function popTo(ms: number, bounce: number, from = POP_FROM) {
  const easing = back(bounce);
  return withSequence(
    withTiming(from, { duration: 0 }),
    withTiming(POP_PEAK, { duration: ms * POP_SPLIT, easing }),
    withTiming(1, { duration: ms * (1 - POP_SPLIT), easing }),
  );
}

/** Roughly how long a sheet or modal takes to slide away — changes made after it land in view. */
export const DISMISS_MS = 350;

/** Press feedback: the reference's `transition: transform .15s` (ease). */
export const PRESS = { duration: 150, easing: EASE } as const;
