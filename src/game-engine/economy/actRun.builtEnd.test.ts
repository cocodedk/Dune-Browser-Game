// src/game-engine/economy/actRun.builtEnd.test.ts
// Saltglass SEND: the day runner stops at the last built act. When act 2's
// goals are met it sets the built-end flag once and logs one event; it
// never enters act 3, so the act-3 tithe and raids never start.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { world, setWorld, createInitialState } from '../GameState'
import { runActCheck, BUILT_END_MESSAGE } from './actRun'
import { ACT2_CHARISMA, ACT2_REGION_WATER, actNumber } from '../acts/transitions'
import { BUILT_END_FLAG, BUILT_END_REACHED, BUILT_END_CLOSED, LAST_BUILT_ACT } from '../acts/builtEnd'

vi.mock('../../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

const STARTED_DAY = 40

function atActTwoGoals(): void {
  const state = createInitialState(1)
  state.act = 'act2'
  state.flags['act'] = actNumber('act2')
  state.flags['act.startedDay'] = STARTED_DAY
  state.charisma = ACT2_CHARISMA
  for (const region of state.returnState) region.water = ACT2_REGION_WATER
  setWorld(state)
}

const builtEndEvents = () => world.events.filter(e => e.message === BUILT_END_MESSAGE)

describe('runActCheck at the last built act', () => {
  beforeEach(atActTwoGoals)

  it('stops at act 2', () => {
    expect(LAST_BUILT_ACT).toBe('act2')
  })

  it('sets the flag and logs the event once, and stays in act 2', () => {
    const tithe = world.tithe.amount
    runActCheck()
    runActCheck()
    expect(world.flags[BUILT_END_FLAG]).toBe(BUILT_END_REACHED)
    expect(builtEndEvents()).toHaveLength(1)
    expect(world.act).toBe('act2')
    expect(world.flags['act']).toBe(actNumber('act2'))
    expect(world.flags['act.startedDay']).toBe(STARTED_DAY)
    expect(world.tithe.amount).toBe(tithe)
    expect(world.ending).toBeNull()
  })

  it('does not reopen the card once the player closed it', () => {
    world.flags[BUILT_END_FLAG] = BUILT_END_CLOSED
    runActCheck()
    expect(world.flags[BUILT_END_FLAG]).toBe(BUILT_END_CLOSED)
    expect(builtEndEvents()).toHaveLength(0)
  })

  it('sets nothing while the goals are unmet', () => {
    world.charisma = ACT2_CHARISMA - 1
    runActCheck()
    expect(world.flags[BUILT_END_FLAG]).toBeUndefined()
  })

  it('lets an ending win over the stop', () => {
    world.tithe = { ...world.tithe, patience: 0 }
    runActCheck()
    expect(world.ending).toBe('loss_patience')
    expect(world.flags[BUILT_END_FLAG]).toBeUndefined()
  })
})
