import React, { type ReactNode } from 'react';
import {
  Animated,
  I18nManager,
  PanResponder,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PanResponderGestureState,
} from 'react-native';
import type { SwipeableRowProps } from '../../index';

const IS_RTL = I18nManager.isRTL;

// Position of the left of the swipeable item when closed
const CLOSED_LEFT_POSITION = 0;
// Minimum swipe distance before we recognize it as such
const HORIZONTAL_SWIPE_DISTANCE_THRESHOLD = 10;
// Minimum swipe speed before we fully animate the user's action (open/close)
const HORIZONTAL_FULL_SWIPE_SPEED_THRESHOLD = 0.3;
// Factor to divide by to get slow speed; i.e. 4 means 1/4 of full speed
const SLOW_SPEED_SWIPE_FACTOR = 4;
// Time, in milliseconds, of how long the animated swipe should be
const SWIPE_DURATION = 300;

/**
 * On SwipeableFlatList mount, the first swipeable row bounces to show users
 * it's possible to swipe.
 */
const ON_MOUNT_BOUNCE_DELAY = 700;
const ON_MOUNT_BOUNCE_DURATION = 400;

// Distance left of closed position to bounce back when right-swiping from closed
const RIGHT_SWIPE_BOUNCE_BACK_DISTANCE = 30;
const RIGHT_SWIPE_BOUNCE_BACK_DURATION = 300;
/**
 * Max distance of right swipe to allow (right swipes do functionally nothing).
 * Must be multiplied by SLOW_SPEED_SWIPE_FACTOR because gestureState.dx tracks
 * how far the finger swipes, and not the actual animation distance.
 */
const RIGHT_SWIPE_THRESHOLD = 30 * SLOW_SPEED_SWIPE_FACTOR;
const DEFAULT_SWIPE_THRESHOLD = 30;

const emptyFunction = (): void => {};

interface State {
  currentLeft: Animated.Value;
  /**
   * In order to render component A beneath component B, A must be rendered
   * before B. However, this will cause "flickering", aka we see A briefly
   * then B. To counter this, isSwipeableViewRendered is used to set
   * component A to be transparent until component B is loaded.
   */
  isSwipeableViewRendered: boolean;
  rowHeight: number | null;
}

/**
 * Creates a swipeable row that allows taps on the main item and a custom View
 * on the item hidden behind the row. Typically this should be used in
 * conjunction with SwipeableFlatList for additional functionality, but can be
 * used in a normal FlatList. See SwipeableFlatList's renderItem to see how
 * to use this component separately.
 */
class SwipeableRow extends React.Component<SwipeableRowProps, State> {
  // Callbacks are called as `this.props.onOpen && this.props.onOpen()`, as in 0.1.2,
  // so a JavaScript caller's falsy callback, such as `onOpen={enabled && open}`, is skipped.
  private _handleMoveShouldSetPanResponderCapture = (
    _event: GestureResponderEvent,
    gestureState: PanResponderGestureState,
  ): boolean => {
    // Decides whether a swipe is responded to by this component or its child
    return gestureState.dy < 10 && this._isValidSwipe(gestureState);
  };

  private _handlePanResponderGrant = (): void => {};

  private _handlePanResponderMove = (_event: GestureResponderEvent, gestureState: PanResponderGestureState): void => {
    if (this._isSwipingExcessivelyRightFromClosedPosition(gestureState)) {
      return;
    }

    this.props.onSwipeStart && this.props.onSwipeStart();

    if (this._isSwipingRightFromClosed(gestureState)) {
      this._swipeSlowSpeed(gestureState);
    } else {
      this._swipeFullSpeed(gestureState);
    }
  };

  private _onPanResponderTerminationRequest = (): boolean => {
    return false;
  };

