/**
 * Pins how SwipeableRow behaves in 0.1.2, as a consumer sees it, so a rewrite
 * can prove it keeps that behavior. These tests describe today's behavior, not
 * a wish list: where 0.1.2 does something surprising, a test in "0.1.2 quirks"
 * pins it, so a change to it is a decision rather than an accident.
 */
import React, { createRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SwipeableRow } from '..';
import { advance, expectAnimation, expectStill } from './support/animation';
import { Finger, swipe, translateXOf } from './support/gesture';

const MAX = 150;

type Callbacks = {
  onOpen: jest.Mock;
  onClose: jest.Mock;
  onSwipeStart: jest.Mock;
  onSwipeEnd: jest.Mock;
};

function callbacks(): Callbacks {
  return { onOpen: jest.fn(), onClose: jest.fn(), onSwipeStart: jest.fn(), onSwipeEnd: jest.fn() };
}

function row(props: Record<string, unknown> = {}) {
  return (
    <SwipeableRow maxSwipeDistance={MAX} slideoutView={<Text>Quick actions</Text>} {...props}>
      <Text>Row</Text>
    </SwipeableRow>
  );
}

async function renderRow(props: Record<string, unknown> = {}) {
  const result = await render(row(props));
  return { ...result, item: screen.getByText('Row') };
}

async function layOut(height = 60) {
  const swipeable = screen.getByText('Row').parent;
  if (!swipeable) {
    throw new Error('The row has no swipeable view');
  }
  await fireEvent(swipeable, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 375, height } },
  });
}

/** Opens the row with a left swipe and lets the animation finish. */
async function open() {
  await swipe(screen.getByText('Row'), -75);
  await advance(1000);
  expect(translateXOf(screen.getByText('Row'))).toBeCloseTo(-MAX, 5);
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('rendering', () => {
  it('renders its children at rest, with no quick actions until the row is laid out', async () => {
    const { item } = await renderRow();
    expect(translateXOf(item)).toBe(0);
    expect(screen.queryByText('Quick actions')).toBeNull();
  });

  it('renders the quick actions beneath the row once it is laid out, filling the row at its height', async () => {
    const { item } = await renderRow();
    await layOut(60);

    const container = screen.getByText('Quick actions').parent;
    expect(StyleSheet.flatten(container?.props.style)).toEqual({
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      height: 60,
    });
    // Rendered before the row, so the row covers it until it slides away.
    const rowRoot = container?.parent;
    expect(rowRoot?.children[0]).toBe(container);
    expect(rowRoot?.children[1]).toBe(item.parent);
  });

  it('follows the row height when the row is laid out again', async () => {
    await renderRow();
    await layOut(60);
    await layOut(88);
    expect(StyleSheet.flatten(screen.getByText('Quick actions').parent?.props.style)).toMatchObject({
      height: 88,
    });
  });
});

describe('claiming a gesture', () => {
  it('leaves taps to its children', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    const finger = await Finger.down(item);
    await finger.up();
    expect(finger.granted).toBe(false);
    expect(handlers.onSwipeStart).not.toHaveBeenCalled();
    expect(handlers.onSwipeEnd).not.toHaveBeenCalled();
  });

  it('claims a gesture once it has moved more than 10px sideways, and follows the finger from there', async () => {
    const { item } = await renderRow();
    const finger = await Finger.down(item);

    await finger.move(-10, 0, { steps: 1 });
    expect(finger.granted).toBe(false);

    await finger.move(-2, 0, { steps: 1 });
    expect(finger.granted).toBe(true);
    expect(translateXOf(item)).toBe(0);

    await finger.move(-50);
    expect(translateXOf(item)).toBeCloseTo(-50, 5);
  });

  it('leaves a gesture that has moved 10px or more down to the list', async () => {
    const { item } = await renderRow();
    const finger = await Finger.down(item);
    await finger.move(-40, 10, { steps: 1 });
    expect(finger.granted).toBe(false);
  });

  it('refuses to hand a claimed gesture to a parent', async () => {
    const { item } = await renderRow();
    const finger = await Finger.down(item);
    await finger.move(-40);
    expect(await finger.requestTermination()).toBe(false);
  });

  it('calls onSwipeStart on every move it follows, and onSwipeEnd once on release', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await swipe(item, -75, { steps: 5 });
    expect(handlers.onSwipeStart).toHaveBeenCalledTimes(5);
    expect(handlers.onSwipeEnd).toHaveBeenCalledTimes(1);
    expect(handlers.onSwipeStart.mock.invocationCallOrder.at(-1)).toBeLessThan(
      handlers.onSwipeEnd.mock.invocationCallOrder[0] ?? 0,
    );
  });
});

