import { describe, it, expect } from 'vitest'
import { createInitialState } from '../game-engine/GameState'
import { DAY_SECONDS } from '../game-engine/TimeSystem'
import { BASE_AMOUNTS, CYCLE_DAYS, FIRST_DEADLINE_DAY } from '../game-engine/tithe/tithe'
import { PAID_IN_FULL_FLAG, buildPendingSettlement } from '../game-engine/tithe/settlement'
import { CHARISMA_PER_PLEDGE, CHARISMA_PER_TITHE, PLEDGE_THRESHOLD } from '../game-engine/wreck/loyalty'
import { ACT1_PLEDGES, ACT1_FULL_TITHES } from '../game-engine/acts/transitions'
import { groupsForPledgedWreck } from '../data/troopGroups'
import { actOneStep } from './actOneObjective'
import type { WorldState } from '../types'

const KEEL = 'terns_keel'
const EBBA = 'saint_ebba'
const FIELD: Record<string, string> = { [KEEL]: 'field_terns_keel_pan', [EBBA]: 'field_saint_ebba_shallows' }
/** Saltglass left after tithe 1 (110 held, 90 paid), as the owner's play measured it. */
const LEFT_AFTER_FIRST = 20

/** Day 12, tithe 1 paid in full, each named clan pledged with its crew harvesting. */
function afterFirstTithe(clans: string[]): WorldState {
  const state = createInitialState()
  state.time = FIRST_DEADLINE_DAY * DAY_SECONDS
  state.lastProcessedDay = FIRST_DEADLINE_DAY
  state.player.location = KEEL
  state.player.glass = LEFT_AFTER_FIRST
  state.tithe = { ...state.tithe, cycleIndex: 1, amount: BASE_AMOUNTS[1], nextDueDay: FIRST_DEADLINE_DAY + CYCLE_DAYS }
  state.flags[PAID_IN_FULL_FLAG] = 1
  state.charisma += CHARISMA_PER_PLEDGE * clans.length + CHARISMA_PER_TITHE // as real play awards it
  for (const id of clans) state.wrecks.find(w => w.villageId === id)!.pledgedToPlayer = true
  state.troopGroups = clans.map(id => ({ ...groupsForPledgedWreck(id, 0), task: 'harvest', taskTargetId: FIELD[id] }))
  return state
}

describe('the Act 1 next action', () => {
  it('one crew falls short of tithe 2 and is told to win the nearest clan', () => {
    const step = actOneStep(afterFirstTithe([KEEL]))
    expect(step?.kind).toBe('short')
    if (step?.kind !== 'short') return
    expect(step.have).toBeLessThan(step.due)
    expect(step.dueDay).toBe(FIRST_DEADLINE_DAY + CYCLE_DAYS)
    expect(step.clan?.id).toBe(EBBA)
  })

  it('two crews are on track, so the next tithe in full comes first', () => {
    const step = actOneStep(afterFirstTithe([KEEL, EBBA]))
    expect(step).toMatchObject({ kind: 'tithe', paid: 1 })
  })

  it('with the tithes paid, the nearest known clan is next, trusted or not', () => {
    const state = afterFirstTithe([KEEL, EBBA])
    state.flags[PAID_IN_FULL_FLAG] = ACT1_FULL_TITHES
    state.villages.find(v => v.id === 'old_ballast')!.discovered = true
    expect(actOneStep(state)).toMatchObject({ kind: 'pledge', pledged: 2, clan: { id: 'old_ballast', trusts: false } })
    state.wrecks.find(w => w.villageId === 'old_ballast')!.loyalty = PLEDGE_THRESHOLD
    expect(actOneStep(state)).toMatchObject({ kind: 'pledge', clan: { trusts: true } })
  })

  it('with no known clan left to win, a hidden clan is to be found', () => {
    const state = afterFirstTithe([KEEL, EBBA])
    state.flags[PAID_IN_FULL_FLAG] = ACT1_FULL_TITHES
    expect(actOneStep(state)).toMatchObject({ kind: 'find', pledged: 2, find: { skiff: 'none', prospecting: false } })
    state.equipment.push({ id: 'eq_skiff', kind: 'skiff', groupId: null } as WorldState['equipment'][number])
    state.troopGroups[0].task = 'prospect'
    state.player.glass = BASE_AMOUNTS[1] // still covers the tithe with one crew away
    expect(actOneStep(state)).toMatchObject({ kind: 'find', find: { skiff: 'unissued', prospecting: true } })
    state.equipment[state.equipment.length - 1].groupId = state.troopGroups[0].id
    expect(actOneStep(state)).toMatchObject({ kind: 'find', find: { skiff: 'issued' } })
  })

  it('a short crew with no known clan left is pointed at finding one', () => {
    const state = afterFirstTithe([KEEL])
    state.wrecks.find(w => w.villageId === EBBA)!.pledgedToPlayer = true
    expect(actOneStep(state)).toMatchObject({ kind: 'short', clan: null })
  })

  it('at the charisma cap, a known clan waits: pay the next tithe in full, short or not', () => {
    const state = afterFirstTithe([KEEL, EBBA])
    state.flags[PAID_IN_FULL_FLAG] = 0 // tithe 1 paid short: two pledges only, 28, room for 2
    state.charisma -= CHARISMA_PER_TITHE
    state.villages.find(v => v.id === 'old_ballast')!.discovered = true
    const capped = { kind: 'capped', pledged: 2, charisma: 28, need: 30 }
    expect(actOneStep(state)).toMatchObject(capped)
    state.troopGroups = state.troopGroups.slice(0, 1) // one crew left: short of the tithe
    expect(actOneStep(state)).toMatchObject(capped)
    state.villages.find(v => v.id === 'old_ballast')!.discovered = false
    expect(actOneStep(state)?.kind).toBe('short') // no clan to win: the cap is not the problem
  })

  it('names nothing while the tithe card is open: paying is the only action', () => {
    const state = afterFirstTithe([KEEL])
    state.pendingSettlement = buildPendingSettlement(state.tithe, state.player.glass)
    expect(actOneStep(state)).toBeNull()
  })

  it('names nothing once both Act 1 goals are met, or outside Act 1', () => {
    const state = afterFirstTithe([KEEL, EBBA])
    state.flags[PAID_IN_FULL_FLAG] = ACT1_FULL_TITHES
    state.villages.find(v => v.id === 'old_ballast')!.discovered = true
    state.wrecks.find(w => w.villageId === 'old_ballast')!.pledgedToPlayer = true
    expect(ACT1_PLEDGES).toBe(3)
    expect(actOneStep(state)).toBeNull()
    state.troopGroups = [] // off track too: the met goals still win
    expect(actOneStep(state)).toBeNull()
    expect(actOneStep({ ...afterFirstTithe([KEEL]), act: 'act2' })).toBeNull()
  })
})
