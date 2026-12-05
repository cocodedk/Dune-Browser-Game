// src/ui/builtEndCopy.ts
// Saltglass SEND: every word the player reads once the built game ends at
// the end of act 2 (game-engine/acts/builtEnd.ts). PURE: the card and the
// banner read their text from here, so a unit test can check it.

import type { WorldState } from '../types'
import { maxWater } from '../game-engine/theReturn/theReturn'
import { pledgedCount } from '../game-engine/wreck/assignTask'

export const BUILT_END_TITLE = 'You have reached the end of the game so far'
export const BUILT_END_BUTTON = 'Keep playing'
/** The banner's line once the built game has ended. */
export const BUILT_END_BANNER =
  'You have finished everything built so far. Acts 3 and 4 are still being made. You can keep playing.'

/** What the player achieved by the end of act 2. */
export interface BuiltEndStats { clans: number; water: number; charisma: number }

export function builtEndStats(world: WorldState): BuiltEndStats {
  return {
    clans: pledgedCount(world.wrecks),
    water: Math.floor(maxWater(world.returnState)),
    charisma: Math.floor(world.charisma),
  }
}

/** The card's lines: what is done, what was achieved, what comes next. */
export function builtEndLines(stats: BuiltEndStats): string[] {
  return [
    'You have finished act 2, and with it everything built in the game so far.',
    `Clans pledged to you: ${stats.clans}. Water in your wettest region: ${stats.water}. Charisma: ${stats.charisma}.`,
    'Acts 3 and 4 are still being made.',
    'You can keep playing: your crews keep working, and each tithe still falls due.',
  ]
}
