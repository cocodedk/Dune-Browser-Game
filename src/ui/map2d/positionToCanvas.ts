// src/ui/map2d/positionToCanvas.ts
// Maps an engine position (800x500 source space, stretched vertically to every place) onto a canvas of any size.
// Pure: the 2D map draws and hit-tests with the same numbers.
// The top band is kept clear for the objective banner and the completed-step
// list beside it; the bottom band for the travel Skip button and the hint line.
// No marker or label is drawn under either.

import { SOURCE_WIDTH, SOURCE_HEIGHT } from '../../data/mapSize'
import { INITIAL_VILLAGES } from '../../data/villages'
import { BAND_CLEARANCE_PX, bannerBottomPx } from '../centreBand'

export interface Point {
  x: number
  y: number
}

/**
 * The source rows the map shows: the 800x500 space, stretched to the highest
 * and lowest place (some wider places sit above y 0 or below y 500).
 */
const PLACE_ROWS = INITIAL_VILLAGES.map(v => v.position.y)
export const SOURCE_TOP = Math.min(0, ...PLACE_ROWS)
export const SOURCE_BOTTOM = Math.max(SOURCE_HEIGHT, ...PLACE_ROWS)

/** The bottom band: the Skip row (24px off the floor, ~30px tall) plus a marker's label below it. */
export const MAP_BOTTOM_RESERVE_PX = 90

/**
 * The completed-step list's floor (ObjectivePanel.tsx: top 72px, at most six
 * 16px rows) plus a marker's radius. On a short window the banner, whose top
 * is 10vh, ends above it.
 */
export const STEP_LIST_FLOOR_PX = 180

/** The top of the area places are drawn in, on a canvas `height` pixels tall. */
export function mapTopPx(height: number): number {
  return Math.max(bannerBottomPx(height) + BAND_CLEARANCE_PX, STEP_LIST_FLOOR_PX)
}

/** Scale a source-space position to a canvas that is `width` x `height` pixels. */
export function positionToCanvas(position: Point, width: number, height: number): Point {
  const top = mapTopPx(height)
  const usable = Math.max(height - top - MAP_BOTTOM_RESERVE_PX, 0)
  return {
    x: (position.x / SOURCE_WIDTH) * width,
    y: top + ((position.y - SOURCE_TOP) / (SOURCE_BOTTOM - SOURCE_TOP)) * usable,
  }
}
