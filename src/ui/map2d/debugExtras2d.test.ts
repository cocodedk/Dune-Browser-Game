import { describe, it, expect } from 'vitest'
import { drawnItems, drawnStorms, wireDebugExtras2d } from './debugExtras2d'
import { positionToCanvas } from './positionToCanvas'
import type { DebugHandle } from '../../runtime/debug/DebugHandle'
import type { Village } from '../../types'
import type { Storm } from '../../game-engine/grey/storms'

const CANVAS = { width: 1600, height: 1000 }
const STORMS: Storm[] = [{ id: 'storm_7', x: 200, y: 300, heading: 0 }]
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

  it('inspect lists each storm patch after the markers, at its canvas position', () => {
    const debug = bareHandle()
    wireDebugExtras2d(debug, () => CANVAS, () => [], () => STORMS)
    const p = positionToCanvas(STORMS[0], CANVAS.width, CANVAS.height)
    expect(debug.inspect?.()).toEqual([{ id: 'storm_7', x: p.x, y: p.y }])
    expect(debug.renderInfo).toEqual({ sprites: 0 })
  })

  it('reports nothing drawn when the canvas is missing or empty', () => {
    expect(drawnItems(VILLAGES, null)).toEqual([])
    expect(drawnItems(VILLAGES, { width: 0, height: 0 })).toEqual([])
    expect(drawnStorms(STORMS, null)).toEqual([])
    expect(drawnStorms(STORMS, { width: 0, height: 0 })).toEqual([])
  })

  it('does nothing without a handle', () => {
    expect(() => wireDebugExtras2d(null, () => CANVAS, () => VILLAGES, () => [])).not.toThrow()
  })
})
