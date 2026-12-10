import React, { type ReactNode } from 'react';
import { FlatList, type ListRenderItemInfo, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import type { SwipeableFlatListProps } from '../../index';
import SwipeableRow from './SwipeableRow';

interface State {
  openRowKey: string | null;
}

/**
 * FlatList's own defaultProps, where the React Native version defines them,
 * which the list takes as its own, as 0.1.2 does. Current FlatList defines
 * none, and its types don't name them.
 */
const flatListDefaultProps = (FlatList as { defaultProps?: object }).defaultProps;

/**
 * A container component that renders multiple SwipeableRows in a FlatList
 * implementation. This is designed to be a drop-in replacement for the
 * standard React Native `FlatList`, so use it as if it were a FlatList, but
 * with extra props, i.e.
 *
 * <SwipeableFlatList renderItem={..} renderQuickActions={..} {..FlatList props} />
 *
 * SwipeableRow can be used independently of this component, but the main
 * benefit of using this component is
 *
 * - It ensures that at most 1 row is swiped open (auto closes others)
 * - It can bounce the 1st row of the list so users know it's swipeable
 * - Increase performance on iOS by locking list swiping when row swiping is occurring
 */
class SwipeableFlatList<ItemT = unknown> extends React.Component<SwipeableFlatListProps<ItemT>, State> {
  static defaultProps = {
    ...flatListDefaultProps,
    bounceFirstRowOnMount: true,
    renderQuickActions: (): null => null,
  };

  _flatListRef: FlatList<ItemT> | null = null;
  private _shouldBounceFirstRowOnMount = this.props.bounceFirstRowOnMount;

  override state: State = {
    openRowKey: null,
  };

  override render(): ReactNode {
    return (
      <FlatList
        {...this.props}
        ref={(ref: FlatList<ItemT> | null) => {
          this._flatListRef = ref;
        }}
        onScroll={this._onScroll}
        renderItem={this._renderItem}
        extraData={this.state}
      />
    );
  }

  private _onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>): void => {
    // Close any open rows on list scroll
    if (this.state.openRowKey) {
      this.setState({
        openRowKey: null,
      });
    }

    // As in 0.1.2, a JavaScript caller's falsy onScroll is skipped.
    this.props.onScroll && this.props.onScroll(e);
  };

  private _renderItem = (info: ListRenderItemInfo<ItemT>): ReactNode => {
    // defaultProps supplies renderQuickActions whenever it's left undefined.
    const slideoutView = this.props.renderQuickActions!(info);
    const key = this.props.keyExtractor(info.item, info.index);

    // If renderQuickActions is unspecified or returns falsy, don't allow swipe
    if (!slideoutView) {
      return this.props.renderItem(info);
    }

    let shouldBounceOnMount = false;
    if (this._shouldBounceFirstRowOnMount) {
      this._shouldBounceFirstRowOnMount = false;
      shouldBounceOnMount = true;
    }

    return (
      <SwipeableRow
        slideoutView={slideoutView}
        isOpen={key === this.state.openRowKey}
        maxSwipeDistance={this._getMaxSwipeDistance(info)}
        onOpen={() => this._onOpen(key)}
        onClose={() => this._onClose()}
        shouldBounceOnMount={shouldBounceOnMount}
        onSwipeEnd={this._setListViewScrollable}
        onSwipeStart={this._setListViewNotScrollable}
      >
        {this.props.renderItem(info)}
      </SwipeableRow>
    );
  };

  // This enables rows having variable width slideoutView.
  private _getMaxSwipeDistance(info: ListRenderItemInfo<ItemT>): number | undefined {
    if (typeof this.props.maxSwipeDistance === 'function') {
      return this.props.maxSwipeDistance(info);
    }

    return this.props.maxSwipeDistance;
  }

  /**
   * Turns the list's scrolling on or off through setNativeProps, as 0.1.2
   * does, so a swipe doesn't re-render every visible row: the list passes its
   * state to FlatList as extraData.
   */
  private _setListViewScrollableTo(value: boolean): void {
    if (this._flatListRef) {
      this._flatListRef.setNativeProps({
        scrollEnabled: value,
      });
    }
  }

  private _setListViewScrollable = (): void => {
    this._setListViewScrollableTo(true);
  };

  private _setListViewNotScrollable = (): void => {
    this._setListViewScrollableTo(false);
  };

  private _onOpen(key: string): void {
    this.setState({
      openRowKey: key,
    });
  }

  private _onClose(): void {
    this.setState({
      openRowKey: null,
    });
  }
}

export default SwipeableFlatList;
