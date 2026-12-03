// src/ui/map2d/drawPlayerMarker.ts
// Draws the player on the 2D map, over the place markers, at travelMarker's
// point. Strategic and flight modes both draw this same map, so the marker
// moves along the route in either.

import { palette } from '../theme'
import { positionToCanvas } from './positionToCanvas'
import { travelMarker } from './travelMarker'
import type { WorldState } from '../../types'

/** Player marker radius in canvas pixels: smaller than a place marker, so both show. */
export const PLAYER_RADIUS_PX = 4
const PLAYER_OUTLINE_PX = 2

/** Draw the player's marker for the current engine state. */
export function drawPlayerMarker(canvas: HTMLCanvasElement, world: WorldState): void {
  const ctx = canvas.getContext('2d')
  const point = travelMarker(world)
  if (!ctx || !point || canvas.width === 0 || canvas.height === 0) return
  const p = positionToCanvas(point, canvas.width, canvas.height)
  ctx.beginPath()
  ctx.arc(p.x, p.y, PLAYER_RADIUS_PX, 0, Math.PI * 2)
  ctx.fillStyle = palette.amberGlass
  ctx.fill()
  ctx.lineWidth = PLAYER_OUTLINE_PX
  ctx.strokeStyle = palette.ink
  ctx.stroke()
}
