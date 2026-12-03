import { describe, it, expect } from 'vitest'
import { MAP_BOTTOM_RESERVE_PX, SOURCE_BOTTOM, SOURCE_TOP, STEP_LIST_FLOOR_PX, mapTopPx, positionToCanvas } from './positionToCanvas'
import { SOURCE_WIDTH } from '../../data/mapSize'

const CANVAS_WIDTH = 1600
const CANVAS_HEIGHT = 900
const TOP = mapTopPx(CANVAS_HEIGHT)
const BOTTOM = CANVAS_HEIGHT - MAP_BOTTOM_RESERVE_PX

describe('positionToCanvas', () => {
  it('maps the top-left corner to the left edge, under the top band', () => {
    expect(positionToCanvas({ x: 0, y: SOURCE_TOP }, CANVAS_WIDTH, CANVAS_HEIGHT)).toEqual({ x: 0, y: TOP })
  })

  it('maps the bottom-right corner to the right edge, above the bottom band', () => {
    const corner = { x: SOURCE_WIDTH, y: SOURCE_BOTTOM }
    expect(positionToCanvas(corner, CANVAS_WIDTH, CANVAS_HEIGHT)).toEqual({ x: CANVAS_WIDTH, y: BOTTOM })
  })

  it('maps the centre to the middle of the drawn area', () => {
    const centre = { x: SOURCE_WIDTH / 2, y: (SOURCE_TOP + SOURCE_BOTTOM) / 2 }
    expect(positionToCanvas(centre, CANVAS_WIDTH, CANVAS_HEIGHT)).toEqual({ x: CANVAS_WIDTH / 2, y: (TOP + BOTTOM) / 2 })
  })

  it('keeps the top band below the step list on a short window', () => {
    const SHORT_HEIGHT = 400
    expect(mapTopPx(SHORT_HEIGHT)).toBe(STEP_LIST_FLOOR_PX)
  })

  it('keeps the top band below the objective banner', () => {
    expect(TOP).toBeGreaterThan(0)
    expect(TOP).toBeLessThan(BOTTOM)
  })
})
