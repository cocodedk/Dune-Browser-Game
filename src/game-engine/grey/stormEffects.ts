// src/game-engine/grey/stormEffects.ts
// PURE rules for what a Grey storm does as it passes: it buries harvester
// crews close to its path, and it leaves one glass field behind that fades.
// economy/harvestRun.ts applies them to world state.

import { SOURCE_WIDTH } from '../../data/mapSize'
import { advanceStorm, STORM_RADIUS, type Storm } from './storms'
import type { GlassField } from '../troops/types'

export interface Point {
  x: number
  y: number
}

/**
 * Days a storm field lasts. Taken from the old WORMSIGN_DAYS (6,
 * worms/wormsign.ts, deleted in S38): the days a worm's mark stayed on the
 * map, now the days a storm's glass does.
 */
export const STORM_FIELD_DAYS = 6

/**
 * Density of a storm field: the mean density of a prospecting field find
 * (troops/prospect.ts resolveFind) at the mean region richness 44.47, which
 * is 30 + 13.34 + 0.5 x (60 - 13.34) = 66.7. Balance is S111's.
 */
export const STORM_FIELD_DENSITY = 67

/** Capacity per point of density, as every authored field (data/glassFields.ts). */
export const FIELD_CAPACITY_PER_DENSITY = 8

/**
 * Where a field with no place on the map sits: prospecting finds are stored
 * here today (economy/prospectRun.ts). No storm can reach such a field.
 */
export const UNPLACED_POSITION: Readonly<Point> = { x: 0, y: 0 }

/** True when a field has a real place on the map that a storm can reach. */
export function hasMapPlace(point: Point): boolean {
  return point.x !== UNPLACED_POSITION.x || point.y !== UNPLACED_POSITION.y
}

/** A storm leaves its glass where its path crosses the middle of the map. */
export const GLASS_DROP_X = SOURCE_WIDTH / 2

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  const t = lengthSq === 0
    ? 0
    : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/**
 * True when any storm passes within STORM_RADIUS of the point today. Tests
 * the whole day's path, from where the storm stands to where it will stand,
 * not only its end point: a storm stands at just six places on its way
 * across.
 */
export function underStorm(storms: readonly Storm[], point: Point): boolean {
  return storms.some(s => distanceToSegment(point, s, advanceStorm(s)) <= STORM_RADIUS)
}

/**
 * How much of a storm field is left, 1 (just formed) to 0 (gone). The old
 * wormsign fade: squared, so a fresh field stays rich for a while, then goes
 * quickly.
 */
export function stormFieldStrength(bornDay: number, day: number): number {
  const age = day - bornDay
  if (age <= 0) return 1
  if (age >= STORM_FIELD_DAYS) return 0
  const left = 1 - age / STORM_FIELD_DAYS
  return left * left
}

/** Where a storm leaves its glass today, or null when it does not cross GLASS_DROP_X today. */
export function glassDrop(storm: Storm): Point | null {
  const next = advanceStorm(storm)
  if (storm.x >= GLASS_DROP_X || next.x < GLASS_DROP_X) return null
  return { x: GLASS_DROP_X, y: storm.y + Math.tan(storm.heading) * (GLASS_DROP_X - storm.x) }
}

function nearestId(point: Point, places: readonly { id: string; position: Point }[]): string {
  let best = places[0]
  for (const place of places) {
    const d = Math.hypot(place.position.x - point.x, place.position.y - point.y)
    if (d < Math.hypot(best.position.x - point.x, best.position.y - point.y)) best = place
  }
  return best.id
}

/**
 * One day of storm glass: every storm field fades (its remaining glass is
 * capped at its strength, so a gone field is spent like any other), and each
 * storm crossing the middle of the map today leaves a new field, named for
 * the nearest place. `places` are the villages, whose ids are region ids.
 */
export function stormFieldsDay(
  fields: readonly GlassField[],
  storms: readonly Storm[],
  places: readonly { id: string; position: Point }[],
  day: number,
): { fields: GlassField[]; added: GlassField[] } {
  const faded = fields.map(f => f.bornDay === undefined
    ? f
    : { ...f, remaining: Math.min(f.remaining, f.capacity * stormFieldStrength(f.bornDay, day)) })
  const added: GlassField[] = []
  for (const storm of storms) {
    const position = glassDrop(storm)
    if (!position) continue
    const regionId = nearestId(position, places)
    const capacity = STORM_FIELD_DENSITY * FIELD_CAPACITY_PER_DENSITY
    added.push({
      id: `field_${regionId}_glass_${faded.length + added.length}`,
      regionId,
      position,
      discovered: true,
      density: STORM_FIELD_DENSITY,
      capacity,
      remaining: capacity,
      bornDay: day,
    })
  }
  return { fields: [...faded, ...added], added }
}
