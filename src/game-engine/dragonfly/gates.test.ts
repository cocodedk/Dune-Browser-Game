// src/game-engine/dragonfly/gates.test.ts
// S36: the gates that used to read prescience. Each test sets prescience to
// its top level and proves the gate no longer opens because of it.

import { describe, it, expect, beforeEach } from 'vitest'
import { world, setWorld, createInitialState } from '../GameState'
import { canUseDragonfly } from './canUseDragonfly'
import { canOrderCrewRemotely } from '../EconomySystem'
import { runRaidCheck, RAID_NOTICE_DAYS } from '../economy/raidRun'
import { currentDay } from '../TimeSystem'
import { visibleState } from '../sim/visibleState'
import { createRng } from '../rng/rng'

/** The highest prescience level, which used to open every gate here. */
const TOP_PRESCIENCE = 3
/** The old Foresight warning, in days. */
const OLD_WARNING_DAYS = 3
const CREW_ID = 'group_test_1'

beforeEach(() => {
  setWorld(createInitialState())
  world.player.prescience = TOP_PRESCIENCE
})

describe('canUseDragonfly', () => {
  it('is false until S64 makes the Dragonfly real', () => {
    expect(canUseDragonfly(world)).toBe(false)
  })
})

describe('remote orders', () => {
  beforeEach(() => {
    world.troopGroups = [{
      id: CREW_ID, homeSietchId: 'sietch_tabr', locationId: 'sietch_tabr',
      size: 10, skills: { spice: 10, prospect: 10, military: 10, ecology: 10 },
      morale: 60, task: 'idle', taskTargetId: null, changeoverDaysLeft: 0,
    }]
  })

  it('refuses a crew the player is not standing with, even at top prescience', () => {
    world.player.location = 'hagg'
    expect(canOrderCrewRemotely(CREW_ID)).toBe(false)
  })

  it('allows a crew the player is standing with', () => {
    world.player.location = 'sietch_tabr'
    expect(canOrderCrewRemotely(CREW_ID)).toBe(true)
  })
})

describe('raid warning', () => {
  it('uses the fixed constant, whatever the prescience', () => {
    expect(RAID_NOTICE_DAYS).toBe(OLD_WARNING_DAYS)
    world.player.prescience = 0
    world.act = 'act2'
    world.flags['raids.nextDay'] = currentDay() + RAID_NOTICE_DAYS
    runRaidCheck(createRng(world.rng))
    expect(world.events).toHaveLength(1)
    expect(world.events[0].message).toContain('3 days')
  })
})

describe('visible state', () => {
  it('no longer shows prescience', () => {
    expect(visibleState().player).not.toHaveProperty('prescience')
  })
})
