// src/game-engine/grey/storms.ts
// PURE Grey storm state: where each storm is, and how it moves each day.
//
// The Grey replaces the worms (world bible). A storm enters on the west edge,
// moves east a fixed distance a day while drifting north or south by its
// heading, and is dropped once it passes the east edge. Effects
// on crews and the glass a storm leaves behind are S39's.

import { SOURCE_WIDTH, SOURCE_HEIGHT } from '../../data/mapSize'
import type { RngService } from '../rng/rng'

export interface Storm {
  /** Unique per campaign: the rng step the storm was spawned at. */
  id: string
  /** Canvas-space position, the same space as Village.position. */
  x: number
  y: number
  /** Radians off due east; positive drifts towards +y. Sets drift only. */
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

/** Widest angle off due east a storm may drift at. */
export const STORM_MAX_HEADING = Math.PI / 4

/** Rng draws stepStorms takes every day, whether a storm spawns or not. */
export const STORM_DRAWS_PER_DAY = 3

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Move every storm one day east, drifting by its heading but held between
 * the north and south edges, so each crosses in STORM_CROSSING_DAYS. Drop
 * those that reached the east edge, then maybe spawn one on the west edge. Always
 * draws STORM_DRAWS_PER_DAY times, so a day's rng step count never depends
 * on the weather.
 */
export function stepStorms(storms: readonly Storm[], rng: RngService): Storm[] {
  const id = `storm_${rng.state().step}`
  const [spawnRoll, entryRoll, headingRoll] =
    Array.from({ length: STORM_DRAWS_PER_DAY }, () => rng.next())

  const moved = storms
    .map(s => ({
      ...s,
      x: s.x + STORM_SPEED,
      y: clamp(s.y + Math.tan(s.heading) * STORM_SPEED, 0, SOURCE_HEIGHT),
    }))
    .filter(s => s.x < SOURCE_WIDTH)

  if (spawnRoll >= STORM_SPAWN_CHANCE) return moved
  return [...moved, {
    id,
    x: 0,
    y: entryRoll * SOURCE_HEIGHT,
    heading: (headingRoll * 2 - 1) * STORM_MAX_HEADING,
  }]
}
