// src/ui/faces/drawFace.ts
// Paints a hand-drawn face grid (data/faces) onto a canvas: one square per
// opaque pixel, at a whole-number scale, with smoothing off, so every
// pixel stays a crisp block.

import type { FaceGrid } from '../../data/faces'
import { FACE_PALETTE, TRANSPARENT } from '../../data/faces/palette'

/**
 * Draw `grid` with its top-left corner at the canvas origin, each pixel
 * `scale` canvas pixels a side. Throws unless `scale` is a whole number of
 * at least 1; does nothing without a context (no canvas, or a unit test).
 */
export function drawFace(
  ctx: CanvasRenderingContext2D | null | undefined, grid: FaceGrid, scale: number,
): void {
  if (!Number.isInteger(scale) || scale < 1) {
    throw new Error(`drawFace needs a whole-number scale of at least 1, not ${scale}`)
  }
  if (!ctx) return
  ctx.imageSmoothingEnabled = false
  grid.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row[x]
      if (key === TRANSPARENT) continue
      ctx.fillStyle = FACE_PALETTE[key].hex
      ctx.fillRect(x * scale, y * scale, scale, scale)
    }
  })
}
