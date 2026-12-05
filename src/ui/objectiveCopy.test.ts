// src/ui/objectiveCopy.test.ts
// Saltglass SA1: an act-2 player is never told that act 1 continues.
// Saltglass SEND: once the built game has ended, the banner says so.

import { describe, it, expect } from 'vitest'
import { LATER_ACT_PLACEHOLDER, POST_OPENING_PLACEHOLDER, placeholderFor } from './objectiveCopy'
import { BUILT_END_BANNER } from './builtEndCopy'

describe('placeholderFor', () => {
  it('gives the act-1 goals in act 1', () => {
    expect(placeholderFor('act1', false)).toBe(POST_OPENING_PLACEHOLDER)
  })

  it('gives the neutral line in acts 2 to 4', () => {
    for (const act of ['act2', 'act3', 'act4'] as const) expect(placeholderFor(act, false)).toBe(LATER_ACT_PLACEHOLDER)
  })

  it('names no act-1 goal in the neutral line', () => {
    expect(LATER_ACT_PLACEHOLDER).not.toMatch(/act 1|three|pledge|prospect/i)
  })

  it('says the built game has ended once the end is reached', () => {
    expect(placeholderFor('act2', true)).toBe(BUILT_END_BANNER)
    expect(BUILT_END_BANNER).toMatch(/Acts 3 and 4/)
  })
})
