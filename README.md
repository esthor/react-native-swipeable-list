# react-native-swipeable-list

[![npm version](https://img.shields.io/npm/v/react-native-swipeable-list?color=brightgreen)](https://www.npmjs.com/package/react-native-swipeable-list)
[![Downloads](https://img.shields.io/npm/dm/react-native-swipeable-list.svg?sanitize=true)](https://npmcharts.com/compare/react-native-swipeable-list?minimal=true)
![License](https://img.shields.io/npm/l/react-native-swipeable-list?color=brightgreen)
![PRs](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)

A zero-dependency, Swipeable FlatList for React-Native with Quick Actions, Gestures, and Animations.

![animated screenshot of a swipeable flatlist email inbox mockup using react-native-swipeable-list](images/react-native-swipeable-list-demo2.gif)

## Usage

1. Install the package in your project: `npm install react-native-swipeable-list` or `yarn add react-native-swipeable-list`

2. Import the component into your component: `import SwipeableFlatList from 'react-native-swipeable-list';`

3. Pass it a data array, a `renderItem` and a `keyExtractor`, which it requires. It takes the [props of React Native's `FlatList`](https://reactnative.dev/docs/flatlist).

It can be passed additional props:

- `renderQuickActions` - Callback method to render the view that will be unveiled on swipe. It gets the same `item` and `index` as `renderItem`, which will be very useful for performing actions on your items. A row whose quick actions are falsy can't be swiped. Type `(info) => ReactNode`

- `maxSwipeDistance` - Maximum distance to open to after a swipe, in pixels. Pass a function of the row for quick actions of varying width. Type `number | (info => number)`

- `bounceFirstRowOnMount` (default = `true`) - To alert the user that swiping is possible, the first swipeable row bounces after the list mounts. Type `boolean`. Earlier versions of this README called it `shouldBounceOnMount`, which a list ignores.

At most one row is open at a time, and scrolling the list closes it. A ref to the list holds the `SwipeableFlatList`; its `_flatListRef` is the `FlatList` it renders.

### SwipeableRow

`import { SwipeableRow } from 'react-native-swipeable-list';` is a single swipeable row, for use outside a list. It takes `slideoutView` (the quick actions), `maxSwipeDistance`, `swipeThreshold` (default = `30`), `isOpen`, `preventSwipeRight`, `shouldBounceOnMount`, `onOpen`, `onClose`, `onSwipeStart` and `onSwipeEnd`. Calling `close()` on its ref closes the row.

### TypeScript

The package ships its own types. `SwipeableFlatList` is generic over the item type, so `renderItem`, `renderQuickActions`, `maxSwipeDistance` and `keyExtractor` are typed from `data`. `SwipeableFlatListProps` and `SwipeableRowProps` are exported too.

## Example

Check out the example in the `/examples` folder. Clone this repo, then `cd examples/SwipeableListExampleApp && yarn install && yarn start`, and then either `yarn ios` or `yarn android` to get the app up and running locally. Play with the code and see what you can do! 😎

## Development

The source is TypeScript in `src/`, checked under the strictest compiler settings. `npm run build` compiles it into the JavaScript the package ships, and the built files stay committed. Run `npm run typecheck` and `npm test` before opening a pull request; [AGENTS.md](AGENTS.md) has the rest.

## History & Shoutouts

Started from the `SwipeableFlatList` component that was removed from react-native's experimental libraries. (See: <https://github.com/facebook/react-native/commit/9ca7989f60cc8137705effeaad0f128fa73ed2e4>)
