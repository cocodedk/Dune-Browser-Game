// src/ui/map2d/drawWorld.ts
// Draws what the world holds between the places on the 2D map: routes and
// the trip under way (under the place markers), then glass fields and crews
// (over them). Placeholder shapes in the bible palette; no new art.

import { palette } from '../theme'
import { positionToCanvas } from './positionToCanvas'
import { knownRoutes } from './mapRoutes'
import { crewIcons, fieldIcons, type CrewIcon } from './worldIcons'
import { MARKER_RADIUS_PX } from './mapStyle'
import type { Point } from './positionToCanvas'
import type { WorldState } from '../../types'

const ROUTE_ALPHA = 0.35
const ROUTE_WIDTH_PX = 1.5
const ROUTE_DASH_PX = [6, 5]
const TRIP_WIDTH_PX = 2.5
/** A field diamond's half-size and a crew dot's radius, in canvas pixels. */
export const FIELD_HALF_PX = 5
export const CREW_RADIUS_PX = 4
const EXHAUSTED_ALPHA = 0.4
const OUTLINE_PX = 1
/** A crew sits up and right of its spot, so the place or field under it stays visible. */
const CREW_OFFSET_PX = MARKER_RADIUS_PX + CREW_RADIUS_PX
/** Further crews on one spot step right by this much. */
const CREW_STEP_PX = CREW_RADIUS_PX * 2 + 1

/** A crew dot's centre in canvas pixels: up and right of its spot, stepped by its slot. */
export function crewPoint(crew: CrewIcon, width: number, height: number): Point {
  const p = positionToCanvas(crew, width, height)
  return { x: p.x + CREW_OFFSET_PX + crew.slot * CREW_STEP_PX, y: p.y - CREW_OFFSET_PX }
}

function line(ctx: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }): void {
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
}

/** Dashed routes between known places, and the trip being travelled as a solid amber line. */
export function drawRoutes(ctx: CanvasRenderingContext2D, world: WorldState, width: number, height: number): void {
  const at = (id: string | null) => {
    const v = world.villages.find(p => p.id === id)
    return v ? positionToCanvas(v.position, width, height) : null
  }
  ctx.save()
  ctx.strokeStyle = palette.ink
  ctx.globalAlpha = ROUTE_ALPHA
  ctx.lineWidth = ROUTE_WIDTH_PX
  ctx.setLineDash(ROUTE_DASH_PX)
  for (const route of knownRoutes(world.villages)) {
    const a = at(route.from)
    const b = at(route.to)
    if (a && b) line(ctx, a, b)
  }
  const { player } = world
  const from = at(player.location)
  const to = player.state === 'traveling' ? at(player.travelTarget) : null
  if (from && to) {
    ctx.globalAlpha = 1
    ctx.setLineDash([])
    ctx.strokeStyle = palette.amberGlass
    ctx.lineWidth = TRIP_WIDTH_PX
    line(ctx, from, to)
  }
  ctx.restore()
}

/** Found glass fields as teal diamonds and crews as amber dots. */
export function drawFieldsAndCrews(ctx: CanvasRenderingContext2D, world: WorldState, width: number, height: number): void {
  ctx.save()
  ctx.lineWidth = OUTLINE_PX
  ctx.strokeStyle = palette.ink
  for (const field of fieldIcons(world)) {
    const p = positionToCanvas(field, width, height)
    ctx.globalAlpha = field.exhausted ? EXHAUSTED_ALPHA : 1
    ctx.fillStyle = palette.tealDusk
    ctx.beginPath()
    ctx.moveTo(p.x, p.y - FIELD_HALF_PX)
    ctx.lineTo(p.x + FIELD_HALF_PX, p.y)
    ctx.lineTo(p.x, p.y + FIELD_HALF_PX)
    ctx.lineTo(p.x - FIELD_HALF_PX, p.y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = palette.amberGlass
  for (const crew of crewIcons(world)) {
    const p = crewPoint(crew, width, height)
    ctx.beginPath()
    ctx.arc(p.x, p.y, CREW_RADIUS_PX, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}