  private _handlePanResponderEnd = (_event: GestureResponderEvent, gestureState: PanResponderGestureState): void => {
    const horizontalDistance = IS_RTL ? -gestureState.dx : gestureState.dx;
    if (this._isSwipingRightFromClosed(gestureState)) {
      this.props.onOpen && this.props.onOpen();
      this._animateBounceBack(RIGHT_SWIPE_BOUNCE_BACK_DURATION);
    } else if (this._shouldAnimateRemainder(gestureState)) {
      if (horizontalDistance < 0) {
        // Swiped left
        this.props.onOpen && this.props.onOpen();
        this._animateToOpenPositionWith(gestureState.vx, horizontalDistance);
      } else {
        // Swiped right
        this.props.onClose && this.props.onClose();
        this._animateToClosedPosition();
      }
    } else {
      if (this._previousLeft === CLOSED_LEFT_POSITION) {
        this._animateToClosedPosition();
      } else {
        this._animateToOpenPosition();
      }
    }

    this.props.onSwipeEnd && this.props.onSwipeEnd();
  };

  private _panResponder = PanResponder.create({
    onMoveShouldSetPanResponderCapture: this._handleMoveShouldSetPanResponderCapture,
    onPanResponderGrant: this._handlePanResponderGrant,
    onPanResponderMove: this._handlePanResponderMove,
    onPanResponderRelease: this._handlePanResponderEnd,
    onPanResponderTerminationRequest: this._onPanResponderTerminationRequest,
    onPanResponderTerminate: this._handlePanResponderEnd,
    onShouldBlockNativeResponder: () => false,
  });

  private _previousLeft = CLOSED_LEFT_POSITION;
  private _timeoutID: ReturnType<typeof setTimeout> | null = null;

  override state: State = {
    currentLeft: new Animated.Value(this._previousLeft),
    isSwipeableViewRendered: false,
    rowHeight: null,
  };

  override componentDidMount(): void {
    if (this.props.shouldBounceOnMount) {
      /**
       * Do the on mount bounce after a delay because if we animate when other
       * components are loading, the animation will be laggy
       */
      this._timeoutID = setTimeout(() => {
        this._animateBounceBack(ON_MOUNT_BOUNCE_DURATION);
      }, ON_MOUNT_BOUNCE_DELAY);
    }
  }

  override componentDidUpdate(prevProps: Readonly<SwipeableRowProps>): void {
    /**
     * Closing is the only change of isOpen the row animates: it opens by a
     * swipe, which this component animates itself.
     */
    const wasOpen = prevProps.isOpen ?? false;
    const isOpen = this.props.isOpen ?? false;

    if (wasOpen && !isOpen) {
      this._animateToClosedPosition();
    }
  }

  override componentWillUnmount(): void {
    if (this._timeoutID != null) {
      clearTimeout(this._timeoutID);
    }
  }

  override render(): ReactNode {
    // The view hidden behind the main view
    const slideOutView =
      this.state.isSwipeableViewRendered && this.state.rowHeight ? (
        <View style={[styles.slideOutContainer, { height: this.state.rowHeight }]}>{this.props.slideoutView}</View>
      ) : undefined;

    // The swipeable item
    const swipeableView = (
      <Animated.View
        onLayout={this._onSwipeableViewLayout}
        style={{ transform: [{ translateX: this.state.currentLeft }] }}
      >
        {this.props.children}
      </Animated.View>
    );

    return (
      <View {...this._panResponder.panHandlers}>
        {slideOutView}
        {swipeableView}
      </View>
    );
  }

  close(): void {
    this.props.onClose && this.props.onClose();
    this._animateToClosedPosition();
  }

  private _onSwipeableViewLayout = (event: LayoutChangeEvent): void => {
    this.setState({
      isSwipeableViewRendered: true,
      rowHeight: event.nativeEvent.layout.height,
    });
  };

  private _isSwipingRightFromClosed(gestureState: PanResponderGestureState): boolean {
    const gestureStateDx = IS_RTL ? -gestureState.dx : gestureState.dx;
    return this._previousLeft === CLOSED_LEFT_POSITION && gestureStateDx > 0;
  }

  private _swipeFullSpeed(gestureState: PanResponderGestureState): void {
    this.state.currentLeft.setValue(this._previousLeft + gestureState.dx);
  }

