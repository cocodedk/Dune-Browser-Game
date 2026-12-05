import { describe, it, expect } from 'vitest'
import { createInitialState } from '../game-engine/GameState'
import { DAY_SECONDS } from '../game-engine/TimeSystem'
import { buildPendingSettlement } from '../game-engine/tithe/settlement'
import { ACT2_CHARISMA, ACT2_REGION_WATER } from '../game-engine/acts/transitions'
import { BUILT_END_FLAG, BUILT_END_REACHED } from '../game-engine/acts/builtEnd'
import { BULB_CACHE_PRICE } from '../game-engine/market/market'
import { TEAM_SIZE } from '../game-engine/theReturn/theReturn'
import { groupsForPledgedWreck } from '../data/troopGroups'
import { MIN_TASK_SIZE } from '../game-engine/troops/types'
import { PAID_IN_FULL_FLAG } from '../game-engine/tithe/settlement'
import { ACT1_FULL_TITHES, ACT1_PLEDGES } from '../game-engine/acts/transitions'
import { actTwoStep } from './actTwoObjective'
import type { WorldState } from '../types'

const KEEL = 'terns_keel'
const EBBA = 'saint_ebba'
const FIELD: Record<string, string> = { [KEEL]: 'field_terns_keel_pan', [EBBA]: 'field_saint_ebba_shallows' }
/** Act 2 begins on day 29 in the sim (actTwoReach.test.ts), the next tithe of 45 due on day 36. */
const ACT_TWO_DAY = 29
const DUE_DAY = 36
const DUE = 45
const CHARISMA_AT_START = 47
const CREW_SIZE = 40
const STOCK = 100

/** Act 2 just begun: two clans' crews of 40 harvesting, enough stock for the tithe, no bulb cache. */
function actTwoStart(): WorldState {
  const state = createInitialState()
  state.act = 'act2'
  state.time = ACT_TWO_DAY * DAY_SECONDS
  state.lastProcessedDay = ACT_TWO_DAY
  state.player.location = KEEL
  state.player.glass = STOCK
  state.charisma = CHARISMA_AT_START
  state.tithe = { ...state.tithe, amount: DUE, nextDueDay: DUE_DAY }
  for (const id of [KEEL, EBBA]) state.wrecks.find(w => w.villageId === id)!.pledgedToPlayer = true
  state.troopGroups = [KEEL, EBBA].map(id =>
    ({ ...groupsForPledgedWreck(id, 0), size: CREW_SIZE, task: 'harvest', taskTargetId: FIELD[id] }))
  return state
}

const cache = (groupId: string | null) =>
  ({ id: 'eq_bulbs', kind: 'bulb_cache', locationId: null, groupId, condition: 100 }) as WorldState['equipment'][number]

/** Act 2 with the Saint Ebba crew prospecting, as act 1 leaves the skiff crew. */
function prospecting(): WorldState {
  const state = actTwoStart()
  state.troopGroups[1] = { ...state.troopGroups[1], task: 'prospect', taskTargetId: EBBA }
  return state
}

describe('the act 2 harvest step (SA9)', () => {
  it('a prospecting crew is sent back to the nearest field with glass and no crew, even when short', () => {
    const state = prospecting()
    const ebba = state.troopGroups[1]
    const crew = { id: ebba.id, placeId: EBBA, place: 'Saint Ebba', size: CREW_SIZE, here: false }
    expect(actTwoStep(state)).toEqual({ kind: 'harvest', crew, fieldId: FIELD[EBBA] })
    state.player.glass = 0
    expect(actTwoStep(state)?.kind).toBe('harvest')
  })

  it('also once act 1 is finished, before the act moves on, but not while act 1 is open', () => {
    const state = { ...prospecting(), act: 'act1' as const }
    expect(actTwoStep(state)).toBeNull()
    state.flags[PAID_IN_FULL_FLAG] = ACT1_FULL_TITHES
    expect(actTwoStep(state)).toBeNull() // pledges still short
    state.wrecks.slice(0, ACT1_PLEDGES).forEach(w => { w.pledgedToPlayer = true })
    expect(actTwoStep(state)?.kind).toBe('harvest')
  })

  it('names nothing with no prospector, a prospector too small to work, or no free field with glass', () => {
    expect(actTwoStep(actTwoStart())?.kind).toBe('buy')
    const small = prospecting()
    small.troopGroups[1].size = MIN_TASK_SIZE - 1
    expect(actTwoStep(small)?.kind).not.toBe('harvest')
    // Only the two opening fields start found; the Tern's Keel crew works its own.
    const covered = prospecting()
    covered.troopGroups.push({ ...covered.troopGroups[0], id: 'group_third', taskTargetId: FIELD[EBBA] })
    expect(actTwoStep(covered)?.kind).not.toBe('harvest') // every found field has a crew
    const ebbaField = (s: WorldState) => s.glassFields.find(f => f.id === FIELD[EBBA])!
    const empty = prospecting()
    ebbaField(empty).remaining = 0
    expect(actTwoStep(empty)?.kind).not.toBe('harvest') // the free field is worked out
    const hidden = prospecting()
    ebbaField(hidden).discovered = false
    expect(actTwoStep(hidden)?.kind).not.toBe('harvest') // the free field is not found yet
    const open = prospecting()
    open.pendingSettlement = buildPendingSettlement(open.tithe, open.player.glass)
    expect(actTwoStep(open)).toBeNull() // the tithe card comes first
  })
})