describe('opening with a left swipe', () => {
  it('opens a swipe past 30px: calls onOpen and animates the rest of the way to -maxSwipeDistance', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await swipe(item, -75);

    expect(translateXOf(item)).toBeCloseTo(-75, 5);
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
    expect(handlers.onClose).not.toHaveBeenCalled();
    // The rest of the way, 75px, at 0.3px/ms.
    await expectAnimation(item, { from: -75, to: -MAX, duration: 250 });
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
  });

  it('calls onOpen before onSwipeEnd', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await swipe(item, -75);
    expect(handlers.onOpen.mock.invocationCallOrder[0]).toBeLessThan(
      handlers.onSwipeEnd.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('snaps back closed, calling neither onOpen nor onClose, when a swipe stays within 30px', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await swipe(item, -30);
    expect(handlers.onOpen).not.toHaveBeenCalled();
    expect(handlers.onClose).not.toHaveBeenCalled();
    expect(handlers.onSwipeEnd).toHaveBeenCalledTimes(1);
    await expectAnimation(item, { from: -30, to: 0, duration: 300 });
  });

  it('uses swipeThreshold in place of 30px', async () => {
    const handlers = callbacks();
    const { item } = await renderRow({ ...handlers, swipeThreshold: 10 });
    await swipe(item, -20);
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
    await expectAnimation(item, { from: -20, to: -MAX, duration: 433.33 });
  });

  it('follows the finger past maxSwipeDistance, then settles at maxSwipeDistance', async () => {
    const { item } = await renderRow();
    await swipe(item, -200);
    expect(translateXOf(item)).toBeCloseTo(-200, 5);
    await expectAnimation(item, { from: -200, to: -MAX, duration: 166.67 });
  });

  it('opens to 0 when maxSwipeDistance is not given', async () => {
    const handlers = callbacks();
    const { item } = await renderRow({ ...handlers, maxSwipeDistance: undefined });
    await swipe(item, -75);
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
    await expectAnimation(item, { from: -75, to: 0, duration: 250 });
  });

  it('treats a gesture the system cancels as a release', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    const finger = await Finger.down(item);
    await finger.move(-11, 0, { steps: 1, ms: 16 });
    await finger.move(-75);
    await finger.terminate();
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
    expect(handlers.onSwipeEnd).toHaveBeenCalledTimes(1);
    await expectAnimation(item, { from: -75, to: -MAX, duration: 250 });
  });
});

describe('closing an open row', () => {
  it('closes on a right swipe past 30px: calls onClose and animates closed over 300ms', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await open();
    handlers.onOpen.mockClear();

    await swipe(item, 75);
    expect(translateXOf(item)).toBeCloseTo(-MAX + 75, 5);
    expect(handlers.onClose).toHaveBeenCalledTimes(1);
    expect(handlers.onOpen).not.toHaveBeenCalled();
    await expectAnimation(item, { from: -MAX + 75, to: 0, duration: 300 });
  });

  it('closes on a quick right flick within 30px, faster than 0.3px/ms', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await open();

    await swipe(item, 20, { steps: 2, ms: 16 });
    expect(handlers.onClose).toHaveBeenCalledTimes(1);
    await expectAnimation(item, { from: -MAX + 20, to: 0, duration: 300 });
  });

  it('springs back open on a slow right swipe within 30px', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await open();
    handlers.onOpen.mockClear();

    await swipe(item, 20);
    expect(handlers.onClose).not.toHaveBeenCalled();
    expect(handlers.onOpen).not.toHaveBeenCalled();
    await expectAnimation(item, { from: -MAX + 20, to: -MAX, duration: 300 });
  });

  it('closes when isOpen changes from true to false, without calling onClose', async () => {
    const handlers = callbacks();
    const { item, rerender } = await renderRow({ ...handlers, isOpen: true });
    await open();

    await rerender(row({ ...handlers, isOpen: false }));
    expect(handlers.onClose).not.toHaveBeenCalled();
    await expectAnimation(item, { from: -MAX, to: 0, duration: 300 });
  });

  it('closes through a ref: close() calls onClose and animates closed over 300ms', async () => {
    const handlers = callbacks();
    const ref = createRef<{ close(): void }>();
    const { item } = await renderRow({ ...handlers, ref });
    await open();

    await act(async () => ref.current?.close());
    expect(handlers.onClose).toHaveBeenCalledTimes(1);
    await expectAnimation(item, { from: -MAX, to: 0, duration: 300 });
  });
});

