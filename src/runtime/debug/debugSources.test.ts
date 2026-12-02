import { describe, it, expect } from 'vitest'
import { world } from '../../game-engine/GameState'
import { wireDebugSources } from './debugSources'
import type { DebugHandle } from './DebugHandle'

const audio = { debugState: () => ({ muted: true }) }

function bareHandle(): DebugHandle {
  return { mode: 'strategic', frame: 0, worldTime: 0, pick: () => {} }
}

describe('wireDebugSources', () => {
  it('does nothing without a handle', () => {
    expect(() => wireDebugSources(null, audio)).not.toThrow()
  })

  it('fills the engine affordances and leaves the 3D extras to the host', () => {
    const debug = bareHandle()
    wireDebugSources(debug, audio)
    expect(debug.audio?.()).toEqual({ muted: true })
    expect(debug.player?.().location).toBe(world.player.location)
    expect(typeof debug.hashState?.()).toBe('string')
    expect(debug.parityHash?.()).toBeTypeOf('string')
    expect(debug.inspect).toBeUndefined()
    expect(debug.lights).toBeUndefined()
    expect(debug.renderInfo).toBeUndefined()
  })

  it('wires the engine affordances without an audio engine (the 2D host)', () => {
    const debug = bareHandle()
    wireDebugSources(debug)
    expect(debug.audio).toBeUndefined()
    expect(debug.player?.().location).toBe(world.player.location)
  })
})
