// src/runtime/VisitPolicy.joss.test.ts
// S138: Joss speaks of "two fields you are working flat" only once the
// player has a crew. Driven through decideSpeakTo, so the test proves the
// crew count reaches the gate, not just that the gate reads a flag.

import { describe, it, expect } from 'vitest'
import { createInitialState } from '../game-engine/GameState'
import { decideSpeakTo } from './VisitPolicy'
import { groupsForPledgedWreck } from '../data/troopGroups'
import type { WorldState } from '../types'

const JOSS_ID = 'joss'
const JOSS_HOME = 'morrow'
const CREW_WORKERS = 4

function atJoss(): WorldState {
  const base = createInitialState()
  return { ...base, player: { ...base.player, location: JOSS_HOME } }
}

function jossNode(world: WorldState): string | undefined {
  const action = decideSpeakTo(world, JOSS_ID)
  return action.kind === 'dialogue' ? action.nodeId : undefined
}

describe('Joss and the player\'s crews', () => {
  it('opens without the fields line when the player has no crew', () => {
    const world = atJoss()
    expect(world.troopGroups).toEqual([])
    expect(jossNode(world)).toBe('pell_opening_root')
  })

  it('opens on the fields line once the player has one crew', () => {
    const world = atJoss()
    world.troopGroups = [groupsForPledgedWreck(JOSS_HOME, CREW_WORKERS)]
    expect(jossNode(world)).toBe('pell_offer_root')
  })

  it('speaks of no crew once a taught player has lost every crew', () => {
    const world = atJoss()
    world.flags['taught.prospecting'] = true
    expect(jossNode(world)).toBe('pell_opening_root')
    world.troopGroups = [groupsForPledgedWreck(JOSS_HOME, CREW_WORKERS)]
    expect(jossNode(world)).toBe('pell_taught_root')
  })

  it('does not write the derived crew count into the saved flags', () => {
    const world = atJoss()
    world.troopGroups = [groupsForPledgedWreck(JOSS_HOME, CREW_WORKERS)]
    jossNode(world)
    expect(world.flags['crews.count']).toBeUndefined()
  })
})
