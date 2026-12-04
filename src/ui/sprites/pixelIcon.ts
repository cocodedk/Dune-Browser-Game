// src/ui/sprites/pixelIcon.ts
// Draws a pixel-art grid (spotIconGrids.ts) as square blocks at a
// whole-number scale, snapped to whole canvas pixels, so edges stay crisp.

import { ICON_COLOURS, ICON_GRID_SIZE } from './spotIconGrids'

/**
 * The grid's side, as a share of the circle's width (radius `size`). The grid's
 * corners overhang the ring; the art leaves them empty (spotIcons.test.ts).
 */
const ICON_SHARE = 0.86
const MIN_SCALE = 1

/**
 * Canvas pixels per grid pixel in a circle of radius `size`; never below 1, so
 * an icon in a circle under about 10px across outgrows it.
 */
export function iconScale(size: number): number {
  return Math.max(MIN_SCALE, Math.floor((size * 2 * ICON_SHARE) / ICON_GRID_SIZE))
}

/**
 * Draw `grid` centred on (x, y) in a circle of radius `size`. At the scene's
 * hotspot radius every painted pixel stays inside the ring (spotIcons.test.ts).
 */
export function drawPixelIcon(
  ctx: CanvasRenderingContext2D, grid: readonly string[], x: number, y: number, size: number,
): void {
  const scale = iconScale(size)
  const left = Math.round(x - (ICON_GRID_SIZE * scale) / 2)
  const top = Math.round(y - (ICON_GRID_SIZE * scale) / 2)
  ctx.imageSmoothingEnabled = false
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const colour = ICON_COLOURS[row[c]]
      if (!colour) continue
      ctx.fillStyle = colour
      ctx.fillRect(left + c * scale, top + r * scale, scale, scale)
    }
  })
}