describe('swiping right from closed', () => {
  it('moves at a quarter of the finger speed, then calls onOpen and bounces 30px left and back', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await swipe(item, 80);

    expect(translateXOf(item)).toBeCloseTo(20, 5);
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
    expect(handlers.onClose).not.toHaveBeenCalled();
    await expectAnimation(item, { from: 20, to: -30, duration: 300 });
    await expectAnimation(item, { from: -30, to: 0, duration: 300 });
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
  });

  it('ignores moves that take the finger more than 120px right of where the row claimed it', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    const finger = await Finger.down(item);
    await finger.move(11, 0, { steps: 1, ms: 16 });
    await finger.move(120, 0, { steps: 4 });
    expect(translateXOf(item)).toBeCloseTo(30, 5);
    expect(handlers.onSwipeStart).toHaveBeenCalledTimes(4);

    await finger.move(40, 0, { steps: 2 });
    expect(translateXOf(item)).toBeCloseTo(30, 5);
    expect(handlers.onSwipeStart).toHaveBeenCalledTimes(4);
  });

  it('never claims a right swipe from closed with preventSwipeRight', async () => {
    const handlers = callbacks();
    const { item } = await renderRow({ ...handlers, preventSwipeRight: true });
    const finger = await Finger.down(item);
    await finger.move(80);
    expect(finger.granted).toBe(false);
    expect(translateXOf(item)).toBe(0);
    expect(handlers.onSwipeStart).not.toHaveBeenCalled();
  });

  it('still closes an open row on a right swipe with preventSwipeRight', async () => {
    const handlers = callbacks();
    const { item } = await renderRow({ ...handlers, preventSwipeRight: true });
    await open();
    await swipe(item, 75);
    expect(handlers.onClose).toHaveBeenCalledTimes(1);
    await expectAnimation(item, { from: -MAX + 75, to: 0, duration: 300 });
  });
});

describe('bouncing on mount', () => {
  it('bounces 30px left and back after 700ms with shouldBounceOnMount, calling nothing', async () => {
    const handlers = callbacks();
    const { item } = await renderRow({ ...handlers, shouldBounceOnMount: true });

    await advance(699);
    expect(translateXOf(item)).toBe(0);
    await advance(1);
    await expectAnimation(item, { from: 0, to: -30, duration: 400 });
    await expectAnimation(item, { from: -30, to: 0, duration: 300 });
    await expectStill(item, 0);
    for (const handler of Object.values(handlers)) {
      expect(handler).not.toHaveBeenCalled();
    }
  });

  it('stays still without shouldBounceOnMount', async () => {
    const { item } = await renderRow();
    await expectStill(item, 0);
  });
});

describe('0.1.2 quirks', () => {
  it('calls onOpen for a right swipe from closed, though the row bounces back closed', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await swipe(item, 40);
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
  });

  it('animates the rest of an opening swipe at 0.3px/ms however fast the finger moved', async () => {
    const { item } = await renderRow();
    await swipe(item, -75, { ms: 10 });
    await expectAnimation(item, { from: -75, to: -MAX, duration: 250 });
  });

  it('snaps back closed on a quick left flick within 30px, since only distance opens a row', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await swipe(item, -20, { steps: 2, ms: 16 });
    expect(handlers.onOpen).not.toHaveBeenCalled();
    await expectAnimation(item, { from: -20, to: 0, duration: 300 });
  });

  it('calls onOpen again for a left swipe past 30px on an open row', async () => {
    const handlers = callbacks();
    const { item } = await renderRow(handlers);
    await open();
    await swipe(item, -50);
    expect(translateXOf(item)).toBeCloseTo(-MAX - 50, 5);
    expect(handlers.onOpen).toHaveBeenCalledTimes(2);
    // The remaining distance is maxSwipeDistance minus the swipe, so it
    // animates 100px over 333ms though the row is only 50px past open.
    await expectAnimation(item, { from: -MAX - 50, to: -MAX, duration: 333.33 });
  });

  it('claims a steep upward gesture once it has moved more than 10px sideways', async () => {
    const { item } = await renderRow();
    const finger = await Finger.down(item);
    await finger.move(-11, -80, { steps: 1 });
    expect(finger.granted).toBe(true);
  });

  it('calls onClose for close() on a row that is already closed', async () => {
    const handlers = callbacks();
    const ref = createRef<{ close(): void }>();
    const { item } = await renderRow({ ...handlers, ref });
    await act(async () => ref.current?.close());
    expect(handlers.onClose).toHaveBeenCalledTimes(1);
    await expectStill(item, 0, 500);
  });

  it('does not open the row when isOpen changes to true', async () => {
    const { item, rerender } = await renderRow({ isOpen: false });
    await rerender(row({ isOpen: true }));
    await expectStill(item, 0, 500);
  });

  it('renders no quick actions for a row laid out at zero height', async () => {
    await renderRow();
    await layOut(0);
    expect(screen.queryByText('Quick actions')).toBeNull();
  });
});
