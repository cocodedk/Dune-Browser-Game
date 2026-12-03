// src/game-engine/grey/stormRun.test.ts
// The storm rules applied through economy/harvestRun.ts, and the opening
// crew's survival to the first tithe across many seeds.

import { describe, it, expect, vi } from 'vitest'
import { world, setWorld, createInitialState } from '../GameState'
import { runHarvestDay } from '../economy/harvestRun'
import { BURIAL_CASUALTY_FRACTION } from '../troops/harvest'
import { createCampaignRunner } from '../sim/runner'
import { walkOpeningBriefing, walkToFirstCrew } from '../sim/reserveLine'
import { FIRST_DEADLINE_DAY } from '../quota/quota'
import type { EquipmentKind } from '../troops/types'

vi.mock('../../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

const CREW_SIZE = 30
const SEEDS = 60
const OPENING_CREW = 'group_terns_keel'

/** One crew harvesting a field that a storm passes over today. */
function stormOverCrew(kinds: EquipmentKind[]): void {
  const state = createInitialState()
  state.troopGroups = [{
    id: 'g1', homeSietchId: 'saint_ebba', locationId: 'saint_ebba', size: CREW_SIZE,
    skills: { spice: 30, prospect: 25, military: 20, ecology: 15 }, morale: 60,
    task: 'harvest', taskTargetId: 'field_1', changeoverDaysLeft: 0,
  }]
  state.spiceFields = [{
    id: 'field_1', regionId: 'saint_ebba', position: { x: 60, y: 250 },
    discovered: true, density: 60, capacity: 1000, remaining: 1000,
  }]
  state.equipment = kinds.map((kind, i) => ({ id: `eq${i}`, kind, locationId: null, groupId: 'g1', condition: 100 }))
  state.storms = [{ id: 'storm_1', x: 0, y: 250, heading: 0 }]
  setWorld(state)
}

describe('a storm over a harvesting crew', () => {
  it('buries a fifth of a harvester crew and sends the rest home idle', () => {
    stormOverCrew(['harvester'])
    runHarvestDay()
    const [crew] = world.troopGroups
    expect(crew.size).toBe(CREW_SIZE * (1 - BURIAL_CASUALTY_FRACTION))
    expect(crew.task).toBe('idle')
  })

  it('leaves a harvester crew with a thopter whole and working', () => {
    stormOverCrew(['harvester', 'thopter'])
    runHarvestDay()
    expect(world.troopGroups[0]).toMatchObject({ size: CREW_SIZE, task: 'harvest' })
  })

  it('leaves a hand crew whole and working', () => {
    stormOverCrew([])
    runHarvestDay()
    expect(world.troopGroups[0]).toMatchObject({ size: CREW_SIZE, task: 'harvest' })
  })
})

describe('the opening crew across many seeds', () => {
  it('is still whole and harvesting on the first tithe day', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const rc = createCampaignRunner(seed, 'normal')
      walkOpeningBriefing(rc)
      walkToFirstCrew(rc)
      const start = rc.visibleState().crews.find(c => c.id === OPENING_CREW)
      rc.advanceToDay(FIRST_DEADLINE_DAY)
      const crew = rc.visibleState().crews.find(c => c.id === OPENING_CREW)
      expect(crew, `seed ${seed}`).toMatchObject({ size: start?.size, task: 'harvest' })
    }
  })
})
