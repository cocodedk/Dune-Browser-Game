import { describe, it, expect } from 'vitest'
import { positionToCanvas } from './positionToCanvas'
import { SOURCE_WIDTH, SOURCE_HEIGHT } from '../../data/mapSize'

const CANVAS_WIDTH = 1600
const CANVAS_HEIGHT = 900

describe('positionToCanvas', () => {
  it('maps the top-left corner to the canvas origin', () => {
    expect(positionToCanvas({ x: 0, y: 0 }, CANVAS_WIDTH, CANVAS_HEIGHT)).toEqual({ x: 0, y: 0 })
  })

  it('maps the bottom-right corner to the canvas size', () => {
    const corner = { x: SOURCE_WIDTH, y: SOURCE_HEIGHT }
    expect(positionToCanvas(corner, CANVAS_WIDTH, CANVAS_HEIGHT)).toEqual({ x: CANVAS_WIDTH, y: CANVAS_HEIGHT })
  })

  it('maps the centre to the canvas centre', () => {
    const centre = { x: SOURCE_WIDTH / 2, y: SOURCE_HEIGHT / 2 }
    expect(positionToCanvas(centre, CANVAS_WIDTH, CANVAS_HEIGHT)).toEqual({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 })
  })
})
