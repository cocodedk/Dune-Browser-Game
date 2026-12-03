// src/ui/centreGuidance.crews.test.ts
// Saltglass S133b: the playtest's second crew got no "no orders" card,
// because the card retired for the whole campaign after the first harvest
// order and shared one "Not yet" key across every crew.

import { describe, it, expect } from 'vitest'
import { createInitialState, setWorld } from '../game-engine/GameState'
import { FIRST_HARVEST_FLAG } from '../game-engine/acts/openingObjectives'
import { groupsForPledgedWreck } from '../data/troopGroups'
import { livePrompt, harvestPromptKey, type LivePrompt } from './centreGuidance'
import type { WorldState } from '../types'
import type { TroopGroup } from '../game-engine/troops/types'

const FIRST = 'group_terns_keel'
const SECOND = 'group_saint_ebba'
const HERE = 'saint_ebba'

function working(crew: TroopGroup): TroopGroup {
  return { ...crew, task: 'harvest', taskTargetId: 'field_terns_keel_pan' }
}

/** First crew already sent to work (the flag set), second freshly pledged;
 * the player stands where both crews are, so either can hear an order. */
function afterSecondPledge(first: TroopGroup = working(groupsForPledgedWreck('terns_keel', 0))): WorldState {
  const state = createInitialState()
  state.player.location = HERE
  state.troopGroups = [first, groupsForPledgedWreck('saint_ebba', 0)]
    .map(g => ({ ...g, locationId: HERE }))
  state.flags[FIRST_HARVEST_FLAG] = true
  setWorld(state)
  return state
}

function crewOf(prompt: LivePrompt | null): string | null {
  return prompt?.kind === 'first-harvest' ? prompt.groupId : null
}

describe('the harvest card, for every crew', () => {
  it('offers the second pledged crew its card after the first harvest order', () => {
    expect(crewOf(livePrompt(afterSecondPledge()))).toBe(SECOND)
  })

  it('moves on to the next idle crew when one is put away with "Not yet"', () => {
    const state = afterSecondPledge(groupsForPledgedWreck('terns_keel', 0))
    expect(crewOf(livePrompt(state))).toBe(FIRST)
    expect(crewOf(livePrompt(state, key => key === harvestPromptKey(FIRST)))).toBe(SECOND)
  })

  it('skips a crew too far away to hear the order', () => {
    const state = afterSecondPledge()
    state.player.location = 'port_lumen'
    setWorld(state)
    expect(livePrompt(state)).toBeNull()
  })

  it('passes over a crew too far away and offers the next one that can hear', () => {
    const state = afterSecondPledge(groupsForPledgedWreck('terns_keel', 0))
    state.troopGroups = state.troopGroups.map(g => (g.id === FIRST ? { ...g, locationId: 'terns_keel' } : g))
    setWorld(state)
    expect(crewOf(livePrompt(state))).toBe(SECOND)
  })

  it('stays silent when every idle crew has been put away', () => {
    const state = afterSecondPledge()
    expect(livePrompt(state, key => key === harvestPromptKey(SECOND))).toBeNull()
  })
})
