// src/game-engine/dialogue/dialogueFlags.ts
// The flags a conversation gate reads: the saved flags plus facts derived
// from the world at read time.
//
// Derived keys are never stored. A stored crew count would be wrong for a
// save made before it existed and after a crew is lost; reading
// world.troopGroups each time is always right and leaves the save shape alone.

import type { WorldState } from '../../types'
import type { FlagStore, FlagValue } from './conditions'

/** A copy of world.flags with the derived keys set. world.flags is not touched. */
export function dialogueFlags(world: WorldState): FlagStore {
  const flags: Record<string, FlagValue | undefined> = { ...world.flags }
  flags['crews.count'] = world.troopGroups.length
  return flags
}
