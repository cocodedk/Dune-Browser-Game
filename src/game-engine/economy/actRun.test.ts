// src/game-engine/economy/actRun.test.ts
// averagePledgedWreckLoyalty: WreckState is the sole loyalty authority for
// pledged wrecks (docs/PRD/game-completion/02-runtime-consolidation.md
// "Wrecks and loyalty") — the corresponding Village's `loyalty` is never
// consulted, even when it disagrees.

import { describe, it, expect } from 'vitest'
import { averagePledgedWreckLoyalty } from './actRun'
import type { WreckState } from '../wreck/types'

function wreck(overrides: Partial<WreckState>): WreckState {
  return {
    villageId: 'x', pledgedToPlayer: true, fremenWorkers: 20, ...overrides,
  }
}

describe('averagePledgedWreckLoyalty', () => {
  it('averages loyalty across pledged wrecks only', () => {
    const wrecks = [
      wreck({ villageId: 'a', loyalty: 80 }),
      wreck({ villageId: 'b', loyalty: 40 }),
      wreck({ villageId: 'c', loyalty: 100, pledgedToPlayer: false }), // unpledged: excluded
    ]

    expect(averagePledgedWreckLoyalty(wrecks)).toBe(60)
  })

  it('is 0 when nothing is pledged', () => {
    const wrecks = [wreck({ villageId: 'a', loyalty: 90, pledgedToPlayer: false })]

    expect(averagePledgedWreckLoyalty(wrecks)).toBe(0)
  })

  it('never reads a would-be Village loyalty value — only the WreckState field', () => {
    // A wreck whose own loyalty (20) deliberately disagrees with what a
    // corresponding Village.loyalty might say (see data/wrecks.ts vs
    // data/villages.ts) proves the average tracks the wreck, not a village
    // lookup — there is no village argument this function could even read.
    const wrecks = [wreck({ villageId: 'a', loyalty: 20 })]

    expect(averagePledgedWreckLoyalty(wrecks)).toBe(20)
  })

  it('falls back to 0, not NaN, for a wreck predating the loyalty field', () => {
    // A pre-chunk save or an out-of-scope test fixture (see wreck/types.ts's
    // WreckState doc) omits `loyalty` entirely — the documented default
    // must hold rather than an in-memory migration adapter being required.
    const wrecks: WreckState[] = [
      { villageId: 'legacy', pledgedToPlayer: true, fremenWorkers: 50 },
    ]

    expect(averagePledgedWreckLoyalty(wrecks)).toBe(0)
    expect(Number.isNaN(averagePledgedWreckLoyalty(wrecks))).toBe(false)
  })

  it('mixes a legacy (fieldless) wreck and a modern one without producing NaN', () => {
    const wrecks: WreckState[] = [
      { villageId: 'legacy', pledgedToPlayer: true, fremenWorkers: 50 },
      wreck({ villageId: 'modern', loyalty: 60 }),
    ]

    expect(averagePledgedWreckLoyalty(wrecks)).toBe(30)
  })
})
