import { act } from '@testing-library/react-native';
import { Easing } from 'react-native';
import type { TestInstance } from 'test-renderer';
import { translateXOf } from './gesture';

/** Animated.timing's default curve, which every animation in the library uses. */
const easeInOut = Easing.inOut(Easing.ease);

/** Advances fake timers, and with them every running animation, by `ms`. */
export async function advance(ms: number): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

/**
 * Checks that the row holding `element` animates from `from` to `to` over
 * `duration` ms on Animated.timing's default ease-in-out curve, starting now. It
 * samples the position at each quarter of the duration, which pins the
 * duration, the curve and both ends, and leaves the animation finished.
 */
export async function expectAnimation(
  element: TestInstance,
  { from, to, duration }: { from: number; to: number; duration: number },
): Promise<void> {
  let elapsed = 0;
  for (const fraction of [0.25, 0.5, 0.75]) {
    const at = Math.round(duration * fraction);
    await advance(at - elapsed);
    elapsed = at;
    expect(translateXOf(element)).toBeCloseTo(from + (to - from) * easeInOut(at / duration), 1);
  }
  await advance(Math.ceil(duration) - elapsed);
  expect(translateXOf(element)).toBeCloseTo(to, 5);
}

/** Checks that the row holding `element` stays at `position` for the next `ms`. */
export async function expectStill(element: TestInstance, position: number, ms = 2000): Promise<void> {
  for (let elapsed = 0; elapsed < ms; elapsed += 100) {
    await advance(100);
    expect(translateXOf(element)).toBeCloseTo(position, 5);
  }
}
