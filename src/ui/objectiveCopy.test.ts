// src/ui/objectiveCopy.test.ts
// Saltglass SA1: an act-2 player is never told that act 1 continues.

import { describe, it, expect } from 'vitest'
import { LATER_ACT_PLACEHOLDER, POST_OPENING_PLACEHOLDER, placeholderFor } from './objectiveCopy'

describe('placeholderFor', () => {
  it('gives the act-1 goals in act 1', () => {
    expect(placeholderFor('act1')).toBe(POST_OPENING_PLACEHOLDER)
  })

  it('gives the neutral line in acts 2 to 4', () => {
    for (const act of ['act2', 'act3', 'act4'] as const) expect(placeholderFor(act)).toBe(LATER_ACT_PLACEHOLDER)
  })

  it('names no act-1 goal in the neutral line', () => {
    expect(LATER_ACT_PLACEHOLDER).not.toMatch(/act 1|three|pledge|prospect/i)
  })
})
