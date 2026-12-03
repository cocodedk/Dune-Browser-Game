// src/game-engine/grey/storms.ts
// PURE Grey storm state: where each storm is, and how it moves each day.
//
// The Grey replaces the worms (world bible). A storm enters on the west edge,
// crosses the map on a fixed heading and is dropped once it leaves. Effects
// on crews and the glass a storm leaves behind are S39's.

import { SOURCE_WIDTH, SOURCE_HEIGHT } from '../../data/mapSize'
import type { RngService } from '../rng/rng'

export interface Storm {
  /** Unique per campaign: the rng step the storm was spawned at. */
  id: string
  /** Canvas-space position, the same space as Village.position. */
  x: number
  y: number
  /** Radians; 0 points east, positive turns towards +y. */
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

/** Canvas units a storm moves each day. */
export const STORM_SPEED = SOURCE_WIDTH / STORM_CROSSING_DAYS

/** Widest angle off due east a storm may enter at, so every storm crosses. */
export const STORM_MAX_HEADING = Math.PI / 4

/** Rng draws stepStorms takes every day, whether a storm spawns or not. */
export const STORM_DRAWS_PER_DAY = 3

function inside(storm: Storm): boolean {
  return storm.x >= 0 && storm.x <= SOURCE_WIDTH && storm.y >= 0 && storm.y <= SOURCE_HEIGHT
}

/**
 * Move every storm one day along its heading, drop those that left the map,
 * then maybe spawn one on the west edge. Always draws STORM_DRAWS_PER_DAY
 * times, so a day's rng step count never depends on the weather.
 */
export function stepStorms(storms: readonly Storm[], rng: RngService): Storm[] {
  const id = `storm_${rng.state().step}`
  const spawnRoll = rng.next()
  const entryRoll = rng.next()
  const headingRoll = rng.next()

  const moved = storms
    .map(s => ({
      ...s,
      x: s.x + Math.cos(s.heading) * STORM_SPEED,
      y: s.y + Math.sin(s.heading) * STORM_SPEED,
    }))
    .filter(inside)

  if (spawnRoll >= STORM_SPAWN_CHANCE) return moved
  return [...moved, {
    id,
    x: 0,
    y: entryRoll * SOURCE_HEIGHT,
    heading: (headingRoll * 2 - 1) * STORM_MAX_HEADING,
  }]
}
