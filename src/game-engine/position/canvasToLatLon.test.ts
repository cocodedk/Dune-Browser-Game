// src/game-engine/position/canvasToLatLon.test.ts

import { describe, it, expect } from 'vitest'
import { canvasToLatLon } from './canvasToLatLon'

describe('canvasToLatLon', () => {
  it('maps the canvas centre to the origin', () => {
    const p = canvasToLatLon({ x: 400, y: 250 }, 800, 500)
    expect(p.lat).toBeCloseTo(0, 6)
    expect(p.lon).toBeCloseTo(0, 6)
  })

  it('keeps the playable region well away from the poles', () => {
    // Smearing the map pole to pole would distort it badly and make the far
    // sietches look unreachable.
    for (const y of [0, 250, 500]) {
      const p = canvasToLatLon({ x: 400, y }, 800, 500)
      expect(Math.abs(p.lat)).toBeLessThan(40)
    }
  })

  it('preserves east/west and north/south ordering', () => {
    const west = canvasToLatLon({ x: 100, y: 250 }, 800, 500)
    const east = canvasToLatLon({ x: 700, y: 250 }, 800, 500)
    expect(west.lon).toBeLessThan(east.lon)

    const top = canvasToLatLon({ x: 400, y: 50 }, 800, 500)
    const bottom = canvasToLatLon({ x: 400, y: 450 }, 800, 500)
    expect(top.lat).toBeGreaterThan(bottom.lat)
  })
})
