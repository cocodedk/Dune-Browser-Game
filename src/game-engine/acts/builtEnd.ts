// src/game-engine/acts/builtEnd.ts
// Saltglass SEND: the built game ends at the end of act 2. Acts 3 and 4
// cannot be played yet (docs/PRD/saltglass/08-acts-3-4-measured.md), so the
// day runner (economy/actRun.ts) stops at LAST_BUILT_ACT: when its goals are
// met it sets BUILT_END_FLAG once instead of starting the next act.
// evaluateActTransition stays as it is; the stop is the runner's.

import type { ActId } from './transitions'

/** The last act the game has content for. */
export const LAST_BUILT_ACT: ActId = 'act2'

/** world.flags key: the player has met the last built act's goals. */
export const BUILT_END_FLAG = 'game.builtEnd'
/** BUILT_END_FLAG's value once the goals are met and the card is open. */
export const BUILT_END_REACHED = 1
/** BUILT_END_FLAG's value once the player has closed the card. */
export const BUILT_END_CLOSED = 2

type Flags = Readonly<Record<string, boolean | number>>

/** Whether the player has finished everything built so far. */
export function builtEndReached(flags: Flags): boolean {
  const value = flags[BUILT_END_FLAG]
  return value === BUILT_END_REACHED || value === BUILT_END_CLOSED
}

/** Whether the end-of-built-game card is still open. */
export function builtEndCardOpen(flags: Flags): boolean {
  return flags[BUILT_END_FLAG] === BUILT_END_REACHED
}
