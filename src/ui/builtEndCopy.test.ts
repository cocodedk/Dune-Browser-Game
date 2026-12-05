// src/ui/builtEndCopy.test.ts
// Saltglass SEND: the end-of-built-game card names what the player achieved.

import { describe, it, expect } from 'vitest'
import { builtEndLines, builtEndStats, BUILT_END_TITLE } from './builtEndCopy'
import { createInitialState } from '../game-engine/GameState'

describe('builtEndCopy', () => {
  it('reads clans, water and charisma from the world', () => {
    const world = createInitialState(1)
    world.charisma = 52.7
    for (const region of world.returnState) region.water = 31.4
    world.wrecks = world.wrecks.map((w, i) => ({ ...w, pledgedToPlayer: i < 3 }))
    expect(builtEndStats(world)).toEqual({ clans: 3, water: 31, charisma: 52 })
  })

  it('says what was achieved and that acts 3 and 4 are coming', () => {
    const text = builtEndLines({ clans: 3, water: 31, charisma: 52 }).join(' ')
    expect(text).toContain('Clans pledged to you: 3')
    expect(text).toContain('wettest region: 31')
    expect(text).toContain('Charisma: 52')
    expect(text).toMatch(/Acts 3 and 4/)
    expect(text).toMatch(/keep playing/i)
    expect(BUILT_END_TITLE).toMatch(/end of the game so far/)
  })
})
