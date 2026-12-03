// e2e/screens2dHelpers.ts
// Shared checks for the S120 2D screen specs: the canvas's layout box, the
// marker rectangles the map draws, and rectangle overlap.

import type { Page } from '@playwright/test'
import { INITIAL_VILLAGES } from '../src/data/villages'
import { positionToCanvas } from '../src/ui/map2d/positionToCanvas'
import { MARKER_RADIUS_PX } from '../src/ui/map2d/mapStyle'

/** How far, in px, a centred box, message or banner may sit from the viewport's centre (S132). */
export const CENTRE_TOLERANCE_PX = 2

export interface Box { x: number; y: number; width: number; height: number }

/** Room under a marker for its name: the label gap plus one 13px line, rounded up. */
const LABEL_DEPTH_PX = 20
/** Half the widest place name's drawn width, rounded up ("The Tern's Keel" at 13px). */
const LABEL_HALF_WIDTH_PX = 60

/** The 2D canvas's layout box in page pixels. */
export async function canvasBox(page: Page): Promise<Box> {
  const box = await page.locator('#scene-container canvas').boundingBox()
  if (!box) throw new Error('2D map canvas has no layout box')
  return box
}

/** Every place's marker and label, as page rectangles. */
export function markerBoxes(canvas: Box): Box[] {
  return INITIAL_VILLAGES.map(v => {
    const p = positionToCanvas(v.position, canvas.width, canvas.height)
    return {
      x: canvas.x + p.x - LABEL_HALF_WIDTH_PX,
      y: canvas.y + p.y - MARKER_RADIUS_PX,
      width: LABEL_HALF_WIDTH_PX * 2,
      height: MARKER_RADIUS_PX + LABEL_DEPTH_PX,
    }
  })
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

/** Wait two frames, so the canvas shows the frame after a mode change. */
export async function settleFrames(page: Page): Promise<void> {
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
}
