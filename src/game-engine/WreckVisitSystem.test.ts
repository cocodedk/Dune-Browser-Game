// src/game-engine/WreckVisitSystem.test.ts
// visitPlayerWreck (arrival) and giftPlayerWreck (the giveGift command
// seam) — the two live WreckState loyalty writers chunk W2b adds outside
// the pledge chain itself.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { visitPlayerWreck, giftPlayerWreck } from './WreckVisitSystem'
import { world, setWorld, createInitialState } from './GameState'
import { GIFT_SPICE_COST, GIFT_PER_VISIT_CAP } from './wreck/loyalty'

vi.mock('../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

describe('visitPlayerWreck', () => {
  beforeEach(() => {
    const state = createInitialState()
    state.time = 5 * 60 // day 5
    setWorld(state)
  })

  it('resets the per-visit gift budget and tracks the visit day, granting no automatic loyalty', () => {
    world.wrecks = world.wrecks.map(s =>
      s.villageId === 'saint_ebba' ? { ...s, loyalty: 45, giftedThisVisit: 24, lastVisitedDay: 0 } : s,
    )

    visitPlayerWreck('saint_ebba')

    const wreck = world.wrecks.find(s => s.villageId === 'saint_ebba')
    expect(wreck?.loyalty).toBe(45) // unchanged — arrival alone grants nothing
    expect(wreck?.giftedThisVisit).toBe(0)
    expect(wreck?.lastVisitedDay).toBe(5)
  })

  it('does nothing for a location with no wreck record', () => {
    expect(() => visitPlayerWreck('nowhere')).not.toThrow()
  })
})

describe('giftPlayerWreck', () => {
  beforeEach(() => {
    const state = createInitialState()
    state.player.location = 'saint_ebba'
    state.player.spice = 100
    setWorld(state)
  })

  it('spends spice for loyalty and reports the gifted code', () => {
    const spiceBefore = world.player.spice

    const outcome = giftPlayerWreck('saint_ebba')

    expect(outcome).toEqual({ ok: true, code: 'gifted' })
    expect(world.player.spice).toBe(spiceBefore - GIFT_SPICE_COST)
    const wreck = world.wrecks.find(s => s.villageId === 'saint_ebba')
    expect(wreck?.loyalty).toBeGreaterThan(45)
    expect(wreck?.giftedThisVisit).toBeGreaterThan(0)
  })

  it('refuses not-present without spending spice', () => {
    world.player.location = 'morrow'
    const spiceBefore = world.player.spice

    const outcome = giftPlayerWreck('saint_ebba')

    expect(outcome).toEqual({ ok: false, reason: 'not-present' })
    expect(world.player.spice).toBe(spiceBefore)
  })

  it('refuses insufficient-spice', () => {
    world.player.spice = GIFT_SPICE_COST - 1

    const outcome = giftPlayerWreck('saint_ebba')

    expect(outcome).toEqual({ ok: false, reason: 'insufficient-spice' })
  })

  it('refuses gift-cap-reached once the per-visit cap is exhausted', () => {
    world.wrecks = world.wrecks.map(s =>
      s.villageId === 'saint_ebba' ? { ...s, giftedThisVisit: GIFT_PER_VISIT_CAP } : s,
    )

    const outcome = giftPlayerWreck('saint_ebba')

    expect(outcome).toEqual({ ok: false, reason: 'gift-cap-reached' })
  })

  it('refuses no-wreck for a location with no wreck record', () => {
    world.player.location = 'nowhere'

    const outcome = giftPlayerWreck('nowhere')

    expect(outcome).toEqual({ ok: false, reason: 'no-wreck' })
  })
})
