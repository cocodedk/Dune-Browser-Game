// src/game-engine/DialogueSystem.openMarket.test.ts
// Saltglass S161: "Let me look." in Pell Varga's stock talk ends the talk
// and opens the market, as the scene's Trade spot does.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { startDialogue, chooseDialogue } from './DialogueSystem'
import { world, setWorld, createInitialState } from './GameState'
import { EventBus } from '../EventBus'
import { STORY_TREE_ID } from '../data/dialogue'

vi.mock('../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

const DEN_ID = 'ninefathom'
const OPEN_MARKET = 'scene:open_market'

describe('a dialogue choice that opens the market', () => {
  beforeEach(() => {
    setWorld(createInitialState())
    vi.mocked(EventBus.emit).mockClear()
  })

  it('"Let me look." ends the talk, then opens the market', () => {
    startDialogue(STORY_TREE_ID, DEN_ID, 'meko_stock')
    chooseDialogue('meko_s1')
    expect(world.dialogue).toBeNull()
    const events = vi.mocked(EventBus.emit).mock.calls.map(c => c[0])
    expect(events).toContain(OPEN_MARKET)
    expect(events.indexOf(OPEN_MARKET)).toBeGreaterThan(events.indexOf('dialogue:ended'))
  })

  it('a closing choice without the effect does not open the market', () => {
    startDialogue(STORY_TREE_ID, DEN_ID, 'meko_harkonnen')
    chooseDialogue('meko_h1')
    expect(world.dialogue).toBeNull()
    expect(vi.mocked(EventBus.emit).mock.calls.map(c => c[0])).not.toContain(OPEN_MARKET)
  })
})
