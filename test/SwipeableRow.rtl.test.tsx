/**
 * Pins how SwipeableRow behaves in 0.1.2 in a right-to-left layout, where it
 * mirrors a left-to-right one: rows open with a right swipe and their quick
 * actions sit on the left. SwipeableRow reads the layout direction once, when
 * it loads, so this file loads it in a right-to-left app.
 */
import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { SwipeableRow } from '..';
import { advance, expectAnimation } from './support/animation';
import { Finger, swipe, translateXOf } from './support/gesture';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  return {
    __esModule: true,
    default: { ...actual, isRTL: true, getConstants: () => ({ ...actual.getConstants(), isRTL: true }) },
  };
});

const MAX = 150;

async function renderRow(props: Record<string, unknown> = {}) {
  await render(
    <SwipeableRow maxSwipeDistance={MAX} slideoutView={<Text>Quick actions</Text>} {...props}>
      <Text>Row</Text>
    </SwipeableRow>,
  );
  return screen.getByText('Row');
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

it('opens on a right swipe past 30px, animating the rest of the way to +maxSwipeDistance', async () => {
  const onOpen = jest.fn();
  const item = await renderRow({ onOpen });
  // Slower than 0.3px/ms, so the rest of the way takes 75px / 0.3px/ms.
  await swipe(item, 75, { ms: 500 });
  expect(translateXOf(item)).toBeCloseTo(75, 5);
  expect(onOpen).toHaveBeenCalledTimes(1);
  await expectAnimation(item, { from: 75, to: MAX, duration: 250 });
});

it('closes an open row on a left swipe past 30px', async () => {
  const onClose = jest.fn();
  const item = await renderRow({ onClose });
  await swipe(item, 75);
  await advance(1000);

  await swipe(item, -75);
  expect(onClose).toHaveBeenCalledTimes(1);
  await expectAnimation(item, { from: MAX - 75, to: 0, duration: 300 });
});

it('gives a left swipe from closed a quarter-speed nudge, then bounces 30px right and back', async () => {
  const onOpen = jest.fn();
  const item = await renderRow({ onOpen });
  await swipe(item, -80);
  expect(translateXOf(item)).toBeCloseTo(-20, 5);
  expect(onOpen).toHaveBeenCalledTimes(1);
  await expectAnimation(item, { from: -20, to: 30, duration: 300 });
  await expectAnimation(item, { from: 30, to: 0, duration: 300 });
});

it('bounces 30px right and back on mount with shouldBounceOnMount', async () => {
  const item = await renderRow({ shouldBounceOnMount: true });
  await advance(700);
  await expectAnimation(item, { from: 0, to: 30, duration: 400 });
  await expectAnimation(item, { from: 30, to: 0, duration: 300 });
});

describe('0.1.2 quirks', () => {
  it('animates the rest of an opening swipe at the finger speed when it is faster than 0.3px/ms', async () => {
    const item = await renderRow();
    // 75px in 50ms is 1.5px/ms, so the remaining 75px take 50ms.
    await swipe(item, 75, { ms: 50 });
    await expectAnimation(item, { from: 75, to: MAX, duration: 50 });
  });

  it('opens on a quick right flick within 30px', async () => {
    const onOpen = jest.fn();
    const item = await renderRow({ onOpen });
    await swipe(item, 20, { steps: 2, ms: 16 });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('with preventSwipeRight, never claims the right swipe that opens a row', async () => {
    const onOpen = jest.fn();
    const item = await renderRow({ onOpen, preventSwipeRight: true });
    const finger = await Finger.down(item);
    await finger.move(80);
    expect(finger.granted).toBe(false);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('with preventSwipeRight, still claims a left swipe from closed', async () => {
    const item = await renderRow({ preventSwipeRight: true });
    const finger = await Finger.down(item);
    await finger.move(-80);
    expect(finger.granted).toBe(true);
  });
});
