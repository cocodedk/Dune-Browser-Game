// src/game-engine/grey/storms.ts
// PURE Grey storm state: where each storm is, and how it moves each day.
//
// The Grey replaces the worms (world bible). A storm enters at a point on the
// west edge, heads for a point on the east edge, moves east a fixed distance a
// day and is dropped once it reaches the east edge. What a storm does to
// crews and the glass it leaves behind are in grey/stormEffects.ts.

import { SOURCE_WIDTH, SOURCE_HEIGHT } from '../../data/mapSize'
import type { RngService } from '../rng/rng'

export interface Storm {
  /** Unique per campaign: the rng step the storm was spawned at. */
  id: string
  /** Canvas-space position, the same space as Village.position. */
  x: number
  y: number
  /** Radians off due east, towards +y when positive: entry to exit point. */
  heading: number
}

/**
 * Daily chance a new storm spawns. Set so new glass fields appear at today's
 * rate, with one glass field per storm (S39 inherits this mapping).
 *
 * Today the only source of new fields is prospecting (economy/prospectRun.ts):
 * findChance(skill 25, mean region richness 44.47, no tutor) =
 * 0.08 + 25 * 0.002 + 44.47 * 0.001 = 0.1745 a day, times the 0.7 field share
 * of resolveFind = 0.1221 new fields a day, about one every 8.2 days. Skill 25
 * is the starting crew's (data/troopGroups.ts); 44.47 is the mean spice of the
 * 19 regions in data/regions.json. storms.test.ts recomputes it from those.
 */
export const STORM_SPAWN_CHANCE = 0.1221

/**
 * Days a storm takes to cross the map west to east. Taken from the old
 * WORMSIGN_DAYS (6, worms/wormsign.ts, deleted here): the days a worm's mark
 * stayed on the map, now the days a storm does.
 */
export const STORM_CROSSING_DAYS = 6

/** Canvas units a storm moves east each day, whatever its heading. */
export const STORM_SPEED = SOURCE_WIDTH / STORM_CROSSING_DAYS

/**
 * A storm's reach in source units (the 800 x 500 map): it buries crews this
 * close to its path. The map draws it this wide; drawn round in pixels, the
 * patch reaches further north and south than it buries.
 */
export const STORM_RADIUS = 40

/** Rng draws stepStorms takes every day, whether a storm spawns or not. */
export const STORM_DRAWS_PER_DAY = 3

/** Where a storm stands one day on: STORM_SPEED east, along its heading. */
export function advanceStorm(storm: Storm): Storm {
  return {
    ...storm,
    x: storm.x + STORM_SPEED,
    y: storm.y + Math.tan(storm.heading) * STORM_SPEED,
  }
}

/**
 * Move every storm one day east along its heading, so each crosses in
 * STORM_CROSSING_DAYS and, aimed at a point on the east edge, never leaves
 * by the north or south. Drop those that reached the east edge, then maybe
 * spawn one on the west edge. Always
 * draws STORM_DRAWS_PER_DAY times, so a day's rng step count never depends
 * on the weather.
 */
export function stepStorms(storms: readonly Storm[], rng: RngService): Storm[] {
  const id = `storm_${rng.state().step}`
  const [spawnRoll, entryRoll, exitRoll] =
    Array.from({ length: STORM_DRAWS_PER_DAY }, () => rng.next())

  const moved = storms.map(advanceStorm).filter(s => s.x < SOURCE_WIDTH)

  if (spawnRoll >= STORM_SPAWN_CHANCE) return moved
  const entryY = entryRoll * SOURCE_HEIGHT
  const exitY = exitRoll * SOURCE_HEIGHT
  return [...moved, {
    id,
    x: 0,
    y: entryY,
    heading: Math.atan2(exitY - entryY, SOURCE_WIDTH),
  }]
}
