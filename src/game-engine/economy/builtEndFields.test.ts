// src/game-engine/economy/builtEndFields.test.ts
// Saltglass SKEEP: meeting act 2's goals reveals the hidden authored glass
// fields once, with one event line naming them.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { world, setWorld, createInitialState } from '../GameState'
import { runActCheck } from './actRun'
import { revealedFieldsMessage } from './builtEndFields'
import { ACT2_CHARISMA, ACT2_REGION_WATER, actNumber } from '../acts/transitions'
import { BUILT_END_FLAG, BUILT_END_CLOSED } from '../acts/builtEnd'

vi.mock('../../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

const HIDDEN = ['field_rakehold_deep', 'field_ninefathom_drift', 'field_morrow_basin']
const MESSAGE = revealedFieldsMessage(['Rakehold Deep', 'Ninefathom Drift', 'Morrow Basin'])

function atActTwoGoals(): void {
  const state = createInitialState(1)
  state.act = 'act2'
  state.flags['act'] = actNumber('act2')
  state.charisma = ACT2_CHARISMA
  for (const region of state.returnState) region.water = ACT2_REGION_WATER
  setWorld(state)
}

const hiddenIds = () => world.glassFields.filter(f => !f.discovered).map(f => f.id)
const revealEvents = () => world.events.filter(e => e.message === MESSAGE)

describe('the hidden fields open at the built end', () => {
  beforeEach(atActTwoGoals)

  it('starts with the three authored fields hidden', () => {
    expect(hiddenIds()).toEqual(HIDDEN)
  })

  it('reveals them and logs one line naming them, once', () => {
    runActCheck()
    runActCheck()
    expect(hiddenIds()).toEqual([])
    expect(revealEvents()).toHaveLength(1)
    expect(MESSAGE).toBe('New glass fields are on your map: Rakehold Deep, Ninefathom Drift and Morrow Basin. Send a crew there to keep cutting glass.')
  })

  it('reveals nothing while the goals are unmet', () => {
    world.charisma = ACT2_CHARISMA - 1
    runActCheck()
    expect(hiddenIds()).toEqual(HIDDEN)
  })

  it('reveals nothing once the card was already closed', () => {
    world.flags[BUILT_END_FLAG] = BUILT_END_CLOSED
    runActCheck()
    expect(hiddenIds()).toEqual(HIDDEN)
    expect(revealEvents()).toHaveLength(0)
  })

  it('names a single field without a list', () => {
    expect(revealedFieldsMessage(['Morrow Basin'])).toBe('New glass fields are on your map: Morrow Basin. Send a crew there to keep cutting glass.')
  })
})
