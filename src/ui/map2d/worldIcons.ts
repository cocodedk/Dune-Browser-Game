// src/ui/map2d/worldIcons.ts
// Where the 2D map draws glass fields and crews, in source space. Only what
// the player can see: found fields, and the player's own crews, each at the
// field it harvests or else at the place it stands. Pure.

import type { WorldState } from '../../types'
import type { Point } from './positionToCanvas'

export interface FieldIcon extends Point {
  id: string
  /** Worked out: drawn faded. */
  exhausted: boolean
}

export interface CrewIcon extends Point {
  id: string
  /** How many crews before this one share its spot, so the map can fan them out. */
  slot: number
}

/** Every found glass field. */
export function fieldIcons(world: WorldState): FieldIcon[] {
  return world.glassFields
    .filter(f => f.discovered)
    .map(f => ({ id: f.id, x: f.position.x, y: f.position.y, exhausted: f.remaining <= 0 }))
}

/** Every crew at its harvested field, else at its place; a crew whose spot is unknown is left out. */
export function crewIcons(world: WorldState): CrewIcon[] {
  const icons: CrewIcon[] = []
  const taken = new Map<string, number>()
  for (const group of world.troopGroups) {
    const field = group.task === 'harvest'
      ? world.glassFields.find(f => f.id === group.taskTargetId && f.discovered)
      : undefined
    const spot = field ?? world.villages.find(v => v.id === group.locationId)
    if (!spot) continue
    const key = `${spot.position.x},${spot.position.y}`
    const slot = taken.get(key) ?? 0
    taken.set(key, slot + 1)
    icons.push({ id: group.id, x: spot.position.x, y: spot.position.y, slot })
  }
  return icons
}
