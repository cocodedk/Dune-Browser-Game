import { describe, it, expect } from 'vitest'
import {
  STORM_EYE, STORM_GLYPHS, STORM_GLYPH_COUNT, STORM_GLYPH_SIZE,
  forEachStormGlyph, stormPatches, stormRadiusPx, stormScale,
} from './asciiStorm'
import { positionToCanvas } from './positionToCanvas'
import { SOURCE_WIDTH } from '../../data/mapSize'
import { STORM_RADIUS, type Storm } from '../../game-engine/grey/storms'

/** The outermost character sits at least this share of the way to the rim. */
const RIM_SHARE = 0.95

interface Glyph { dx: number; dy: number; glyph: string }

function glyphs(id: string, time: number, radius?: number): Glyph[] {
  const out: Glyph[] = []
  forEachStormGlyph(id, time, (dx, dy, glyph) => out.push({ dx, dy, glyph }), radius)
  return out
}

describe('asciiStorm', () => {
  it('draws exactly STORM_GLYPH_COUNT storm characters', () => {
    const all = glyphs('storm_1', 0)
    expect(all).toHaveLength(STORM_GLYPH_COUNT)
    for (const g of all) expect(STORM_GLYPHS).toContain(g.glyph)
  })

  it('keeps every character box inside the storm radius, at any time and radius', () => {
    for (const time of [0, 3.7, 1000]) {
      for (const g of glyphs('storm_2', time)) expect(Math.hypot(g.dx, g.dy) + STORM_GLYPH_SIZE / 2).toBeLessThanOrEqual(STORM_RADIUS + 1e-9)
    }
    const small = STORM_RADIUS / 2
    for (const g of glyphs('storm_2', 0, small)) expect(Math.hypot(g.dx, g.dy) + STORM_GLYPH_SIZE / 2).toBeLessThanOrEqual(small + 1e-9)
  })

  it('spreads characters from the calm eye out to the rim', () => {
    const reach = STORM_RADIUS - STORM_GLYPH_SIZE / 2
    const distances = glyphs('storm_2', 0).map(g => Math.hypot(g.dx, g.dy))
    expect(Math.min(...distances)).toBeGreaterThanOrEqual(STORM_EYE * reach - 1e-9)
    expect(Math.max(...distances)).toBeGreaterThan(RIM_SHARE * reach)
  })

  it('turns with time but keeps each character at the same distance from the centre', () => {
    const before = glyphs('storm_3', 0)
    const after = glyphs('storm_3', 1)
    expect(after).not.toEqual(before)
    after.forEach((g, i) => {
      expect(Math.hypot(g.dx, g.dy)).toBeCloseTo(Math.hypot(before[i].dx, before[i].dy))
      expect(g.glyph).toBe(before[i].glyph)
    })
  })

  it('gives the same swirl for the same storm and time, and another angle for another storm', () => {
    expect(glyphs('storm_3', 5)).toEqual(glyphs('storm_3', 5))
    expect(glyphs('storm_4', 5)).not.toEqual(glyphs('storm_3', 5))
  })

  it('places each patch at its storm\'s canvas position, scaled to the canvas width', () => {
    const storms: Storm[] = [{ id: 'storm_1', x: 133, y: 217, heading: 0.1 }]
    const p = positionToCanvas(storms[0], 1600, 1000)
    expect(stormPatches(storms, 1600, 1000)).toEqual([{ id: 'storm_1', x: p.x, y: p.y }])
    expect(stormScale(SOURCE_WIDTH * 2)).toBe(2)
    expect(stormRadiusPx(SOURCE_WIDTH * 2)).toBe(STORM_RADIUS * 2)
  })
})
