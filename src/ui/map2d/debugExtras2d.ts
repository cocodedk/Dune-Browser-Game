// src/ui/map2d/debugExtras2d.ts
// The 2D map's debug extras for __DUNE__: renderInfo counts the sprites drawn
// and inspect lists each drawn marker, then each storm patch, as { id, x, y } in
// canvas pixels. Both read the same canvas size, villages and storms drawMap
// draws from (storms through asciiStorm's stormPatches), so they match the frame.

import { positionToCanvas } from './positionToCanvas'
import { stormPatches } from './asciiStorm'
import type { Storm } from '../../game-engine/grey/storms'
import type { DebugHandle, DrawnItem } from '../../runtime/debug/DebugHandle'
import type { Village } from '../../types'

/** Only the size matters, so tests need no real canvas. */
export interface CanvasSize {
  width: number
  height: number
}

/** The markers drawMap draws for these villages on a canvas of this size. */
export function drawnItems(villages: Village[], canvas: CanvasSize | null): DrawnItem[] {
  if (!canvas || canvas.width === 0 || canvas.height === 0) return []
  return villages.map(village => {
    const p = positionToCanvas(village.position, canvas.width, canvas.height)
    return { id: village.id, x: p.x, y: p.y }
  })
}

/** The storm patches drawMap draws on a canvas of this size. */
export function drawnStorms(storms: readonly Storm[], canvas: CanvasSize | null): DrawnItem[] {
  if (!canvas || canvas.width === 0 || canvas.height === 0) return []
  return stormPatches(storms, canvas.width, canvas.height)
}

/** Give the handle 2D renderInfo ({ sprites }) and inspect, read live each call. */
export function wireDebugExtras2d(
  debug: DebugHandle | null,
  getCanvas: () => CanvasSize | null,
  getVillages: () => Village[],
  getStorms: () => readonly Storm[],
): void {
  if (!debug) return
  debug.inspect = () => [...drawnItems(getVillages(), getCanvas()), ...drawnStorms(getStorms(), getCanvas())]
  Object.defineProperty(debug, 'renderInfo', {
    get: () => ({ sprites: drawnItems(getVillages(), getCanvas()).length }),
    enumerable: true,
    configurable: true,
  })
}
