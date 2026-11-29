import { act } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { TestInstance } from 'test-renderer';

/**
 * Drives a row the way React Native's responder system does for one finger, so
 * tests exercise the same touch path an app does: the capture check on each
 * move, the grant once the row claims the gesture, then moves and a release.
 * Timestamps are milliseconds on a clock the test controls, so velocities are
 * exact.
 */

type Handler = (event: unknown) => unknown;

interface Touch {
  touchActive: boolean;
  startPageX: number;
  startPageY: number;
  startTimeStamp: number;
  currentPageX: number;
  currentPageY: number;
  currentTimeStamp: number;
  previousPageX: number;
  previousPageY: number;
  previousTimeStamp: number;
}

let clock = 1000;

function handler(instance: TestInstance, name: string): Handler | undefined {
  const value: unknown = instance.props[name];
  return typeof value === 'function' ? (value as Handler) : undefined;
}

/** The nearest host view, from `element` up, that handles touches. */
export function responderOf(element: TestInstance): TestInstance {
  let node: TestInstance | null = element;
  while (node) {
    if (handler(node, 'onResponderGrant')) {
      return node;
    }
    node = node.parent;
  }
  throw new Error('No touch responder above this element');
}

/** Whether `element` sits inside a view that handles touches. */
export function isSwipeable(element: TestInstance): boolean {
  let node: TestInstance | null = element;
  while (node) {
    if (handler(node, 'onResponderGrant')) {
      return true;
    }
    node = node.parent;
  }
  return false;
}

/** The horizontal offset of the row that holds `element`. */
export function translateXOf(element: TestInstance): number {
  let node: TestInstance | null = element;
  while (node) {
    const style = StyleSheet.flatten(node.props.style) as
      | { transform?: ReadonlyArray<Record<string, unknown>> }
      | undefined;
    const entry = style?.transform?.find((t) => 'translateX' in t);
    if (entry) {
      return Number(entry.translateX);
    }
    node = node.parent;
  }
  throw new Error('No translateX above this element');
}

export class Finger {
  readonly #view: TestInstance;
  readonly #touch: Touch;
  #granted = false;

  private constructor(view: TestInstance, x: number, y: number) {
    this.#view = view;
    this.#touch = {
      touchActive: true,
      startPageX: x,
      startPageY: y,
      startTimeStamp: clock,
      currentPageX: x,
      currentPageY: y,
      currentTimeStamp: clock,
      previousPageX: x,
      previousPageY: y,
      previousTimeStamp: clock,
    };
  }

  /** Puts a finger down on the row that holds `element`. */
  static async down(element: TestInstance, x = 200, y = 20): Promise<Finger> {
    clock += 100;
    const finger = new Finger(responderOf(element), x, y);
    await act(async () => {
      const event = finger.#event();
      const claims =
        handler(finger.#view, 'onStartShouldSetResponderCapture')?.(event) === true ||
        handler(finger.#view, 'onStartShouldSetResponder')?.(event) === true;
      if (claims) {
        finger.#grant(event);
      }
    });
    return finger;
  }

  /** Whether the row claimed the gesture. */
  get granted(): boolean {
    return this.#granted;
  }

  /** Moves by (dx, dy) in `steps` equal moves over `ms` milliseconds. */
  async move(dx: number, dy = 0, { steps = 4, ms = 100 } = {}): Promise<void> {
    for (let step = 0; step < steps; step++) {
      clock += ms / steps;
      const touch = this.#touch;
      touch.previousPageX = touch.currentPageX;
      touch.previousPageY = touch.currentPageY;
      touch.previousTimeStamp = touch.currentTimeStamp;
      touch.currentPageX += dx / steps;
      touch.currentPageY += dy / steps;
      touch.currentTimeStamp = clock;
      await act(async () => {
        const event = this.#event();
        if (!this.#granted) {
          const claims =
            handler(this.#view, 'onMoveShouldSetResponderCapture')?.(event) === true ||
            handler(this.#view, 'onMoveShouldSetResponder')?.(event) === true;
          if (!claims) {
            return;
          }
          this.#grant(event);
        }
        handler(this.#view, 'onResponderMove')?.(event);
      });
    }
  }

  /** Lifts the finger. */
  async up(ms = 16): Promise<void> {
    clock += ms;
    this.#touch.touchActive = false;
    this.#touch.currentTimeStamp = clock;
    await act(async () => {
      const event = this.#event();
      if (this.#granted) {
        handler(this.#view, 'onResponderEnd')?.(event);
        handler(this.#view, 'onResponderRelease')?.(event);
      }
    });
  }

  /** Asks the row to give up the gesture, as a parent scroll view does; true if it agrees. */
  async requestTermination(): Promise<boolean> {
    let agreed = true;
    await act(async () => {
      agreed = handler(this.#view, 'onResponderTerminationRequest')?.(this.#event()) !== false;
    });
    return agreed;
  }

  /** Takes the gesture away from the row, as the system does when it cancels a touch. */
  async terminate(): Promise<void> {
    clock += 16;
    this.#touch.touchActive = false;
    this.#touch.currentTimeStamp = clock;
    await act(async () => {
      handler(this.#view, 'onResponderTerminate')?.(this.#event());
    });
  }

  #grant(event: unknown): void {
    this.#granted = true;
    handler(this.#view, 'onResponderGrant')?.(event);
  }

  #event() {
    const touch = this.#touch;
    const point = {
      identifier: 0,
      pageX: touch.currentPageX,
      pageY: touch.currentPageY,
      locationX: touch.currentPageX,
      locationY: touch.currentPageY,
      timestamp: touch.currentTimeStamp,
    };
    return {
      nativeEvent: {
        ...point,
        touches: touch.touchActive ? [point] : [],
        changedTouches: [point],
      },
      touchHistory: {
        touchBank: [{ ...touch }],
        numberActiveTouches: touch.touchActive ? 1 : 0,
        indexOfSingleActiveTouch: 0,
        mostRecentTimeStamp: touch.currentTimeStamp,
      },
      persist() {},
    };
  }
}

/**
 * A full swipe: finger down, a move just past 10px that lets the row claim the
 * gesture, then a move by (dx, dy) and finger up. React Native measures a
 * gesture from the point where the row claimed it, so the row sees exactly
 * (dx, dy), and the release velocity is dx / ms in px/ms.
 */
export async function swipe(
  element: TestInstance,
  dx: number,
  { dy = 0, steps = 4, ms = 100 } = {},
): Promise<Finger> {
  const finger = await Finger.down(element);
  await finger.move(Math.sign(dx) * 11, 0, { steps: 1, ms: 16 });
  await finger.move(dx, dy, { steps, ms });
  await finger.up();
  return finger;
}
