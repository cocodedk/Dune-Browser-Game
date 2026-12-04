// src/ui/map2d/mapHover.ts
// Which mark on the 2D map is under the pointer, and its one-line hint. Each
// mark is hit-tested at the point the map draws it, from the same helpers.
// Topmost and smallest first: traveller, crew, field, place, route, storm,
// so a large storm drawn underneath never hides what sits inside it. Pure.

import type { Village, WorldState } from '../../types'
import { positionToCanvas, type Point } from './positionToCanvas'
import { crewIcons, fieldIcons } from './worldIcons'
import { CREW_RADIUS_PX, FIELD_HALF_PX, crewPoint } from './drawWorld'
import { travelMarker } from './travelMarker'
import { PLAYER_RADIUS_PX } from './drawPlayerMarker'
import { knownRoutes } from './mapRoutes'
import { stormPatches, stormRadiusPx } from './asciiStorm'
import { CREW_HINT, STORM_HINT, fieldHint, routeHint, travellerHint } from './mapHints'
import { placeHint } from './placeHint'

/** A pointer this close to a place marker's centre is over it; a click there picks it too. */
const PICK_RADIUS_PX = 18
/** Extra pixels round a small mark (crew, field, traveller) that still count as over it. */
const SMALL_MARK_SLACK_PX = 2
/** A pointer this close to a route line is over it. */
const ROUTE_HIT_PX = 4

const near = (a: Point, b: Point, radius: number) => Math.hypot(a.x - b.x, a.y - b.y) <= radius

/** Distance from p to the segment a-b. */
function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** The place whose marker is nearest p within PICK_RADIUS_PX, if any. */
export function placeAt(villages: readonly Village[], p: Point, width: number, height: number): Village | null {
  let best: Village | null = null
  let bestDistance = PICK_RADIUS_PX
  for (const village of villages) {
    const c = positionToCanvas(village.position, width, height)
    const distance = Math.hypot(c.x - p.x, c.y - p.y)
    if (distance <= bestDistance) {
      best = village
      bestDistance = distance
    }
  }
  return best
}

/** The line for the mark under canvas point (x, y), or null when the pointer is over bare sand. */
export function markHint(world: WorldState, width: number, height: number, x: number, y: number): string | null {
  const p = { x, y }
  const at = (point: Point) => positionToCanvas(point, width, height)
  const place = (id: string | null) => world.villages.find(v => v.id === id)

  const { player } = world
  const target = player.state === 'traveling' ? place(player.travelTarget) : undefined
  const marker = travelMarker(world)
  if (target && marker && near(p, at(marker), PLAYER_RADIUS_PX + SMALL_MARK_SLACK_PX)) return travellerHint(target)

  if (crewIcons(world).some(crew => near(p, crewPoint(crew, width, height), CREW_RADIUS_PX + SMALL_MARK_SLACK_PX))) return CREW_HINT
  const field = fieldIcons(world).find(f => near(p, at(f), FIELD_HALF_PX + SMALL_MARK_SLACK_PX))
  if (field) return fieldHint(field.id, field.exhausted)

  const hit = placeAt(world.villages, p, width, height)
  if (hit) return placeHint(hit, !target && hit.id === player.location)

  for (const route of knownRoutes(world.villages)) {
    const a = place(route.from)
    const b = place(route.to)
    if (a && b && segmentDistance(p, at(a.position), at(b.position)) <= ROUTE_HIT_PX) return routeHint(a.name, b.name)
  }

  const radius = stormRadiusPx(width)
  return stormPatches(world.storms, width, height).some(patch => near(p, patch, radius)) ? STORM_HINT : null
}
