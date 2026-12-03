import { describe, it, expect } from 'vitest'
import { layerOffset, LAYER_SPAN_PX, NEAR_LAYER_SPEED_PX_PER_S } from './layerOffset'

const NEAR = 1
const FAR = 0.25
/** Short enough that no layer has wrapped yet. */
const EARLY_S = 1

describe('layerOffset', () => {
  it('moves nearer layers faster', () => {
    expect(layerOffset(NEAR, EARLY_S)).toBeGreaterThan(layerOffset(FAR, EARLY_S))
    expect(layerOffset(FAR, EARLY_S)).toBeGreaterThan(layerOffset(0, EARLY_S))
  })

  it('starts every layer at zero', () => {
    expect(layerOffset(NEAR, 0)).toBe(0)
    expect(layerOffset(FAR, 0)).toBe(0)
  })

  it('wraps after one span', () => {
    const period = LAYER_SPAN_PX / NEAR_LAYER_SPEED_PX_PER_S
    expect(layerOffset(NEAR, EARLY_S + period)).toBeCloseTo(layerOffset(NEAR, EARLY_S))
    expect(layerOffset(NEAR, period)).toBeCloseTo(0)
  })

  it('stays within one span at any time', () => {
    for (const seconds of [0.5, 7, 123.4, -3]) {
      const offset = layerOffset(NEAR, seconds)
      expect(offset).toBeGreaterThanOrEqual(0)
      expect(offset).toBeLessThan(LAYER_SPAN_PX)
    }
  })
})
