import { fireEvent } from '@testing-library/react-native';
import { FlatList } from 'react-native';
import type { TestInstance } from 'test-renderer';

/**
 * Whether the list can scroll now. 0.1.2 turns scrolling off and on through
 * FlatList's setNativeProps, which a test renderer doesn't apply, so this reads
 * the last value set that way, and otherwise the scroll view's scrollEnabled
 * prop, which defaults to true.
 */
export function listScrollEnabled(list: TestInstance): boolean {
  const calls = setNativeProps.mock.calls
    .map(([props]) => (props as { scrollEnabled?: unknown }).scrollEnabled)
    .filter((value): value is boolean => typeof value === 'boolean');
  const last = calls.at(-1);
  if (last !== undefined) {
    return last;
  }
  return list.props.scrollEnabled !== false;
}

let setNativeProps: jest.SpyInstance;

/** Starts recording how the list turns scrolling off and on. Call it in beforeEach. */
export function watchListScrolling(): void {
  setNativeProps = jest.spyOn(FlatList.prototype, 'setNativeProps');
}

/** Scrolls the list to `y`, as a user's drag does. */
export async function scrollList(list: TestInstance, y = 40): Promise<void> {
  await fireEvent.scroll(list, {
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 375, height: 2000 },
      layoutMeasurement: { width: 375, height: 600 },
    },
  });
}

/** Lays out the row holding `element` at `height`, so it renders its quick actions. */
export async function layOutRow(element: TestInstance, height = 60): Promise<void> {
  const swipeable = element.parent;
  if (!swipeable) {
    throw new Error('The row has no swipeable view');
  }
  await fireEvent(swipeable, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 375, height } },
  });
}
