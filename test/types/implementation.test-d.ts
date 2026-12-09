/**
 * Checks that the classes the package builds from `src/` are the ones
 * `index.d.ts` declares. Checked by `npm run typecheck` and never run.
 */
import type { SwipeableRow as DeclaredSwipeableRow } from '../..';
import SwipeableRow from '../../src/Swipeable/SwipeableRow';

// The row the package ships has the constructor and instance index.d.ts declares.
export const row: typeof DeclaredSwipeableRow = SwipeableRow;
