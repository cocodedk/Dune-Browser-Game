// src/ui/map2d/travelMarker.ts
// Where the 2D map draws the player: at the current place, or along the
// straight line to the destination by the engine's own travel progress, so
// the marker reaches the destination exactly when the engine says it arrived.
// Pure.

import { currentTravelProgress } from '../../game-engine/TravelSystem'
import type { WorldState } from '../../types'
import type { Point } from './positionToCanvas'

/** The player's position in source space, or null if their place is unknown. */
export function travelMarker(world: WorldState): Point | null {
  const { player, villages } = world
  const origin = villages.find(v => v.id === player.location)
  if (!origin) return null
  const target = player.state === 'traveling' && player.travelTarget !== null
    ? villages.find(v => v.id === player.travelTarget)
    : undefined
  if (!target) return { x: origin.position.x, y: origin.position.y }
  const progress = currentTravelProgress(world)
  return {
    x: origin.position.x + (target.position.x - origin.position.x) * progress,
    y: origin.position.y + (target.position.y - origin.position.y) * progress,
  }
}