describe('the act 2 next action', () => {
  it('at the start, buy a bulb cache, with stock and price', () => {
    const state = actTwoStart()
    state.player.glass = 16
    expect(actTwoStep(state)).toMatchObject({ kind: 'buy', glass: 16, price: BULB_CACHE_PRICE })
  })

  it('a cache in store is to be given to a crew', () => {
    const state = actTwoStart()
    state.equipment.push(cache(null))
    expect(actTwoStep(state)).toEqual({ kind: 'give' })
  })

  it('a cache on a crew too small to plant is lost: buy another', () => {
    const state = actTwoStart()
    state.troopGroups[1].size = TEAM_SIZE - 1
    state.equipment.push(cache(state.troopGroups[1].id))
    expect(actTwoStep(state)?.kind).toBe('buy')
  })

  it('with every crew too small to plant, win a bigger one before any cache', () => {
    const state = actTwoStart()
    for (const g of state.troopGroups) g.size = TEAM_SIZE - 1
    expect(actTwoStep(state)).toEqual({ kind: 'crew' })
    state.equipment.push(cache(null))
    expect(actTwoStep(state)).toEqual({ kind: 'crew' })
  })

  it('the crew holding the cache is told to plant, named by place, here or away', () => {
    const state = actTwoStart()
    const ebba = state.troopGroups[1]
    state.equipment.push(cache(ebba.id))
    expect(actTwoStep(state)).toEqual({
      kind: 'plant', crew: { id: ebba.id, placeId: EBBA, place: 'Saint Ebba', size: CREW_SIZE, here: false },
    })
    state.player.location = EBBA
    expect(actTwoStep(state)).toMatchObject({ kind: 'plant', crew: { here: true } })
  })

  it('a planting crew is kept planting until the water reaches the goal', () => {
    const state = actTwoStart()
    const ebba = state.troopGroups[1]
    state.equipment.push(cache(ebba.id))
    ebba.task = 'ecology'
    state.returnState.find(r => r.regionId === EBBA)!.water = 12
    expect(actTwoStep(state)).toMatchObject({ kind: 'water', water: 12, crew: { id: ebba.id } })
  })

  it('with the water met, pay tithes in full for charisma, whatever the cache', () => {
    const state = actTwoStart()
    state.returnState[0].water = ACT2_REGION_WATER
    expect(actTwoStep(state)).toEqual({ kind: 'charisma', charisma: CHARISMA_AT_START, due: DUE, dueDay: DUE_DAY })
  })

  it('crews that will not cover the next tithe come first, carrying the planting step they hide', () => {
    const state = actTwoStart()
    state.player.glass = 0
    state.troopGroups = state.troopGroups.map(g => ({ ...g, task: 'idle', taskTargetId: null }))
    expect(actTwoStep(state)).toEqual({ kind: 'short', have: 0, due: DUE, dueDay: DUE_DAY, next: { kind: 'buy', glass: 0, price: BULB_CACHE_PRICE } })
    const ebba = state.troopGroups[1]
    state.equipment.push(cache(ebba.id))
    ebba.task = 'ecology'
    expect(actTwoStep(state)).toMatchObject({ kind: 'short', next: null }) // planting already: nothing hidden
    state.returnState[0].water = ACT2_REGION_WATER
    expect(actTwoStep(state)).toMatchObject({ kind: 'short', next: null })
  })

  it('names nothing with both goals met, while the tithe card is open, at the built end, or outside act 2', () => {
    const state = actTwoStart()
    state.returnState[0].water = ACT2_REGION_WATER
    state.charisma = ACT2_CHARISMA
    expect(actTwoStep(state)).toBeNull()
    const open = actTwoStart()
    open.pendingSettlement = buildPendingSettlement(open.tithe, open.player.glass)
    expect(actTwoStep(open)).toBeNull()
    const ended = actTwoStart()
    ended.flags[BUILT_END_FLAG] = BUILT_END_REACHED
    expect(actTwoStep(ended)).toBeNull()
    expect(actTwoStep({ ...actTwoStart(), act: 'act1' })).toBeNull()
    expect(actTwoStep({ ...actTwoStart(), act: 'act3' })).toBeNull()
  })
})
