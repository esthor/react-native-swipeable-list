import type { Component, ReactNode } from 'react';
import type { FlatList, FlatListProps, ListRenderItemInfo } from 'react-native';

/**
 * The props `SwipeableFlatList` adds to a `FlatList`'s, and the two it
 * requires that `FlatList` doesn't.
 */
export interface SwipeableFlatListOwnProps<ItemT> {
  /**
   * Renders each row. `SwipeableFlatList` calls it for every item, so unlike
   * `FlatList`'s it's required.
   */
  renderItem: (info: ListRenderItemInfo<ItemT>) => ReactNode;

  /**
   * Gives each row a key, which also tracks the open row. `SwipeableFlatList`
   * calls it for every item, so unlike `FlatList`'s it's required.
   */
  keyExtractor: (item: ItemT, index: number) => string;

  /**
   * Renders the quick actions a swipe reveals beneath a row. A row whose quick
   * actions are `null`, `undefined`, `false` or another falsy value can't be
   * swiped. Without it, no row can be swiped.
   */
  renderQuickActions?: ((info: ListRenderItemInfo<ItemT>) => ReactNode) | undefined;

  /**
   * How far a swipe opens a row, in pixels: one distance for every row, or a
   * function of the row for quick actions of varying width. Without it, a row
   * opens no distance.
   */
  maxSwipeDistance?: number | ((info: ListRenderItemInfo<ItemT>) => number) | undefined;

  /**
   * Bounces the first swipeable row 30px and back 700ms after the list
   * mounts, to show that rows can be swiped. Defaults to `true`.
   */
  bounceFirstRowOnMount?: boolean | undefined;

  /**
   * @deprecated Has no effect on a list, though earlier documentation named
   * it. Use `bounceFirstRowOnMount`.
   */
  shouldBounceOnMount?: boolean | undefined;
}

/**
 * A `SwipeableFlatList`'s props: a `FlatList`'s, apart from `renderItem` and
 * `keyExtractor`, with the props it adds.
 *
 * `extraData` is accepted but doesn't re-render rows when it alone changes.
 */
export type SwipeableFlatListProps<ItemT> = Omit<FlatListProps<ItemT>, keyof SwipeableFlatListOwnProps<ItemT>> &
  SwipeableFlatListOwnProps<ItemT>;

/**
 * A `FlatList` whose rows open with a swipe to reveal quick actions. At most
 * one row is open at a time, and scrolling the list closes it.
 *
 * A ref holds the `SwipeableFlatList`, not a `FlatList`: reach the `FlatList`
 * through its `_flatListRef`.
 */
export default class SwipeableFlatList<ItemT = unknown> extends Component<SwipeableFlatListProps<ItemT>> {
  /** The `FlatList` the list renders, once it has mounted. */
  readonly _flatListRef: FlatList<ItemT> | null;
}

export interface SwipeableRowProps {
  /** The row's content, which a swipe slides aside. */
  children?: ReactNode | undefined;

  /**
   * Whether the row is open. Changing it from `true` to `false` closes the
   * row, without calling `onClose`. Changing it to `true` doesn't open it.
   */
  isOpen?: boolean | undefined;

  /** How far a swipe opens the row, in pixels. Without it, the row opens no distance. */
  maxSwipeDistance?: number | undefined;

  /** Called when a swipe or `close()` closes the row. */
  onClose?: (() => void) | undefined;

  /** Called when a swipe opens the row. */
  onOpen?: (() => void) | undefined;

  /** Called once when the finger lifts after a swipe. */
  onSwipeEnd?: (() => void) | undefined;

  /** Called on each move of a swipe. */
  onSwipeStart?: (() => void) | undefined;

  /**
   * Stops the row from following a right swipe while it's closed, in either
   * layout direction. An open row still closes.
   */
  preventSwipeRight?: boolean | undefined;

  /** Bounces the row 30px and back 700ms after it mounts, to show that it can be swiped. */
  shouldBounceOnMount?: boolean | undefined;

  /** The quick actions a swipe reveals beneath the row. */
  slideoutView?: ReactNode | undefined;

  /** How far, in pixels, a swipe must move to open or close the row. Defaults to `30`. */
  swipeThreshold?: number | undefined;
}

/** A row that opens with a swipe to reveal quick actions beneath it. */
export class SwipeableRow extends Component<SwipeableRowProps> {
  /** Closes the row and calls `onClose`. */
  close(): void;
}
