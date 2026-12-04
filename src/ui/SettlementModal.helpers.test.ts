// src/ui/SettlementModal.helpers.test.ts
// W3i: the settlement prefill used to round the DISPLAY (Number(x.toFixed(1)))
// while the SUBMITTED amount stayed the raw float — and round-half-up can
// itself exceed legalRange.max by float error, which the engine then
// refuses. flooredDefault is the single source both the display and the
// submit now read, so this pins the exact float from the blind-play
// re-check's evidence.

import { describe, it, expect } from 'vitest'
import { flooredDefault, bandMessage, carriedArithmetic, clampAmount, actCostLine } from './SettlementModal.helpers'
import { buildPendingSettlement, validateSettleAmount } from '../game-engine/tithe/settlement'
import { createTitheState, settleTithe } from '../game-engine/tithe/tithe'
import { ACT1_FULL_TITHES } from '../game-engine/acts/transitions'

describe('flooredDefault', () => {
  it('floors the evidence-report float (66.1774507469833) down to 66.1, not up to 66.2', () => {
    const pending = buildPendingSettlement(createTitheState(), 66.1774507469833)
    expect(flooredDefault(pending)).toBe(66.1)
  })

  it('never produces a value validateSettleAmount refuses as amount-exceeds-available', () => {
    // Regression for the specific hazard round-half-up introduced: a rounded
    // UP default can exceed legalRange.max even though the raw default (the
    // max itself) was always legal.
    const stocks = [63.206138100000004, 66.1774507469833, 0.05, 89.96]
    for (const stock of stocks) {
      const pending = buildPendingSettlement(createTitheState(), stock)
      expect(validateSettleAmount(flooredDefault(pending), pending)).toBeNull()
    }
  })

  it('is a no-op (to one decimal) on an already-clean integer stock', () => {
    const pending = buildPendingSettlement(createTitheState(), 60)
    expect(flooredDefault(pending)).toBe(60)
  })
})

describe('bandMessage', () => {
  it('reads the full band as patience restored, arrears cleared', () => {
    const outcome = settleTithe(createTitheState(), 90, 1)
    expect(bandMessage(outcome)).toBe("The Company's patience is restored and nothing is left owing.")
  })
})

describe('carriedArithmetic', () => {
  it('shows the partial-band surcharge sum: 36 short x 1.25 = 45', () => {
    const outcome = settleTithe(createTitheState(), 54, 1)
    expect(carriedArithmetic(outcome))
      .toBe('How this is worked out: 36 short × 1.25 (a 25% late charge) = 45.')
  })

  it('says rounded when the sum is not whole, and keeps a fractional shortfall', () => {
    const outcome = settleTithe(createTitheState(), 55.4, 1)
    expect(carriedArithmetic(outcome))
      .toBe('How this is worked out: 34.6 short × 1.25 (a 25% late charge) = 43, rounded.')
  })

  it('shows the short band with no multiplier', () => {
    const outcome = settleTithe(createTitheState(), 50, 1)
    expect(carriedArithmetic(outcome))
      .toBe('How this is worked out: 40 short, carried with no late charge.')
  })

  it('shows a fractional short-band shortfall whole, matching bandMessage', () => {
    const outcome = settleTithe(createTitheState(), 33.3, 1)
    expect(carriedArithmetic(outcome)).toBe('How this is worked out: 57 short, carried with no late charge.')
  })

  it('shows nothing for a full payment', () => {
    expect(carriedArithmetic(settleTithe(createTitheState(), 90, 1))).toBeNull()
  })
})

describe('clampAmount', () => {
  const range = { min: 0, max: 90 }
  it('caps above the max', () => expect(clampAmount(200, range)).toBe(90))
  it('raises below the min', () => expect(clampAmount(-5, range)).toBe(0))
  it('keeps an amount inside the range', () => expect(clampAmount(41.5, range)).toBe(41.5))
  it('reads NaN as the min', () => expect(clampAmount(Number.NaN, range)).toBe(0))
})

describe('actCostLine', () => {
  const PAID_IN_FULL = 'This counts as a tithe paid in full, which you need to finish act 1.'
  const PART = 'A part payment does not count as paid in full, so it does not help you finish act 1.'

  it('says a full payment counts toward finishing act 1', () => {
    expect(actCostLine(settleTithe(createTitheState(), 90, 1), 'act1', 0)).toBe(PAID_IN_FULL)
  })

  it('says a part payment does not count, even exactly at the smallest part (60%)', () => {
    expect(actCostLine(settleTithe(createTitheState(), 54, 1), 'act1', 0)).toBe(PART)
    expect(actCostLine(settleTithe(createTitheState(), 10, 1), 'act1', 0)).toBe(PART)
  })

  it('says nothing once act 1 has its tithes paid in full', () => {
    expect(actCostLine(settleTithe(createTitheState(), 90, 1), 'act1', ACT1_FULL_TITHES)).toBeNull()
  })

  it('says nothing after act 1', () => {
    expect(actCostLine(settleTithe(createTitheState(), 90, 1), 'act2', 0)).toBeNull()
  })
})
