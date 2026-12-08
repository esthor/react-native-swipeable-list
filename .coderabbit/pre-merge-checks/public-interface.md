---
id: public-interface
name: Public interface
mode: error
exclude:
  - "examples/**"
  - "images/**"
---

Code written against the published 0.1.2 must keep working, unchanged, while this library is rewritten. Its public interface is everything a consumer reaches through the package's entry points:

- the default export, `SwipeableFlatList`, and the named export, `SwipeableRow`
- each prop they accept, including the `FlatList` props that `SwipeableFlatList` passes through, with its type, default and accepted values
- each callback they call, with its arguments and when it fires
- what a ref to either component gives a consumer
- what a consumer sees: what renders, when a row's quick actions open and close, and how swipes, bounces and animations respond
- what installing it requires: its dependencies and peer dependencies, their version ranges, and the React and React Native versions it supports

Fail when the pull request changes any of these without naming the change, and why, in its description. That includes removing or renaming an export, prop or callback argument; changing a default or an accepted value; changing when a callback fires or what it receives; changing visible behavior; narrowing a supported version range; and adding a required dependency or peer dependency.

Pass when the pull request leaves the interface as it is, or when its description names each change and why. Additions that keep existing code working pass without a note, such as an optional prop whose default keeps today's behavior, or type definitions that describe today's behavior.
