// src/ui/map2d/debugExtras2d.ts
// The 2D map's debug extras for __DUNE__: renderInfo counts the sprites drawn
// and inspect lists each drawn marker with its canvas position. Both read the
// same canvas size and villages drawMap draws from, so they match the frame.

import { positionToCanvas } from './positionToCanvas'
import { MARKER_RADIUS_PX } from './drawMap'
import type { DebugHandle, InspectedObject } from '../../runtime/debug/DebugHandle'
import type { Village } from '../../types'

/** Only the size matters, so tests need no real canvas. */
export interface CanvasSize {
  width: number
  height: number
}

/** One marker the map drew, in canvas pixels. */
export interface DrawnItem {
  id: string
  x: number
  y: number
}

const MARKER_TYPE = 'marker'
/** The 2D map is flat: every marker faces up the screen. */
const FLAT_UP: [number, number, number] = [0, 1, 0]

/** The markers drawMap draws for these villages on a canvas of this size. */
export function drawnItems(villages: Village[], canvas: CanvasSize | null): DrawnItem[] {
  if (!canvas || canvas.width === 0 || canvas.height === 0) return []
  return villages.map(village => {
    const p = positionToCanvas(village.position, canvas.width, canvas.height)
    return { id: village.id, x: p.x, y: p.y }
  })
}

function toInspected(village: Village, item: DrawnItem): InspectedObject {
  return {
    name: item.id,
    type: MARKER_TYPE,
    visible: true,
    world: [village.position.x, village.position.y, 0],
    up: FLAT_UP,
    screen: [item.x, item.y],
    screenRadius: MARKER_RADIUS_PX,
  }
}

/** Give the handle 2D renderInfo ({ sprites }) and inspect, read live each call. */
export function wireDebugExtras2d(
  debug: DebugHandle | null,
  getCanvas: () => CanvasSize | null,
  getVillages: () => Village[],
): void {
  if (!debug) return
  debug.inspect = () => {
    const villages = getVillages()
    return drawnItems(villages, getCanvas()).map((item, i) => toInspected(villages[i], item))
  }
  Object.defineProperty(debug, 'renderInfo', {
    get: () => ({ sprites: drawnItems(getVillages(), getCanvas()).length }),
    enumerable: true,
    configurable: true,
  })
}
