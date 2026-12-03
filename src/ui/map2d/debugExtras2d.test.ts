import { describe, it, expect } from 'vitest'
import { drawnItems, wireDebugExtras2d } from './debugExtras2d'
import { positionToCanvas } from './positionToCanvas'
import type { DebugHandle } from '../../runtime/debug/DebugHandle'
import type { Village } from '../../types'

const CANVAS = { width: 1600, height: 1000 }
const PATCHES = [{ id: 'storm_7', x: 320, y: 410 }]
const VILLAGES = [
  { id: 'a', position: { x: 100, y: 50 } },
  { id: 'b', position: { x: 400, y: 250 } },
  { id: 'c', position: { x: 700, y: 450 } },
] as Village[]

function bareHandle(): DebugHandle {
  return { mode: 'strategic', frame: 0, worldTime: 0, pick: () => {} }
}

describe('debugExtras2d', () => {
  it('inspect lists every drawn marker at its canvas position', () => {
    const debug = bareHandle()
    wireDebugExtras2d(debug, () => CANVAS, () => VILLAGES, () => [])
    const expected = VILLAGES.map(village => {
      const p = positionToCanvas(village.position, CANVAS.width, CANVAS.height)
      return { id: village.id, x: p.x, y: p.y }
    })
    expect(debug.inspect?.()).toEqual(expected)
  })

  it('renderInfo counts the sprites drawn, read live', () => {
    const debug = bareHandle()
    const villages = [...VILLAGES]
    wireDebugExtras2d(debug, () => CANVAS, () => villages, () => [])
    expect(debug.renderInfo).toEqual({ sprites: VILLAGES.length })
    villages.pop()
    expect(debug.renderInfo).toEqual({ sprites: VILLAGES.length - 1 })
  })

  it('inspect lists the drawn storm patches after the markers, and renderInfo counts only sprites', () => {
    const debug = bareHandle()
    wireDebugExtras2d(debug, () => CANVAS, () => VILLAGES.slice(0, 1), () => PATCHES)
    const p = positionToCanvas(VILLAGES[0].position, CANVAS.width, CANVAS.height)
    expect(debug.inspect?.()).toEqual([{ id: 'a', x: p.x, y: p.y }, ...PATCHES])
    expect(debug.renderInfo).toEqual({ sprites: 1 })
  })

  it('reports nothing drawn when the canvas is missing or empty', () => {
    expect(drawnItems(VILLAGES, null)).toEqual([])
    expect(drawnItems(VILLAGES, { width: 0, height: 0 })).toEqual([])
  })

  it('does nothing without a handle', () => {
    expect(() => wireDebugExtras2d(null, () => CANVAS, () => VILLAGES, () => [])).not.toThrow()
  })
})
