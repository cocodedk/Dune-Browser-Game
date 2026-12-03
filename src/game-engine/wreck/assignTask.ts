// src/game-engine/wreck/assignTask.ts
// Pure functions for pledging wrecks to the player, and counting pledges.
//
// canAssignTask/assignTask (the legacy threshold task system's underlying
// pure mechanism) were removed in WP02e along with their WreckSystem
// wrappers (assignPlayerWreckTask/stopPlayerWreckTask) — see
// legacy-authority-inventory.md category 2.

import type { WreckState } from './types'
import type { VillageId } from '../../types'

/**
 * Immutable update — sets pledgedToPlayer = true on the matching wreck.
 * Idempotent: pledging an already-pledged wreck is a no-op.
 */
export function pledgeWreck(wrecks: WreckState[], villageId: VillageId): WreckState[] {
  return wrecks.map((s) => {
    if (s.villageId !== villageId) return s
    if (s.pledgedToPlayer) return s
    return { ...s, pledgedToPlayer: true }
  })
}

/**
 * Number of wrecks currently pledged.
 *
 * Derived from the list rather than kept as a counter, so a loaded save
 * lands on the true count, not on how many pledge calls happened.
 */
export function pledgedCount(wrecks: readonly WreckState[]): number {
  return wrecks.filter(s => s.pledgedToPlayer).length
}
