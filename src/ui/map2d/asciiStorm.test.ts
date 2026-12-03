import { describe, it, expect } from 'vitest'
import {
  STORM_BLANK, STORM_CELL, STORM_CHURN_SECONDS, STORM_GLYPHS, STORM_RADIUS,
  stormCellPx, stormCells, stormPatches, stormSeed,
} from './asciiStorm'
import { positionToCanvas } from './positionToCanvas'
import { SOURCE_WIDTH } from '../../data/mapSize'
import type { Storm } from '../../game-engine/grey/storms'

const SEED = 12345

describe('asciiStorm', () => {
  it('gives the same grid for the same seed, and a different one for another seed', () => {
    expect(stormCells(SEED)).toEqual(stormCells(SEED))
    expect(stormCells(SEED + 1)).not.toEqual(stormCells(SEED))
  })

  it('sizes the grid to the storm radius: one cell per STORM_CELL across the diameter', () => {
    const rows = stormCells(SEED)
    const size = (2 * STORM_RADIUS) / STORM_CELL
    expect(rows).toHaveLength(size)
    for (const row of rows) expect(row).toHaveLength(size)
    const wide = stormCells(SEED, STORM_RADIUS * 2)
    expect(wide).toHaveLength(size * 2)
  })

  it('fills the circle with storm glyphs and leaves the corners blank', () => {
    const rows = stormCells(SEED)
    const last = rows.length - 1
    for (const [r, c] of [[0, 0], [0, last], [last, 0], [last, last]]) expect(rows[r][c]).toBe(STORM_BLANK)
    const middle = rows.length / 2
    expect(STORM_GLYPHS).toContain(rows[middle][middle])
    for (const glyph of rows.join('')) expect(STORM_BLANK + STORM_GLYPHS).toContain(glyph)
  })

  it('keeps a storm\'s seed within one churn step and changes it on the next', () => {
    expect(stormSeed('storm_3', 0)).toBe(stormSeed('storm_3', STORM_CHURN_SECONDS / 2))
    expect(stormSeed('storm_3', STORM_CHURN_SECONDS)).not.toBe(stormSeed('storm_3', 0))
    expect(stormSeed('storm_3', 0)).not.toBe(stormSeed('storm_4', 0))
  })

  it('places each patch at its storm\'s canvas position, cells scaled to the canvas width', () => {
    const storms: Storm[] = [{ id: 'storm_1', x: 133, y: 217, heading: 0.1 }]
    const p = positionToCanvas(storms[0], 1600, 1000)
    expect(stormPatches(storms, 1600, 1000)).toEqual([{ id: 'storm_1', x: p.x, y: p.y }])
    expect(stormCellPx(SOURCE_WIDTH * 2)).toBe(STORM_CELL * 2)
  })
})
