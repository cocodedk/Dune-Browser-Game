// src/ui/crewOrderMarks.test.ts
// Saltglass S133b: the playtest's second crew got no "no orders" card,
// because the card retired for the whole campaign after the first harvest
// order. Each new crew now gets its own card, once.

import { describe, it, expect } from 'vitest'
import { createInitialState, setWorld } from '../game-engine/GameState'
import { FIRST_HARVEST_FLAG } from '../game-engine/acts/openingObjectives'
import { groupsForPledgedWreck } from '../data/troopGroups'
import { livePrompt } from './centreGuidance'
import { markOrderedCrews } from './crewOrderMarks'
import { isMarkDismissed, dismissMark, type KeyValueStore } from './settings/localSettings'
import type { WorldState } from '../types'
import type { TroopGroup } from '../game-engine/troops/types'

const FIRST = 'terns_keel'
const SECOND = 'saint_ebba'

function fakeStore(): KeyValueStore {
  const data = new Map<string, string>()
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value) } }
}

function working(crew: TroopGroup): TroopGroup {
  return { ...crew, task: 'harvest', taskTargetId: 'field_terns_keel_pan' }
}

/** First crew already sent to work (the flag set), second freshly pledged. */
function afterSecondPledge(): WorldState {
  const state = createInitialState()
  state.troopGroups = [working(groupsForPledgedWreck(FIRST, 0)), groupsForPledgedWreck(SECOND, 0)]
  state.flags[FIRST_HARVEST_FLAG] = true
  setWorld(state)
  return state
}

describe('the harvest card, once per new crew', () => {
  it('offers the second pledged crew its card after the first harvest order', () => {
    const store = fakeStore()
    const state = afterSecondPledge()
    markOrderedCrews(state.troopGroups, store)
    const prompt = livePrompt(state, key => isMarkDismissed(key, store))
    expect(prompt?.kind).toBe('first-harvest')
    expect(prompt && 'groupId' in prompt ? prompt.groupId : null).toBe(`group_${SECOND}`)
  })

  it('moves on to the next idle crew when one is put away with "Not yet"', () => {
    const store = fakeStore()
    const state = afterSecondPledge()
    state.troopGroups = state.troopGroups.map(g => ({ ...g, task: 'idle' as const, taskTargetId: null }))
    setWorld(state)
    dismissMark(`prompt.first-harvest.group_${FIRST}`, store)
    const prompt = livePrompt(state, key => isMarkDismissed(key, store))
    expect(prompt && 'groupId' in prompt ? prompt.groupId : null).toBe(`group_${SECOND}`)
  })

  it('does not come back for a crew that worked and went idle again', () => {
    const store = fakeStore()
    const state = afterSecondPledge()
    state.troopGroups = state.troopGroups.map(working)
    markOrderedCrews(state.troopGroups, store)
    state.troopGroups = state.troopGroups.map(g => ({ ...g, task: 'idle' as const, taskTargetId: null }))
    setWorld(state)
    expect(livePrompt(state, key => isMarkDismissed(key, store))).toBeNull()
  })

  it('marks only working crews, and copes with no store at all', () => {
    const store = fakeStore()
    markOrderedCrews(afterSecondPledge().troopGroups, store)
    expect(isMarkDismissed(`prompt.first-harvest.group_${FIRST}`, store)).toBe(true)
    expect(isMarkDismissed(`prompt.first-harvest.group_${SECOND}`, store)).toBe(false)
    expect(() => markOrderedCrews(afterSecondPledge().troopGroups, null)).not.toThrow()
  })
})
