// src/runtime/closeBuiltEnd.test.ts
// Saltglass SEND: Keep playing closes the end-of-built-game card for this
// campaign, through the command, and only once the card is open.

import { describe, it, expect, vi } from 'vitest'
import { world, setWorld, createInitialState } from '../game-engine/GameState'
import { onCloseBuiltEnd } from './commandHandlers'
import { BUILT_END_FLAG, BUILT_END_REACHED, BUILT_END_CLOSED, builtEndCardOpen } from '../game-engine/acts/builtEnd'

vi.mock('../EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

describe('onCloseBuiltEnd', () => {
  it('closes an open card', () => {
    setWorld(createInitialState(1))
    world.flags[BUILT_END_FLAG] = BUILT_END_REACHED
    onCloseBuiltEnd()
    expect(world.flags[BUILT_END_FLAG]).toBe(BUILT_END_CLOSED)
    expect(builtEndCardOpen(world.flags)).toBe(false)
  })

  it('sets nothing before the end is reached', () => {
    setWorld(createInitialState(1))
    onCloseBuiltEnd()
    expect(world.flags[BUILT_END_FLAG]).toBeUndefined()
  })
})
