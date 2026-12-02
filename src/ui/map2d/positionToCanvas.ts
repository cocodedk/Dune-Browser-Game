// src/ui/map2d/positionToCanvas.ts
// Maps an engine position (800x500 source space) onto a canvas of any size.
// Pure: the 2D map draws and hit-tests with the same numbers.

import { SOURCE_WIDTH, SOURCE_HEIGHT } from '../../data/mapSize'

export interface Point {
  x: number
  y: number
}

/** Scale a source-space position to a canvas that is `width` x `height` pixels. */
export function positionToCanvas(position: Point, width: number, height: number): Point {
  return {
    x: (position.x / SOURCE_WIDTH) * width,
    y: (position.y / SOURCE_HEIGHT) * height,
  }
}
