/**
 * React Native's Jest preset mocks the native animation module, so animations
 * that use the native driver never move in a test. Running every animation on
 * the JavaScript driver instead lets tests read a row's position as the
 * animation advances under fake timers. Only this choice of driver differs from
 * an app; timing, easing and end values are the library's own.
 */
jest.mock('react-native/src/private/animated/NativeAnimatedHelper', () => {
  const actual = jest.requireActual('react-native/src/private/animated/NativeAnimatedHelper');
  const helper = Object.defineProperties({}, Object.getOwnPropertyDescriptors(actual.default));
  helper.shouldUseNativeDriver = () => false;
  return { __esModule: true, default: helper };
});
