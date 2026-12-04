// src/ui/map2d/asciiStorm.ts
// PURE ASCII texture for Grey storms on the 2D map: a square grid of seeded
// characters, blank outside the storm's circle, and where each storm patch
// lands on the canvas. drawMap.ts draws the grid; the debug handle lists the
// same patches, so a test can check a storm is drawn where the engine says.

import { SOURCE_WIDTH } from '../../data/mapSize'
import { STORM_RADIUS, type Storm } from '../../game-engine/grey/storms'
import { positionToCanvas, type Point } from './positionToCanvas'
import { seededRandom } from './seededRandom'

// STORM_RADIUS (grey/storms.ts) is the drawn radius too. Cells are square on
// screen, so a patch is round in pixels even though the map stretches height
// differently.
/** One character cell's side in source units. */
export const STORM_CELL = 8
/** Characters a storm cell can show, light to heavy salt. */
export const STORM_GLYPHS = '.,:;~+*#%'
/** The art spec's ASCII font: the system monospace stack, nothing downloaded. */
export const STORM_FONT_FAMILY = 'ui-monospace, Menlo, Consolas, monospace'
/** Game seconds each texture lasts before its characters reshuffle. */
export const STORM_CHURN_SECONDS = 1
/** The blank shown outside the storm's circle. */
export const STORM_BLANK = ' '

/** 31, the usual small prime for a string hash. */
const HASH_MULTIPLIER = 31
const HASH_MODULUS = 4294967296

/** One storm patch: the storm's id and its centre in canvas pixels. */
export interface StormPatch extends Point {
  id: string
}

/** A stable number for a storm id, so its texture never depends on list order. */
function hashId(id: string): number {
  let hash = 0
  for (const ch of id) hash = (hash * HASH_MULTIPLIER + ch.charCodeAt(0)) % HASH_MODULUS
  return hash
}

/** The seed for one storm's texture at engine time `time` (game seconds). */
export function stormSeed(id: string, time: number): number {
  return (hashId(id) + Math.floor(time / STORM_CHURN_SECONDS)) % HASH_MODULUS
}

/**
 * The storm's character grid: rows of equal length, as many cells across as
 * the storm's diameter holds; cells whose centre lies outside the radius are
 * STORM_BLANK. The same seed always gives the same grid.
 */
export function stormCells(seed: number, radius: number = STORM_RADIUS, cell: number = STORM_CELL): string[] {
  const random = seededRandom(seed)
  const size = 2 * Math.ceil(radius / cell)
  const rows: string[] = []
  for (let r = 0; r < size; r++) {
    let row = ''
    for (let c = 0; c < size; c++) {
      const dx = (c + 0.5 - size / 2) * cell
      const dy = (r + 0.5 - size / 2) * cell
      const glyph = STORM_GLYPHS[Math.floor(random() * STORM_GLYPHS.length)]
      row += Math.hypot(dx, dy) <= radius ? glyph : STORM_BLANK
    }
    rows.push(row)
  }
  return rows
}

/** A character cell's side in pixels on a canvas `width` pixels wide. */
export function stormCellPx(width: number): number {
  return (STORM_CELL / SOURCE_WIDTH) * width
}

/** A storm patch's radius in pixels on a canvas `width` pixels wide: round, so scaled by width alone. */
export function stormRadiusPx(width: number): number {
  return (STORM_RADIUS / SOURCE_WIDTH) * width
}

/** Where each storm is drawn on a canvas of this size, in canvas pixels. */
export function stormPatches(storms: readonly Storm[], width: number, height: number): StormPatch[] {
  return storms.map(storm => ({ id: storm.id, ...positionToCanvas(storm, width, height) }))
}
