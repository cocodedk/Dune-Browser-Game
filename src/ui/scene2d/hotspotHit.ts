// src/ui/scene2d/hotspotHit.ts
// Where a location hotspot sits on the 2D canvas, and which one a click hits.
// Pure: the scene draws and hit-tests with the same numbers.

import type { Hotspot } from '../../scene/location/locationDefs'
import type { Point } from '../map2d/positionToCanvas'

/** A click this close to a hotspot's centre, in canvas pixels, hits it. */
export const HOTSPOT_RADIUS_PX = 28

/** A hotspot's centre on a `width` x `height` canvas; hotspot y counts from the bottom. */
export function hotspotToCanvas(spot: Hotspot, width: number, height: number): Point {
  return { x: spot.x * width, y: (1 - spot.y) * height }
}

/** The hotspot nearest canvas point (x, y) within HOTSPOT_RADIUS_PX, or null. */
export function hotspotAtPoint(
  spots: readonly Hotspot[], x: number, y: number, width: number, height: number,
): Hotspot | null {
  let best: Hotspot | null = null
  let bestDistance = HOTSPOT_RADIUS_PX
  for (const spot of spots) {
    const p = hotspotToCanvas(spot, width, height)
    const distance = Math.hypot(p.x - x, p.y - y)
    if (distance <= bestDistance) {
      best = spot
      bestDistance = distance
    }
  }
  return best
}
