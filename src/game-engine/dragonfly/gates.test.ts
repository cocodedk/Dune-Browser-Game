// src/game-engine/dragonfly/gates.test.ts
// S36: the gates that replaced the cut mind-sight ladder, and the rule each
// one now follows.

import { describe, it, expect, beforeEach } from 'vitest'
import { world, setWorld, createInitialState } from '../GameState'
import { canUseDragonfly } from './canUseDragonfly'
import { canOrderCrewRemotely } from '../EconomySystem'
import { runRaidCheck, RAID_NOTICE_DAYS } from '../economy/raidRun'
import { currentDay } from '../TimeSystem'
import { createRng } from '../rng/rng'

/** The warning the old top level gave, in days. */
const OLD_WARNING_DAYS = 3
const CREW_ID = 'group_test_1'

beforeEach(() => {
  setWorld(createInitialState())
})

describe('canUseDragonfly', () => {
  it('is false until S64 makes the Dragonfly real', () => {
    expect(canUseDragonfly(world)).toBe(false)
  })
})

describe('remote orders', () => {
  beforeEach(() => {
    world.troopGroups = [{
      id: CREW_ID, homeWreckId: 'saint_ebba', locationId: 'saint_ebba',
      size: 10, skills: { glass: 10, prospect: 10, military: 10, ecology: 10 },
      morale: 60, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0,
    }]
  })

  it('refuses a crew the player is not standing with', () => {
    world.player.location = 'hagg'
    expect(canOrderCrewRemotely(CREW_ID)).toBe(false)
  })

  it('allows a crew the player is standing with', () => {
    world.player.location = 'saint_ebba'
    expect(canOrderCrewRemotely(CREW_ID)).toBe(true)
  })
})

describe('raid warning', () => {
  it('uses the fixed constant', () => {
    expect(RAID_NOTICE_DAYS).toBe(OLD_WARNING_DAYS)
    // Raids start in act 3 (04-decisions.md D2).
    world.act = 'act3'
    world.flags['raids.nextDay'] = currentDay() + RAID_NOTICE_DAYS
    runRaidCheck(createRng(world.rng))
    expect(world.events).toHaveLength(1)
    expect(world.events[0].message).toContain('3 days')
  })

  it('drops a raid date an older save left in act 2', () => {
    world.act = 'act2'
    world.flags['raids.nextDay'] = currentDay()
    runRaidCheck(createRng(world.rng))
    expect(world.flags['raids.nextDay']).toBeUndefined()
    expect(world.events).toHaveLength(0)
  })
})
