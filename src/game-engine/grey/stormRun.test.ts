// src/game-engine/grey/stormRun.test.ts
// The storm rules applied through economy/harvestRun.ts, and the opening
// crew's survival to the first tithe across many seeds.

import { describe, it, expect, vi } from 'vitest'
import { world, setWorld, createInitialState } from '../GameState'
import { runHarvestDay } from '../economy/harvestRun'
import { BURIAL_CASUALTY_FRACTION } from '../troops/harvest'
import { GLASS_DROP_X, UNPLACED_POSITION, underStorm } from './stormEffects'
import { STORM_SPEED } from './storms'
import { DAY_SECONDS } from '../TimeSystem'
import { createCampaignRunner } from '../sim/runner'
import { walkOpeningBriefing, walkToFirstCrew } from '../sim/reserveLine'
import { FIRST_DEADLINE_DAY } from '../tithe/tithe'
import type { EquipmentKind } from '../troops/types'

vi.mock('../../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

const CREW_SIZE = 30
/** Seeds 3, 4, 6 and 10 put a storm over the opening field before the first
 * tithe, so a rule that buried hand crews fails four of these ten (S168). */
const SEEDS = 10
const OPENING_CREW = 'group_terns_keel'
const OPENING_FIELD = 'field_terns_keel_pan'
const FIELD_DAY = 9

/** One crew harvesting a field that a storm passes over today. */
function stormOverCrew(kinds: EquipmentKind[], position = { x: 60, y: 250 }): void {
  const state = createInitialState()
  state.troopGroups = [{
    id: 'g1', homeWreckId: 'saint_ebba', locationId: 'saint_ebba', size: CREW_SIZE,
    skills: { glass: 30, prospect: 25, military: 20, ecology: 15 }, morale: 60,
    task: 'harvest', taskTargetId: 'field_1', changeoverDaysLeft: 0,
  }]
  state.glassFields = [{
    id: 'field_1', regionId: 'saint_ebba',
    position, discovered: true, density: 60, capacity: 1000, remaining: 1000,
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

  it('leaves a harvester crew with a skiff whole and working', () => {
    stormOverCrew(['harvester', 'skiff'])
    runHarvestDay()
    expect(world.troopGroups[0]).toMatchObject({ size: CREW_SIZE, task: 'harvest' })
  })

  it('cannot reach a crew on a field with no place on the map', () => {
    stormOverCrew(['harvester'], { ...UNPLACED_POSITION })
    world.storms = [{ id: 'storm_1', x: 0, y: 0, heading: 0 }]
    runHarvestDay()
    expect(world.troopGroups[0]).toMatchObject({ size: CREW_SIZE, task: 'harvest' })
  })

  it('leaves a new field, born today, when a storm crosses the middle of the map', () => {
    stormOverCrew([])
    world.storms = [{ id: 'storm_1', x: GLASS_DROP_X - STORM_SPEED / 2, y: 250, heading: 0 }]
    world.time = FIELD_DAY * DAY_SECONDS
    runHarvestDay()
    expect(world.glassFields).toHaveLength(2)
    expect(world.glassFields[1]).toMatchObject({ bornDay: FIELD_DAY, position: { x: GLASS_DROP_X, y: 250 } })
  })

  it('leaves a hand crew whole and working', () => {
    stormOverCrew([])
    runHarvestDay()
    expect(world.troopGroups[0]).toMatchObject({ size: CREW_SIZE, task: 'harvest' })
  })
})

describe('the opening crew across many seeds', () => {
  it('is still whole and harvesting on the first tithe day', () => {
    let stormDays = 0
    for (let seed = 1; seed <= SEEDS; seed++) {
      const rc = createCampaignRunner(seed, 'normal')
      walkOpeningBriefing(rc)
      walkToFirstCrew(rc)
      const start = rc.visibleState().crews.find(c => c.id === OPENING_CREW)
      const fieldAt = world.glassFields.find(f => f.id === OPENING_FIELD)!.position
      for (let day = (world.lastProcessedDay ?? 0) + 1; day <= FIRST_DEADLINE_DAY; day++) {
        if (underStorm(world.storms, fieldAt)) stormDays += 1
        rc.advanceToDay(day)
      }
      const crew = rc.visibleState().crews.find(c => c.id === OPENING_CREW)
      expect(crew, `seed ${seed}`).toMatchObject({ size: start?.size, task: 'harvest' })
    }
    expect(stormDays).toBeGreaterThan(0) // storms did pass the crew's field: the proof is not vacuous
  })
})
