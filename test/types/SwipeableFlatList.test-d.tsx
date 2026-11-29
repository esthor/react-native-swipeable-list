/**
 * Type tests for SwipeableFlatList, checked by `npm run typecheck` and never
 * run. Each `@ts-expect-error` is a use the types must reject.
 */
import React, { createRef, type ReactNode } from 'react';
import { FlatList, Text, type FlatListProps, type ListRenderItemInfo } from 'react-native';
import SwipeableFlatList, {
  type SwipeableFlatListOwnProps,
  type SwipeableFlatListProps,
} from '../..';
import { assert, type Equals } from './assert';

type Item = { id: string; title: string };
declare const items: readonly Item[];

const keyExtractor = (item: Item) => item.id;
const renderItem = ({ item }: ListRenderItemInfo<Item>) => <Text>{item.title}</Text>;

export const inferred = (
  <SwipeableFlatList
    data={items}
    keyExtractor={(item, index) => {
      assert<Equals<typeof item, Item>>();
      assert<Equals<typeof index, number>>();
      return item.id;
    }}
    renderItem={(info) => {
      assert<Equals<typeof info, ListRenderItemInfo<Item>>>();
      return <Text>{info.item.title}</Text>;
    }}
    renderQuickActions={({ item, index, separators }) => {
      assert<Equals<typeof item, Item>>();
      assert<Equals<typeof index, number>>();
      assert<Equals<typeof separators, ListRenderItemInfo<Item>['separators']>>();
      return item.id === 'b' ? null : <Text>Delete</Text>;
    }}
    maxSwipeDistance={({ item }) => {
      assert<Equals<typeof item, Item>>();
      return 100;
    }}
  />
);

export const everyOwnProp = (
  <SwipeableFlatList
    data={items}
    keyExtractor={keyExtractor}
    renderItem={renderItem}
    renderQuickActions={() => <Text>Delete</Text>}
    maxSwipeDistance={150}
    bounceFirstRowOnMount={false}
  />
);

// FlatList's own props pass through, typed as FlatList types them.
export const flatListProps = (
  <SwipeableFlatList
    data={items}
    keyExtractor={keyExtractor}
    renderItem={renderItem}
    testID="list"
    extraData={{ selected: 'a' }}
    ListHeaderComponent={<Text>Header</Text>}
    ItemSeparatorComponent={() => <Text>Separator</Text>}
    onEndReached={() => {}}
    onScroll={(event) => {
      assert<Equals<typeof event.nativeEvent.contentOffset.y, number>>();
    }}
    getItemLayout={(_data, index) => ({ length: 64, offset: 64 * index, index })}
  />
);

// Optional props accept an explicit undefined, for code checked with exactOptionalPropertyTypes.
export const explicitUndefined = (
  <SwipeableFlatList
    data={items}
    keyExtractor={keyExtractor}
    renderItem={renderItem}
    renderQuickActions={undefined}
    maxSwipeDistance={undefined}
    bounceFirstRowOnMount={undefined}
  />
);

// The README named shouldBounceOnMount for the list. It has no effect there, and it's
// deprecated rather than rejected, so code that followed the README still compiles.
export const readmeProp = (
  <SwipeableFlatList data={items} keyExtractor={keyExtractor} renderItem={renderItem} shouldBounceOnMount={false} />
);

// @ts-expect-error keyExtractor is required: the list calls it for every row.
export const withoutKeyExtractor = <SwipeableFlatList data={items} renderItem={renderItem} />;

// @ts-expect-error renderItem is required: the list calls it for every row.
export const withoutRenderItem = <SwipeableFlatList data={items} keyExtractor={keyExtractor} />;

// @ts-expect-error renderItem can't be null, as FlatList's can.
export const nullRenderItem = <SwipeableFlatList data={items} keyExtractor={keyExtractor} renderItem={null} />;

export const wrongMaxSwipeDistance = (
  // @ts-expect-error maxSwipeDistance is a number or a function returning one.
  <SwipeableFlatList data={items} keyExtractor={keyExtractor} renderItem={renderItem} maxSwipeDistance="100" />
);

export const wrongItemType = (
  <SwipeableFlatList
    data={items}
    // @ts-expect-error The callbacks take the data's item type.
    keyExtractor={(item: { key: number }) => String(item.key)}
    renderItem={renderItem}
  />
);

export const unknownProp = (
  // @ts-expect-error Props the list and FlatList don't take are rejected.
  <SwipeableFlatList data={items} keyExtractor={keyExtractor} renderItem={renderItem} renderRow={renderItem} />
);

// A ref holds the SwipeableFlatList, and its _flatListRef the FlatList.
const ref = createRef<SwipeableFlatList<Item>>();
export const withRef = (
  <SwipeableFlatList ref={ref} data={items} keyExtractor={keyExtractor} renderItem={renderItem} />
);
assert<Equals<NonNullable<typeof ref.current>['_flatListRef'], FlatList<Item> | null>>();
ref.current?._flatListRef?.scrollToIndex({ index: 0 });
// @ts-expect-error The ref isn't a FlatList, so it has no FlatList methods.
ref.current?.scrollToEnd();

// The exported prop types.
assert<Equals<SwipeableFlatListProps<Item>['keyExtractor'], (item: Item, index: number) => string>>();
assert<Equals<SwipeableFlatListProps<Item>['renderItem'], (info: ListRenderItemInfo<Item>) => ReactNode>>();
assert<
  Equals<
    SwipeableFlatListProps<Item>['maxSwipeDistance'],
    number | ((info: ListRenderItemInfo<Item>) => number) | undefined
  >
>();
// FlatList's props keep FlatList's types.
assert<Equals<SwipeableFlatListProps<Item>['data'], FlatListProps<Item>['data']>>();
assert<Equals<SwipeableFlatListProps<Item>['onScroll'], FlatListProps<Item>['onScroll']>>();
assert<Equals<SwipeableFlatListProps<Item>['extraData'], FlatListProps<Item>['extraData']>>();
assert<Equals<keyof SwipeableFlatListOwnProps<Item> & 'data', never>>();
