import { describe, it, expect } from 'vitest'
import { positionToCanvas } from './positionToCanvas'
import { SOURCE_WIDTH } from '../../data/mapSize'
import { INITIAL_VILLAGES } from '../../data/villages'
import { BAND_CLEARANCE_PX, bannerBottomPx } from '../centreBand'

const CANVAS_WIDTH = 1600
const CANVAS_HEIGHT = 900
/** A short window, where the banner (top 10vh) ends above the step list. */
const SHORT_HEIGHT = 400
/** ObjectivePanel.tsx's step list: top 72px, a 6px plate, at most six 20px rows (measured, S135). */
const STEP_LIST_BOTTOM_PX = 72 + 6 + 6 * 20
/** The Skip row (24px off the floor, ~30px tall) plus a marker's label under the lowest place. */
const SKIP_ROW_AND_LABEL_PX = 78

const rows = (height: number) => INITIAL_VILLAGES.map(v => positionToCanvas(v.position, CANVAS_WIDTH, height).y)

describe('positionToCanvas', () => {
  it('maps source x straight across the canvas width', () => {
    expect(positionToCanvas({ x: 0, y: 0 }, CANVAS_WIDTH, CANVAS_HEIGHT).x).toBe(0)
    expect(positionToCanvas({ x: SOURCE_WIDTH, y: 0 }, CANVAS_WIDTH, CANVAS_HEIGHT).x).toBe(CANVAS_WIDTH)
  })

  it('draws every place below the objective banner and above the Skip row', () => {
    const ys = rows(CANVAS_HEIGHT)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(bannerBottomPx(CANVAS_HEIGHT) + BAND_CLEARANCE_PX)
    expect(Math.max(...ys)).toBeLessThanOrEqual(CANVAS_HEIGHT - SKIP_ROW_AND_LABEL_PX)
  })

  it('draws every place below the step list on a short window', () => {
    expect(Math.min(...rows(SHORT_HEIGHT))).toBeGreaterThan(STEP_LIST_BOTTOM_PX)
  })

  it('keeps places in their north-to-south order', () => {
    const top = positionToCanvas({ x: 0, y: 100 }, CANVAS_WIDTH, CANVAS_HEIGHT).y
    const bottom = positionToCanvas({ x: 0, y: 400 }, CANVAS_WIDTH, CANVAS_HEIGHT).y
    expect(bottom).toBeGreaterThan(top)
  })
})
