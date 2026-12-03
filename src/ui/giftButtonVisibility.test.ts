// src/ui/giftButtonVisibility.test.ts
// Substitute for a rendered-component presence test: this repo's vitest
// setup has no DOM (vite.config.ts: environment 'node') and no
// @testing-library/react, and its test glob only matches *.test.ts, so a
// *.test.tsx render assertion is not the established, cheap style here.
// giftButtonVisible is GiftPanel.tsx's entire early-return gate pulled out
// as a plain function, so this proves the gate directly.

import { describe, it, expect } from 'vitest'
import { giftButtonVisible, type GiftButtonState } from './giftButtonVisibility'
import { GIFT_GLASS_COST, GIFT_PER_VISIT_CAP } from '../game-engine/wreck/loyalty'
import type { WreckState } from '../game-engine/wreck/types'

function baseWreck(overrides: Partial<WreckState> = {}): WreckState {
  return {
    villageId: 'saint_ebba',
    pledgedToPlayer: false,
    fremenWorkers: 60,
    loyalty: 45,
    morale: 50,
    lastVisitedDay: 0,
    giftedThisVisit: 0,
    lastMoraleVisitDay: 0,
    crewIds: [],
    ...overrides,
  }
}

function baseState(overrides: Partial<GiftButtonState> = {}): GiftButtonState {
  return {
    villageOwner: 'clans',
    wreck: baseWreck(),
    playerIsHere: true,
    playerGlass: GIFT_GLASS_COST,
    ...overrides,
  }
}

describe('giftButtonVisible', () => {
  it('is visible at an affordable, allowed clan wreck', () => {
    expect(giftButtonVisible(baseState())).toBe(true)
  })

  it('stays visible on an already-pledged wreck — loyalty maintenance', () => {
    expect(giftButtonVisible(baseState({ wreck: baseWreck({ pledgedToPlayer: true }) }))).toBe(true)
  })

  it('hides when the player is not present', () => {
    expect(giftButtonVisible(baseState({ playerIsHere: false }))).toBe(false)
  })

  it('hides at a place with no wreck clan', () => {
    expect(giftButtonVisible(baseState({ villageOwner: 'malvane' }))).toBe(false)
  })

  it('hides when there is no wreck record', () => {
    expect(giftButtonVisible(baseState({ wreck: null }))).toBe(false)
  })

  it('hides when saltglass is short of GIFT_GLASS_COST', () => {
    expect(giftButtonVisible(baseState({ playerGlass: GIFT_GLASS_COST - 1 }))).toBe(false)
  })

  it('hides once the per-visit gift budget is exhausted', () => {
    const state = baseState({ wreck: baseWreck({ giftedThisVisit: GIFT_PER_VISIT_CAP }) })
    expect(giftButtonVisible(state)).toBe(false)
  })
})
