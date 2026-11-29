/**
 * Type tests for SwipeableRow, checked by `npm run typecheck` and never run.
 * Each `@ts-expect-error` is a use the types must reject.
 */
import React, { createRef, type ReactNode } from 'react';
import { Text } from 'react-native';
import { SwipeableRow, type SwipeableRowProps } from '../..';
import { assert, type Equals } from './assert';

// Every prop is optional.
export const bare = <SwipeableRow />;

export const everyProp = (
  <SwipeableRow
    isOpen={false}
    maxSwipeDistance={150}
    onClose={() => {}}
    onOpen={() => {}}
    onSwipeEnd={() => {}}
    onSwipeStart={() => {}}
    preventSwipeRight
    shouldBounceOnMount
    slideoutView={<Text>Delete</Text>}
    swipeThreshold={40}
  >
    <Text>Row</Text>
  </SwipeableRow>
);

// Optional props accept an explicit undefined, for code checked with exactOptionalPropertyTypes.
export const explicitUndefined = <SwipeableRow isOpen={undefined} maxSwipeDistance={undefined} onOpen={undefined} />;

// @ts-expect-error A row takes one distance; only the list's maxSwipeDistance can be a function.
export const functionDistance = <SwipeableRow maxSwipeDistance={() => 100} />;

// @ts-expect-error isOpen is a boolean.
export const stringIsOpen = <SwipeableRow isOpen="true" />;

// @ts-expect-error Props a row doesn't take are rejected.
export const unknownProp = <SwipeableRow renderQuickActions={() => null} />;

// A ref holds the row, whose close() closes it.
const ref = createRef<SwipeableRow>();
export const withRef = <SwipeableRow ref={ref} />;
ref.current?.close();
assert<Equals<SwipeableRow['close'], () => void>>();

// The exported prop types.
assert<
  Equals<
    SwipeableRowProps,
    {
      children?: ReactNode | undefined;
      isOpen?: boolean | undefined;
      maxSwipeDistance?: number | undefined;
      onClose?: (() => void) | undefined;
      onOpen?: (() => void) | undefined;
      onSwipeEnd?: (() => void) | undefined;
      onSwipeStart?: (() => void) | undefined;
      preventSwipeRight?: boolean | undefined;
      shouldBounceOnMount?: boolean | undefined;
      slideoutView?: ReactNode | undefined;
      swipeThreshold?: number | undefined;
    }
  >
>();
