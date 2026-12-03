// src/game-engine/economy/wreckLoyaltyRun.test.ts
// The day-boundary wreck loyalty neglect writer — the sole production
// caller of wreck/loyalty.ts's decayLoyalty (dayRunner.ts step 7).

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { runWreckLoyaltyDay } from './wreckLoyaltyRun'
import { world, setWorld, createInitialState } from '../GameState'
import { NEGLECT_DAYS } from '../wreck/loyalty'

vi.mock('../../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

describe('runWreckLoyaltyDay', () => {
  beforeEach(() => {
    setWorld(createInitialState())
  })

  it('does nothing before the neglect window', () => {
    world.time = (NEGLECT_DAYS - 1) * 60
    world.wrecks = world.wrecks.map(s =>
      s.villageId === 'saint_ebba' ? { ...s, loyalty: 45, pledgedToPlayer: true } : s,
    )

    runWreckLoyaltyDay()

    expect(world.wrecks.find(s => s.villageId === 'saint_ebba')?.loyalty).toBe(45)
  })

  it('decays a neglected pledged wreck and releases it below UNPLEDGE_THRESHOLD', () => {
    world.time = NEGLECT_DAYS * 60
    world.wrecks = world.wrecks.map(s =>
      s.villageId === 'saint_ebba' ? { ...s, loyalty: 30, pledgedToPlayer: true } : s,
    )

    runWreckLoyaltyDay()

    const wreck = world.wrecks.find(s => s.villageId === 'saint_ebba')
    expect(wreck?.loyalty).toBe(29)
    expect(wreck?.pledgedToPlayer).toBe(false)
  })

  it('never unpledges a wreck that was never pledged, regardless of loyalty', () => {
    world.time = NEGLECT_DAYS * 60
    world.wrecks = world.wrecks.map(s =>
      s.villageId === 'saint_ebba' ? { ...s, loyalty: 5, pledgedToPlayer: false } : s,
    )

    runWreckLoyaltyDay()

    const wreck = world.wrecks.find(s => s.villageId === 'saint_ebba')
    expect(wreck?.pledgedToPlayer).toBe(false)
  })

  it('publishes one event naming the wreck when a pledge is released', () => {
    world.time = NEGLECT_DAYS * 60
    world.wrecks = world.wrecks.map(s =>
      s.villageId === 'saint_ebba' ? { ...s, loyalty: 30, pledgedToPlayer: true } : s,
    )
    const before = world.events.length

    runWreckLoyaltyDay()

    expect(world.events.length).toBe(before + 1)
    expect(world.events[0].message).toContain('Saint Ebba')
  })
})
