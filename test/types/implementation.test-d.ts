/**
 * Checks that the classes and entry point the package builds from `src/` are
 * the ones `index.d.ts` declares. Checked by `npm run typecheck` and never run.
 */
import type * as Declared from '../..';
import type { default as DeclaredSwipeableFlatList, SwipeableRow as DeclaredSwipeableRow } from '../..';
import * as Entry from '../../src/index';
import SwipeableFlatList from '../../src/Swipeable/SwipeableFlatList';
import SwipeableRow from '../../src/Swipeable/SwipeableRow';
import { assert, type Equals } from './assert';

// The row the package ships has the constructor and instance index.d.ts declares.
export const row: typeof DeclaredSwipeableRow = SwipeableRow;

// So does the list, for any item type.
export const list: typeof DeclaredSwipeableFlatList = SwipeableFlatList;

// The entry point exports the two components index.d.ts declares, and nothing else.
assert<Equals<keyof typeof Entry, keyof typeof Declared>>();
export const entryList: typeof DeclaredSwipeableFlatList = Entry.default;
export const entryRow: typeof DeclaredSwipeableRow = Entry.SwipeableRow;
