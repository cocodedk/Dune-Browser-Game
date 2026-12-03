// src/game-engine/wreck/assignTask.test.ts
// Unit tests for the pledge helper.
//
// canAssignTask/assignTask coverage removed in WP02e along with the
// functions themselves (legacy-authority-inventory.md category 2) —
// WreckState.currentTask/outputProgress production is gone; crews are the
// sole production authority now.

import { describe, it, expect } from 'vitest'
import type { WreckState } from './types'
import { pledgeWreck } from './assignTask'

function makeWreck(overrides: Partial<WreckState> = {}): WreckState {
  return {
    villageId: 'saint_ebba',
    pledgedToPlayer: false,
    fremenWorkers: 50,
    ...overrides,
  }
}

describe('pledgeWreck', () => {
  it('sets pledgedToPlayer = true on the matching wreck', () => {
    const s = makeWreck({ pledgedToPlayer: false })
    const result = pledgeWreck([s], 'saint_ebba')
    expect(result[0].pledgedToPlayer).toBe(true)
  })

  it('is idempotent — pledging twice returns the same state', () => {
    const s = makeWreck({ pledgedToPlayer: true })
    const once = pledgeWreck([s], 'saint_ebba')
    const twice = pledgeWreck(once, 'saint_ebba')
    expect(twice[0].pledgedToPlayer).toBe(true)
    expect(once[0]).toBe(twice[0]) // same object reference — no unnecessary copy
  })

  it('leaves other wrecks unchanged', () => {
    const s1 = makeWreck({ villageId: 'saint_ebba' })
    const s2 = makeWreck({ villageId: 'wreck_other' })
    const result = pledgeWreck([s1, s2], 'saint_ebba')
    expect(result.find((s) => s.villageId === 'wreck_other')).toEqual(s2)
  })
})
