# Agent instructions

react-native-swipeable-list is a zero-dependency swipeable `FlatList` for React Native. 0.2.0 is its rewrite in TypeScript for current React Native. 0.1.2 is the last release before it, and code written against 0.1.2 must keep working unchanged.

## The interface contract

0.1.2's public interface is everything a consumer reaches through the package's entry points: the default export, `SwipeableFlatList`, and the named export, `SwipeableRow`, with their props, callbacks, refs and visible behavior, and what installing the package requires. [The Public interface check](.coderabbit/pre-merge-checks/public-interface.md) lists it in full. CodeRabbit fails a pull request that changes it without naming the change, and why, in its description.

- The tests in `test/` describe what 0.1.2 does. A change that makes one fail changes the interface.
- Behavior that may look unintended has its own `0.1.2 quirks` group in each test file. Changing a quirk is a decision: the pull request names it and changes its test.
- `index.d.ts` types the same interface, and `test/types/` checks those types. They describe today's behavior, so they change only when it does.
- The package stays zero-dependency: no runtime dependencies, and no peer dependencies beyond `react` and `react-native`.

## Source and built files

The TypeScript source is in `src/`. `npm run build` compiles it into the files the package ships, such as `Swipeable/SwipeableRow.js`, and the built files stay committed. `npm test` builds first, and the Test workflow fails when a built file differs from what `src/` compiles to or isn't committed, so commit a source change and its built file together.

## Checks

The Test workflow runs these on every pull request. Run them before proposing a change:

```sh
npm ci
npm run typecheck
npm test
```

## Pull requests

- Keep each pull request small and reviewable on its own.
- CodeRabbit reviews every pull request, drafts included. Fix each finding, or answer it with evidence.
- Development files stay out of the npm package. When you add one, add it to `.npmignore`.
- Publishing to npm is the maintainer's call.
