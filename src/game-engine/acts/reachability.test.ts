// src/game-engine/acts/reachability.test.ts
// Can the game actually be finished?
//
// This exists because the answer was no, and nothing noticed. The act2 -> act3
// transition gates on charisma >= 50; charisma starts at 20 and *nothing in
// the entire codebase ever wrote to it*. Acts 3 and 4, the forts, the endgame
// and every act-based ending were unreachable in normal play, behind 871
// passing tests.
//
// Every test here asserts progress is possible, not that a formula is correct.

import { describe, it, expect } from 'vitest'
import { evaluateActTransition, evaluateEnding, ACT2_CHARISMA, ACT2_REGION_WATER } from './transitions'
import type { ActWorldView } from './transitions'
import { CHARISMA_PER_PLEDGE, CHARISMA_PER_TITHE, CHARISMA_PER_RAID } from '../wreck/loyalty'

const STARTING_CHARISMA = 20

const view = (over: Partial<ActWorldView> = {}): ActWorldView => ({
  act: 'act1',
  tithesPaid: 0,
  pledgedCount: 0,
  charisma: STARTING_CHARISMA,
  patience: 3,
  maxRegionWater: 0,
  fortsDestroyed: 0,
  capitalFortDestroyed: false,
  palaceHeld: true,
  greenRegions: 0,
  averagePledgedLoyalty: 0,
  countdownExpired: false,
  ...over,
})

describe('act progression is reachable', () => {
  it('advances out of act 1 on deeds a player can actually do', () => {
    expect(evaluateActTransition(view({ tithesPaid: 3, pledgedCount: 3 }))).toBe('act2')
  })

  it('can reach the charisma the act 3 gate demands', () => {
    // The exact deadlock that shipped: this threshold was unreachable because
    // no code path increased charisma at all.
    // Act 2 has no raids (04-decisions.md D2), so tithes and pledges alone
    // must get there: act 1's three tithes and pledges, then act 2's first tithe.
    const earned = STARTING_CHARISMA
      + 3 * CHARISMA_PER_PLEDGE
      + 4 * CHARISMA_PER_TITHE
    expect(earned).toBeGreaterThanOrEqual(ACT2_CHARISMA)
  })

  it('advances out of act 2 once that renown is earned', () => {
    const earned = STARTING_CHARISMA + 3 * CHARISMA_PER_PLEDGE + 4 * CHARISMA_PER_TITHE
    expect(evaluateActTransition(view({
      act: 'act2', tithesPaid: 4, pledgedCount: 3, charisma: earned,
      maxRegionWater: ACT2_REGION_WATER,
    }))).toBe('act3')
  })

  it('reaches a winning ending rather than only losing ones', () => {
    const military = evaluateEnding(view({
      act: 'act4', capitalFortDestroyed: true, fortsDestroyed: 3,
      charisma: 60, pledgedCount: 4, tithesPaid: 6,
    }))
    expect(military).toBe('win_military')
  })

  it('still ends badly when the player earns that instead', () => {
    expect(evaluateEnding(view({ patience: 0 }))).toBe('loss_patience')
    expect(evaluateEnding(view({ palaceHeld: false }))).toBe('loss_palace')
  })
})

describe('renown is granted, not merely required', () => {
  it('rewards every deed the act gates ask about', () => {
    // A gate on a stat nothing awards is a wall, not a gate. If any of these
    // ever returns to zero, the game becomes unfinishable again.
    expect(CHARISMA_PER_PLEDGE).toBeGreaterThan(0)
    expect(CHARISMA_PER_TITHE).toBeGreaterThan(0)
    expect(CHARISMA_PER_RAID).toBeGreaterThan(0)
  })
})
