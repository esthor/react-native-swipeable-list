/**
 * Pins how SwipeableFlatList behaves in 0.1.2, as a consumer sees it, so a
 * rewrite can prove it keeps that behavior. As in SwipeableRow.test.tsx, the
 * surprising parts are pinned in "0.1.2 quirks".
 */
import React, { createRef } from 'react';
import { FlatList, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import SwipeableFlatList from '..';
import { advance, expectAnimation, expectStill } from './support/animation';
import { Finger, isSwipeable, swipe, translateXOf } from './support/gesture';
import { layOutRow, listScrollEnabled, scrollList, watchListScrolling } from './support/list';

type Item = { id: string; title: string };

const items: Item[] = [
  { id: 'a', title: 'Alpha' },
  { id: 'b', title: 'Beta' },
  { id: 'c', title: 'Gamma' },
];

const keyExtractor = (item: Item) => item.id;
const renderItem = ({ item }: { item: Item }) => <Text>{item.title}</Text>;
const renderQuickActions = ({ item }: { item: Item }) => <Text>{`Delete ${item.title}`}</Text>;

function list(props: Record<string, unknown> = {}) {
  return (
    <SwipeableFlatList
      testID="list"
      data={items}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      renderQuickActions={renderQuickActions}
      maxSwipeDistance={100}
      bounceFirstRowOnMount={false}
      {...props}
    />
  );
}

async function renderList(props: Record<string, unknown> = {}) {
  return render(list(props));
}

/** Opens the row titled `title` with a left swipe and lets the animation finish. */
async function open(title: string) {
  await swipe(screen.getByText(title), -75);
  await advance(1000);
}

beforeEach(() => {
  jest.useFakeTimers();
  watchListScrolling();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('rendering like a FlatList', () => {
  it('renders each item through renderItem, with FlatList props passed through', async () => {
    const itemRenderer = jest.fn(renderItem);
    await renderList({
      renderItem: itemRenderer,
      ListHeaderComponent: <Text>Header</Text>,
      ListFooterComponent: <Text>Footer</Text>,
    });
    expect(screen.getByTestId('list').type).toBe('RCTScrollView');
    for (const text of ['Header', 'Alpha', 'Beta', 'Gamma', 'Footer']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(itemRenderer).toHaveBeenCalledWith(
      expect.objectContaining({ item: items[1], index: 1, separators: expect.any(Object) }),
    );
  });

  it('renders the separators FlatList renders', async () => {
    await renderList({ ItemSeparatorComponent: () => <Text>Separator</Text> });
    expect(screen.getAllByText('Separator')).toHaveLength(items.length - 1);
  });
});

describe('swipeable rows', () => {
  it('makes a row swipeable when renderQuickActions returns quick actions for it', async () => {
    await renderList();
    const alpha = screen.getByText('Alpha');
    expect(isSwipeable(alpha)).toBe(true);
    expect(screen.queryByText('Delete Alpha')).toBeNull();
    await layOutRow(alpha);
    expect(screen.getByText('Delete Alpha')).toBeTruthy();
  });

  it('calls renderQuickActions with the item, its index and separators', async () => {
    const quickActions = jest.fn(renderQuickActions);
    await renderList({ renderQuickActions: quickActions });
    expect(quickActions).toHaveBeenCalledWith(
      expect.objectContaining({ item: items[2], index: 2, separators: expect.any(Object) }),
    );
  });

  it('leaves a row plain when renderQuickActions returns nothing for it', async () => {
    await renderList({
      renderQuickActions: ({ item }: { item: Item }) =>
        item.id === 'b' ? null : <Text>{`Delete ${item.title}`}</Text>,
    });
    expect(isSwipeable(screen.getByText('Alpha'))).toBe(true);
    expect(isSwipeable(screen.getByText('Beta'))).toBe(false);
  });

  it('leaves every row plain without renderQuickActions', async () => {
    await renderList({ renderQuickActions: undefined });
    for (const item of items) {
      expect(isSwipeable(screen.getByText(item.title))).toBe(false);
    }
  });

  it('opens each row to maxSwipeDistance', async () => {
    await renderList();
    const beta = screen.getByText('Beta');
    await swipe(beta, -75);
    await expectAnimation(beta, { from: -75, to: -100, duration: 83.33 });
  });

  it('calls a maxSwipeDistance function with each row’s info and opens the row to its result', async () => {
    const maxSwipeDistance = jest.fn(({ index }: { index: number }) => 80 + index * 40);
    await renderList({ maxSwipeDistance });
    expect(maxSwipeDistance).toHaveBeenCalledWith(
      expect.objectContaining({ item: items[1], index: 1, separators: expect.any(Object) }),
    );
    const beta = screen.getByText('Beta');
    await swipe(beta, -75);
    await expectAnimation(beta, { from: -75, to: -120, duration: 150 });
  });
});

describe('one open row at a time', () => {
  it('closes the open row when another row opens', async () => {
    await renderList();
    await open('Alpha');
    expect(translateXOf(screen.getByText('Alpha'))).toBeCloseTo(-100, 5);

    await swipe(screen.getByText('Beta'), -75);
    await expectAnimation(screen.getByText('Alpha'), { from: -100, to: 0, duration: 300 });
    expect(translateXOf(screen.getByText('Beta'))).toBeCloseTo(-100, 5);
  });

  it('leaves the other rows alone when a row opens with none open', async () => {
    await renderList();
    await swipe(screen.getByText('Beta'), -75);
    await expectStill(screen.getByText('Alpha'), 0, 500);
    await expectStill(screen.getByText('Gamma'), 0, 500);
  });
});

describe('scrolling', () => {
  it('closes the open row when the list scrolls, and calls onScroll with the event', async () => {
    const onScroll = jest.fn();
    await renderList({ onScroll });
    await open('Alpha');

    await scrollList(screen.getByTestId('list'), 40);
    expect(onScroll).toHaveBeenCalledTimes(1);
    expect(onScroll.mock.calls[0]?.[0]).toMatchObject({ nativeEvent: { contentOffset: { x: 0, y: 40 } } });
    await expectAnimation(screen.getByText('Alpha'), { from: -100, to: 0, duration: 300 });
  });

  it('calls onScroll when no row is open', async () => {
    const onScroll = jest.fn();
    await renderList({ onScroll });
    await scrollList(screen.getByTestId('list'));
    expect(onScroll).toHaveBeenCalledTimes(1);
  });

  it('stops the list scrolling while a row follows a swipe, and lets it scroll again on release', async () => {
    await renderList();
    const listView = screen.getByTestId('list');
    expect(listScrollEnabled(listView)).toBe(true);

    const finger = await Finger.down(screen.getByText('Alpha'));
    await finger.move(-11, 0, { steps: 1, ms: 16 });
    await finger.move(-40);
    expect(listScrollEnabled(listView)).toBe(false);

    await finger.up();
    expect(listScrollEnabled(listView)).toBe(true);
  });
});

describe('bounceFirstRowOnMount', () => {
  it('bounces the first row 30px left and back after 700ms by default, and no other row', async () => {
    await renderList({ bounceFirstRowOnMount: undefined });
    const alpha = screen.getByText('Alpha');
    await advance(700);
    await expectAnimation(alpha, { from: 0, to: -30, duration: 400 });
    await expectAnimation(alpha, { from: -30, to: 0, duration: 300 });
    await expectStill(alpha, 0);
    expect(translateXOf(screen.getByText('Beta'))).toBe(0);
    expect(translateXOf(screen.getByText('Gamma'))).toBe(0);
  });

  it('bounces no row when false', async () => {
    await renderList({ bounceFirstRowOnMount: false });
    await expectStill(screen.getByText('Alpha'), 0);
  });

  it('bounces the first swipeable row when the first row is plain', async () => {
    await renderList({
      bounceFirstRowOnMount: true,
      renderQuickActions: ({ item }: { item: Item }) =>
        item.id === 'a' ? null : <Text>{`Delete ${item.title}`}</Text>,
    });
    await advance(700);
    await expectAnimation(screen.getByText('Beta'), { from: 0, to: -30, duration: 400 });
    expect(translateXOf(screen.getByText('Gamma'))).toBe(0);
  });

  it('bounces once, on the first render', async () => {
    const { rerender } = await renderList({ bounceFirstRowOnMount: true });
    await advance(2000);
    await rerender(list({ bounceFirstRowOnMount: true, data: [{ id: 'z', title: 'Zeta' }, ...items] }));
    await expectStill(screen.getByText('Zeta'), 0);
    await expectStill(screen.getByText('Alpha'), 0, 500);
  });
});

describe('0.1.2 quirks', () => {
  it('throws while rendering rows without keyExtractor, since current FlatList has no default one', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderList({ keyExtractor: undefined })).rejects.toThrow(
      /keyExtractor is not a function/,
    );
  });

  it('ignores extraData: changing it alone does not re-render rows, as it does for FlatList', async () => {
    const itemRenderer = jest.fn(renderItem);
    const element = (extraData: number) => list({ renderItem: itemRenderer, extraData });
    const { rerender } = await render(element(1));
    itemRenderer.mockClear();
    await rerender(element(2));
    expect(itemRenderer).not.toHaveBeenCalled();
  });

  it('ignores shouldBounceOnMount, which the README documents, in favor of bounceFirstRowOnMount', async () => {
    await renderList({ bounceFirstRowOnMount: undefined, shouldBounceOnMount: false });
    await advance(700);
    await expectAnimation(screen.getByText('Alpha'), { from: 0, to: -30, duration: 400 });
  });

  it('gives a ref the SwipeableFlatList, without FlatList’s methods; its _flatListRef holds the FlatList', async () => {
    const ref = createRef<{ scrollToEnd?: unknown; _flatListRef?: unknown }>();
    await renderList({ ref });
    expect(ref.current).toBeInstanceOf(SwipeableFlatList);
    expect(ref.current?.scrollToEnd).toBeUndefined();
    expect(ref.current?._flatListRef).toBeInstanceOf(FlatList);
  });
});
