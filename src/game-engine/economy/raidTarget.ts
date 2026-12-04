// src/game-engine/economy/raidTarget.ts
// Which pledged wreck the next Harkonnen raid falls on. Pure, so the raid
// clock and the act-2 banner read one rule.

import type { WorldState } from '../../types'
import type { WreckState } from '../wreck/types'

type RaidWorld = Pick<WorldState, 'wrecks' | 'troopGroups'>

/** Garrison strength at a place: crew size weighted by military skill. */
function strengthAt(world: RaidWorld, villageId: string): number {
  return world.troopGroups
    .filter(g => g.locationId === villageId)
    .reduce((sum, g) => sum + g.size * (g.skills.military / 100), 0)
}

/**
 * Deterministic target choice: the raid falls on the least defended pledged
 * wreck, the first one on a tie, which rewards the player for spreading cover
 * rather than stacking one. Null when no wreck is pledged.
 */
export function raidTarget(world: RaidWorld): WreckState | null {
  const pledged = world.wrecks.filter(s => s.pledgedToPlayer)
  if (pledged.length === 0) return null
  return pledged.reduce((weakest, s) =>
    strengthAt(world, s.villageId) < strengthAt(world, weakest.villageId) ? s : weakest,
  pledged[0])
}
