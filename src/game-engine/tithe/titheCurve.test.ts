// src/game-engine/tithe/titheCurve.test.ts
// SA8: the base demand stops growing at TITHE_CEILING; difficulty still
// scales the capped demand.

import { describe, it, expect } from 'vitest'
import { BASE_AMOUNTS, TITHE_CEILING, baseAmountForCycle } from './titheCurve'
import { settleTithe, createTitheState } from './tithe'

/** Cycles 0-3 as they stood before the cap (act-1 balance and parity fixtures). */
const UNCHANGED_CYCLES = [90, 100, 30, 45]
/** Cycle 30's base demand without the cap would be 30 x 1.5^28, in the millions. */
const LATE_CYCLE = 30
const HARD_MULTIPLIER = 1.3

describe('tithe ceiling', () => {
  it('leaves the first four cycles as they were', () => {
    expect(UNCHANGED_CYCLES.map((_, i) => baseAmountForCycle(i))).toEqual(UNCHANGED_CYCLES)
  })

  it('never lets a later cycle exceed the ceiling, and holds it there', () => {
    const later = Array.from({ length: LATE_CYCLE }, (_, i) => baseAmountForCycle(i + BASE_AMOUNTS.length))
    expect(Math.max(...later)).toBe(TITHE_CEILING)
    expect(baseAmountForCycle(LATE_CYCLE)).toBe(TITHE_CEILING)
  })

  it('lets difficulty scale the capped demand', () => {
    const atCap = { ...createTitheState(), cycleIndex: LATE_CYCLE - 1 }
    const next = settleTithe(atCap, atCap.amount, HARD_MULTIPLIER).tithe
    expect(next.amount).toBe(Math.round(TITHE_CEILING * HARD_MULTIPLIER))
  })
})