  private _swipeSlowSpeed(gestureState: PanResponderGestureState): void {
    this.state.currentLeft.setValue(this._previousLeft + gestureState.dx / SLOW_SPEED_SWIPE_FACTOR);
  }

  private _isSwipingExcessivelyRightFromClosedPosition(gestureState: PanResponderGestureState): boolean {
    /**
     * We want to allow a BIT of right swipe, to allow users to know that
     * swiping is available, but swiping right does not do anything
     * functionally.
     */
    const gestureStateDx = IS_RTL ? -gestureState.dx : gestureState.dx;
    return this._isSwipingRightFromClosed(gestureState) && gestureStateDx > RIGHT_SWIPE_THRESHOLD;
  }

  private _animateTo(toValue: number, duration = SWIPE_DURATION, callback: () => void = emptyFunction): void {
    Animated.timing(this.state.currentLeft, {
      duration,
      toValue,
      useNativeDriver: true,
    }).start(() => {
      this._previousLeft = toValue;
      callback();
    });
  }

  private _animateToOpenPosition(): void {
    const maxSwipeDistance = this.props.maxSwipeDistance ?? 0;
    const directionAwareMaxSwipeDistance = IS_RTL ? -maxSwipeDistance : maxSwipeDistance;
    this._animateTo(-directionAwareMaxSwipeDistance);
  }

  private _animateToOpenPositionWith(speed: number, distMoved: number): void {
    /**
     * Ensure the speed is at least the set speed threshold to prevent a slow
     * swiping animation
     */
    const fullSpeed = speed > HORIZONTAL_FULL_SWIPE_SPEED_THRESHOLD ? speed : HORIZONTAL_FULL_SWIPE_SPEED_THRESHOLD;
    const maxSwipeDistance = this.props.maxSwipeDistance ?? 0;
    /**
     * Calculate the duration the row should take to swipe the remaining distance
     * at the same speed the user swiped (or the speed threshold)
     */
    const duration = Math.abs((maxSwipeDistance - Math.abs(distMoved)) / fullSpeed);
    const directionAwareMaxSwipeDistance = IS_RTL ? -maxSwipeDistance : maxSwipeDistance;
    this._animateTo(-directionAwareMaxSwipeDistance, duration);
  }

  private _animateToClosedPosition(duration = SWIPE_DURATION): void {
    this._animateTo(CLOSED_LEFT_POSITION, duration);
  }

  private _animateToClosedPositionDuringBounce = (): void => {
    this._animateToClosedPosition(RIGHT_SWIPE_BOUNCE_BACK_DURATION);
  };

  private _animateBounceBack(duration: number): void {
    /**
     * When swiping right, we want to bounce back past closed position on release
     * so users know they should swipe right to get content.
     */
    const swipeBounceBackDistance = IS_RTL ? -RIGHT_SWIPE_BOUNCE_BACK_DISTANCE : RIGHT_SWIPE_BOUNCE_BACK_DISTANCE;
    this._animateTo(-swipeBounceBackDistance, duration, this._animateToClosedPositionDuringBounce);
  }

  // Ignore swipes due to user's finger moving slightly when tapping
  private _isValidSwipe(gestureState: PanResponderGestureState): boolean {
    const preventSwipeRight = this.props.preventSwipeRight ?? false;
    if (preventSwipeRight && this._previousLeft === CLOSED_LEFT_POSITION && gestureState.dx > 0) {
      return false;
    }

    return Math.abs(gestureState.dx) > HORIZONTAL_SWIPE_DISTANCE_THRESHOLD;
  }

  private _shouldAnimateRemainder(gestureState: PanResponderGestureState): boolean {
    /**
     * If user has swiped past a certain distance, animate the rest of the way
     * if they let go
     */
    const swipeThreshold = this.props.swipeThreshold ?? DEFAULT_SWIPE_THRESHOLD;
    return (
      Math.abs(gestureState.dx) > swipeThreshold || gestureState.vx > HORIZONTAL_FULL_SWIPE_SPEED_THRESHOLD
    );
  }
}

const styles = StyleSheet.create({
  slideOutContainer: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
});

export default SwipeableRow;
